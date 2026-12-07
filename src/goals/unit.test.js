// The unit as a view (docs/general-routine-proposal.md, decisions 6, 7 and 10): a goal is worked by the general
// routine, and Aim · How · I expect · Doing · Came back · So · Then are labels over its steps, in a lens's words. Goals
// keeps only the lens. Pure.
import { describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useGoalsStore } from "./store/goalsStore";
import { useRunbookStore } from "../runbook/store/runbookStore";
import { readRun } from "../engine/run";
import { goalStep } from "./goalView";
import { createGoal } from "./goalModel";
import { LENSES, SLOTS, lensOf, nextLens, setUnit, unitOutline } from "./unit";

let n = 0;
const env = () => ({ now: `2026-12-05T10:00:0${n}Z`, makeId: () => `g${++n}` });

describe("the unit's words", () => {
  it("has seven slots whose labels never change; a lens only sets the words under them", () => {
    expect(SLOTS).toEqual(["Aim", "How", "I expect", "Doing", "Came back", "So", "Then"]);
    for (const l of Object.values(LENSES)) expect(l.words).toHaveLength(7);
    expect(lensOf({ unit: {} }).name).toBe("Investigation");
    expect(lensOf({ unit: { lens: "workshop" } }).words[1]).toBe("approach");
    expect(lensOf({ unit: { lens: "nonsense" } }).name).toBe("Investigation");
    expect(nextLens({ unit: {} })).toBe("workshop");
  });

  it("keeps only the lens; the same object back when nothing changes; refused for a goal that is not a unit", () => {
    n = 0;
    const a = createGoal({}, { aim: "Sam's 30th", kind: "make", routineId: "R", unit: true }, env());
    expect(a.goals[a.id].unit).toEqual({});
    const g1 = setUnit(a.goals, { id: a.id, lens: "workshop" });
    expect(g1[a.id].unit).toEqual({ lens: "workshop" });
    expect(setUnit(g1, { id: a.id, lens: "workshop" })).toBe(g1);
    expect(setUnit(g1, { id: a.id, lens: "nonsense" })).toBe(g1);
    const old = createGoal(g1, { aim: "Old", kind: "make", routineId: "R" }, env());
    expect(old.goals[old.id].unit).toBeUndefined();
    expect(setUnit(old.goals, { id: old.id, lens: "kata" })).toBe(old.goals);
  });
});

// A real goal and run (the store's), walked a few steps: the outline is read from the engine, never copied.
async function walked(steps) {
  globalThis.indexedDB = new IDBFactory();
  setActivePinia(createPinia());
  const rb = useRunbookStore();
  const goals = useGoalsStore();
  await rb.hydrate();
  await goals.hydrate();
  const r = goals.startGoal({ aim: "Sam's 30th" });
  for (let k = 0; k < steps; k++) {
    const v = goalStep(rb.data, r.runId);
    if (v.canBegin) rb.stepIn({ runId: r.runId });
    else {
      const text = v.field?.options ? v.field.options[0] : `answer ${k}`;
      if (v.field) rb.typeValue({ runId: r.runId, item: v.step.itemId, name: v.field.name, text });
      rb.nextStep({ runId: r.runId });
    }
  }
  return { data: rb.data, goal: goals.goals[r.id], rb };
}

describe("the general routine's steps, under the seven labels", () => {
  it("each top-level step is done (with what it gave), here, or later, and under its slot", async () => {
    const { data, goal } = await walked(0);
    const rows = unitOutline(data, goal);
    expect(rows[0]).toMatchObject({ state: "here", slot: 2 });
    expect(rows.every((r) => r.itemId)).toBe(true);
    // Done, the questions raised and what they came to, and the guess · the plan, the steps too big for one sitting ·
    // working those out, what came of it · the guess beside what came of it · what it comes to, what still falls short,
    // what to change · the improvement (Revisions 98 and 99: no decisions).
    expect(rows.map((r) => SLOTS[r.slot])).toEqual(["I expect", "I expect", "I expect", "I expect", "How", "How", "Doing", "Doing", "Came back", "So", "So", "So", "Then"]);
  });

  it("what a step gave is read back; an ended run is all done", async () => {
    const { data, goal, rb } = await walked(6);
    expect(unitOutline(data, goal).slice(0, 6).map((r) => [r.state, r.gave])).toEqual([
      ["done", "answer 0"],
      ["done", "answer 1"],
      ["done", "answer 2"],
      ["done", "answer 3"],
      ["done", "answer 4"],
      ["done", "answer 5"],
    ]);
    expect(rb.endRun({ runId: goal.runId }).ok).toBe(true);
    expect(readRun(rb.data, goal.runId).endedAt).toBeTruthy();
    expect(unitOutline(rb.data, goal).every((r) => r.state === "done")).toBe(true);
  });
});
