import { describe, expect, it } from "vitest";
import { cleanSteps } from "../handoff/steps.js";
import { writeRoutineText, readRoutineText } from "./routineText.js";
import { givesName, takesOf, passed, pipeState, passStep, linesOf as _linesOf, optionsOf as _optionsOf } from "./pipe.js";

const steps = cleanSteps([
  { prompt: "Strip it to the bare claim", gives: "The claim", takes: ["given"] },
  { prompt: "Turn that into its opposite", gives: "Its opposite" },
  { prompt: "Say what the claim has to give up", takes: [0, 1] },
  { prompt: "Rewrite the claim", takes: [0, 2] },
]);
const routine = { given: true, steps };
const textOf = (answers) => writeRoutineText(steps, answers);

describe("what a step takes and gives", () => {
  it("a step keeps its name and its sources through cleaning; a plain step has neither", () => {
    expect(steps[0]).toMatchObject({ gives: "The claim", takes: ["given"] });
    expect(steps[1].takes).toBeUndefined();
    expect(cleanSteps([{ prompt: "x", takes: ["nonsense", -1, 2, 2, "given"] }])[0].takes).toEqual([2, "given"]);
  });

  it("is known by its name, else by its prompt", () => {
    expect(givesName(steps[0])).toBe("The claim");
    expect(givesName(steps[2])).toBe("Say what the claim has to give up");
  });

  it("by default takes the step before it; the first takes what was given, when something was", () => {
    expect(takesOf(routine, 0)).toEqual(["given"]);
    expect(takesOf(routine, 1)).toEqual([0]);
    expect(takesOf(routine, 3)).toEqual([0, 2]);
    expect(takesOf({ given: false, steps }, 0)).toEqual([]);
    expect(takesOf({ given: false, steps: cleanSteps(["a", "b"]) }, 0)).toEqual([]);
  });

  it("never takes from itself or a later step", () => {
    const odd = { given: true, steps: cleanSteps([{ prompt: "a", takes: [0, 1] }, { prompt: "b", takes: [1, 0] }]) };
    expect(takesOf(odd, 0)).toEqual([]);
    expect(takesOf(odd, 1)).toEqual([0]);
  });
});

describe("a pipe unfolds one step at a time", () => {
  it("starts with the first step open on what was given, and the rest locked", () => {
    const pipe = pipeState(routine, { text: textOf([]), given: "Overload holds me back." });
    expect(pipe.at).toBe(0);
    expect(pipe.steps.map((s) => s.state)).toEqual(["open", "locked", "locked", "locked"]);
    expect(pipe.steps[0].takes).toEqual([{ label: "The passage", text: "Overload holds me back." }]);
    expect(pipe.finished).toBe(false);
    expect(pipe.result).toBe("");
  });

  it("a later step works on what the earlier ones gave, not on the passage", () => {
    const pipe = pipeState(routine, { text: textOf(["Too much is the cause.", "Too much is not the cause."]), given: "p", at: 2 });
    expect(pipe.steps.map((s) => s.state)).toEqual(["done", "done", "open", "locked"]);
    expect(pipe.steps[2].takes).toEqual([
      { label: "The claim", text: "Too much is the cause." },
      { label: "Its opposite", text: "Too much is not the cause." },
    ]);
  });

  it("typing in the open step does not pass it", () => {
    const pipe = pipeState(routine, { text: textOf(["half a thou"]), given: "p", at: 0 });
    expect(pipe.steps[0]).toMatchObject({ state: "open", answer: "half a thou" });
  });

  it("passing the open step moves on by one; a locked step or an empty answer cannot be passed", () => {
    const one = passStep(routine, { text: textOf([]), at: 0 }, 0, " The claim. ");
    expect(one.at).toBe(1);
    expect(readRoutineText(one.text, steps).answers[0]).toBe("The claim.");
    expect(passStep(routine, { text: one.text, at: 1 }, 2, "early")).toBeNull();
    expect(passStep(routine, { text: one.text, at: 1 }, 1, "   ")).toBeNull();
  });

  it("the last output is the result, once every step has been passed", () => {
    const text = textOf(["a", "b", "c", "The claim, rewritten."]);
    expect(pipeState(routine, { text, at: 3 }).result).toBe("");
    const done = pipeState(routine, { text, at: 4 });
    expect(done.finished).toBe(true);
    expect(done.result).toBe("The claim, rewritten.");
  });

  it("a thread from before this, with no place kept, stands after its answered steps", () => {
    expect(passed(routine, ["a", "b", "", "d"], undefined)).toBe(2);
  });

  it("a text rewritten by hand is not this pipe", () => {
    expect(pipeState(routine, { text: "Just some writing.", at: 1 }).matched).toBe(false);
    expect(passStep(routine, { text: "Just some writing.", at: 0 }, 0, "x")).toBeNull();
  });
});

