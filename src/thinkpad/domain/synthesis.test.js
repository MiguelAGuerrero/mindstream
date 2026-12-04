// ---------------------------------------------------------------------------
// Synthesize: pick paragraphs, replace them with a broader idea (Revision 80).
//
// A synthesis is a thread opened on paragraphs picked in Reflect. The thread
// shows them and you write the broader idea in it. Resolving puts the idea in
// the first picked paragraph's place and removes the other picks; paragraphs
// between them that were not picked stay where they were. Threads still open
// on a picked paragraph move onto the idea without asking (they remember the
// passage they were opened on); threads on paragraphs not picked stay put.
// ---------------------------------------------------------------------------

import { describe, expect, it } from "vitest";
import {
  createPad,
  setPadText,
  padForThread,
  enterReflect,
  drillIntoSpan,
  stageStepOutput,
  setStepOutput,
  advanceToNextDraft,
  resolveThreadIntoParent,
  openItems,
  drillThreadsAt,
  startSynthesis,
  synthesisPicks,
  synthesisBusyIdeaIds,
} from "./padDomain";
import { buildPadSnapshot, normalizePad } from "./padPersistenceMapper";
import { makeTestEnv } from "./__testkit__";

const DUMP = "Overload matters most.\n\nSleep eight hours.\n\nVolume drives growth.\n\nBad knee: deep squats hurt.";
const IDEA = "Progress weekly volume, knee-friendly legs.";
const root = (pad) => padForThread(pad, null);
const ids = (pad, ...n) => n.map((i) => root(pad).frozenIdeas[i].id);

function reflecting(env) {
  let pad = createPad({ title: "How do I build a program?", now: env.now }, env);
  pad = setPadText(pad, { text: DUMP }, env);
  return enterReflect(pad, {}, env);
}

function drillOn(pad, words, title, env) {
  const start = DUMP.indexOf(words);
  const d = drillIntoSpan(pad, {
    parentThreadId: null, title, selectionStart: start, selectionEnd: start + words.length, selectedText: words,
  }, env);
  return { pad: setPadText(d.pad, { padLocator: d.frame.id, text: "notes" }, env), frame: d.frame, ann: d.annotationId };
}

describe("startSynthesis", () => {
  it("opens a synthesis thread on the picked paragraphs, in document order", () => {
    const env = makeTestEnv();
    const pad0 = reflecting(env);
    const { pad, frame } = startSynthesis(pad0, { ideaIds: ids(pad0, 3, 0, 2) }, env);
    expect(frame.synthesis).toBe(true);
    expect(synthesisPicks(pad, frame.id).map((p) => p.text)).toEqual([
      "Overload matters most.", "Volume drives growth.", "Bad knee: deep squats hurt.",
    ]);
    const ann = root(pad).annotations.find((a) => a.id === frame.parentAnchor.annotationId);
    expect(ann).toMatchObject({ selectionStart: 0, selectionEnd: DUMP.length, synthesis: true });
  });

  it("needs two picks, Reflect, and paragraphs of this level", () => {
    const env = makeTestEnv();
    const pad = reflecting(env);
    expect(startSynthesis(pad, { ideaIds: ids(pad, 1) }, env).frame).toBeNull();
    expect(startSynthesis(pad, { ideaIds: ["nope", "nada"] }, env).frame).toBeNull();
    expect(startSynthesis(pad, {}, env).frame).toBeNull();
    let writing = createPad({ title: "x", now: env.now }, env);
    writing = setPadText(writing, { text: DUMP }, env);
    expect(startSynthesis(writing, { ideaIds: writing.doc.ideas.slice(0, 2).map((i) => i.id) }, env).frame).toBeNull();
  });

  it("allows a second synthesis on other paragraphs, but not over one still open", () => {
    const env = makeTestEnv();
    const pad0 = reflecting(env);
    const first = startSynthesis(pad0, { ideaIds: ids(pad0, 0, 1) }, env);
    expect(synthesisBusyIdeaIds(first.pad, null)).toEqual(ids(pad0, 0, 1));
    expect(startSynthesis(first.pad, { ideaIds: ids(pad0, 1, 2) }, env).frame).toBeNull();
    const second = startSynthesis(first.pad, { ideaIds: ids(pad0, 2, 3) }, env);
    expect(second.frame).not.toBeNull();
    expect(second.frame.id).not.toBe(first.frame.id);
  });
});

