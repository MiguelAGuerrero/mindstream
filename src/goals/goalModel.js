// ---------------------------------------------------------------------------
// Goals: the goal record (docs/goals-design.md §4.1, §11; roadmap Revision 50).
//
// What Goals keeps beside the runbook's routines and runs: a goal's aim, its
// kind (which skeleton it starts from), the routine and run that carry it out,
// whether it is open, set aside, done or removed, and the outputs recorded for
// it (typed words and a link, each a snapshot). Pure reducers:
// (goals, args, { now, makeId }) -> goals, the same object back when nothing
// changes. The store that persists these comes in a later slice.
// ---------------------------------------------------------------------------
import { readTyped } from "./vocabulary";

/**
 * The three skeletons a goal starts from (docs/goals-starter-library.md §5), and "way": a way of working run as a part
 * of a step (Revision 75), named in `way`.
 */
// "work": worked by the general routine with nothing chosen first (decision 11: Start a goal asks only for the aim).
export const KINDS = Object.freeze(["make", "find", "decide", "way", "work"]);

const own = (goals, id) => (goals && Object.prototype.hasOwnProperty.call(goals, id) ? goals[id] : undefined);
const put = (goals, goal) => ({ ...goals, [goal.id]: goal });
const without = (goal, ...keys) => {
  const out = { ...goal };
  for (const k of keys) delete out[k];
  return out;
};
const MAX_WORDS = 4000;

/** The outputs a new goal can be started from: something you would now rather aim for, or ask. */
export const STARTS_A_GOAL = Object.freeze(["aim · revised", "question · revised"]);

/** A new goal, open; `unit`: made as an investigate unit (src/goals/unit.js), with its own slots; `answers`: the Start a goal wizard's answers by name ("criterion · done"), offered when its run asks. Refused (the same goals, no id) for empty words, an unknown kind, or no routine. */
export function createGoal(goals, { aim, kind, routineId, answers, cameFrom, partOf, way, unit } = {}, { now, makeId }) {
  const words = String(aim ?? "").trim().slice(0, MAX_WORDS);
  const wayName = String(way ?? "").trim();
  if (!words || !KINDS.includes(kind) || !routineId || (kind === "way" && !wayName)) return { goals, id: undefined };
  const id = makeId();
  const kept = answers && typeof answers === "object" && Object.keys(answers).length ? { answers: { ...answers } } : {};
  // A goal started from what another goal gave (its changed aim, a better question) remembers which one.
  const from = cameFrom && own(goals, cameFrom) ? { cameFrom } : {};
  // A goal worked out as part of another goal's step (Revision 66) remembers the goal, the step's place and its question:
  // what it gives when done is offered there.
  // (`need`: what the step's box gives, so a finished part hands back an output of that kind: Revision 75.)
  const part = partOf && own(goals, partOf.goal) && String(partOf.key ?? "") ? { partOf: { goal: partOf.goal, key: String(partOf.key), ...(partOf.ask && { ask: String(partOf.ask).slice(0, MAX_WORDS) }), ...(partOf.need && { need: String(partOf.need) }), ...(partOf.split && { split: true }) } } : {};
  return { goals: put(goals, { id, aim: words, kind, ...(kind === "way" && { way: wayName }), routineId, runId: null, status: "open", createdAt: now, outputs: [], ...kept, ...from, ...part, ...(unit && { unit: {} }) }), id };
}

/** The run that carries the goal out. */
export function attachRun(goals, { id, runId } = {}) {
  const g = own(goals, id);
  if (!g || !runId || g.runId === runId) return goals;
  return put(goals, { ...g, runId });
}

/**
 * An output recorded for the goal: a type from the vocabulary (with a qualifier from its list, if any), words and/or a
 * link, the run it came from, and when. A snapshot: never changed afterwards; a new version is a new output.
 */
export function recordOutput(goals, { id, type, words, link, runId } = {}, { now, makeId }) {
  const g = own(goals, id);
  if (!g || g.status === "removed" || !readTyped(type).known) return goals;
  const w = String(words ?? "").trim().slice(0, MAX_WORDS);
  const l = link && String(link.where ?? "").trim() ? { name: String(link.name ?? "").trim() || String(link.where).trim(), where: String(link.where).trim() } : undefined;
  if (!w && !l) return goals;
  const output = { id: makeId(), type: String(type).trim(), ...(w && { words: w }), ...(l && { link: l }), ...(runId && { runId }), at: now };
  return put(goals, { ...g, outputs: [...g.outputs, output] });
}

