// ---------------------------------------------------------------------------
// Synthesize in place (Revision 82): paragraphs are picked in the document, the
// idea is written where the first pick is, and Insert stages it for the next
// draft. A synthesis not yet in the text shows where it sits (pendingSyntheses),
// counts as an open item, and has no Home row. In Writing, picked paragraphs
// move up and down together (moveUnits).
// ---------------------------------------------------------------------------

import { describe, expect, it } from "vitest";
import {
  createPad,
  setPadText,
  padForThread,
  enterReflect,
  startSynthesis,
  pendingSyntheses,
  setStepOutput,
  stageStepOutput,
  unstageOutput,
  advanceToNextDraft,
  openItems,
  openLoopsFor,
  setAsideThread,
  setIdeaGroup,
  moveUnits,
} from "./padDomain";
import { outlineOf } from "./outline";
import { makeTestEnv } from "./__testkit__";

const DUMP = "Overload matters most.\n\nSleep eight hours.\n\nVolume drives growth.\n\nBad knee: deep squats hurt.";
const IDEA = "Progress comes from a little more volume every week.";
const root = (pad) => padForThread(pad, null);
const ids = (pad, ...n) => n.map((i) => root(pad).frozenIdeas[i].id);

function reflecting(env) {
  let pad = createPad({ title: "How do I break the plateau?", now: env.now }, env);
  pad = setPadText(pad, { text: DUMP }, env);
  return enterReflect(pad, {}, env);
}

function started(env) {
  const pad0 = reflecting(env);
  const { pad, frame } = startSynthesis(pad0, { ideaIds: ids(pad0, 0, 2) }, env);
  return { pad, frame };
}

function insert(pad, frame, text, env) {
  let next = setPadText(pad, { padLocator: frame.id, text }, env);
  next = setStepOutput(next, { stepId: frame.steps[0].id, output: text }, env);
  return stageStepOutput(next, { stepId: frame.steps[0].id, annotationId: frame.parentAnchor.annotationId, text, padLocator: null }, env);
}

describe("pendingSyntheses", () => {
  it("lists a synthesis being written, with its picks and the words so far", () => {
    const env = makeTestEnv();
    const { pad: p0, frame } = started(env);
    const pad = setPadText(p0, { padLocator: frame.id, text: "Progress comes" }, env);
    const [s] = pendingSyntheses(pad, null);
    expect(s).toMatchObject({ threadId: frame.id, staged: false, draft: "Progress comes", idea: "" });
    expect(s.picks.map((p) => p.text)).toEqual(["Overload matters most.", "Volume drives growth."]);
    expect(s.coveredIds).toEqual(ids(pad, 0, 2));
  });

  it("an inserted synthesis waits for the next draft, then is in the text", () => {
    const env = makeTestEnv();
    const { pad: p0, frame } = started(env);
    const pad = insert(p0, frame, IDEA, env);
    expect(pendingSyntheses(pad, null)).toMatchObject([{ staged: true, idea: IDEA }]);
    expect(root(pad).frozenText).toBe(DUMP); // nothing written yet
    const next = advanceToNextDraft(pad, {}, env);
    expect(pendingSyntheses(next, null)).toEqual([]);
    const doc = root(next);
    expect(outlineOf(doc.frozenIdeas, doc.groups).map((e) => `${e.depth}:${e.text}`)).toEqual([
      `0:${IDEA}`, "1:Overload matters most.", "1:Volume drives growth.", "0:Sleep eight hours.", "0:Bad knee: deep squats hurt.",
    ]);
  });

  it("taking an insert back makes it a synthesis being written again", () => {
    const env = makeTestEnv();
    const { pad: p0, frame } = started(env);
    const pad = insert(p0, frame, IDEA, env);
    const stagedId = root(pad).staged[0].id;
    const back = unstageOutput(pad, { stagedId }, env);
    expect(pendingSyntheses(back, null)).toMatchObject([{ staged: false, draft: IDEA }]);
  });

  it("a synthesis set aside is no longer pending", () => {
    const env = makeTestEnv();
    const { pad, frame } = started(env);
    expect(pendingSyntheses(setAsideThread(pad, { threadId: frame.id }, env), null)).toEqual([]);
  });
});

describe("a synthesis being written is an open item, with no Home row", () => {
  it("counts as open until inserted", () => {
    const env = makeTestEnv();
    const { pad, frame } = started(env);
    expect(openItems(pad, null).map((i) => i.id)).toEqual([frame.parentAnchor.annotationId]);
    expect(openItems(insert(pad, frame, IDEA, env), null)).toEqual([]);
  });

  it("is not listed on Home", () => {
    const env = makeTestEnv();
    const { pad } = started(env);
    expect(openLoopsFor(pad)).toEqual([]);
  });
});

describe("moveUnits", () => {
  const order = (pad) => pad.doc.ideas.map((i) => i.text[0]);
  function writing(env, text = "A.\n\nB.\n\nC.\n\nD.") {
    const pad = createPad({ title: "x", now: env.now }, env);
    return setPadText(pad, { text }, env);
  }
  const idOf = (pad, letter) => pad.doc.ideas.find((i) => i.text[0] === letter).id;

  it("moves picked neighbours up or down together", () => {
    const env = makeTestEnv();
    const pad = writing(env);
    const picked = [idOf(pad, "B"), idOf(pad, "C")];
    expect(order(moveUnits(pad, { ideaIds: picked, dir: "up" }, env))).toEqual(["B", "C", "A", "D"]);
    expect(order(moveUnits(pad, { ideaIds: picked, dir: "down" }, env))).toEqual(["A", "D", "B", "C"]);
  });

  it("gathers picks that are apart", () => {
    const env = makeTestEnv();
    const pad = writing(env);
    const picked = [idOf(pad, "A"), idOf(pad, "C")];
    const up = moveUnits(pad, { ideaIds: picked, dir: "up" }, env);
    expect(order(up)).toEqual(["A", "C", "B", "D"]);
    expect(up.doc.text).toBe("A.\n\nC.\n\nB.\n\nD.");
    expect(order(moveUnits(pad, { ideaIds: picked, dir: "down" }, env))).toEqual(["B", "D", "A", "C"]);
  });

  it("does nothing at the edge", () => {
    const env = makeTestEnv();
    const pad = writing(env);
    expect(moveUnits(pad, { ideaIds: [idOf(pad, "A"), idOf(pad, "B")], dir: "up" }, env)).toBe(pad);
    expect(moveUnits(pad, { ideaIds: [idOf(pad, "D")], dir: "down" }, env)).toBe(pad);
    expect(moveUnits(pad, { ideaIds: [], dir: "up" }, env)).toBe(pad);
  });

  it("an idea moves with its evidence", () => {
    const env = makeTestEnv();
    let pad = writing(env);
    pad = setIdeaGroup(pad, { ideaId: idOf(pad, "A"), evidence: [idOf(pad, "B")] }, env);
    const down = moveUnits(pad, { ideaIds: [idOf(pad, "A")], dir: "down" }, env);
    expect(order(down)).toEqual(["C", "A", "B", "D"]);
    expect(outlineOf(down.doc.ideas, down.doc.groups).find((e) => e.text === "B.").depth).toBe(1);
  });
});
