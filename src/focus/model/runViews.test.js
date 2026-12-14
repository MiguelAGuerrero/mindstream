// What Focus's screens read from the runbook's data (slice 3).
import { describe, expect, it } from "vitest";
import { editRoutine, readRoutine, runVerb } from "../../engine/run";
import { beginDraft, draftEdit } from "../../engine/draft";
import { emptyData } from "../../engine/types";
import { readNotation, writeNotation } from "../../runbook/notation";
import { boardColumns, levelCards, queueList, routineEditor, routineList, runCard, runningRunId, runSteps } from "./runViews";

function world() {
  let n = 0;
  let t = 0;
  const env = () => ({ now: new Date(Date.UTC(2026, 10, 30, 9, 0, t++)).toISOString(), id: () => `x${++n}` });
  let d = emptyData();
  const ok = (r) => {
    expect(r.ok, r.reason).toBe(true);
    d = r.data;
    return r;
  };
  const R = ok(runVerb(d, { kind: "new", words: "Weekly review" }, env())).routineId;
  for (const s of ["Clear the inbox", "Pick three things", "Book the time"]) ok(editRoutine(d, R, { kind: "addStep", text: s }, env()));
  const [a, b] = readRoutine(d, R).items.map((i) => i.id);
  ok(editRoutine(d, R, { kind: "breakDown", item: b, steps: ["List them", "Choose"] }, env()));
  const run = ok(runVerb(d, { kind: "start", routineId: R }, env())).runId;
  ok(runVerb(d, { kind: "next", runId: run }, env()));
  ok(runVerb(d, { kind: "stepIn", runId: run }, env()));
  const task = ok(runVerb(d, { kind: "task", words: "Call the bank" }, env())).runId;
  return { data: d, env, R, run, task, a, b };
}