describe("resolving a synthesis", () => {
  function synthesize(env, { staged }) {
    let pad = reflecting(env);
    const knee = drillOn(pad, "Bad knee", "Which lifts spare the knee?", env);
    const sleep = drillOn(knee.pad, "Sleep", "How much is enough?", env);
    pad = sleep.pad;
    const s = startSynthesis(pad, { ideaIds: ids(pad, 0, 2, 3) }, env);
    pad = setPadText(s.pad, { padLocator: s.frame.id, text: IDEA }, env);
    if (staged) {
      const step = s.frame.steps[0];
      pad = setStepOutput(pad, { stepId: step.id, output: IDEA }, env);
      pad = stageStepOutput(pad, { stepId: step.id, annotationId: s.frame.parentAnchor.annotationId, text: IDEA }, env);
      pad = advanceToNextDraft(pad, {}, env);
    } else {
      pad = resolveThreadIntoParent(pad, { threadId: s.frame.id, result: IDEA }, env).pad;
    }
    return { pad, knee, sleep, synth: s.frame };
  }

  for (const staged of [true, false]) {
    describe(staged ? "via Next draft" : "directly", () => {
      it("puts the idea at the first pick and keeps the paragraph between picks", () => {
        const env = makeTestEnv();
        const { pad } = synthesize(env, { staged });
        expect(root(pad).text).toBe(`${IDEA}\n\nSleep eight hours.`);
      });

      it("moves a thread open on a picked paragraph onto the idea, without asking", () => {
        const env = makeTestEnv();
        const { pad, knee } = synthesize(env, { staged });
        const ann = root(pad).annotations.find((a) => a.id === knee.ann);
        expect(ann).toMatchObject({ selectionStart: 0, selectionEnd: IDEA.length, selectedText: IDEA, originalText: "Bad knee", writeBack: "annotate" });
        expect(ann.lost).toBeFalsy();
        expect(drillThreadsAt(pad, null).find((t) => t.annotationId === knee.ann).anchorText).toBe("Bad knee");
      });

      it("leaves a thread on a paragraph that was not picked where it is", () => {
        const env = makeTestEnv();
        const { pad, sleep, knee } = synthesize(env, { staged });
        const ann = root(pad).annotations.find((a) => a.id === sleep.ann);
        const at = root(pad).text.indexOf("Sleep");
        expect(ann).toMatchObject({ selectionStart: at, selectedText: "Sleep" });
        expect(ann.originalText).toBeUndefined();
        expect(openItems(pad, null).map((i) => i.id).sort()).toEqual([sleep.ann, knee.ann].sort());
      });
    });
  }

  it("a moved thread's result is added beside the idea, not over it", () => {
    const env = makeTestEnv();
    const { pad, knee } = synthesize(env, { staged: false });
    const after = resolveThreadIntoParent(pad, { threadId: knee.frame.id, result: "Legs: split squats and leg curls." }, env).pad;
    const text = root(after).text;
    expect(text.startsWith(IDEA)).toBe(true);
    expect(text).toContain("Legs: split squats and leg curls.");
    expect(text).toContain("Sleep eight hours.");
  });

  it("the synthesis thread still shows the paragraphs it replaced", () => {
    const env = makeTestEnv();
    const { pad, synth } = synthesize(env, { staged: false });
    expect(synthesisPicks(pad, synth.id).map((p) => p.text)).toEqual([
      "Overload matters most.", "Volume drives growth.", "Bad knee: deep squats hurt.",
    ]);
  });

  it("survives save and load, picks included", () => {
    const env = makeTestEnv();
    const pad0 = reflecting(env);
    const s = startSynthesis(pad0, { ideaIds: ids(pad0, 0, 2) }, env);
    const loaded = normalizePad(JSON.parse(JSON.stringify(buildPadSnapshot(s.pad))), { now: env.now });
    expect(loaded.threads.find((t) => t.id === s.frame.id).synthesis).toBe(true);
    expect(synthesisPicks(loaded, s.frame.id).map((p) => p.text)).toEqual(["Overload matters most.", "Volume drives growth."]);
    const after = resolveThreadIntoParent(setPadText(loaded, { padLocator: s.frame.id, text: IDEA }, env), { threadId: s.frame.id, result: IDEA }, env).pad;
    expect(root(after).text).toBe(`${IDEA}\n\nSleep eight hours.\n\nBad knee: deep squats hurt.`);
  });

  it("a synthesis saved before picks existed still covers the whole draft", () => {
    const env = makeTestEnv();
    const pad0 = reflecting(env);
    const s = startSynthesis(pad0, { ideaIds: ids(pad0, 0, 3) }, env);
    // Strip the picks as an old save would have them.
    const snap = JSON.parse(JSON.stringify(buildPadSnapshot(s.pad)));
    for (const a of snap.doc.annotations) delete a.picks;
    const loaded = normalizePad(snap, { now: env.now });
    expect(synthesisPicks(loaded, s.frame.id)).toHaveLength(4);
    const after = resolveThreadIntoParent(loaded, { threadId: s.frame.id, result: IDEA }, env).pad;
    expect(root(after).text).toBe(IDEA);
  });
});
