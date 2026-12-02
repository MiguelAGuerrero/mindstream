// The runbook store over a real (fake-indexeddb) database: what is saved comes back after a reload, Undo is saved too,
// unknown fields survive, a runbook-app backup is previewed then brought in or not, and two tabs see each other's work.
import { declareAll } from "../declare";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useRunbookStore } from "./runbookStore";
import { loadData, writeChanges } from "../persistence/runbookDb";
import { emptyChanges } from "../../engine/diff";
import { emptyData } from "../../engine/types";
import { runnerView } from "../../engine/runView";
import { currentRun, place, readRun } from "../../engine/run";
import { draftOf } from "../../engine/draft";

const fixture = (name) => readFileSync(new URL(`../fixtures/golden/${name}`, import.meta.url), "utf8");

/** Every store a test opened: their writes finish before the next test's database replaces this one. */
let pages = [];

/** A fresh page: a new Pinia, the store read from the database. */
async function openPage() {
  setActivePinia(createPinia());
  const store = useRunbookStore();
  pages.push(store);
  expect(await store.hydrate()).toBe(true);
  return store;
}

/** The data with JSON's view of it (undefined fields gone), as the database keeps it. */
const asSaved = (data) => JSON.parse(JSON.stringify(data));

async function routineWithSteps(store, words, steps) {
  const made = store.newRoutine({ words });
  expect(made.ok).toBe(true);
  for (const text of steps) expect(store.editRoutine({ routineId: made.routineId, edit: { kind: "addStep", text } }).ok).toBe(true);
  return made.routineId;
}

// A new, empty IndexedDB for every test: nothing a test left (or is still writing) reaches the next.
beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
afterEach(async () => {
  await Promise.all(pages.map((p) => p.whenSaved()));
  pages = [];
});

describe("loading", () => {
  it("starts empty, and refuses every action until what is saved has been read", async () => {
    setActivePinia(createPinia());
    const store = useRunbookStore();
    pages.push(store);
    expect(store.newRoutine({ words: "Too soon" })).toEqual({ ok: false, reason: "loading" });
    expect(await store.hydrate()).toBe(true);
    expect(store.data).toEqual(emptyData());
    expect(store.newRoutine({ words: "Now" }).ok).toBe(true);
  });

  it("holds the data unproxied, so the engine's identity caches work", async () => {
    const store = await openPage();
    const id = await routineWithSteps(store, "Ship it", ["Write it"]);
    const before = store.data;
    store.startRoutine({ routineId: id });
    expect(store.data).not.toBe(before);
    // Untouched collections are the very same objects (copy-on-write, replaced whole).
    expect(store.data.threads).toBe(before.threads);
  });
});

describe("a reload", () => {
  it("brings back routines and runs exactly as they were, the run at the same place", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "Weekly review", ["Clear the inbox", "Look at the calendar", "Pick three things"]);
    const started = a.startRoutine({ routineId: id });
    a.nextStep({ runId: started.runId });
    a.pauseRun({ runId: started.runId, reason: "phone rang" });
    await a.whenSaved();
    const b = await openPage();
    expect(b.data).toEqual(asSaved(a.data));
    const run = readRun(b.data, started.runId);
    expect(run.reason).toBe("phone rang");
    expect(place(b.data, run).frames.at(-1).at).toBe(place(a.data, readRun(a.data, started.runId)).frames.at(-1).at);
    // And it carries on from there.
    expect(b.resumeRun({ runId: started.runId }).ok).toBe(true);
    expect(currentRun(b.data).id).toBe(started.runId);
  });

  it("writes each action's changes in one transaction: only the records it changed", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "One", ["a"]);
    await a.whenSaved();
    // A record written behind the store's back (as another tab would) is not overwritten by an unrelated action.
    const outside = { id: "elsewhere", words: "Elsewhere", named: true, createdAt: "2026-11-30T00:00:00.000Z", items: [] };
    await writeChanges({ ...emptyChanges(), upsertRoutines: [outside] });
    a.editRoutine({ routineId: id, edit: { kind: "rename", words: "One, renamed" } });
    await a.whenSaved();
    const saved = await loadData();
    expect(saved.routines.elsewhere).toEqual(outside);
    expect(saved.routines[id].words).toBe("One, renamed");
  });
});

