// Goals' store (slice 5): a goal started from a skeleton, set aside, removed and restored, finished — and kept.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useGoalsStore } from "./goalsStore";
import { useRunbookStore } from "../../runbook/store/runbookStore";
import { openLoopsForRunbook } from "../../runbook/openLoops";
import { readRoutine, readRun, routineNamed } from "../../engine/run";
import { routineList } from "../../runbook/routineViews";
import { copyFromLibrary } from "../../engine/library";
import { goalStep } from "../goalView";
import { changeTarget } from "../change";
import { givenFor, waysAt } from "../ways";
import { partsAt } from "../goalModel";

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

/**
 * Decision 10: a goal is worked by the general routine. Its first step is the guess; its way was said at Start a goal.
 * Into the way: the guess answered, the way chosen (as the page does, from what was said), and begun.
 */
function intoTheWay(rb, goals, r) {
  const v = goalStep(rb.data, r.runId);
  rb.typeValue({ runId: r.runId, item: v.step.itemId, name: v.field.name, text: "a guess" });
  rb.nextStep({ runId: r.runId });
  const w = goalStep(rb.data, r.runId);
  rb.typeValue({ runId: r.runId, item: w.step.itemId, name: w.field.name, text: goals.goals[r.id].answers["the way"] });
  rb.nextStep({ runId: r.runId });
  rb.stepIn({ runId: r.runId });
}
/** At a decision, the option to take: the way said at Start a goal, no deeper, else the first. */
const optionFor = (goals, id, f) => (f.name === "the way" ? goals.goals[id].answers["the way"] : f.name === "whether to go deeper" ? "Settle it on what came back" : f.options[0]);

