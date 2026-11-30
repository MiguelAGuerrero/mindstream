// ---------------------------------------------------------------------------
// Focus's old database, read once for the import (slice 3): `mindstream_focus`,
// store `focusContextsV1`. Read only. Nothing here writes to it, upgrades it or
// deletes it; it stays exactly as Focus left it.
//
// It is opened without a version, so an existing database is opened as it is.
// When there is none (a person who never used Focus), opening would create an
// empty one: the upgrade is aborted instead, so nothing is created, and the
// answer is "no contexts".
// ---------------------------------------------------------------------------
export const FOCUS_DB = "mindstream_focus";
export const FOCUS_STORE = "focusContextsV1";

/** Every record Focus kept, as stored (raw), or [] when it has none. */
export function readFocusContexts() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return resolve([]);
    let created = false;
    const request = indexedDB.open(FOCUS_DB);
    request.onupgradeneeded = (event) => {
      // Only a database that did not exist upgrades from version 0: leave it uncreated.
      if ((event.oldVersion ?? 0) === 0) {
        created = true;
        request.transaction?.abort();
      }
    };
    request.onerror = () => (created ? resolve([]) : reject(request.error ?? new Error("Could not open Focus's database.")));
    request.onblocked = () => resolve([]);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FOCUS_STORE)) {
        db.close();
        return resolve([]);
      }
      const tx = db.transaction(FOCUS_STORE, "readonly");
      const all = tx.objectStore(FOCUS_STORE).getAll();
      all.onsuccess = () => resolve(Array.isArray(all.result) ? all.result : []);
      all.onerror = () => reject(all.error ?? new Error("Could not read Focus's contexts."));
      tx.oncomplete = () => db.close();
    };
  });
}