describe("a failed save", () => {
  it("keeps the data on screen, says so, and the next save writes everything since the last one", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "Kept", ["one"]);
    await a.whenSaved();
    const working = globalThis.indexedDB;
    globalThis.indexedDB = { open: () => { throw new Error("The disk is full."); } };
    a.editRoutine({ routineId: id, edit: { kind: "addStep", text: "two" } });
    await a.whenSaved();
    expect(a.saveError).toBe("The disk is full.");
    expect(a.data.routines[id].items).toHaveLength(2);
    globalThis.indexedDB = working;
    a.editRoutine({ routineId: id, edit: { kind: "addStep", text: "three" } });
    await a.whenSaved();
    expect(a.saveError).toBeNull();
    expect((await loadData()).routines[id].items.map((i) => i.text)).toEqual(["one", "two", "three"]);
  });
});

describe("Undo", () => {
  it("is saved: an undone action is undone on disk too", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "Pack", ["Passport"]);
    a.editRoutine({ routineId: id, edit: { kind: "addStep", text: "Charger" } });
    expect(a.undo?.verb).toBe("editRoutine");
    expect(a.undoLast().ok).toBe(true);
    expect(a.undo).toBeNull();
    await a.whenSaved();
    const b = await openPage();
    expect(b.data.routines[id].items.map((i) => i.text)).toEqual(["Passport"]);
  });

  it("follows the engine's policy: moving through a run leaves none, ending one is final", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "Stretch", ["Neck", "Back"]);
    expect(a.undo).not.toBeNull(); // the last Plan edit
    const run = a.startRoutine({ routineId: id });
    expect(a.undo).toBeNull(); // Start clears the slot
    a.nextStep({ runId: run.runId });
    expect(a.undo).toBeNull();
    a.jumpTo({ runId: run.runId, to: { level: 0 } });
    expect(a.undo?.verb).toBe("jump");
    // End, from the run view, ends the run that is running too: it is paused first, in the same write (slice 3).
    const ended = a.endRun({ runId: run.runId });
    expect(ended.ended).toBe(true);
    expect(readRun(a.data, run.runId).endedAt).toBeTruthy();
    expect(a.undo).toBeNull(); // P-102: no Undo after Done
    expect(a.undoLast()).toEqual({ ok: false, reason: "nothing" });
  });

  it("one run at a time: Resume while another runs is refused, naming it", async () => {
    const a = await openPage();
    const one = await routineWithSteps(a, "One", ["x"]);
    const two = await routineWithSteps(a, "Two", ["y"]);
    const r1 = a.startRoutine({ routineId: one });
    a.pauseRun({ runId: r1.runId });
    a.startRoutine({ routineId: two });
    const refused = a.resumeRun({ runId: r1.runId });
    expect(refused).toMatchObject({ ok: false, reason: "running", running: { name: "Two" } });
  });
});

describe("drafts", () => {
  it("Edit, edits, Save: one Undo for the Save, then back through the draft one edit at a time; kept across a reload", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "Morning", ["Water"]);
    expect(a.beginEdit({ routineId: id }).ok).toBe(true);
    expect(a.undo).toBeNull();
    a.editDraft({ routineId: id, edit: { kind: "addStep", text: "Coffee" } });
    a.editDraft({ routineId: id, edit: { kind: "addStep", text: "Walk" } });
    expect(a.data.routines[id].items.map((i) => i.text)).toEqual(["Water"]); // the saved routine is unchanged
    await a.whenSaved();

    const b = await openPage(); // the draft survives a reload
    expect(draftOf(b.data, id).log).toHaveLength(2);
    expect(b.saveDraft({ routineId: id }).ok).toBe(true);
    expect(b.data.routines[id].items.map((i) => i.text)).toEqual(["Water", "Coffee", "Walk"]);
    expect(draftOf(b.data, id)).toBeUndefined();
    expect(b.undo.said).toBe("Saved “Morning”");

    b.undoLast(); // the Save taken back: the draft is there again
    expect(draftOf(b.data, id).log).toHaveLength(2);
    b.undoLast(); // then its last edit
    expect(draftOf(b.data, id).log).toHaveLength(1);
    await b.whenSaved();
    const c = await openPage();
    expect(draftOf(c.data, id).log.map((s) => s.edit.text)).toEqual(["Coffee"]);
  });

  it("Cancel throws the draft away, with an Undo when it held changes", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "Evening", ["Dishes"]);
    a.beginEdit({ routineId: id });
    a.editDraft({ routineId: id, edit: { kind: "addStep", text: "Read" } });
    expect(a.cancelDraft({ routineId: id }).ok).toBe(true);
    expect(draftOf(a.data, id)).toBeUndefined();
    expect(a.undo.said).toBe("Discarded changes to “Evening”");
    a.undoLast();
    expect(draftOf(a.data, id).log).toHaveLength(1);
  });

  it("Cancel of an empty draft leaves the Undo slot alone", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "Noon", ["Eat"]);
    a.beginEdit({ routineId: id });
    a.newRoutine({ words: "Other" });
    const slot = a.undo;
    a.cancelDraft({ routineId: id });
    expect(a.undo).toBe(slot);
  });
});

