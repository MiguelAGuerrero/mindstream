// A routine run in a thread, shown through a view (roadmap Revision 79; proposal §4). A thread that has steps
// written into it remembers them as its routine and takes a view the routine fits; the text stays the source of
// truth; the last step's answer is the result. A routine thread starts nothing new: it is a thread on a passage.
// Expected values come from those decisions, never from running the code.
import { describe, expect, it } from "vitest";
import {
  createPad, setPadText, padForThread, enterReflect, drillIntoSpan, writeStepsInto, addPendingSlot, applySlot,
  routineAt, setThreadView, setRoutineAnswer, passRoutineStep,
} from "./thinkPadModel";
import { buildPadSnapshot, normalizePad } from "./padPersistenceMapper";
import { makeTestEnv } from "./__testkit__";

const steps = [
  { prompt: "What I believe that goes against this is…" },
  { prompt: "Where the two clash is…" },
  { prompt: "So what I think now is…" },
];

function withThread(env) {
  let pad = setPadText(createPad({ title: "doc", now: env.now }, env), { text: "Overload matters most." }, env);
  pad = enterReflect(pad, {}, env);
  const d = drillIntoSpan(pad, { parentThreadId: null, title: "Doubt it", selectionStart: 0, selectionEnd: 8, selectedText: "Overload" }, env);
  return { pad: d.pad, thread: d.frame };
}

