// The ways of working that fit a step (Revision 75; reports/goals-first-person-design.md §4.3, slice 5): offered under
// "I'm not sure yet", each by its cue in the person's own voice, ordered by the fit rule, at most three.
import { describe, expect, it } from "vitest";
import { copyFromLibrary } from "../engine/library";
import { place, readRun, runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { goalStep } from "./goalView";
import { CUES, FAMILIES, givenFor, waysAt, waysFor } from "./ways";
import { library } from "../engine/library";

let n = 0;
const env = () => ({ now: "2026-12-02T10:00:00.000Z", id: () => `w${++n}` });
const ok = (d, verb) => {
  const r = runVerb(d, verb, env());
  expect(r.ok, `${JSON.stringify(verb)}: ${r.reason}`).toBe(true);
  return r;
};
function decideAt2() {
  n = 0;
  const c = copyFromLibrary(emptyData(), "goal-decide", env());
  const s = ok(c.data, { kind: "start", routineId: c.routineId });
  let d = ok(s.data, { kind: "value", runId: s.runId, name: "aim", text: "A fitness certification", item: place(s.data, readRun(s.data, s.runId)).item.id }).data;
  d = ok(d, { kind: "next", runId: s.runId }).data;
  return { d, runId: s.runId };
}

describe("the ways that fit a step", () => {
  it("at “What I’m really deciding is…”, Find the real question fits: it gives a question, from the aim on hand", () => {
    const { d, runId } = decideAt2();
    expect(goalStep(d, runId).field.name).toBe("question");
    const ways = waysAt(d, runId);
    expect(ways[0]).toMatchObject({ libId: "way-question", name: "Find the real question", cue: "I don’t even know what I’m asking", gives: "question" });
    expect(ways.length).toBeLessThanOrEqual(3);
  });

  it("what it takes is given from what is on hand, as it was written", () => {
    const { d, runId } = decideAt2();
    expect(givenFor(d, runId, waysAt(d, runId)[0])).toEqual([{ name: "aim", items: ["A fitness certification"] }]);
  });

  it("a way that gives the plain type serves a step that needs a qualified one, never the reverse", () => {
    n = 0;
    const c = copyFromLibrary(emptyData(), "goal-find", env());
    const s = ok(c.data, { kind: "start", routineId: c.routineId });
    let d = ok(s.data, { kind: "value", runId: s.runId, name: "aim", text: "Is creatine safe", item: place(s.data, readRun(s.data, s.runId)).item.id }).data;
    d = ok(d, { kind: "next", runId: s.runId }).data;
    d = ok(d, { kind: "stepIn", runId: s.runId }).data;
    // Find the real question's first step needs "question · sub": a way giving "question" may serve it.
    expect(goalStep(d, s.runId).field.name).toBe("question · sub");
    const ways = waysAt(d, s.runId);
    // (Not the way the step is in.)
    expect(ways.map((w) => w.name)).not.toContain("Find the real question");
    // Revision 87: how to raise the questions is there to drill into, never a required part of the step.
    expect(ways.map((w) => w.name)).toContain("Raise the questions");
    for (const w of ways) expect(["question · sub", "question"]).toContain(w.gives);
  });

  it("none for a step that takes no answer, and none that need what is not on hand", () => {
    const { d, runId } = decideAt2();
    const on = ok(d, { kind: "value", runId, name: "question", text: "Which one", item: goalStep(d, runId).step.itemId }).data;
    const at = ok(on, { kind: "next", runId }).data;
    expect(goalStep(at, runId).canBegin).toBe(true);
    expect(waysAt(at, runId)).toEqual([]);
  });

  it("a routine of a shipped way's name the person keeps is offered in its place, once", () => {
    const { d, runId } = decideAt2();
    const kept = copyFromLibrary(d, "way-question", env());
    const ways = waysAt(kept.data, runId);
    expect(ways.filter((w) => w.name === "Find the real question")).toEqual([expect.objectContaining({ routineId: kept.routineId, cue: "I don’t even know what I’m asking" })]);
    expect(givenFor(kept.data, runId, ways[0])).toEqual([{ name: "aim", items: ["A fitness certification"] }]);
  });

  it("every shipped way has a cue, in the first person", () => {
    const ways = library().defs.filter((x) => x.id.startsWith("way-"));
    for (const w of ways) {
      expect(CUES[w.id], w.id).toBeTruthy();
      expect(CUES[w.id]).not.toMatch(/\byou(r)?\b/i);
    }
  });
});

// "I'm not sure yet", then what is in the way (I don't know enough yet, I have to choose, I need to make it happen):
// the library's strategies of that family, by cue, the ones that fit the step first. None of them is started by the
// choice of family alone (a generic goal opened on "Find the real question" was confusing: Miguel, 2026-12-03).
describe("the strategies for what is in the way", () => {
  it("I don’t know enough yet: the Ask, Find and Argue ways, the one that fits first, each by its cue", () => {
    const { d, runId } = decideAt2();
    const ways = waysFor(d, runId, "find");
    const heads = new Set(library().defs.filter((x) => FAMILIES.find.includes(x.heading)).map((x) => x.name));
    expect(ways.length).toBe(heads.size);
    for (const w of ways) expect(heads.has(w.name)).toBe(true);
    expect(ways[0]).toMatchObject({ name: "Find the real question", fits: true, cue: "I don’t even know what I’m asking" });
    expect(ways.filter((w) => w.fits).every((w, i) => ways[i].fits)).toBe(true);
  });

  it("I have to choose: only the Decide ways; I need to make it happen: only the Make ways", () => {
    const { d, runId } = decideAt2();
    const byName = (n) => library().defs.find((x) => x.name === n).heading;
    // (Decide it is one of them: decision 11.)
    expect(waysFor(d, runId, "decide").map((w) => byName(w.name))).toEqual(["Decide", "Decide", "Decide", "Decide"]);
    for (const w of waysFor(d, runId, "make")) expect(byName(w.name)).toBe("Make");
  });

  it("ways that can start from the step’s own words come before ways that need what isn’t there yet", () => {
    const { d, runId } = decideAt2();
    const ways = waysFor(d, runId, "find");
    const at = (n) => ways.findIndex((w) => w.name === n);
    // Find and read takes a question: the step's words serve. Put findings together needs findings: none yet.
    expect(at("Find and read")).toBeLessThan(at("Put findings together"));
  });

  it("a way that doesn’t give what the step needs still hands back what it gives", () => {
    const { d, runId } = decideAt2();
    const read = waysFor(d, runId, "find").find((w) => w.name === "Find and read");
    expect(read).toMatchObject({ fits: false, gives: "finding" });
  });

  it("what a way takes and isn’t on hand, if it is a question or an aim, is the step’s own words", () => {
    const { d, runId } = decideAt2();
    const read = waysFor(d, runId, "find").find((w) => w.name === "Find and read");
    expect(givenFor(d, runId, read, "Things I’ve seen that have something I want")).toEqual([{ name: "question", items: ["Things I’ve seen that have something I want"] }]);
    // On hand stays as written; nothing is invented for other types.
    const together = waysFor(d, runId, "find").find((w) => w.name === "Put findings together");
    expect(givenFor(d, runId, together, "words")).toEqual([]);
  });

  it("none on a step with no box, or for an unknown family", () => {
    const { d, runId } = decideAt2();
    expect(waysFor(d, runId, "nonsense")).toEqual([]);
    const on = ok(d, { kind: "value", runId, name: "question", text: "Which one", item: goalStep(d, runId).step.itemId }).data;
    expect(waysFor(ok(on, { kind: "next", runId }).data, runId, "find")).toEqual([]);
  });
});

// Revision 120, slice 2: the routines that do a goal step's verb, offered as ways of doing it.
describe("the ways that do a step's verb", () => {
  it("are the person's routines whose words start with the step's verb, giving what the step needs", async () => {
    const { verbOf } = await import("../engine/verbs");
    const { editRoutine } = await import("../engine/run");
    const { waysByVerb } = await import("./ways");
    let { d, runId } = decideAt2();
    const words = goalStep(d, runId).step.text;
    const verb = verbOf(words);
    expect(verb).toBeTruthy();
    const mine = ok(d, { kind: "new", words: `${verb} it my way` });
    d = editRoutine(mine.data, mine.routineId, { kind: "addStep", text: "Write the {question}" }, env()).data;
    d = editRoutine(d, mine.routineId, { kind: "signature", takes: [], gives: ["question"] }, env()).data;
    const other = ok(d, { kind: "new", words: "Zigzag about" });
    d = editRoutine(other.data, other.routineId, { kind: "addStep", text: "Zig" }, env()).data;
    const ways = waysByVerb(d, runId, words);
    expect(ways).toEqual([{ routineId: mine.routineId, name: `${verb} it my way`, about: "", cue: `${verb} it my way`, gives: "question" }]);
  });
  it("are none for a step whose verb no routine does", async () => {
    const { waysByVerb } = await import("./ways");
    const { d, runId } = decideAt2();
    expect(waysByVerb(d, runId, "Zigzag the question")).toEqual([]);
  });
});
