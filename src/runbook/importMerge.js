// ---------------------------------------------------------------------------
// Bringing a backup in beside what is here (roadmap Revision 48, slice 6).
//
// Until slice 6, Bring in replaced the runbook data with the backup's, as the
// runbook app's import did. Since slices 3 to 5 Focus's runs, the routine
// library, the requests between tools and the shelf all live in the same
// database, so a replacing import would wipe Mindstream's own work. Bring in
// now adds, and never removes:
//
//   - Each record of the backup (routines, runs, and the previous app's threads
//     and activities) whose id is not here is added.
//   - A record with an id that is here is kept as the newer of the two: the
//     higher `version` (a routine's Save bumps it), then the latest of its own
//     dates (every top-level field named …At or …Since, and a run's sittings).
//     When neither is newer, the one here is kept: it already matches.
//   - A named routine brought in whose name is taken here gets "(2)", "(3)"…,
//     as the Focus and workflow imports did.
//   - The starter routines: a starter here that was never used (no Save, no
//     draft, nothing refers to it) gives way to the backup's starter of the
//     same name, so a backup restored into a new profile does not leave every
//     starter twice.
//   - One run at a time: when a run here is the one the app is on, the runs
//     brought in lose their status (they are open, put down).
//   - Requests and the shelf here are never changed. A Mindstream backup also
//     carries its own (`mindstream.handoffs`, `.shelf`): those whose id is not
//     here are added, so an export brought into a new profile loses nothing.
//
// Pure: (here, incoming, wires) -> plan. Computing it writes nothing; the
// store puts `plan.data` and `plan.wire` in one write, with one Undo.
// ---------------------------------------------------------------------------
import { COLLECTIONS, DATA_VERSION } from "../engine/types";
import { routineNamed } from "../engine/run";
import { normalizeName } from "../engine/model";
import { emptyWire, readWire, WIRE_PARTS } from "./wire";

/** What a Mindstream backup adds beside the runbook app's format (`mindstream.version`). */
export const BACKUP_VERSION = 1;

const own = (records, id) => (records && Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);

/** The same content, whatever the key order at any depth (as the engine's import plan compares). */
const canonical = (r) =>
  JSON.stringify(r, (_k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v));
export const sameRecord = (a, b) => canonical(a) === canonical(b);

const time = (v) => {
  const t = typeof v === "string" ? Date.parse(v) : NaN;
  return Number.isNaN(t) ? -Infinity : t;
};

/** How new a record is: its version (1 when it has none), then the latest of its own dates. */
export function freshness(record) {
  let latest = -Infinity;
  for (const [k, v] of Object.entries(record ?? {})) if (/(At|Since)$/.test(k)) latest = Math.max(latest, time(v));
  if (Array.isArray(record?.sittings)) for (const s of record.sittings) latest = Math.max(latest, time(s?.to), time(s?.from));
  return { version: Number.isInteger(record?.version) && record.version > 0 ? record.version : 1, latest };
}

/** Whether `a` is strictly newer than `b`. */
export function isNewer(a, b) {
  const fa = freshness(a);
  const fb = freshness(b);
  return fa.version !== fb.version ? fa.version > fb.version : fa.latest > fb.latest;
}

/** A routine the lists show: named, not removed. */
const listed = (r) => !!r && r.named === true && !r.removedAt;

/** A name not taken by another listed routine: the words, else the words with (2), (3)… */
function freeName(data, words, but) {
  if (!routineNamed(data, words, but)) return words;
  for (let n = 2; ; n++) if (!routineNamed(data, `${words} (${n})`, but)) return `${words} (${n})`;
}

