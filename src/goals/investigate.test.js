// Decisions 10 and 11: the general routine is a routine, enough on its own to break any aim down. A goal is worked by
// `goal-investigate`: what done means, the questions, a guess, a plan taken directly or split (each step a goal of its
// own, worked by the same routine) and put together, a look back, then the same routine run on what still falls short. Here real goals are driven through it.
import { describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useGoalsStore } from "./store/goalsStore";
import { useRunbookStore } from "../runbook/store/runbookStore";
import { readRoutine, readRun } from "../engine/run";
import { goalStep } from "./goalView";
import { splitAt } from "./split";
import { partsAt } from "./goalModel";

async function fresh() {
  globalThis.indexedDB = new IDBFactory();
  setActivePinia(createPinia());
  const rb = useRunbookStore();
  const goals = useGoalsStore();
  await rb.hydrate();
  await goals.hydrate();
  return { rb, goals };
}

/** Walks a goal's run: `choose(name, options, depth)` picks at a decision, `say(name)` answers a box. Records where it went. */
function walk(rb, goals, id, { choose, say, until = () => false, max = 300 }) {
  const g = goals.goals[id];
  const seen = [];
  for (let k = 0; k < max; k++) {
    const v = goalStep(rb.data, g.runId);
    if (!v || v.ended || until(v)) return { v, seen };
    if (v.canBegin) {
      rb.stepIn({ runId: g.runId });
      continue;
    }
    if (v.step.kind === "each") {
      rb.nextStep({ runId: g.runId });
      continue;
    }
    const f = v.field;
    if (f?.options) {
      const pick = choose(f.name, f.options, v.crumbs.length, v);
      seen.push([f.name, pick, v.crumbs.length]);
      rb.typeValue({ runId: g.runId, item: v.step.itemId, name: f.name, text: pick });
    } else if (f && !f.items.length && !f.text) {
      const items = [].concat(say(f.name, v));
      rb.typeValue({ runId: g.runId, item: v.step.itemId, name: f.name, text: items.join("\n"), ...(f.list && { items }) });
    }
    rb.nextStep({ runId: g.runId });
  }
  throw new Error("the run went on too long");
}

const SETTLE = {};
// No questions raised by default, no step too big, and nothing falls short: the steps that work them out run over
// nothing (Revisions 94 to 96), so the goal is done.
const NONE = ["question · sub", "aim · sub", "counterpoint · open", "claim · revised"];
const say = (name) => (NONE.includes(name) ? [] : /^(criterion · done|hypothesis|the gaps|next step · sub|doubt · method)$/.test(name) ? ["one"] : [`${name} here`]);

