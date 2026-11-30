// The one-time import of Focus's contexts as runs (slice 3), checked against a fixture holding one context of each
// shape Focus stored: live, parked with a waiting-on note, resolved with a takeaway, a plan with a decision, notes and
// a decomposition below a step, a name used twice, and records with nothing to bring in.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { importContexts, readContext } from "./focusImport";
import { emptyData } from "../engine/types";
import { currentRun, editRoutine, isRunning, openRuns, readRoutine, readRun, runVerb } from "../engine/run";
import { readRecord } from "../engine/record";
import { runnerView } from "../engine/runView";

const { contexts } = JSON.parse(readFileSync(new URL("./fixtures/focus/contexts.json", import.meta.url), "utf8"));

function counterEnv() {
  let n = 0;
  let t = 0;
  return () => ({ now: new Date(Date.UTC(2026, 10, 30, 12, 0, t++)).toISOString(), id: () => `f${++n}` });
}

const run = () => importContexts(emptyData(), contexts, counterEnv());

describe("bringing Focus's contexts in as runs", () => {
  it("makes a routine and a run for each context with a focus, and says what it skipped", () => {
    const { data, report } = run();
    expect(Object.keys(report.contexts)).toEqual(["1", "3", "5", "7", "11"]);
    expect(report).toMatchObject({ routines: 5, runs: 5, finished: 1 });
    expect(new Set(report.skipped.map((s) => s.context))).toEqual(new Set([null, 13]));
    expect(Object.keys(data.runs)).toHaveLength(5);
    expect(Object.values(data.routines).filter((r) => r.named)).toHaveLength(5);
  });

  it("a live context is put down at its step: open, not running", () => {
    const { data, report } = run();
    const r = readRun(data, report.contexts["1"]);
    expect(r.endedAt).toBeUndefined();
    expect(isRunning(data, r)).toBe(false);
    expect(runnerView(data, r.id).step.words).toBe("Ship the release");
    expect(data.runs[r.id].focus).toMatchObject({ context: 1 });
  });

  it("a parked context is paused, its waiting-on words its note", () => {
    const { data, report } = run();
    const r = readRun(data, report.contexts["3"]);
    expect(r.reason).toBe("the photo booth to reopen");
    expect(r.endedAt).toBeUndefined();
    expect(data.runs[r.id].focus).toMatchObject({ context: 3, spentSeconds: 300 });
  });

  it("a resolved context is a finished run whose record keeps the takeaway", () => {
    const { data, report } = run();
    const raw = data.runs[report.contexts["5"]];
    expect(raw.endedAt).toBeTruthy();
    expect(raw.endedBy).toBe("done");
    expect(readRecord(raw).notes.map((n) => n.text)).toEqual(["The one by the station"]);
    expect(raw.focus).toMatchObject({ context: 5, handoffId: "ho:done:1", notes: "Health › Get stronger", origin: { tool: "thinkpad", ref: "thread:9" } });
    expect(raw.focus.awaiting).toBeUndefined();
  });

  it("a plan becomes the routine's steps; a decision gives a value with its options kept; the decomposition below a step is that step broken down, and the run is there", () => {
    const { data, report } = run();
    const id = report.contexts["7"];
    const raw = data.runs[id];
    const routine = readRoutine(data, raw.routineId);
    expect(routine.words).toBe("Fix the flaky upload");
    expect(routine.items.map((i) => i.text ?? data.routines[i.ref].words)).toEqual(["Reproduce it", "Pick a fix", "Write the test"]);
    const pick = data.routines[raw.routineId].items[1];
    expect(pick).toMatchObject({ text: "Pick a fix", out: "Pick a fix", expects: "decide", options: ["Retry", "Bigger timeout"] });
    const v = runnerView(data, id);
    expect(v.step.words).toBe("Find where uploads are mocked");
    expect(v.level).toBe("Write the test");
    expect(v.depth).toBe(2);
    // The choice and the note on a done step are values the run holds.
    const values = Object.fromEntries(readRun(data, id).values.map((e) => [e.name, e.items[0]]));
    expect(values).toEqual({ "Reproduce it": "Fails one time in five", "Pick a fix": "Retry" });
    // Requests: the one it answers and the one it waits on stay tied to it.
    expect(raw.focus).toMatchObject({ context: 7, handoffId: "ho:open:2", awaiting: "ho:asked:3" });
  });

  it("a name already taken gets a number; a reflection on the focus itself becomes the note", () => {
    const { data, report } = run();
    const raw = data.runs[report.contexts["11"]];
    expect(readRoutine(data, raw.routineId).words).toBe("Ship the release (2)");
    expect(raw.reason).toBe("half way");
    expect(runnerView(data, raw.id).step.words).toBe("Write notes");
  });

  it("leaves nothing running that was not, and puts back what was", () => {
    const { data } = run();
    expect(openRuns(data).some((r) => isRunning(data, r))).toBe(false);
    // With a run going before the import, it is still the one running after.
    const env = counterEnv();
    let d = emptyData();
    const made = runVerb(d, { kind: "new", words: "Already going" }, env());
    d = editRoutine(made.data, made.routineId, { kind: "addStep", text: "x" }, env()).data;
    const started = runVerb(d, { kind: "start", routineId: made.routineId }, env());
    const after = importContexts(started.data, contexts, env).data;
    expect(currentRun(after).id).toBe(started.runId);
    expect(isRunning(after, currentRun(after))).toBe(true);
  });

  it("is pure: the records and the data it was given are not changed", () => {
    const records = JSON.parse(JSON.stringify(contexts));
    const base = emptyData();
    importContexts(base, records, counterEnv());
    expect(records).toEqual(contexts);
    expect(base).toEqual(emptyData());
  });

  it("reads the shapes Focus wrote over time", () => {
    expect(readContext({ id: 1, stack: [{ id: 2, title: "A", steps: ["x", { title: "y", decision: { options: ["p"] } }] }] }).stack[0].steps).toEqual([
      { prompt: "x", decision: false, options: [] },
      { prompt: "y", decision: true, options: ["p"] },
    ]);
    expect(readContext({ id: 1, stack: [] })).toBeNull();
    expect(readContext(null)).toBeNull();
  });
});
