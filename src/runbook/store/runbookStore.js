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
// Slice 5: the shell's records live here too (`wire`: the requests between
// tools and the shelf, wire.js), saved in the same transaction as the data, so
// a run step and the request it sent are written, and undone, together. They
// were brought in once from localStorage (`hydrate`, meta `wireImport`). And
// time is kept quietly when the setting is on (`settings.time`): every write
// keeps the running run's sitting open and closes any other (sittings.js).
//
// Several tabs: each tab writes only the records its own actions changed. When
// another tab has written (a BroadcastChannel message) or this one comes back
// on screen, the saved data is read again and this tab's unsaved changes, if
// any, are put on top (`rebase`). Same record changed in two tabs: the later
// write wins, record by record. See `refresh`.
// ---------------------------------------------------------------------------
import { acceptHMRUpdate, defineStore } from "pinia";
import { computed, ref, shallowRef, watch } from "vue";
import { diffData, isEmptyDiff, rebase, undoEntry } from "../../engine/diff";
import { runGuarded, takeUndo, undoAfter, undoModeFor } from "../../engine/policy";
import { currentRun, editRoutine as engineEditRoutine, isRunning, isWait, place, readRoutine, readRun, runVerb } from "../../engine/run";
import { copiedWords, copyFromLibrary as engineCopyFromLibrary, copyOwned, keepCopy, library, usesYour } from "../../engine/library";
import { noticeFor, runnerView } from "../../engine/runView";
import { beginDraft, cancelDraft as engineCancelDraft, draftData, draftEdit, draftOf, saveDraft as engineSaveDraft } from "../../engine/draft";
import { readNotation, writeNotation } from "../notation";
import { whatChanged } from "../../engine/said";
import { emptyData } from "../../engine/types";
import { fromBackup } from "../../engine/backup";
import { planImport } from "../../engine/importPlan";
import { loadAllMeta, loadData, loadMeta, loadWire, writeChanges } from "../persistence/runbookDb";
import { BACKUP_VERSION, backupHolds, mergeLines, planMerge, wireOfBackup } from "../importMerge";
import { applyWireUndo, diffWire, emptyWire, isEmptyWireDiff, legacyWire, mergeLegacy, readWire, rebaseWire, trimHandoffs, withRecords, wireUndo } from "../wire";
import { closeLeftOpen, withSittings } from "../sittings";
import { asksOf, givenOf, withAsk, withAskTaken, withGiven, withoutAsk, withoutGiven } from "../asks";
import { createRequest, newHandoffId, normalizeReply } from "../../handoff/handoffModel.js";
import { getTool } from "../../handoff/toolRegistry.js";
import { readFocusContexts } from "../persistence/focusContexts";
import { readOldWorkflows, wasSeeded } from "../persistence/oldWorkflows";
import { importContexts } from "../focusImport";
import { importWorkflows as bringInWorkflows } from "../workflowImport";
import { callInto as engineCallInto, verbInto, keptVerbRoutine, keptForLines, linesAsAny, linesHaveShape, linesInto, linesUnder, routineFromSteps, stepsInto, writeLocal } from "../fromSteps";
import { applyMeta, draftChanged, draftMeta, metaCount, withMeta } from "../routineMeta";
import { openLoopsForRunbook } from "../openLoops";
import { declareAll } from "../declare";
import { correctEntry as correctedEntry } from "../log";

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
/** The meta record that says the shell's requests and shelf were brought in from localStorage (slice 5). */
const WIRE_IMPORT = "wireImport";
/** The meta record that holds the runbook's settings (slice 5): `{ key, time }`. */
const SETTINGS = "settings";
let handoffSeq = 0;
const toolName = (id) => getTool(id)?.name ?? "another tool";

