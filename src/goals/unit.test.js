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
import { LENSES, REVIEW_KEY, SLOTS, WORK_KEY, cameBack, lensOf, reviewGiven, reviewOf, reviewWays, setUnit, unitOutline } from "./unit";
import { partsAt } from "./goalModel";

let n = 0;
const env = () => ({ now: `2026-12-05T10:00:0${n}Z`, makeId: () => `g${++n}` });

describe("the unit's words", () => {
  it("has seven slots whose labels never change; a lens only sets the words under them", () => {
    expect(SLOTS).toEqual(["Aim", "How", "I expect", "Doing", "Came back", "So", "Then"]);
    for (const l of Object.values(LENSES)) {
      expect(l.words).toHaveLength(7);
      // Decision 8: an instruction, not a sentence to finish, and not in the first person.
      for (const x of [l.expect, l.so]) {
        expect(x).not.toMatch(/[…?]$/);
        expect(x).not.toMatch(/\b(I|my|me)\b/);
        expect(x).toMatch(/^(State|Say|Put)\b/);
      }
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

// Decision 8: review is a suite of strategies, offered where what came back meets what it was for. Each is a routine
// of instructions, run as a part of the goal, and gives what it all comes to, the work still open, and what to keep and
// change in how the work is done.
describe("review, at the point where something came back", () => {
  it("offers the library's strategies; the one against what was expected only once I expect is written", async () => {
    const { data, goal } = await walked(1);
    const names = reviewWays(data, goal).map((w) => w.name);
    expect(names).toContain("After-action review");
    expect(names).not.toContain("Expected against got");
    const withExpect = { ...goal, unit: { expect: "A dinner, not a party" } };
    expect(reviewWays(data, withExpect).map((w) => w.name)).toContain("Expected against got");
  });

  it("starts a strategy from the unit: its aim, what was expected, and what came back, one line a step", async () => {
    const { data, goal } = await walked(1);
    const g = { ...goal, unit: { expect: "A dinner, not a party" } };
    const way = reviewWays(data, g).find((w) => w.name === "Expected against got");
    const given = reviewGiven(data, way, g, cameBack(unitOutline(data, g)));
    expect(given.map((x) => x.name)).toEqual(["aim", "hypothesis", "finding"]);
    expect(given[1].items).toEqual(["A dinner, not a party"]);
    expect(given[2].items.at(-1)).toMatch(/→ answer 0$/);
  });

  it("run as a part: left halfway it is open; done, it gives So (filled in when empty), new work, and changes to the way", async () => {
    const { data, goal, rb } = await walked(1);
    const goals = useGoalsStore();
    const way = reviewWays(data, goal).find((w) => w.name === "Plus and delta");
    const r = goals.startGoal({ way, aim: way.name, given: reviewGiven(rb.data, way, goal, cameBack(unitOutline(rb.data, goal))), partOf: { goal: goal.id, key: REVIEW_KEY, ask: way.name, need: "claim" } });
    expect(r.ok).toBe(true);
    expect(reviewOf(goals.goals, goal.id)).toMatchObject({ id: r.id, status: "open", so: "", work: [] });
    const say = { "the pluses": ["Asked early"], "the deltas": ["Book sooner"], claim: ["A dinner for eight"], "next step": ["Book the room", "Nothing"], "strength · method": ["Ask early"], "doubt · method": ["Book before choosing the menu"] };
    for (let k = 0; k < 20; k++) {
      const v = goalStep(rb.data, r.runId);
      if (!v || v.ended) break;
      if (v.canBegin) rb.stepIn({ runId: r.runId });
      else {
        const items = say[v.field?.name] ?? ["x"];
        if (v.field) rb.typeValue({ runId: r.runId, item: v.step.itemId, name: v.field.name, text: items.join("\n"), ...(v.field.list && { items }) });
        rb.nextStep({ runId: r.runId });
      }
    }
    expect(readRun(rb.data, r.runId).endedAt).toBeTruthy();
    expect(goals.finishGoal({ id: r.id }).ok).toBe(true);
    expect(reviewOf(goals.goals, goal.id)).toMatchObject({ status: "done", so: "A dinner for eight", work: ["Book the room"], keep: ["Ask early"], change: ["Book before choosing the menu"] });
    expect(goals.goals[goal.id].unit.so).toBe("A dinner for eight");
  });

  it("a So the person wrote is never replaced by a review", async () => {
    const { goal } = await walked(1);
    const goals = useGoalsStore();
    goals.setUnit({ id: goal.id, so: "Mine" });
    const rb = useRunbookStore();
    const way = reviewWays(rb.data, goal).find((w) => w.name === "Plus and delta");
    const r = goals.startGoal({ way, aim: way.name, given: reviewGiven(rb.data, way, goal, cameBack(unitOutline(rb.data, goal))), partOf: { goal: goal.id, key: REVIEW_KEY, ask: way.name, need: "claim" } });
    rb.endRun({ runId: r.runId });
    goals.finishGoal({ id: r.id });
    expect(goals.goals[goal.id].unit.so).toBe("Mine");
  });

  it("the work a review left open comes back here once it is done", () => {
    const rows = [{ state: "done", text: "Narrow it", gave: "Where" }];
    const parts = [{ id: "p1", aim: "Book the room", status: "done", gave: "The Crown" }, { id: "p2", aim: "Ask Sam", status: "open" }];
    expect(cameBack(rows, parts)).toEqual({ count: 2, items: [{ text: "Narrow it", gave: "Where" }, { text: "Book the room", gave: "The Crown", part: "p1" }] });
    expect(WORK_KEY).not.toBe(REVIEW_KEY);
    expect(partsAt({}, "x", WORK_KEY)).toEqual([]);
  });
});
