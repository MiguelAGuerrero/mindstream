// Steps that arrive as a list, written in with the engine's edits (slice 3).
import { describe, expect, it } from "vitest";
import { editRoutine, readRoutine, runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { runnerView } from "../engine/runView";
import { linesHaveShape, linesInto, routineFromSteps, stepsInto } from "./fromSteps";
import { readNotation } from "./notation";
import { routineList } from "./routineViews";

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

  it("a routine written in the lines is made a routine of the breakdown's own, run each round with that round's item", () => {
    const { env, runId, seq, data, item } = start("Test the release");
    const read = readNotation("To test a {feature}:\n  Open {feature}\n  Note the {result}\nList the {tests}\nFor every test:\n  Test the {test}\nSum up the {results}", { inline: true });
    const r = linesInto(data, seq, item, read, env);
    expect(r.ok).toBe(true);
    const local = Object.values(r.data.routines).filter((x) => x.local);
    expect(local).toHaveLength(1);
    // (Kept inside the breakdown its lines wrote: the focus keeps itself as the step they are under.)
    expect(local[0]).toMatchObject({ words: "Test a feature", named: true, ownedBy: r.seq });
    expect(readRoutine(r.data, local[0].id).items.map((i) => i.text)).toEqual(["Open {feature}", "Note the result"]);
    expect(readRoutine(r.data, local[0].id).sig).toEqual({ takes: ["feature"], gives: ["result"] });
    // Never listed with the person's routines, and not given a tile on Home when nothing runs it any more.
    expect(routineList(r.data).some((x) => x.id === local[0].id)).toBe(false);
    const loop = readRoutine(r.data, r.seq).items.find((i) => i.ref);
    const call = readRoutine(r.data, loop.ref).items[0];
    const gone = editRoutine(r.data, loop.ref, { kind: "remove", item: call.id }, env());
    expect(gone.ok).toBe(true);
    expect(gone.data.routines[local[0].id].home).toBeFalsy();

    let v = runnerView(r.data, runId);
    expect(v.step.words).toBe("List the tests");
    let d = runVerb(r.data, { kind: "value", runId, name: "tests", text: "", items: ["login", "export"], item: v.step.itemId }, env());
    // Into the first round, and into the routine it runs: its first step, on that round's test.
    for (let k = 0; k < 4 && !/^Open/.test(runnerView(d.data, runId).step.words); k++) {
      const moves = runnerView(d.data, runId).moves;
      d = runVerb(d.data, { kind: moves.stepIn ? "stepIn" : "next", runId }, env());
      expect(d.ok).toBe(true);
    }
    v = runnerView(d.data, runId);
    expect(v.step.words).toBe("Open {feature}");
    expect(v.values.find((x) => x.name === "feature")).toMatchObject({ text: "login" });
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

describe("a focus broken down into threads (Revision 121)", () => {
  it("lines with an In any order block make the step's breakdown hold it; the run rests on its row to choose", () => {
    const env = counterEnv();
    let d = runVerb(emptyData(), { kind: "task", words: "Resolve the open issues" }, env());
    const runId = d.runId;
    const seq = d.routineId;
    d = runVerb(d.data, { kind: "resume", runId }, env());
    const item = readRoutine(d.data, seq).items[0].id;
    const read = readNotation("In any order:\n  Login loops after sleep\n  Export crashes on images", { inline: true });
    expect(linesHaveShape(read)).toBe(true);
    const r = linesInto(d.data, seq, item, read, env);
    expect(r.ok).toBe(true);
    // (As with lines that open on a For every: the run stays on the step, and Step in goes into its block.)
    expect(runnerView(r.data, runId).moves.stepIn).toBe(true);
    const v = runnerView(runVerb(r.data, { kind: "stepIn", runId }, env()).data, runId);
    expect(v.step.words).toBe("In any order");
    expect(v.choose.parts.map((p) => [p.words, p.state])).toEqual([["Login loops after sleep", "new"], ["Export crashes on images", "new"]]);
  });
});

// Revision 120's follow-up: the lines written for a step, kept as how its verb is done ("Keep as how I skim").
describe("lines kept as how a step's verb is done", () => {
  it("names the routine by the verb and what the step hands it", async () => {
    const { verbRoutineWords } = await import("./fromSteps");
    expect(verbRoutineWords("Skim the chapter")).toEqual({ words: "Skim a chapter", input: "chapter" });
    expect(verbRoutineWords("Quickly skim the {chapter}")).toEqual({ words: "Skim a chapter", input: "chapter" });
    expect(verbRoutineWords("Skim")).toEqual({ words: "Skim", input: "" });
    expect(verbRoutineWords("{x} first")).toBeNull();
    // Words that do not read as a thing hand no value: the routine is named by its verb.
    expect(verbRoutineWords("Say what would be true instead")).toEqual({ words: "Say", input: "" });
  });

  it("keeps a kept routine on its own, for ThinkPad's Break it down (no step to run it)", async () => {
    const { keptVerbRoutine } = await import("./fromSteps");
    const env = counterEnv();
    const r = keptVerbRoutine(emptyData(), "Read the headings of the chapter\nNote what repeats", [], "Skim the chapter", env);
    expect(r.ok).toBe(true);
    expect(readRoutine(r.data, r.routineId)).toMatchObject({ words: "Skim a chapter", sig: { takes: ["chapter"], gives: [] } });
    expect(keptVerbRoutine(emptyData(), "", [], "Skim the chapter", env)).toMatchObject({ ok: false, reason: "empty" });
    expect(keptVerbRoutine(emptyData(), "Look", [], "{x} first", env)).toMatchObject({ ok: false, reason: "no-verb" });
  });

  // Routines' lines: a step's indented lines become a "To …:" block above it, and the step runs it.
  it("turns a step and the lines under it into a To-block the step runs, read back with no problem", async () => {
    const { keepLinesAs } = await import("./fromSteps");
    const text = "List the {chapters}\nSkim the chapter\n  Read the headings of the chapter\n\n  Note what repeats\nSum it up";
    const r = keepLinesAs(text, 2);
    expect(r.text).toBe('List the {chapters}\nTo skim a {chapter}:\n  Read the headings of {chapter}\n\n  Note what repeats\nSkim "the chapter"\nSum it up');
    expect(r.words).toBe("Skim a chapter");
    expect(r.text.slice(0, r.caret).endsWith('Skim "the chapter"')).toBe(true);
    const read = readNotation(r.text, { inline: true });
    expect(read.problems).toEqual([]);
    expect(read.tree.map((n) => n.kind)).toEqual(["step", "def", "call", "step"]);
  });

  it("writes the block above the top-level line a nested step stands in, keeping the step's indent", async () => {
    const { keepLinesAs } = await import("./fromSteps");
    const r = keepLinesAs("List the {chapters}\nFor every chapter in {chapters}:\n  Skim the page\n    Read the headings of the page\n  Note it", 3);
    expect(r.text).toBe('List the {chapters}\nTo skim a {page}:\n  Read the headings of {page}\nFor every chapter in {chapters}:\n  Skim "the page"\n  Note it');
  });

  it("is not offered for a step with nothing under it, words it cannot hand, or a block of that name already", async () => {
    const { keepLinesAs } = await import("./fromSteps");
    expect(keepLinesAs("Skim the chapter\nNote it", 1)).toBeNull();
    expect(keepLinesAs("Say what would be true instead\n  Write one sentence", 1)).toBeNull();
    expect(keepLinesAs("To skim a {chapter}:\n  Look\nSkim the page\n  Read it", 3)).toBeNull();
    expect(keepLinesAs("For every x in {xs}:\n  Look", 1)).toBeNull();
    expect(keepLinesAs("Skim", 5)).toBeNull();
  });

  it("makes a kept routine of the lines, taking what the step hands it, and the step runs it", async () => {
    const { verbInto } = await import("./fromSteps");
    const env = counterEnv();
    let d = runVerb(emptyData(), { kind: "task", words: "Skim the chapter" }, env());
    const runId = d.runId;
    const seq = d.routineId;
    d = runVerb(d.data, { kind: "resume", runId }, env());
    const item = readRoutine(d.data, seq).items[0].id;
    const r = verbInto(d.data, seq, item, "Read the headings of the chapter\nNote what repeats", [], "Skim the chapter", env);
    expect(r.ok).toBe(true);
    const made = readRoutine(r.data, r.routineId);
    expect(made).toMatchObject({ words: "Skim a chapter", named: true });
    expect(made.sig).toEqual({ takes: ["chapter"], gives: [] });
    expect(made.items.map((i) => i.text)).toEqual(["Read the headings of {chapter}", "Note what repeats"]);
    expect(routineList(r.data).map((x) => x.words)).toContain("Skim a chapter");
    // The step runs it, handed "the chapter".
    expect(readRoutine(r.data, r.seq).items[0]).toMatchObject({ ref: r.routineId, with: [{ input: "chapter", typed: "the chapter" }] });
    const stepped = runVerb(r.data, { kind: "stepIn", runId }, env());
    expect(runnerView(stepped.data, runId).step.parts.map((p) => p.text ?? p.value).join("")).toContain("the chapter");
  });

  it("is refused for lines with a problem, changing nothing", async () => {
    const { verbInto } = await import("./fromSteps");
    const env = counterEnv();
    let d = runVerb(emptyData(), { kind: "task", words: "Skim the chapter" }, env());
    const seq = d.routineId;
    const item = readRoutine(d.data, seq).items[0].id;
    const r = verbInto(d.data, seq, item, "Read it\nGives {nothing}", [], "Skim the chapter", env);
    expect(r).toMatchObject({ ok: false, reason: "lines" });
    expect(r.data).toBe(d.data);
  });
});
