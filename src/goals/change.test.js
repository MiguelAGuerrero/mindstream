// Change how this goes (Goals slice 6b; docs/goals-design.md §14.2, wizard 2; reports/goals-persona-simulation.md):
// the changes the personas asked for, made on the routine the step is in, previewed in plain words, and saying whether
// they reach the goal being worked on.
import { describe, expect, it } from "vitest";
import { copyFromLibrary } from "../engine/library";
import { place, readRoutine, readRun, runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { ANSWER_KINDS, applyChange, CHANGES, changeTarget, knownAt, previewChange } from "./change";
import { goalStep } from "./goalView";

let n = 0;
const env = () => ({ now: "2026-12-01T10:00:00.000Z", id: () => `c${++n}` });
function inShape() {
  n = 0;
  const c = copyFromLibrary(emptyData(), "goal-make", env());
  let d = runVerb(c.data, { kind: "start", routineId: c.routineId }, env()).data;
  const runId = Object.keys(d.runs)[0];
  d = runVerb(d, { kind: "value", runId, name: "aim", text: "a song", item: place(d, readRun(d, runId)).item.id }, env()).data;
  d = runVerb(d, { kind: "next", runId }, env()).data;
  d = runVerb(d, { kind: "stepIn", runId }, env()).data;
  return { d, runId, make: c.routineId };
}

describe("the step a change is for", () => {
  it("is the step the goal stands on, in the routine it belongs to, named as the person knows it", () => {
    const { d, runId } = inShape();
    const t = changeTarget(d, runId);
    expect(readRoutine(d, t.seq).words).toBe("Shape it");
    expect(t).toMatchObject({ way: "Shape it", text: "Name who “a song” is for" });
  });
});

describe("the changes", () => {
  it("are the ones people asked for, in plain words", () => {
    expect(CHANGES.map((c) => c.label)).toEqual(["Skip it from now on", "Ask something extra here, every time", "Say it differently", "Split it into smaller steps", "Do it earlier", "Do it later", "Wait for something first"]);
  });

  // Roadmap Revision 74: what an extra question's answer is, said as the person would say it.
  it("the kinds of answer are in the first person", () => {
    expect(ANSWER_KINDS.map((k) => k.label)).toEqual(["Something I found out", "Something to do next", "A worry or a doubt", "Something that’s working", "How it felt", "Something I decided"]);
  });

  it("skip it: the step is gone from the way of working, the goal goes on from the next one, and it says so", () => {
    const { d, runId } = inShape();
    const t = changeTarget(d, runId);
    const r = applyChange(d, t, { kind: "skip" }, env());
    expect(r.ok).toBe(true);
    expect(readRoutine(r.data, t.seq).items.map((i) => i.text)).not.toContain(readRoutine(d, t.seq).items[0].text);
    expect(goalStep(r.data, runId).step.text).toMatch(/^Say the one or two things “a song” must do/);
    expect(r.reach).toBe("now");
    expect(r.said).toBe("Skipped from now on, here and in every goal that uses “Shape it”.");
  });

  it("ask something extra: a new question after this one, with a box of the kind chosen, met next", () => {
    const { d, runId } = inShape();
    const t = changeTarget(d, runId);
    const r = applyChange(d, t, { kind: "extra", text: "What would she hum along to?", type: "finding" }, env());
    const items = readRoutine(r.data, t.seq).items;
    expect(items[1]).toMatchObject({ text: "What would she hum along to?", out: "finding" });
    const after = runVerb(r.data, { kind: "next", runId }, env()).data;
    expect(goalStep(after, runId)).toMatchObject({ step: { text: "What would she hum along to?" }, field: { label: "What I found" } });
  });

  it("say it differently, split it (the parts give what the step gave), move it: each on this step", () => {
    const { d, runId } = inShape();
    const t = changeTarget(d, runId);
    const reworded = applyChange(d, t, { kind: "reword", text: "Who is it for?" }, env());
    expect(goalStep(reworded.data, runId).step.text).toBe("Who is it for?");
    const split = applyChange(d, t, { kind: "split", lines: ["Who is it for?", "What do you love that it could borrow from?"] }, env());
    expect(split.ok).toBe(true);
    expect(readRoutine(split.data, t.seq).items.slice(0, 2).map((i) => [i.text, i.out])).toEqual([["Who is it for?", "audience"], ["What do you love that it could borrow from?", "audience"]]);
    const later = applyChange(d, t, { kind: "later" }, env());
    expect(readRoutine(later.data, t.seq).items[1].id).toBe(t.item);
    expect(applyChange(d, t, { kind: "earlier" }, env())).toMatchObject({ ok: false, reason: "cannot" });
  });

  // Revision 121: the smaller steps are written in the steps editor's notation, a For every included.
  it("split into lines with values and a For every: in the step's place, the goal on the first of them", () => {
    const { d, runId } = inShape();
    const t = changeTarget(d, runId);
    const text = "Name who {aim} is for\nList {examples} of songs like {aim}\nFor every example:\n  Write what works in it";
    const r = applyChange(d, t, { kind: "split", text }, env());
    expect(r.ok).toBe(true);
    const items = readRoutine(r.data, t.seq).items;
    expect(items.slice(0, 2).map((i) => [i.text, i.out])).toEqual([["Name who {aim} is for", "audience"], ["List examples of songs like {aim}", "examples"]]);
    const each = readRoutine(r.data, items[2].ref);
    expect(each.each).toMatchObject({ item: "example", list: "examples" });
    expect(each.items.map((i) => i.text)).toEqual(["Write what works in it"]);
    expect(items[3].text).toMatch(/^Say the one or two things/);
    expect(goalStep(r.data, runId).step.text).toBe("Name who “a song” is for");
  });

  it("split refuses one plain line, and lines with a problem, changing nothing", () => {
    const { d, runId } = inShape();
    const t = changeTarget(d, runId);
    expect(applyChange(d, t, { kind: "split", text: "Name who {aim} is for" }, env())).toMatchObject({ ok: false, reason: "empty" });
    expect(applyChange(d, t, { kind: "split", text: "Ask around\nFor every banana:\n  Peel it" }, env())).toMatchObject({ ok: false, reason: "lines" });
  });

  it("knows the values at the step: what its way takes and what the steps before it give", () => {
    const { d, runId } = inShape();
    const t = changeTarget(d, runId);
    expect(knownAt(d, t)).toEqual(["aim"]);
    expect(knownAt(d, { ...t, item: readRoutine(d, t.seq).items[2].id })).toEqual(["aim", "audience", "criterion · done"]);
  });

  it("wait for something first: a wait before this step, reached the next time this comes up", () => {
    const { d, runId } = inShape();
    const t = changeTarget(d, runId);
    const r = applyChange(d, t, { kind: "wait", text: "a walk to think about her" }, env());
    expect(readRoutine(r.data, t.seq).items[0]).toMatchObject({ wait: "a walk to think about her" });
    expect(r.reach).toBe("next");
    expect(r.said).toBe("From the next time this comes up, here and in every goal that uses “Shape it”.");
  });

  // Revision 75: "I'm waiting on something" from "I'm not sure yet": the wait is put before the step and the goal is on it
  // now, in the same change (one Undo).
  it("wait now: the goal stands on the new wait at once, and the step comes after it", () => {
    const { d, runId } = inShape();
    const t = changeTarget(d, runId);
    const r = applyChange(d, t, { kind: "wait", text: "a reply from her", now: true }, env());
    expect(r).toMatchObject({ ok: true, reach: "now" });
    expect(goalStep(r.data, runId).step.kind).toBe("wait");
    expect(goalStep(r.data, runId).step.text).toMatch(/a reply from her/);
    expect(r.said).toBe("Waiting now, and each time this comes up, here and in every goal that uses “Shape it”.");
    const after = runVerb(r.data, { kind: "next", runId }, env()).data;
    expect(goalStep(after, runId).step.itemId).toBe(t.item);
  });

  it("refused, with nothing changed: no words for words it needs; a type outside the vocabulary", () => {
    const { d, runId } = inShape();
    const t = changeTarget(d, runId);
    expect(applyChange(d, t, { kind: "extra", text: "  ", type: "finding" }, env())).toMatchObject({ ok: false, data: d });
    expect(applyChange(d, t, { kind: "extra", text: "Why?", type: "vibe" }, env())).toMatchObject({ ok: false, data: d });
  });
});

describe("the preview", () => {
  it("shows the way of working's steps after the change, in plain words, the changed one marked", () => {
    const { d, runId } = inShape();
    const t = changeTarget(d, runId);
    const p = previewChange(d, t, { kind: "extra", text: "What would she hum along to?", type: "finding" }, env());
    expect(p.slice(0, 3)).toEqual([
      { text: "Name who my aim is for", here: true },
      { text: "What would she hum along to?", changed: true },
      { text: "Say the one or two things my aim must do for who it’s for to be done enough" },
    ]);
  });
});