/**
 * What the person wrote at a step, kept with the goal under the step's place (`key`: where it is, and which step): the
 * note of a step that gives no value, an answer not yet confirmed with Next, or the answer given. Each keeps the
 * question it answered (`ask`) and when it was first written. Written again, it replaces what was there; emptied, it
 * is taken out. Additive: a goal without `notes` reads as having none.
 */
export function noteStep(goals, { id, key, text, ask } = {}, { now } = {}) {
  const g = own(goals, id);
  const k = String(key ?? "");
  if (!g || g.status === "removed" || !k) return goals;
  const words = String(text ?? "").slice(0, MAX_WORDS);
  const had = g.notes?.[k];
  if (!words.trim()) {
    if (had === undefined) return goals;
    const rest = without(g.notes, k);
    return put(goals, Object.keys(rest).length ? { ...g, notes: rest } : without(g, "notes"));
  }
  if (had?.text === words) return goals;
  const q = String(ask ?? had?.ask ?? "").slice(0, MAX_WORDS);
  return put(goals, { ...g, notes: { ...g.notes, [k]: { text: words, ...(q && { ask: q }), at: had?.at ?? now } } });
}

/** Everything written in a goal so far, in the order it was first written: where (the path below the goal), the question, the words. */
export function writtenSoFar(goal) {
  return Object.entries(goal?.notes ?? {}).map(([key, n]) => ({
    where: key.slice(0, key.lastIndexOf("|")).split(" › ").slice(1),
    ...(n.ask && { ask: n.ask }),
    text: n.text,
  }));
}

/**
 * Make it a way of working (Revision 76): the goal remembers the routine its method was kept as, in the person's
 * routines, and the name they gave it. Kept again, the newer one is remembered. Additive.
 */
export function keptAs(goals, { id, routineId, name } = {}, { now } = {}) {
  const g = own(goals, id);
  if (!g || g.status === "removed" || !routineId) return goals;
  if (g.keptAs?.routineId === routineId && g.keptAs?.name === name) return goals;
  return put(goals, { ...g, keptAs: { routineId, name: String(name ?? "").slice(0, MAX_WORDS), at: now } });
}

/** The open goals worked out as parts under this one, at any depth (D15). */
export function openPartsUnder(goals, id) {
  const out = [];
  const walk = (pid) => {
    for (const g of Object.values(goals ?? {})) {
      if (g.partOf?.goal !== pid) continue;
      if (g.status === "open") out.push(g.id);
      if (g.status === "open" || g.status === "done") walk(g.id);
    }
  };
  walk(id);
  return out;
}

/**
 * Set aside: kept with everything in it, no longer listed as unfinished; taken up again with Take up. Its open parts,
 * at any depth, are set aside with it in the same write (D15), each remembering which goal took it (`asideWith`), so
 * Take up brings back exactly those.
 */
export function setAsideGoal(goals, { id } = {}, { now }) {
  const g = own(goals, id);
  if (!g || g.status !== "open") return goals;
  let next = put(goals, { ...g, status: "aside", setAsideAt: now });
  for (const pid of openPartsUnder(goals, id)) next = put(next, { ...next[pid], status: "aside", setAsideAt: now, asideWith: id });
  return next;
}

/** Taken up again after being set aside (also the Undo of Set aside), with the parts that were set aside with it. */
export function takeUpGoal(goals, { id } = {}) {
  const g = own(goals, id);
  if (!g || g.status !== "aside") return goals;
  let next = put(goals, { ...without(g, "setAsideAt", "asideWith"), status: "open" });
  for (const p of Object.values(goals)) if (p.asideWith === id && p.status === "aside") next = put(next, { ...without(p, "setAsideAt", "asideWith"), status: "open" });
  return next;
}

/** Done: the goal gave its output. */
export function finishGoal(goals, { id } = {}, { now }) {
  const g = own(goals, id);
  if (!g || (g.status !== "open" && g.status !== "aside")) return goals;
  return put(goals, { ...without(g, "setAsideAt"), status: "done", doneAt: now });
}

/** Removed: never deleted; it remembers what it was, so Restore brings it back as it was. */
export function removeGoal(goals, { id } = {}, { now }) {
  const g = own(goals, id);
  if (!g || g.status === "removed") return goals;
  return put(goals, { ...g, status: "removed", was: g.status, removedAt: now });
}

/** A removed goal brought back as it was (the Undo of Remove). */
export function restoreGoal(goals, { id } = {}) {
  const g = own(goals, id);
  if (!g || g.status !== "removed") return goals;
  return put(goals, { ...without(g, "was", "removedAt"), status: g.was ?? "open" });
}

