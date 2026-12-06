import { describe, expect, it } from "vitest";
import { cleanSteps } from "../handoff/steps.js";
import { writeRoutineText, readRoutineText } from "./routineText.js";
import { givesName, takesOf, passed, pipeState, passStep, linesOf as _linesOf, optionsOf as _optionsOf, dependsOn, dependents, itemsOf, pipeEdits } from "./pipe.js";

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

// Miguel, 2026-12-05: "If changing any part in the step occurs, then all answers that depended on that input should
// be blanked out, because we have to maintain a routine's representation as a function."
describe("a changed step blanks what depended on it, and only that", () => {
  // 0 the claim (given) · 1 the rival (from 0) · 2 the audience (given) · 3 the case (from 1) · 4 the piece (from 2, 3)
  const routine = { given: true, steps: cleanSteps([
    { prompt: "Say the claim", gives: "The claim", takes: ["given"] },
    { prompt: "Say the rival", gives: "The rival", takes: [0] },
    { prompt: "Say who it is for", gives: "The audience", takes: ["given"] },
    { prompt: "Make the case", gives: "The case", takes: [1] },
    { prompt: "Write the piece", gives: "The piece", takes: [2, 3] },
  ]) };
  const through = (answers) => {
    let state = { text: writeRoutineText(routine.steps, []), at: 0 };
    answers.forEach((a, i) => { state = passStep(routine, state, i, a); });
    return state;
  };
  const answersOf = (state) => readRoutineText(state.text, routine.steps).answers;

  it("knows what each step is made from, the list it chooses from included", () => {
    expect(dependsOn(routine, 4)).toEqual([2, 3]);
    expect(dependsOn(routine, 0)).toEqual([]);
    expect(dependsOn({ steps: [{ prompt: "a" }, { prompt: "b" }, { prompt: "c", takes: [1], optionsFrom: 0 }] }, 2)).toEqual([1, 0]);
    expect(dependents(routine, 1)).toEqual([3, 4]);
    expect(dependents(routine, 2)).toEqual([4]);
    expect(dependents(routine, 4)).toEqual([]);
  });

  it("blanks the answers made from the changed one, sets each aside as last time, and keeps the rest", () => {
    const done = through(["c", "r", "a", "k", "p"]);
    const next = passStep(routine, done, 1, "another rival");
    expect(answersOf(next)).toEqual(["c", "another rival", "a", "", ""]);
    expect(next.before).toEqual({ 3: "k", 4: "p" });
    expect(next.at).toBe(3);
    expect(pipeState(routine, next).finished).toBe(false);
    expect(pipeState(routine, next).result).toBe("");
  });

  it("goes on past an answer that stood, to the next step that was blanked", () => {
    const done = through(["c", "r", "a", "k", "p"]);
    let next = passStep(routine, done, 0, "a new claim");
    // The audience did not depend on the claim: it stands, though it now comes after the open step.
    expect(answersOf(next)).toEqual(["a new claim", "", "a", "", ""]);
    expect(next.at).toBe(1);
    expect(next.keep).toEqual([2]);
    expect(pipeState(routine, next).steps.map((s) => s.state)).toEqual(["done", "open", "done", "locked", "locked"]);
    next = passStep(routine, next, 1, "r2");
    expect(next.at).toBe(3);
    expect(next.keep).toEqual([]);
  });

  it("lets an answer that stood be changed too, blanking what was made from it", () => {
    let next = passStep(routine, through(["c", "r", "a", "k", "p"]), 0, "a new claim");
    next = passStep(routine, next, 2, "a new audience");
    expect(next.at).toBe(1);
    expect(next.keep).toEqual([2]);
    expect(answersOf(next)[2]).toBe("a new audience");
    expect(passStep(routine, next, 3, "too early")).toBe(null);
  });

  it("changes nothing when the answer is the same", () => {
    const done = through(["c", "r", "a", "k", "p"]);
    const same = passStep(routine, done, 1, "r");
    expect(same.text).toBe(done.text);
    expect(same.at).toBe(5);
  });
});

