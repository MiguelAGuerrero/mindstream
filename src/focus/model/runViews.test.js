// What Focus's screens read from the runbook's data (slice 3).
import { describe, expect, it } from "vitest";
import { editRoutine, readRoutine, runVerb } from "../../engine/run";
import { beginDraft, draftEdit } from "../../engine/draft";
import { emptyData } from "../../engine/types";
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
    expect(routineList(d)).toEqual([{ id: R, words: "Weekly review", steps: 3, draft: true, changed: true, runId: expect.any(String) }]);
  });
});
