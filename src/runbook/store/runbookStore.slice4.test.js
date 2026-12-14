// Slice 4 of the runbook merge, through the store over a real (fake-indexeddb) database: the library's workflows brought
// in once (marked in `meta` in the same write), a routine's meta in its draft, Keep, Copy, and a routine run at a step.
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useRunbookStore } from "./runbookStore";
import { loadData, loadMeta } from "../persistence/runbookDb";
import { readRoutine } from "../../engine/run";
import { runnerView } from "../../engine/runView";
import { draftChanged } from "../routineMeta";
import { STARTER_ROUTINES } from "../starters";

const { workflows } = JSON.parse(readFileSync(new URL("../fixtures/workflows/workflows.json", import.meta.url), "utf8"));
let pages = [];
async function openPage() {
  setActivePinia(createPinia());
  const store = useRunbookStore();
  pages.push(store);
  expect(await store.hydrate()).toBe(true);
  return store;
}
const named = (data) => Object.keys(data.routines).map((id) => readRoutine(data, id)).filter((r) => r?.named && !r.removedAt);

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
afterEach(async () => {
  await Promise.all(pages.map((p) => p.whenSaved()));
  pages = [];
});

describe("the workflows import", () => {
  it("brings each workflow in as a routine, once, and marks it done in the same write", async () => {
    const a = await openPage();
    const r = await a.importWorkflows({ read: async () => workflows, seeded: () => true });
    expect(r).toMatchObject({ ok: true, report: { found: 6, routines: 5 } });
    expect(a.notice.text).toBe("Brought in 5 workflows as routines");
    const saved = await loadData();
    expect(named(saved)).toHaveLength(5);
    expect(await loadMeta("workflowsImport")).toMatchObject({ key: "workflowsImport", found: 6, report: { routines: 5 } });
    // Opened again: done already, nothing read or made.
    const b = await openPage();
    let read = 0;
    expect(await b.importWorkflows({ read: async () => (read++, workflows), seeded: () => true })).toMatchObject({ ok: true, done: true });
    expect(read).toBe(0);
    expect(named(b.data)).toHaveLength(5);
  });

  it("with none to bring in and a library never seeded, brings in the starter routines; seeded before, nothing", async () => {
    const a = await openPage();
    await a.importWorkflows({ read: async () => [], seeded: () => false });
    expect(named(a.data).map((r) => r.words).sort()).toEqual(STARTER_ROUTINES.map((s) => s.label).sort());
    globalThis.indexedDB = new IDBFactory();
    const b = await openPage();
    expect(await b.importWorkflows({ read: async () => [], seeded: () => true })).toMatchObject({ ok: true, report: { starters: 0 } });
    expect(named(b.data)).toHaveLength(0);
    expect(await loadMeta("workflowsImport")).toBeTruthy();
  });

  it("is not marked done when the old database cannot be read, so it is tried again", async () => {
    const a = await openPage();
    expect(await a.importWorkflows({ read: async () => { throw new Error("blocked"); }, seeded: () => true })).toMatchObject({ ok: false, reason: "unreadable" });
    expect(await loadMeta("workflowsImport")).toBeNull();
    expect((await a.importWorkflows({ read: async () => workflows, seeded: () => true })).report.routines).toBe(5);
  });
});

async function routine(store, words, steps) {
  const id = store.newRoutine({ words }).routineId;
  for (const text of steps) store.editRoutine({ routineId: id, edit: { kind: "addStep", text } });
  return id;
}

