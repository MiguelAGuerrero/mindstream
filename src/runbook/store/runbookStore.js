// ---------------------------------------------------------------------------
// The runbook store (roadmap Revision 43, slice 2): the engine's `Data` held
// whole, its verbs run through the engine's rules, saved to IndexedDB.
//
// The rules it follows (src/engine/README.md):
//   - `data` is a shallowRef, replaced whole with each result: the engine's
//     readers cache by object identity, and deep proxies would break that.
//   - Every write builds its own env = { now, id }.
//   - Run verbs go through `runGuarded` (one run at a time), and the Undo slot
//     through `undoModeFor` / `undoAfter`; Undo is `takeUndo`. One slot.
//   - Each action's changes (`diffData`) are saved in one transaction.
//
// Every action takes one object (so a row's `end.args` can be passed as is)
// and answers { ok, reason?, ... }. Nothing is written before `hydrate` has
// read what is saved (an action then is refused with `loading`).
//
// Every action also leaves a notice (`notice`): what it did, in words, and
// whether the Undo slot now holds it (slice 3). The run view shows it.
//
// Several tabs: each tab writes only the records its own actions changed. When
// another tab has written (a BroadcastChannel message) or this one comes back
// on screen, the saved data is read again and this tab's unsaved changes, if
// any, are put on top (`rebase`). Same record changed in two tabs: the later
// write wins, record by record. See `refresh`.
// ---------------------------------------------------------------------------
import { acceptHMRUpdate, defineStore } from "pinia";
import { computed, ref, shallowRef } from "vue";
import { diffData, isEmptyDiff, rebase, undoEntry } from "../../engine/diff";
import { runGuarded, takeUndo, undoAfter, undoModeFor } from "../../engine/policy";
import { currentRun, editRoutine as engineEditRoutine, isRunning, isWait, place, readRoutine, readRun, runVerb } from "../../engine/run";
import { noticeFor, runnerView } from "../../engine/runView";
import { beginDraft, cancelDraft as engineCancelDraft, draftEdit, saveDraft as engineSaveDraft } from "../../engine/draft";
import { whatChanged } from "../../engine/said";
import { emptyData } from "../../engine/types";
import { fromBackup } from "../../engine/backup";
import { planImport } from "../../engine/importPlan";
import { importChanges, importHolds, importRemovesAll } from "../../engine/importText";
import { loadData, loadMeta, writeChanges } from "../persistence/runbookDb";
import { readFocusContexts } from "../persistence/focusContexts";
import { readOldWorkflows, wasSeeded } from "../persistence/oldWorkflows";
import { importContexts } from "../focusImport";
import { importWorkflows as bringInWorkflows } from "../workflowImport";
import { callInto as engineCallInto, routineFromSteps, stepsInto } from "../fromSteps";
import { applyMeta, draftChanged, draftMeta, metaCount, withMeta } from "../routineMeta";
import { openLoopsForRunbook } from "../openLoops";

const CHANNEL = "mindstream_runbook";

