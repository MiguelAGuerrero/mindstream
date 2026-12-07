// Copy from the library (Routines' Library view): a shipped routine becomes the person's own, with what it calls, in one
// write with one Undo; a name already theirs is refused and nothing is written.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useRunbookStore } from "./runbookStore";
import { loadData } from "../persistence/runbookDb";
import { readRoutine, routineNamed } from "../../engine/run";
import { routineList } from "../routineViews";

let pages = [];
async function openPage() {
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

describe("copyFromLibrary", () => {
  it("makes the shipped routine the person's own, listed in Routines, saved, with Undo", async () => {
    const s = await openPage();
    const r = s.copyFromLibrary({ libId: "way-question" });
    expect(r).toMatchObject({ ok: true, made: ["Find the real question"] });
    const copy = readRoutine(s.data, r.routineId);
    expect(copy).toMatchObject({ words: "Find the real question", named: true });
    expect(copy.items).toHaveLength(4);
    expect(r.routineId).not.toBe("way-question");
    expect(routineList(s.data).map((x) => x.words)).toContain("Find the real question");
    expect(s.notice).toMatchObject({ text: "Copied “Find the real question”", undo: true });
    await s.whenSaved();
    expect((await loadData()).routines[r.routineId]).toBeTruthy();
    s.undoLast();
    expect(s.data.routines[r.routineId]).toBeUndefined();
    expect(routineNamed(s.data, "Find the real question")).toBeUndefined();
  });

  it("brings what it calls, said in the notice", async () => {
    const s = await openPage();
    const r = s.copyFromLibrary({ libId: "way-find-read" });
    expect(r.ok).toBe(true);
    expect(r.made).toEqual(expect.arrayContaining(["Find and read", "Where to look", "Read it"]));
    expect(s.notice.text).toBe("Copied “Find and read” and what it calls");
    s.undoLast();
    expect(routineNamed(s.data, "Where to look")).toBeUndefined();
  });

  it("uses the person's own routine of a name it calls, and says so", async () => {
    const s = await openPage();
    s.copyFromLibrary({ libId: "way-where" });
    s.copyFromLibrary({ libId: "way-find-read" });
    expect(s.notice.text).toBe("Copied “Find and read” and what it calls, which uses your “Where to look”");
  });

  it("is refused for a name already theirs, or a routine the library does not have; nothing is written", async () => {
    const s = await openPage();
    s.copyFromLibrary({ libId: "way-question" });
    const before = s.data;
    expect(s.copyFromLibrary({ libId: "way-question" })).toMatchObject({ ok: false, reason: "same-name" });
    expect(s.copyFromLibrary({ libId: "no-such" })).toMatchObject({ ok: false, reason: "gone" });
    expect(s.data).toBe(before);
  });
});