describe("a routine's meta, in its draft", () => {
  it("is refused outside a draft, and Save applies it with the version up, in one Undo", async () => {
    const s = await openPage();
    const id = await routine(s, "Weekly review", ["Clear the inbox"]);
    expect(s.editDraftMeta({ routineId: id, gap: "Fridays" })).toMatchObject({ ok: false, reason: "no-draft" });
    s.beginEdit({ routineId: id });
    const item = s.data.routines[id].items[0].id;
    expect(s.editDraftMeta({ routineId: id, gap: "Fridays" })).toMatchObject({ ok: true, changes: 1 });
    expect(s.notice).toMatchObject({ text: "Changed what it is for", undo: true });
    s.editDraftMeta({ routineId: id, item, produces: "action" });
    expect(s.data.routines[id].gap).toBeUndefined();
    expect(s.saveDraft({ routineId: id }).ok).toBe(true);
    expect(s.data.routines[id]).toMatchObject({ gap: "Fridays", version: 2 });
    expect(s.data.routines[id].items[0].produces).toBe("action");
    await s.whenSaved();
    expect((await loadData()).routines[id]).toMatchObject({ gap: "Fridays", version: 2 });
    s.undoLast();
    expect(s.data.routines[id].gap).toBeUndefined();
    expect(draftChanged(s.data, id)).toBe(true);
  });

  it("a draft holding only meta changes is cancelled with an Undo that brings it back", async () => {
    const s = await openPage();
    const id = await routine(s, "Weekly review", ["Clear the inbox"]);
    s.beginEdit({ routineId: id });
    s.editDraftMeta({ routineId: id, gap: "Fridays" });
    s.cancelDraft({ routineId: id });
    expect(s.notice.text).toBe("Discarded changes to “Weekly review”");
    expect(s.openLoops).toEqual([]);
    s.undoLast();
    expect(s.openLoops.map((l) => [l.tool, l.next, l.end.label])).toEqual([["workflows", "Editing: 1 unsaved change", "Cancel edit"]]);
  });
});

describe("Remove", () => {
  it("takes the routine out of the library (never hard-deleted), and Undo brings it back", async () => {
    const s = await openPage();
    const id = await routine(s, "Weekly review", ["Clear the inbox"]);
    expect(s.editRoutine({ routineId: id, edit: { kind: "removeRoutine" } }).ok).toBe(true);
    expect(s.data.routines[id].removedAt).toBeTruthy();
    expect(s.notice.undo).toBe(true);
    s.undoLast();
    expect(s.data.routines[id].removedAt).toBeUndefined();
  });
});

describe("Keep and Copy", () => {
  it("Keep makes a routine of handed-over steps, decisions and actions kept, with Undo", async () => {
    const s = await openPage();
    const r = s.keepSteps({ words: "Pack", steps: [{ prompt: "Passport" }, { prompt: "Which bag?", expects: "decide", options: ["Big", "Small"] }, { prompt: "Call a taxi", produces: "action" }] });
    expect(r.ok).toBe(true);
    expect(s.data.routines[r.routineId].items.map((i) => [i.text, i.expects ?? null, i.produces ?? null])).toEqual([["Passport", null, null], ["Which bag?", "decide", null], ["Call a taxi", null, "action"]]);
    expect(s.keepSteps({ words: "Nothing", steps: [] })).toMatchObject({ ok: false, reason: "empty" });
    s.undoLast();
    expect(s.data.routines[r.routineId]).toBeUndefined();
  });

  it("Copy keeps the steps and gap line, not the workflow it came from nor its version", async () => {
    const s = await openPage();
    await s.importWorkflows({ read: async () => workflows, seeded: () => true });
    const from = Object.values(s.data.routines).find((x) => x.workflow?.id === "wf:m1a:0").id;
    expect(s.copyRoutine({ routineId: from, words: "Weekly review" })).toMatchObject({ ok: false, reason: "same-name" });
    const c = s.copyRoutine({ routineId: from, words: "Clarify, short" });
    expect(c.ok).toBe(true);
    const copy = s.data.routines[c.routineId];
    expect(copy).toMatchObject({ words: "Clarify, short", gap: "The task is vague, overloaded, or emotionally noisy." });
    expect(copy.workflow).toBeUndefined();
    expect(copy.version).toBeUndefined();
    expect(copy.items[2]).toMatchObject({ expects: "decide", options: ["Ask someone", "Try it", "Read up"] });
    expect(copy.items[2].id).not.toBe(s.data.routines[from].items[2].id);
    s.undoLast();
    expect(s.data.routines[c.routineId]).toBeUndefined();
  });
});

