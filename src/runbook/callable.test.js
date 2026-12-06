// The routines a step can call (Miguel, 2026-12-05: "Let a step call any library routine, not just the four moves";
// answered the same day: both the stored routines and the shipped library, only those that are writing from start to
// finish, picked from a list in the step).
import { describe, expect, it } from "vitest";
import { copyFromLibrary, library } from "../engine/library";
import { editRoutine, runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { dependsOn } from "../views/pipe";
import { callableRoutines } from "./callable";

let n = 0;
const env = () => ({ now: "2026-12-05T10:00:00.000Z", id: () => `q${++n}` });
const made = (words, lines) => {
  let d = runVerb(emptyData(), { kind: "new", words }, env());
  const id = d.routineId;
  d = d.data;
  for (const l of lines) d = editRoutine(d, id, typeof l === "string" ? { kind: "addStep", text: l } : l, env()).data;
  return { d, id };
};

describe("what a step can call", () => {
  it("with nothing stored, the shipped routines that are writing only, by name, and none of the pieces a decision leads to", () => {
    const list = callableRoutines(emptyData());
    // (The review strategies that are writing only are offered here too: Revision 85.)
    expect(list.map((r) => r.label)).toEqual([
      "After-action review", "Argue the other side", "Back it up", "Choose", "Expected against got", "Find the real question", "Find the weak spots",
      "Five whys", "Guess first", "Keep, stop, start", "Make them fit", "Open up the options", "Plan it", "Plus and delta", "Put findings together",
      "Say it plainly", "Shape it", "Where to look",
    ]);
    for (const r of list) expect(r.about, r.label).toBeTruthy();
  });

  it("leaves out every routine with work beyond writing: a wait, a call, a list gone through, a decision that branches", () => {
    const names = callableRoutines(emptyData()).map((r) => r.label);
    // (What I’d change takes nothing: it would ignore what the step hands it, so it is no way to work a step through.)
    for (const not of ["What I’d change", "Read it", "Find and read", "Look into it", "Call it done", "Make something", "Try it small", "Keep the draft as it stands"]) expect(names).not.toContain(not);
  });

  it("a shipped routine's steps read in plain words: no brace, no typed name, each step taking what an earlier one gave", () => {
    const q = callableRoutines(emptyData()).find((r) => r.label === "Find the real question");
    // (Revision 87: the questions are asked open where they are listed; no step after rewrites them.)
    expect(q.steps.map((s) => s.prompt)).toEqual([
      "List every question my aim raises, each as a question that starts with how, why, what or which, answering none",
      "Name the one of the smaller questions whose answer my aim most depends on",
      "Say what the answer to the key question will be used for in my aim",
      "Narrow the key question to what can be started on this week, keeping the use",
    ]);
    expect(q.steps.map((s) => [s.gives, s.takes])).toEqual([
      ["The smaller questions", ["given"]],
      ["The key question", [0, "given"]],
      ["The use", [1, "given"]],
      ["My question", [1, 2]],
    ]);
    for (const r of callableRoutines(emptyData())) {
      for (const s of r.steps) {
        expect(`${s.prompt} ${s.gives}`, r.label).not.toMatch(/[{}·]/);
        expect(s.gives, `${r.label}: ${s.prompt}`).toBeTruthy();
      }
      // A procedure: every step after the first works on something an earlier step gave or on what it was called with.
      r.steps.forEach((s, i) => expect(dependsOn(r, i).length + (s.takes ?? []).filter((t) => t === "given").length, `${r.label}: ${s.prompt}`).toBeGreaterThan(0));
    }
  });

  it("a decision keeps its options", () => {
    const other = callableRoutines(emptyData()).find((r) => r.label === "Argue the other side");
    expect(other.steps[3]).toMatchObject({ expects: "decide", options: ["It holds", "It needs narrowing", "It falls"] });
  });

  it("the person's own routines come first; one with a wait or a call is not offered", () => {
    let { d, id } = made("Untangle a worry", ["Say the worry in one line", "Say what would have to be true for it to matter"]);
    const waits = runVerb(d, { kind: "new", words: "Sleep on it" }, env());
    d = editRoutine(waits.data, waits.routineId, { kind: "addStep", text: "Say what is unsettled >it" }, env()).data;
    d = editRoutine(d, waits.routineId, { kind: "addWait", wait: "a night" }, env()).data;
    const calls = runVerb(d, { kind: "new", words: "Untangle twice" }, env());
    d = editRoutine(calls.data, calls.routineId, { kind: "addCall", routine: id }, env()).data;
    const list = callableRoutines(d);
    expect(list[0]).toMatchObject({ id, label: "Untangle a worry" });
    expect(list[0].steps.map((s) => s.prompt)).toEqual(["Say the worry in one line", "Say what would have to be true for it to matter"]);
    expect(list.map((r) => r.label)).not.toContain("Sleep on it");
    expect(list.map((r) => r.label)).not.toContain("Untangle twice");
  });

  it("a shipped routine the person has copied is theirs, listed once", () => {
    const c = copyFromLibrary(emptyData(), "way-question", env());
    const list = callableRoutines(c.data).filter((r) => r.label === "Find the real question");
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(c.routineId);
  });

  it("narrows by name or by what it is for", () => {
    expect(callableRoutines(emptyData(), "weak").map((r) => r.label)).toEqual(["Find the weak spots"]);
    expect(callableRoutines(emptyData(), "including none").map((r) => r.label)).toEqual(["Open up the options"]);
    expect(callableRoutines(emptyData(), "zzz")).toEqual([]);
    expect(library().defs.length).toBeGreaterThan(12);
  });
});

// Run at a point (Revision 93), a routine is given nothing. One that works on what it is given starts by asking for
// it (Miguel, 2026-12-06: "yes"; no step starts from nothing, Revision 87): a first step is added, and every step
// that read what was given reads that step's answer instead.
import { givenFirst } from "./callable";
describe("a routine run at a point", () => {
  it("asks first for what it works on, and every step that read it reads that answer", () => {
    const steps = [
      { prompt: "Say its claim", gives: "The claim", takes: ["given"] },
      { prompt: "Doubt the claim", gives: "The doubt", takes: [0, "given"] },
      { prompt: "Pick one", gives: "The pick", takes: [1], expects: "decide", optionsFrom: 1 },
    ];
    const out = givenFirst(steps);
    expect(out).toHaveLength(4);
    expect(out[0]).toEqual({ prompt: "Write what this works on", gives: "What it works on" });
    expect(out[1].takes).toEqual([0]);
    expect(out[2].takes).toEqual([1, 0]);
    expect(out[3].takes).toEqual([2]);
    expect(out[3].optionsFrom).toBe(2);
  });

  it("leaves a routine that reads nothing given as it is", () => {
    const steps = [{ prompt: "List what helped", gives: "The keeps", takes: [] }, { prompt: "Say why", takes: [0] }];
    expect(givenFirst(steps)).toBe(steps);
  });

  it("every routine on offer at a point then starts from a step that reads nothing", () => {
    for (const r of callableRoutines({ routines: {}, runs: {} })) {
      const out = givenFirst(r.steps);
      expect(out.flatMap((s) => s.takes ?? [])).not.toContain("given");
    }
  });
});
