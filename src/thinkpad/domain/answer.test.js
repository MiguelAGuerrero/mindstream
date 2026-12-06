// A pad's answer (roadmap Revision 95, Miguel): a pad is an endlessly resolving draft, but where it landed can be said:
// Answered or Decided, in a line, dated. A later answer replaces it and the earlier one is kept in the pad's history;
// taking it back keeps it there too. Refined since: the pad has a newer draft than the one the answer was given at.
import { describe, expect, it } from "vitest";
import { createPad } from "./padDomain";
import { makeTestEnv } from "./__testkit__";
import { answerOf, refinedSince, stateAnswer, takeBackAnswer } from "./answer";
import { normalizePad } from "./padPersistenceMapper";

const T1 = "2026-12-06T10:00:00.000Z";
const T2 = "2026-12-06T11:00:00.000Z";
const pad = () => {
  const env = makeTestEnv();
  return createPad({ title: "What to build next?", now: env.now }, env);
};
const withDrafts = (p, n) => ({ ...p, doc: { ...(p.doc ?? {}), draftHistory: Array.from({ length: n }, (_, i) => ({ n: i })) } });

describe("a pad's answer", () => {
  it("has none at first", () => {
    expect(answerOf(pad())).toBeNull();
    expect(refinedSince(pad())).toBe(false);
  });

  it("is stated as Answered or Decided, in a line, dated, at the draft the pad is on", () => {
    const p = stateAnswer(withDrafts(pad(), 3), { kind: "decided", text: "  Ship Log first.  " }, { now: T1 });
    expect(answerOf(p)).toEqual({ kind: "decided", text: "Ship Log first.", at: T1, draft: 3 });
    expect(p.answers ?? []).toEqual([]);
  });

  it("a later answer replaces it, and the earlier one is kept in the pad's history", () => {
    let p = stateAnswer(pad(), { kind: "answered", text: "Too little sleep." }, { now: T1 });
    p = stateAnswer(p, { kind: "answered", text: "Short nights and long meetings." }, { now: T2 });
    expect(answerOf(p).text).toBe("Short nights and long meetings.");
    expect(p.answers.map((a) => a.text)).toEqual(["Too little sleep."]);
  });

  it("refuses a blank answer, an unknown kind, or the same answer again (the same pad back)", () => {
    const p = stateAnswer(pad(), { kind: "answered", text: "Too little sleep." }, { now: T1 });
    expect(stateAnswer(p, { kind: "answered", text: "  " }, { now: T2 })).toBe(p);
    expect(stateAnswer(p, { kind: "maybe", text: "x" }, { now: T2 })).toBe(p);
    expect(stateAnswer(p, { kind: "answered", text: "Too little sleep." }, { now: T2 })).toBe(p);
  });

  it("is taken back, and kept in the history; with none, the same pad back", () => {
    const p = stateAnswer(pad(), { kind: "decided", text: "Ship Log first." }, { now: T1 });
    const q = takeBackAnswer(p);
    expect(answerOf(q)).toBeNull();
    expect(q.answers.map((a) => a.text)).toEqual(["Ship Log first."]);
    expect(takeBackAnswer(q)).toBe(q);
  });

  it("says when the pad was refined since: a newer draft than the answer's", () => {
    const p = stateAnswer(withDrafts(pad(), 2), { kind: "decided", text: "Ship Log first." }, { now: T1 });
    expect(refinedSince(p)).toBe(false);
    expect(refinedSince(withDrafts(p, 3))).toBe(true);
  });

  it("is kept through a save and a load; a pad saved before has none", () => {
    let p = stateAnswer(pad(), { kind: "answered", text: "Too little sleep." }, { now: T1 });
    p = stateAnswer(p, { kind: "decided", text: "Sleep first." }, { now: T2 });
    const back = normalizePad(JSON.parse(JSON.stringify(p)), { now: T2 });
    expect(answerOf(back)).toEqual(answerOf(p));
    expect(back.answers).toEqual(p.answers);
    const old = normalizePad({ ...JSON.parse(JSON.stringify(pad())), answer: { kind: "nope", text: "" } }, { now: T2 });
    expect(answerOf(old)).toBeNull();
    expect(old).not.toHaveProperty("answers");
  });
});
