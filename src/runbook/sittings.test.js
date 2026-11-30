// Quiet time (slice 5): sittings opened and closed by what the runbook store writes, never by the engine.
import { describe, expect, it } from "vitest";
import { runVerb, editRoutine } from "../engine/run";
import { emptyData } from "../engine/types";
import { closeLeftOpen, minutesOf, sittingsWords, withSittings } from "./sittings";

const T = (min) => new Date(Date.UTC(2026, 10, 30, 10, min)).toISOString();

function twoRoutines() {
  let n = 0;
  const env = (min = 0) => ({ now: T(min), id: () => `x${++n}` });
  let d = emptyData();
  const a = runVerb(d, { kind: "new", words: "Write" }, env());
  d = editRoutine(a.data, a.routineId, { kind: "addStep", text: "Draft" }, env()).data;
  const b = runVerb(d, { kind: "new", words: "Read" }, env());
  d = editRoutine(b.data, b.routineId, { kind: "addStep", text: "Chapter one" }, env()).data;
  return { d, A: a.routineId, B: b.routineId, env };
}

describe("sittings", () => {
  it("off: nothing is recorded", () => {
    const { d, A, env } = twoRoutines();
    const s = runVerb(d, { kind: "start", routineId: A }, env(1));
    expect(withSittings(s.data, T(1), false)).toBe(s.data);
  });

  it("on: taking a run up opens one on its step; putting it down closes it; the other run's opens", () => {
    const { d, A, B, env } = twoRoutines();
    const s = runVerb(d, { kind: "start", routineId: A }, env(1));
    const on = withSittings(s.data, T(1), true);
    const item = on.routines[A].items[0].id;
    expect(on.runs[s.runId].sittings).toEqual([{ from: T(1), at: item }]);
    // Same data when the rule already holds.
    expect(withSittings(on, T(2), true)).toBe(on);
    const home = runVerb(on, { kind: "home", runId: s.runId }, env(20));
    const other = runVerb(home.data, { kind: "start", routineId: B }, env(20));
    const after = withSittings(other.data, T(20), true);
    expect(after.runs[s.runId].sittings).toEqual([{ from: T(1), at: item, to: T(20) }]);
    expect(after.runs[other.runId].sittings).toHaveLength(1);
    expect(after.runs[other.runId].sittings[0].to).toBeUndefined();
    expect(minutesOf(after.runs[s.runId])).toBe(19);
    expect(sittingsWords(after.runs[s.runId])).toBe("about 19 min, one sitting");
    // Turned off: the open one closes at once.
    const off = withSittings(after, T(25), false);
    expect(off.runs[other.runId].sittings[0].to).toBe(T(25));
  });

  it("a sitting left open is closed at the run's last touch, marked cut, never at now", () => {
    const { d, A, env } = twoRoutines();
    const s = runVerb(d, { kind: "start", routineId: A }, env(1));
    const on = withSittings(s.data, T(1), true);
    // A reload a moment later: the running run's sitting stays open.
    expect(closeLeftOpen(on, T(5))).toBe(on);
    // Hours later: closed at its last touch.
    const later = closeLeftOpen(on, T(240));
    expect(later.runs[s.runId].sittings[0]).toMatchObject({ from: T(1), to: on.runs[s.runId].touchedAt, cut: true });
    // A run put down with its sitting still open (an older tab): closed whatever the time.
    const down = { ...on, runs: { ...on.runs, [s.runId]: { ...runVerb(on, { kind: "home", runId: s.runId }, env(3)).data.runs[s.runId], sittings: on.runs[s.runId].sittings } } };
    expect(closeLeftOpen(down, T(4)).runs[s.runId].sittings[0].cut).toBe(true);
  });

  it("minutes count closed sittings, and an open one only up to the time given", () => {
    const raw = { sittings: [{ from: T(0), to: T(10) }, { from: T(30), to: T(45) }, { from: T(50) }, { from: "nonsense" }] };
    expect(minutesOf(raw)).toBe(25);
    expect(minutesOf(raw, T(55))).toBe(30);
    expect(sittingsWords(raw)).toBe("about 25 min over 2 sittings");
    expect(sittingsWords({})).toBe("");
  });
});
