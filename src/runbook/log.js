// ---------------------------------------------------------------------------
// Log (roadmap Revision 94, Miguel): a routine you keep picking up builds a set
// of structured entries. Each finished run of a routine adds an entry whose
// parts are what the routine gives; a run that goes through a list (a for each
// at the top of the routine) adds one entry per item, headed by the item.
//
// Pure: read from the record an ended run keeps (`run.record`, engine B-20),
// never written. The log is a view on the runbook's runs; it owns no data.
// ---------------------------------------------------------------------------
import { eachGives, givenIn, isRef, readRoutine } from "../engine/run";
import { readRecord } from "../engine/record";
import { joinItems, nameKey } from "../engine/values";

/** The for each block at the top of a routine, if it has one (the first). */
function topEach(data, routine) {
  for (const i of routine.items) {
    if (!isRef(i)) continue;
    const s = readRoutine(data, i.ref);
    if (s?.each && !s.named) return s;
  }
  return undefined;
}

/** The parts of an entry: the routine's declared gives, else every name it gives, in its order. */
function partsOf(data, routine, block) {
  if (block) return eachGives(data, undefined, block.id);
  if (routine.sig?.gives?.length) return [...routine.sig.gives];
  return [...givenIn(data, undefined, routine.id).values()];
}

const when = (v) => v.changedAt ?? v.at;

/** One entry: for each part, the last words given for it among `values` (blank when none). */
function entryOf(names, values) {
  const last = new Map();
  for (const v of values) {
    const k = nameKey(v.name);
    const had = last.get(k);
    if (!had || when(v) >= when(had)) last.set(k, v);
  }
  return names.map((name) => {
    const v = last.get(nameKey(name));
    return { name, text: v ? joinItems(v.items) : "" };
  });
}
const given = (parts) => parts.some((p) => p.text.trim());

/**
 * The log of one routine: `{ routineId, words, parts, entries }`, or null when the routine is not there.
 * `entries`, newest first: `{ key, runId, at, item?, parts: [{ name, text }] }`. A run that is still open,
 * or that gave none of the parts, adds nothing.
 */
export function logOf(data, routineId) {
  const routine = readRoutine(data, routineId);
  if (!routine) return null;
  const block = topEach(data, routine);
  const parts = partsOf(data, routine, block);
  const runs = Object.values(data.runs ?? {})
    .filter((r) => r && r.routineId === routineId && typeof r.endedAt === "string")
    .sort((a, b) => (a.endedAt < b.endedAt ? 1 : a.endedAt > b.endedAt ? -1 : a.id < b.id ? 1 : -1));
  const entries = [];
  for (const run of runs) {
    const values = readRecord(run)?.values ?? [];
    if (!block) {
      const p = entryOf(parts, values);
      if (given(p)) entries.push({ key: run.id, runId: run.id, at: run.endedAt, parts: p });
      continue;
    }
    // One entry per item of the list the block went through, in the list's order.
    const items = new Map();
    for (const v of values) {
      const f = v.trail.find((t) => t?.seq === block.id && typeof t.each === "number");
      if (!f) continue;
      if (!items.has(f.each)) items.set(f.each, { text: f.eachText ?? "", values: [] });
      items.get(f.each).values.push(v);
    }
    for (const [each, it] of [...items.entries()].sort((a, b) => a[0] - b[0])) {
      const p = entryOf(parts, it.values);
      if (given(p)) entries.push({ key: `${run.id}:${each}`, runId: run.id, at: run.endedAt, item: it.text, parts: p });
    }
  }
  return { routineId, words: routine.words, parts, entries };
}