describe("a goal", () => {
  it("starts from a copy of its skeleton, its aim given, its run listed by the goal and not as a Focus run", async () => {
    const { rb, goals } = await openPage();
    const r = goals.startGoal({ aim: "A song for my sister", kind: "make", done: "it plays end to end", limit: "two evenings" });
    expect(r.ok).toBe(true);
    const g = goals.goals[r.id];
    expect(g).toMatchObject({ aim: "A song for my sister", kind: "make", status: "open", runId: r.runId, answers: { "criterion · done": "it plays end to end", "criterion · limit": "two evenings" } });
    expect(readRoutine(rb.data, g.routineId).words).toBe("Work it out");
    expect(goalStep(rb.data, r.runId).field.name).toBe("hypothesis");
    expect(openLoopsForRunbook(rb.data).some((l) => l.place.run === r.runId)).toBe(false);
    expect(goals.openLoops[0].next).toMatch(/^At: State what working on “A song for my sister” will come to/);
    intoTheWay(rb, goals, r);
    expect(goalStep(rb.data, r.runId).step).toMatchObject({ kind: "part", text: "Shape it" });
    expect(goals.openLoops.map((l) => [l.title, l.next])).toEqual([["A song for my sister", "At: Shape it"]]);
  });

  // Revision 71 (Miguel): "the particular instantiation of that method belongs to the user"; the templates stay the same.
  it("each goal runs its own copy of its method, kept with the goal and not listed in Routines", async () => {
    const { rb, goals } = await openPage();
    const a = goals.startGoal({ aim: "A song", kind: "make" });
    const b = goals.startGoal({ aim: "A poem", kind: "make" });
    expect(b.routineId).not.toBe(a.routineId);
    expect(readRoutine(rb.data, a.routineId)).toMatchObject({ words: "Work it out", ownedBy: a.id });
    expect(readRoutine(rb.data, b.routineId)).toMatchObject({ words: "Work it out", ownedBy: b.id });
    // Its ways of working are its own too: the routines its decisions lead to are not the other's.
    const waysOf = (g) => readRoutine(rb.data, readRun(rb.data, g.runId).routineId).items.flatMap((i) => i.routes ?? []);
    expect(waysOf(a).length).toBeGreaterThan(0);
    expect(waysOf(a).some((ref) => waysOf(b).includes(ref))).toBe(false);
    expect(routineList(rb.data).map((r) => r.words)).not.toContain("Work it out");
    expect(routineNamed(rb.data, "Work it out")).toBeUndefined();
  });

  it("a change made in one goal stays in that goal; the next goal starts as the template has it", async () => {
    const { rb, goals } = await openPage();
    const a = goals.startGoal({ aim: "A song", kind: "make" });
    goalStep(rb.data, a.runId).canBegin && rb.stepIn({ runId: a.runId });
    const target = changeTarget(rb.data, a.runId);
    const first = target.text;
    const r = goals.changeHowItGoes({ id: a.id, target, change: { kind: "reword", text: "Who is it for, really?" } });
    expect(r).toMatchObject({ ok: true, said: "Changed now, in this goal." });
    expect(goalStep(rb.data, a.runId).step.text).toBe("Who is it for, really?");
    const b = goals.startGoal({ aim: "A poem", kind: "make" });
    rb.stepIn({ runId: b.runId });
    expect(goalStep(rb.data, b.runId).step.text).toBe(first.replace("“A song”", "“A poem”"));
  });

  it("can start from how an earlier goal was done: a copy of that goal's own, with its changes", async () => {
    const { rb, goals } = await openPage();
    const a = goals.startGoal({ aim: "A song", kind: "make" });
    rb.stepIn({ runId: a.runId });
    goals.changeHowItGoes({ id: a.id, target: changeTarget(rb.data, a.runId), change: { kind: "reword", text: "Who is it for, really?" } });
    const b = goals.startGoal({ aim: "Another song", kind: "make", fromGoal: a.id });
    expect(b.routineId).not.toBe(a.routineId);
    expect(readRoutine(rb.data, b.routineId).ownedBy).toBe(b.id);
    rb.stepIn({ runId: b.runId });
    expect(goalStep(rb.data, b.runId).step.text).toBe("Who is it for, really?");
  });

  /** The person's own "Make something" in Routines, as every goal shared before Revision 71 (the library's copy). */
  function keptInRoutines(rb) {
    const c = copyFromLibrary(rb.data, "goal-make", { now: new Date().toISOString(), id: () => `k${Math.random().toString(36).slice(2)}` });
    expect(rb.applyComputed({ from: rb.data, to: c.data }).ok).toBe(true);
    return c.routineId;
  }

  it("a new goal starts from the template, not from a way of working of the same name kept in Routines, which is not changed", async () => {
    const { rb, goals } = await openPage();
    const mine = keptInRoutines(rb);
    rb.editRoutine({ routineId: mine, edit: { kind: "addStep", text: "Play it to someone" } });
    const steps = readRoutine(rb.data, mine).items.length;
    const b = goals.startGoal({ aim: "A poem", kind: "make" });
    expect(b.routineId).not.toBe(mine);
    expect(readRoutine(rb.data, b.routineId).items.map((i) => i.text)).not.toContain("Play it to someone");
    rb.stepIn({ runId: b.runId });
    goals.changeHowItGoes({ id: b.id, target: changeTarget(rb.data, b.runId), change: { kind: "skip" } });
    expect(readRoutine(rb.data, mine).items).toHaveLength(steps);
    expect(routineList(rb.data).map((r) => r.words)).toContain("Make something");
  });

  it("a goal started before Revision 71 keeps the copy it shares, and says a change reaches every goal using it", async () => {
    const { rb, goals } = await openPage();
    const a = goals.startGoal({ aim: "A song", kind: "make" });
    const shared = keptInRoutines(rb);
    goals.goals[a.id].routineId = shared;
    rb.leaveRun({ runId: a.runId });
    const run = rb.startRoutine({ routineId: shared });
    expect(run.ok, run.reason).toBe(true);
    goals.goals[a.id].runId = run.runId;
    rb.setRunOwner({ runId: run.runId, owner: a.id });
    rb.nextStep({ runId: run.runId });
    rb.stepIn({ runId: run.runId });
    const r = goals.changeHowItGoes({ id: a.id, target: changeTarget(rb.data, run.runId), change: { kind: "reword", text: "Who is it for?" } });
    expect(r.ok, r.reason).toBe(true);
    expect(r.said).toMatch(/every goal that uses “Shape it”/);
  });

  // Revision 75: a way of working that fits a step, started from "I'm not sure yet" as a part of the step; what it gives
  // of the kind the step needs comes back there.
  it("a way that fits a step runs as a part of it, starts from what it takes, and hands back what the step needs", async () => {
    const { rb, goals } = await openPage();
    const g = goals.startGoal({ aim: "A fitness certification", kind: "decide" });
    intoTheWay(rb, goals, g);
    const v = goalStep(rb.data, g.runId);
    expect(v.field.name).toBe("question");
    const way = waysAt(rb.data, g.runId)[0];
    expect(way.name).toBe("Find the real question");
    const p = goals.startGoal({ way, given: givenFor(rb.data, g.runId, way), partOf: { goal: g.id, key: v.key, ask: v.step.text, need: way.gives } });
    expect(p.ok).toBe(true);
    expect(goals.goals[p.id]).toMatchObject({ kind: "way", way: "Find the real question", aim: v.step.text, partOf: { goal: g.id, key: v.key, need: "question" } });
    expect(readRoutine(rb.data, p.routineId).ownedBy).toBe(p.id);
    // It starts by raising the questions, part by part; its first step reads the aim it was given.
    rb.stepIn({ runId: p.runId });
    const first = goalStep(rb.data, p.runId);
    expect(first.field.name).toBe("aim · sub");
    expect(first.step.text).toMatch(/“A fitness certification”/);
    expect(partsAt(goals.goals, g.id, v.key)).toMatchObject([{ id: p.id, status: "open", way: "Find the real question" }]);
    // Walk it: the aim's parts, the questions each part raises, then three steps that work one into the question to answer.
    const say = { "aim · sub": ["the cost", "the standing"], "question · sub": ["which pays"], "the key question": "which pays", "the use": "choosing one this month", question: "Which certification is worth the money" };
    for (let k = 0; k < 20 && !readRun(rb.data, p.runId).endedAt; k++) {
      const at = goalStep(rb.data, p.runId);
      if (at.canBegin) { rb.stepIn({ runId: p.runId }); continue; }
      const w = say[at.field.name];
      rb.typeValue({ runId: p.runId, item: at.step.itemId, name: at.field.name, text: [].concat(w).join("\n"), ...(Array.isArray(w) && { items: w }) });
      rb.nextStep({ runId: p.runId });
    }
    expect(readRun(rb.data, p.runId).endedAt).toBeTruthy();
    expect(goals.finishGoal({ id: p.id }).ok).toBe(true);
    expect(partsAt(goals.goals, g.id, v.key)[0].gave).toBe("Which certification is worth the money");
    // The parent's step is never blocked: it can still be answered by hand.
    expect(goalStep(rb.data, g.runId).field.name).toBe("question");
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

  // D15: one write, one Undo; the parts' runs are put down too, so nothing under the goal is left running.
  it("set aside takes its open parts with it, their runs put down; Take up brings them back; Home has one row", async () => {
    const { rb, goals } = await openPage();
    const top = goals.startGoal({ aim: "Decorate my jug", kind: "make" });
    const part = goals.startGoal({ aim: "What will it look like?", kind: "find", partOf: { goal: top.id, key: "k1", ask: "The look" } });
    expect(part.ok).toBe(true);
    expect(goals.openLoops.map((l) => l.title)).toEqual(["Decorate my jug"]);
    expect(goals.openLoops[0].path).toEqual(["What will it look like?"]);
    expect(goals.openLoops[0].next.startsWith("What will it look like? › ")).toBe(true);
    expect(goals.setAsideGoal({ id: top.id }).ok).toBe(true);
    expect(goals.goals[part.id].status).toBe("aside");
    expect(readRun(rb.data, part.runId).status).not.toBe("running");
    expect(goals.openLoops).toEqual([]);
    goals.takeUpGoal({ id: top.id });
    expect(goals.goals[part.id].status).toBe("open");
    expect(goals.openLoops.map((l) => l.title)).toEqual(["Decorate my jug"]);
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
          const text = v.field.options ? optionFor(goals, r.id, v.field) : v.field.name === "decision" ? "Stay, and shadow a nurse first: https://example.com/notes" : v.field.list ? "" : `some ${v.field.name}`;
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
          const text = v.field.options ? optionFor(goals, r.id, v.field) : v.field.name === "decision" ? "Stay, and shadow a nurse first" : `${v.field.name} ${long}`;
          const items = v.field.list && !v.field.options ? [`one ${long}`, `two ${long}`] : undefined;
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
    intoTheWay(rb, goals, r);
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

  // Roadmap Revision 76: Make it a way of working.
  it("kept as a way of working: the goal's method is a routine of that name in Routines, remembered by the goal", async () => {
    const { rb, goals } = await openPage();
    const r = goals.startGoal({ aim: "A page for my classes", kind: "make" });
    const before = Object.keys(rb.data.routines).length;
    const k = goals.keepAsWay({ id: r.id, name: "How I make a page" });
    expect(k.ok).toBe(true);
    const kept = rb.data.routines[k.routineId];
    expect(kept).toMatchObject({ words: "How I make a page" });
    expect(kept.ownedBy).toBeUndefined();
    expect(Object.keys(rb.data.routines).length).toBeGreaterThan(before);
    expect(goals.goals[r.id].keptAs).toMatchObject({ routineId: k.routineId, name: "How I make a page" });
    expect(goals.wayOf(goals.goals[r.id])).toBe(k.routineId);
    // The goal's own method is still its own, and still the one it runs.
    expect(goals.goals[r.id].routineId).not.toBe(k.routineId);
    expect(rb.data.routines[goals.goals[r.id].routineId].ownedBy).toBe(r.id);
  });

  it("kept under a name already taken is refused, and nothing is remembered; taken back with Undo, it is no longer a way", async () => {
    const { rb, goals } = await openPage();
    const r = goals.startGoal({ aim: "A page for my classes", kind: "make" });
    expect(goals.keepAsWay({ id: r.id, name: " " })).toMatchObject({ ok: false, reason: "empty" });
    const k = goals.keepAsWay({ id: r.id, name: "My way" });
    const again = goals.startGoal({ aim: "Another page", kind: "make" });
    expect(goals.keepAsWay({ id: again.id, name: "my way" })).toMatchObject({ ok: false, reason: "same-name" });
    expect(goals.goals[again.id].keptAs).toBeUndefined();
    // A later goal started from how the first was done starts from the kept routine while it is there.
    expect(goals.wayOf(goals.goals[r.id])).toBe(k.routineId);
    rb.editRoutine({ routineId: k.routineId, edit: { kind: "removeRoutine" } });
    expect(goals.wayOf(goals.goals[r.id])).toBeUndefined();
  });
});
