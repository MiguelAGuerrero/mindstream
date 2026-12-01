// Earlier outputs (docs/goals-design.md §7): what earlier runs gave under a type, newest first, with where it came from.
import { describe, expect, it } from "vitest";
import { runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { earlierOutputs } from "./earlier";

let n = 0;
let t = 0;
const env = () => ({ now: new Date(Date.UTC(2026, 11, 1, 9, 0, t++)).toISOString(), id: () => `x${++n}` });
const ok = (d, verb) => {
  const r = runVerb(d, verb, env());
  expect(r.ok, `${JSON.stringify(verb)}: ${r.reason}`).toBe(true);
  return r;
};
const seq = (id, words, items) => ({ id, words, named: true, createdAt: "2026-11-01T00:00:00.000Z", items });
const world = () => ({
  ...emptyData(),
  routines: {
    A: seq("A", "Fitness advice on YouTube", [{ id: "a1", text: "Who is it for?", out: "aim" }, { id: "a2", text: "What did you find?", out: "finding" }]),
    B: seq("B", "A newsletter", [{ id: "b1", text: "Who is it for?", out: "aim" }]),
  },
});
/** A run of `routineId` giving each [step, name, words] in turn, then ended. */
function ran(d, routineId, gives) {
  let r = ok(d, { kind: "start", routineId });
  const runId = r.runId;
  d = r.data;
  for (const [item, name, text] of gives) {
    d = ok(d, { kind: "value", runId, name, text, item }).data;
    d = ok(d, { kind: "next", runId }).data;
  }
  return { d, runId };
}

describe("earlier outputs by type", () => {
  it("offers what earlier runs gave under the name, newest first, with the routine it came from", () => {
    n = 0;
    t = 0;
    const one = ran(world(), "A", [["a1", "aim", "beginners at home"], ["a2", "finding", "training advice is sound"]]);
    const two = ran(one.d, "B", [["b1", "aim", "home trainers who read"]]);
    const now = ok(two.d, { kind: "start", routineId: "A" });
    const offered = earlierOutputs(now.data, "aim", { exceptRun: now.runId });
    expect(offered.map((o) => [o.items.join(), o.from, o.runId])).toEqual([["home trainers who read", "A newsletter", two.runId], ["beginners at home", "Fitness advice on YouTube", one.runId]]);
    expect(earlierOutputs(now.data, "Finding").map((o) => o.items.join())).toEqual(["training advice is sound"]);
  });

  it("counts a value changed at the same step once, as it was last given; offers nothing for a name never given", () => {
    n = 0;
    t = 0;
    let r = ok(world(), { kind: "start", routineId: "B" });
    const runId = r.runId;
    let d = ok(r.data, { kind: "value", runId, name: "aim", text: "first try", item: "b1" }).data;
    d = ok(d, { kind: "value", runId, name: "aim", text: "second try", item: "b1" }).data;
    expect(earlierOutputs(d, "aim").map((o) => o.items.join())).toEqual(["second try"]);
    expect(earlierOutputs(d, "piece")).toEqual([]);
    expect(earlierOutputs(d, "aim", { limit: 0 })).toEqual([]);
  });
});
