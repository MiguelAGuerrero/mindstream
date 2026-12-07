// ---------------------------------------------------------------------------
// Synthesize: pick paragraphs, write the broader idea over them (Revisions 80, 81).
//
// A synthesis is a thread opened on paragraphs picked in Reflect. The thread
// shows them and you write the broader idea in it. Resolving puts the idea in
// the first pick's place and gathers the picks right after it as its evidence
// (doc.groups); paragraphs between them that were not picked follow the group.
// Nothing is removed. A picked idea brings its own evidence (an outline).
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
  setIdeaGroup,
  reorderBlock,
} from "./padDomain";
import { outlineOf } from "./outline";
import { buildPadSnapshot, normalizePad } from "./padPersistenceMapper";
import { makeTestEnv } from "./__testkit__";

const DUMP = "Overload matters most.\n\nSleep eight hours.\n\nVolume drives growth.\n\nBad knee: deep squats hurt.";
const IDEA = "Progress weekly volume, knee-friendly legs.";
const root = (pad) => padForThread(pad, null);
const ids = (pad, ...n) => n.map((i) => root(pad).frozenIdeas[i].id);
const shape = (pad) => outlineOf(root(pad).frozenIdeas ?? root(pad).ideas, root(pad).groups).map((e) => `${"  ".repeat(e.depth)}${e.text}`);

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
    const before = root(pad).frozenIdeas;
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
    return { pad, knee, sleep, synth: s.frame, before };
  }

  for (const staged of [true, false]) {
    describe(staged ? "via Next draft" : "directly", () => {
      it("writes the idea at the first pick with the picks under it as evidence; the paragraph between follows", () => {
        const env = makeTestEnv();
        const { pad } = synthesize(env, { staged });
        expect(shape(pad)).toEqual([
          IDEA, "  Overload matters most.", "  Volume drives growth.", "  Bad knee: deep squats hurt.", "Sleep eight hours.",
        ]);
      });

      it("keeps each picked paragraph's id, so links and threads on it hold", () => {
        const env = makeTestEnv();
        const { pad, before } = synthesize(env, { staged });
        const after = root(pad).frozenIdeas;
        for (const b of before) expect(after.find((i) => i.text === b.text).id).toBe(b.id);
        expect(before.map((b) => b.id)).not.toContain(after.find((i) => i.text === IDEA).id);
      });

      it("leaves threads open on any paragraph where they are", () => {
        const env = makeTestEnv();
        const { pad, sleep, knee } = synthesize(env, { staged });
        const text = root(pad).text;
        for (const [t, words] of [[knee, "Bad knee"], [sleep, "Sleep"]]) {
          const ann = root(pad).annotations.find((a) => a.id === t.ann);
          expect(ann).toMatchObject({ selectionStart: text.indexOf(words), selectedText: words });
          expect(ann.originalText).toBeUndefined();
        }
        expect(openItems(pad, null).map((i) => i.id).sort()).toEqual([sleep.ann, knee.ann].sort());
      });
    });
  }

  it("a group survives a later Next draft that adds a paragraph above it", () => {
    const env = makeTestEnv();
    let { pad } = synthesize(env, { staged: true });
    const d = drillIntoSpan(pad, {
      parentThreadId: null, title: "Doubt", selectionStart: 0, selectionEnd: 4, selectedText: IDEA.slice(0, 4), writeBack: "annotate",
    }, env);
    pad = setStepOutput(d.pad, { stepId: d.frame.steps[0].id, output: "But is volume the limit?" }, env);
    pad = stageStepOutput(pad, { stepId: d.frame.steps[0].id, annotationId: d.annotationId, text: "But is volume the limit?" }, env);
    pad = advanceToNextDraft(pad, {}, env);
    expect(shape(pad).filter((l) => l.startsWith("  "))).toEqual([
      "  Overload matters most.", "  Volume drives growth.", "  Bad knee: deep squats hurt.",
    ]);
  });

  it("the synthesis thread still shows the paragraphs it gathered", () => {
    const env = makeTestEnv();
    const { pad, synth } = synthesize(env, { staged: false });
    expect(synthesisPicks(pad, synth.id).map((p) => p.text)).toEqual([
      "Overload matters most.", "Volume drives growth.", "Bad knee: deep squats hurt.",
    ]);
  });

  it("picking an idea brings its evidence along: a nested outline", () => {
    const env = makeTestEnv();
    let { pad } = synthesize(env, { staged: false });
    const units = outlineOf(root(pad).frozenIdeas, root(pad).groups).filter((e) => e.depth === 0).map((e) => e.id);
    const s = startSynthesis(pad, { ideaIds: [units[1], units[0]] }, env);
    expect(synthesisPicks(s.pad, s.frame.id)).toHaveLength(2);
    pad = resolveThreadIntoParent(s.pad, { threadId: s.frame.id, result: "Train more, rest enough." }, env).pad;
    expect(shape(pad)).toEqual([
      "Train more, rest enough.",
      `  ${IDEA}`, "    Overload matters most.", "    Volume drives growth.", "    Bad knee: deep squats hurt.",
      "  Sleep eight hours.",
    ]);
  });

  it("evidence cannot be picked on its own (only top-level paragraphs)", () => {
    const env = makeTestEnv();
    const { pad } = synthesize(env, { staged: false });
    const ev = outlineOf(root(pad).frozenIdeas, root(pad).groups).filter((e) => e.depth === 1).map((e) => e.id);
    expect(startSynthesis(pad, { ideaIds: ev.slice(0, 2) }, env).frame).toBeNull();
  });

  it("survives save and load, picks and groups included", () => {
    const env = makeTestEnv();
    const { pad } = synthesize(env, { staged: false });
    const loaded = normalizePad(JSON.parse(JSON.stringify(buildPadSnapshot(pad))), { now: env.now });
    expect(shape(loaded)).toEqual(shape(pad));
  });

  it("a synthesis saved before picks existed still replaces the whole draft", () => {
    const env = makeTestEnv();
    const pad0 = reflecting(env);
    const s = startSynthesis(pad0, { ideaIds: ids(pad0, 0, 3) }, env);
    const snap = JSON.parse(JSON.stringify(buildPadSnapshot(s.pad)));
    for (const a of snap.doc.annotations) delete a.picks;
    const loaded = normalizePad(snap, { now: env.now });
    expect(synthesisPicks(loaded, s.frame.id)).toHaveLength(4);
    const after = resolveThreadIntoParent(loaded, { threadId: s.frame.id, result: IDEA }, env).pad;
    expect(root(after).text).toBe(IDEA);
  });
});

