// ---------------------------------------------------------------------------
// Write with a routine (roadmap Revision 65). A focus broken down into the same
// steps for each of several things, the run read as a document, and the text
// that goes back to whoever asked (the `write` verb's reply).
//
// Built only from the engine's own edits and what a run stores, so nothing new
// is kept: the For each is an ordinary block with a list kept in the routine,
// and each step gives a value, which the engine collects round by round (a
// round's share is `<row>#<n>`, F-1). Pure: (data, …, env) -> { ok, data, … }.
// ---------------------------------------------------------------------------
import { editRoutine, giverList, readRoutine, readRun, runVerb } from "../engine/run";
import { isName, MAX_ITEMS, nameKey, tidyName } from "../engine/values";
import { cleanSteps } from "../handoff/steps.js";
import { freeName, valueName } from "./focusImport";

const refused = (data, reason) => ({ ok: false, data, reason });
const line = (s) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");

/** What each one is called ("area"), and the list's name, never the same ("areas"; "status list"). */
function names(item) {
  const one = isName(item) ? tidyName(item) : "item";
  const many = /s$/i.test(one) ? `${one} list` : `${one}s`;
  return { one, many: isName(many) ? many : "items" };
}

/**
 * The focus `runId` broken down into the same `steps` for each of `items`, what each one is called being `item`. The
 * focus must be as Focus starts it: one step, its words, not yet broken down (`cannot` otherwise). It becomes one For
 * each over the items, kept in the routine, its steps each giving a value of their own, and the run goes back to the
 * first step of the first item (the one the app is on if it was, else as it was). Refused `empty` with no items or no steps, `gone` for
 * no such open run. Answers { ok, data, seq: the For each's }.
 */
export function eachInto(data, runId, { item, items, steps } = {}, env) {
  const run = readRun(data, runId);
  if (!run || run.endedAt) return refused(data, "gone");
  const root = readRoutine(data, run.routineId);
  const only = root?.task && root.items.length === 1 && typeof root.items[0].text === "string" && !root.items[0].ref ? root.items[0] : null;
  if (!only) return refused(data, "cannot");
  const list = (Array.isArray(items) ? items : []).map(line).filter(Boolean).slice(0, MAX_ITEMS);
  const prompts = cleanSteps(steps).map((s) => s.prompt);
  if (!list.length || !prompts.length) return refused(data, "empty");
  const { one, many } = names(item);

  let next = data;
  const edit = (seq, e) => {
    const r = editRoutine(next, seq, e, env());
    if (r.ok) next = r.data;
    return r.ok;
  };
  const seq = root.id;
  // The one step becomes the first prompt, the others follow it, and all of them go into the block.
  if (!edit(seq, { kind: "reword", item: only.id, text: prompts[0] })) return refused(data, "cannot");
  for (const p of prompts.slice(1)) if (!edit(seq, { kind: "addStep", text: p })) return refused(data, "cannot");
  const ids = readRoutine(next, seq).items.map((i) => i.id);
  if (!edit(seq, { kind: "group", items: ids, as: { each: { item: one, list: many, own: "kept" } } })) return refused(data, "cannot");
  const block = readRoutine(next, seq).items[0]?.ref;
  if (!block || !edit(block, { kind: "keptList", items: list })) return refused(data, "cannot");
  // Each step keeps what is written at it, named by its whole prompt ("Rate it." would otherwise be "it"), once each.
  const taken = new Set([one.toLowerCase(), many.toLowerCase()]);
  for (const s of readRoutine(next, block).items) {
    if (!edit(block, { kind: "gives", item: s.id, name: valueName(s.text, taken) })) return refused(data, "cannot");
  }
  // Grouping moved the step the run stood on; it starts again at the first step of the first item. Starting over puts
  // the run down, so a run that was the one the app is on is taken up again.
  const back = runVerb(next, { kind: "restart", runId, level: 0 }, env());
  if (!back.ok) return refused(data, back.reason ?? "cannot");
  next = back.data;
  if (run.status === "running" && readRun(next, runId).status !== "running") {
    const on = runVerb(next, { kind: "resume", runId }, env());
    if (!on.ok) return refused(data, on.reason ?? "cannot");
    next = on.data;
  }
  return { ok: true, data: next, seq: block };
}

/**
 * Keep as a routine (Revision 65): a named routine (`words`; numbered when the name is taken) holding the same steps for
 * each of `items`, as `eachInto` makes them, so starting it later is a writing run. No run is made. Refused `empty` with
 * no name, no items or no steps. Answers { ok, data, routineId }.
 */
export function eachRoutine(data, { words, item, items, steps } = {}, env) {
  const name = line(words);
  const list = (Array.isArray(items) ? items : []).map(line).filter(Boolean).slice(0, MAX_ITEMS);
  const prompts = cleanSteps(steps).map((s) => s.prompt);
  if (!name || !list.length || !prompts.length) return refused(data, "empty");
  const { one, many } = names(item);
  const made = runVerb(data, { kind: "new", words: freeName(data, name) }, env());
  if (!made.ok) return refused(data, made.reason ?? "cannot");
  let next = made.data;
  const edit = (seq, e) => {
    const r = editRoutine(next, seq, e, env());
    if (r.ok) next = r.data;
    return r.ok;
  };
  const routineId = made.routineId;
  if (!edit(routineId, { kind: "addEach", item: one, list: many, own: "kept" })) return refused(data, "cannot");
  const block = readRoutine(next, routineId).items[0]?.ref;
  if (!block || !edit(block, { kind: "keptList", items: list })) return refused(data, "cannot");
  for (const p of prompts) if (!edit(block, { kind: "addStep", text: p })) return refused(data, "cannot");
  const taken = new Set([one.toLowerCase(), many.toLowerCase()]);
  for (const st of readRoutine(next, block).items) {
    if (!edit(block, { kind: "gives", item: st.id, name: valueName(st.text, taken) })) return refused(data, "cannot");
  }
  return { ok: true, data: next, routineId };
}