// Revision 94: a step that works through a list, one line per item, and results handed back in place.
describe("for each and in place (Revision 94)", () => {
  const rs = cleanSteps([
    { prompt: "Name the assumption the claim makes", takes: ["given"] },
    { prompt: "Restate the claim in light of it", takes: ["given", 0], inPlace: true },
    { prompt: "List the claims that rest on the assumption", takes: [0] },
    { prompt: "Restate each in light of the claim", each: 2, takes: [1], inPlace: true },
  ]);
  const r = { given: true, steps: rs };
  const text = (a) => writeRoutineText(rs, a);

  it("cleaning keeps each (an earlier step only) and inPlace", () => {
    expect(rs[3]).toMatchObject({ each: 2, inPlace: true });
    expect(rs[1].inPlace).toBe(true);
    expect(cleanSteps([{ prompt: "a", each: 0 }])[0].each).toBeUndefined();
    expect(cleanSteps([{ prompt: "a" }, { prompt: "b", each: 5 }])[1].each).toBeUndefined();
    expect(cleanSteps([{ prompt: "a", inPlace: "yes" }])[0].inPlace).toBeUndefined();
  });

  it("a for each step depends on its list, so changing the list sets its answers aside", () => {
    expect(dependsOn(r, 3)).toEqual(expect.arrayContaining([1, 2]));
    expect(dependents(r, 2)).toEqual([3]);
  });

  it("goes over the list's lines, and takes one line per item", () => {
    const answers = ["Agency", "Not all problems", "Purpose\nPractice"];
    expect(itemsOf(r, 3, answers)).toEqual(["Purpose", "Practice"]);
    let s = { text: text(answers), at: 3 };
    expect(passStep(r, s, 3, "Only one line")).toBeNull();
    s = passStep(r, s, 3, "Purpose, reframed\nPractice, reframed");
    expect(s.at).toBe(4);
    expect(pipeState(r, s).steps[3]).toMatchObject({ state: "done", items: ["Purpose", "Practice"] });
  });

  it("an empty list skips the step: it is passed with nothing, and the routine can finish", () => {
    const st = pipeState(r, { text: text(["Agency", "Not all problems", ""]), at: 3 });
    expect(st.steps[3]).toMatchObject({ state: "done", skipped: true, items: [] });
    expect(st.finished).toBe(true);
    expect(passed(r, ["Agency", "Not all problems", "", ""])).toBe(2);
  });

  it("a list a later step goes over may be passed empty, which skips that step too", () => {
    const s = passStep(r, { text: text(["Agency", "Not all problems"]), at: 2 }, 2, "");
    expect(s.at).toBe(4);
    expect(pipeState(r, s).finished).toBe(true);
    expect(passStep(r, { text: text(["Agency"]), at: 1 }, 1, "")).toBeNull();
  });

  it("a finished routine gives one edit per in-place answer that points at something", () => {
    const s = { text: text(["Agency", "Not all problems", "Purpose\nPractice\nUnpicked", "P2\nP3\nP4"]), at: 4 };
    const edits = pipeEdits(r, s, { given: "p1", items: { 2: ["p2", "p3", null] } });
    expect(edits).toEqual([
      { step: 1, ref: "p1", text: "Not all problems" },
      { step: 3, ref: "p2", text: "P2" },
      { step: 3, ref: "p3", text: "P3" },
    ]);
  });

  it("gives no edits until it is finished, and none where nothing is pointed at", () => {
    expect(pipeEdits(r, { text: text(["Agency", "Not all problems"]), at: 2 }, { given: "p1" })).toEqual([]);
    const done = { text: text(["Agency", "Not all problems", "", ""]), at: 4 };
    expect(pipeEdits(r, done, {})).toEqual([]);
    expect(pipeEdits(r, done, { given: "p1" })).toEqual([{ step: 1, ref: "p1", text: "Not all problems" }]);
  });
});
