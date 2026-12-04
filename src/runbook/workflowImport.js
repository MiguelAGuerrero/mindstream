// ---------------------------------------------------------------------------
// The library's workflows brought in as routines, once (slice 4 of the runbook
// merge: Workflows becomes the routine library). Pure:
// (data, records, env, { starters }) -> { data, report }.
//
// Workflows were kept in their own database (`mindstream_workflows`, store
// `workflowsV1`): { id, label (or `name` before), gap, version, steps, uses,
// createdAt, updatedAt }, each step { prompt, produces, expects?, options? }
// (a bare string, or { title, decision } before; `expects: "call"` before
// Revision 45, "decide" since). Each one becomes a named routine, written with
// the engine's own verbs so every rule it keeps holds for what is made:
//
//   label            the routine's name (numbered when the name is taken)
//   steps            its steps, in order
//   a decision       a step that gives a value named by its words, its options
//                    kept on the step (`expects: "decide"`, `options`)
//   produces action  kept on the step (`produces: "action"`)
//   gap, version     kept on the routine (routineMeta.js)
//   id, uses, dates  kept on the routine as `workflow`, so it is not brought
//                    in twice
//
// When there were no workflows to bring in and the library was never seeded
// (`starters`), Mindstream's starter routines are brought in instead, as the
// library seeded its starter workflows into an empty library before.
//
// The old database is only read (persistence/oldWorkflows.js), never changed.
// ---------------------------------------------------------------------------
import { editRoutine, readRoutine, runVerb } from "../engine/run";
import { cleanSteps } from "../handoff/steps.js";
import { freeName, patchItem } from "./focusImport";
import { markDecisions } from "./fromSteps";
import { tidyGap } from "./routineMeta";
import { STARTER_ROUTINES } from "./starters";

const text = (v, max = 200) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** A workflow as the library stored it, read leniently, or null when it has no id. */
export function readWorkflow(raw) {
  if (!raw || typeof raw !== "object" || typeof raw.id !== "string" || !raw.id) return null;
  return {
    id: raw.id,
    label: text(raw.label ?? raw.name, 120) || "Untitled workflow",
    gap: tidyGap(raw.gap),
    version: Number.isInteger(raw.version) && raw.version > 0 ? raw.version : 1,
    steps: cleanSteps(raw.steps),
    uses: Number.isInteger(raw.uses) && raw.uses > 0 ? raw.uses : 0,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : null,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : typeof raw.createdAt === "string" ? raw.createdAt : null,
  };
}

/** The workflow ids already brought in (on a routine's `workflow`). */
function broughtIn(data) {
  const ids = new Set();
  for (const r of Object.values(data.routines)) if (r && typeof r.workflow?.id === "string") ids.add(r.workflow.id);
  return ids;
}

/** One routine of a workflow's label and steps, with its fields. Returns { data, routineId } or { skipped }. */
function routineOf(data, wf, env, fields) {
  const made = runVerb(data, { kind: "new", words: freeName(data, wf.label) }, env());
  if (!made.ok) return { data, skipped: made.reason ?? "cannot" };
  let next = made.data;
  for (const s of wf.steps) {
    const r = editRoutine(next, made.routineId, { kind: "addStep", text: s.prompt }, env());
    if (!r.ok) return { data, skipped: r.reason ?? "cannot" };
    next = r.data;
  }
  next = markDecisions(next, made.routineId, wf.steps, env);
  // What a step gives and works on, as a pipe (Revision 79): kept on its item, a field the engine keeps and does not read.
  const madeItems = readRoutine(next, made.routineId)?.items ?? [];
  wf.steps.forEach((s, k) => {
    const pipe = { ...(s.gives && { gives: s.gives }), ...(Array.isArray(s.takes) && { takes: s.takes }), ...(Number.isInteger(s.optionsFrom) && { optionsFrom: s.optionsFrom }) };
    if (madeItems[k] && Object.keys(pipe).length) next = patchItem(next, made.routineId, madeItems[k].id, { pipe });
  });
  const rec = { ...next.routines[made.routineId], ...fields };
  if (!rec.gap) delete rec.gap;
  if (rec.version === 1) delete rec.version;
  return { data: { ...next, routines: { ...next.routines, [made.routineId]: rec } }, routineId: made.routineId };
}

/**
 * Every workflow brought in as a routine (oldest first), or, with none and `starters`, the starter routines.
 * Report: { found, routines, starters, workflows: { [workflowId]: routineId }, skipped: [{ workflow, reason }] }.
 */
export function importWorkflows(data, records, env, { starters = false } = {}) {
  const report = { found: Array.isArray(records) ? records.length : 0, routines: 0, starters: 0, workflows: {}, skipped: [] };
  const done = broughtIn(data);
  const list = (Array.isArray(records) ? records : [])
    .map((raw) => ({ raw, wf: readWorkflow(raw) }))
    .sort((a, b) => String(a.wf?.createdAt ?? "").localeCompare(String(b.wf?.createdAt ?? "")) || String(a.wf?.id ?? "").localeCompare(String(b.wf?.id ?? "")));
  for (const { raw, wf } of list) {
    if (!wf) {
      report.skipped.push({ workflow: raw?.id ?? null, reason: "no id" });
      continue;
    }
    if (done.has(wf.id)) {
      report.skipped.push({ workflow: wf.id, reason: "already brought in" });
      continue;
    }
    const r = routineOf(data, wf, env, {
      gap: wf.gap,
      version: wf.version,
      workflow: { id: wf.id, uses: wf.uses, createdAt: wf.createdAt, updatedAt: wf.updatedAt },
    });
    if (r.skipped) {
      report.skipped.push({ workflow: wf.id, reason: r.skipped });
      continue;
    }
    data = r.data;
    done.add(wf.id);
    report.workflows[wf.id] = r.routineId;
    report.routines++;
  }
  if (starters && report.found === 0) {
    for (const s of STARTER_ROUTINES) {
      const r = routineOf(data, { label: s.label, steps: cleanSteps(s.steps) }, env, { gap: tidyGap(s.gap), starter: true });
      if (r.skipped) continue;
      data = r.data;
      report.starters++;
    }
  }
  return { data, report };
}

/** The routine a workflow was brought in as (for tests and the report), or null. */
export const routineForWorkflow = (data, workflowId) =>
  Object.values(data.routines).find((r) => r?.workflow?.id === workflowId && readRoutine(data, r.id))?.id ?? null;