const q = (words) => `“${words ?? ""}”`;
const own = (records, id) => (records && Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);
const settingsFrom = (meta) => ({ time: meta?.time === true });
const copyOf = (record) => JSON.parse(JSON.stringify(record));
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
/** The item the innermost For every a run is in is on, as words ("the dancer"); "this item" when it has none. */
function itemOf(data, runId) {
  const run = readRun(data, runId);
  const frames = (run && place(data, run)?.frames) || [];
  return [...frames].reverse().find((f) => typeof f.eachText === "string" && f.eachText)?.eachText ?? "this item";
}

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
    case "nextItem": return `Moved on from ${q(itemOf(before, runId))}`;
    case "back": return `Back to ${q(stepOf(after, runId))}`;
    case "jump": return `On ${q(stepOf(after, runId))}`;
    case "done": return `Done with ${name}`;
    case "setLabel": return "Label changed";
    case "task": return `Added ${q(action.words?.trim())}`;
    case "taskWords": return `Changed ${q(action.words?.trim())}`;
    case "taskOff": return action.how === "remove" ? `Removed ${name}` : `Done: ${name}`;
    case "push": return `${name} is on the queue`;
    case "pushPart": return "Put on the queue";
    case "park": return "Parked";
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
  /** A checked backup waiting for Bring in or Cancel: { incoming, incomingWire, basis, basisWire, plan, holds, lines, dateRange } or null. */
  const importPreview = shallowRef(null);
  /** What the last action did: { text, undo (the Undo slot holds it), at } or null. */
  const notice = shallowRef(null);
  /** The one-time import of Focus's contexts, once done: { at, report } (the meta record), else null. */
  const focusImport = shallowRef(null);
  /** The one-time import of the library's workflows, once done: { at, found, report } (the meta record), else null. */
  const workflowsImport = shallowRef(null);
  /** Meta records to write with the next save (in the same transaction as the data). */
  let pendingMeta = [];
  /** The shell's records (wire.js): the requests between tools and the shelf. Replaced, never mutated. */
  const wire = shallowRef(emptyWire());
  /** What of the wire is saved (as far as this tab knows). */
  let savedWire = wire.value;
  /** The settings (meta `settings`): `time`, whether sittings are recorded. Off by default. */
  const settings = shallowRef({ time: false });
  /** The one-time move of the shell's records out of localStorage, once done (the meta record), else null. */
  const wireImport = shallowRef(null);

  /**
   * A notice, only when it is worth interrupting for: it carries Undo, or it reports what happened out of sight
   * (`elsewhere`: another tool answered, something was brought in). A move the screen already shows ("Started…",
   * "Next…", "Stopped editing…") says nothing: the person watched it happen, and a notice covers the screen on a phone.
   */
  function say(text, undoable = false, elsewhere = false) {
    // (Saying nothing still clears the last notice: its Undo was for the action before this one.)
    notice.value = text && (undoable || elsewhere) ? { text, undo: undoable, at: Date.now() } : null;
  }

  // A notice whose Undo has gone (another action took the slot, or emptied it) goes with it: left up, it only narrated
  // what was done, over the screen (Revision 72: "Made “X”" stayed over the routine's title once Edit began).
  watch(
    undo,
    (u) => {
      if (!u && notice.value?.undo) notice.value = null;
    },
    { flush: "sync" },
  );

  const openLoops = computed(() => openLoopsForRunbook(data.value, wire.value));

  // ── saving ──
  // Every disk operation goes through one chain, so a write and a re-read never interleave.
  let chain = Promise.resolve();
  const serial = (op) => (chain = chain.then(op, op));
  let channel = null;

  async function writePending() {
    const target = data.value;
    const targetWire = wire.value;
    const meta = pendingMeta;
    if (target === saved && targetWire === savedWire && !meta.length) return;
    const changes = diffData(saved, target);
    const wireChanges = diffWire(savedWire, targetWire);
    if (isEmptyDiff(changes) && isEmptyWireDiff(wireChanges) && !meta.length) {
      saved = target;
      savedWire = targetWire;
      return;
    }
    try {
      await writeChanges(changes, meta, wireChanges);
      pendingMeta = pendingMeta.filter((m) => !meta.includes(m));
      saved = target;
      savedWire = targetWire;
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

  /**
   * Puts a result in the store and saves it, with the shell's records changed beside it (`nextWire`), in one write.
   * Changed data gets its sittings kept to the rule (sittings.js) on the way in.
   */
  function commit(next, nextWire = wire.value) {
    // Revision 63: a routine always says what it takes and gives; one made or brought in without is given its reading.
    if (next !== data.value) next = declareAll(withSittings(next, new Date().toISOString(), settings.value.time));
    if (next === data.value && nextWire === wire.value) return;
    data.value = next;
    wire.value = nextWire;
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
          const loadedWire = readWire(await loadWire());
          data.value = loaded;
          saved = loaded;
          wire.value = loadedWire;
          savedWire = loadedWire;
          focusImport.value = await loadMeta(FOCUS_IMPORT);
          workflowsImport.value = await loadMeta(WORKFLOWS_IMPORT);
          settings.value = settingsFrom(await loadMeta(SETTINGS));
          wireImport.value = await loadMeta(WIRE_IMPORT);
          // Once: the requests and the shelf from localStorage (kept there untouched; the meta record says it was done).
          if (!wireImport.value) {
            const legacy = legacyWire((key) => globalThis.localStorage?.getItem(key) ?? null);
            const record = {
              key: WIRE_IMPORT,
              at: new Date().toISOString(),
              found: legacy.found,
              brought: { handoffs: Object.keys(legacy.wire.handoffs).length, shelf: Object.keys(legacy.wire.shelf).length },
            };
            wire.value = mergeLegacy(wire.value, legacy.wire);
            pendingMeta = [...pendingMeta, record];
            wireImport.value = record;
          }
          // A sitting left open (the tab closed mid-work) is closed at its run's last touch.
          data.value = closeLeftOpen(data.value, new Date().toISOString());
          // Revision 63, once for routines made before it: each is given what its steps read now (saved below).
          data.value = declareAll(data.value);
          await writePending();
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
      const set = await loadMeta(SETTINGS).catch(() => null);
      if (set) settings.value = settingsFrom(set);
      const loadedWire = await loadWire().catch(() => null);
      const r = rebase(saved, data.value, loaded);
      saved = r.saved;
      if (r.changed) {
        data.value = r.data;
        undo.value = null;
      }
      if (loadedWire) {
        const w = rebaseWire(savedWire, wire.value, loadedWire);
        savedWire = w.saved;
        if (w.changed) {
          wire.value = w.wire;
          undo.value = null;
        }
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
  // Revision 124: inside a For every, this item's round ended where it stands and on to the next item (with an Undo).
  // `given`: what was typed for what the round gives and had not been given.
  const nextItem = ({ runId, given } = {}) => act({ kind: "nextItem", runId, ...(given?.length && { given }) });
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
      return { ok: true, runId, ended: true };
    }
    const r = act({ kind: "done", runId, whole: true });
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
    return { ok: true, runId: made.runId, routineId: made.routineId };
  }
  const editTask = ({ runId, words } = {}) => act({ kind: "taskWords", runId, words });
  const taskOff = ({ runId, how = "done" } = {}) => act({ kind: "taskOff", runId, how });
  const takePart = ({ runId, level, part } = {}) => act({ kind: "part", runId, level, part });
  /** Threads (Revision 121): Park — the part the run is in put down with a note of where you left off; the run back on its block's row. */
  const parkPart = ({ runId, note = "" } = {}) => act({ kind: "park", runId, note });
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
   * Decompose written as a routine (Revision 100's lines in Focus): the step `item` of `seq` broken down into `text`,
   * read with the values the run already has (`known`): "For every �:" blocks and values in braces. Lines that are only
   * plain steps go as Decompose does. Refused `lines` (with the problems) while a problem keeps them from being written.
   * One write, one Undo ("Broke down �").
   */
  function decomposeLines({ seq, item, text, known = [] } = {}) {
    if (!ready.value) return LOADING;
    const read = readNotation(text, { known, routines: keptForLines(data.value), inline: true });
    if (!linesHaveShape(read)) return decompose({ seq, item, steps: String(text ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean) });
    if (read.blocking) return { ok: false, reason: "lines", problems: read.problems.filter((p) => p.blocking) };
    const before = data.value;
    const what = whatChanged(before, { kind: "editRoutine", routineId: seq, edit: { kind: "breakDown", item, steps: [] } });
    const r = linesInto(before, seq, item, read, makeEnv);
    if (!r.ok) return { ok: false, reason: r.reason };
    // Lines that open on a block ("For every …:", "In any order:") leave the run on the step they are under: it goes
    // into them, as Start says (Revision 121), in the same write and under the same Undo.
    let after = r.data;
    const cur = currentRun(after);
    const v = cur ? runnerView(after, cur.id) : null;
    if (v && v.step.seq === seq && v.step.itemId === item && v.moves.stepIn) {
      const into = runVerb(after, { kind: "stepIn", runId: cur.id }, makeEnv());
      if (into.ok) after = into.data;
    }
    commit(after);
    undo.value = { entry: undoEntry(before, after), said: what, verb: "editRoutine" };
    say(what, true);
    return { ok: true, seq: r.seq };
  }

  /**
   * Break down's lines kept as how the step's verb is done (Revision 120's follow-up, "Keep as how I skim"): a kept
   * routine of them, named by the verb and taking what the step hands it, which the step then runs. One write, one Undo.
   * Refused `lines` (with the problems) while a problem keeps them from being written.
   */
  function keepAsVerb({ seq, item, text, known = [], words } = {}) {
    if (!ready.value) return LOADING;
    const before = data.value;
    const r = verbInto(before, seq, item, text, known, words, makeEnv);
    if (!r.ok) return { ok: false, reason: r.reason, ...(r.problems && { problems: r.problems }) };
    const what = `Kept as “${before === r.data ? "" : r.data.routines[r.routineId]?.words ?? ""}”`;
    commit(r.data);
    undo.value = { entry: undoEntry(before, r.data), said: what, verb: "editRoutine" };
    say(what, true);
    return { ok: true, seq: r.seq, item: r.item, routineId: r.routineId };
  }

  /**
   * Lines kept as how a step's verb is done, with no step of the runbook's to run them (ThinkPad's Break it down, whose
   * thread works the lines): a kept routine, keptVerbRoutine, with Undo. Refused as keptVerbRoutine refuses.
   */
  function keepVerb({ text, words, known = [] } = {}) {
    if (!ready.value) return LOADING;
    const before = data.value;
    const r = keptVerbRoutine(before, text, known, words, makeEnv);
    if (!r.ok) return { ok: false, reason: r.reason, ...(r.problems && { problems: r.problems }) };
    const what = `Kept as “${r.data.routines[r.routineId]?.words ?? ""}”`;
    commit(r.data);
    undo.value = { entry: undoEntry(before, r.data), said: what, verb: "editRoutine" };
    say(what, true, true);
    return { ok: true, routineId: r.routineId, said: what };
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
    return { ok: true, runId: started.runId, routineId: made.routineId };
  }

  /**
   * A routine chosen for the step `item` of `seq` (Focus asked the library for steps): the step broken down into one
   * step that runs the routine (a call), so the step keeps its words and the routine runs inside it, its values handed
   * back to it. A run on that step is then on the call. One write, one Undo. Answers { ok, seq, item: the call's }.
   */
  function callInto({ seq, item, routineId, hand } = {}) {
    if (!ready.value) return LOADING;
    const before = data.value;
    const what = whatChanged(before, { kind: "editRoutine", routineId: seq, edit: { kind: "breakDown", item, steps: [] } });
    const r = engineCallInto(before, seq, item, routineId, makeEnv, hand);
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

  /**
   * Make it a way of working (Revision 76): a goal's own method (`routineId`, its owned routine) kept in the person's
   * routines under `words`, with everything it calls. With Undo. Answers { ok, routineId, made } or the engine's reason
   * ("empty", "same-name", "gone").
   */
  function keepWay({ routineId, words } = {}) {
    if (!ready.value) return LOADING;
    const before = data.value;
    const r = keepCopy(before, routineId, makeEnv(), typeof words === "string" ? words : "");
    if (!r.ok) return { ok: false, reason: r.reason ?? "cannot" };
    commit(r.data);
    const said = `Kept as ${q(readRoutine(r.data, r.routineId).words)}, in Routines`;
    undo.value = { entry: undoEntry(before, r.data), said, verb: "keep" };
    say(said, true);
    return { ok: true, routineId: r.routineId, made: r.made ?? [] };
  }

  /**
   * Copy from the library (Routines' Library view): the shipped routine `libId` becomes the person's own, under its name,
   * with what it calls (their own routine of a name it calls is used as it is). One write, with Undo. Answers { ok,
   * routineId, made } or the engine's reason ("same-name": the name is theirs already; "gone"); refused, nothing is written.
   */
  function copyFromLibrary({ libId } = {}) {
    if (!ready.value) return LOADING;
    const before = data.value;
    const r = engineCopyFromLibrary(before, libId, makeEnv());
    if (!r.ok) return { ok: false, reason: r.reason ?? "cannot" };
    commit(r.data);
    const said = `${copiedWords(r)}${usesYour(r)}`;
    undo.value = { entry: undoEntry(before, r.data), said, verb: "copy" };
    say(said, true);
    return { ok: true, routineId: r.routineId, made: r.made ?? [] };
  }

  // ── Goals (slice 5): a goal's run, and the tool that lists it ──

  /**
   * A goal's run: from the person's routine `routineId`; else their own routine of the library routine `libId`'s name
   * (so what they changed in it carries on); else a copy of that library routine. The run is started (the one running
   * put down), marked as listed by `owner` (an opaque id: `ownedBy`, so Home lists it there and not as a Focus run),
   * and its first step given `aim` and passed, in one write. No Undo (it is started; the goal ends it). Answers
   * { ok, routineId, runId, copied }.
   */
  /**
   * A goal's run (Revision 71): on the goal's own copy of its method, made from `routineId` (an earlier goal's, "start
   * from how I did it": the way changes carry on), else the library's template (`libId`), so a new goal has the
   * template's current words. The copy is the goal's (`owner`): a change to it reaches no other goal, and neither source
   * changes. The run is marked as the goal's, and its first step is given the aim.
   */
  function startGoalRun({ routineId, libId, owner, aim, given } = {}) {
    if (!ready.value) return LOADING;
    const env = makeEnv();
    let d = data.value;
    const live = (id) => (id && readRoutine(d, id)?.named && !readRoutine(d, id).removedAt ? id : null);
    const theirs = live(routineId);
    let rid = null;
    let copied = false;
    if (owner) {
      const c = theirs ? copyOwned(d, d, theirs, env, owner) : libId ? copyOwned(d, library().data, libId, env, owner) : { ok: false, reason: "gone" };
      if (!c.ok) return { ok: false, reason: c.reason ?? "cannot" };
      d = c.data;
      rid = c.routineId;
      copied = true;
    } else rid = theirs;
    if (!rid) return { ok: false, reason: "gone" };
    const started = runVerb(putDownRunning(d, null, env), { kind: "start", routineId: rid }, env);
    if (!started.ok) return { ok: false, reason: started.reason ?? "cannot" };
    const runId = started.runId;
    d = started.data;
    d = withRun(d, { ...d.runs[runId], ...(owner && { ownedBy: owner }) });
    const words = String(aim ?? "").trim();
    const first = place(d, readRun(d, runId))?.item;
    // A way run as a part (Revision 75): what it takes, given at its first step, which stays where it is.
    for (const g of Array.isArray(given) ? given : []) {
      const items = (g?.items ?? []).filter((x) => String(x).trim());
      if (!first || !g?.name || !items.length) continue;
      const r = runVerb(d, { kind: "value", runId, name: g.name, text: items.join("\n"), items, item: first.id }, env);
      if (r.ok) d = r.data;
    }
    if (words && first) {
      const given = runVerb(d, { kind: "value", runId, name: "aim", text: words, item: first.id }, env);
      if (given.ok) {
        const on = runVerb(given.data, { kind: "next", runId }, env);
        d = on.ok ? on.data : given.data;
      }
    }
    commit(d);
    undo.value = null;
    return { ok: true, routineId: rid, runId, copied };
  }

  /**
   * A change another view worked out from the data as it was (`from`, which must still be the data: nothing in between),
   * made (`to`) in one write, with one Undo (Goals slice 6b: Change how this goes). `said`: the notice.
   */
  function applyComputed({ from, to, said = "" } = {}) {
    if (!ready.value) return LOADING;
    if (from !== data.value) return { ok: false, reason: "changed" };
    if (!to || to === from) return { ok: false, reason: "cannot" };
    commit(to);
    undo.value = { entry: undoEntry(from, to), said, verb: "change" };
    say(said, true);
    return { ok: true };
  }

  /** The tool that lists a run (`ownedBy`): set, or cleared (null) so it is listed as a run of its own again. */
  function setRunOwner({ runId, owner = null } = {}) {
    if (!ready.value) return LOADING;
    const raw = data.value.runs[runId];
    if (!raw) return { ok: false, reason: "gone" };
    if ((raw.ownedBy ?? null) === owner) return { ok: true, changed: false };
    const { ownedBy: _o, ...rest } = raw;
    commit(withRun(data.value, owner ? { ...rest, ownedBy: owner } : rest));
    return { ok: true, changed: true };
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

  // ── a run step asking another tool (slice 5) ──

  /** The data with one raw run replaced. */
  const withRun = (d, raw) => ({ ...d, runs: { ...d.runs, [raw.id]: raw } });

  /** The step words of item `item` in routine `seq` ("" when not found). */
  function stepWords(d, seq, item) {
    const r = own(d.routines, seq);
    const row = (Array.isArray(r?.items) ? r.items : []).find((i) => i && i.id === item);
    return row ? (row.text ?? row.wait ?? own(d.routines, row.ref)?.words ?? "") : "";
  }

  /**
   * A step of a run asks another tool (`message`: the request's `to`, `want`, `text`, `context`, `steps`, `tag`): the
   * request is made and the run waits on it (`focus.asks`), in one write, with one Undo that takes both back. A step may
   * wait on several. Answers { ok, handoff } (a copy of the request), or a refusal.
   */
  function askFrom({ runId, item, seq, message } = {}) {
    if (!ready.value) return LOADING;
    const raw = own(data.value.runs, runId);
    if (!raw || raw.endedAt) return { ok: false, reason: raw ? "ended" : "gone" };
    if (typeof item !== "string" || !item) return { ok: false, reason: "cannot" };
    const now = new Date().toISOString();
    const request = createRequest({ ...message, replyTo: { tool: "focus", ref: `${runId}/${item}` } }, { id: newHandoffId(now, handoffSeq++), now });
    if (!request) return { ok: false, reason: "cannot" };
    const before = data.value;
    const beforeWire = wire.value;
    const next = withRun(before, withAsk(raw, { id: request.id, item, seq, want: request.want, to: request.to.tool, at: now }));
    const nextWire = trimHandoffs(withRecords(beforeWire, "handoffs", { [request.id]: request }));
    const said = `Asked ${toolName(request.to.tool)}: ${q(request.text)}`;
    commit(next, nextWire);
    undo.value = { entry: undoEntry(before, next), wire: wireUndo(beforeWire, nextWire), said, verb: "ask" };
    say(said, true);
    return { ok: true, handoff: copyOf(request) };
  }

  /**
   * Stop waiting on request `id` the run sent: the request ends as abandoned (nothing can take it later) and the run
   * no longer waits on it, in one write, with Undo.
   */
  function stopAsk({ runId, id } = {}) {
    if (!ready.value) return LOADING;
    const raw = own(data.value.runs, runId);
    const h = own(wire.value.handoffs, id);
    const before = data.value;
    const beforeWire = wire.value;
    const next = raw ? withRun(before, withoutAsk(raw, id)) : before;
    const nextRaw = next === before ? raw : next.runs[runId];
    const now = new Date().toISOString();
    const nextWire = h && !h.reply
      ? withRecords(beforeWire, "handoffs", { [id]: { ...h, consumedAt: h.consumedAt ?? now, reply: normalizeReply({ outcome: "abandoned", at: now }, h) } })
      : beforeWire;
    if (nextRaw === raw && nextWire === beforeWire) return { ok: false, reason: "gone" };
    const said = `Stopped waiting on ${toolName(h?.to?.tool)}`;
    commit(next, nextWire);
    undo.value = { entry: undoEntry(before, next), wire: wireUndo(beforeWire, nextWire), said, verb: "stopAsk" };
    say(said, true);
    return { ok: true };
  }

  /** The words a reply gives as a step's value: its line, else its words' first line, else its link's name. */
  function replyWords(reply) {
    return (reply.text || reply.artifact?.words?.split("\n").find((l) => l.trim()) || reply.artifact?.link?.name || "").trim();
  }

  /**
   * The reply to request `id` taken into the run: what came back is given to the step that asked (its words and its
   * artifact, `focus.given`), and the run stops waiting on it. A reply that carries steps keeps the ask, marked `taken`,
   * until the steps are taken up or put aside (`endAsk`). When the run is on that step and the step gives a value, the reply's words are
   * that value (the engine's own value verb; answers to "think" only). No Undo: a given entry is removed with `removeGiven`. A request that is
   * gone ends the ask too. Answers { ok, outcome, steps }.
   */
  function takeReply({ runId, id } = {}) {
    if (!ready.value) return LOADING;
    const raw = own(data.value.runs, runId);
    const ask = raw ? asksOf(raw).find((a) => a.id === id) : undefined;
    if (!ask) return { ok: false, reason: "gone" };
    if (ask.taken) return { ok: true, outcome: "resolved", steps: true };
    const h = own(wire.value.handoffs, id);
    if (!h) {
      commit(withRun(data.value, withoutAsk(raw, id)));
      return { ok: true, outcome: "gone", steps: false };
    }
    const reply = h.reply;
    if (!reply) return { ok: false, reason: "waiting" };
    const ref = h.replyTo?.ref ?? "";
    const item = ask.item ?? (ref.includes("/") ? ref.slice(ref.indexOf("/") + 1) : null);
    const steps = reply.outcome !== "abandoned" && Array.isArray(reply.steps) && reply.steps.length > 0;
    const words = replyWords(reply);
    let nextRaw = raw;
    // A routine chosen for the step comes back as its steps (and its name): the steps are what it gives.
    const gives = reply.outcome !== "abandoned" && item && (reply.artifact || (reply.text && h.want !== "choose-steps"));
    if (gives) {
      nextRaw = withGiven(nextRaw, {
        id: newId(), item, step: h.text, from: h.to.tool, outcome: reply.outcome,
        text: reply.text, artifact: reply.artifact, handoff: id, at: reply.at ?? new Date().toISOString(),
      });
    }
    nextRaw = steps ? withAskTaken(nextRaw, id, new Date().toISOString()) : withoutAsk(nextRaw, id);
    let next = nextRaw === raw ? data.value : withRun(data.value, nextRaw);
    // Only an answer to "think" is the step's value: a kept routine's name is not what the step gives.
    if (gives && reply.outcome === "resolved" && words && h.want === "think") {
      const run = readRun(next, runId);
      const at = run && !run.endedAt ? place(next, run) : undefined;
      const out = at?.item?.id === item && typeof at.item.out === "string" ? at.item.out : null;
      if (out) {
        const r = runVerb(next, { kind: "value", runId, name: out, text: words, item }, makeEnv());
        if (r.ok) next = r.data;
      }
    }
    commit(next);
    const who = toolName(h.to.tool);
    if (reply.outcome === "abandoned") say(`${who} did not take ${q(h.text)}`, false, true);
    else if (reply.outcome === "question") say(`${who} asks back about ${q(h.text)}`, false, true);
    else say(`${who} answered ${q(h.text)}`, false, true);
    return { ok: true, outcome: reply.outcome, steps };
  }

  /** The run no longer waits on request `id` (its steps were taken up, or put aside). No Undo, no notice. */
  function endAsk({ runId, id } = {}) {
    if (!ready.value) return LOADING;
    const raw = own(data.value.runs, runId);
    if (!raw) return { ok: false, reason: "gone" };
    commit(withRun(data.value, withoutAsk(raw, id)));
    return { ok: true };
  }

  /** The person gives a step something to keep: words and/or a link (`{ name, where }`). With Undo. */
  function giveArtifact({ runId, item, seq, words, link } = {}) {
    if (!ready.value) return LOADING;
    const raw = own(data.value.runs, runId);
    if (!raw || raw.endedAt) return { ok: false, reason: raw ? "ended" : "gone" };
    const step = stepWords(data.value, seq, item);
    const nextRaw = withGiven(raw, { id: newId(), item, step, from: "you", artifact: { words, link }, at: new Date().toISOString() });
    if (nextRaw === raw) return { ok: false, reason: "empty" };
    const before = data.value;
    const next = withRun(before, nextRaw);
    const said = link?.where ? `Kept a link on ${q(step)}` : `Kept words on ${q(step)}`;
    commit(next);
    undo.value = { entry: undoEntry(before, next), said, verb: "give" };
    say(said, true);
    return { ok: true };
  }

  /** Remove something a step was given (a reply's words, or the person's own). With Undo. */
  function removeGiven({ runId, id } = {}) {
    if (!ready.value) return LOADING;
    const raw = own(data.value.runs, runId);
    const entry = raw ? givenOf(raw).find((g) => g.id === id) : undefined;
    if (!entry) return { ok: false, reason: "gone" };
    const before = data.value;
    const next = withRun(before, withoutGiven(raw, id));
    const said = `Removed it from ${q(entry.step)}`;
    commit(next);
    undo.value = { entry: undoEntry(before, next), said, verb: "removeGiven" };
    say(said, true);
    return { ok: true };
  }

  /**
   * Log (Revision 95): one part of an entry corrected in place, in the ended run's kept record (log.js). With Undo.
   * `each`: the item's place in the list, for a run that went through one.
   */
  function correctEntry({ runId, each, name, text } = {}) {
    if (!ready.value) return LOADING;
    const raw = own(data.value.runs, runId);
    if (!raw) return { ok: false, reason: "gone" };
    if (!raw.endedAt) return { ok: false, reason: "cannot" };
    const before = data.value;
    const next = correctedEntry(before, { runId, each, name, text }, new Date().toISOString());
    if (next === before) return { ok: true, changed: false };
    const said = "Entry corrected";
    commit(next);
    undo.value = { entry: undoEntry(before, next), said, verb: "correct" };
    say(said, true);
    return { ok: true, changed: true };
  }

  // ── the shell's records (requests between tools, the shelf), for their own stores ──

  /** A change to the shell's records (`wire`, from the handoff or shelf store), saved. Refused `loading` until read. */
  function putWire({ wire: next } = {}) {
    if (!ready.value) return LOADING;
    if (!next || next === wire.value) return { ok: true, changed: false };
    commit(data.value, trimHandoffs(next));
    return { ok: true, changed: true };
  }

  // ── settings ──

  /**
   * Record time (sittings) on runs, or stop. Off by default. Turning it on opens a sitting on the run that is running;
   * turning it off closes any that is open, at once. Kept in `meta` (`settings`).
   */
  function setRecordTime({ on } = {}) {
    if (!ready.value) return LOADING;
    const value = on === true;
    if (settings.value.time === value) return { ok: true, changed: false };
    settings.value = { time: value };
    pendingMeta = [...pendingMeta, { key: SETTINGS, time: value }];
    commit(withSittings(data.value, new Date().toISOString(), value));
    void flush();
    return { ok: true, changed: true };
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
        if (n) say(`Brought in ${n} Focus ${n === 1 ? "context" : "contexts"} as runs`, false, true);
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
        if (n) say(`Brought in ${n} ${n === 1 ? "workflow" : "workflows"} as routines`, false, true);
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
    // (No notice: the screen says it is being edited, and a notice at the top covered the routine's title on a phone.)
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
    // Lines typed and not yet written (Revision 100): written into the draft first, then saved with it.
    const typed = draftMeta(data.value, routineId).lines;
    if (typeof typed === "string") {
      const w = writeLines({ routineId, text: typed });
      if (!w.ok) return w;
    }
    const changed = draftChanged(data.value, routineId);
    const meta = draftMeta(data.value, routineId);
    let r = engineSaveDraft(data.value, routineId, makeEnv(), !!anyway);
    if (r.ok && changed) r = { ...r, data: applyMeta(r.data, routineId, meta, { bump: true }) };
    const out = drafted(routineId, r, changed ? `Saved “${data.value.routines[routineId]?.words ?? ""}”` : undefined);
    return out;
  }

  /** Cancel: the draft thrown away; when it held changes, with an Undo that brings it back. */
  function cancelDraft({ routineId } = {}) {
    if (!ready.value) return LOADING;
    const changed = draftChanged(data.value, routineId);
    const r = engineCancelDraft(data.value, routineId);
    const out = drafted(routineId, r, changed ? `Discarded changes to “${data.value.routines[routineId]?.words ?? ""}”` : undefined);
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

  /**
   * Lines being typed (Revision 100): kept in the draft as they are typed, so leaving the screen or a reload keeps them,
   * and Cancel drops them with the draft. No notice, no Undo of its own: Save writes them (writeLines).
   */
  function keepLines({ routineId, text } = {}) {
    if (!ready.value) return LOADING;
    const r = withMeta(data.value, routineId, { lines: typeof text === "string" ? text : null });
    if (!r.ok) return { ok: false, reason: r.reason };
    if (r.data !== data.value) commit(r.data);
    return { ok: true, routineId };
  }

  /**
   * The draft made to say these lines (Revision 100, notation.js): the engine edits that make the routine say them go
   * into the draft (steps whose words did not change are kept), each line's sentence is kept beside its step, and the
   * typed text is let go. Refused `lines` (with the problems) while a problem keeps them from being written.
   */
  function writeLines({ routineId, text } = {}) {
    if (!ready.value) return LOADING;
    if (!draftOf(data.value, routineId)) return { ok: false, reason: "no-draft" };
    // (Revision 118: "To …:" blocks are written here too, each a routine kept inside this one. Revision 120: a line with
    // quoted words or a value runs another routine by its words, a kept one or a block written in another routine.)
    const read = readNotation(text, { inline: true, linkMarked: true, routines: keptForLines(data.value, routineId) });
    if (read.blocking) return { ok: false, reason: "lines", problems: read.problems.filter((p) => p.blocking) };
    const before = data.value;
    const env = makeEnv();
    let cur = before;
    const apply = (_view, seq, edit) => {
      const ids = [];
      const rec = { now: env.now, id: () => {
        const x = env.id();
        ids.push(x);
        return x;
      } };
      const r = draftEdit(cur, routineId, { seq, edit }, rec);
      if (!r.ok) return { ok: false, reason: r.reason };
      cur = r.data;
      return { ok: true, data: r.view, ids };
    };
    const local = writeLocal(draftData(before, routineId), routineId, read.tree, apply);
    if (!local.ok) return { ok: false, reason: local.reason ?? "cannot" };
    const w = writeNotation(local.data, routineId, { ...read, tree: local.tree }, apply);
    if (!w.ok) return { ok: false, reason: w.reason ?? "cannot" };
    let next = cur;
    for (const [item, said] of Object.entries(w.said)) {
      const m = withMeta(next, routineId, { item, said });
      if (m.ok) next = m.data;
    }
    next = withMeta(next, routineId, { lines: null }).data;
    if (next !== before) {
      commit(next);
      undo.value = { entry: undoEntry(before, next), said: "Wrote the lines", verb: "draftMeta" };
    }
    return { ok: true, routineId };
  }

  /**
   * Lines written into a routine's draft at one place (Revision 125, the Steps view's sheets, in the notation of
   * Revision 100): `item` given, that step of `seq` broken down into them ("Break it down"); none, an "In any order"
   * block of them at the end of `seq`. Read as Save reads lines, with the values `known` there. Plain lines are written
   * as they always were (one step each). Refused `lines` (with the problems) while a problem keeps them from being
   * written, `any-parts` for a part that is not a step. One Undo.
   */
  function draftLines({ routineId, seq = routineId, item, text, known = [] } = {}) {
    if (!ready.value) return LOADING;
    if (!draftOf(data.value, routineId)) return { ok: false, reason: "no-draft" };
    const read = readNotation(text, { known, inline: true, linkMarked: true, routines: keptForLines(data.value, routineId) });
    if (!read.tree.length) return { ok: false, reason: "empty" };
    if (read.blocking) return { ok: false, reason: "lines", problems: read.problems.filter((p) => p.blocking) };
    const before = data.value;
    const env = makeEnv();
    let cur = before;
    const apply = (_view, at, edit) => {
      const ids = [];
      const rec = { now: env.now, id: () => {
        const x = env.id();
        ids.push(x);
        return x;
      } };
      const r = draftEdit(cur, routineId, { seq: at, edit }, rec);
      if (!r.ok) return { ok: false, reason: r.reason };
      cur = r.data;
      return { ok: true, data: r.view, ids };
    };
    const view = draftData(before, routineId);
    const w = item ? linesUnder(view, seq, item, read, apply) : linesAsAny(view, seq, read, apply);
    if (!w.ok) return { ok: false, reason: w.reason ?? "cannot" };
    let next = cur;
    for (const [id, said] of Object.entries(w.said ?? {})) {
      const m = withMeta(next, routineId, { item: id, said });
      if (m.ok) next = m.data;
    }
    const what = item ? "Broke the step down" : "Added steps in any order";
    commit(next);
    undo.value = { entry: undoEntry(before, next), said: what, verb: "draftMeta" };
    say(what, true);
    return { ok: true, routineId, seq: w.seq };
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
    commit(back.data, slot.wire ? applyWireUndo(wire.value, slot.wire) : wire.value);
    say(`Undone: ${slot.said}`, !!undo.value);
    return { ok: true, said: slot.said };
  }

  // ── importing a backup, and exporting one ──
  //
  // Slice 6 (Revision 48): Bring in adds beside what is here and never removes (importMerge.js), since Focus's runs,
  // the routine library, the requests and the shelf share this database. The engine's import plan (`planImport`, the
  // runbook app's replace) is used only for the backup's date range; the merge is Mindstream's rule.

  function previewOf(basis, basisWire, incoming, incomingWire) {
    const plan = planMerge(basis, incoming, { here: basisWire, incoming: incomingWire });
    return {
      incoming,
      incomingWire,
      basis,
      basisWire,
      plan,
      holds: backupHolds(incoming, incomingWire),
      lines: mergeLines(plan),
      dateRange: planImport(emptyData(), incoming).dateRange ?? null,
    };
  }

  /**
   * Checks a backup (`{ app: "wanderment", … }`, the runbook app's or Mindstream's own export) and shows what Bring in
   * would add, rename, update and leave. Writes nothing.
   */
  function previewImport({ text } = {}) {
    if (!ready.value) return LOADING;
    const raw = typeof text === "string" ? text : "";
    let incoming;
    let incomingWire;
    try {
      incoming = fromBackup(raw);
      incomingWire = wireOfBackup(JSON.parse(raw));
    } catch (error) {
      return { ok: false, reason: "refused", message: error?.message ?? String(error) };
    }
    importPreview.value = previewOf(data.value, wire.value, incoming, incomingWire);
    return { ok: true, preview: importPreview.value };
  }

  /**
   * Bring in: the backup's records added beside what is here (importMerge.js), in one write, with one Undo that takes
   * all of it back. Refused `changed` (with the new preview) if anything changed since the preview, `identical` when
   * there is nothing to bring in.
   */
  function bringIn() {
    if (!ready.value) return LOADING;
    const p = importPreview.value;
    if (!p) return { ok: false, reason: "no-preview" };
    if (p.basis !== data.value || p.basisWire !== wire.value) {
      importPreview.value = previewOf(data.value, wire.value, p.incoming, p.incomingWire);
      return { ok: false, reason: "changed", preview: importPreview.value };
    }
    if (p.plan.nothing) return { ok: false, reason: "identical" };
    const before = data.value;
    const beforeWire = wire.value;
    const said = "Brought in the backup";
    undo.value = { entry: undoEntry(before, p.plan.data), wire: wireUndo(beforeWire, p.plan.wire), said, verb: "import" };
    importPreview.value = null;
    commit(p.plan.data, p.plan.wire);
    say(said, true);
    return { ok: true, counts: p.plan.counts, renamed: p.plan.renamed, starters: p.plan.starters };
  }

  /**
   * Export: everything in `mindstream_runbook` as one backup file, in the format Import reads (the runbook app's
   * `{ app, exportedAt, data }`), with Mindstream's own records beside it under `mindstream` (versioned: the requests,
   * the shelf, and the meta records). Writes nothing. Answers { ok, text, name }.
   */
  async function exportBackup({ now = new Date() } = {}) {
    if (!ready.value) return LOADING;
    await flush();
    let meta = [];
    try {
      meta = await loadAllMeta();
    } catch {
      meta = [];
    }
    const file = {
      app: "wanderment",
      exportedAt: now.toISOString(),
      data: copyOf(data.value),
      mindstream: { version: BACKUP_VERSION, handoffs: copyOf(wire.value.handoffs), shelf: copyOf(wire.value.shelf), meta: copyOf(meta) },
    };
    return { ok: true, text: JSON.stringify(file, null, 2), name: `mindstream-backup-${now.toISOString().slice(0, 10)}.json` };
  }

  /** Cancel: the preview goes; nothing was written. */
  function cancelImport() {
    const had = !!importPreview.value;
    importPreview.value = null;
    return { ok: had };
  }

  return {
    applyComputed,
    startGoalRun,
    setRunOwner,
    data,
    ready,
    loadError,
    saveError,
    undo,
    importPreview,
    notice,
    focusImport,
    workflowsImport,
    wire,
    wireImport,
    settings,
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
    nextItem,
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
    decomposeLines,
    startFromSteps,
    callInto,
    keepAsVerb,
    keepVerb,
    keepSteps,
    copyRoutine, keepWay, copyFromLibrary,
    editTask,
    taskOff,
    takePart,
    parkPart,
    editRoutine,
    linkRun,
    askFrom,
    stopAsk,
    takeReply,
    endAsk,
    giveArtifact,
    removeGiven,
    correctEntry,
    putWire,
    setRecordTime,
    importFocusContexts,
    importWorkflows,
    beginEdit,
    editDraft,
    editDraftMeta,
    keepLines,
    writeLines,
    draftLines,
    saveDraft,
    cancelDraft,
    undoLast,
    dismissNotice,
    previewImport,
    bringIn,
    cancelImport,
    exportBackup,
  };
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useRunbookStore, import.meta.hot));
}
