// The library's old database is read for the one-time import and never changed: not written, not upgraded, not created.
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { readOldWorkflows, SEEDED_KEY, wasSeeded, WORKFLOWS_DB, WORKFLOWS_STORE } from "./oldWorkflows";

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

function libraryDbWith(records) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(WORKFLOWS_DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(WORKFLOWS_STORE, { keyPath: "id" });
    open.onsuccess = () => {
      const tx = open.result.transaction(WORKFLOWS_STORE, "readwrite");
      for (const r of records) tx.objectStore(WORKFLOWS_STORE).put(r);
      tx.oncomplete = () => {
        open.result.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}

describe("reading the library's old database", () => {
  it("answers no workflows, and creates nothing, when there is none", async () => {
    expect(await readOldWorkflows()).toEqual([]);
    expect((await indexedDB.databases()).map((d) => d.name)).not.toContain(WORKFLOWS_DB);
  });

  it("reads every record as stored, and leaves the database as it was", async () => {
    const records = [{ id: "wf:1", label: "A", steps: [{ prompt: "x", expects: "call" }], extra: { kept: true } }];
    await libraryDbWith(records);
    expect(await readOldWorkflows()).toEqual(records);
    expect((await indexedDB.databases()).find((d) => d.name === WORKFLOWS_DB)?.version).toBe(1);
    expect(await readOldWorkflows()).toEqual(records);
  });

  it("reads the seeded flag, and only reads it", () => {
    const map = new Map();
    globalThis.localStorage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
    expect(wasSeeded()).toBe(false);
    map.set(SEEDED_KEY, "1");
    expect(wasSeeded()).toBe(true);
    expect([...map.keys()]).toEqual([SEEDED_KEY]);
  });
});
