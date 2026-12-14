// Revision 125 through the store: lines written into a routine's draft at one place, in the notation of Revision 100,
// from the Steps view's "Break it down" and "In any order" (the steps editor, as everywhere steps are typed as lines).
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useRunbookStore } from "./runbookStore";
import { readRoutine } from "../../engine/run";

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

/** A saved routine "Read a book": Pick a {book} · Read it. */
async function book() {
  const rb = await openPage();
  const { routineId } = rb.newRoutine({ words: "Read a book" });
  rb.beginEdit({ routineId });
  rb.keepLines({ routineId, text: "Pick a {book}\nRead it" });
  expect(rb.saveDraft({ routineId }).ok).toBe(true);
  expect(rb.beginEdit({ routineId }).ok).toBe(true);
  return { rb, routineId };
}

describe("lines written into a draft (Revision 125)", () => {
  it("breaks a step down into a For every, with its values, and Save keeps it", async () => {
    const { rb, routineId } = await book();
    const item = readRoutine(rb.data, routineId).items[1].id;
    const r = rb.draftLines({ routineId, item, known: ["book"], text: "Break {book} into {chunks}\nFor every chunk:\n  Write its {main idea}" });
    expect(r.ok).toBe(true);
    expect(rb.saveDraft({ routineId }).ok).toBe(true);
    const top = readRoutine(rb.data, routineId);
    const sub = readRoutine(rb.data, top.items[1].ref);
    expect(sub.items[0]).toMatchObject({ text: "Break {book} into chunks", out: "chunks" });
    const each = readRoutine(rb.data, sub.items[1].ref);
    expect(each.each).toMatchObject({ item: "chunk", list: "chunks" });
    expect(each.items[0]).toMatchObject({ text: "Write its main idea", out: "main idea" });
  });

  it("writes plain lines as plain steps, as before", async () => {
    const { rb, routineId } = await book();
    const item = readRoutine(rb.data, routineId).items[1].id;
    expect(rb.draftLines({ routineId, item, text: "Skim it\nRead it slowly" }).ok).toBe(true);
    rb.saveDraft({ routineId });
    const sub = readRoutine(rb.data, readRoutine(rb.data, routineId).items[1].ref);
    expect(sub.items.map((i) => i.text)).toEqual(["Skim it", "Read it slowly"]);
  });

  it("adds an In any order block whose parts can give values", async () => {
    const { rb, routineId } = await book();
    expect(rb.draftLines({ routineId, known: ["book"], text: "Call {book}'s author\nWrite a {note}" }).ok).toBe(true);
    rb.saveDraft({ routineId });
    const top = readRoutine(rb.data, routineId);
    const any = readRoutine(rb.data, top.items.at(-1).ref);
    expect(any.any).toBe(true);
    expect(any.items.map((i) => [i.text, i.out ?? ""])).toEqual([["Call {book}'s author", ""], ["Write a note", "note"]]);
  });

  it("refuses a For every as a part, a problem, or empty lines, and changes nothing", async () => {
    const { rb, routineId } = await book();
    const before = rb.data;
    expect(rb.draftLines({ routineId, known: ["book"], text: "Pick {pages} of {book}\nFor every page:\n  Read it" })).toMatchObject({ ok: false, reason: "any-parts" });
    expect(rb.draftLines({ routineId, item: readRoutine(rb.data, routineId).items[1].id, text: "For every banana:\n  Peel it" })).toMatchObject({ ok: false, reason: "lines" });
    expect(rb.draftLines({ routineId, text: "  " })).toMatchObject({ ok: false, reason: "empty" });
    expect(rb.data).toBe(before);
  });

  it("is taken back by Undo, and dropped with the draft by Cancel", async () => {
    const { rb, routineId } = await book();
    const item = readRoutine(rb.data, routineId).items[1].id;
    const before = rb.data;
    expect(rb.draftLines({ routineId, item, text: "Skim it\nRead it slowly" }).ok).toBe(true);
    expect(rb.undoLast().ok).toBe(true);
    expect(rb.data.routines[routineId]).toEqual(before.routines[routineId]);
    rb.draftLines({ routineId, item, text: "Skim it\nRead it slowly" });
    expect(rb.cancelDraft({ routineId }).ok).toBe(true);
    expect(readRoutine(rb.data, routineId).items[1].ref).toBeUndefined();
  });

  it("needs a draft", async () => {
    const rb = await openPage();
    const { routineId } = rb.newRoutine({ words: "Nothing yet" });
    expect(rb.draftLines({ routineId, text: "Skim it" })).toMatchObject({ ok: false, reason: "no-draft" });
  });
});