/** A starter routine here that was never used: no Save (version), no draft, not removed, and nothing else names its id. */
function unusedStarter(r, refs) {
  if (!listed(r) || r.starter !== true || (Number.isInteger(r.version) && r.version > 1) || r.draft) return false;
  const escaped = r.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (refs.match(new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`, "g")) ?? []).length <= 1;
}

/** The requests and shelf a Mindstream backup carries (`mindstream`), read as the database reads them; none otherwise. */
export function wireOfBackup(parsed) {
  const m = parsed?.mindstream;
  return m && typeof m === "object" ? readWire({ handoffs: m.handoffs, shelf: m.shelf }) : emptyWire();
}

const blank = () => ({ add: 0, newer: 0, same: 0, kept: 0 });

/**
 * What bringing `incoming` in beside `here` does. `wires`: `{ here, incoming }` (the shell's records). Answers
 * `{ data, wire, counts, renamed, starters (names), nothing }`: `data` and `wire` are `here`'s own objects when nothing changes
 * them, and every record not changed keeps its object. `counts` per kind (`routines`, listed ones only, `runs`, `earlier`
 * for the previous app's records, `handoffs`, `shelf`): `add` (not here), `newer` (the backup's copy is newer and takes
 * the place of the one here), `same` (already matches), `kept` (the copy here is newer and is kept).
 */
export function planMerge(here, incoming, wires = {}) {
  const counts = { routines: blank(), runs: blank(), earlier: blank(), handoffs: blank(), shelf: blank() };
  const renamed = [];
  const starters = [];
  const kindOf = (c, record) => (c === "runs" ? "runs" : c === "routines" ? (listed(record) ? "routines" : null) : "earlier");

  // Which records of the backup are taken, collection by collection.
  const taken = Object.fromEntries(COLLECTIONS.map((c) => [c, []]));
  for (const c of COLLECTIONS) {
    for (const [id, record] of Object.entries(incoming[c] ?? {})) {
      if (!record || typeof record !== "object" || record.id !== id) continue;
      const had = own(here[c], id);
      const kind = kindOf(c, record);
      const tally = (k) => kind && counts[kind][k]++;
      if (had === undefined) {
        taken[c].push(record);
        tally("add");
      } else if (sameRecord(had, record)) tally("same");
      else if (isNewer(record, had)) {
        taken[c].push(record);
        tally("newer");
      } else if (isNewer(had, record)) tally("kept");
      else tally("same");
    }
  }

  const hereWire = wires.here ?? emptyWire();
  const incomingWire = wires.incoming ?? emptyWire();
  const wireAdds = {};
  for (const part of WIRE_PARTS) {
    wireAdds[part] = {};
    for (const [id, record] of Object.entries(incomingWire[part] ?? {})) {
      if (own(hereWire[part], id) === undefined) {
        wireAdds[part][id] = record;
        counts[part].add++;
      } else counts[part].same++;
    }
  }

  const nothing = COLLECTIONS.every((c) => !taken[c].length) && WIRE_PARTS.every((p) => !Object.keys(wireAdds[p]).length);
  if (nothing) return { data: here, wire: hereWire, counts, renamed, starters, nothing: true };

  // The data with every taken record put in, collection by collection (copy-on-write).
  const data = { ...here, version: DATA_VERSION };
  for (const c of COLLECTIONS) {
    if (!taken[c].length) continue;
    data[c] = { ...here[c] };
    for (const record of taken[c]) data[c][record.id] = record;
  }

  // Starters: an unused one here gives way to the backup's of the same name.
  const routinesTaken = taken.routines.filter(listed).sort((a, b) => String(a.createdAt ?? "").localeCompare(String(b.createdAt ?? "")) || a.id.localeCompare(b.id));
  if (routinesTaken.some((r) => r.starter === true)) {
    // Every mention of an id anywhere here; a starter's own record mentions it once (its `id`).
    const refs = JSON.stringify([Object.values(here.runs), Object.values(here.routines), Object.values(hereWire.handoffs ?? {}), Object.values(hereWire.shelf ?? {})]);
    for (const r of routinesTaken) {
      if (r.starter !== true) continue;
      const name = normalizeName(r.words);
      const seed = Object.values(here.routines).find(
        (s) => s.id !== r.id && own(data.routines, s.id) === s && own(incoming.routines, s.id) === undefined && typeof s.words === "string" && normalizeName(s.words) === name && unusedStarter(s, refs),
      );
      if (seed) {
        delete data.routines[seed.id];
        starters.push(r.words);
      }
    }
  }

  // Names: a routine brought in whose name another listed routine has gets (2), (3)… (oldest first).
  for (const r of routinesTaken) {
    const words = freeName(data, r.words, r.id);
    if (words !== r.words) {
      data.routines[r.id] = { ...r, words };
      renamed.push({ from: r.words, to: words });
    }
  }

  // One run at a time: a run here with a status stays the one the app is on.
  const hereOn = Object.values(here.runs).some((r) => r?.status && !r.endedAt && own(data.runs, r.id) === r);
  if (hereOn) {
    for (const r of taken.runs) {
      if (r.status && own(data.runs, r.id) === r) {
        const { status: _s, ...rest } = r;
        data.runs[r.id] = rest;
      }
    }
  }

  let wire = hereWire;
  for (const part of WIRE_PARTS) if (Object.keys(wireAdds[part]).length) wire = { ...wire, [part]: { ...wire[part], ...wireAdds[part] } };

  return { data, wire, counts, renamed, starters, nothing: false };
}

// ── the preview's words ──

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const list = (parts) => (parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts.join(""));
const NOUNS = {
  routines: ["routine", "routines"],
  runs: ["run", "runs"],
  earlier: ["item from the previous app", "items from the previous app"],
  handoffs: ["request between tools", "requests between tools"],
  shelf: ["shelf item", "shelf items"],
};
const KINDS = Object.keys(NOUNS);
const phrase = (counts, k) => list(KINDS.filter((kind) => counts[kind][k] > 0).map((kind) => count(counts[kind][k], ...NOUNS[kind])));

/** What a backup holds, in words: "This backup has 3 routines, 12 runs and 8 items from the previous app." */
export function backupHolds(incoming, incomingWire = emptyWire()) {
  const n = {
    routines: Object.values(incoming.routines ?? {}).filter(listed).length,
    runs: Object.keys(incoming.runs ?? {}).length,
    earlier: Object.keys(incoming.threads ?? {}).length + Object.keys(incoming.activities ?? {}).length,
    handoffs: Object.keys(incomingWire.handoffs ?? {}).length,
    shelf: Object.keys(incomingWire.shelf ?? {}).length,
  };
  const parts = KINDS.filter((k) => n[k] > 0).map((k) => count(n[k], ...NOUNS[k]));
  return parts.length ? `This backup has ${list(parts)}.` : "This backup is empty.";
}

/**
 * The preview, line by line: what is added, what is renamed (each name), what the backup's newer copy changes, what
 * already matches, and that nothing here is removed. `{ adds, renamed: [{ from, to }], updates, matches, starters, keeps }`.
 */
export function mergeLines(plan) {
  const { counts } = plan;
  const adds = phrase(counts, "add");
  const updates = phrase(counts, "newer");
  const same = phrase(counts, "same");
  const kept = phrase(counts, "kept");
  return {
    adds: plan.nothing ? "Nothing to bring in: everything in it is already here." : adds ? `Adds ${adds}.` : "Adds nothing new.",
    renamed: plan.renamed,
    updates: updates ? `Updates ${updates} to the backup’s newer copy.` : "",
    matches: [same && `${same} already here`, kept && `${kept} newer here, kept as they are`].filter(Boolean).join("; ").replace(/^./, (c) => c.toUpperCase()).replace(/(.)$/, "$1."),
    starters: !plan.starters.length
      ? ""
      : plan.starters.length === 1
        ? `The backup’s starter routine “${plan.starters[0]}” takes the place of the unused one here.`
        : `The backup’s ${plan.starters.length} starter routines (${list(plan.starters.map((w) => `“${w}”`))}) take the place of the unused ones here.`,
    keeps: "Nothing here is removed. Requests and the shelf here are left as they are.",
  };
}
