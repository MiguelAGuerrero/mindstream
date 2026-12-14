// ---------------------------------------------------------------------------
// What Focus's screens read from the runbook's data (slice 3): pure functions
// of the engine's `Data`, in the shapes Focus's rail, board, trail, card and
// routine editor draw. They read through the engine's own selectors
// (`runnerView`, `seeItAll`, `queueRows`) and never write.
// ---------------------------------------------------------------------------
import { currentRun, isRunning, queueRows, readRoutine, readRun } from "../../engine/run";
import { partsText, partsTree, runnerView, seeItAll, sinceWords } from "../../engine/runView";
import { shownPlace } from "../../engine/places";
import { givenOf } from "../../runbook/asks";
import { getTool } from "../../handoff/toolRegistry.js";
import { lineAsWritten } from "../../runbook/notation";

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
  // Revision 103: back on a step broken down after its last smaller step, its smaller steps are behind it too.
  const returned = !!runnerView(data, runId)?.returned;
  if (here) {
    for (const r of all.rows) {
      if (r === here) break;
      const sameWay = here.path.slice(0, r.depth).every((id, i) => r.path[i] === id);
      if (sameWay && !r.within) behind.add(r.path.join("/"));
    }
    if (returned) for (const r of all.rows) if (r.path.length > here.path.length && here.path.every((id, i) => r.path[i] === id)) behind.add(r.path.join("/"));
  }
  // Threads (Revision 121): a part of an In any order block is done only once it has returned or ended early; one not
  // taken up, or put down, is not behind the step the run is on, however the block lists it (nor are its steps).
  const parts = new Map(partsTree(data, runId).flatMap((g) => g.parts.map((p) => [p.item, p.state])));
  for (const r of all.rows) {
    const ended = r.path.some((id) => parts.get(id) === "finished" || parts.get(id) === "stopped");
    const open = r.path.some((id) => parts.has(id) && parts.get(id) !== "here" && !ended);
    if (ended) behind.add(r.path.join("/"));
    else if (open) behind.delete(r.path.join("/"));
  }
  return {
    name: all.name,
    levels: all.levels,
    rows: all.rows.map((r) => ({ ...r, words: plainWords(lineAsWritten(data, r.seq, r.itemId) ?? r.words), key: r.path.join("/"), done: behind.has(r.path.join("/")) })),
  };
}

/** A row's words as a person reads them (queue 20261207-focus-shows-braces): no braces, no line-ending ":" of a For every. */
const plainWords = (words) => String(words ?? "").replace(/\{([^{}]*)\}/g, "$1").replace(/:\s*$/, "").trim();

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
  // Inside a For each: the item this round is on (the innermost), "photo 2 of 3: the boxer".
  const each = [...v.values].reverse().find((x) => x.each) ?? null;
  return {
    ...v,
    // The step's words with the values it reads in place ({name} where none is given yet).
    shown: partsText(v.step.parts ?? []) || v.step.words,
    // Revision 122: the steps ahead one Next can take with it, each as the card shows it.
    ...(v.ahead && { ahead: v.ahead.map((a) => ({ words: a.words, shown: partsText(a.parts ?? []) || a.words })) }),
    each: each ? { name: each.name, text: each.text, n: each.each.n, of: each.each.of } : null,
    waitingSince: v.waiting?.since ? sinceWords(v.waiting.since) : "",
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

/**
 * What a run's steps were given (slice 5), as the card and the values row show it: each with who gave it (a tool's
 * name, or "You"), its words, and its link as a place (`href` only for an http(s) address; anything else is words), and
 * `here` when it belongs to the step the run is on.
 */
export function givenList(data, runId) {
  const raw = own(data.runs, runId);
  const v = runnerView(data, runId);
  return givenOf(raw).map((g) => ({
    id: g.id,
    item: g.item,
    step: g.step,
    from: g.from === "you" ? "You" : getTool(g.from)?.name ?? g.from,
    question: g.outcome === "question",
    text: g.text ?? "",
    words: g.artifact?.words ?? "",
    link: g.artifact?.link ? shownPlace({ id: g.id, name: g.artifact.link.name, where: g.artifact.link.where }) : null,
    here: !!v && g.item === v.step.itemId,
  }));
}

// The library's views (the named routines, the routine editor) are the runbook's since slice 4: src/runbook/routineViews.js.
export { routineList, routineEditor } from "../../runbook/routineViews";
