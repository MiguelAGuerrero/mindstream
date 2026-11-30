// ---------------------------------------------------------------------------
// The shell's records in the runbook database (slice 5): the requests between
// tools (`handoffs`) and the shelf (`shelf`), each keyed by id. Pure helpers;
// the runbook store holds them (`wire`, a shallowRef replaced whole, like its
// data) and saves them in the same transaction as the data.
//
//   wire = { handoffs: { [id]: request }, shelf: { [id]: item } }
//
// Copy-on-write, as the engine's data: a change makes a new wire that shares
// every record it did not change, so what changed is an identity check.
//
// Until slice 5 both lived in localStorage (`mindstream.handoffs.v1`,
// `mindstream.shelf`). `legacyWire` reads those once; the keys are left as
// they were, and a `meta` record says the move was made.
// ---------------------------------------------------------------------------
import { normalizeHandoffRecord } from "../handoff/handoffModel.js";
import { normalizeShelf } from "../shelf/shelf.js";

export const WIRE_PARTS = Object.freeze(["handoffs", "shelf"]);
/** The localStorage keys the shell used before slice 5 (read once, never written or removed). */
export const LEGACY_KEYS = Object.freeze({ handoffs: "mindstream.handoffs.v1", shelf: "mindstream.shelf" });
/** At most this many requests are kept; past it, the oldest answered ones go. */
export const MAX_HANDOFFS = 500;

const own = (records, id) => (records && Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);

export function emptyWire() {
  return { handoffs: {}, shelf: {} };
}

/** A wire as read: both parts present, records keyed by their own id. */
export function readWire(raw) {
  const out = emptyWire();
  for (const part of WIRE_PARTS) {
    const records = raw?.[part];
    if (!records || typeof records !== "object") continue;
    for (const [id, record] of Object.entries(records)) {
      if (record && typeof record === "object" && record.id === id) out[part][id] = record;
    }
  }
  return out;
}

/** The requests, oldest first (by when they were made, then by id). */
export function handoffList(wire) {
  return Object.values(wire?.handoffs ?? {}).sort(
    (a, b) => String(a.createdAt ?? "").localeCompare(String(b.createdAt ?? "")) || String(a.id).localeCompare(String(b.id)),
  );
}

/** The shelf's items, newest first. */
export function shelfList(wire) {
  return Object.values(wire?.shelf ?? {}).sort(
    (a, b) => String(b.at ?? "").localeCompare(String(a.at ?? "")) || String(b.id).localeCompare(String(a.id)),
  );
}

/** The wire with these records put (by id) or removed (`null`) in one part. Same wire when nothing changes. */
export function withRecords(wire, part, changes) {
  let next = null;
  for (const [id, record] of Object.entries(changes)) {
    const had = own(wire[part], id);
    if (record === had || (record == null && had === undefined)) continue;
    next ??= { ...wire[part] };
    if (record == null) delete next[id];
    else next[id] = record;
  }
  return next ? { ...wire, [part]: next } : wire;
}

/** What to write to go from `before` to `after`: per part, the records to put and the ids to delete. */
export function diffWire(before, after) {
  const out = {};
  for (const part of WIRE_PARTS) {
    const a = before?.[part] ?? {};
    const b = after?.[part] ?? {};
    const put = [];
    const del = [];
    for (const [id, record] of Object.entries(b)) if (own(a, id) !== record) put.push(record);
    for (const id of Object.keys(a)) if (own(b, id) === undefined) del.push(id);
    if (put.length || del.length) out[part] = { put, del };
  }
  return out;
}

export const isEmptyWireDiff = (diff) => !Object.keys(diff ?? {}).length;

