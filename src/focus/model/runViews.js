// ---------------------------------------------------------------------------
// What Focus's screens read from the runbook's data (slice 3): pure functions
// of the engine's `Data`, in the shapes Focus's rail, board, trail, card and
// routine editor draw. They read through the engine's own selectors
// (`runnerView`, `seeItAll`, `planView`, `queueRows`) and never write.
// ---------------------------------------------------------------------------
import { currentRun, isRunning, openRuns, queueRows, readRoutine, readRun } from "../../engine/run";
import { planView, runnerView, seeItAll } from "../../engine/runView";
import { draftData, draftOf, hasChanges } from "../../engine/draft";

const own = (records, id) => (records && Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);
const focusOf = (data, runId) => {
  const f = own(data.runs, runId)?.focus;
  return f && typeof f === "object" ? f : {};
};

/** The run the app is on and running (the card shows it), or null. */
export function runningRunId(data) {
  const cur = currentRun(data);
  return cur && isRunning(data, cur) && !cur.endedAt ? cur.id : null;
}

/** A run's title: its routine's name, and its label when it has one. */
export function runTitle(data, runId) {
  const run = readRun(data, runId);
  if (!run) return "";
  const words = readRoutine(data, run.routineId)?.words ?? own(data.routines, run.routineId)?.words ?? "";
  return run.label ? `${words} · ${run.label}` : words;
}

/** The levels a run is in, bottom first, as the trail's cards (root at the top, the level it is on last). */
export function levelCards(data, runId) {
  const all = seeItAll(data, runId);
  const v = runnerView(data, runId);
  if (!all || !v) return [];
  const cards = all.levels.map((l) => ({ id: `${runId}:${l.level}`, title: l.words, result: null, depthIndex: l.level, isActive: false }));
  // The step it is on is the deepest card: the trail ends where the card begins.
  cards.push({ id: `${runId}:step`, title: v.step.words, result: null, depthIndex: cards.length, isActive: true });
  return cards;
}

/**
 * The queue (the engine's `queueRows`): each open run that has a place, top first, in the shape Focus's rail lists
 * (`ContextRail`). A queued part of a run is its own row (`part`).
 */
export function queueList(data) {
  const running = runningRunId(data);
  return queueRows(data).map((row) => {
    const run = row.run;
    const v = runnerView(data, run.id);
    const title = runTitle(data, run.id);
    const part = row.part !== undefined ? v?.choose?.parts?.find((p) => p.item === row.part) ?? null : null;
    return {
      id: row.part !== undefined ? `${run.id}#${row.part}` : run.id,
      runId: run.id,
      ...(row.part !== undefined && { part: row.part, level: row.level }),
      problem: title,
      current: part?.words ?? v?.step.words ?? "",
      result: null,
      depth: v?.depth ?? 1,
      parked: run.id !== running,
      waitingOn: own(data.runs, run.id)?.reason ?? "",
      resolved: false,
      isActive: run.id === running,
      task: !!readRoutine(data, run.routineId)?.task,
    };
  });
}

/** The queue as the board's columns (`ContextBoard`): one per run, its levels as the deck, the step it is on at the bottom. */
export function boardColumns(data) {
  return queueList(data)
    .filter((row) => row.part === undefined)
    .map((row) => ({
      id: row.runId,
      state: row.isActive ? "live" : "parked",
      depth: row.depth,
      waitingOn: row.waitingOn,
      isActive: row.isActive,
      cards: levelCards(data, row.runId).map((c, i, all) => ({ ...c, isActive: i === all.length - 1 })),
    }));
}

/** The steps of the whole run as the trail lists them (Jump to): each with its path, here / done / within. */
export function runSteps(data, runId) {
  const all = seeItAll(data, runId);
  if (!all) return null;
  // A step before the one the run is on, in a level it is in, is behind it ("done" as the trail marks it).
  const here = all.rows.find((r) => r.here);
  const behind = new Set();
  if (here) {
    for (const r of all.rows) {
      if (r === here) break;
      const sameWay = here.path.slice(0, r.depth).every((id, i) => r.path[i] === id);
      if (sameWay && !r.within) behind.add(r.path.join("/"));
    }
  }
  return {
    name: all.name,
    levels: all.levels,
    rows: all.rows.map((r) => ({ ...r, key: r.path.join("/"), done: behind.has(r.path.join("/")) })),
  };
}