describe("a goal worked by the general routine", () => {
  it("starts from its aim alone, and asks first what done means, then the guess", async () => {
    const { rb, goals } = await fresh();
    const r = goals.startGoal({ aim: "Sam's 30th" });
    expect(r.ok).toBe(true);
    expect(goals.goals[r.id].kind).toBe("work");
    expect(readRoutine(rb.data, r.routineId).words).toBe("Work it out");
    const v = goalStep(rb.data, r.runId);
    expect(v.field.name).toBe("criterion · done");
    expect(v.step.text).toMatch(/^List what “Sam's 30th” must be like to count as done enough/);
  });

  it("done directly: nothing is picked out as too big, one step says what came of it, and nothing is chosen on the way", async () => {
    const { rb, goals } = await fresh();
    const r = goals.startGoal({ aim: "Book the room" });
    const { seen } = walk(rb, goals, r.id, { choose: (n, o) => SETTLE[n] ?? "Do it", say });
    expect(seen).toEqual([]);
    expect(readRun(rb.data, r.runId).endedAt).toBeTruthy();
    expect(goals.finishGoal({ id: r.id }).ok).toBe(true);
    expect(goals.goals[r.id].outputs.map((o) => o.type)).toContain("claim");
  });

  it("split: the steps too big for one sitting are each a goal of its own, worked by the same routine; what each comes to is put together", async () => {
    const { rb, goals } = await fresh();
    const r = goals.startGoal({ aim: "Sam's 30th" });
    const parts = { "next step · sub": ["Pick a place", "Ask the friends", "Send the invites"], "aim · sub": ["Pick a place", "Ask the friends"] };
    const { v } = walk(rb, goals, r.id, { choose: (n, o) => SETTLE[n] ?? "Split it", say: (n) => parts[n] ?? say(n), until: (x) => !!splitAt(rb.data, x.runId)?.parts.length });
    expect(v.field.name).toBe("finding · sub");
    // Work on the parts: two goals, each part of this step, each its own row on Home naming the goal; the goal waits.
    const started = goals.startParts({ id: r.id });
    expect(started.ok).toBe(true);
    expect(goals.startParts({ id: r.id }).ok).toBe(false);
    const ps = partsAt(goals.goals, r.id, v.key);
    expect(ps.map((p) => p.aim)).toEqual(["Pick a place", "Ask the friends"]);
    expect(goals.openLoops.map((l) => l.title)).toEqual(expect.arrayContaining(["Sam's 30th", "Pick a place", "Ask the friends"]));
    expect(goals.openLoops.find((l) => l.title === "Pick a place").next).toMatch(/^Part of “Sam's 30th”/);
    expect(goals.openLoops.find((l) => l.title === "Sam's 30th").next).toBe("Waiting on 2 parts");
    // Each part is worked out by the same routine, done directly; one finishes, one is set aside.
    const first = goals.goals[ps[0].id];
    expect(readRoutine(rb.data, first.routineId).words).toBe("Work it out");
    walk(rb, goals, first.id, { choose: (n, o) => SETTLE[n] ?? "Do it", say: (n) => (n === "claim" ? ["The garden room"] : say(n)) });
    expect(goals.finishGoal({ id: first.id }).ok).toBe(true);
    expect(goals.setAsideGoal({ id: ps[1].id }).ok).toBe(true);
    expect(partsAt(goals.goals, r.id, v.key).map((p) => [p.status, p.gave])).toEqual([["done", "The garden room"], ["aside", ""]]);
    expect(goals.openLoops.map((l) => l.title)).toEqual(["Sam's 30th"]);
  });

  it("questions raised are each a goal of its own, and what they come to is read by the guess; none raised, none worked", async () => {
    const { rb, goals } = await fresh();
    const r = goals.startGoal({ aim: "Sam's 30th" });
    const { v } = walk(rb, goals, r.id, { choose: (n) => SETTLE[n] ?? "Do it", say: (n) => (n === "question · sub" ? ["Which weekend is free?"] : say(n)), until: (x) => !!splitAt(rb.data, x.runId)?.parts.length });
    expect(v.step.text).toMatch(/^Find out what each of/);
    expect(goals.startParts({ id: r.id }).ok).toBe(true);
    const [q] = partsAt(goals.goals, r.id, v.key);
    expect(q.aim).toBe("Which weekend is free?");
    walk(rb, goals, q.id, { choose: (n) => SETTLE[n] ?? "Do it", say: (n) => (n === "claim" ? ["The 14th"] : say(n)) });
    expect(goals.finishGoal({ id: q.id }).ok).toBe(true);
    rb.typeValue({ runId: r.runId, item: v.step.itemId, name: v.field.name, text: "The 14th", items: ["The 14th"] });
    rb.nextStep({ runId: r.runId });
    const guess = goalStep(rb.data, r.runId);
    expect(guess.field.name).toBe("hypothesis");
    expect(guess.step.text).toMatch(/The 14th/);
    // With no questions, the step that works them out runs over nothing: no parts, nothing on Home but the goal.
    const other = goals.startGoal({ aim: "Book the room" });
    const at = walk(rb, goals, other.id, { choose: () => "Do it", say, until: (x) => !!splitAt(rb.data, x.runId) }).v;
    expect(splitAt(rb.data, other.runId).parts).toEqual([]);
    expect(partsAt(goals.goals, other.id, at.key)).toEqual([]);
    await Promise.all([goals.whenSaved(), rb.whenSaved()]);
  });

  it("what still falls short: the same routine is run on the result, as a goal of its own, and what it gives back is what this one gives", async () => {
    const { rb, goals } = await fresh();
    const r = goals.startGoal({ aim: "A toast for Sam" });
    const short = (n) => (n === "claim" ? ["A two-minute toast"] : n === "counterpoint · open" ? ["It has no joke"] : say(n));
    const { v } = walk(rb, goals, r.id, { choose: () => "Do it", say: short, until: (x) => !!splitAt(rb.data, x.runId)?.parts.length && x.field.name === "claim · revised" });
    expect(v.step.text).toMatch(/worked out again from the start as a goal of its own/);
    expect(goals.startParts({ id: r.id }).ok).toBe(true);
    const [better] = partsAt(goals.goals, r.id, v.key);
    expect(better.aim).toBe("Make “A two-minute toast” meet: It has no joke");
    expect(goals.openLoops.find((l) => l.title === "A toast for Sam").next).toBe("Waiting on 1 part");
    // The improvement is the same routine on the result; nothing falls short of it, so it is done, and gives its claim.
    walk(rb, goals, better.id, { choose: () => "Do it", say: (n) => (n === "claim" ? ["A two-minute toast with the canoe story"] : say(n)) });
    expect(goals.finishGoal({ id: better.id }).ok).toBe(true);
    expect(partsAt(goals.goals, r.id, v.key)[0].gave).toBe("A two-minute toast with the canoe story");
    rb.typeValue({ runId: r.runId, item: v.step.itemId, name: v.field.name, text: "A two-minute toast with the canoe story" });
    rb.nextStep({ runId: r.runId });
    expect(readRun(rb.data, r.runId).endedAt).toBeTruthy();
    expect(goals.finishGoal({ id: r.id }).ok).toBe(true);
    // What the first goal gives is the improved result.
    expect(goals.goals[r.id].outputs.find((o) => o.type === "claim · revised")?.words).toBe("A two-minute toast with the canoe story");
    await Promise.all([goals.whenSaved(), rb.whenSaved()]);
  });

  it("setting the goal aside sets its open parts aside with it, and Take up brings them back", async () => {
    const { rb, goals } = await fresh();
    const r = goals.startGoal({ aim: "Sam's 30th" });
    const parts = { "next step · sub": ["Pick a place"], "aim · sub": ["Pick a place"] };
    walk(rb, goals, r.id, { choose: (n, o) => SETTLE[n] ?? "Split it", say: (n) => parts[n] ?? say(n), until: (x) => !!splitAt(rb.data, x.runId)?.parts.length });
    goals.startParts({ id: r.id });
    expect(goals.openLoops).toHaveLength(2);
    goals.setAsideGoal({ id: r.id });
    expect(goals.openLoops).toHaveLength(0);
    goals.takeUpGoal({ id: r.id });
    expect(goals.openLoops).toHaveLength(2);
    await Promise.all([goals.whenSaved(), rb.whenSaved()]);
  });

  it("left halfway, it is one row on Home, which ends it", async () => {
    const { rb, goals } = await fresh();
    const r = goals.startGoal({ aim: "A short story" });
    walk(rb, goals, r.id, { choose: (n, o) => SETTLE[n] ?? "Do it", say, until: (v) => v.field?.name === "finding" });
    expect(goals.openLoops).toHaveLength(1);
    expect(goals.openLoops[0].end.action).toBe("setAsideGoal");
    goals.setAsideGoal({ id: r.id });
    expect(goals.openLoops).toHaveLength(0);
  });
});
