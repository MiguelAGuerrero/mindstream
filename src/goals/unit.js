// ---------------------------------------------------------------------------
// The investigate unit as a view (docs/general-routine-proposal.md, decisions 6, 7 and 10).
// The general routine is a routine: `goal-investigate` in the library (what done means, the questions, a guess, a plan
// carried out, the results weighed, then the same routine run on the result until nothing falls short). Every goal is worked by it, at
// every depth, through the same step card. The seven slots are not fields: they are labels laid over its steps.
//   Aim · How · I expect · Doing · Came back · So · Then
// Goals keeps only the lens (which words go under each label). Pure.
// ---------------------------------------------------------------------------
import { isRef, outOf, readRoutine, readRun, slotOf } from "../engine/run";
import { nameKey } from "../engine/values";
import { goalPlan } from "./goalView";
import { stepText } from "./phrases";

export const SLOTS = Object.freeze(["Aim", "How", "I expect", "Doing", "Came back", "So", "Then"]);

/** The lenses: the words under each slot's label. The steps themselves are instructions (decision 10), the same under every lens. */
export const LENSES = Object.freeze({
  investigation: { name: "Investigation", words: ["question", "method", "hypothesis", "experiment", "findings", "conclusion", "revise"] },
  workshop: { name: "Workshop", words: ["brief", "approach", "intent", "studies", "what the work shows", "crit", "revise"] },
  dialogue: { name: "Dialogue", words: ["what I’m asking", "line of reasoning", "my position", "reasons, objections", "what each settled", "synthesis", "follow-up"] },
  expedition: { name: "Expedition", words: ["destination", "route", "expected arrival", "legs, scouting", "field notes", "reckoning", "re-route"] },
  kata: { name: "Kata", words: ["target", "plan", "I expect", "experiments", "what happened", "what I learned", "next target"] },
});
export const LENS_ORDER = Object.freeze(Object.keys(LENSES));
const DEFAULT_LENS = "investigation";

/** The goal's lens (Investigation unless it chose another). */
export const lensOf = (goal) => LENSES[goal?.unit?.lens] ?? LENSES[DEFAULT_LENS];
/** The lens after this one, round the list: what the lens chip changes to. */
export const nextLens = (goal) => LENS_ORDER[(LENS_ORDER.indexOf(goal?.unit?.lens in LENSES ? goal.unit.lens : DEFAULT_LENS) + 1) % LENS_ORDER.length];

const own = (goals, id) => (goals && Object.prototype.hasOwnProperty.call(goals, id) ? goals[id] : undefined);

/** The lens a unit is seen through. Refused (the same goals) for a goal that is not a unit, a removed one, or an unknown lens. */
export function setUnit(goals, { id, lens } = {}) {
  const g = own(goals, id);
  if (!g || !g.unit || g.status === "removed" || !(lens in LENSES) || g.unit.lens === lens) return goals;
  return { ...goals, [id]: { ...g, unit: { ...g.unit, lens } } };
}

/**
 * Which slot each step of the general routine is (decision 11, Revision 98), by what it gives or runs: what done means,
 * the questions and the guess are I expect; the plan and the steps too big for one sitting are How; working those out
 * and what came of it are Doing (Revision 99); setting the guess beside what came of it is Came back; what it comes
 * to, what still falls short and what to do differently are So; the improvement is Then. A step the person added is under the slot before it.
 */
const SLOT_BY = Object.freeze({ "criterion · done": 2, hypothesis: 2, "next step · sub": 1, "aim · sub": 1, "finding · sub": 3, finding: 3, "the gaps": 4, claim: 5, "counterpoint · open": 5, "doubt · method": 5, "claim · revised": 6 });
const SLOT_OF_RUN = Object.freeze({});
function slotFor(item) {
  const run = slotOf(item);
  if (run) return SLOT_OF_RUN[nameKey(run)];
  return SLOT_BY[nameKey(outOf(item) ?? "")];
}

/** What a run gave at its top level at one step: each value's lines, joined. */
function gaveAt(run, itemId, given = new Set()) {
  // What the routine was given (its aim, at its first step) is not what a step gave.
  const vals = (run?.values ?? []).filter((v) => v.level === 0 && v.item === itemId && v.items?.length && !given.has(nameKey(v.name)));
  // The latest of each name: a step answered again replaces what it gave.
  const byName = new Map();
  for (const v of vals) byName.set(v.name, v.items);
  return [...byName.values()].flat().join(" · ");
}

/**
 * The goal's run as an outline of its routine's top-level steps, each `done` (with what it gave), `here` (the step being
 * worked, opened in place), or `later`, and `slot`: which of the seven it is (the one before it for a step of the
 * person's own). An ended run is all done.
 */
export function unitOutline(data, goal) {
  if (!goal?.routineId) return [];
  const run = goal.runId ? readRun(data, goal.runId) : undefined;
  const ended = !!run?.endedAt;
  const rows = goalPlan(data, goal.routineId, ended ? undefined : goal.runId);
  const routine = readRoutine(data, goal.routineId);
  const items = routine?.items ?? [];
  const given = new Set((routine?.sig?.takes ?? []).map(nameKey));
  // What each name holds at the top of the run (one value, as a step card says it): the outline reads in the goal's
  // own words, not "my aim"; a way chosen at a decision is named, not every way it could have been.
  const values = {};
  for (const v of run?.values ?? []) if (v.level === 0 && v.items?.length === 1) values[v.name] = v.items;
  let slot = 0;
  return rows.map((r) => {
    const state = ended || r.done ? "done" : r.here ? "here" : "later";
    const gave = state === "done" ? gaveAt(run, r.itemId, given) : "";
    const item = items.find((i) => i.id === r.itemId);
    slot = slotFor(item) ?? slot;
    const chosen = slotOf(item) ? Object.entries(values).find(([k]) => nameKey(k) === nameKey(slotOf(item)))?.[1]?.[0] : undefined;
    const text = chosen ?? (item && !isRef(item) && !slotOf(item) && (item.text ?? item.wait) !== undefined ? stepText(item.text ?? item.wait, values) : r.text);
    const { done: _d, here: _h, ...rest } = r;
    return { ...rest, text, state, slot, ...(gave && { gave }) };
  });
}