describe("a routine run at a step (Focus asked the library)", () => {
  it("breaks the step into a call to it, which the run then steps into; one Undo takes the edit back", async () => {
    const s = await openPage();
    const lib = await routine(s, "Make a decision", ["State it", "Choose"]);
    const runId = s.focusOn({ words: "Plan the move" }).runId;
    const v = runnerView(s.data, runId);
    const r = s.callInto({ seq: v.step.seq, item: v.step.itemId, routineId: lib });
    expect(r.ok).toBe(true);
    expect(s.data.routines[r.seq].items[0]).toMatchObject({ ref: lib });
    expect(runnerView(s.data, runId).step.words).toBe("Make a decision");
    s.stepIn({ runId });
    expect(runnerView(s.data, runId)).toMatchObject({ step: { words: "State it" }, level: "Make a decision" });
  });

  // Revision 120: a routine that does the step's verb is handed what follows the verb ("Skim the chapter" → text).
  it("hands the routine what follows the step's verb, as its first input", async () => {
    const s = await openPage();
    const skim = await routine(s, "Skim a text", ["Read the headings of {text}"]);
    s.editRoutine({ routineId: skim, edit: { kind: "signature", takes: ["text"], gives: [] } });
    const runId = s.focusOn({ words: "Skim the chapter" }).runId;
    const v = runnerView(s.data, runId);
    const r = s.callInto({ seq: v.step.seq, item: v.step.itemId, routineId: skim, hand: { typed: "the chapter" } });
    expect(r.ok).toBe(true);
    expect(s.data.routines[r.seq].items[0]).toMatchObject({ ref: skim, with: [{ input: "text", typed: "the chapter" }] });
    s.stepIn({ runId });
    expect(runnerView(s.data, runId).step.parts.map((p) => p.text ?? p.value).join("")).toContain("the chapter");
    // Home's row says the step as the card does, the value in place (queue 20261214-home-row-shows-braces).
    expect(s.openLoops.find((l) => l.place.run === runId).next).toBe("Running: Read the headings of the chapter");
  });

  it("hands nothing to a routine that asks for nothing", async () => {
    const s = await openPage();
    const skim = await routine(s, "Skim notes", ["Read them fast"]);
    const runId = s.focusOn({ words: "Skim the chapter" }).runId;
    const v = runnerView(s.data, runId);
    const r = s.callInto({ seq: v.step.seq, item: v.step.itemId, routineId: skim, hand: { typed: "the chapter" } });
    expect(r.ok).toBe(true);
    expect(s.data.routines[r.seq].items[0].with).toBeUndefined();
  });

  // Revision 120's follow-up: Break down's lines kept as how the step's verb is done.
  it("keeps Break down's lines as a routine of the verb that the step runs, with one Undo", async () => {
    const s = await openPage();
    const runId = s.focusOn({ words: "Skim the chapter" }).runId;
    const v = runnerView(s.data, runId);
    const before = s.data;
    const r = s.keepAsVerb({ seq: v.step.seq, item: v.step.itemId, text: "Read the headings of the chapter", words: "Skim the chapter" });
    expect(r.ok).toBe(true);
    expect(s.data.routines[r.routineId]).toMatchObject({ words: "Skim a chapter" });
    expect(s.notice.text).toBe("Kept as “Skim a chapter”");
    s.undoLast();
    expect(s.data.routines[r.routineId]).toBeUndefined();
    expect(Object.keys(s.data.routines)).toEqual(Object.keys(before.routines));
  });

  it("keeps lines as how a verb is done with no step to run them (ThinkPad's Break it down), with Undo", async () => {
    const s = await openPage();
    const before = s.data;
    const r = s.keepVerb({ text: "Read the headings of the chapter\nNote what repeats", words: "Skim the chapter" });
    expect(r).toMatchObject({ ok: true, said: "Kept as “Skim a chapter”" });
    expect(s.data.routines[r.routineId]).toMatchObject({ words: "Skim a chapter", named: true });
    expect(s.keepVerb({ text: "", words: "Skim the chapter" })).toMatchObject({ ok: false, reason: "empty" });
    s.undoLast();
    expect(s.data.routines[r.routineId]).toBeUndefined();
    expect(Object.keys(s.data.routines)).toEqual(Object.keys(before.routines));
  });

  it("is refused for a routine that is removed", async () => {
    const s = await openPage();
    const gone = await routine(s, "Old way", ["Step"]);
    s.editRoutine({ routineId: gone, edit: { kind: "removeRoutine" } });
    const runId = s.focusOn({ words: "Plan the move" }).runId;
    const v = runnerView(s.data, runId);
    const before = s.data;
    expect(s.callInto({ seq: v.step.seq, item: v.step.itemId, routineId: gone })).toEqual({ ok: false, reason: "gone" });
    expect(s.data).toBe(before);
  });
});