describe("ending and moving a group", () => {
  function grouped(env) {
    const pad0 = reflecting(env);
    const s = startSynthesis(pad0, { ideaIds: ids(pad0, 0, 1) }, env);
    return resolveThreadIntoParent(s.pad, { threadId: s.frame.id, result: IDEA }, env).pad;
  }

  it("Ungroup leaves every paragraph where it is, at the top level; regrouping undoes it", () => {
    const env = makeTestEnv();
    const pad = grouped(env);
    const ideaId = root(pad).frozenIdeas[0].id;
    const evidence = root(pad).groups[ideaId];
    const flat = setIdeaGroup(pad, { padLocator: null, ideaId, evidence: [] }, env);
    expect(root(flat).text).toBe(root(pad).text);
    expect(shape(flat).every((l) => !l.startsWith(" "))).toBe(true);
    expect(shape(setIdeaGroup(flat, { padLocator: null, ideaId, evidence }, env))).toEqual(shape(pad));
  });

  it("moving an idea moves its evidence with it", () => {
    const env = makeTestEnv();
    const pad = grouped(env);
    // Top level is: idea (with 2 under it), Volume, Bad knee. Move the idea down past Volume.
    const moved = reorderBlock(pad, { padLocator: null, fromIdx: 0, toIdx: 1 }, env);
    expect(shape(moved)).toEqual([
      "Volume drives growth.", IDEA, "  Overload matters most.", "  Sleep eight hours.", "Bad knee: deep squats hurt.",
    ]);
  });

  it("moving evidence keeps it among its idea's evidence", () => {
    const env = makeTestEnv();
    const pad = grouped(env);
    const moved = reorderBlock(pad, { padLocator: null, fromIdx: 2, toIdx: 1 }, env);
    expect(shape(moved).slice(0, 3)).toEqual([IDEA, "  Sleep eight hours.", "  Overload matters most."]);
    expect(reorderBlock(moved, { padLocator: null, fromIdx: 1, toIdx: 0 }, env)).toBe(moved);
  });
});