function newId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `rb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** The env one action uses: the time now, and fresh ids. */
const makeEnv = () => ({ now: new Date().toISOString(), id: newId });

const LOADING = { ok: false, reason: "loading" };
/** The meta record that says Focus's contexts were brought in (slice 3). */
const FOCUS_IMPORT = "focusImport";
/** The meta record that says the library's workflows were brought in as routines (slice 4). */
const WORKFLOWS_IMPORT = "workflowsImport";

const q = (words) => `“${words ?? ""}”`;
const nameOf = (data, runId) => {
  const run = runId ? readRun(data, runId) : undefined;
  return run ? (readRoutine(data, run.routineId)?.words ?? "") : "";
};
const stepOf = (data, runId) => (runId ? (runnerView(data, runId)?.step.words ?? "") : "");
const onWaitStep = (data, runId) => {
  const run = runId ? readRun(data, runId) : undefined;
  const at = run && place(data, run);
  return !!at?.item && isWait(at.item);
};

/**
 * What a run verb or Plan edit did, in words, for its notice: the engine's own (`noticeFor`: finished, done with, jumped
 * from), else what it changed (`whatChanged`, read before), else a plain line for the move. Never empty.
 */
function noticeText(before, after, action, r, what) {
  const runId = r.runId ?? action.runId;
  const own = noticeFor(action.kind, r.said, onWaitStep(before, action.runId)).text;
  if (own) return own;
  if (what) return what;
  const name = q(nameOf(after, runId) || nameOf(before, runId));
  switch (action.kind) {
    case "start": return `Started ${name}`;
    case "resume": return `Back on ${name}`;
    case "plan": return `${name} is in Plan`;
    case "pause": return action.reason?.trim() ? `Paused ${name}: ${action.reason.trim()}` : `Paused ${name}`;
    case "reason": return action.text?.trim() ? "Note kept" : "Note cleared";
    case "home": return `Put down ${name}`;
    case "next": return `Next: ${q(stepOf(after, runId))}`;
    case "stepIn": return `Into ${q(stepOf(after, runId))}`;
    case "back": return `Back to ${q(stepOf(after, runId))}`;
    case "jump": return `On ${q(stepOf(after, runId))}`;
    case "done": return `Done with ${name}`;
    case "setLabel": return "Label changed";
    case "task": return `Added ${q(action.words?.trim())}`;
    case "taskWords": return `Changed ${q(action.words?.trim())}`;
    case "taskOff": return action.how === "remove" ? `Removed ${name}` : `Done: ${name}`;
    case "push": return `${name} is on the queue`;
    case "pushPart": return "Put on the queue";
    case "unqueue": return "Taken off the queue";
    default: return "Done";
  }
}

/** The data with the run that is running put down (Home), when it is not `but`: one run runs at a time. */
function putDownRunning(data, but, env) {
  const cur = currentRun(data);
  if (!cur || cur.id === but || !isRunning(data, cur)) return data;
  const r = runVerb(data, { kind: "home", runId: cur.id }, env);
  return r.ok ? r.data : data;
}

export const useRunbookStore = defineStore("runbook", () => {
  /** The engine's data, whole. Replaced, never mutated. */
  const data = shallowRef(emptyData());
  /** What is saved (as far as this tab knows): the base `diffData` writes from. */
  let saved = data.value;
  const ready = ref(false);
  const loadError = ref(null);
  const saveError = ref(null);
  /** The one Undo slot: { entry, said, verb, draft? } or null. */
  const undo = shallowRef(null);
  /** A checked backup waiting for Bring in or Cancel: { incoming, basis, plan, holds, changes } or null. */
  const importPreview = shallowRef(null);
  /** What the last action did: { text, undo (the Undo slot holds it), at } or null. */
  const notice = shallowRef(null);
  /** The one-time import of Focus's contexts, once done: { at, report } (the meta record), else null. */
  const focusImport = shallowRef(null);
  /** The one-time import of the library's workflows, once done: { at, found, report } (the meta record), else null. */
  const workflowsImport = shallowRef(null);
  /** Meta records to write with the next save (in the same transaction as the data). */
  let pendingMeta = [];

  function say(text, undoable = false) {
    notice.value = text ? { text, undo: undoable, at: Date.now() } : null;
  }

  const openLoops = computed(() => openLoopsForRunbook(data.value));

  // ── saving ──
  // Every disk operation goes through one chain, so a write and a re-read never interleave.
  let chain = Promise.resolve();
  const serial = (op) => (chain = chain.then(op, op));
  let channel = null;

  async function writePending() {
    const target = data.value;
    const meta = pendingMeta;
    if (target === saved && !meta.length) return;
    const changes = diffData(saved, target);
    if (isEmptyDiff(changes) && !meta.length) {
      saved = target;
      return;
    }
    try {
      await writeChanges(changes, meta);
      pendingMeta = pendingMeta.filter((m) => !meta.includes(m));
      saved = target;
      saveError.value = null;
      channel?.postMessage({ wrote: true });
    } catch (error) {
      // Kept on screen; the next action (or refresh) writes everything since the last save.
      saveError.value = error?.message ?? String(error);
    }
  }

  function flush() {
    return serial(writePending);
  }

  /** Puts a result in the store and saves it. */
  function commit(next) {
    if (next === data.value) return;
    data.value = next;
    void flush();
  }

  // ── loading and other tabs ──

  /** Reads what is saved, once. Later calls wait for the same read. Resolves to whether the data is there. */
  let hydrating = null;
  function hydrate() {
    if (!hydrating) {
      hydrating = serial(async () => {
        try {
          const loaded = await loadData();
          data.value = loaded;
          saved = loaded;
          focusImport.value = await loadMeta(FOCUS_IMPORT);
          workflowsImport.value = await loadMeta(WORKFLOWS_IMPORT);
          ready.value = true;
          loadError.value = null;
          watchOtherTabs();
        } catch (error) {
          loadError.value = error?.message ?? String(error);
          hydrating = null;
        }
      }).then(() => ready.value);
    }
    return hydrating;
  }

  function watchOtherTabs() {
    if (typeof window === "undefined") return;
    if (typeof BroadcastChannel !== "undefined" && !channel) {
      channel = new BroadcastChannel(CHANNEL);
      channel.onmessage = () => void refresh();
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") void refresh();
      });
    }
  }

  /**
   * Takes in what another tab saved. This tab's own changes not yet saved stay on top (`rebase`); records whose value
   * did not change keep their objects (nothing re-renders). If what is shown changed, the Undo slot empties: it was
   * computed against data that is no longer there.
   */
  function refresh() {
    if (!ready.value) return Promise.resolve(false);
    return serial(async () => {
      await writePending();
      let loaded;
      try {
        loaded = await loadData();
      } catch (error) {
        loadError.value = error?.message ?? String(error);
        return false;
      }
      const meta = await loadMeta(FOCUS_IMPORT).catch(() => null);
      if (meta) focusImport.value = meta;
      const wfMeta = await loadMeta(WORKFLOWS_IMPORT).catch(() => null);
      if (wfMeta) workflowsImport.value = wfMeta;
      const r = rebase(saved, data.value, loaded);
      saved = r.saved;
      if (r.changed) {
        data.value = r.data;
        undo.value = null;
      }
      await writePending();
      return r.changed;
    });
  }

  /** Resolves once everything changed so far is saved (or failed to save). */
  function whenSaved() {
    return flush();
  }

  // ── the engine's verbs ──

  /**
   * One action through the engine and the Undo policy. `opts.typing`: a value typed into a step's own field.
   * Answers the engine's result in short: { ok, reason?, running?, runId?, routineId?, said?, ended?, cleared?, changed? }.
   */
  function act(action, opts = {}) {
    if (!ready.value) return LOADING;
    const env = makeEnv();
    // `putDown`: the run that is running is put down first, in the same write (one run at a time).
    const before = opts.putDown ? putDownRunning(data.value, action.runId, env) : data.value;
    const what = whatChanged(before, action);
    const mode = undoModeFor(before, action, { ...opts, undo: undo.value?.entry });
    const r = action.kind === "editRoutine" ? engineEditRoutine(before, action.routineId, action.edit, env) : runGuarded(before, action, env);
    if (!r.ok) {
      return {
        ok: false,
        reason: r.reason ?? "cannot",
        ...(r.running && { running: r.running }),
        ...(r.openCount !== undefined && { openCount: r.openCount }),
        ...(r.refusedValue !== undefined && { refusedValue: r.refusedValue }),
        ...(r.runId !== undefined && { runId: r.runId }),
      };
    }
    const out = undoAfter(before, action, r, mode, undo.value?.verb === "value");
    const text = noticeText(before, r.data, action, r, what);
    commit(r.data);
    if (out.slot === "set") undo.value = { entry: out.entry, said: what || text, verb: action.kind };
    else if (out.slot === "clear") undo.value = null;
    // Typing into a field says nothing (it would speak on every keystroke).
    if (!opts.typing && !opts.quiet) say(text, out.slot === "set");
    const runId = r.runId ?? action.runId;
    return {
      ok: true,
      ...(runId !== undefined && { runId }),
      ...(r.routineId !== undefined && { routineId: r.routineId }),
      ...(r.said && { said: r.said }),
      ended: out.ended,
      cleared: out.cleared,
      changed: out.changed,
    };
  }

  // Moving through a run (no Undo): Start, Resume, Plan, Pause, Home, Step in, Back; Next unless it ends the run.
  // `putDown`: the run that is running is put down first (Home), in the same write.
  const startRoutine = ({ routineId, putDown = false } = {}) => act({ kind: "start", routineId }, { putDown });
  const resumeRun = ({ runId, into, putDown = false } = {}) => act({ kind: "resume", runId, ...(into && { into: true }) }, { putDown });
  const planRun = ({ runId } = {}) => act({ kind: "plan", runId });
  const pauseRun = ({ runId, reason } = {}) => act({ kind: "pause", runId, ...(reason !== undefined && { reason }) });
  /** `quiet`: typed into the note's field, key by key — no notice for each. */
  const setPauseReason = ({ runId, text = "", quiet = false } = {}) => act({ kind: "reason", runId, text }, { quiet });
  const leaveRun = ({ runId } = {}) => act({ kind: "home", runId });
  const nextStep = ({ runId, owed, chunk } = {}) => act({ kind: "next", runId, ...(owed?.length && { owed }), ...(chunk && { chunk }) });
  const stepIn = ({ runId } = {}) => act({ kind: "stepIn", runId });
  const backTo = ({ runId } = {}) => act({ kind: "back", runId });
  // With an Undo (each replaces the slot), except a finished run (P-102: Done is final).
  const newRoutine = ({ words } = {}) => act({ kind: "new", words });
  const setRunLabel = ({ runId, label = "" } = {}) => act({ kind: "setLabel", runId, label });
  const doneLevel = ({ runId, owed, given } = {}) => act({ kind: "done", runId, ...(owed?.length && { owed }), ...(given?.length && { given }) });
  /**
   * End: the whole run ends where it stands (no Undo: P-102). The engine ends only a run that is put down, so the one
   * running is paused first, in the same write (its note kept in the record).
   */
  function endRun({ runId } = {}) {
    if (!ready.value) return LOADING;
    const run = readRun(data.value, runId);
    if (run && !run.endedAt && isRunning(data.value, run)) {
      const paused = runVerb(data.value, { kind: "pause", runId }, makeEnv());
      if (!paused.ok) return { ok: false, reason: paused.reason ?? "cannot" };
      const ended = runVerb(paused.data, { kind: "done", runId, whole: true }, makeEnv());
      if (!ended.ok) return { ok: false, reason: ended.reason ?? "cannot" };
      const name = nameOf(data.value, runId);
      commit(ended.data);
      undo.value = null;
      say(`Ended ${q(name)}`);
      return { ok: true, runId, ended: true };
    }
    const r = act({ kind: "done", runId, whole: true });
    if (r.ok) say(`Ended ${q(nameOf(data.value, runId))}`);
    return r;
  }
  const jumpTo = ({ runId, to } = {}) => act({ kind: "jump", runId, to });
  const restartRun = ({ runId, level = 0 } = {}) => act({ kind: "restart", runId, level });
  /** A value typed into a step's own field (`item`): keeps the Undo slot. */
  const typeValue = ({ runId, item, name, text = "", items, refs } = {}) =>
    act({ kind: "value", runId, name, text, item, ...(items && { items }), ...(refs && { refs }) }, { typing: true });
  /** The values sheet's Change: leaves an Undo. */
  const changeValue = ({ runId, name, text = "" } = {}) => act({ kind: "value", runId, name, text });
  const moveInQueue = ({ runId, to, part } = {}) => act({ kind: "queue", runId, to, ...(part !== undefined && { part }) });
  const queueRoutine = ({ routineId } = {}) => act({ kind: "push", routineId });
  const queuePart = ({ runId, level, part } = {}) => act({ kind: "pushPart", runId, level, part });
  const unqueuePart = ({ runId, part } = {}) => act({ kind: "unqueue", runId, part });
  const addTask = ({ words } = {}) => act({ kind: "task", words });
  /**
   * A one-off focus, run now: a task of these words (P-117), resumed at once, the run that was running put down. One
   * write. Answers { ok, runId, routineId }.
   */
  function focusOn({ words } = {}) {
    if (!ready.value) return LOADING;
    const env = makeEnv();
    const made = runVerb(data.value, { kind: "task", words }, env);
    if (!made.ok) return { ok: false, reason: made.reason ?? "cannot" };
    const on = runVerb(putDownRunning(made.data, made.runId, env), { kind: "resume", runId: made.runId }, env);
    if (!on.ok) return { ok: false, reason: on.reason ?? "cannot" };
    commit(on.data);
    undo.value = null;
    say(`Started ${q(typeof words === "string" ? words.trim() : "")}`);
    return { ok: true, runId: made.runId, routineId: made.routineId };
  }
  const editTask = ({ runId, words } = {}) => act({ kind: "taskWords", runId, words });
  const taskOff = ({ runId, how = "done" } = {}) => act({ kind: "taskOff", runId, how });
  const takePart = ({ runId, level, part } = {}) => act({ kind: "part", runId, level, part });
  /** A Plan edit of a routine (Remove routine included: `edit.kind === "removeRoutine"`). */
  const editRoutine = ({ routineId, edit } = {}) => act({ kind: "editRoutine", routineId, edit });

  // ── steps that arrive as a list (Focus) ──

  /**
   * Decompose: the step `item` of the sequence `seq` broken down into `steps` (lines typed, or steps another tool sent
   * back; decisions keep their options). A run on that step is then inside it. One write, one Undo ("Broke down …").
   */
  function decompose({ seq, item, steps } = {}) {
    if (!ready.value) return LOADING;
    const before = data.value;
    const what = whatChanged(before, { kind: "editRoutine", routineId: seq, edit: { kind: "breakDown", item, steps: [] } });
    const r = stepsInto(before, seq, item, steps, makeEnv);
    if (!r.ok) return { ok: false, reason: r.reason };
    commit(r.data);
    undo.value = { entry: undoEntry(before, r.data), said: what, verb: "editRoutine" };
    say(what, true);
    return { ok: true, seq: r.seq };
  }

  /**
   * A request that arrives with steps (a workflow run, "Focus on this" with a plan): a named routine of them (the same one
   * again while its steps are the same) started at once, the run that was running put down. One write.
   */
  function startFromSteps({ words, steps } = {}) {
    if (!ready.value) return LOADING;
    const env = makeEnv();
    const made = routineFromSteps(data.value, words, steps, makeEnv);
    if (!made.ok) return { ok: false, reason: made.reason };
    const started = runVerb(putDownRunning(made.data, undefined, env), { kind: "start", routineId: made.routineId }, env);
    if (!started.ok) return { ok: false, reason: started.reason ?? "cannot" };
    commit(started.data);
    undo.value = null;
    say(`Started ${q(started.data.routines[made.routineId]?.words)}`);
    return { ok: true, runId: started.runId, routineId: made.routineId };
  }

  /**
   * A routine chosen for the step `item` of `seq` (Focus asked the library for steps): the step broken down into one
   * step that runs the routine (a call), so the step keeps its words and the routine runs inside it, its values handed
   * back to it. A run on that step is then on the call. One write, one Undo. Answers { ok, seq, item: the call's }.
   */
  function callInto({ seq, item, routineId } = {}) {
    if (!ready.value) return LOADING;
    const before = data.value;
    const what = whatChanged(before, { kind: "editRoutine", routineId: seq, edit: { kind: "breakDown", item, steps: [] } });
    const r = engineCallInto(before, seq, item, routineId, makeEnv);
    if (!r.ok) return { ok: false, reason: r.reason };
    commit(r.data);
    undo.value = { entry: undoEntry(before, r.data), said: what, verb: "editRoutine" };
    say(what, true);
    return { ok: true, seq: r.seq, item: r.item };
  }

  /**
   * Steps handed over to be kept (another tool's "keep"): a named routine of them, made now (the same one when one of
   * that name already has exactly these steps). With Undo. Answers { ok, routineId }.
   */
  function keepSteps({ words, steps } = {}) {
    if (!ready.value) return LOADING;
    const before = data.value;
    const made = routineFromSteps(before, words, steps, makeEnv);
    if (!made.ok) return { ok: false, reason: made.reason };
    if (made.data !== before) {
      commit(made.data);
      const said = `Kept ${q(made.data.routines[made.routineId]?.words)}`;
      undo.value = { entry: undoEntry(before, made.data), said, verb: "keep" };
      say(said, true);
    }
    return { ok: true, routineId: made.routineId };
  }

  /**
   * Copy: a new routine with this one's steps (and its gap line and steps' kinds) under a new name. Not the workflow it
   * was brought in from, and its own version 1. With Undo. Refused `same-name` for a name in use.
   */
  function copyRoutine({ routineId, words } = {}) {
    if (!ready.value) return LOADING;
    const before = data.value;
    const r = engineEditRoutine(before, routineId, { kind: "copy", words: typeof words === "string" ? words : "" }, makeEnv());
    if (!r.ok) return { ok: false, reason: r.reason ?? "cannot" };
    const { workflow: _w, starter: _s, version: _v, ...copy } = r.data.routines[r.routineId];
    const next = { ...r.data, routines: { ...r.data.routines, [r.routineId]: copy } };
    commit(next);
    const said = `Copied to ${q(copy.words)}`;
    undo.value = { entry: undoEntry(before, next), said, verb: "copy" };
    say(said, true);
    return { ok: true, routineId: r.routineId };
  }

  // ── what ties a run to other tools (Focus's side of a request) ──

  /** Patches the run's `focus` field (a field the engine keeps and does not read), copy-on-write. */
  function patchFocus(runId, fields) {
    const raw = data.value.runs[runId];
    if (!raw) return { ok: false, reason: "gone" };
    const focus = { ...(raw.focus && typeof raw.focus === "object" ? raw.focus : {}), ...fields };
    for (const k of Object.keys(focus)) if (focus[k] === undefined || focus[k] === null) delete focus[k];
    commit({ ...data.value, runs: { ...data.value.runs, [runId]: { ...raw, focus } } });
    return { ok: true, runId };
  }

  /** The request this run answers, with its context line and where it came from (kept on the run). */
  function linkRun({ runId, handoffId, notes, origin } = {}) {
    if (!ready.value) return LOADING;
    return patchFocus(runId, {
      ...(typeof handoffId === "string" && handoffId && { handoffId }),
      ...(typeof notes === "string" && notes.trim() && { notes: notes.trim() }),
      ...(origin && typeof origin === "object" && { origin: { tool: String(origin.tool ?? ""), ref: String(origin.ref ?? "") } }),
    });
  }

  /** The request this run sent for steps and waits on (null: it waits on nothing). As Focus's context did, one at a time. */
  function awaitSteps({ runId, handoffId = null } = {}) {
    if (!ready.value) return LOADING;
    return patchFocus(runId, { awaiting: typeof handoffId === "string" && handoffId ? handoffId : undefined });
  }

  // ── Focus's contexts, brought in once ──

  /**
   * Reads Focus's old database (never changing it) and brings each context in as a routine and a run (`focusImport.js`),
   * once: the meta record `focusImport` says it was done and what became of each context, and is written in the same
   * transaction as the runs. Already done: nothing happens. Answers { ok, done?: true, report }.
   */
  let importing = null;
  function importFocusContexts({ read = readFocusContexts } = {}) {
    if (!ready.value) return Promise.resolve(LOADING);
    if (focusImport.value) return Promise.resolve({ ok: true, done: true, report: focusImport.value.report });
    if (!importing) {
      importing = (async () => {
        let records;
        try {
          records = await read();
        } catch (error) {
          return { ok: false, reason: "unreadable", message: error?.message ?? String(error) };
        }
        if (focusImport.value) return { ok: true, done: true, report: focusImport.value.report };
        const { data: next, report } = importContexts(data.value, records, makeEnv);
        const record = { key: FOCUS_IMPORT, at: new Date().toISOString(), found: records.length, report };
        pendingMeta = [...pendingMeta, record];
        focusImport.value = record;
        if (next !== data.value) {
          data.value = next;
          undo.value = null;
        }
        await flush();
        const n = report.runs;
        if (n) say(`Brought in ${n} Focus ${n === 1 ? "context" : "contexts"} as runs`);
        return { ok: true, report };
      })().finally(() => {
        importing = null;
      });
    }
    return importing;
  }

  // ── the library's workflows, brought in once ──

  /**
   * Reads the workflow library's old database (never changing it) and brings each workflow in as a routine
   * (`workflowImport.js`), once; with no workflows there and a library never seeded, the starter routines instead. The
   * meta record `workflowsImport` says it was done and what became of each, written in the same transaction as the
   * routines. Already done: nothing happens. Answers { ok, done?: true, report }.
   */
  let importingWorkflows = null;
  function importWorkflows({ read = readOldWorkflows, seeded = wasSeeded } = {}) {
    if (!ready.value) return Promise.resolve(LOADING);
    if (workflowsImport.value) return Promise.resolve({ ok: true, done: true, report: workflowsImport.value.report });
    if (!importingWorkflows) {
      importingWorkflows = (async () => {
        let records;
        try {
          records = await read();
        } catch (error) {
          return { ok: false, reason: "unreadable", message: error?.message ?? String(error) };
        }
        if (workflowsImport.value) return { ok: true, done: true, report: workflowsImport.value.report };
        const { data: next, report } = bringInWorkflows(data.value, records, makeEnv, { starters: !seeded() });
        const record = { key: WORKFLOWS_IMPORT, at: new Date().toISOString(), found: records.length, report };
        pendingMeta = [...pendingMeta, record];
        workflowsImport.value = record;
        if (next !== data.value) {
          data.value = next;
          undo.value = null;
        }
        await flush();
        const n = report.routines;
        if (n) say(`Brought in ${n} ${n === 1 ? "workflow" : "workflows"} as routines`);
        return { ok: true, report };
      })().finally(() => {
        importingWorkflows = null;
      });
    }
    return importingWorkflows;
  }

  // ── drafts (Edit, then Save or Cancel) ──

  /** A draft's result put in the store; with `said`, it leaves an Undo that steps back through the draft. */
  function drafted(routineId, r, said) {
    if (!r.ok) return { ok: false, reason: r.reason ?? "cannot", ...(r.names && { names: r.names }) };
    const before = data.value;
    const undoable = r.data !== before && said !== undefined;
    if (undoable) undo.value = { entry: undoEntry(before, r.data), said, verb: "draft", draft: routineId };
    commit(r.data);
    if (said !== undefined) say(said || "Changed", undoable);
    return { ok: true, routineId: r.routineId ?? routineId };
  }

  /** Edit: a draft of the routine begins (already one: as it is). Empties the Undo slot: nothing before it goes back into a draft. */
  function beginEdit({ routineId } = {}) {
    if (!ready.value) return LOADING;
    const r = beginDraft(data.value, routineId, makeEnv());
    if (!r.ok) return { ok: false, reason: r.reason ?? "cannot" };
    if (r.data !== data.value) undo.value = null;
    commit(r.data);
    say(`Editing ${q(data.value.routines[routineId]?.words)}`);
    return { ok: true, routineId };
  }

  /** One Plan edit into the routine's draft (`seq`: the sequence edited, the routine itself or one inside it). */
  function editDraft({ routineId, seq = routineId, edit } = {}) {
    if (!ready.value) return LOADING;
    const r = draftEdit(data.value, routineId, { seq, edit }, makeEnv());
    return drafted(routineId, r, r.ok ? (r.said ?? "") : undefined);
  }

  /**
   * Save: the draft made the routine's, in one write, with one Undo. `anyway`: saved over changes made elsewhere. The
   * draft's meta (gap line, steps' kinds) is applied in the same write, and a Save that changed anything bumps the
   * routine's version (routineMeta.js).
   */
  function saveDraft({ routineId, anyway = false } = {}) {
    if (!ready.value) return LOADING;
    const changed = draftChanged(data.value, routineId);
    const meta = draftMeta(data.value, routineId);
    let r = engineSaveDraft(data.value, routineId, makeEnv(), !!anyway);
    if (r.ok && changed) r = { ...r, data: applyMeta(r.data, routineId, meta, { bump: true }) };
    const out = drafted(routineId, r, changed ? `Saved “${data.value.routines[routineId]?.words ?? ""}”` : undefined);
    if (out.ok && !changed) say(`No changes to ${q(data.value.routines[routineId]?.words)}`);
    return out;
  }

  /** Cancel: the draft thrown away; when it held changes, with an Undo that brings it back. */
  function cancelDraft({ routineId } = {}) {
    if (!ready.value) return LOADING;
    const changed = draftChanged(data.value, routineId);
    const r = engineCancelDraft(data.value, routineId);
    const out = drafted(routineId, r, changed ? `Discarded changes to “${data.value.routines[routineId]?.words ?? ""}”` : undefined);
    if (out.ok && !changed) say(`Stopped editing ${q(data.value.routines[routineId]?.words)}`);
    return out;
  }

  /**
   * A change to what the routine keeps beyond the engine's fields, into its draft (routineMeta.js): its gap line
   * (`gap`), or one step's (`item`) kind — `produces` ("text" / "action") and a decision's `options`. Leaves an Undo.
   */
  function editDraftMeta({ routineId, gap, item, produces, options } = {}) {
    if (!ready.value) return LOADING;
    const before = data.value;
    const r = withMeta(before, routineId, { gap, item, produces, options });
    if (!r.ok) return { ok: false, reason: r.reason };
    if (r.data === before) return { ok: true, routineId };
    const said = gap !== undefined ? "Changed what it is for" : options !== undefined ? "Changed the choices" : produces === "action" ? "Marked as an action" : "Marked as words";
    commit(r.data);
    undo.value = { entry: undoEntry(before, r.data), said, verb: "draftMeta" };
    say(said, true);
    return { ok: true, routineId, changes: metaCount(draftMeta(r.data, routineId)) };
  }

  /** The notice read: it goes. */
  function dismissNotice() {
    notice.value = null;
  }

  /** Undo: takes back the last undoable action (inside a draft, one edit at a time). */
  function undoLast() {
    if (!ready.value) return LOADING;
    const slot = undo.value;
    if (!slot) return { ok: false, reason: "nothing" };
    const back = takeUndo(data.value, slot.entry, slot.draft);
    undo.value = back.next ? { entry: back.next.entry, said: back.next.said, verb: "draft", draft: back.next.draft } : null;
    commit(back.data);
    say(`Undone: ${slot.said}`, !!undo.value);
    return { ok: true, said: slot.said };
  }

  // ── importing a runbook-app backup ──

  function previewOf(basis, incoming) {
    const plan = planImport(basis, incoming);
    return {
      incoming,
      basis,
      plan,
      holds: importHolds(plan),
      changes: plan.identical ? "It is the same as what is here." : plan.empty ? importRemovesAll(plan) : importChanges(plan),
    };
  }

  /** Checks a backup (`{ app: "wanderment", … }`) and shows what Bring in would do. Writes nothing. */
  function previewImport({ text } = {}) {
    if (!ready.value) return LOADING;
    let incoming;
    try {
      incoming = fromBackup(typeof text === "string" ? text : "");
    } catch (error) {
      return { ok: false, reason: "refused", message: error?.message ?? String(error) };
    }
    importPreview.value = previewOf(data.value, incoming);
    return { ok: true, preview: importPreview.value };
  }

  /**
   * Bring in: what is here becomes the backup's data, exactly (nothing converted or dropped), in one write, with one
   * Undo. Refused `changed` (with the new preview) if the data changed since the preview, `identical` if nothing would.
   */
  function bringIn() {
    if (!ready.value) return LOADING;
    const p = importPreview.value;
    if (!p) return { ok: false, reason: "no-preview" };
    if (p.basis !== data.value) {
      importPreview.value = previewOf(data.value, p.incoming);
      return { ok: false, reason: "changed", preview: importPreview.value };
    }
    if (p.plan.identical) return { ok: false, reason: "identical" };
    const before = data.value;
    undo.value = { entry: undoEntry(before, p.incoming), said: "Brought in the backup", verb: "import" };
    importPreview.value = null;
    commit(p.incoming);
    say("Brought in the backup", true);
    return { ok: true, counts: Object.fromEntries(Object.entries(p.incoming).filter(([k]) => k !== "version").map(([k, v]) => [k, Object.keys(v).length])) };
  }

  /** Cancel: the preview goes; nothing was written. */
  function cancelImport() {
    const had = !!importPreview.value;
    importPreview.value = null;
    return { ok: had };
  }

  return {
    data,
    ready,
    loadError,
    saveError,
    undo,
    importPreview,
    notice,
    focusImport,
    workflowsImport,
    openLoops,
    hydrate,
    refresh,
    whenSaved,
    startRoutine,
    resumeRun,
    planRun,
    pauseRun,
    setPauseReason,
    leaveRun,
    nextStep,
    stepIn,
    backTo,
    newRoutine,
    setRunLabel,
    doneLevel,
    endRun,
    jumpTo,
    restartRun,
    typeValue,
    changeValue,
    moveInQueue,
    queueRoutine,
    queuePart,
    unqueuePart,
    addTask,
    focusOn,
    decompose,
    startFromSteps,
    callInto,
    keepSteps,
    copyRoutine,
    editTask,
    taskOff,
    takePart,
    editRoutine,
    linkRun,
    awaitSteps,
    importFocusContexts,
    importWorkflows,
    beginEdit,
    editDraft,
    editDraftMeta,
    saveDraft,
    cancelDraft,
    undoLast,
    dismissNotice,
    previewImport,
    bringIn,
    cancelImport,
  };
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useRunbookStore, import.meta.hot));
}
