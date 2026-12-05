// Decision 10: the general routine is a routine. A goal is worked by `goal-investigate` — a guess, a way of going about
// it, a review of what came back, the work still open worked out by the same routine, then what next — walked by the
// same step card as any routine. Here a real goal is driven through it, one level deeper on the work still open.
import { describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useGoalsStore } from "./store/goalsStore";
import { useRunbookStore } from "../runbook/store/runbookStore";
import { readRoutine, readRun } from "../engine/run";
import { goalStep } from "./goalView";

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

describe("a goal worked by the general routine", () => {
  it("starts from its aim, asks the guess first, and takes the way from what is in the way right now", async () => {
    const { rb, goals } = await fresh();
    const r = goals.startGoal({ aim: "Sam's 30th", kind: "decide" });
    expect(r.ok).toBe(true);
    expect(readRoutine(rb.data, r.routineId).words).toBe("Work it out");
    const v = goalStep(rb.data, r.runId);
    expect(v.field.name).toBe("hypothesis");
    expect(v.step.text).toMatch(/^State what working on “Sam's 30th” will come to/);
    expect(goals.goals[r.id].answers["the way"]).toBe("Decide it");
  });

  it("is the same routine at every depth: the work a review leaves open is worked out by it, and what it comes to goes up", async () => {
    const { rb, goals } = await fresh();
    const r = goals.startGoal({ aim: "Sam's 30th", kind: "decide" });
    const picks = {
      "the way": (o) => "Decide it",
      "the review": (o) => "Plus and delta",
      "whether to go deeper": (o, depth) => (depth <= 1 ? "Work out what is still open" : "Settle it on what came back"),
      "what next": () => "Send it up",
    };
    const choose = (name, options, depth) => (picks[name] ? picks[name](options, depth) : options[0]);
    const say = (name, v) => {
      if (name === "next step") return v.crumbs.length <= 2 ? ["Book the room"] : ["Nothing"];
      if (name === "claim") return [`A claim at ${v.crumbs.length}`];
      if (/^(option|the first options|the ways|counterpoint|example|the pluses|the deltas|doubt · method|question · sub)/.test(name)) return ["one", "two"];
      return [`${name} here`];
    };
    const { seen } = walk(rb, goals, r.id, { choose, say });
    // Reviewed and asked what next at the top and again inside, for "Book the room".
    const at = (name) => seen.filter(([n]) => n === name).map(([, p, d]) => [p, d]);
    expect(at("whether to go deeper")[0]).toEqual(["Work out what is still open", 1]);
    expect(at("whether to go deeper").some(([, d]) => d > 1)).toBe(true);
    expect(at("the review").length).toBeGreaterThanOrEqual(2);
    expect(at("what next").length).toBeGreaterThanOrEqual(2);
    expect(readRun(rb.data, r.runId).endedAt).toBeTruthy();
    expect(goals.finishGoal({ id: r.id }).ok).toBe(true);
    const outs = goals.goals[r.id].outputs.map((o) => o.type);
    expect(outs).toContain("claim");
    expect(outs).toContain("doubt · method");
  });

  it("left halfway, it is one row on Home, which ends it", async () => {
    const { rb, goals } = await fresh();
    const r = goals.startGoal({ aim: "A short story", kind: "make" });
    walk(rb, goals, r.id, { choose: (n, o) => (n === "the way" ? "Make it" : o[0]), say: () => ["x"], until: (v) => v.crumbs.length > 2 });
    expect(goals.openLoops).toHaveLength(1);
    expect(goals.openLoops[0].end.action).toBe("setAsideGoal");
    goals.setAsideGoal({ id: r.id });
    expect(goals.openLoops).toHaveLength(0);
  });
});
