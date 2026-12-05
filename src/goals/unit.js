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
import { library } from "../engine/library";
import { callIO, readRoutine, readRun, routineNamed } from "../engine/run";
import { nameKey } from "../engine/values";
import { goalPlan } from "./goalView";
import { readTyped } from "./vocabulary";

export const SLOTS = Object.freeze(["Aim", "How", "I expect", "Doing", "Came back", "So", "Then"]);

/**
 * The lenses: the words under each slot's label, and what I expect and So ask for (decision 8: each an instruction, not
 * a sentence to finish).
 */
export const LENSES = Object.freeze({
  investigation: { name: "Investigation", words: ["question", "method", "hypothesis", "experiment", "findings", "conclusion", "revise"], expect: "State what this will show, before it starts", so: "State what it all comes to, against what was expected" },
  workshop: { name: "Workshop", words: ["brief", "approach", "intent", "studies", "what the work shows", "crit", "revise"], expect: "Say what the piece is going for", so: "Say what the work shows: what works first, then what falls short" },
  dialogue: { name: "Dialogue", words: ["what I’m asking", "line of reasoning", "my position", "reasons, objections", "what each settled", "synthesis", "follow-up"], expect: "State the position held now, before the reasons are in", so: "Put the reasons and objections together into one position" },
  expedition: { name: "Expedition", words: ["destination", "route", "expected arrival", "legs, scouting", "field notes", "reckoning", "re-route"], expect: "Say where this will arrive, and when", so: "Say where this stands now, against where it was headed" },
  kata: { name: "Kata", words: ["target", "plan", "I expect", "experiments", "what happened", "what I learned", "next target"], expect: "State what the next try will do", so: "Say what was learned, against what was expected" },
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

/**
 * Came back: what the done steps gave, and how many; with `parts`, also what the work a review left open gave, once
 * finished (each by its aim): it comes back here, to be reviewed again.
 */
export function cameBack(rows, parts = []) {
  const items = [
    ...rows.filter((r) => r.state === "done" && r.gave).map((r) => ({ text: r.text, gave: r.gave })),
    ...parts.filter((p) => p.status === "done" && p.gave).map((p) => ({ text: p.aim, gave: p.gave, part: p.id })),
  ];
  return { count: items.length, items };
}

// ── Review at the points where what came back meets what it was for (decision 8) ──
// A review is a strategy from a suite, each a routine of instructions with clear inputs and outputs, run as a part of
// the goal. It gives what it all comes to (So), the work still open (each started as a goal of its own, part of this
// one: the same unit again, one level down), and what to keep and change in how the work is done (each proposed as a
// change to the way, kept only when accepted).

/** Where a goal's review parts and the work they left open are kept (a part's `partOf.key`). */
export const REVIEW_KEY = "review";
export const WORK_KEY = "review|work";
/** What a unit has to give a review: what it is for, what came back, and what was expected once it is written. */
const base = (name) => readTyped(name).type ?? String(name).split(" · ")[0];
const fromUnit = (goal) => new Set(["aim", "finding", ...(String(goal?.unit?.expect ?? "").trim() ? ["hypothesis"] : [])]);

/**
 * The review strategies for a unit: `{ libId?, routineId?, name, about }`. The person's own routines that review
 * (named, giving a claim from what a unit has) come first; then the library's, under Review, in its order, the person's
 * copy of one in its place. One that sets what came back against what was expected is offered once I expect is
 * written. Pure.
 */
export function reviewWays(data, goal) {
  const has = fromUnit(goal);
  const takesOk = (io) => io.asks.every((t) => has.has(nameKey(base(t))));
  const lib = library();
  const shippedNames = new Set(lib.defs.map((d) => nameKey(d.name)));
  const mine = Object.keys(data?.routines ?? {})
    .map((id) => readRoutine(data, id))
    .filter((r) => r?.named && !r.removedAt && !r.ownedBy && !r.task && !shippedNames.has(nameKey(r.words)) && routineNamed(data, r.words)?.id === r.id)
    .filter((r) => {
      const io = callIO(data, r.id);
      return io.gives.some((g) => nameKey(g) === "claim") && takesOk(io);
    })
    .map((r) => ({ routineId: r.id, name: r.words, about: "" }));
  const shipped = lib.defs
    .filter((d) => d.heading === "Review")
    .map((d) => {
      const theirs = data ? routineNamed(data, d.name) : undefined;
      const io = theirs ? callIO(data, theirs.id) : callIO(lib.data, d.id);
      return takesOk(io) && { ...(theirs ? { routineId: theirs.id } : { libId: d.id }), name: d.name, about: d.for };
    })
    .filter(Boolean);
  return [...mine, ...shipped];
}

/**
 * What a review strategy is started from: each thing it takes, from the unit (`aim`, `hypothesis` from I expect,
 * `finding` from what came back, one line each: the step, then what it gave). `[{ name, items }]`, by the way's names.
 */
export function reviewGiven(data, way, goal, back) {
  if (!way || !goal) return [];
  const takes = way.libId ? callIO(library().data, way.libId).asks : callIO(data, way.routineId).asks;
  const from = {
    aim: [goal.aim],
    hypothesis: [String(goal.unit?.expect ?? "").trim()],
    finding: (back?.items ?? []).map((b) => `${String(b.text ?? "").trim()} → ${b.gave}`),
  };
  return takes.map((t) => ({ name: t, items: (from[nameKey(base(t))] ?? []).filter((x) => String(x).trim()) })).filter((g) => g.items.length);
}

const NOTHING = /^(nothing|none|no|n\/a|nothing is|nothing should (change|be kept))\.?$/i;
/**
 * The latest review of a goal, or null: `{ id, name, status, so, work, keep, change }`. While it is open only where it
 * is; once done, what it gave, read by type from the part's outputs: what it all comes to (`so`), the work still open
 * (`work`), what to keep (`keep`) and change (`change`) in how the work is done. "Nothing" is left out.
 */
export function reviewOf(goals, id) {
  const last = Object.values(goals ?? {})
    .filter((g) => g.partOf?.goal === id && g.partOf.key === REVIEW_KEY && g.status !== "removed")
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0))
    .at(-1);
  if (!last) return null;
  const lines = (type) =>
    (last.outputs ?? [])
      .filter((o) => o.type === type)
      .flatMap((o) => String(o.words ?? "").split(/\r?\n/))
      .map((x) => x.trim())
      .filter((x) => x && !NOTHING.test(x));
  return { id: last.id, name: last.way ?? last.aim, status: last.status, so: lines("claim").join(" "), work: lines("next step"), keep: lines("strength · method"), change: lines("doubt · method") };
}
