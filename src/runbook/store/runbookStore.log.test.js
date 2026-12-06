// Log's Add an entry for a routine written as a page (roadmap Revision 96), through the store over a real
// (fake-indexeddb) database: every step is made to give something before the entry starts, the routine's open run is
// resumed rather than a second one started, and what is written at each step is the entry's part once it is done.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useRunbookStore } from "./runbookStore";
import { entryPage, logOf } from "../log";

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

/** Research and synthesize, as the person's older routine had it: no step says what it gives. */
function research(rb) {
  const made = rb.newRoutine({ words: "Research and synthesize" });
  for (const text of ["Gather the sources", "Gather the threads"]) rb.editRoutine({ routineId: made.routineId, edit: { kind: "addStep", text } });
  return made.routineId;
}

describe("Add an entry, written as a page", () => {
  it("names what each step gives, starts the run, and resumes that run rather than starting another", async () => {
    const rb = await openPage();
    const id = research(rb);
    const first = rb.startEntry({ routineId: id });
    expect(first).toMatchObject({ ok: true, named: 2 });
    expect(rb.data.routines[id].items.map((i) => i.out)).toEqual(["sources", "threads"]);
    const again = rb.startEntry({ routineId: id });
    expect(again).toMatchObject({ ok: true, runId: first.runId, named: 0 });
    expect(Object.values(rb.data.runs).filter((r) => r.routineId === id && !r.endedAt)).toHaveLength(1);
  });

  it("keeps what was written at each step as the entry's parts, also after a reload", async () => {
    let rb = await openPage();
    const id = research(rb);
    const { runId } = rb.startEntry({ routineId: id });
    const at = () => entryPage(rb.data, runId).steps.find((s) => s.current);
    expect(rb.typeValue({ runId, item: at().item, name: at().name, text: "Two papers\n\nA talk" }).ok).toBe(true);
    expect(rb.nextStep({ runId }).ok).toBe(true);
    rb = await openPage();
    expect(entryPage(rb.data, runId).steps.map((s) => [s.text, s.current])).toEqual([
      ["Two papers\n\nA talk", false],
      ["", true],
    ]);
    expect(rb.typeValue({ runId, item: at().item, name: at().name, text: "They agree on scope" }).ok).toBe(true);
    expect(rb.nextStep({ runId }).ok).toBe(true);
    expect(rb.data.runs[runId].endedAt).toBeTruthy();
    expect(logOf(rb.data, id).entries[0].parts).toEqual([
      { name: "sources", text: "Two papers\n\nA talk" },
      { name: "threads", text: "They agree on scope" },
    ]);
  });

  it("is refused for a routine that is not there", async () => {
    const rb = await openPage();
    expect(rb.startEntry({ routineId: "nope" }).ok).toBe(false);
  });
});
