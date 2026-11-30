// Requests Focus accepted, and the runs that answer them (slice 3).
import { describe, expect, it } from "vitest";
import { editRoutine, readRoutine, runVerb } from "../../engine/run";
import { emptyData } from "../../engine/types";
import { requestOutcome, runForRequest } from "./requests";

function finishedRun() {
  let n = 0;
  const env = () => ({ now: "2026-11-30T10:00:00.000Z", id: () => `r${++n}` });
  let d = runVerb(emptyData(), { kind: "new", words: "Pick a gym" }, env());
  const R = d.routineId;
  d = editRoutine(d.data, R, { kind: "addStep", text: "Which one?" }, env());
  const item = readRoutine(d.data, R).items[0].id;
  d = editRoutine(d.data, R, { kind: "gives", item, name: "gym" }, env());
  const s = runVerb(d.data, { kind: "start", routineId: R }, env());
  d = runVerb(s.data, { kind: "value", runId: s.runId, item, name: "gym", text: "The one by the station" }, env());
  d = runVerb(d.data, { kind: "next", runId: s.runId }, env());
  const data = { ...d.data, runs: { ...d.data.runs, [s.runId]: { ...d.data.runs[s.runId], focus: { handoffId: "ho:1", spentSeconds: 600 } } } };
  return { data, runId: s.runId };
}

describe("a run answering a request", () => {
  it("is found by the request it keeps, by the run the request names, or through the import's map", () => {
    const { data, runId } = finishedRun();
    expect(runForRequest(data, { id: "ho:1", to: { ref: runId } })).toBe(runId);
    expect(runForRequest(data, { id: "ho:1", to: { ref: "7" } })).toBe(runId);
    expect(runForRequest(data, { id: "ho:2", to: { ref: "7" } }, { 7: runId })).toBe(runId);
    expect(runForRequest(data, { id: "ho:3", to: { ref: "8" } }, { 7: runId })).toBeNull();
  });

  it("finished, answers resolved with what it gave", () => {
    const { data, runId } = finishedRun();
    expect(data.runs[runId].endedAt).toBeTruthy();
    expect(requestOutcome(data, runId)).toEqual({ outcome: "resolved", text: "The one by the station", notes: ["gym: The one by the station"], minutes: 10 });
  });
});