/** What Undo needs to take a change back: each changed record as it was before (`null`: it was not there). */
export function wireUndo(before, after) {
  if (before === after) return null;
  const out = {};
  for (const part of WIRE_PARTS) {
    const a = before?.[part] ?? {};
    const b = after?.[part] ?? {};
    if (a === b) continue;
    const back = {};
    for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (own(a, id) !== own(b, id)) back[id] = own(a, id) ?? null;
    }
    if (Object.keys(back).length) out[part] = back;
  }
  return Object.keys(out).length ? out : null;
}

/** Undo taken: each record the change touched put back as it was. */
export function applyWireUndo(wire, undo) {
  let next = wire;
  for (const part of WIRE_PARTS) if (undo?.[part]) next = withRecords(next, part, undo[part]);
  return next;
}

/**
 * What another tab saved (`loaded`), with this tab's changes not yet saved (from `saved` to `local`) on top. Records
 * whose value is the same keep this tab's objects, so nothing re-renders for them.
 */
export function rebaseWire(saved, local, loaded) {
  const mine = diffWire(saved, local);
  const base = readWire(loaded);
  let next = emptyWire();
  for (const part of WIRE_PARTS) {
    for (const [id, record] of Object.entries(base[part])) {
      const here = own(local[part], id);
      next[part][id] = here !== undefined && JSON.stringify(here) === JSON.stringify(record) ? here : record;
    }
  }
  for (const part of WIRE_PARTS) {
    for (const record of mine[part]?.put ?? []) next = withRecords(next, part, { [record.id]: record });
    for (const id of mine[part]?.del ?? []) next = withRecords(next, part, { [id]: null });
  }
  const same = WIRE_PARTS.every((part) => {
    const a = Object.keys(local[part] ?? {});
    const b = Object.keys(next[part]);
    return a.length === b.length && b.every((id) => own(local[part], id) === next[part][id]);
  });
  return { wire: same ? local : next, saved: base, changed: !same };
}

/** Past MAX_HANDOFFS, the oldest answered (or one-way, taken) requests go. Same wire when under it. */
export function trimHandoffs(wire, max = MAX_HANDOFFS) {
  const list = handoffList(wire);
  if (list.length <= max) return wire;
  const settled = list.filter((h) => h.reply || (h.oneWay && h.consumedAt));
  const drop = {};
  for (const h of settled.slice(0, list.length - max)) drop[h.id] = null;
  return withRecords(wire, "handoffs", drop);
}

function parse(raw) {
  try {
    return typeof raw === "string" && raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * The shell's records as localStorage held them before slice 5 (`getItem` reads a key), as a wire: each request read
 * through the handoff model (records written before the §4.2 shape converted, malformed ones left out), each shelf
 * item through the shelf's own reader. `{ wire, found: { handoffs, shelf } }`; nothing is written.
 */
export function legacyWire(getItem) {
  const read = (key) => {
    try {
      return getItem(key);
    } catch {
      return null;
    }
  };
  const blob = parse(read(LEGACY_KEYS.handoffs));
  const rawHandoffs = blob && blob.schemaVersion === 1 && Array.isArray(blob.handoffs) ? blob.handoffs : [];
  const rawShelf = parse(read(LEGACY_KEYS.shelf));
  const wire = emptyWire();
  for (const record of rawHandoffs) {
    const h = normalizeHandoffRecord(record);
    if (h && own(wire.handoffs, h.id) === undefined) wire.handoffs[h.id] = h;
  }
  for (const item of normalizeShelf(rawShelf)) if (own(wire.shelf, item.id) === undefined) wire.shelf[item.id] = item;
  return { wire, found: { handoffs: rawHandoffs.length, shelf: Array.isArray(rawShelf) ? rawShelf.length : 0 } };
}

/** The legacy records brought into `wire`, never over a record already here with the same id. */
export function mergeLegacy(wire, legacy) {
  let next = wire;
  for (const part of WIRE_PARTS) {
    const add = {};
    for (const [id, record] of Object.entries(legacy?.[part] ?? {})) if (own(next[part], id) === undefined) add[id] = record;
    next = withRecords(next, part, add);
  }
  return next;
}
