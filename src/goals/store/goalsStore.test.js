// Goals' store (slice 5): a goal started from a skeleton, set aside, removed and restored, finished — and kept.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useGoalsStore } from "./goalsStore";
import { useRunbookStore } from "../../runbook/store/runbookStore";
import { openLoopsForRunbook } from "../../runbook/openLoops";
import { readRoutine, readRun } from "../../engine/run";
import { goalStep } from "../goalView";
import { changeTarget } from "../change";

let opened = [];
async function openPage() {
  await Promise.all(opened.map((s) => s.whenSaved()));
  setActivePinia(createPinia());
  const rb = useRunbookStore();
  const goals = useGoalsStore();
  opened.push(rb, goals);
  expect(await rb.hydrate()).toBe(true);
  expect(await goals.hydrate()).toBe(true);
  return { rb, goals };
}
beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
afterEach(async () => {
  await Promise.all(opened.map((s) => s.whenSaved()));
  opened = [];
});

describe("a goal", () => {
  it("starts from a copy of its skeleton, its aim given, its run listed by the goal and not as a Focus run", async () => {
    const { rb, goals } = await openPage();
    const r = goals.startGoal({ aim: "A song for my sister", kind: "make", done: "it plays end to end", limit: "two evenings" });
    expect(r.ok).toBe(true);
    const g = goals.goals[r.id];
    expect(g).toMatchObject({ aim: "A song for my sister", kind: "make", status: "open", runId: r.runId, answers: { "criterion · done": "it plays end to end", "criterion · limit": "two evenings" } });
    expect(readRoutine(rb.data, g.routineId).words).toBe("Make something");
    expect(goalStep(rb.data, r.runId).step).toMatchObject({ kind: "part", text: "Shape it" });
    expect(openLoopsForRunbook(rb.data).some((l) => l.place.run === r.runId)).toBe(false);
    expect(goals.openLoops.map((l) => [l.title, l.next])).toEqual([["A song for my sister", "At: Shape it"]]);
  });

  it("a second goal of the same kind uses the person's own routine, so what they changed carries on", async () => {
    const { rb, goals } = await openPage();
    const a = goals.startGoal({ aim: "A song", kind: "make" });
    rb.editRoutine({ routineId: a.routineId, edit: { kind: "addStep", text: "Play it to someone", after: null } });
    const b = goals.startGoal({ aim: "A poem", kind: "make" });
    expect(b.routineId).toBe(a.routineId);
    expect(Object.values(rb.data.routines).filter((x) => x.words === "Make something")).toHaveLength(1);
  });

  it("can start from how an earlier goal was done", async () => {
    const { rb, goals } = await openPage();
    const a = goals.startGoal({ aim: "A song", kind: "make" });
    rb.copyRoutine({ routineId: a.routineId, words: "Make a song" });
    const mine = Object.values(rb.data.routines).find((x) => x.words === "Make a song").id;
    goals.goals[a.id].routineId = mine;
    const b = goals.startGoal({ aim: "Another song", kind: "make", fromGoal: a.id });
    expect(b.routineId).toBe(mine);
  });

  it("set aside: no longer listed on Home, its run put down; Take up lists it again", async () => {
    const { rb, goals } = await openPage();
    const r = goals.startGoal({ aim: "A song", kind: "make" });
    expect(goals.setAsideGoal({ id: r.id }).ok).toBe(true);
    expect(goals.openLoops).toEqual([]);
    expect(readRun(rb.data, r.runId).status).not.toBe("running");
    expect(openLoopsForRunbook(rb.data).some((l) => l.place.run === r.runId)).toBe(false);
    goals.takeUpGoal({ id: r.id });
    expect(goals.openLoops).toHaveLength(1);
  });

  it("removed: its open run goes back to Focus's list, where End is; Restore makes it the goal's again", async () => {
    const { rb, goals } = await openPage();
    const r = goals.startGoal({ aim: "A song", kind: "make" });
    goals.removeGoal({ id: r.id });
    expect(goals.openLoops).toEqual([]);
    expect(openLoopsForRunbook(rb.data).some((l) => l.place.run === r.runId)).toBe(true);
    goals.restoreGoal({ id: r.id });
    expect(openLoopsForRunbook(rb.data).some((l) => l.place.run === r.runId)).toBe(false);
    expect(goals.openLoops).toHaveLength(1);
  });

  it("done: what its run gave back is kept as typed outputs, a link found in the words", async () => {
    const { rb, goals } = await openPage();
    const r = goals.startGoal({ aim: "Should I switch to nursing?", kind: "decide" });
    // Walk to the end, answering every question and stepping into every part.
    for (let guard = 0; guard < 300 && !readRun(rb.data, r.runId).endedAt; guard++) {
      const v = goalStep(rb.data, r.runId);
      if (v.canBegin) rb.stepIn({ runId: r.runId });
      else {
        if (v.field) {
          const text = v.field.name === "decision" ? "Stay, and shadow a nurse first: https://example.com/notes" : v.field.list ? "" : `some ${v.field.name}`;
          if (text) rb.typeValue({ runId: r.runId, item: v.step.itemId, name: v.field.name, text });
        }
        rb.nextStep({ runId: r.runId });
      }
    }
    expect(readRun(rb.data, r.runId).endedAt).toBeTruthy();
    goals.finishGoal({ id: r.id });
    const g = goals.goals[r.id];
    expect(g.status).toBe("done");
    expect(g.outputs.find((o) => o.type === "decision")).toMatchObject({ words: "Stay, and shadow a nurse first: https://example.com/notes", link: { where: "https://example.com/notes" } });
    expect(goals.openLoops).toEqual([]);
  });

  it("done after a long run: the outputs are still kept when the run's record was cut for size", async () => {
    const { rb, goals } = await openPage();
    const r = goals.startGoal({ aim: "Should I switch to nursing?", kind: "decide" });
    const long = "x".repeat(1900);
    for (let guard = 0; guard < 3000 && !readRun(rb.data, r.runId).endedAt; guard++) {
      const v = goalStep(rb.data, r.runId);
      if (v.canBegin) rb.stepIn({ runId: r.runId });
      else {
        if (v.field) {
          const text = v.field.name === "decision" ? "Stay, and shadow a nurse first" : `${v.field.name} ${long}`;
          const items = v.field.list ? [`one ${long}`, `two ${long}`] : undefined;
          rb.typeValue({ runId: r.runId, item: v.step.itemId, name: v.field.name, text, ...(items && { items }) });
        }
        rb.nextStep({ runId: r.runId });
      }
    }
    expect(readRun(rb.data, r.runId).endedAt).toBeTruthy();
    expect(rb.data.runs[r.runId].record.cut).toContain("values");
    goals.finishGoal({ id: r.id });
    expect(goals.goals[r.id].outputs.find((o) => o.type === "decision")).toMatchObject({ words: "Stay, and shadow a nurse first" });
  });

  it("is kept: a goal started on one page is there on the next", async () => {
    const first = await openPage();
    const r = first.goals.startGoal({ aim: "A song", kind: "make" });
    const second = await openPage();
    expect(second.goals.goals[r.id]).toMatchObject({ aim: "A song", runId: r.runId });
    expect(readRun(second.rb.data, r.runId)).toBeTruthy();
  });

  it("Change how this goes: made on the way of working, noted with the goal, and one Undo takes it back", async () => {
    const { rb, goals } = await openPage();
    const r = goals.startGoal({ aim: "A song", kind: "make" });
    rb.stepIn({ runId: r.runId });
    const target = changeTarget(rb.data, r.runId);
    const shape = JSON.stringify(rb.data.routines[target.seq]);
    const c = goals.changeHowItGoes({ id: r.id, target, change: { kind: "extra", text: "What would she hum along to?", type: "finding" }, why: "I always start from a tune" });
    expect(c).toMatchObject({ ok: true, reach: "now" });
    expect(rb.data.routines[target.seq].items[1]).toMatchObject({ text: "What would she hum along to?", out: "finding" });
    expect(goals.goals[r.id].changes).toEqual([expect.objectContaining({ way: "Shape it", why: "I always start from a tune" })]);
    expect(goals.goals[r.id].changes[0].what).toMatch(/^Ask something extra here, every time: “What would she hum along to\?”/);
    rb.undoLast();
    expect(JSON.stringify(rb.data.routines[target.seq])).toBe(shape);
  });
});
