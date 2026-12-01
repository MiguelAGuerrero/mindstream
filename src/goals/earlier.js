// ---------------------------------------------------------------------------
// Goals: earlier outputs, offered by type (docs/goals-design.md §7).
//
// Every run keeps a record of each value given (engine record.ts). A step that
// takes a type is offered what earlier runs gave under that name, newest first,
// with where it came from: relevance by interface, not by topic. Read only. Pure.
// ---------------------------------------------------------------------------
import { readRecord } from "../engine/record";
import { readRoutine } from "../engine/run";
import { nameKey } from "../engine/values";

const own = (records, id) => (records && Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);

/**
 * What earlier runs gave under `name` (a type, or a type and qualifier), newest first: each with its words (items),
 * the run and the routine it came from, the routine's name, and when. Values given more than once at the same step
 * of the same run count once (the latest). `exceptRun`: the run asking, left out. `limit`: at most this many.
 */
export function earlierOutputs(data, name, { exceptRun, limit = 10 } = {}) {
  const key = nameKey(String(name ?? ""));
  if (!key || !data?.runs) return [];
  const out = [];
  for (const runId of Object.keys(data.runs)) {
    if (runId === exceptRun) continue;
    const raw = own(data.runs, runId);
    const record = readRecord(raw);
    if (!record) continue;
    const latest = new Map();
    for (const v of record.values) {
      if (nameKey(v.name) !== key || !v.items.length) continue;
      const at = v.changedAt ?? v.at;
      const k = `${v.seq}|${v.item}`;
      if (!latest.has(k) || latest.get(k).at < at) latest.set(k, { ...v, at });
    }
    const routineId = raw.routineId;
    const words = readRoutine(data, routineId)?.words ?? "";
    for (const v of latest.values()) out.push({ name: v.name, items: [...v.items], runId, routineId, from: words, at: v.at });
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, Math.max(0, limit));
}
