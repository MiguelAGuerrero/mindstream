// ---------------------------------------------------------------------------
// Steps that arrive as a list (Focus's Decompose, a reply from ThinkPad or the
// library, a request with steps) written into the runbook's data with the
// engine's own edits (slice 3). Pure: (data, …, env) -> { ok, data, … }.
//
// A step is the shared shape (handoff/steps.js): { prompt, produces, expects?,
// options? }. A decision (`expects: "decide"`, or "call" written before) is a
// step that gives a value named by its words, its options kept on the step
// (`options`, `expects`: fields the engine keeps and does not read; Focus's
// card shows them as choices).
// ---------------------------------------------------------------------------
import { editRoutine, readRoutine, routineNamed, runVerb } from "../engine/run";
import { cleanSteps, isDecision, stepOptions } from "../handoff/steps.js";
import { freeName, patchItem, valueName } from "./focusImport";

const refused = (data, reason) => ({ ok: false, data, reason });

/** Decisions among `steps` made to give their value, with their options, on the items of `seq` (same order). */
function markDecisions(data, seq, steps, env) {
  const items = readRoutine(data, seq)?.items ?? [];
  const taken = new Set(items.map((i) => (typeof i.out === "string" ? i.out.toLowerCase() : "")).filter(Boolean));
  steps.forEach((s, k) => {
    const item = items[k];
    if (!item || !isDecision(s)) return;
    const name = valueName(s.prompt, taken);
    const r = editRoutine(data, seq, { kind: "gives", item: item.id, name }, env());
    if (!r.ok) return;
    const options = stepOptions(s);
    data = patchItem(r.data, seq, item.id, { expects: "decide", ...(options.length && { options }) });
  });
  return data;
}

/**
 * The step `item` of `seq` broken down into `steps` (Decompose). A run on that step is then inside it, at its first
 * step (the engine's breakDown). Refused as the engine refuses (a step that is not plain, a wait…), or `empty`.
 */
export function stepsInto(data, seq, item, steps, env) {
  const list = cleanSteps(steps);
  if (!list.length) return refused(data, "empty");
  const r = editRoutine(data, seq, { kind: "breakDown", item, steps: list.map((s) => s.prompt) }, env());
  if (!r.ok) return refused(data, r.reason ?? "cannot");
  const sub = readRoutine(r.data, seq)?.items.find((i) => i.id === item)?.ref;
  return { ok: true, data: sub ? markDecisions(r.data, sub, list, env) : r.data, seq: sub };
}

/**
 * A named routine of these steps, for a request that arrives with them: the one already named so with the very same
 * steps (run again), else a new one (its name numbered when the name is taken). Answers { ok, data, routineId }.
 */
export function routineFromSteps(data, words, steps, env) {
  const list = cleanSteps(steps);
  const name = typeof words === "string" ? words.replace(/\s+/g, " ").trim() : "";
  if (!name || !list.length) return refused(data, "empty");
  const same = routineNamed(data, name);
  if (same && !same.removedAt && same.items.length === list.length && same.items.every((i, k) => i.text === list[k].prompt)) return { ok: true, data, routineId: same.id };
  const made = runVerb(data, { kind: "new", words: freeName(data, name) }, env());
  if (!made.ok) return refused(data, made.reason ?? "cannot");
  let next = made.data;
  for (const s of list) {
    const r = editRoutine(next, made.routineId, { kind: "addStep", text: s.prompt }, env());
    if (!r.ok) return refused(data, r.reason ?? "cannot");
    next = r.data;
  }
  return { ok: true, data: markDecisions(next, made.routineId, list, env), routineId: made.routineId };
}