describe("a routine in a thread", () => {
  it("a plain thread has none", () => {
    const env = makeTestEnv();
    const { pad, thread } = withThread(env);
    expect(routineAt(pad, thread.id)).toBe(null);
  });

  it("is remembered when its steps are written in, with the passage it was called on and a view it fits", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    pad = writeStepsInto(pad, { threadId: thread.id, steps }, env);
    const r = routineAt(pad, thread.id);
    expect(r.routine.given).toBe(true);
    expect(r.routine.steps.map((s) => s.prompt)).toEqual(steps.map((s) => s.prompt));
    expect(r.given).toBe("Overload");
    expect(r.view).toBe("side-by-side");
    expect(r.views).toEqual(["line", "side-by-side"]);
    expect(r.matched).toBe(true);
    expect(r.result).toBe("");
  });

  it("is remembered the same way when the steps come from the library", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    pad = addPendingSlot(pad, { handoffId: "h1", threadId: thread.id }, env);
    pad = applySlot(pad, { handoffId: "h1", steps }, env);
    expect(routineAt(pad, thread.id).routine.steps).toHaveLength(3);
  });

  it("an answer is written into the thread's text, under its prompt", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    pad = writeStepsInto(pad, { threadId: thread.id, steps }, env);
    pad = setRoutineAnswer(pad, { threadId: thread.id, index: 0, answer: "Most days I start late." }, env);
    expect(padForThread(pad, thread.id).text).toBe(
      "# What I believe that goes against this is…\n\nMost days I start late.\n\n# Where the two clash is…\n\n# So what I think now is…",
    );
  });

  it("the last step's answer is the result, and only that", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    pad = writeStepsInto(pad, { threadId: thread.id, steps }, env);
    pad = passRoutineStep(pad, { threadId: thread.id, index: 0, answer: "Most days I start late." }, env);
    pad = passRoutineStep(pad, { threadId: thread.id, index: 1, answer: "Short lists stall too." }, env);
    pad = setRoutineAnswer(pad, { threadId: thread.id, index: 2, answer: "Starting holds me back most." }, env);
    expect(routineAt(pad, thread.id).result).toBe(""); // typed, not yet passed
    pad = passRoutineStep(pad, { threadId: thread.id, index: 2, answer: "Starting holds me back most." }, env);
    expect(routineAt(pad, thread.id).result).toBe("Starting holds me back most.");
  });

  it("the same answer again, an unknown step or a plain thread change nothing", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    expect(setRoutineAnswer(pad, { threadId: thread.id, index: 0, answer: "x" }, env)).toBe(pad);
    pad = writeStepsInto(pad, { threadId: thread.id, steps }, env);
    pad = setRoutineAnswer(pad, { threadId: thread.id, index: 0, answer: "x" }, env);
    expect(setRoutineAnswer(pad, { threadId: thread.id, index: 0, answer: "x" }, env)).toBe(pad);
    expect(setRoutineAnswer(pad, { threadId: thread.id, index: 9, answer: "y" }, env)).toBe(pad);
  });

  it("the view can be changed to another the routine fits, and to no other", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    expect(setThreadView(pad, { threadId: thread.id, view: "line" }, env)).toBe(pad); // a plain thread has no view
    pad = writeStepsInto(pad, { threadId: thread.id, steps }, env);
    const lined = setThreadView(pad, { threadId: thread.id, view: "line" }, env);
    expect(routineAt(lined, thread.id).view).toBe("line");
    expect(setThreadView(lined, { threadId: thread.id, view: "line" }, env)).toBe(lined);
    expect(setThreadView(pad, { threadId: thread.id, view: "venn" }, env)).toBe(pad);
  });

  it("text rewritten by hand no longer matches: the view steps back and there is no result to take", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    pad = writeStepsInto(pad, { threadId: thread.id, steps }, env);
    pad = setPadText(pad, { padLocator: thread.id, text: "I rewrote all of it." }, env);
    const r = routineAt(pad, thread.id);
    expect(r.matched).toBe(false);
    expect(r.result).toBe("");
  });

  it("a second routine written into the thread follows the first; the result is its last step", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    pad = writeStepsInto(pad, { threadId: thread.id, steps: [steps[0]] }, env);
    pad = writeStepsInto(pad, { threadId: thread.id, steps: [steps[2]] }, env);
    expect(routineAt(pad, thread.id).routine.steps.map((s) => s.prompt)).toEqual([steps[0].prompt, steps[2].prompt]);
    pad = passRoutineStep(pad, { threadId: thread.id, index: 0, answer: "First." }, env);
    pad = passRoutineStep(pad, { threadId: thread.id, index: 1, answer: "The result." }, env);
    expect(routineAt(pad, thread.id).result).toBe("The result.");
  });

  it("unfolds one step at a time: only the open step takes an answer, and each works on what the last gave", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    pad = writeStepsInto(pad, { threadId: thread.id, steps }, env);
    let pipe = routineAt(pad, thread.id).pipe;
    expect(pipe.steps.map((s) => s.state)).toEqual(["open", "locked", "locked"]);
    expect(pipe.steps[0].takes).toEqual([{ label: "The passage", text: "Overload" }]);
    expect(setRoutineAnswer(pad, { threadId: thread.id, index: 1, answer: "too early" }, env)).toBe(pad);
    expect(passRoutineStep(pad, { threadId: thread.id, index: 1, answer: "too early" }, env)).toBe(pad);
    pad = passRoutineStep(pad, { threadId: thread.id, index: 0, answer: "Most days I start late." }, env);
    pipe = routineAt(pad, thread.id).pipe;
    expect(pipe.steps.map((s) => s.state)).toEqual(["done", "open", "locked"]);
    expect(pipe.steps[1].takes).toEqual([{ label: steps[0].prompt, text: "Most days I start late." }]);
  });

  it("an earlier answer changed sends the later steps round again, keeping what they held as last time", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    pad = writeStepsInto(pad, { threadId: thread.id, steps }, env);
    for (const [index, answer] of [[0, "a"], [1, "b"], [2, "c"]]) pad = passRoutineStep(pad, { threadId: thread.id, index, answer }, env);
    expect(routineAt(pad, thread.id).result).toBe("c");
    expect(passRoutineStep(pad, { threadId: thread.id, index: 0, answer: "a" }, env)).toBe(pad);
    pad = passRoutineStep(pad, { threadId: thread.id, index: 0, answer: "A" }, env);
    const r = routineAt(pad, thread.id);
    expect(r.result).toBe("");
    expect(r.pipe.steps.map((s) => [s.state, s.answer, s.before])).toEqual([["done", "A", ""], ["open", "", "b"], ["locked", "", "c"]]);
    const back = normalizePad(JSON.parse(JSON.stringify(buildPadSnapshot(pad))), { now: env.now });
    expect(routineAt(back, thread.id).pipe).toEqual(r.pipe);
  });

  it("survives being saved and loaded; a thread saved before this loads as a plain thread", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    const plain = normalizePad(JSON.parse(JSON.stringify(buildPadSnapshot(pad))), { now: env.now });
    expect(routineAt(plain, thread.id)).toBe(null);
    pad = writeStepsInto(pad, { threadId: thread.id, steps }, env);
    pad = setThreadView(pad, { threadId: thread.id, view: "line" }, env);
    const back = normalizePad(JSON.parse(JSON.stringify(buildPadSnapshot(pad))), { now: env.now });
    const r = routineAt(back, thread.id);
    expect(r.view).toBe("line");
    expect(r.routine).toEqual(routineAt(pad, thread.id).routine);
  });
});