describe("unknown fields", () => {
  it("are kept on every kind of record, through a load, an action and a reload", async () => {
    const routine = { id: "r1", words: "Old", named: true, createdAt: "2026-11-01T00:00:00.000Z", items: [{ id: "s1", text: "Step", colour: "teal" }], fromTheFuture: { a: 1 } };
    const run = { id: "u1", routineId: "r1", startedAt: "2026-11-01T00:00:00.000Z", frames: [{ seq: "r1", at: "s1", round: 1 }], changes: [], status: "paused", mood: "tired" };
    const thread = { id: "t1", name: "practice drawing", hidden: false, createdAt: "2026-10-03T08:00:00.000Z", shade: "blue" };
    const activity = { id: "a1", text: "drew", occurredAt: "2026-10-03T08:00:00.000Z", createdAt: "2026-10-03T08:00:00.000Z", toIds: [], weather: "rain" };
    await writeChanges({ ...emptyChanges(), upsertRoutines: [routine], upsertRuns: [run], upsertThreads: [thread], upsertActivities: [activity] });

    const a = await openPage();
    a.editRoutine({ routineId: "r1", edit: { kind: "rename", words: "Renamed" } });
    a.resumeRun({ runId: "u1" });
    await a.whenSaved();
    const b = await openPage();
    expect(b.data.routines.r1).toMatchObject({ words: "Renamed", fromTheFuture: { a: 1 } });
    expect(b.data.routines.r1.items[0].colour).toBe("teal");
    expect(b.data.runs.u1.mood).toBe("tired");
    expect(b.data.threads.t1).toEqual(thread);
    expect(b.data.activities.a1).toEqual(activity);
  });
});