describe("Focus's views of the runbook", () => {
  it("the card is the step the run is on, with the levels it is in", () => {
    const { data, run } = world();
    expect(runningRunId(data)).toBe(run);
    const c = runCard(data, run);
    expect(c).toMatchObject({ title: "Weekly review", depth: 2, canDecompose: true, editable: true, task: false, decision: null });
    expect(c.step.words).toBe("List them");
    expect(c.trail).toBe("Weekly review  ›  Pick three things");
    expect(levelCards(data, run).map((x) => [x.title, x.isActive])).toEqual([["Weekly review", false], ["Pick three things", false], ["List them", true]]);
  });

  it("the queue lists each open run, top first; the one running is active", () => {
    const { data, run, task } = world();
    const rows = queueList(data);
    expect(rows.map((r) => [r.runId, r.problem, r.current, r.isActive, r.task])).toEqual([
      [run, "Weekly review", "List them", true, false],
      [task, "Call the bank", "Call the bank", false, true],
    ]);
    expect(boardColumns(data).map((c) => [c.id, c.state, c.cards.at(-1).title])).toEqual([[run, "live", "List them"], [task, "parked", "Call the bank"]]);
  });

  it("the trail's steps: every step of the run, the one it is on, and those behind it", () => {
    const { data, run } = world();
    const s = runSteps(data, run);
    expect(s.rows.map((r) => [r.words, r.depth, r.here, r.done])).toEqual([
      ["Clear the inbox", 0, false, true],
      ["Pick three things", 0, false, false],
      ["List them", 1, true, false],
      ["Choose", 1, false, false],
      ["Book the time", 0, false, false],
    ]);
  });

  it("Revision 103: after the last smaller step, the card is back on the step broken down, its smaller steps done", () => {
    const { data, env, run } = world();
    let d = runVerb(data, { kind: "next", runId: run }, env()).data;
    expect(runCard(d, run)).toMatchObject({ step: { words: "Choose" }, next: "next", ends: false });
    d = runVerb(d, { kind: "next", runId: run }, env()).data;
    expect(runCard(d, run)).toMatchObject({ step: { words: "Pick three things" }, returned: true, depth: 1 });
    expect(runSteps(d, run).rows.map((r) => [r.words, r.here, r.done])).toEqual([
      ["Clear the inbox", false, true],
      ["Pick three things", true, false],
      ["List them", false, true],
      ["Choose", false, true],
      ["Book the time", false, false],
    ]);
    d = runVerb(d, { kind: "next", runId: run }, env()).data;
    expect(runCard(d, run).step.words).toBe("Book the time");
    expect(runCard(d, run).returned).toBeUndefined();
  });

  // Queue 20261207-focus-shows-braces: the outline reads as the routine was written — no braces, each line as typed.
  it("the outline lists a routine written as lines as they were written, without braces", () => {
    let n = 0;
    const env = () => ({ now: "2026-12-07T09:00:00.000Z", id: () => `w${++n}` });
    const made = runVerb(emptyData(), { kind: "new", words: "Read a book" }, env());
    const apply = (data, seq, edit) => {
      const ids = [];
      const r = editRoutine(data, seq, edit, { now: env().now, id: () => (ids.push(`w${++n}`), ids[ids.length - 1]) });
      return r.ok ? { ok: true, data: r.data, ids } : { ok: false, reason: r.reason };
    };
    const lines = ["Pick a {book}", "Break {book} into {chunks}", "For every chunk:", "  Read the {chunk} and write its {main idea}", "Join the {main ideas} into {notes}"].join("\n");
    const w = writeNotation(made.data, made.routineId, readNotation(lines), apply);
    expect(w.ok).toBe(true);
    // Save keeps each line beside its step (routineMeta's `said`).
    const routines = Object.fromEntries(Object.entries(w.data.routines).map(([id, r]) => [id, { ...r, items: r.items.map((i) => (w.said[i.id] ? { ...i, said: w.said[i.id] } : i)) }]));
    const d = runVerb({ ...w.data, routines }, { kind: "start", routineId: made.routineId }, env());
    expect(runSteps(d.data, d.runId).rows.map((r) => r.words)).toEqual([
      "Pick a book",
      "Break book into chunks",
      "For every chunk",
      "Read the chunk and write its main idea",
      "Join the main ideas into notes",
    ]);
    // A routine with no lines kept (made in Steps, or before Revision 100): its own words, braces dropped.
    const plain = runVerb(emptyData(), { kind: "new", words: "Plain" }, env());
    let p = editRoutine(plain.data, plain.routineId, { kind: "addStep", text: "Ask about {topic}" }, env()).data;
    const run = runVerb(p, { kind: "start", routineId: plain.routineId }, env());
    expect(runSteps(run.data, run.runId).rows.map((r) => r.words)).toEqual(["Ask about topic"]);
  });

  it("a decision step's options are read from its step", () => {
    const { data, env, R, a } = world();
    let d = editRoutine(data, R, { kind: "gives", item: a, name: "inbox" }, env()).data;
    const items = d.routines[R].items.map((i) => (i.id === a ? { ...i, expects: "decide", options: ["Zero", "Later"] } : i));
    d = { ...d, routines: { ...d.routines, [R]: { ...d.routines[R], items } } };
    const run = runVerb(d, { kind: "jump", runId: Object.keys(d.runs)[0], to: { path: [a] } }, env());
    expect(runCard(run.data, Object.keys(d.runs)[0]).decision).toEqual({ options: ["Zero", "Later"], name: "inbox" });
  });

  it("the routine editor reads the draft while there is one, and says which rows can be edited", () => {
    const { data, env, R, b } = world();
    expect(routineEditor(data, R)).toMatchObject({ name: "Weekly review", editing: false });
    expect(routineEditor(data, R).rows.every((r) => !r.editable)).toBe(true);
    let d = beginDraft(data, R, env()).data;
    d = draftEdit(d, R, { seq: R, edit: { kind: "addStep", text: "Celebrate" } }, env()).data;
    const ed = routineEditor(d, R);
    expect(ed).toMatchObject({ editing: true, changed: true });
    expect(ed.rows.map((r) => [r.words, r.editable])).toEqual([
      ["Clear the inbox", true],
      ["Pick three things", true],
      ["List them", true],
      ["Choose", true],
      ["Book the time", true],
      ["Celebrate", true],
    ]);
    expect(ed.rows.find((r) => r.itemId === b).broken).toBe(true);
    expect(routineList(d)).toEqual([{ id: R, words: "Weekly review", gap: "", steps: 3, draft: true, changed: true, runId: expect.any(String) }]);
  });

  it("inside a For each, the card says the item this round is on, and the step reads it in place (slice 4)", () => {
    let n = 0;
    const env = () => ({ now: "2026-11-30T09:00:00.000Z", id: () => `p${++n}` });
    let d = emptyData();
    const R = runVerb(d, { kind: "new", words: "Photos" }, env());
    d = editRoutine(R.data, R.routineId, { kind: "addStep", text: "List the photos" }, env()).data;
    const a = readRoutine(d, R.routineId).items[0].id;
    d = editRoutine(d, R.routineId, { kind: "gives", item: a, name: "photos" }, env()).data;
    d = editRoutine(d, R.routineId, { kind: "addEach", item: "photo", list: "photos" }, env()).data;
    d = editRoutine(d, readRoutine(d, R.routineId).items[1].ref, { kind: "addStep", text: "Crop {photo}" }, env()).data;
    d = editRoutine(d, R.routineId, { kind: "addWait", wait: "the prints" }, env()).data;
    const start = runVerb(d, { kind: "start", routineId: R.routineId }, env());
    const run = start.runId;
    d = start.data;
    expect(runCard(d, run).fields).toEqual([{ name: "photos", text: "", gives: true, list: true }]);
    d = runVerb(d, { kind: "value", runId: run, name: "photos", text: "", item: a, items: ["beach", "cat"] }, env()).data;
    d = runVerb(d, { kind: "next", runId: run }, env()).data;
    expect(runCard(d, run)).toMatchObject({ shown: "Crop beach", each: { name: "photo", text: "beach", n: 1, of: 2 } });
    d = runVerb(d, { kind: "next", runId: run }, env()).data;
    expect(runCard(d, run)).toMatchObject({ shown: "Crop cat", each: { n: 2, of: 2 } });
    d = runVerb(d, { kind: "next", runId: run }, env()).data;
    expect(runCard(d, run)).toMatchObject({ shown: "the prints", next: "done", each: null, waiting: { words: "the prints" } });
  });
});

describe("the outline of a run in an In any order block (Revision 121)", () => {
  it("strikes through only the threads that have ended, never one not taken up or put down", () => {
    let n = 0;
    const env = () => ({ now: `2026-12-14T10:00:${String(n).padStart(2, "0")}.000Z`, id: () => `t${++n}` });
    let d = runVerb(emptyData(), { kind: "new", words: "Resolve the issues" }, env());
    const id = d.routineId;
    d = editRoutine(d.data, id, { kind: "addAny", parts: ["Login", "Export", "Search"] }, env());
    let r = runVerb(d.data, { kind: "start", routineId: id }, env());
    const runId = r.runId;
    const block = readRoutine(r.data, readRoutine(r.data, id).items[0].ref).items;
    r = runVerb(r.data, { kind: "part", runId, level: 0, part: block[0].id }, env());
    r = runVerb(r.data, { kind: "next", runId }, env());
    r = runVerb(r.data, { kind: "part", runId, level: 0, part: block[2].id }, env());
    expect(runSteps(r.data, runId).rows.map((x) => [x.words, x.done])).toEqual([
      ["In any order", false],
      ["Login", true],
      ["Export", false],
      ["Search", false],
    ]);
  });
});
