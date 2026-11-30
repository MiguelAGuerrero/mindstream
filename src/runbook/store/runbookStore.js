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
import { editRoutine as engineEditRoutine } from "../../engine/run";
import { beginDraft, cancelDraft as engineCancelDraft, draftEdit, draftOf, hasChanges, saveDraft as engineSaveDraft } from "../../engine/draft";
import { whatChanged } from "../../engine/said";
import { emptyData } from "../../engine/types";
import { fromBackup } from "../../engine/backup";
import { planImport } from "../../engine/importPlan";
import { importChanges, importHolds, importRemovesAll } from "../../engine/importText";
import { loadData, writeChanges } from "../persistence/runbookDb";
import { openLoopsForRunbook } from "../openLoops";

const CHANNEL = "mindstream_runbook";

function newId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `rb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** The env one action uses: the time now, and fresh ids. */
const makeEnv = () => ({ now: new Date().toISOString(), id: newId });

const LOADING = { ok: false, reason: "loading" };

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

  const openLoops = computed(() => openLoopsForRunbook(data.value));

  // ── saving ──
  // Every disk operation goes through one chain, so a write and a re-read never interleave.
  let chain = Promise.resolve();
  const serial = (op) => (chain = chain.then(op, op));
  let channel = null;

  async function writePending() {
    const target = data.value;
    if (target === saved) return;
    const changes = diffData(saved, target);
    if (isEmptyDiff(changes)) {
      saved = target;
      return;
    }
    try {
      await writeChanges(changes);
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
    const before = data.value;
    const env = makeEnv();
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
    commit(r.data);
    if (out.slot === "set") undo.value = { entry: out.entry, said: what, verb: action.kind };
    else if (out.slot === "clear") undo.value = null;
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
  const startRoutine = ({ routineId } = {}) => act({ kind: "start", routineId });
  const resumeRun = ({ runId, into } = {}) => act({ kind: "resume", runId, ...(into && { into: true }) });
  const planRun = ({ runId } = {}) => act({ kind: "plan", runId });
  const pauseRun = ({ runId, reason } = {}) => act({ kind: "pause", runId, ...(reason !== undefined && { reason }) });
  const setPauseReason = ({ runId, text = "" } = {}) => act({ kind: "reason", runId, text });
  const leaveRun = ({ runId } = {}) => act({ kind: "home", runId });
  const nextStep = ({ runId, owed, chunk } = {}) => act({ kind: "next", runId, ...(owed?.length && { owed }), ...(chunk && { chunk }) });
  const stepIn = ({ runId } = {}) => act({ kind: "stepIn", runId });
  const backTo = ({ runId } = {}) => act({ kind: "back", runId });
  // With an Undo (each replaces the slot), except a finished run (P-102: Done is final).
  const newRoutine = ({ words } = {}) => act({ kind: "new", words });
  const setRunLabel = ({ runId, label = "" } = {}) => act({ kind: "setLabel", runId, label });
  const doneLevel = ({ runId, owed, given } = {}) => act({ kind: "done", runId, ...(owed?.length && { owed }), ...(given?.length && { given }) });
  const endRun = ({ runId } = {}) => act({ kind: "done", runId, whole: true });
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
  const editTask = ({ runId, words } = {}) => act({ kind: "taskWords", runId, words });
  const taskOff = ({ runId, how = "done" } = {}) => act({ kind: "taskOff", runId, how });
  const takePart = ({ runId, level, part } = {}) => act({ kind: "part", runId, level, part });
  /** A Plan edit of a routine (Remove routine included: `edit.kind === "removeRoutine"`). */
  const editRoutine = ({ routineId, edit } = {}) => act({ kind: "editRoutine", routineId, edit });

  // ── drafts (Edit, then Save or Cancel) ──

  /** A draft's result put in the store; with `said`, it leaves an Undo that steps back through the draft. */
  function drafted(routineId, r, said) {
    if (!r.ok) return { ok: false, reason: r.reason ?? "cannot", ...(r.names && { names: r.names }) };
    const before = data.value;
    if (r.data !== before && said !== undefined) undo.value = { entry: undoEntry(before, r.data), said, verb: "draft", draft: routineId };
    commit(r.data);
    return { ok: true, routineId: r.routineId ?? routineId };
  }

  /** Edit: a draft of the routine begins (already one: as it is). Empties the Undo slot: nothing before it goes back into a draft. */
  function beginEdit({ routineId } = {}) {
    if (!ready.value) return LOADING;
    const r = beginDraft(data.value, routineId, makeEnv());
    if (!r.ok) return { ok: false, reason: r.reason ?? "cannot" };
    if (r.data !== data.value) undo.value = null;
    commit(r.data);
    return { ok: true, routineId };
  }

  /** One Plan edit into the routine's draft (`seq`: the sequence edited, the routine itself or one inside it). */
  function editDraft({ routineId, seq = routineId, edit } = {}) {
    if (!ready.value) return LOADING;
    const r = draftEdit(data.value, routineId, { seq, edit }, makeEnv());
    return drafted(routineId, r, r.ok ? (r.said ?? "") : undefined);
  }

  /** Save: the draft made the routine's, in one write, with one Undo. `anyway`: saved over changes made elsewhere. */
  function saveDraft({ routineId, anyway = false } = {}) {
    if (!ready.value) return LOADING;
    const had = draftOf(data.value, routineId);
    const r = engineSaveDraft(data.value, routineId, makeEnv(), !!anyway);
    return drafted(routineId, r, hasChanges(had) ? `Saved “${data.value.routines[routineId]?.words ?? ""}”` : undefined);
  }

  /** Cancel: the draft thrown away; when it held changes, with an Undo that brings it back. */
  function cancelDraft({ routineId } = {}) {
    if (!ready.value) return LOADING;
    const had = draftOf(data.value, routineId);
    const r = engineCancelDraft(data.value, routineId);
    return drafted(routineId, r, hasChanges(had) ? `Discarded changes to “${data.value.routines[routineId]?.words ?? ""}”` : undefined);
  }

  /** Undo: takes back the last undoable action (inside a draft, one edit at a time). */
  function undoLast() {
    if (!ready.value) return LOADING;
    const slot = undo.value;
    if (!slot) return { ok: false, reason: "nothing" };
    const back = takeUndo(data.value, slot.entry, slot.draft);
    undo.value = back.next ? { entry: back.next.entry, said: back.next.said, verb: "draft", draft: back.next.draft } : null;
    commit(back.data);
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
    editTask,
    taskOff,
    takePart,
    editRoutine,
    beginEdit,
    editDraft,
    saveDraft,
    cancelDraft,
    undoLast,
    previewImport,
    bringIn,
    cancelImport,
  };
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useRunbookStore, import.meta.hot));
}
