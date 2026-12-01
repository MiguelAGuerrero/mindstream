// What the Goals page shows of a goal's run (Goals slice 5; docs/goals-design.md §14): one step in plain words, what
// it starts from and ends with, where you are, and the plan — none of the routine's notation.
import { describe, expect, it } from "vitest";
import { copyFromLibrary } from "../engine/library";
import { runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { goalPlan, goalStep } from "./goalView";

let n = 0;
const env = () => ({ now: "2026-12-01T10:00:00.000Z", id: () => `v${++n}` });
const ok = (d, verb) => {
  const r = runVerb(d, verb, env());
  expect(r.ok, `${JSON.stringify(verb)}: ${r.reason}`).toBe(true);
  return r;
};
function started() {
  n = 0;
  const c = copyFromLibrary(emptyData(), "goal-make", env());
  const s = ok(c.data, { kind: "start", routineId: c.routineId });
  return { d: s.data, runId: s.runId, routineId: c.routineId };
}

describe("one step, in plain words", () => {
  it("the first step asks the aim, and says it ends with it", () => {
    const { d, runId } = started();
    const v = goalStep(d, runId);
    expect(v.step).toMatchObject({ kind: "step", text: "What do you want to end up with? Say it in a sentence." });
    expect(v.field).toMatchObject({ name: "aim", label: "Your aim", list: false });
    expect(v.endsWith).toEqual(["your aim"]);
    expect(v.startsFrom).toEqual([]);
    expect(v.path).toEqual(["Make something"]);
  });

  it("a way of working is a part to begin, with what it is for", () => {
    let { d, runId } = started();
    d = ok(d, { kind: "value", runId, name: "aim", text: "a two-minute song", item: goalStep(d, runId).step.itemId }).data;
    d = ok(d, { kind: "next", runId }).data;
    const v = goalStep(d, runId);
    expect(v.step).toMatchObject({ kind: "part", text: "Shape it", about: "Who it’s for, what you’re borrowing from, your limits, and what “done enough” means." });
    expect(v.startsFrom).toEqual(["your aim"]);
    expect(v.endsWith).toEqual(["your outline", "what “done enough” means", "your limits", "your early worries"]);
    expect(v.canBegin).toBe(true);
  });

  it("inside it, the step reads with the aim filled in, and the path says where you are", () => {
    let { d, runId } = started();
    d = ok(d, { kind: "value", runId, name: "aim", text: "a two-minute song", item: goalStep(d, runId).step.itemId }).data;
    d = ok(d, { kind: "next", runId }).data;
    d = ok(d, { kind: "stepIn", runId }).data;
    const v = goalStep(d, runId);
    expect(v.step.text).toBe("Say what “a two-minute song” is and who it’s for, in one plain sentence a friend would get.");
    expect(v.startsFrom).toEqual(["your aim"]);
    expect(v.endsWith).toEqual(["your outline"]);
    expect(v.path).toEqual(["Make something", "Shape it"]);
    const shown = [v.step.text, ...v.startsFrom, ...v.endsWith, v.field.label, ...v.path];
    for (const t of shown) expect(t).not.toMatch(/[{}]|·/);
  });

  it("is null for a run that is not there", () => {
    expect(goalStep(emptyData(), "nope")).toBeNull();
  });
});

describe("the plan, in plain words", () => {
  it("lists what the goal will do, each way of working with what it is for, and never a brace", () => {
    const { d, routineId } = started();
    const plan = goalPlan(d, routineId);
    expect(plan.map((p) => p.text)).toEqual([
      "What do you want to end up with? Say it in a sentence.",
      "Shape it",
      "Imagine your aim is finished and it didn’t work out. What went wrong?",
      "Get a rough one out",
      "Look at it fresh",
      "For each of the big problems: Fix a part",
      "Is this still what you want to make? If you’d now make something else, write it down: it can be a goal of its own.",
      "Call it done",
      "What would you change?",
    ]);
    expect(plan[1].about).toMatch(/^Who it’s for/);
    for (const p of plan) for (const t of [p.text, p.about ?? ""]) expect(t).not.toMatch(/[{}]|·/);
  });
});
