// Slice 6 of the runbook merge, through the store over a real (fake-indexeddb) database: Bring in adds beside
// Mindstream's own work and never touches the requests or the shelf; one Undo takes everything brought in back; an
// identical backup brought in twice adds nothing; and Export writes everything in the database, which brought into a
// fresh profile loses nothing.
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useRunbookStore } from "./runbookStore";
import { loadAllMeta, loadData, loadWire } from "../persistence/runbookDb";

const fixture = (name) => readFileSync(new URL(`../fixtures/golden/${name}`, import.meta.url), "utf8");
const asSaved = (v) => JSON.parse(JSON.stringify(v));

let pages = [];
async function openPage() {
  await Promise.all(pages.map((p) => p.whenSaved()));
  setActivePinia(createPinia());
  const store = useRunbookStore();
  pages.push(store);
  expect(await store.hydrate()).toBe(true);
  return store;
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
afterEach(async () => {
  await Promise.all(pages.map((p) => p.whenSaved()));
  pages = [];
});

/** Mindstream's own work: a routine, a run of it waiting on ThinkPad, a shelf item. */
function ownWork(rb) {
  const made = rb.newRoutine({ words: "Tidy the desk" });
  rb.editRoutine({ routineId: made.routineId, edit: { kind: "addStep", text: "Clear it" } });
  const item = rb.data.routines[made.routineId].items[0].id;
  const s = rb.startRoutine({ routineId: made.routineId });
  const asked = rb.askFrom({ runId: s.runId, item, seq: made.routineId, message: { to: { tool: "thinkpad" }, want: "think", text: "Clear it" } });
  expect(asked.ok).toBe(true);
  rb.putWire({ wire: { ...rb.wire, shelf: { ...rb.wire.shelf, "shelf-1": { id: "shelf-1", text: "a line in transit", from: "thinkpad", at: "2026-11-30T09:00:00.000Z" } } } });
  return { routineId: made.routineId, runId: s.runId, handoffId: asked.handoff.id };
}

describe("Bring in adds beside what is here", () => {
  it("keeps Mindstream's routines, runs, requests and shelf; renames a taken name; one Undo takes it all back", async () => {
    const rb = await openPage();
    const mine = ownWork(rb);
    await rb.whenSaved();
    const before = asSaved(rb.data);
    const beforeWire = asSaved(rb.wire);

    expect(rb.previewImport({ text: fixture("p90-backup.json") }).ok).toBe(true);
    const p = rb.importPreview;
    expect(p.holds).toMatch(/^This backup has 3 routines and \d+ runs?\.$/);
    expect(p.lines.renamed).toEqual([{ from: "Tidy the desk", to: "Tidy the desk (2)" }]);
    expect(p.lines.keeps).toBe("Nothing here is removed. Requests and the shelf here are left as they are.");

    const did = rb.bringIn();
    expect(did.ok).toBe(true);
    expect(rb.notice).toMatchObject({ text: "Brought in the backup", undo: true });
    // Everything that was here is still here, unchanged; the wire is the same.
    for (const c of ["routines", "runs", "threads", "activities"]) for (const [id, r] of Object.entries(before[c])) expect(asSaved(rb.data[c][id])).toEqual(r);
    expect(asSaved(rb.wire)).toEqual(beforeWire);
    // The run here is still the one the app is on.
    expect(rb.data.runs[mine.runId].status).toBe("running");
    expect(Object.values(rb.data.runs).filter((r) => r.status)).toHaveLength(1);
    const names = Object.values(rb.data.routines).filter((r) => r.named && !r.removedAt).map((r) => r.words).sort();
    expect(names).toEqual(["Apply for jobs", "Learn Spanish", "Tidy the desk", "Tidy the desk (2)"]);
    await rb.whenSaved();

    // Saved, and the same after a reload.
    const again = await openPage();
    expect(asSaved(again.data)).toEqual(asSaved(rb.data));
    expect((await loadWire()).handoffs[mine.handoffId]).toBeTruthy();

    // One Undo removes everything brought in, and only that.
    expect(rb.undoLast()).toMatchObject({ ok: true, said: "Brought in the backup" });
    expect(asSaved(rb.data)).toEqual(before);
    expect(asSaved(rb.wire)).toEqual(beforeWire);
    await rb.whenSaved();
    expect(asSaved(await loadData())).toEqual(before);
  });

  it("an identical backup brought in twice adds nothing the second time", async () => {
    const rb = await openPage();
    ownWork(rb);
    rb.previewImport({ text: fixture("p115-backup.json") });
    expect(rb.bringIn().ok).toBe(true);
    const after = rb.data;
    rb.previewImport({ text: fixture("p115-backup.json") });
    expect(rb.importPreview.plan.nothing).toBe(true);
    expect(rb.importPreview.lines.adds).toBe("Nothing to bring in: everything in it is already here.");
    expect(rb.importPreview.lines.matches).toMatch(/already here/);
    expect(rb.bringIn()).toEqual({ ok: false, reason: "identical" });
    expect(rb.data).toBe(after);
  });

  it("a record with the same id is kept as the newer copy", async () => {
    const rb = await openPage();
    rb.previewImport({ text: fixture("p115-backup.json") });
    rb.bringIn();
    rb.previewImport({ text: fixture("b20-backup.json") });
    const { counts } = rb.importPreview.plan;
    expect(counts.runs.newer + counts.routines.newer).toBeGreaterThan(0);
    expect(rb.importPreview.lines.updates).toMatch(/^Updates .* to the backup’s newer copy\.$/);
    expect(rb.bringIn().ok).toBe(true);
    // b20 brought in after p115: the newer of each is kept; bringing p115 in again changes nothing that is newer here.
    rb.previewImport({ text: fixture("p115-backup.json") });
    expect(rb.importPreview.plan.counts.runs.newer).toBe(0);
    rb.cancelImport();
  });
});

describe("Export", () => {
  it("writes everything in the database, versioned, in the format Import reads; into a fresh profile it loses nothing", async () => {
    const rb = await openPage();
    ownWork(rb);
    rb.previewImport({ text: fixture("p115-backup.json") });
    rb.bringIn();
    await rb.whenSaved();
    const out = await rb.exportBackup({ now: new Date("2026-11-30T12:00:00.000Z") });
    expect(out.ok).toBe(true);
    expect(out.name).toBe("mindstream-backup-2026-11-30.json");
    const file = JSON.parse(out.text);
    expect(file).toMatchObject({ app: "wanderment", exportedAt: "2026-11-30T12:00:00.000Z", data: { version: 2 }, mindstream: { version: 1 } });
    expect(file.data).toEqual(asSaved(rb.data));
    expect(file.mindstream.handoffs).toEqual(asSaved(rb.wire.handoffs));
    expect(file.mindstream.shelf).toEqual(asSaved(rb.wire.shelf));
    expect(file.mindstream.meta).toEqual(asSaved(await loadAllMeta()));
    const data = asSaved(rb.data);
    const wire = asSaved(rb.wire);

    // A fresh profile: a new, empty database.
    globalThis.indexedDB = new IDBFactory();
    pages = [];
    const fresh = await openPage();
    expect(fresh.previewImport({ text: out.text }).ok).toBe(true);
    expect(fresh.bringIn().ok).toBe(true);
    expect(asSaved(fresh.data)).toEqual(data);
    expect(asSaved(fresh.wire)).toEqual(wire);
    await fresh.whenSaved();
    expect(asSaved(await loadData())).toEqual(data);
    // Brought in again: nothing.
    fresh.previewImport({ text: out.text });
    expect(fresh.importPreview.plan.nothing).toBe(true);
  });

  it("a fresh profile's unused starter routines give way to the export's, so none is there twice", async () => {
    const rb = await openPage();
    await rb.importWorkflows({ read: async () => [], seeded: () => false });
    const starters = Object.values(rb.data.routines).filter((r) => r.starter).length;
    expect(starters).toBeGreaterThan(0);
    const out = await rb.exportBackup();

    globalThis.indexedDB = new IDBFactory();
    pages = [];
    const fresh = await openPage();
    await fresh.importWorkflows({ read: async () => [], seeded: () => false });
    fresh.previewImport({ text: out.text });
    expect(fresh.importPreview.plan.starters).toHaveLength(starters);
    expect(fresh.importPreview.lines.renamed).toEqual([]);
    fresh.bringIn();
    expect(Object.keys(fresh.data.routines).sort()).toEqual(Object.keys(rb.data.routines).sort());
    fresh.undoLast();
    expect(Object.values(fresh.data.routines).filter((r) => r.starter)).toHaveLength(starters);
  });
});
