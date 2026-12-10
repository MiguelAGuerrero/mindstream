// Revision 100 through the store over a real (fake-indexeddb) database: lines typed in a draft are kept through a
// reload, Save writes them (and the sentences beside the steps), Cancel drops them, and the routine runs as written.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useRunbookStore } from "./runbookStore";
import { readRoutine } from "../../engine/run";
import { printNotation } from "../notation";
import { fromPasted } from "../pasted";

const BOOK = ["Pick a {book}", "Break {book} into {chunks}", "For every chunk:", "  Read the {chunk} and write its {main idea}", "Join the {main ideas} into {notes}"].join("\n");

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

describe("a routine written as lines", () => {
  it("keeps the typed lines in the draft through a reload, and Save writes them", async () => {
    let rb = await openPage();
    const { routineId } = rb.newRoutine({ words: "Read a book" });
    expect(rb.beginEdit({ routineId }).ok).toBe(true);
    expect(rb.keepLines({ routineId, text: BOOK }).ok).toBe(true);
    await rb.whenSaved();

    rb = await openPage();
    expect(rb.data.routines[routineId].draft.meta.lines).toBe(BOOK);
    expect(rb.saveDraft({ routineId }).ok).toBe(true);
    const r = readRoutine(rb.data, routineId);
    expect(r.items.map((i) => i.text ?? "each")).toEqual(["Pick a book", "Break {book} into chunks", "each", "Join the {main idea} into notes"]);
    expect(rb.data.routines[routineId].draft).toBeUndefined();
    expect(printNotation(rb.data, routineId).text).toBe(BOOK);

    // It runs: the first step is on, and nothing is asked for before it.
    const s = rb.startRoutine({ routineId });
    expect(s.ok).toBe(true);
  });

  it("is not saved while a problem blocks it, and Cancel drops the typed lines", async () => {
    const rb = await openPage();
    const { routineId } = rb.newRoutine({ words: "Peel" });
    rb.beginEdit({ routineId });
    rb.keepLines({ routineId, text: "For every banana:\n  Peel it" });
    expect(rb.saveDraft({ routineId })).toMatchObject({ ok: false, reason: "lines" });
    expect(rb.cancelDraft({ routineId }).ok).toBe(true);
    expect(rb.data.routines[routineId].draft).toBeUndefined();
    expect(readRoutine(rb.data, routineId).items).toEqual([]);
  });

  it("edits a saved routine in place: the unchanged steps keep their ids", async () => {
    const rb = await openPage();
    const { routineId } = rb.newRoutine({ words: "Read a book" });
    rb.beginEdit({ routineId });
    rb.keepLines({ routineId, text: BOOK });
    rb.saveDraft({ routineId });
    const ids = readRoutine(rb.data, routineId).items.map((i) => i.id);
    rb.beginEdit({ routineId });
    rb.keepLines({ routineId, text: BOOK.replace("Pick a {book}", "Choose a {book}") });
    expect(rb.saveDraft({ routineId }).ok).toBe(true);
    expect(readRoutine(rb.data, routineId).items.map((i) => i.id)).toEqual(ids);
    expect(printNotation(rb.data, routineId).text.split("\n")[0]).toBe("Choose a {book}");
  });
});

describe("a routine pasted in (an agent's answer)", () => {
  it("is made from its name and lines as a draft, kept through a reload, and Save writes it as it reads", async () => {
    const answer = ["Here you go:", "", "# Read a book", "", "1. Pick a {book}", "2. Break {book} into {chunks}", "3. **For every chunk:**", "   - Read the {chunk} and write its {main idea}", "4. Join the {main ideas} into {notes}", "", "Happy reading!"].join("\n");
    const { name, lines } = fromPasted(answer);
    expect(lines).toBe(BOOK);
    let rb = await openPage();
    const { routineId } = rb.newRoutine({ words: name });
    expect(rb.beginEdit({ routineId }).ok).toBe(true);
    expect(rb.keepLines({ routineId, text: lines }).ok).toBe(true);
    await rb.whenSaved();

    rb = await openPage();
    expect(rb.data.routines[routineId].words).toBe("Read a book");
    expect(rb.saveDraft({ routineId }).ok).toBe(true);
    expect(printNotation(rb.data, routineId).text).toBe(BOOK);
  });
});