describe("importing a runbook-app backup", () => {
  const PAIRS = [
    ["backup-format1.json", "expected-old.json"],
    ["backup-format2.json", "expected-new.json"],
    ["p90-backup.json", "p90-expected.json"],
    ["p115-backup.json", "p115-expected.json"],
    ["b20-backup.json", "b20-expected.json"],
  ];

  it.each(PAIRS)("%s: previewed, brought in exactly as the runbook app held it (each routine stating what it takes and gives), the same after a reload, and undone", async (backup, expectedFile) => {
    const expected = JSON.parse(fixture(expectedFile)).data;
    const a = await openPage();
    const shown = a.previewImport({ text: fixture(backup) });
    expect(shown.ok).toBe(true);
    expect(a.importPreview.holds).toMatch(/^This backup has /);
    expect(Object.keys(a.importPreview.incoming.activities).length).toBe(Object.keys(expected.activities).length);

    const did = a.bringIn();
    expect(did.ok).toBe(true);
    expect(a.importPreview).toBeNull();
    // A format-1 backup is read as format 2, its records unchanged — except that, since Revision 63, each routine also
    // states what it takes and gives: what its steps read (declareAll), so it behaves exactly as it did.
    const asHeld = declareAll({ routines: {}, runs: {}, ...expected, version: 2 });
    expect(asSaved(a.data)).toEqual(asHeld);
    await a.whenSaved();

    const b = await openPage();
    expect(b.data).toEqual(asHeld);
    // The open runs and drafts it brought are listed, each with its ending.
    const open = Object.values(expected.runs ?? {}).filter((r) => !r.endedAt).length;
    const drafts = Object.values(expected.routines ?? {}).filter((r) => r.draft && !r.removedAt).length;
    expect(b.openLoops.filter((l) => l.id.startsWith("run:")).length).toBeLessThanOrEqual(open);
    expect(b.openLoops.filter((l) => l.id.startsWith("draft:")).length).toBeLessThanOrEqual(drafts);

    a.undoLast();
    expect(a.data).toEqual(emptyData());
    await a.whenSaved();
    expect(await loadData()).toEqual(emptyData());
  });

  it("Cancel writes nothing", async () => {
    const a = await openPage();
    a.previewImport({ text: fixture("p90-backup.json") });
    expect(a.cancelImport().ok).toBe(true);
    expect(a.importPreview).toBeNull();
    expect(a.bringIn()).toEqual({ ok: false, reason: "no-preview" });
    await a.whenSaved();
    expect(await loadData()).toEqual(emptyData());
  });

  it("refuses a file that is not a backup, in words, and keeps no preview", async () => {
    const a = await openPage();
    expect(a.previewImport({ text: "not json" })).toMatchObject({ ok: false, reason: "refused", message: "That file isn’t valid JSON." });
    expect(a.previewImport({ text: JSON.stringify({ app: "other", data: {} }) })).toMatchObject({ ok: false, message: "That file isn’t a backup from this app." });
    expect(a.importPreview).toBeNull();
  });

  it("adds beside what is here (slice 6), and re-plans if the data changed since the preview", async () => {
    const a = await openPage();
    await routineWithSteps(a, "Mine", ["x"]);
    a.previewImport({ text: fixture("p90-backup.json") });
    expect(a.importPreview.lines.adds).toMatch(/^Adds 3 routines and \d+ runs\.$/);
    expect(a.importPreview.lines.keeps).toMatch(/^Nothing here is removed/);
    a.newRoutine({ words: "Made after the preview" });
    const refused = a.bringIn();
    expect(refused.reason).toBe("changed");
    expect(a.bringIn().ok).toBe(true);
    expect(Object.values(a.data.routines).filter((r) => r.named).map((r) => r.words)).toEqual(expect.arrayContaining(["Mine", "Made after the preview", "Learn Spanish"]));
    a.undoLast(); // Undo takes away only what was brought in
    expect(Object.values(a.data.routines).filter((r) => r.named).map((r) => r.words).sort()).toEqual(["Made after the preview", "Mine"]);
  });

  it("an identical backup has nothing to bring in", async () => {
    const a = await openPage();
    a.previewImport({ text: fixture("p90-backup.json") });
    a.bringIn();
    a.previewImport({ text: fixture("p90-backup.json") });
    expect(a.importPreview.plan.nothing).toBe(true);
    expect(a.bringIn()).toEqual({ ok: false, reason: "identical" });
    expect(a.cancelImport().ok).toBe(true);
  });
});

describe("rows reported as unfinished", () => {
  it("each says how it ends: a run where it opens, a draft by Cancel, a task by Done (with Undo)", async () => {
    const a = await openPage();
    a.previewImport({ text: fixture("b20-backup.json") });
    a.bringIn();
    const before = a.openLoops.length;
    expect(before).toBeGreaterThan(10);
    for (const row of a.openLoops) {
      if (row.endsAt) expect(row.endsAt).toBe("destination");
      else expect(typeof a[row.end.action], row.title).toBe("function");
    }
    const draft = a.openLoops.find((l) => l.id.startsWith("draft:"));
    expect(a[draft.end.action](draft.end.args).ok, draft.title).toBe(true);
    expect(a.openLoops.some((l) => l.id === draft.id)).toBe(false);
    expect(a.openLoops.length).toBe(before - 1);

    a.addTask({ words: "Zq one-off task" });
    const task = a.openLoops.find((l) => l.title === "Zq one-off task");
    expect(task.end).toMatchObject({ action: "taskOff", undo: "undoLast" });
    a[task.end.action](task.end.args);
    expect(a.openLoops.some((l) => l.id === task.id)).toBe(false);
    a[task.end.undo](task.end.args);
    expect(a.openLoops.some((l) => l.id === task.id)).toBe(true);
  });
});

