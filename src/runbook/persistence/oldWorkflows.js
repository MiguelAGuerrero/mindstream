// ---------------------------------------------------------------------------
// The workflow library's old database, read once for the import (slice 4):
// `mindstream_workflows`, store `workflowsV1`. Read only. Nothing here writes to
// it, upgrades it or deletes it; it stays exactly as the library left it.
//
// As with Focus's (focusContexts.js), it is opened without a version, so an
// existing database is opened as it is; when there is none, the upgrade that
// would create it is aborted, so nothing is created, and the answer is "no
// workflows".
//
// The library also kept a flag in localStorage, `mindstream.workflows.seeded`:
// its starters were seeded once. It is only read.
// ---------------------------------------------------------------------------
export const WORKFLOWS_DB = "mindstream_workflows";
export const WORKFLOWS_STORE = "workflowsV1";
export const SEEDED_KEY = "mindstream.workflows.seeded";

/** Every workflow the library kept, as stored (raw), or [] when it has none. */
export function readOldWorkflows() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return resolve([]);
    let created = false;
    const request = indexedDB.open(WORKFLOWS_DB);
    request.onupgradeneeded = (event) => {
      if ((event.oldVersion ?? 0) === 0) {
        created = true;
        request.transaction?.abort();
      }
    };
    request.onerror = () => (created ? resolve([]) : reject(request.error ?? new Error("Could not open the workflows database.")));
    request.onblocked = () => resolve([]);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(WORKFLOWS_STORE)) {
        db.close();
        return resolve([]);
      }
      const tx = db.transaction(WORKFLOWS_STORE, "readonly");
      const all = tx.objectStore(WORKFLOWS_STORE).getAll();
      all.onsuccess = () => resolve(Array.isArray(all.result) ? all.result : []);
      all.onerror = () => reject(all.error ?? new Error("Could not read the workflows."));
      tx.oncomplete = () => db.close();
    };
  });
}

/** Whether the library had seeded its starter workflows once (so they are not brought back after being deleted). */
export function wasSeeded() {
  try {
    return globalThis.localStorage?.getItem(SEEDED_KEY) === "1";
  } catch {
    return false;
  }
}
