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
import { readNotation } from "../runbook/notation";
import { linesInto } from "../runbook/fromSteps";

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

/**
 * The values known at the step a change is for (Revision 125: how its smaller steps are read): what its way of working
 * takes, and what the steps before it in its sequence give.
 */
export function knownAt(data, t) {
  const s = t && readRoutine(data, t.seq);
  if (!s) return [];
  const at = s.items.findIndex((i) => i.id === t.item);
  const takes = [...(readRoutine(data, t.wayId ?? t.seq)?.sig?.takes ?? []), ...(s.sig?.takes ?? [])];
  const before = s.items.slice(0, at < 0 ? 0 : at).map((i) => i.out).filter((o) => typeof o === "string" && o);
  return [...new Set([...takes, ...before])];
}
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
      // Revision 125: the smaller steps are lines in the notation the steps editor writes (values in braces, "For
      // every …:", "To …:"), put in the step's place. Without a value of their own, each gives what the step gave
      // (together they give it), as before; when the lines name values, the last plain step that names none gives it.
      const item = s.items[at];
      if (isRef(item) || isWait(item)) return refused(data);
      const text = Array.isArray(change.lines) ? change.lines.join("\n") : String(change.text ?? change.lines ?? "");
      const read = readNotation(text, { known: change.known ?? knownAt(data, t), inline: true });
      const top = read.tree.filter((n) => n.kind !== "def");
      if (!top.length || (top.length === 1 && top[0].kind === "step")) return refused(data, "empty");
      if (read.blocking) return refused(data, "lines");
      const out = item.out;
      // (A step that gives a value can't be broken down in the engine: what it gives is set again below.)
      let d = out ? edit(data, { kind: "gives", item: t.item }) : { ok: true, data };
      if (d.ok) {
        const w = linesInto(d.data, t.seq, t.item, read, () => env, t.wayId ?? t.seq);
        d = w.ok ? edit(w.data, { kind: "ungroup", item: t.item }) : w;
      }
      if (d.ok && out) {
        const names = (nodes) => nodes.flatMap((n) => [...(n.gives ? [n.gives] : []), ...names(n.children ?? [])]);
        const given = names(top);
        const lifted = readRoutine(d.data, t.seq).items.slice(at, at + top.length);
        const plain = lifted.filter((i, k) => top[k]?.kind === "step");
        const giving = !given.length ? plain : given.some((g) => g.toLowerCase() === out.toLowerCase()) ? [] : plain.filter((i) => !i.out).slice(-1);
        for (const i of giving) {
          if (!d.ok) break;
          d = edit(d.data, { kind: "gives", item: i.id, name: out });
        }
      }
      // The goal standing on the step stands on the first of its smaller steps (it was moved past them when they were
      // lifted into its place).
      const was = t.runId ? readRun(data, t.runId) : undefined;
      const stood = was && place(data, was);
      if (d.ok && stood?.item?.id === t.item) {
        const first = readRoutine(d.data, t.seq).items[at]?.id;
        const path = [...stood.frames.slice(0, -1).map((f) => f.at), first];
        const j = first ? runVerb(d.data, { kind: "jump", runId: t.runId, to: { path } }, env) : null;
        if (j?.ok) d = j;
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
    const text = isRef(i) ? stepText(readRoutine(r.data, i.ref)?.words ?? "") : isWait(i) ? `Wait for: ${stepText(i.wait)}` : stepText(i.text);
    const changed = !before.has(i.id) || (i.id === t.item && (change.kind === "reword" || change.kind === "split"));
    return { text, ...(i.id === t.item && !changed && { here: true }), ...(changed && { changed: true }) };
  });
}
