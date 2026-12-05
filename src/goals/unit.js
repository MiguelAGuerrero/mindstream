// ---------------------------------------------------------------------------
// The investigate unit (docs/general-routine-proposal.md, decisions 6 and 7).
// A goal seen as seven slots, the same at every depth:
//   Aim · How · I expect · Doing · Came back · So · Then
// How is a routine and Doing is its run: both are read from the engine
// (goalPlan), never copied. Goals keeps only what the engine lacks, on the
// goal record as `unit`: what the person expects, what it all comes to (So),
// and the lens. A lens changes the words under a label, never the label.
// Pure: reducers return the same object when nothing changes.
// ---------------------------------------------------------------------------
import { readRun } from "../engine/run";
import { goalPlan } from "./goalView";

export const SLOTS = Object.freeze(["Aim", "How", "I expect", "Doing", "Came back", "So", "Then"]);

/** The lenses: the words under each slot's label, and the first-person openings of I expect and So. */
export const LENSES = Object.freeze({
  investigation: { name: "Investigation", words: ["question", "method", "hypothesis", "experiment", "findings", "conclusion", "revise"], expect: "My hypothesis is…", so: "So I conclude…" },
  workshop: { name: "Workshop", words: ["brief", "approach", "intent", "studies", "what the work shows", "crit", "revise"], expect: "I’m going for…", so: "The crit: …" },
  dialogue: { name: "Dialogue", words: ["what I’m asking", "line of reasoning", "my position", "reasons, objections", "what each settled", "synthesis", "follow-up"], expect: "My position is…", so: "Putting it together…" },
  expedition: { name: "Expedition", words: ["destination", "route", "expected arrival", "legs, scouting", "field notes", "reckoning", "re-route"], expect: "I expect to arrive…", so: "Where I am now…" },
  kata: { name: "Kata", words: ["target", "plan", "I expect", "experiments", "what happened", "what I learned", "next target"], expect: "I expect…", so: "What I learned…" },
});
export const LENS_ORDER = Object.freeze(Object.keys(LENSES));
const DEFAULT_LENS = "investigation";

/** The goal's lens (Investigation unless it chose another). */
export const lensOf = (goal) => LENSES[goal?.unit?.lens] ?? LENSES[DEFAULT_LENS];
/** The lens after this one, round the list: what the lens chip changes to. */
export const nextLens = (goal) => LENS_ORDER[(LENS_ORDER.indexOf(goal?.unit?.lens in LENSES ? goal.unit.lens : DEFAULT_LENS) + 1) % LENS_ORDER.length];

const MAX_WORDS = 4000;
const own = (goals, id) => (goals && Object.prototype.hasOwnProperty.call(goals, id) ? goals[id] : undefined);

/**
 * What the person wrote in a unit's own slots: `expect` (I expect), `so` (what it comes to), `lens`. Emptied, a slot is
 * taken out. Refused (the same goals) for a goal that is not a unit, a removed one, or an unknown lens.
 */
export function setUnit(goals, { id, expect, so, lens } = {}) {
  const g = own(goals, id);
  if (!g || !g.unit || g.status === "removed") return goals;
  if (lens !== undefined && !(lens in LENSES)) return goals;
  const next = { ...g.unit };
  for (const [k, v] of Object.entries({ expect, so })) {
    if (v === undefined) continue;
    const w = String(v).slice(0, MAX_WORDS);
    if (w.trim()) next[k] = w;
    else delete next[k];
  }
  if (lens !== undefined) next.lens = lens;
  const same = Object.keys(next).length === Object.keys(g.unit).length && Object.keys(next).every((k) => next[k] === g.unit[k]);
  return same ? goals : { ...goals, [id]: { ...g, unit: next } };
}

/** What a run gave at its top level at one step: each value's lines, joined. */
function gaveAt(run, itemId) {
  const vals = (run?.values ?? []).filter((v) => v.level === 0 && v.item === itemId && v.items?.length);
  // The latest of each name: a step answered again replaces what it gave.
  const byName = new Map();
  for (const v of vals) byName.set(v.name, v.items);
  return [...byName.values()].flat().join(" · ");
}

/**
 * Doing: the goal's run as an outline of its routine's top-level steps, each `done` (with what it gave), `here` (the step
 * being worked, opened in place), or `later`. An ended run is all done.
 */
export function unitOutline(data, goal) {
  if (!goal?.routineId) return [];
  const run = goal.runId ? readRun(data, goal.runId) : undefined;
  const ended = !!run?.endedAt;
  const rows = goalPlan(data, goal.routineId, ended ? undefined : goal.runId);
  const anyHere = rows.some((r) => r.here);
  return rows.map((r) => {
    const state = ended || r.done ? "done" : r.here ? "here" : anyHere ? "later" : "later";
    const gave = state === "done" ? gaveAt(run, r.itemId) : "";
    const { done: _d, here: _h, ...rest } = r;
    return { ...rest, state, ...(gave && { gave }) };
  });
}

/** Came back: what the done steps gave, and how many. */
export function cameBack(rows) {
  const items = rows.filter((r) => r.state === "done" && r.gave).map((r) => ({ text: r.text, gave: r.gave }));
  return { count: items.length, items };
}