/**
 * Use a saved routine: what fills the sheet for the same steps for each from routine `routineId` — one kept by
 * `eachRoutine` (or a writing run's) gives what each is called, its items and its steps; any other, its plain steps
 * (no item name, no items). Null for no such routine.
 */
export function eachSetupOf(data, routineId) {
  const routine = readRoutine(data, routineId);
  if (!routine) return null;
  const row = routine.items.length === 1 ? routine.items[0] : null;
  const block = row?.ref ? readRoutine(data, row.ref) : undefined;
  const plain = (seq) => seq.items.filter((i) => typeof i.text === "string" && !i.ref && !i.wait).map((i) => i.text);
  if (block?.each && Array.isArray(block.each.kept)) return { item: block.each.item, items: [...block.each.kept], steps: plain(block) };
  return { item: "", items: [], steps: plain(routine) };
}

/**
 * The run `runId` as a document: { subject, item, sections: [{ text, state, answers: [{ prompt, name, text, current }] }],
 * at: { section, step } | null, written, of, ended }. A section is `current` while the run is on it, `done` once every
 * step of it has an answer, else `todo`. Undefined for a run that is not one For each made by `eachInto`.
 */
export function writeView(data, runId) {
  const run = readRun(data, runId);
  const root = run && readRoutine(data, run.routineId);
  const row = root?.items.length === 1 ? root.items[0] : null;
  const block = row?.ref ? readRoutine(data, row.ref) : undefined;
  const kept = block?.each?.kept;
  if (!block || !Array.isArray(kept)) return undefined;
  const steps = block.items.filter((i) => typeof i.text === "string" && !i.ref && typeof i.out === "string");
  const inner = run.frames.find((f) => f.seq === block.id && f.from === row.id);
  const round = inner && Number.isInteger(inner.each) ? inner.each : -1;
  const ended = !!run.endedAt;

  // A round gone by is collected below the block, tagged with its round; the round the run is in is read in place.
  const collected = (name, n) => {
    const e = run.values.find((v) => v.level === 0 && v.seq === root.id && v.item === row.id && nameKey(v.name) === nameKey(name));
    if (!e) return "";
    const gs = giverList(e);
    return e.items.filter((_, i) => gs[i]?.by === `${row.id}#${n}`).join("\n");
  };
  const inPlace = (name) => run.values.find((v) => v.level === 1 && v.seq === block.id && nameKey(v.name) === nameKey(name))?.items.join("\n") ?? "";
  const at = !ended && round >= 0 ? { section: round, step: steps.findIndex((s) => s.id === inner.at) } : null;

  const sections = kept.map((text, n) => {
    const answers = steps.map((s, k) => ({
      prompt: s.text,
      name: s.out,
      // (An item gone back to reads what it gave from its round's share until it is given again.)
      text: (n === round ? inPlace(s.out) : "") || collected(s.out, n),
      current: !!at && at.section === n && at.step === k,
    }));
    const state = at && at.section === n ? "current" : answers.every((a) => a.text.trim()) ? "done" : "todo";
    return { text, state, answers };
  });
  return {
    subject: root.words,
    item: block.each.item,
    sections,
    at,
    written: sections.filter((s) => s.state === "done").length,
    of: sections.length,
    ended,
  };
}

/**
 * The run taken back to the first step of the item `section` (tapping a section already written): Back, as many times as
 * it takes, so every answer stays where it was written. The item it is on, at a later step, is taken back to its first
 * step too; at its first step, no change. Refused `cannot` for an item after the one it is on (or none such), `gone` for
 * no such writing run. Answers { ok, data }.
 */
export function backToSection(data, runId, section, env) {
  const start = writeView(data, runId);
  if (!start || start.ended || !start.at) return refused(data, "gone");
  if (!Number.isInteger(section) || section < 0 || section > start.at.section) return refused(data, "cannot");
  let next = data;
  for (let i = 0; i < 10000; i++) {
    const at = writeView(next, runId)?.at;
    if (!at || (at.section === section && at.step === 0)) break;
    if (at.section < section) return refused(data, "cannot");
    const r = runVerb(next, { kind: "back", runId }, env());
    if (!r.ok) return refused(data, r.reason ?? "cannot");
    next = r.data;
  }
  return { ok: true, data: next };
}

/**
 * What goes back (Revision 65: everything written, as written): each item with anything written a `# ` heading; under
 * it each answer, with its prompt above it when there are several steps. Blocks are separated by a blank line.
 */
export function writeText(view) {
  if (!view) return "";
  const several = (view.sections[0]?.answers.length ?? 0) > 1;
  const blocks = [];
  for (const s of view.sections) {
    const said = s.answers.filter((a) => a.text.trim());
    if (!said.length) continue;
    blocks.push(`# ${s.text}`);
    for (const a of said) blocks.push(several ? `${a.prompt}\n${a.text.trim()}` : a.text.trim());
  }
  return blocks.join("\n\n");
}
