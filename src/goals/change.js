// ---------------------------------------------------------------------------
// Goals: Change how this goes (slice 6b; docs/goals-design.md §14.2, wizard 2;
// reports/goals-persona-simulation.md, "What they wanted to change").
//
// The changes the personas asked for, each made on the routine the step is in
// (the way of working, not the goal's top routine), in plain words: skip it,
// ask something extra here, say it differently, split it, do it earlier or
// later, wait for something first. Each says whether it reaches the goal being
// worked on ("now") or the next time the step comes up ("next"). A goal's own
// copy of its method changes for that goal only (Revision 71); a copy shared by
// goals started before it, for every goal using it. Pure: engine edits on Data.
// ---------------------------------------------------------------------------
import { editRoutine, isRef, isWait, place, readRoutine, readRun, runVerb, view } from "../engine/run";
import { stepText } from "./phrases";
import { readTyped } from "./vocabulary";
import { goalStep } from "./goalView";

/** The changes, as the wizard offers them. `needs`: what it asks for next. */
export const CHANGES = Object.freeze([
  { kind: "skip", label: "Skip it from now on" },
  { kind: "extra", label: "Ask something extra here, every time", needs: "question" },
  { kind: "reword", label: "Say it differently", needs: "words" },
  { kind: "split", label: "Split it into smaller steps", needs: "lines" },
  { kind: "earlier", label: "Do it earlier" },
  { kind: "later", label: "Do it later" },
  { kind: "wait", label: "Wait for something first", needs: "wait" },
]);

/** What an extra question's answer is, as the wizard offers it (a type, chosen by what it means). */
export const ANSWER_KINDS = Object.freeze([
  { type: "finding", label: "Something I found out" },
  { type: "next step", label: "Something to do next" },
  { type: "doubt", label: "A worry or a doubt" },
  { type: "strength", label: "Something that’s working" },
  { type: "feeling", label: "How it felt" },
  { type: "decision", label: "Something I decided" },
]);

/**
 * The step a change from the goal's screen is for: the one its run stands on, the sequence it is in, and the way of
 * working that sequence belongs to (the innermost named routine), by name. Undefined when the run stands on nothing.
 */
export function changeTarget(data, runId) {
  const run = readRun(data, runId);
  const at = run && place(data, run);
  if (!at?.item) return undefined;
  const frames = at.frames;
  const named = [...frames].reverse().map((f) => view(data, run, f.seq)).find((s) => s?.named);
  return { runId, seq: frames.at(-1).seq, item: at.item.id, way: named?.words ?? "", wayId: named?.id, text: goalStep(data, runId)?.step.text ?? "" };
}

/** The same target, for a row of a routine named directly (a change from the plan, when the goal has ended). */
export function rowTarget(data, routineId, itemId) {
  const s = readRoutine(data, routineId);
  const item = s?.items.find((i) => i.id === itemId);
  if (!item) return undefined;
  const text = isRef(item) ? (readRoutine(data, item.ref)?.words ?? "") : stepText(isWait(item) ? item.wait : item.text);
  return { seq: routineId, item: itemId, way: s.words, wayId: s.id, text };
}

const refused = (data, reason = "cannot") => ({ ok: false, data, reason });
/** Whether the step a change is for is in one goal's own copy of its method (Revision 71). */
export const ownedOf = (data, t) => !!(t && readRoutine(data, t.seq)?.ownedBy) || !!(t?.wayId && readRoutine(data, t.wayId)?.ownedBy);
const tidy = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

/**
 * The change made: `{ ok, data, reach, said }`, or `{ ok: false, data, reason }` with nothing changed. `change`:
 * `{ kind: "skip" }`, `{ kind: "extra", text, type }`, `{ kind: "reword", text }`, `{ kind: "split", lines }`,
 * `{ kind: "earlier" }`, `{ kind: "later" }`, `{ kind: "wait", text }`.
 */