describe("two tabs", () => {
  it("each writes only its own changes, and takes in the other's on refresh", async () => {
    const a = await openPage();
    const b = await openPage();
    const one = await routineWithSteps(a, "From A", ["a"]);
    const two = await routineWithSteps(b, "From B", ["b"]);
    await a.whenSaved();
    await b.whenSaved();
    // Neither tab overwrote the other's routine.
    const saved = await loadData();
    expect(Object.keys(saved.routines).sort()).toEqual([one, two].sort());

    const undoInB = b.undo;
    expect(await b.refresh()).toBe(true);
    expect(b.data.routines[one].words).toBe("From A");
    expect(b.undo).toBeNull(); // what is shown changed: its Undo is gone with it
    expect(undoInB).not.toBeNull();
    expect(await a.refresh()).toBe(true);
    expect(a.data).toEqual(b.data);
    // Nothing new since: no change, and the Undo stays.
    a.editRoutine({ routineId: one, edit: { kind: "rename", words: "From A again" } });
    await a.whenSaved();
    const slot = a.undo;
    expect(await a.refresh()).toBe(false);
    expect(a.undo).toBe(slot);
  });

  it("the same record changed in both: the later write wins; a record unchanged keeps its object", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "Shared", ["x"]);
    const other = await routineWithSteps(a, "Untouched", ["y"]);
    await a.whenSaved();
    const b = await openPage();
    a.editRoutine({ routineId: id, edit: { kind: "rename", words: "Named in A" } });
    await a.whenSaved();
    b.editRoutine({ routineId: id, edit: { kind: "rename", words: "Named in B" } });
    await b.whenSaved();
    const untouched = a.data.routines[other];
    await a.refresh();
    expect(a.data.routines[id].words).toBe("Named in B");
    expect(a.data.routines[other]).toBe(untouched);
  });

  it("an import in one tab reaches the other", async () => {
    const a = await openPage();
    const b = await openPage();
    a.previewImport({ text: fixture("p115-backup.json") });
    a.bringIn();
    await a.whenSaved();
    await b.refresh();
    expect(b.data).toEqual(declareAll(JSON.parse(fixture("p115-expected.json")).data));
  });
});

describe("notices (slice 3)", () => {
  // A notice interrupts only when it carries Undo or reports what happened out of sight: a move the screen already shows
  // says nothing (a notice that just narrated a tap covered the screen on a phone).
  it("a notice comes with Undo; a move the screen shows says nothing, and clears the last notice", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "Tidy", ["Desk", "Floor"]);
    expect(a.notice).toMatchObject({ text: "Added “Floor”", undo: true });
    const run = a.startRoutine({ routineId: id });
    expect(a.notice).toBeNull();
    a.nextStep({ runId: run.runId });
    expect(a.notice).toBeNull();
    a.jumpTo({ runId: run.runId, to: { level: 0 } });
    expect(a.notice.text).toMatch(/^Jumped from/);
    expect(a.notice.undo).toBe(true);
    a.undoLast();
    expect(a.notice).toBeNull();
    a.pauseRun({ runId: run.runId, reason: "out of bags" });
    expect(a.notice).toBeNull();
    a.resumeRun({ runId: run.runId });
    a.nextStep({ runId: run.runId });
    expect(a.notice).toBeNull();
    expect(a.data.runs[run.runId].endedAt).toBeTruthy();
  });

  it("editing and leaving without a change says nothing", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "Tidy", ["Desk"]);
    a.dismissNotice();
    a.beginEdit({ routineId: id });
    a.cancelDraft({ routineId: id });
    expect(a.notice).toBeNull();
    a.beginEdit({ routineId: id });
    a.saveDraft({ routineId: id });
    expect(a.notice).toBeNull();
  });

  it("typing into a step's field says nothing", async () => {
    const a = await openPage();
    const id = await routineWithSteps(a, "Name it", ["Pick a name"]);
    const item = a.data.routines[id].items[0].id;
    a.editRoutine({ routineId: id, edit: { kind: "gives", item, name: "name" } });
    const run = a.startRoutine({ routineId: id });
    a.dismissNotice();
    expect(a.typeValue({ runId: run.runId, item, name: "name", text: "Ada" }).ok).toBe(true);
    expect(a.notice).toBeNull();
  });
});

