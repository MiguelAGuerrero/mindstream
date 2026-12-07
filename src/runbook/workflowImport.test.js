// The library's workflows brought in as routines, once (slice 4), checked against a fixture of the old database.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readRoutine } from "../engine/run";
import { emptyData } from "../engine/types";
import { importWorkflows, readWorkflow, routineForWorkflow } from "./workflowImport";
import { routineSteps, versionOf } from "./routineMeta";
import { STARTER_ROUTINES } from "./starters";

const { workflows } = JSON.parse(readFileSync(new URL("./fixtures/workflows/workflows.json", import.meta.url), "utf8"));

function makeEnv() {
  let n = 0;
  return () => ({ now: "2026-11-30T12:00:00.000Z", id: () => `r${++n}` });
}
const named = (data) => Object.keys(data.routines).map((id) => readRoutine(data, id)).filter((r) => r?.named);

describe("bringing in the library's workflows", () => {
  const { data, report } = importWorkflows(emptyData(), workflows, makeEnv(), { starters: true });

  it("makes a routine of each workflow with an id, and skips the one without", () => {
    expect(report).toMatchObject({ found: 6, routines: 5, starters: 0 });
    expect(report.skipped).toEqual([{ workflow: null, reason: "no id" }]);
    expect(named(data).map((r) => r.words).sort()).toEqual(["Clarify the problem", "Clarify the problem (2)", "Pack for a trip", "Untitled workflow", "Weekly review"]);
  });

  it("keeps the steps in order, the gap line, the version, and where it came from", () => {
    const id = report.workflows["wf:m1a:0"];
    expect(readRoutine(data, id).items.map((i) => i.text)).toEqual(["State the problem in one sentence.", 'Define "done" in observable terms.', "Choose the smallest first move"]);
    expect(data.routines[id]).toMatchObject({ gap: "The task is vague, overloaded, or emotionally noisy.", workflow: { id: "wf:m1a:0", uses: 4, createdAt: "2026-11-20T09:00:00.000Z", updatedAt: "2026-11-26T10:00:00.000Z" } });
    expect(versionOf(data, id)).toBe(3);
    expect(routineForWorkflow(data, "wf:m1a:0")).toBe(id);
  });

  it('reads a decision written as expects "call" (before Revision 45) and writes "decide": a step that gives a value, with its options', () => {
    const item = data.routines[report.workflows["wf:m1a:0"]].items[2];
    expect(item).toMatchObject({ expects: "decide", options: ["Ask someone", "Try it", "Read up"], out: "smallest" });
    expect(JSON.stringify(data)).not.toContain('"call"');
  });

  it('reads "decide" with no options as a step that gives a value (a short answer), and keeps action steps', () => {
    const [inbox, pick] = data.routines[report.workflows["wf:m1b:1"]].items;
    expect(inbox).toMatchObject({ text: "Clear the inbox", produces: "action" });
    expect(inbox.out).toBeUndefined();
    expect(pick).toMatchObject({ expects: "decide", out: "things" });
    expect(pick.options).toBeUndefined();
  });

  it("reads the oldest shapes: `name`, bare strings, { title, decision }", () => {
    const id = report.workflows["wf:old:2"];
    expect(routineSteps(data, id)).toEqual([
      { prompt: "Passport", produces: "text" },
      { prompt: "Which bag?", produces: "text", expects: "decide", options: ["Big", "Small"], gives: "bag" }, // a decision gives a value, and its name goes with it
      { prompt: "Book the taxi", produces: "action" },
    ]);
  });

  it("a workflow with no steps is a routine with none; a label taken is numbered", () => {
    expect(readRoutine(data, report.workflows["wf:m1c:3"])).toMatchObject({ words: "Untitled workflow", items: [] });
    expect(readRoutine(data, report.workflows["wf:m1d:4"]).words).toBe("Clarify the problem (2)");
  });

  it("brings nothing in twice", () => {
    const again = importWorkflows(data, workflows, makeEnv(), { starters: true });
    expect(again.data).toBe(data);
    expect(again.report.routines).toBe(0);
    expect(again.report.skipped.filter((s) => s.reason === "already brought in")).toHaveLength(5);
  });

  it("does not change what it reads", () => {
    const fresh = JSON.parse(readFileSync(new URL("./fixtures/workflows/workflows.json", import.meta.url), "utf8")).workflows;
    expect(workflows).toEqual(fresh);
  });
});

describe("the starter routines", () => {
  it("are brought in when there were no workflows and the library was never seeded", () => {
    const { data, report } = importWorkflows(emptyData(), [], makeEnv(), { starters: true });
    expect(report).toMatchObject({ found: 0, routines: 0, starters: STARTER_ROUTINES.length });
    expect(named(data).map((r) => r.words).sort()).toEqual(STARTER_ROUTINES.map((s) => s.label).sort());
    // Revision 79: no starter step is a decision without options; each says what it gives.
    const items = Object.values(data.routines).flatMap((r) => r.items ?? []);
    expect(items.some((i) => i.expects === "decide")).toBe(false);
    expect(items.every((i) => typeof i.pipe?.gives === "string" && i.pipe.gives)).toBe(true);
  });

  it("are not brought in once seeded (they were deleted), nor beside workflows that were there", () => {
    expect(importWorkflows(emptyData(), [], makeEnv(), { starters: false }).report.starters).toBe(0);
    expect(importWorkflows(emptyData(), workflows, makeEnv(), { starters: true }).report.starters).toBe(0);
  });
});

describe("reading one workflow", () => {
  it("needs an id; everything else has a default", () => {
    expect(readWorkflow({ steps: [] })).toBeNull();
    expect(readWorkflow({ id: "wf:x" })).toMatchObject({ label: "Untitled workflow", gap: "", version: 1, steps: [], uses: 0 });
  });
});

describe("a starter keeps what each step gives and works on (Revision 79)", () => {
  it("comes back out as a pipe: gives, takes and a choice from an earlier list", () => {
    const { data } = importWorkflows(emptyData(), [], makeEnv(), { starters: true });
    const id = Object.keys(data.routines).find((k) => readRoutine(data, k)?.named && readRoutine(data, k).words === "Disambiguate options");
    const steps = routineSteps(data, id);
    expect(steps.map((s) => s.gives)).toEqual(["The criteria", "The options", "The scores", "The contenders", "The worst cases", "What would reverse it", "The one to trial", "The trial"]);
    expect(steps[0].takes).toEqual(["given"]);
    expect(steps[6]).toMatchObject({ takes: [3, 4], optionsFrom: 3 });
    for (const s of STARTER_ROUTINES) s.steps.forEach((st, i) => { for (const t of st.takes) expect(t === "given" || t < i).toBe(true); });
    expect(STARTER_ROUTINES.map((s) => s.label)).toEqual(["Clarify the problem", "Disambiguate options", "Plan execution"]);
  });
});
