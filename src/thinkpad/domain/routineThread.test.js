// A routine run in a thread, shown through a view (roadmap Revision 79; proposal §4). A thread that has steps
// written into it remembers them as its routine and takes a view the routine fits; the text stays the source of
// truth; the last step's answer is the result. A routine thread starts nothing new: it is a thread on a passage.
// Expected values come from those decisions, never from running the code.
import { describe, expect, it } from "vitest";
import {
  createPad, setPadText, padForThread, enterReflect, drillIntoSpan, writeStepsInto, addPendingSlot, applySlot,
  routineAt, setThreadView, setRoutineAnswer, passRoutineStep, callFromStep, resolveThreadIntoParent, openItems, discardThread, setAsideThread,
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

// Miguel, 2026-12-05: "each step within a routine that's being embedded in the document itself should operate as any
// other routine and allow recursive calls or calls to other functions."
describe("a step calls a routine or a thread to do its work", () => {
  const pipe = [
    { prompt: "Say its one claim", gives: "The claim", takes: ["given"] },
    { prompt: "Say what would be true instead", gives: "The rival", takes: [0] },
    { prompt: "Rewrite the passage", gives: "The passage, rewritten", takes: ["given", 1] },
  ];
  const sub = [{ prompt: "List what it could mean" }, { prompt: "Name the one meant" }];
  const start = (env) => {
    let { pad, thread } = withThread(env);
    pad = writeStepsInto(pad, { threadId: thread.id, steps: pipe }, env);
    pad = passRoutineStep(pad, { threadId: thread.id, index: 0, answer: "Too much on is the cause." }, env);
    return { pad, thread };
  };

  it("opens a thread on what the step works on, running the routine called, and the step waits for it", () => {
    const env = makeTestEnv();
    const { pad, thread } = start(env);
    const made = callFromStep(pad, { threadId: thread.id, index: 1, steps: sub }, env);
    expect(made.frame).toBeTruthy();
    const child = routineAt(made.pad, made.frame.id);
    expect(child.given).toBe("Too much on is the cause.");
    expect(child.pipe.steps.map((s) => s.prompt)).toEqual(sub.map((s) => s.prompt));
    const parent = routineAt(made.pad, thread.id).pipe;
    expect(parent.steps[1].call).toEqual({ threadId: made.frame.id, title: "Say what would be true instead" });
    expect(parent.at).toBe(1);
    // While it is out, the step's answer is not typed over, and the call is an open item of the routine's thread.
    expect(setRoutineAnswer(made.pad, { threadId: thread.id, index: 1, answer: "typed over" }, env)).toBe(made.pad);
    expect(openItems(made.pad, thread.id).length).toBe(1);
  });

  it("what the called thread gives becomes the step's answer, for the person to pass", () => {
    const env = makeTestEnv();
    const { pad, thread } = start(env);
    const made = callFromStep(pad, { threadId: thread.id, index: 1, steps: sub }, env);
    let next = passRoutineStep(made.pad, { threadId: made.frame.id, index: 0, answer: "Two readings." }, env);
    next = passRoutineStep(next, { threadId: made.frame.id, index: 1, answer: "Starting late is the cause." }, env);
    const result = routineAt(next, made.frame.id).result;
    expect(result).toBe("Starting late is the cause.");
    next = resolveThreadIntoParent(next, { threadId: made.frame.id, result }, env).pad;
    const parent = routineAt(next, thread.id).pipe;
    expect(parent.steps[1].call).toBeUndefined();
    expect(parent.steps[1].answer).toBe("Starting late is the cause.");
    expect(parent.steps[1].state).toBe("open");
    next = passRoutineStep(next, { threadId: thread.id, index: 1, answer: parent.steps[1].answer }, env);
    expect(routineAt(next, thread.id).pipe.steps[2].takes[1]).toEqual({ label: "The rival", text: "Starting late is the cause." });
  });

  it("calls on what is already written when there is something, and a plain thread when no routine is named", () => {
    const env = makeTestEnv();
    const { pad, thread } = start(env);
    const drafted = setRoutineAnswer(pad, { threadId: thread.id, index: 1, answer: "Maybe it is the mornings" }, env);
    const made = callFromStep(drafted, { threadId: thread.id, index: 1 }, env);
    expect(routineAt(made.pad, made.frame.id)).toBe(null);
    expect(routineAt(made.pad, thread.id).pipe.steps[1].answer).toBe("Maybe it is the mornings");
  });

  it("a call backed out of leaves the step unanswered, not holding its own input", () => {
    const env = makeTestEnv();
    const { pad, thread } = start(env);
    const made = callFromStep(pad, { threadId: thread.id, index: 1 }, env);
    const left = discardThread(made.pad, made.frame.id, env);
    const step = routineAt(left, thread.id).pipe.steps[1];
    expect(step.call).toBeUndefined();
    expect(step.answer).toBe("");
    expect(routineAt(normalizePad(buildPadSnapshot(left)), thread.id).pipe.steps[1].answer).toBe("");
  });

  it("is refused for a step that is not the open one, and for one already out on a call", () => {
    const env = makeTestEnv();
    const { pad, thread } = start(env);
    expect(callFromStep(pad, { threadId: thread.id, index: 2 }, env).frame).toBe(null);
    expect(callFromStep(pad, { threadId: thread.id, index: 0 }, env).frame).toBe(null);
    const made = callFromStep(pad, { threadId: thread.id, index: 1 }, env);
    expect(callFromStep(made.pad, { threadId: thread.id, index: 1 }, env).frame).toBe(null);
  });

  // Miguel, 2026-12-05: a step is an abstraction answered as it stands, with the practice behind it there to drill
  // into: "I will drill down when I need that extra guidance", never as a required rhythm.
  describe("a step's own breakdown", () => {
    const withHow = [
      { prompt: "List every question it raises, one to a line", gives: "The questions", takes: ["given"], how: [
        { prompt: "Name its parts, one to a line", gives: "The parts", takes: ["given"] },
        { prompt: "Write what is not known about each as a question, one to a line", gives: "The questions", takes: [0] },
      ] },
      { prompt: "Name the one it most depends on", gives: "The key question", takes: ["given", 0], optionsFrom: 0, how: [
        { prompt: "Say what else each would settle", gives: "What each settles", takes: ["given"] },
        { prompt: "Name the one that settles the most", gives: "The key question", takes: [0], optionsFrom: "caller" },
      ] },
      { prompt: "Say what its answer is for", gives: "The use", takes: [1] },
    ];
    const begin = (env) => {
      let { pad, thread } = withThread(env);
      pad = writeStepsInto(pad, { threadId: thread.id, steps: withHow }, env);
      return { pad, thread };
    };

    it("is never required: the step is answered as it stands, and says it has a breakdown to drill into", () => {
      const env = makeTestEnv();
      let { pad, thread } = begin(env);
      expect(routineAt(pad, thread.id).pipe.steps.map((s) => s.how)).toEqual([true, true, false]);
      pad = passRoutineStep(pad, { threadId: thread.id, index: 0, answer: "How much is too much?\nWhy now?" }, env);
      expect(routineAt(pad, thread.id).pipe.at).toBe(1);
      expect(openItems(pad, thread.id)).toEqual([]);
    });

    it("drilled into, its steps run in a thread on what the step works on, and what they give is the step's answer", () => {
      const env = makeTestEnv();
      const { pad, thread } = begin(env);
      const made = callFromStep(pad, { threadId: thread.id, index: 0, own: true }, env);
      const child = routineAt(made.pad, made.frame.id);
      expect(child.given).toBe("Overload");
      expect(child.pipe.steps.map((s) => s.prompt)).toEqual(withHow[0].how.map((h) => h.prompt));
      let next = passRoutineStep(made.pad, { threadId: made.frame.id, index: 0, answer: "the load\nthe timing" }, env);
      next = passRoutineStep(next, { threadId: made.frame.id, index: 1, answer: "How much is too much?\nWhy now?" }, env);
      next = resolveThreadIntoParent(next, { threadId: made.frame.id, result: routineAt(next, made.frame.id).result }, env).pad;
      const step = routineAt(next, thread.id).pipe.steps[0];
      expect(step).toMatchObject({ state: "open", answer: "How much is too much?\nWhy now?" });
      expect(step.call).toBeUndefined();
    });

    it("a choice is still that choice: its breakdown ends by choosing from the same things", () => {
      const env = makeTestEnv();
      let { pad, thread } = begin(env);
      pad = passRoutineStep(pad, { threadId: thread.id, index: 0, answer: "How much is too much?\nWhy now?" }, env);
      expect(routineAt(pad, thread.id).pipe.steps[1].options).toEqual(["How much is too much?", "Why now?"]);
      // Any other call is not for a choice; its own breakdown is.
      expect(callFromStep(pad, { threadId: thread.id, index: 1 }, env).frame).toBe(null);
      const made = callFromStep(pad, { threadId: thread.id, index: 1, own: true }, env);
      expect(made.frame).toBeTruthy();
      let next = passRoutineStep(made.pad, { threadId: made.frame.id, index: 0, answer: "The first settles the second." }, env);
      const last = routineAt(next, made.frame.id).pipe.steps[1];
      expect(last.options).toEqual(["How much is too much?", "Why now?"]);
      next = passRoutineStep(next, { threadId: made.frame.id, index: 1, answer: "Why now?" }, env);
      next = resolveThreadIntoParent(next, { threadId: made.frame.id, result: routineAt(next, made.frame.id).result }, env).pad;
      expect(routineAt(next, thread.id).pipe.steps[1]).toMatchObject({ state: "open", answer: "Why now?" });
      // Kept across a save, breakdowns and all.
      const saved = normalizePad(buildPadSnapshot(next));
      expect(routineAt(saved, thread.id).pipe.steps.map((s) => s.how)).toEqual([true, true, false]);
    });

    it("is refused for a step with no breakdown, and set aside it leaves the step unanswered", () => {
      const env = makeTestEnv();
      let { pad, thread } = begin(env);
      const made = callFromStep(pad, { threadId: thread.id, index: 0, own: true }, env);
      // Left as it is, it is an open thread of the routine's (listed, and ended from there); set aside, the step is free again.
      expect(openItems(made.pad, thread.id).length).toBe(1);
      const left = setAsideThread(made.pad, { threadId: made.frame.id }, env);
      const step = routineAt(left, thread.id).pipe.steps[0];
      expect(step).toMatchObject({ state: "open", answer: "" });
      expect(step.call).toBeUndefined();
      pad = passRoutineStep(pad, { threadId: thread.id, index: 0, answer: "A?\nB?" }, env);
      pad = passRoutineStep(pad, { threadId: thread.id, index: 1, answer: "A?" }, env);
      expect(callFromStep(pad, { threadId: thread.id, index: 2, own: true }, env).frame).toBe(null);
    });
  });

  it("keeps the answers that stood through a change across a save", () => {
    const env = makeTestEnv();
    let { pad, thread } = withThread(env);
    const steps4 = [
      { prompt: "One", takes: ["given"] }, { prompt: "Two", takes: [0] }, { prompt: "Three", takes: ["given"] }, { prompt: "Four", takes: [1, 2] },
    ];
    pad = writeStepsInto(pad, { threadId: thread.id, steps: steps4 }, env);
    ["a", "b", "c", "d"].forEach((x, i) => { pad = passRoutineStep(pad, { threadId: thread.id, index: i, answer: x }, env); });
    pad = passRoutineStep(pad, { threadId: thread.id, index: 0, answer: "a2" }, env);
    const back = normalizePad(buildPadSnapshot(pad));
    expect(routineAt(back, thread.id).pipe.steps.map((s) => s.state)).toEqual(["done", "open", "done", "locked"]);
  });
});
