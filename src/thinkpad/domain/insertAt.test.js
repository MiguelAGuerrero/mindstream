// A routine run at a point in the document (roadmap Revision 79, "a pipe runs in line, where it is called"; the
// control and where its working lives decided by Miguel, 2026-12-06). Called with nothing selected, a routine takes
// nothing; it opens a thread anchored at the paragraph the + was beside, and Resolve writes only its output there,
// as a new paragraph after it. The thread keeps the steps as the working. Expected values come from those
// decisions, never from running the code.
import { describe, expect, it } from "vitest";
import {
  createPad, setPadText, padForThread, drillIntoSpan, writeStepsInto, routineAt, resolveThreadIntoParent,
  discardThread, openItems, enterReflect, setStepOutput, stageStepOutput, advanceToNextDraft,
} from "./thinkPadModel";
import { buildPadSnapshot, normalizePad } from "./padPersistenceMapper";
import { makeTestEnv } from "./__testkit__";

const TEXT = "First thought.\n\nSecond thought.\n\nThird thought.";
const steps = [
  { prompt: "Say what is wrong", gives: "The trouble" },
  { prompt: "Say it as a problem to investigate", gives: "The problem" },
];

function padWith(env, text = TEXT) {
  return setPadText(createPad({ title: "doc", now: env.now }, env), { text }, env);
}

// The offset at the end of the paragraph that starts with `words`.
const endOf = (text, words) => text.indexOf(words) + text.slice(text.indexOf(words)).split("\n\n")[0].length;

function insertAt(env, pad, at) {
  return drillIntoSpan(pad, { parentThreadId: null, title: "Problem statement", insert: true, at }, env);
}