describe("changing an earlier answer", () => {
  const full = { text: textOf(["a", "b", "c", "d"]), at: 4 };

  it("means going through the later steps again: they are emptied and locked, and what they held is kept as last time", () => {
    const next = passStep(routine, full, 1, "B");
    expect(next.at).toBe(2);
    expect(readRoutineText(next.text, steps).answers).toEqual(["a", "B", "", ""]);
    expect(next.before).toEqual({ 2: "c", 3: "d" });
    const pipe = pipeState(routine, next);
    expect(pipe.steps.map((s) => s.state)).toEqual(["done", "done", "open", "locked"]);
    expect(pipe.steps[2].before).toBe("c");
    expect(pipe.result).toBe("");
  });

  it("the same answer again changes nothing", () => {
    const next = passStep(routine, full, 1, "b");
    expect(next.at).toBe(4);
    expect(next.text).toBe(full.text);
  });

  it("last time is dropped for a step once it is passed again", () => {
    const changed = passStep(routine, full, 1, "B");
    const again = passStep(routine, changed, 2, "C");
    expect(again.before).toEqual({ 3: "d" });
    expect(again.at).toBe(3);
  });
});

describe("a choice from a list the person wrote (Revision 79)", () => {
  const routine = { given: true, steps: [
    { prompt: "List the options", gives: "The options" },
    { prompt: "Name the best", gives: "The best", optionsFrom: 0 },
    { prompt: "Write it up", gives: "The write-up" },
  ] };

  it("reads an answer's lines as a list, without list marks, blanks or repeats", () => {
    expect(_linesOf("- Stay\n\n2. Move out\n* stay\n  Wait a year ")).toEqual(["Stay", "Move out", "Wait a year"]);
    expect(_linesOf("")).toEqual([]);
  });

  it("offers the lines of the earlier step as the options, and writes when there are none", () => {
    expect(_optionsOf(routine, 1, ["Stay\nMove out"])).toEqual(["Stay", "Move out"]);
    expect(_optionsOf(routine, 1, [""])).toEqual([]);
    expect(_optionsOf(routine, 2, ["Stay"])).toEqual([]);
    expect(_optionsOf({ steps: [{ prompt: "a", optionsFrom: 0 }] }, 0, ["x"])).toEqual([]);
  });

  it("shows the choice in the pipe once the list is written, and what is chosen goes on to the next step", () => {
    let state = { text: "", at: 0, before: {} };
    const blank = pipeState(routine, {});
    expect(blank.matched).toBe(false);
    state = passStep(routine, { text: "# List the options\n\n# Name the best\n\n# Write it up\n", at: 0 }, 0, "Stay\nMove out");
    const pipe = pipeState(routine, state);
    expect(pipe.steps[1].options).toEqual(["Stay", "Move out"]);
    state = passStep(routine, state, 1, "Move out");
    expect(pipeState(routine, state).steps[2].takes).toEqual([{ label: "The best", text: "Move out" }]);
  });
});
