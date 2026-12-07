// ---------------------------------------------------------------------------
// A run's document (roadmap Revision 109, Miguel): as a run is worked through in Focus, everything given lands in one
// document in the shape the run took. A value is said where it was given; each item of a For every is a section
// headed by the item; a step broken down (or a routine run as a step) is a section headed by its words; sections nest
// as the run went. Built while the run is open, so the document grows as the run does: structured note-taking.
//
// While the run is open, the step it is on is marked at its place (`{ kind: "here" }`): Focus writes the step there,
// as document text, and what is being typed at it is left out of the rest of the document.
//
// Pure: read from the record a run keeps as values are given (`run.record`, engine B-20), never written. The order
// is the routine's (a step answered late lands in its place), not the order things were given in. A step with nothing
// given adds nothing, and a section with nothing given under it (and no mark) is left out: no blanks.
// ---------------------------------------------------------------------------
import { isRef, readRoutine, readRun } from "../engine/run";
import { readRecord } from "../engine/record";
import { joinItems, nameKey } from "../engine/values";
import { say } from "./editorWords";

const when = (v) => v.changedAt ?? v.at;
// A level: its routine, the row that runs it, and the item of a For every. (Not the round: a value logged at the
// level that owns it has its lower levels found again from the routines, without their rounds.)
const levelKey = (t) => `${t.seq}|${t.from ?? ""}|${t.each ?? ""}`;

/** Where a row stands in its sequence (a row no longer there goes last). */
function rowIndex(data, seqId, rowId) {
  const s = readRoutine(data, seqId);
  const i = s ? s.items.findIndex((it) => it.id === rowId) : -1;
  return i < 0 ? Number.MAX_SAFE_INTEGER : i;
}

/**
 * The levels from the routine `from` down to the one holding the row `item`, as the rows that run them. A value is
 * logged at the level that owns it (a step broken down writes into the level above, at the row broken down), so the
 * levels under it are found again from the routines. Empty when `from` holds the row; null when no level under it does.
 */
function pathTo(data, from, item, seen = new Set()) {
  if (seen.has(from)) return null;
  seen.add(from);
  const items = readRoutine(data, from)?.items ?? [];
  if (items.some((it) => it.id === item)) return [];
  for (const it of items) {
    if (!isRef(it)) continue;
    const rest = pathTo(data, it.ref, item, seen);
    if (rest) return [{ seq: it.ref, at: null, round: 0, from: it.id, up: { seq: from, at: it.id } }, ...rest];
  }
  return null;
}

const node = (seq, key, heading = "") => ({ seq, key, heading, values: new Map(), children: new Map(), here: null });

/** The node for `trail` (levels from the top down), made on the way. */
function nodeAt(data, root, trail) {
  let here = root;
  for (let i = 1; i < trail.length; i++) {
    const t = trail[i];
    const up = t.up ?? trail[i - 1];
    const key = `${here.key}/${levelKey(t)}`;
    if (!here.children.has(key)) {
      const heading = typeof t.each === "number" && typeof t.eachText === "string" && t.eachText.trim() ? t.eachText.trim() : readRoutine(data, t.seq)?.words ?? "";
      here.children.set(key, { ...node(t.seq, key, heading), pos: rowIndex(data, up.seq, up.at), each: t.each ?? 0 });
    }
    here = here.children.get(key);
  }
  return here;
}

/**
 * The document of one run: `{ runId, title, blocks }`, or null when the run is not there. `blocks`, in order, each
 * with a `key` that stays the same as the document grows:
 * `{ kind: "section", depth, text }`, `{ kind: "value", depth, name, label, text, items }` (`label`: the name in plain
 * words; `items`: the value's lines, one for a single value), or `{ kind: "here", depth }`, once, where the run stands
 * while it is open (left out with `{ here: false }`).
 */
export function documentOf(data, runId, { here: mark = true } = {}) {
  const run = data.runs?.[runId];
  if (!run || typeof run !== "object") return null;
  const title = readRoutine(data, run.routineId)?.words || run.words || "";
  const root = node(run.routineId, "", title);

  // Where the run stands: its levels as they are now.
  const frames = mark && typeof run.endedAt !== "string" ? readRun(data, runId)?.frames : undefined;
  let at = null;
  if (Array.isArray(frames) && frames.length) {
    const last = frames[frames.length - 1];
    at = { node: nodeAt(data, root, frames), item: last.at };
    at.node.here = { pos: rowIndex(data, last.seq, last.at) };
  }

  for (const v of readRecord(run)?.values ?? []) {
    if (!Array.isArray(v.trail) || !v.trail.length) continue;
    const below = pathTo(data, v.trail[v.trail.length - 1].seq, v.item) ?? [];
    const n = nodeAt(data, root, [...v.trail, ...below]);
    // What is being typed at the step the run is on is written at the mark, not here.
    if (at && n === at.node && v.item === at.item) continue;
    const k = nameKey(v.name);
    const had = n.values.get(k);
    if (!had || when(v) >= when(had)) n.values.set(k, v);
  }

  const blocks = [];
  const walk = (n, depth) => {
    const entries = [];
    for (const v of n.values.values()) {
      const items = (v.items ?? []).filter((i) => typeof i === "string" && i.trim());
      if (!items.length) continue;
      entries.push({ pos: rowIndex(data, n.seq, v.item), sub: -1, at: v.at, value: v, items });
    }
    for (const c of n.children.values()) entries.push({ pos: c.pos, sub: c.each, at: "", child: c });
    // The mark comes after what its row holds (a step broken down, back on its row: after its smaller steps).
    if (n.here) entries.push({ pos: n.here.pos, sub: Number.MAX_SAFE_INTEGER, at: "", here: true });
    entries.sort((a, b) => a.pos - b.pos || a.sub - b.sub || (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    let wrote = false;
    for (const e of entries) {
      if (e.here) {
        blocks.push({ kind: "here", key: "here", depth });
        wrote = true;
      } else if (e.value) {
        blocks.push({ kind: "value", key: `${n.key}#${nameKey(e.value.name)}`, depth, name: e.value.name, label: say(e.value.name), text: joinItems(e.items), items: e.items });
        wrote = true;
      } else {
        const start = blocks.length;
        blocks.push({ kind: "section", key: e.child.key, depth, text: e.child.heading });
        if (walk(e.child, depth + 1)) wrote = true;
        else blocks.splice(start); // nothing given under it yet: left out
      }
    }
    return wrote;
  };
  walk(root, 0);
  return { runId, title, blocks };
}
