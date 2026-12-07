// ---------------------------------------------------------------------------
// Connect (queue 20261206-connect-as-insertion; Miguel, 2026-12-06 and 2026-12-07).
//
// A connection is new text that refers to two or more paragraphs, inserted into
// the draft without moving or replacing them (Revision 17's definition). It is
// picked in the same in-place selection as Synthesize; after selecting, Next
// offers Synthesize or Connect. It is written after the first pick, waits for
// the next draft like a synthesis, and once in, the new paragraph keeps the
// picks as they read when linked (`doc.connections`): every pick has a ↔ mark
// and the new paragraph "↔ N".
// ---------------------------------------------------------------------------

import { describe, expect, it } from "vitest";
import {
  createPad,
  setPadText,
  padForThread,
  enterReflect,
  stageStepOutput,
  setStepOutput,
  advanceToNextDraft,
  leaveReflect,
  resolveThreadIntoParent,
  startSynthesis,
  synthesisBusyIdeaIds,
  pendingSyntheses,
  connectionsOf,
} from "./padDomain";
import { buildPadSnapshot, normalizePad } from "./padPersistenceMapper";
import { makeTestEnv } from "./__testkit__";

const DUMP = "Overload matters most.\n\nSleep eight hours.\n\nVolume drives growth.\n\nBad knee: deep squats hurt.";
const TIE = "Both assume I recover between sessions.";
const root = (pad) => padForThread(pad, null);
const ids = (pad, ...n) => n.map((i) => root(pad).frozenIdeas[i].id);
const texts = (pad) => (root(pad).frozenIdeas ?? root(pad).ideas).map((i) => i.text);

function reflecting(env) {
  let pad = createPad({ title: "How do I build a program?", now: env.now }, env);
  pad = setPadText(pad, { text: DUMP }, env);
  return enterReflect(pad, {}, env);
}

function connect(env, { staged = true, picks = [0, 2] } = {}) {
  let pad = reflecting(env);
  const before = root(pad).frozenIdeas;
  const s = startSynthesis(pad, { ideaIds: ids(pad, ...picks), connect: true }, env);
  pad = setPadText(s.pad, { padLocator: s.frame.id, text: TIE }, env);
  if (staged) {
    const step = s.frame.steps[0];
    pad = setStepOutput(pad, { stepId: step.id, output: TIE }, env);
    pad = stageStepOutput(pad, { stepId: step.id, annotationId: s.frame.parentAnchor.annotationId, text: TIE }, env);
    pad = advanceToNextDraft(pad, {}, env);
  } else {
    pad = resolveThreadIntoParent(pad, { threadId: s.frame.id, result: TIE }, env).pad;
  }
  return { pad, before, frame: s.frame };
}

describe("starting a connection", () => {
  it("opens on the picked paragraphs, anchored on the first, and is shown after it without hiding any", () => {
    const env = makeTestEnv();
    const pad0 = reflecting(env);
    const { pad, frame } = startSynthesis(pad0, { ideaIds: ids(pad0, 2, 0), connect: true }, env);
    expect(frame).toMatchObject({ synthesis: true, connect: true });
    const ann = root(pad).annotations.find((a) => a.id === frame.parentAnchor.annotationId);
    expect(ann).toMatchObject({ selectionStart: 0, selectionEnd: "Overload matters most.".length, connect: true, writeBack: "annotate" });
    const [p] = pendingSyntheses(pad, null);
    expect(p).toMatchObject({ connect: true, after: ids(pad0, 0)[0], coveredIds: [] });
    expect(p.picks.map((x) => x.text)).toEqual(["Overload matters most.", "Volume drives growth."]);
    // Only the paragraph it is anchored on is busy: the others can still be picked for something else.
    expect(synthesisBusyIdeaIds(pad, null)).toEqual(ids(pad0, 0));
  });
});

for (const staged of [true, false]) {
  describe(staged ? "a connection taken in by the next draft" : "a connection resolved directly", () => {
    it("is one new paragraph after the first pick; the picks stay where they were, unmoved and unfolded", () => {
      const env = makeTestEnv();
      const { pad } = connect(env, { staged });
      expect(texts(pad)).toEqual(["Overload matters most.", TIE, "Sleep eight hours.", "Volume drives growth.", "Bad knee: deep squats hurt."]);
      expect(root(pad).groups ?? {}).toEqual({});
    });

    it("keeps the picks as they read when linked, by the new paragraph's id; the picks keep theirs", () => {
      const env = makeTestEnv();
      const { pad, before } = connect(env, { staged });
      const after = root(pad).frozenIdeas;
      for (const b of before) expect(after.find((i) => i.text === b.text).id).toBe(b.id);
      const tie = after.find((i) => i.text === TIE);
      expect(before.map((b) => b.id)).not.toContain(tie.id);
      expect(connectionsOf(pad, null)).toEqual([
        { ideaId: tie.id, picks: [{ ideaId: before[0].id, text: "Overload matters most." }, { ideaId: before[2].id, text: "Volume drives growth." }] },
      ]);
    });
  });
}

describe("a connection kept", () => {
  it("survives a save and a reload", () => {
    const env = makeTestEnv();
    const { pad } = connect(env);
    const back = normalizePad(JSON.parse(JSON.stringify(buildPadSnapshot(pad))));
    expect(connectionsOf(back, null)).toEqual(connectionsOf(pad, null));
  });

  it("is gone when its paragraph is removed; the picks then carry no mark", () => {
    const env = makeTestEnv();
    const { pad } = connect(env);
    const writing = leaveReflect(pad, {}, env);
    // As the editor does: the paragraphs that remain, each with its own id.
    const nodes = root(writing).ideas.filter((i) => i.text !== TIE).map((i) => ({ id: i.id, text: i.text }));
    const edited = setPadText(writing, { text: nodes.map((n) => n.text).join("\n\n"), nodes }, env);
    expect(connectionsOf(writing, null)).toHaveLength(1);
    expect(connectionsOf(edited, null)).toEqual([]);
  });
});