export function applyChange(data, t, change, env) {
  if (!t || !readRoutine(data, t.seq)) return refused(data, "gone");
  const s = readRoutine(data, t.seq);
  const at = s.items.findIndex((i) => i.id === t.item);
  if (at < 0) return refused(data, "gone");
  const edit = (d, e) => editRoutine(d, t.seq, e, env);
  let r;
  let reach = "now";
  switch (change?.kind) {
    case "skip":
      r = edit(data, { kind: "remove", item: t.item });
      break;
    case "extra": {
      const text = tidy(change.text);
      if (!text || !readTyped(change.type).known) return refused(data, text ? "cannot" : "empty");
      const added = edit(data, { kind: "addStep", text, after: t.item });
      if (!added.ok) return refused(data, added.reason);
      const had = new Set(s.items.map((i) => i.id));
      const fresh = readRoutine(added.data, t.seq).items.find((i) => !had.has(i.id));
      r = edit(added.data, { kind: "gives", item: fresh.id, name: change.type });
      break;
    }
    case "reword": {
      const text = tidy(change.text);
      if (!text) return refused(data, "empty");
      r = edit(data, { kind: "reword", item: t.item, text });
      break;
    }
    case "split": {
      // The step says its first part; the others follow it, each giving the same kind of answer (together they give
      // what the step gave). A step that gives a value can't be broken down in the engine, and most steps here do.
      const lines = (change.lines ?? []).map(tidy).filter(Boolean);
      if (lines.length < 2) return refused(data, "empty");
      const item = s.items[at];
      if (isRef(item) || isWait(item)) return refused(data);
      const out = item.out;
      let d = edit(data, { kind: "reword", item: t.item, text: lines[0] });
      let after = t.item;
      for (const line of lines.slice(1)) {
        if (!d.ok) break;
        const had = new Set(readRoutine(d.data, t.seq).items.map((i) => i.id));
        const added = edit(d.data, { kind: "addStep", text: line, after });
        if (!added.ok) {
          d = added;
          break;
        }
        const fresh = readRoutine(added.data, t.seq).items.find((i) => !had.has(i.id));
        d = out ? edit(added.data, { kind: "gives", item: fresh.id, name: out }) : added;
        after = fresh.id;
      }
      r = d;
      break;
    }
    case "earlier":
    case "later":
      r = edit(data, { kind: "move", item: t.item, by: change.kind === "earlier" ? -1 : 1 });
      break;
    case "wait": {
      const text = tidy(change.text);
      if (!text) return refused(data, "empty");
      r = edit(data, { kind: "addWait", wait: text, after: at > 0 ? s.items[at - 1].id : null });
      reach = "next";
      // "I'm waiting on something" (Revision 75): the goal stands on the wait now, in the same change.
      if (change.now && r?.ok && t.runId) {
        const back = runVerb(r.data, { kind: "back", runId: t.runId }, env);
        if (back.ok) {
          r = back;
          reach = "now";
        }
      }
      break;
    }
    default:
      return refused(data);
  }
  if (!r?.ok) return refused(data, r?.reason ?? "cannot");
  if (r.data === data) return refused(data);
  // Revision 71: a goal's own copy of its method changes for that goal only; a copy shared by goals started before it
  // changes for every goal that uses it.
  const where = ownedOf(data, t) ? "in this goal" : t.way ? `here and in every goal that uses “${t.way}”` : "here and in every goal like this one";
  const said = reach === "next" ? `From the next time this comes up, ${where}.` : change.kind === "skip" ? `Skipped from now on, ${where}.` : change.kind === "wait" ? `Waiting now, and each time this comes up, ${where}.` : `Changed now, ${where}.`;
  return { ok: true, data: r.data, reach, said };
}

/** The way of working's steps after the change, in plain words: the step it is for marked `here`, what changed `changed`. */
export function previewChange(data, t, change, env) {
  const r = applyChange(data, t, change, env);
  if (!r.ok) return [];
  const before = new Set(readRoutine(data, t.seq).items.map((i) => i.id));
  return readRoutine(r.data, t.seq).items.map((i) => {
    const text = isRef(i) ? (readRoutine(r.data, i.ref)?.words ?? "") : isWait(i) ? `Wait for: ${stepText(i.wait)}` : stepText(i.text);
    const changed = !before.has(i.id) || (i.id === t.item && (change.kind === "reword" || change.kind === "split"));
    return { text, ...(i.id === t.item && !changed && { here: true }), ...(changed && { changed: true }) };
  });
}
