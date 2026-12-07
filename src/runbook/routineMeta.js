// ---------------------------------------------------------------------------
// What a routine keeps beyond the engine's own fields (slice 4 of the runbook
// merge: workflows become routines). Pure: (data, …) -> data, copy-on-write.
//
// A workflow's concepts that carry meaning are kept as fields the engine stores
// and does not read (it keeps unknown fields whole):
//
//   on the routine   gap       the "gap" line: the situation it closes
//                    version   bumped by every Save that changed it (1 when absent)
//                    workflow  { id, uses, createdAt, updatedAt } of the workflow it
//                              was brought in from (never written otherwise)
//   on a step        produces  "action" when doing it means doing something
//                              (absent: it produces text, what ThinkPad takes)
//                    expects   "decide" (or "call", written before Revision 45): a
//                    options   decision — a step that gives a value, finished by
//                              choosing one of its options
//                    said      the sentence the step was written as in Lines
//                              (Revision 100, notation.js): { line, words, out }
//                              ({ line, item, list } on a For each's row)
//
// The label is the routine's own name (`words`).
//
// While a routine is being edited (an engine draft: Edit, then Save or Cancel),
// changes to these go into the draft too, as `draft.meta` beside the engine's
// log ({ gap?, lines?, items?: { [itemId]: { produces?, options?, said? } } }),
// `lines` the text being typed in Lines (Revision 100) until Save writes it, so Cancel drops
// them and Save applies them in the same write. The engine keeps a draft's other
// fields as they are; an item made in the draft keeps its id when Save replays it.
// ---------------------------------------------------------------------------
import { draftOf } from "../engine/draft";
import { readRoutine, outOf } from "../engine/run";
import { namesIn, nameKey } from "../engine/values";
import { GIVEN, cleanOptions, cleanSteps, DECIDE, isDecision } from "../handoff/steps.js";

const own = (records, id) => (records && Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);
const MAX_GAP = 280;
export const tidyGap = (v) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, MAX_GAP) : "");

/** The routine's gap line as saved ('' when none). */
export const savedGap = (data, routineId) => tidyGap(own(data.routines, routineId)?.gap);

/** The routine's version as saved (1 when it has none). */
export function versionOf(data, routineId) {
  const v = own(data.routines, routineId)?.version;
  return Number.isInteger(v) && v > 0 ? v : 1;
}

/** The opaque tag a reply carries for this routine: which one, which version (as a workflow's did). */
export const routineTag = (data, routineId) => (own(data.routines, routineId) ? `rt:${routineId}@v${versionOf(data, routineId)}` : null);

/** The routine a tag made by `routineTag` names, or null. */
export function routineOfTag(tag) {
  const m = typeof tag === "string" ? /^rt:(.+)@v\d+$/.exec(tag) : null;
  return m ? m[1] : null;
}

/** The draft's meta ({} when there is none). */
export function draftMeta(data, routineId) {
  const m = draftOf(data, routineId)?.meta;
  return m && typeof m === "object" ? m : {};
}

/** How many meta changes the draft holds (the gap counts as one, each step's as one). */
export function metaCount(meta) {
  return (meta.gap !== undefined ? 1 : 0) + (typeof meta.lines === "string" ? 1 : 0) + Object.keys(meta.items ?? {}).length;
}

/** The draft holds a change: an engine edit or a meta one (Cancel then discards something). */
export function draftChanged(data, routineId) {
  const d = draftOf(data, routineId);
  return !!d && (d.log.length > 0 || metaCount(draftMeta(data, routineId)) > 0);
}

/** How many changes the draft holds, in all. */
export function draftChanges(data, routineId) {
  const d = draftOf(data, routineId);
  return d ? d.log.length + metaCount(draftMeta(data, routineId)) : 0;
}

/** A step's meta as saved on its item: { produces, decide, options }. */
export function itemMeta(item) {
  return {
    produces: item?.produces === "action" ? "action" : "text",
    decide: isDecision(item),
    options: Array.isArray(item?.options) ? cleanOptions(item.options) : [],
  };
}

/** The item with these meta fields applied (copy; the same item when nothing changes). */
function patchedItem(item, patch) {
  const next = { ...item };
  if (patch.produces !== undefined) {
    if (patch.produces === "action") next.produces = "action";
    else delete next.produces;
  }
  if (patch.options !== undefined) {
    const options = cleanOptions(patch.options);
    if (options.length) {
      next.expects = DECIDE;
      next.options = options;
    } else {
      delete next.options;
      // A decision with no choices left is a step that gives a value: what it already is in the engine.
      if (isDecision(next)) delete next.expects;
    }
  }
  if (patch.said !== undefined) {
    if (patch.said && typeof patch.said === "object") next.said = patch.said;
    else delete next.said;
  }
  return JSON.stringify(next) === JSON.stringify(item) ? item : next;
}

/** The step's meta as shown in the editor: saved, with the draft's change on top. */
export function shownItemMeta(data, routineId, item) {
  const base = itemMeta(item);
  const patch = draftMeta(data, routineId).items?.[item?.id];
  if (!patch) return base;
  const p = itemMeta(patchedItem(item, patch));
  return p;
}

/** The gap line as shown in the editor: the draft's when it changed it, else as saved. */
export function shownGap(data, routineId) {
  const m = draftMeta(data, routineId);
  return m.gap !== undefined ? tidyGap(m.gap) : savedGap(data, routineId);
}

/**
 * The draft with its meta changed (`gap`, or one step's `item` with `produces` / `options`). Refused `no-draft` when
 * the routine is not being edited. Same data back when nothing changes.
 */