describe("a routine called at a point (an insert)", () => {
  it("opens a thread anchored on the paragraph it was called beside, holding no words of it", () => {
    const env = makeTestEnv();
    const pad = padWith(env);
    const second = pad.doc.ideas[1];
    const { pad: next, frame } = insertAt(env, pad, endOf(TEXT, "Second"));
    expect(frame).not.toBe(null);
    expect(frame.parentAnchor.insert).toBe(true);
    const ann = next.doc.annotations.find((a) => a.id === frame.parentAnchor.annotationId);
    expect(ann.insert).toBe(true);
    expect(ann.ideaId).toBe(second.id);
    expect(ann.selectedText).toBe("");
    expect(ann.selectionStart).toBe(ann.selectionEnd);
    // The document's words are untouched.
    expect(next.doc.text).toBe(TEXT);
  });

  it("called with the cursor inside a paragraph anchors on that paragraph", () => {
    const env = makeTestEnv();
    const pad = padWith(env);
    const { pad: next, frame } = insertAt(env, pad, TEXT.indexOf("Second") + 3);
    const ann = next.doc.annotations.find((a) => a.id === frame.parentAnchor.annotationId);
    expect(ann.ideaId).toBe(pad.doc.ideas[1].id);
  });

  it("works on an empty document", () => {
    const env = makeTestEnv();
    const pad = createPad({ title: "doc", now: env.now }, env);
    const { pad: next, frame } = insertAt(env, pad, 0);
    expect(frame).not.toBe(null);
    const r = resolveThreadIntoParent(next, { threadId: frame.id, result: "The problem is X." }, env);
    expect(r.resolved).toBe(true);
    expect(r.pad.doc.text).toBe("The problem is X.");
  });

  it("its routine is given nothing", () => {
    const env = makeTestEnv();
    let { pad, frame } = insertAt(env, padWith(env), endOf(TEXT, "First"));
    pad = writeStepsInto(pad, { threadId: frame.id, steps }, env);
    const r = routineAt(pad, frame.id);
    expect(r.routine.given).toBe(false);
    expect(r.routine.steps).toHaveLength(2);
  });

  it("resolves its output as a new paragraph right after the one it was called beside", () => {
    const env = makeTestEnv();
    const { pad, frame } = insertAt(env, padWith(env), endOf(TEXT, "First"));
    const r = resolveThreadIntoParent(pad, { threadId: frame.id, result: "The problem is X." }, env);
    expect(r.resolved).toBe(true);
    expect(r.pad.doc.text).toBe("First thought.\n\nThe problem is X.\n\nSecond thought.\n\nThird thought.");
    // The paragraphs stay in step with the text, and keep their ids.
    expect(r.pad.doc.ideas.map((i) => i.text)).toEqual(["First thought.", "The problem is X.", "Second thought.", "Third thought."]);
    expect(r.pad.doc.ideas[0].id).toBe(pad.doc.ideas[0].id);
    expect(r.pad.doc.ideas[2].id).toBe(pad.doc.ideas[1].id);
    // The anchor now covers the output, like any resolved thread.
    const ann = r.pad.doc.annotations.find((a) => a.id === frame.parentAnchor.annotationId);
    expect(ann.resolved).toBe(true);
    expect(r.pad.doc.text.slice(ann.selectionStart, ann.selectionEnd)).toBe("The problem is X.");
    // The working is kept: the thread is still there.
    expect(padForThread(r.pad, frame.id)).not.toBe(null);
  });

  it("follows its paragraph when the person writes on above it or edits it", () => {
    const env = makeTestEnv();
    let { pad, frame } = insertAt(env, padWith(env), endOf(TEXT, "Second"));
    pad = setPadText(pad, { text: "Zero.\n\nFirst thought.\n\nSecond thought, edited.\n\nThird thought." }, env);
    // (Ids follow place under a plain text edit; the second paragraph is now "First thought.".) Use the paragraph by id:
    const anchored = pad.doc.annotations.find((a) => a.id === frame.parentAnchor.annotationId).ideaId;
    const anchoredText = pad.doc.ideas.find((i) => i.id === anchored).text;
    const r = resolveThreadIntoParent(pad, { threadId: frame.id, result: "Out." }, env);
    const ideasAfter = r.pad.doc.ideas.map((i) => i.text);
    expect(ideasAfter[ideasAfter.indexOf(anchoredText) + 1]).toBe("Out.");
  });

  it("lands at the end when its paragraph has been deleted", () => {
    const env = makeTestEnv();
    let { pad, frame } = insertAt(env, padWith(env, "Only one.\n\nTwo."), endOf("Only one.\n\nTwo.", "Two"));
    pad = setPadText(pad, { text: "Only one." }, env);
    const r = resolveThreadIntoParent(pad, { threadId: frame.id, result: "Out." }, env);
    expect(r.pad.doc.text).toBe("Only one.\n\nOut.");
  });

  it("other threads' passages after the point move with their words", () => {
    const env = makeTestEnv();
    let pad = padWith(env);
    const other = drillIntoSpan(pad, { parentThreadId: null, title: "Third", selectionStart: TEXT.indexOf("Third"), selectionEnd: TEXT.indexOf("Third") + 5, selectedText: "Third" }, env);
    const { pad: withInsert, frame } = insertAt(env, other.pad, endOf(TEXT, "First"));
    const r = resolveThreadIntoParent(withInsert, { threadId: frame.id, result: "Inserted." }, env);
    const ann = r.pad.doc.annotations.find((a) => a.id === other.annotationId);
    expect(r.pad.doc.text.slice(ann.selectionStart, ann.selectionEnd)).toBe("Third");
  });

  it("survives a reload", () => {
    const env = makeTestEnv();
    const { pad, frame } = insertAt(env, padWith(env), endOf(TEXT, "First"));
    const back = normalizePad(buildPadSnapshot(pad), { now: env.now });
    const ann = back.doc.annotations.find((a) => a.id === frame.parentAnchor.annotationId);
    expect(ann).toBeTruthy();
    expect(ann.insert).toBe(true);
    expect(back.threads.find((t) => t.id === frame.id).parentAnchor.insert).toBe(true);
    const r = resolveThreadIntoParent(back, { threadId: frame.id, result: "Out." }, env);
    expect(r.pad.doc.text).toBe("First thought.\n\nOut.\n\nSecond thought.\n\nThird thought.");
  });

  it("left untouched, it can be discarded, anchor and all", () => {
    const env = makeTestEnv();
    const { pad, frame } = insertAt(env, padWith(env), endOf(TEXT, "First"));
    const gone = discardThread(pad, frame.id, env);
    expect(gone.threads).toHaveLength(0);
    expect(gone.doc.annotations.filter((a) => a.insert)).toHaveLength(0);
  });

  it("is an open item at its level until it is resolved", () => {
    const env = makeTestEnv();
    const { pad, frame } = insertAt(env, padWith(env), endOf(TEXT, "First"));
    expect(openItems(pad, null).length).toBeGreaterThan(0);
    const r = resolveThreadIntoParent(pad, { threadId: frame.id, result: "Out." }, env);
    expect(openItems(r.pad, null)).toHaveLength(0);
  });

  it("an ordinary drill still needs words", () => {
    const env = makeTestEnv();
    const pad = padWith(env);
    expect(drillIntoSpan(pad, { parentThreadId: null, title: "x", selectionStart: 3, selectionEnd: 3 }, env).frame).toBe(null);
  });

  it("resolved while the document is in Reflect, the output lands after its paragraph at the next draft", () => {
    const env = makeTestEnv();
    let { pad, frame } = insertAt(env, padWith(env), endOf(TEXT, "First"));
    pad = enterReflect(pad, {}, env);
    const stepId = frame.steps[0].id;
    pad = setStepOutput(pad, { stepId, output: "Out." }, env);
    pad = stageStepOutput(pad, { stepId, annotationId: frame.parentAnchor.annotationId, text: "Out." }, env);
    pad = advanceToNextDraft(pad, {}, env);
    expect(pad.doc.text).toBe("First thought.\n\nOut.\n\nSecond thought.\n\nThird thought.");
  });
});
