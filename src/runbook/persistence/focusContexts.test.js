// Focus's old database is read for the one-time import and never changed: not written, not upgraded, not created.
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { FOCUS_DB, FOCUS_STORE, readFocusContexts } from "./focusContexts";

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

/** Focus's database as Focus made it (version 1, one store keyed by id), holding `records`. */
function focusDbWith(records) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(FOCUS_DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(FOCUS_STORE, { keyPath: "id" });
    open.onsuccess = () => {
      const tx = open.result.transaction(FOCUS_STORE, "readwrite");
      for (const r of records) tx.objectStore(FOCUS_STORE).put(r);
      tx.oncomplete = () => {
        open.result.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}

describe("reading Focus's old database", () => {
  it("answers no contexts, and creates nothing, when there is none", async () => {
    expect(await readFocusContexts()).toEqual([]);
    expect((await indexedDB.databases()).map((d) => d.name)).not.toContain(FOCUS_DB);
  });

  it("reads every record as stored, and leaves the database as it was", async () => {
    const records = [{ id: 1, stack: [{ id: 2, title: "A" }], extra: { kept: true } }, { id: 3, stack: [] }];
    await focusDbWith(records);
    expect(await readFocusContexts()).toEqual(records);
    // Still there, at the same version, with the same records.
    expect((await indexedDB.databases()).find((d) => d.name === FOCUS_DB)?.version).toBe(1);
    expect(await readFocusContexts()).toEqual(records);
  });
});
