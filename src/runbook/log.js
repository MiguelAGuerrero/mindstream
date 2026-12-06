// ---------------------------------------------------------------------------
// Log (roadmap Revision 94, Miguel): a routine you keep picking up builds a set
// of structured entries. Each finished run of a routine adds an entry whose
// parts are what the routine gives; a run that goes through a list (a for each
// at the top of the routine) adds one entry per item, headed by the item.
//
// Pure: read from the record an ended run keeps (`run.record`, engine B-20),
// never written. The log is a view on the runbook's runs; it owns no data.
// ---------------------------------------------------------------------------
import { eachGives, givenIn, isRef, outOf, place, readRoutine, readRun } from "../engine/run";
import { readRecord } from "../engine/record";
import { joinItems, nameKey, suggestName, wordsWith } from "../engine/values";
import { writingOnly } from "./callable";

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
 * `entries`, newest first: `{ key, runId, each?, at, item?, parts: [{ name, text }] }` (`each`: the item's place in the list). A run that is still open,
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
      if (given(p)) entries.push({ key: `${run.id}:${each}`, runId: run.id, each, at: run.endedAt, item: it.text, parts: p });
    }
  }
  return { routineId, words: routine.words, parts, entries };
}

/**
 * Every log there is (Revision 95: Log's own page): each named routine that has an entry, the newest entry first,
 * `{ routineId, words, count, at, line }`, where `line` is the newest entry said in a line.
 */
export function logList(data) {
  const out = [];
  for (const id of Object.keys(data.routines ?? {})) {
    const r = readRoutine(data, id);
    if (!r || !r.named || r.removedAt || r.task || r.ownedBy) continue;
    const log = logOf(data, id);
    if (!log?.entries.length) continue;
    const e = log.entries[0];
    const line = [e.item, ...e.parts.map((p) => p.text)].filter((t) => t && t.trim()).map((t) => t.replace(/\s+/g, " ").trim()).join(" · ");
    out.push({ routineId: id, words: r.words, count: log.entries.length, at: e.at, line });
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.words.localeCompare(b.words)));
}

/**
 * Corrects one part of an entry (Revision 95, Miguel: "a standard edit operation"): the words given for `name` in the
 * ended run `runId` (in its item `each`, for a run that went through a list) become `text`, in the run's kept record.
 * A part left blank is filled. The same data back when nothing changes, the run is open or gone, or its record cannot
 * be written by this version.
 */
export function correctEntry(data, { runId, each, name, text }, now) {
  const run = data.runs?.[runId];
  if (!run || typeof run.endedAt !== "string" || typeof text !== "string") return data;
  const rec = readRecord(run);
  const routine = readRoutine(data, run.routineId);
  if (!rec || !routine) return data;
  const block = topEach(data, routine);
  if (block && typeof each !== "number") return data;
  const frameOf = (v) => (block ? v.trail.find((t) => t?.seq === block.id && t.each === each) : true);
  const key = nameKey(name);
  let at = -1;
  rec.values.forEach((v, i) => {
    if (nameKey(v.name) === key && frameOf(v) && (at < 0 || when(v) >= when(rec.values[at]))) at = i;
  });
  const had = at >= 0 ? rec.values[at] : undefined;
  if (had && joinItems(had.items) === text) return data;
  if (!had && !text.trim()) return data;
  const items = had && had.items.length > 1 ? text.split("\n").map((l) => l.trim()).filter(Boolean) : text.trim() ? [text] : [];
  let values;
  if (had) values = rec.values.map((v, i) => (i === at ? { ...v, items, changedAt: now } : v));
  else {
    const sibling = block ? rec.values.find((v) => frameOf(v)) : undefined;
    const trail = sibling ? sibling.trail : block ? [{ seq: routine.id, at: null, round: 0 }, { seq: block.id, at: null, round: 0, each }] : [];
    values = [...rec.values, { name, items, seq: block ? block.id : routine.id, item: "", at: now, trail }];
  }
  return { ...data, runs: { ...data.runs, [runId]: { ...run, record: { ...run.record, values } } } };
}

// ── an entry written as a page (Revision 96) ──
// A routine that is writing from start to finish (every row a step that produces words) is written as a document: each
// step a heading with its answer under it, the next step showing once the one before is done. Every step keeps what
// was written at it: a step that gives nothing is given a name from its words before the entry starts.

/** Whether a routine's entries are written as a page (writing only), rather than run in Focus. */
export const writtenAsPage = (data, routineId) => writingOnly(data, routineId);

/**
 * The steps of a writing-only routine that give nothing, each with the name it would give: `[{ item, name }]`. A name is
 * taken from the step's words ("Gather the sources" → "sources"); one already given in the routine, or empty, becomes
 * "answer 2", "answer 3"… so no two steps give the same name. Empty for any other routine.
 */
export function unnamedSteps(data, routineId) {
  if (!writingOnly(data, routineId)) return [];
  const items = readRoutine(data, routineId).items;
  const taken = new Set(items.map((i) => outOf(i)).filter(Boolean).map(nameKey));
  const out = [];
  let n = 1;
  for (const i of items) {
    if (outOf(i)) continue;
    let name = suggestName(i.text);
    while (!name || taken.has(nameKey(name))) name = `answer ${++n}`;
    taken.add(nameKey(name));
    out.push({ item: i.id, name });
  }
  return out;
}

/** The last words given at each step, by step: from the run's values while open, from its kept record once ended. */
function answersByStep(data, run) {
  const values = typeof run.endedAt === "string" ? (readRecord(data.runs?.[run.id])?.values ?? []) : Array.isArray(run.values) ? run.values : [];
  const last = new Map();
  for (const v of values) {
    if (!v || typeof v.item !== "string") continue;
    const had = last.get(v.item);
    if (!had || when(v) >= when(had)) last.set(v.item, v);
  }
  return last;
}

/**
 * An entry as a page: `{ runId, routineId, words, ended, total, steps: [{ item, words, name, text, current }] }`, or null when
 * the run or its routine is gone, or the routine is not writing only. An open run shows the steps up to the one it is
 * on (`current`); an ended one shows them all. A step's words read the names in them as what was given for them.
 */
export function entryPage(data, runId) {
  const run = readRun(data, runId);
  if (!run) return null;
  const routine = readRoutine(data, run.routineId);
  if (!routine || !writingOnly(data, run.routineId)) return null;
  const ended = typeof run.endedAt === "string";
  const at = ended ? undefined : place(data, run);
  if (!ended && (!at || at.frames.length !== 1)) return null;
  const upTo = ended ? routine.items.length - 1 : Math.max(0, routine.items.findIndex((i) => i.id === at.item?.id));
  const answers = answersByStep(data, run);
  const byName = new Map();
  for (const v of answers.values()) byName.set(nameKey(v.name), joinItems(v.items));
  const steps = routine.items.slice(0, upTo + 1).map((i, k) => {
    const v = answers.get(i.id);
    const name = outOf(i);
    return {
      item: i.id,
      words: wordsWith(i.text, (nm, key) => byName.get(key) || nm),
      ...(name && { name }),
      text: v && (!name || nameKey(v.name) === nameKey(name)) ? joinItems(v.items) : "",
      current: !ended && k === upTo,
    };
  });
  return { runId, routineId: routine.id, words: routine.words, ended, total: routine.items.length, steps };
}
