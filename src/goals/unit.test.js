// The investigate unit (docs/general-routine-proposal.md, decisions 6 and 7): a goal seen as Aim · How · I expect ·
// Doing · Came back · So · Then. How is a routine and Doing is its run, read from the engine; Goals keeps only what the
// engine lacks: what the person expects, what it all comes to (So), and the lens. Pure.
import { describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useGoalsStore } from "./store/goalsStore";
import { useRunbookStore } from "../runbook/store/runbookStore";
import { readRun } from "../engine/run";
import { goalStep } from "./goalView";
import { createGoal } from "./goalModel";
import { LENSES, SLOTS, cameBack, lensOf, setUnit, unitOutline } from "./unit";

let n = 0;
const env = () => ({ now: `2026-12-05T10:00:0${n}Z`, makeId: () => `g${++n}` });

describe("the unit's words", () => {
  it("has seven slots whose labels never change; a lens only sets the words under them", () => {
    expect(SLOTS).toEqual(["Aim", "How", "I expect", "Doing", "Came back", "So", "Then"]);
    for (const l of Object.values(LENSES)) {
      expect(l.words).toHaveLength(7);
      expect(l.expect).toMatch(/…$/);
      expect(l.so).toMatch(/…$/);
    }
    expect(lensOf({ unit: {} }).name).toBe("Investigation");
    expect(lensOf({ unit: { lens: "workshop" } }).words[1]).toBe("approach");
    expect(lensOf({ unit: { lens: "nonsense" } }).name).toBe("Investigation");
  });
});

describe("what Goals keeps for a unit", () => {
  it("a new goal can be made as a unit; one made before has none and keeps its old screen", () => {
    n = 0;
    const a = createGoal({}, { aim: "Sam's 30th", kind: "make", routineId: "R", unit: true }, env());
    expect(a.goals[a.id].unit).toEqual({});
    const b = createGoal(a.goals, { aim: "An old goal", kind: "make", routineId: "R" }, env());
    expect(b.goals[b.id].unit).toBeUndefined();
  });

  it("keeps I expect, So and the lens; the same object back when nothing changes; refused for a goal that is not a unit", () => {
    n = 0;
    const { goals, id } = createGoal({}, { aim: "Sam's 30th", kind: "make", routineId: "R", unit: true }, env());
    const g1 = setUnit(goals, { id, expect: "Food is the big job" });
    expect(g1[id].unit).toEqual({ expect: "Food is the big job" });
    expect(setUnit(g1, { id, expect: "Food is the big job" })).toBe(g1);
    const g2 = setUnit(g1, { id, so: "On budget so far", lens: "workshop" });
    expect(g2[id].unit).toEqual({ expect: "Food is the big job", so: "On budget so far", lens: "workshop" });
    expect(setUnit(g2, { id, lens: "nonsense" })).toBe(g2);
    const g3 = setUnit(g2, { id, so: "  " });
    expect(g3[id].unit).toEqual({ expect: "Food is the big job", lens: "workshop" });
    const old = createGoal(g3, { aim: "Old", kind: "make", routineId: "R" }, env());
    expect(setUnit(old.goals, { id: old.id, expect: "x" })).toBe(old.goals);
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
  const r = goals.startGoal({ aim: "Sam's 30th", kind: "decide" });
  for (let k = 0; k < steps; k++) {
    const v = goalStep(rb.data, r.runId);
    if (v.canBegin) rb.stepIn({ runId: r.runId });
    else {
      if (v.field) rb.typeValue({ runId: r.runId, item: v.step.itemId, name: v.field.name, text: `answer ${k}` });
      rb.nextStep({ runId: r.runId });
    }
  }
  return { data: rb.data, goal: goals.goals[r.id], rb };
}

describe("Doing: the run as an outline", () => {
  it("each top-level step is done (with what it gave), here, or later", async () => {
    const { data, goal } = await walked(0);
    const rows = unitOutline(data, goal);
    expect(rows.slice(0, 3).map((r) => [r.state, r.gave ?? ""])).toEqual([["done", "Sam's 30th"], ["here", ""], ["later", ""]]);
    expect(rows.every((r) => r.itemId)).toBe(true);
    expect(rows.filter((r) => r.state === "here")).toHaveLength(1);
  });

  it("what a step gave is read back; an ended run is all done", async () => {
    const { data, goal, rb } = await walked(1);
    expect(unitOutline(data, goal)[1]).toMatchObject({ state: "done", gave: "answer 0" });
    expect(rb.endRun({ runId: goal.runId }).ok).toBe(true);
    expect(readRun(rb.data, goal.runId).endedAt).toBeTruthy();
    expect(unitOutline(rb.data, goal).every((r) => r.state === "done")).toBe(true);
  });

  it("Came back counts what the done steps gave", async () => {
    const { data, goal } = await walked(1);
    const cb = cameBack(unitOutline(data, goal));
    expect(cb.count).toBe(2);
    expect(cb.items.map((x) => x.gave)).toEqual(["Sam's 30th", "answer 0"]);
  });
});