/** The item record of the step a run is on (for what the engine does not read: a decision's options). */
function stepRecord(data, v) {
  if (!v?.step?.itemId) return null;
  const r = own(data.routines, v.step.seq);
  return (Array.isArray(r?.items) ? r.items : []).find((i) => i && i.id === v.step.itemId) ?? null;
}

/**
 * The card for the run that is running: the engine's `runnerView`, with what Focus adds — the run's context line and
 * where it came from (`focus`), the request it waits on, and a decision step's options.
 */
export function runCard(data, runId) {
  const v = runnerView(data, runId);
  if (!v) return null;
  const item = stepRecord(data, v);
  const decision = item && (item.expects === "decide" || item.expects === "call") ? { options: Array.isArray(item.options) ? item.options.filter((o) => typeof o === "string" && o) : [], name: typeof item.out === "string" ? item.out : null } : null;
  const f = focusOf(data, runId);
  const routine = readRoutine(data, v.routineId);
  return {
    ...v,
    title: runTitle(data, runId),
    trail: [v.trail?.join(" › "), v.parent, v.depth > 1 ? v.level : ""].filter(Boolean).join("  ›  "),
    notes: typeof f.notes === "string" ? f.notes : "",
    awaiting: typeof f.awaiting === "string" ? f.awaiting : null,
    handoffId: typeof f.handoffId === "string" ? f.handoffId : null,
    decision,
    task: !!routine?.task,
    // A plain step can be decomposed: broken down into smaller steps (a Plan edit of the sequence it is in).
    canDecompose: v.step.kind === "step" && !!v.step.itemId && !v.choose && !v.step.removed,
    editable: !!routine?.named,
  };
}

/** The named routines, by name: what Focus's board offers to Start or Edit (the library proper is slice 4). */
export function routineList(data) {
  const open = new Map(openRuns(data).map((r) => [r.routineId, r.id]));
  return Object.keys(data.routines)
    .map((id) => readRoutine(data, id))
    .filter((r) => r && r.named && !r.removedAt)
    .sort((a, b) => a.words.localeCompare(b.words) || (a.id < b.id ? -1 : 1))
    .map((r) => {
      const d = draftOf(data, r.id);
      return { id: r.id, words: r.words, steps: r.items.length, draft: !!d, changed: hasChanges(d), runId: open.get(r.id) ?? null };
    });
}

/**
 * The routine editor: the routine as its draft reads (Edit) or as saved, row by row (`planView`), and which rows can be
 * edited in it: the routine's own rows and those of a step broken down in it. Rows of another routine it calls are
 * shown (they are that routine's) but edited there.
 */
export function routineEditor(data, routineId) {
  const saved = readRoutine(data, routineId);
  if (!saved || saved.removedAt) return null;
  const d = draftOf(data, routineId);
  const view = d ? draftData(data, routineId) : data;
  const pv = planView(view, { routineId });
  if (!pv) return null;
  const mine = (seq) => seq === routineId || readRoutine(view, seq)?.named === false;
  const rows = pv.rows.map((r) => {
    const seq = readRoutine(view, r.seq);
    return {
      ...r,
      key: r.path.join("/"),
      editable: !!d && mine(r.seq) && !seq?.each && !seq?.any,
      inBlock: !!(seq?.each || seq?.any),
      // What a row is, in words, when it is more than a step.
      note: r.each ? `For each ${r.each.item} in {${r.each.list}}` : r.any ? "In any order" : r.kind === "routine" && !r.broken ? (r.call?.removed ? "a routine (removed)" : "runs a routine") : r.kind === "wait" ? "a wait" : r.gives ? `gives {${r.gives}}` : "",
    };
  });
  return {
    routineId,
    name: pv.name,
    editing: !!d,
    changed: hasChanges(d),
    rows,
    runId: pv.runId ?? null,
    // Other named routines it could call (not itself; the engine refuses a routine that would call itself).
    callable: routineList(data).filter((r) => r.id !== routineId),
  };
}