/**
 * A change made to how the goal goes (Change how this goes): which way of working, what was changed, and why, in the
 * person's words. Kept with the goal, so its record shows how the method changed while it was worked on.
 */
export function noteChange(goals, { id, way, what, why } = {}, { now }) {
  const g = own(goals, id);
  const w = String(what ?? "").trim();
  if (!g || !w) return goals;
  const note = { at: now, what: w, ...(String(way ?? "").trim() && { way: String(way).trim() }), ...(String(why ?? "").trim() && { why: String(why).trim().slice(0, MAX_WORDS) }) };
  return put(goals, { ...g, changes: [...(Array.isArray(g.changes) ? g.changes : []), note] });
}

/** What each kind of goal produces, most telling first: what a finished part hands to the step it was part of. */
// (Decision 11: every goal of its own is worked by the general routine, which ends on a claim.)
const PRODUCT = Object.freeze({ decide: ["decision", "claim"], find: ["claim", "piece"], make: ["piece", "claim"], work: ["claim · revised", "claim", "finding"] });
const typeOf = (name) => readTyped(name).type ?? String(name ?? "").split(" · ")[0];
const gaveOf = (g) => {
  if (g.status !== "done") return "";
  // What the step needs, first: the same name, else the same plain type (Revision 75).
  const need = g.partOf?.need;
  if (need) {
    // A revised version of what is needed wins (Revision 98: the same routine run on the result gives it back improved).
    const better = g.outputs.filter((x) => x.words && x.type === `${need} · revised`).at(-1);
    if (better) return better.words;
    const o = g.outputs.filter((x) => x.words && x.type === need).at(-1) ?? g.outputs.filter((x) => x.words && typeOf(x.type) === typeOf(need)).at(-1);
    if (o) return o.words;
  }
  for (const type of PRODUCT[g.kind] ?? []) {
    const o = g.outputs.filter((x) => x.type === type && x.words).at(-1);
    if (o) return o.words;
  }
  return g.outputs.filter((x) => x.words).at(-1)?.words ?? "";
};

/** The goals worked out as part of this goal's step (`key`: the step's place), oldest first; removed ones are left out. `gave`: what a finished one hands back. */
export function partsAt(goals, parentId, key) {
  return Object.values(goals ?? {})
    .filter((g) => g.partOf?.goal === parentId && g.partOf.key === key && g.status !== "removed")
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0))
    .map((g) => ({ id: g.id, aim: g.aim, kind: g.kind, ...(g.way && { way: g.way }), status: g.status, gave: gaveOf(g) }));
}

/** The goal this one is part of, with the question it is working out; null when it is a goal of its own (or its parent is gone). */
export function partOfGoal(goals, id) {
  const g = own(goals, id);
  const parent = g?.partOf ? own(goals, g.partOf.goal) : undefined;
  return parent && parent.status !== "removed" ? { goal: parent, ask: g.partOf.ask ?? "" } : null;
}

const ORDER = { open: 0, aside: 1, done: 2 };
/** Goals' page: open goals, then set aside, then done, newest first in each; removed ones are left out. */
export function goalsView(goals) {
  return Object.values(goals ?? {})
    .filter((g) => g.status in ORDER)
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
}

/**
 * Home's Pick up (CLAUDE.md, rule 3): each open goal that is not a part of an open goal, ending by Set aside from its row, with Take up as its Undo. Done
 * and Remove are where the goal opens. A set-aside goal is not unfinished: it is listed on Goals' page.
 */
export function openLoopsForGoals(goals) {
  // One row per goal (D15): a part whose parent is open is reached through the parent; one whose parent is not open
  // (set aside on its own, done, removed or gone) is listed, so it can still be ended. A part of a split (decision 11)
  // is a goal of its own, worked in any order: always listed, naming the goal it is part of.
  const parentOpen = (g) => g.partOf && !g.partOf.split && own(goals, g.partOf.goal)?.status === "open";
  return goalsView(goals)
    .filter((g) => g.status === "open" && !parentOpen(g))
    .map((g) => ({
      ...(g.partOf?.split && own(goals, g.partOf.goal) && { partOf: own(goals, g.partOf.goal).aim }),
      tool: "goals",
      id: `goal:${g.id}`,
      title: g.aim,
      where: "Goals",
      place: { goal: g.id },
      since: g.createdAt,
      end: { label: "Set aside", action: "setAsideGoal", args: { id: g.id }, undo: "takeUpGoal", done: `Set aside: “${g.aim}”.` },
    }));
}