export function withMeta(data, routineId, { gap, item, produces, options, said, lines } = {}) {
  const d = draftOf(data, routineId);
  if (!d) return { ok: false, data, reason: "no-draft" };
  const meta = draftMeta(data, routineId);
  let next = meta;
  if (gap !== undefined) {
    const g = tidyGap(gap);
    const rest = { ...next };
    if (g === savedGap(data, routineId)) delete rest.gap;
    else rest.gap = g;
    next = rest;
  }
  if (lines !== undefined) {
    const rest = { ...next };
    if (typeof lines === "string") rest.lines = lines;
    else delete rest.lines;
    next = rest;
  }
  if (item) {
    const items = { ...(next.items ?? {}) };
    const at = { ...(items[item] ?? {}) };
    if (produces !== undefined) at.produces = produces === "action" ? "action" : "text";
    if (options !== undefined) at.options = cleanOptions(options);
    if (said !== undefined) at.said = said;
    items[item] = at;
    next = { ...next, items };
  }
  if (JSON.stringify(next) === JSON.stringify(meta)) return { ok: true, data };
  const r = data.routines[routineId];
  const draft = { ...r.draft, meta: next };
  if (!metaCount(next)) delete draft.meta;
  return { ok: true, data: { ...data, routines: { ...data.routines, [routineId]: { ...r, draft } } } };
}

/** Every item id of `routineId` and of the unnamed sequences inside it (steps broken down, For each and In any order blocks). */
function ownSequences(data, routineId) {
  const out = [];
  const seen = new Set();
  const walk = (id) => {
    if (seen.has(id)) return;
    seen.add(id);
    const s = readRoutine(data, id);
    if (!s) return;
    out.push(id);
    for (const i of s.items) if ("ref" in i && readRoutine(data, i.ref)?.named === false) walk(i.ref);
  };
  walk(routineId);
  return out;
}

/**
 * Save's second half: `meta` (the draft's, read before the engine's Save dropped the draft) applied to the saved
 * routine and its own sequences, and the version bumped when `bump`. Items the draft removed are passed over.
 */
export function applyMeta(data, routineId, meta, { bump = false } = {}) {
  let routines = data.routines;
  const put = (id, rec) => {
    if (routines === data.routines) routines = { ...routines };
    routines[id] = rec;
  };
  const patches = meta?.items ?? {};
  if (Object.keys(patches).length) {
    for (const seq of ownSequences(data, routineId)) {
      const rec = routines[seq];
      if (!Array.isArray(rec?.items)) continue;
      let changed = false;
      const items = rec.items.map((i) => {
        const p = i && own(patches, i.id);
        if (!p) return i;
        const n = patchedItem(i, p);
        if (n !== i) changed = true;
        return n;
      });
      if (changed) put(seq, { ...rec, items });
    }
  }
  const root = routines[routineId];
  if (root) {
    const fields = {};
    if (meta?.gap !== undefined) fields.gap = tidyGap(meta.gap);
    if (bump) fields.version = versionOf(data, routineId) + 1;
    if (Object.keys(fields).length) {
      const rec = { ...root, ...fields };
      if (rec.gap === "") delete rec.gap;
      put(routineId, rec);
    }
  }
  return routines === data.routines ? data : { ...data, routines };
}

/** What one item is called as a step another tool receives (its words, a wait's, a block's or a call's name). */
function itemWords(data, item) {
  if (typeof item.text === "string") return item.text;
  if (typeof item.wait === "string") return `Wait for: ${item.wait}`;
  if (typeof item.ref === "string") return readRoutine(data, item.ref)?.words ?? (typeof item.words === "string" ? item.words : "");
  return "";
}

/**
 * The routine as the shared list of steps (handoff/steps.js) a reply carries: its first layer, each row one step (a
 * step broken down, a block or a call by its words), with produces and decisions. Capped as every list of steps is.
 *
 * What a step gives and reads goes with it (Revision 79, a routine run as a pipe): the name it gives (`>name`) is its
 * `gives`; each `{name}` its words read is a `takes`, pointing at the earlier step that gave that name, or at what
 * the routine is given when no step did. A step that reads no name says nothing, and takes the step before it. The
 * braces come off the words: what is read is shown beside the step, by name.
 */
export function routineSteps(data, routineId) {
  const s = readRoutine(data, routineId);
  if (!s) return [];
  const raw = Array.isArray(own(data.routines, routineId)?.items) ? own(data.routines, routineId).items : [];
  const byId = new Map(raw.filter((i) => i && typeof i.id === "string").map((i) => [i.id, i]));
  const gave = new Map(); // a name's key → the index of the latest step that gave it
  const steps = [];
  for (const i of s.items) {
    const rec = byId.get(i.id) ?? i;
    const m = itemMeta(rec);
    const words = itemWords(data, i);
    if (!String(words ?? "").trim()) continue; // dropped by cleanSteps: it takes no place in the list
    const read = typeof i.text === "string" ? namesIn(i.text) : [];
    // A step kept with its pipe (a starter, or a routine brought in with one) says these itself.
    const pipe = rec.pipe && typeof rec.pipe === "object" ? rec.pipe : {};
    const takes = Array.isArray(pipe.takes) ? pipe.takes : [...new Set(read.map((n) => (gave.has(n.key) ? gave.get(n.key) : GIVEN)))];
    const gives = pipe.gives ?? outOf(rec) ?? outOf(i);
    steps.push({
      prompt: read.reduce((w, n) => w.split(`{${n.name}}`).join(n.name), words),
      produces: m.produces,
      ...(m.decide && { expects: DECIDE, ...(m.options.length && { options: m.options }) }),
      ...(gives && { gives }),
      ...(takes.length && { takes }),
      ...(Number.isInteger(pipe.optionsFrom) && { optionsFrom: pipe.optionsFrom }),
    });
    if (gives) gave.set(nameKey(gives), steps.length - 1);
  }
  return cleanSteps(steps);
}
