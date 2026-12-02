// The ways of working that fit a step (Revision 75; reports/goals-first-person-design.md §4.3, slice 5): offered under
// "I'm not sure yet", each by its cue in the person's own voice, ordered by the fit rule, at most three.
import { describe, expect, it } from "vitest";
import { copyFromLibrary } from "../engine/library";
import { place, readRun, runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { goalStep } from "./goalView";
import { CUES, givenFor, waysAt } from "./ways";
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
