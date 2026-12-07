// Steps that arrive as a list, written in with the engine's edits (slice 3).
import { describe, expect, it } from "vitest";
import { editRoutine, readRoutine, runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { runnerView } from "../engine/runView";
import { linesHaveShape, linesInto, routineFromSteps, stepsInto } from "./fromSteps";
import { readNotation } from "./notation";

function counterEnv() {
  let n = 0;
  return () => ({ now: "2026-11-30T10:00:00.000Z", id: () => `s${++n}` });
}

describe("steps into a step (Decompose)", () => {
  // Revision 60 (Miguel): a focus broken down becomes its steps, one level — the
  // run's name is not repeated as a step above them.
  it("a focus broken down keeps itself as the step its smaller steps are under (Revision 103); a decision gives a value with its options", () => {
    const env = counterEnv();
    let d = runVerb(emptyData(), { kind: "task", words: "Plan the move" }, env());
    const runId = d.runId;
    const seq = d.routineId;
    d = runVerb(d.data, { kind: "resume", runId }, env());
    const item = readRoutine(d.data, seq).items[0].id;
    const r = stepsInto(d.data, seq, item, ["Find a van", { prompt: "Which day?", expects: "call", options: ["Sat", "Sun"] }], env);
    expect(r.ok).toBe(true);
    expect(r.seq).not.toBe(seq);
    const v = runnerView(r.data, runId);
    expect(v).toMatchObject({ depth: 2, level: "Plan the move" });
    expect(v.step.words).toBe("Find a van");
    expect(readRoutine(r.data, seq).items).toEqual([{ id: item, ref: r.seq }]);
    expect(readRoutine(r.data, r.seq).items.map((i) => i.text)).toEqual(["Find a van", "Which day?"]);
    expect(r.data.routines[r.seq].items[1]).toMatchObject({ text: "Which day?", out: "day", expects: "decide", options: ["Sat", "Sun"] });
    // After the last smaller step, back on the focus; Done with it ends the run.
    let n = runVerb(r.data, { kind: "next", runId }, env()).data;
    n = runVerb(n, { kind: "value", runId, name: "day", text: "Sat", item: readRoutine(n, r.seq).items[1].id }, env()).data;
    n = runVerb(n, { kind: "next", runId }, env()).data;
    expect(runnerView(n, runId)).toMatchObject({ depth: 1, returned: true, ends: true, step: { words: "Plan the move" } });
  });

  it("a step of a routine, or a focus already broken down, still breaks down one level down", () => {
    const env = counterEnv();
    let d = runVerb(emptyData(), { kind: "task", words: "Plan the move" }, env());
    const runId = d.runId;
    const seq = d.routineId;
    d = runVerb(d.data, { kind: "resume", runId }, env());
    const once = stepsInto(d.data, seq, readRoutine(d.data, seq).items[0].id, ["Find a van", "Pack"], env);
    const first = readRoutine(once.data, once.seq).items[0].id;
    const twice = stepsInto(once.data, once.seq, first, ["Call three firms", "Book one"], env);
    expect(twice.ok).toBe(true);
    expect(twice.seq).not.toBe(once.seq);
    const v = runnerView(twice.data, runId);
    expect(v).toMatchObject({ depth: 3, level: "Find a van" });
    expect(v.step.words).toBe("Call three firms");
  });

  it("refuses nothing to break into, and what the engine refuses", () => {
    const env = counterEnv();
    const d = runVerb(emptyData(), { kind: "task", words: "x" }, env());
    expect(stepsInto(d.data, d.routineId, readRoutine(d.data, d.routineId).items[0].id, ["", "  "], env)).toMatchObject({ ok: false, reason: "empty" });
    expect(stepsInto(d.data, d.routineId, "nope", ["a"], env).ok).toBe(false);
  });
});

describe("lines into a step (Break down written as a routine)", () => {
  const start = (words) => {
    const env = counterEnv();
    let d = runVerb(emptyData(), { kind: "task", words }, env());
    const runId = d.runId;
    const seq = d.routineId;
    d = runVerb(d.data, { kind: "resume", runId }, env());
    return { env, runId, seq, data: d.data, item: readRoutine(d.data, seq).items[0].id };
  };

  it("tells plain lines from lines with a shape", () => {
    expect(linesHaveShape(readNotation("Find a van\nPack"))).toBe(false);
    expect(linesHaveShape(readNotation("List the {tests}\nFor every test:\n  Run it"))).toBe(true);
    expect(linesHaveShape(readNotation("Pick a {day}"))).toBe(true);
  });

  it("a focus broken down into a For every: the list is asked, and each item is gone through", () => {
    const { env, runId, seq, data, item } = start("Test the release");
    const r = linesInto(data, seq, item, readNotation("List the {tests}\nFor every test:\n  Run {test}\n  Note what {broke}"), env);
    expect(r.ok).toBe(true);
    // (Revision 103: the focus keeps itself as the step its lines are under.)
    expect(r.seq).not.toBe(seq);
    expect(readRoutine(r.data, seq).items).toEqual([{ id: item, ref: r.seq }]);
    let v = runnerView(r.data, runId);
    expect(v.depth).toBe(2);
    expect(v.step.words).toBe("List the tests");
    let d = runVerb(r.data, { kind: "value", runId, name: "tests", text: "", items: ["login", "export"], item: v.step.itemId }, env());
    d = runVerb(d.data, { kind: "next", runId }, env());
    v = runnerView(d.data, runId);
    expect(v.step.words).toContain("Run");
    expect(v.values.find((x) => x.each)).toMatchObject({ name: "test", text: "login" });
  });

  it("a focus whose lines open on a For every is broken down one level, over a list the run already has", () => {
    const { env, runId, seq, data, item } = start("Check every page");
    const read = readNotation("For every page:\n  Open {page}", { known: ["pages"] });
    expect(read.blocking).toBe(false);
    const r = linesInto(data, seq, item, read, env);
    expect(r.ok).toBe(true);
    expect(r.seq).not.toBe(seq);
    const sub = readRoutine(r.data, r.seq);
    expect(sub.items).toHaveLength(1);
    expect(readRoutine(r.data, sub.items[0].ref).each).toMatchObject({ item: "page", list: "pages" });
  });

  it("refuses lines with a problem, and nothing", () => {
    const { env, seq, data, item } = start("x");
    expect(linesInto(data, seq, item, readNotation("For every test:\n  Run it"), env)).toMatchObject({ ok: false, reason: "lines" });
    expect(linesInto(data, seq, item, readNotation(""), env)).toMatchObject({ ok: false, reason: "empty" });
  });
});

describe("a routine from steps (a request that arrives with them)", () => {
  it("is made once and run again while its steps are the same; another list under the name gets its own", () => {
    const env = counterEnv();
    const steps = [{ prompt: "Gather", produces: "text" }, { prompt: "Decide", expects: "decide", options: ["A"] }];
    const one = routineFromSteps(emptyData(), "Research", steps, env);
    expect(one.ok).toBe(true);
    expect(readRoutine(one.data, one.routineId)).toMatchObject({ words: "Research", named: true });
    expect(one.data.routines[one.routineId].items[1]).toMatchObject({ out: "decide", options: ["A"] });
    const again = routineFromSteps(one.data, "Research", steps, env);
    expect(again.routineId).toBe(one.routineId);
    expect(again.data).toBe(one.data);
    const other = routineFromSteps(one.data, "Research", ["Something else"], env);
    expect(readRoutine(other.data, other.routineId).words).toBe("Research (2)");
    expect(routineFromSteps(emptyData(), "", steps, env).ok).toBe(false);
    // An edited routine of that name is not the same: a new one is made.
    const edited = editRoutine(one.data, one.routineId, { kind: "addStep", text: "More" }, env()).data;
    expect(routineFromSteps(edited, "Research", steps, env).routineId).not.toBe(one.routineId);
  });
});
