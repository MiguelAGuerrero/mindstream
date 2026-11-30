// ---------------------------------------------------------------------------
// The runbook database (roadmap Revision 43, slice 2): routines, runs, and the
// runbook app's retired records (threads, activities), one object store per
// collection of the engine's `Data`, keyed by the record's id.
//
// Its own database, like Focus's and Workflows': opening it needs no version
// coordination with the others, and Mindstream does no IndexedDB migrations, so
// `mindstream_local`, `mindstream_focus` and `mindstream_workflows` are never
// opened here.
//
// Records are stored whole (a JSON copy: every field kept, unknown ones too, and
// undefined fields left out as JSON leaves them). Nothing is read through a
// normalizer: the engine's tolerant readers do that, and a record this version
// cannot read is kept exactly as it was.
//
// A write is one `DataChanges` (the engine's `diffData`) in ONE readwrite
// transaction over the four stores: all of it lands, or none of it.
// ---------------------------------------------------------------------------
import { COLLECTIONS, emptyData } from "../../engine/types";
import { deletesOf, upsertsOf } from "../../engine/diff";

export const DB_NAME = "mindstream_runbook";
export const DB_VERSION = 1;
/** One object store per collection, named as the collection. */
export const STORES = [...COLLECTIONS];

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this environment."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of STORES) {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

/** Runs `body(tx)` in one transaction over every store; resolves when it commits. */
async function inTransaction(mode, body) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORES, mode);
      let out;
      tx.oncomplete = () => resolve(out);
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted."));
      tx.onerror = () => {}; // reported by onabort
      try {
        out = body(tx);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}

/** Own keys only: an id like "constructor" is an id, not Object.prototype's. */
function put(records, record) {
  if (record && typeof record === "object" && typeof record.id === "string" && record.id && record.id !== "__proto__") {
    Object.defineProperty(records, record.id, { value: record, enumerable: true, writable: true, configurable: true });
  }
}

/** Everything stored, as the engine's `Data` (empty collections when nothing is). */
export async function loadData() {
  const data = emptyData();
  await inTransaction("readonly", (tx) => {
    for (const c of STORES) {
      const request = tx.objectStore(c).getAll();
      request.onsuccess = () => {
        for (const record of request.result ?? []) put(data[c], record);
      };
    }
  });
  return data;
}

/** A record as stored: whole, as JSON (Vue proxies, if any slipped in, and undefined fields go). */
const plain = (record) => JSON.parse(JSON.stringify(record));

/** Applies one `DataChanges` in one transaction. Resolves when it has committed; rejects (nothing written) otherwise. */
export function writeChanges(changes) {
  return inTransaction("readwrite", (tx) => {
    for (const c of STORES) {
      const store = tx.objectStore(c);
      for (const record of upsertsOf(changes, c)) store.put(plain(record));
      for (const id of deletesOf(changes, c)) store.delete(id);
    }
  });
}

/** Test helper: removes the whole database. */
export function deleteDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return resolve();
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => resolve();
  });
}
