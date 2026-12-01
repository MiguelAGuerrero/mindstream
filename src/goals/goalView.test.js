// What the Goals page shows of a goal's run (Goals slice 5; docs/goals-design.md §14): one step in plain words, what
// it starts from and ends with, where you are, and the plan — none of the routine's notation.
import { describe, expect, it } from "vitest";
import { copyFromLibrary } from "../engine/library";
import { place, readRun, runVerb } from "../engine/run";

const routineOf = (d, runId) => place(d, readRun(d, runId)).frames[0].seq;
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

  it("every step has its own place, and a question that gives nothing has notes", () => {
    let { d, runId } = started();
    const first = goalStep(d, runId);
    expect(first.key).toBe(`Make something|${first.step.itemId}`);
    expect(first.notes).toBe(false);
    d = ok(d, { kind: "value", runId, name: "aim", text: "a song", item: first.step.itemId }).data;
    d = ok(d, { kind: "next", runId }).data;
    expect(goalStep(d, runId).notes).toBe(false); // a way of working to begin, not a question
    d = ok(d, { kind: "stepIn", runId }).data;
    for (let guard = 0; guard < 60; guard++) {
      const v = goalStep(d, runId);
      if (v.step.kind === "step" && !v.field) break;
      if (v.canBegin) d = ok(d, { kind: "stepIn", runId }).data;
      else {
        if (v.field) d = ok(d, { kind: "value", runId, name: v.field.name, text: "x", item: v.step.itemId }).data;
        d = ok(d, { kind: "next", runId }).data;
      }
    }
    const bare = goalStep(d, runId);
    expect(bare.step.kind).toBe("step");
    expect(bare.field).toBeNull();
    expect(bare.notes).toBe(true);
    expect(bare.key).toContain(bare.step.itemId);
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
      "Imagine your aim is finished and it didn’t work out. What went wrong? Add it to your early worries.",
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

// Review gap 2 (reports/goals-implementation-review.md §1.2): a list asked for inside one way of working and gone
// through by the routine that called it must still be a list, or the breakdown never starts.
describe("a list asked in one way of working and gone through by its caller", () => {
  function startedFrom(libId) {
    n = 0;
    const c = copyFromLibrary(emptyData(), libId, env());
    const s = ok(c.data, { kind: "start", routineId: c.routineId });
    return { d: s.data, runId: s.runId };
  }
  /** Walks on, answering every field with one line, until the field named `name` is in view. */
  function walkTo(d, runId, name, lists = true) {
    for (let guard = 0; guard < 400; guard++) {
      const v = goalStep(d, runId);
      if (v.field?.name === name && !v.canBegin) return d;
      if (v.canBegin) d = ok(d, { kind: "stepIn", runId }).data;
      else {
        if (v.field && (lists || !v.field.list)) d = ok(d, { kind: "value", runId, name: v.field.name, text: `some ${v.field.name}`, item: v.step.itemId }).data;
        d = ok(d, { kind: "next", runId }).data;
      }
    }
    throw new Error(`never reached ${name}`);
  }
  it.each([
    ["goal-make", "counterpoint · big"],
    ["goal-decide", "option"],
    ["goal-find", "source"],
  ])("%s: “%s” is a list field", (libId, name) => {
    let { d, runId } = startedFrom(libId);
    d = walkTo(d, runId, name);
    expect(goalStep(d, runId).field).toMatchObject({ name, list: true });
  });

  it("two big problems typed on two lines are two fixes, one at a time", () => {
    let { d, runId } = startedFrom("goal-make");
    d = walkTo(d, runId, "counterpoint · big");
    const v = goalStep(d, runId);
    d = ok(d, { kind: "value", runId, name: v.field.name, text: "No dates\nBooking is confusing", items: ["No dates", "Booking is confusing"], item: v.step.itemId }).data;
    d = ok(d, { kind: "next", runId }).data;
    d = walkTo(d, runId, "criterion · expected");
    expect(goalStep(d, runId).path).toContain("“No dates”");
    expect(goalStep(d, runId).step.text).toContain("“No dates”");
    expect(goalStep(d, runId).step.text).not.toContain("Booking");
    // Review gap 6: which one of how many, and where the run is in the plan.
    expect(goalStep(d, runId).crumbs).toEqual([{ text: "Make something" }, { text: "“No dates”", n: 1, of: 2 }, { text: "Fix a part" }]);
    const plan = goalPlan(d, readRun(d, runId).seqId ?? routineOf(d, runId), runId);
    expect(plan.filter((r) => r.here).map((r) => r.text)).toEqual(["For each of the big problems: Fix a part"]);
    expect(plan[0].done).toBe(true);
    expect(plan.at(-1).done).toBeFalsy();
  });

  // Review gap 8: a fix split into smaller fixes still works on the latest draft, one level down.
  it("a smaller fix of a fix starts from the latest draft", () => {
    let { d, runId } = startedFrom("goal-make");
    d = walkTo(d, runId, "draft");
    let v = goalStep(d, runId);
    d = ok(d, { kind: "value", runId, name: "draft", text: "Rough take one", item: v.step.itemId }).data;
    d = ok(d, { kind: "next", runId }).data;
    d = walkTo(d, runId, "counterpoint · big");
    v = goalStep(d, runId);
    d = ok(d, { kind: "value", runId, name: v.field.name, text: "No dates", items: ["No dates"], item: v.step.itemId }).data;
    d = ok(d, { kind: "next", runId }).data;
    d = walkTo(d, runId, "counterpoint · sub");
    v = goalStep(d, runId);
    d = ok(d, { kind: "value", runId, name: v.field.name, text: "Add a calendar\nSay the season", items: ["Add a calendar", "Say the season"], item: v.step.itemId }).data;
    d = ok(d, { kind: "next", runId }).data;
    d = walkTo(d, runId, "draft", false);
    v = goalStep(d, runId);
    expect(v.path).toContain("“Add a calendar”");
    expect(v.step.text).toContain("on a copy of “Rough take one”");
    expect(v.field.text).toBe("Rough take one");
    // The second smaller fix starts from what the first one left; the fix above them, from what the second left.
    d = ok(d, { kind: "value", runId, name: "draft", text: "Take two, with a calendar", item: v.step.itemId }).data;
    d = ok(d, { kind: "next", runId }).data;
    d = walkTo(d, runId, "draft", false);
    v = goalStep(d, runId);
    expect(v.path).toContain("“Say the season”");
    expect(v.step.text).toContain("on a copy of “Take two, with a calendar”");
    d = ok(d, { kind: "value", runId, name: "draft", text: "Take three, with the season", item: v.step.itemId }).data;
    d = ok(d, { kind: "next", runId }).data;
    d = walkTo(d, runId, "draft", false);
    v = goalStep(d, runId);
    expect(v.path).toEqual(["Make something", "“No dates”", "Fix a part", "Make it better"]);
    expect(v.step.text).toContain("on a copy of “Take three, with the season”");
  });
});