describe("one run at a time, from Focus (slice 3)", () => {
  it("Start and Resume can put the running run down in the same write", async () => {
    const a = await openPage();
    const one = await routineWithSteps(a, "One", ["x"]);
    const two = await routineWithSteps(a, "Two", ["y"]);
    const r1 = a.startRoutine({ routineId: one });
    const r2 = a.startRoutine({ routineId: two, putDown: true });
    expect(r2.ok).toBe(true);
    expect(currentRun(a.data).id).toBe(r2.runId);
    expect(readRun(a.data, r1.runId).endedAt).toBeUndefined();
    expect(a.resumeRun({ runId: r1.runId, putDown: true }).ok).toBe(true);
    expect(currentRun(a.data).id).toBe(r1.runId);
  });

  it("a one-off focus is a task, running at once", async () => {
    const a = await openPage();
    const made = a.focusOn({ words: "Call the bank" });
    expect(made.ok).toBe(true);
    expect(currentRun(a.data).id).toBe(made.runId);
    expect(runnerView(a.data, made.runId)).toMatchObject({ status: "running", step: { words: "Call the bank" } });
    expect(a.focusOn({ words: "  " })).toMatchObject({ ok: false, reason: "empty" });
  });

  it("a run keeps the request it answers and the ones it waits on, through a reload", async () => {
    const a = await openPage();
    const made = a.focusOn({ words: "Think" });
    a.linkRun({ runId: made.runId, handoffId: "ho:1", notes: "Pad › Thread", origin: { tool: "thinkpad", ref: "t:1" } });
    const item = runnerView(a.data, made.runId).step.itemId;
    const asked = a.askFrom({ runId: made.runId, item, message: { to: { tool: "thinkpad" }, want: "think", text: "Think" } });
    expect(asked.ok).toBe(true);
    await a.whenSaved();
    const b = await openPage();
    expect(b.data.runs[made.runId].focus).toMatchObject({ handoffId: "ho:1", notes: "Pad › Thread", origin: { tool: "thinkpad", ref: "t:1" }, asks: [{ id: asked.handoff.id, item, want: "think", to: "thinkpad" }] });
    expect(b.wire.handoffs[asked.handoff.id]).toMatchObject({ text: "Think", replyTo: { tool: "focus", ref: `${made.runId}/${item}` } });
    b.endAsk({ runId: made.runId, id: asked.handoff.id });
    expect(b.data.runs[made.runId].focus.asks).toBeUndefined();
    // The engine keeps the field through its own writes.
    b.nextStep({ runId: made.runId });
    expect(b.data.runs[made.runId].focus.handoffId).toBe("ho:1");
  });
});

describe("Focus's contexts, brought in once (slice 3)", () => {
  const records = JSON.parse(fixture("../focus/contexts.json")).contexts;

  it("brings them in, writes the marker with them, and does nothing the second time, after a reload too", async () => {
    const a = await openPage();
    let reads = 0;
    const read = async () => {
      reads++;
      return records;
    };
    const first = await a.importFocusContexts({ read });
    expect(first.ok).toBe(true);
    expect(first.report.runs).toBe(5);
    expect(a.notice.text).toBe("Brought in 5 Focus contexts as runs");
    expect(Object.keys(a.data.runs)).toHaveLength(5);
    expect(await a.importFocusContexts({ read })).toMatchObject({ ok: true, done: true });
    await a.whenSaved();
    const b = await openPage();
    expect(b.focusImport.report.contexts).toEqual(first.report.contexts);
    expect(await b.importFocusContexts({ read })).toMatchObject({ ok: true, done: true });
    expect(Object.keys(b.data.runs)).toHaveLength(5);
    expect(reads).toBe(1);
  });

  it("with nothing to bring in, it is still marked done", async () => {
    const a = await openPage();
    expect((await a.importFocusContexts({ read: async () => [] })).report.runs).toBe(0);
    await a.whenSaved();
    const b = await openPage();
    expect(b.focusImport).toMatchObject({ found: 0 });
  });

  it("an unreadable old database leaves it to be tried again", async () => {
    const a = await openPage();
    const r = await a.importFocusContexts({ read: async () => { throw new Error("blocked"); } });
    expect(r).toMatchObject({ ok: false, reason: "unreadable" });
    expect(a.focusImport).toBeNull();
  });
});
