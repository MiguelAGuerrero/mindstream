// ---------------------------------------------------------------------------
// Pad store — imperative shell over the pure ThinkPad model.
//
// Owns the pad pool and current selection. Surface navigation, drafting, and
// drill-down all react to the surfaceThreadId pointer. Domain reducers stay pure in
// thinkPadModel; this store mints ids/timestamps and persists via padsDb.
// ---------------------------------------------------------------------------

import { stateAnswer as stateAnswerOnPad, takeBackAnswer as takeBackAnswerOnPad } from "../domain/answer";
import { topUnits } from "../domain/outline";
import { defineStore } from "pinia";
import {
  createPad,
  setTitle as setTitleOnPad,
  tagPadAnnotation as tagPadAnnotationOnPad,
  setStepOutput as setStepOutputOnPad,
  setStepTitleById as setStepTitleByIdOnPad,
  pushSurface as pushSurfaceOnPad,
  popSurface as popSurfaceOnPad,
  jumpToSurfaceIndex as jumpToSurfaceIndexOnPad,
  navigateToThread as navigateToThreadOnPad,
  surfaceThreadPath as surfaceThreadPathOnPad,
  drillIntoSpan as drillIntoSpanOnPad,
  discardThread as discardThreadOnPad,
  setPadText as setPadTextOnPad,
  hideSpan as hideSpanOnPad,
  revealHiddenInPad as revealHiddenInPadOnPad,
  reorderBlock as reorderBlockOnPad,
  promoteSpanToMove as promoteSpanToMoveOnPad,
  padForThread as padForThreadOnPad,
  stampDraft as stampDraftOnPad,
  stageStepOutput as stageStepOutputOnPad,
  advanceToNextDraft as advanceToNextDraftOnPad,
  enterReflect as enterReflectOnPad,
  leaveReflect as leaveReflectOnPad,
  resolveThreadIntoParent as resolveThreadIntoParentOnPad,
  stagedConflicts as stagedConflictsOnPad,
  addLink as addLinkOnPad,
  addPassageLink as addPassageLinkOnPad,
  removeLink as removeLinkOnPad,
  markNeedsSource as markNeedsSourceOnPad,
  removeNeedsSource as removeNeedsSourceOnPad,
  linksAt as linksAtOnPad,
  startSynthesis as startSynthesisOnPad,
  synthesisPicks as synthesisPicksOnPad,
  synthesisBusyIdeaIds as synthesisBusyIdeaIdsOnPad,
  pendingSyntheses as pendingSynthesesOnPad,
  connectionsOf as connectionsOnPad,
  moveUnits as moveUnitsOnPad,
  findThreadById as findThreadByIdOnPad,
  setIdeaGroup as setIdeaGroupOnPad,
  addPendingSlot as addPendingSlotOnPad,
  applySlot as applySlotOnPad,
  dropSlot as dropSlotOnPad,
  writeStepsInto as writeStepsIntoOnPad,
  routineAt as routineAtOnPad,
  setThreadView as setThreadViewOnPad,
  passRoutineStep as passRoutineStepOnPad,
  callFromStep as callFromStepOnPad,
  setRoutineAnswer as setRoutineAnswerOnPad,
  landReplyInto as landReplyIntoOnPad,
  withCaveats as withCaveatsOnPad,
  openLoopsFor as openLoopsForPad,
  exportPadMarkdown as exportPadMarkdownOnPad,
  unstageOutput as unstageOutputOnPad,
  openItems as openItemsOnPad,
  disposeOpenItem as disposeOpenItemOnPad,
  clearDisposition as clearDispositionOnPad,
  canResolve as canResolveOnPad,
  decidedItems as decidedItemsOnPad,
  setAsideThread as setAsideThreadOnPad,
  bringBackThread as bringBackThreadOnPad,
  threadIsOpen as threadIsOpenCheck,
} from "../domain/padDomain";
import { answerMove as answerMoveOnPad, removeMove as removeMoveOnPad } from "../domain/moveCards";
import { buildPadSnapshot, normalizePadRecord } from "../domain/padPersistenceMapper";
import { normalizeTagShortcuts, setTagShortcut, clearTagShortcut as clearTagShortcutInMap, withShippedMoves, movesOf, moveSteps } from "../domain/tagShortcuts";
import { revisionHistory } from "../domain/revisionHistory";
import { cleanSteps } from "../../handoff/steps.js";

// ThinkPad's own copy of the per-tag shortcuts (Revision 29), in this browser.
const SHORTCUTS_KEY = "mindstream.thinkpad.tagShortcuts";
function readShortcuts() {
  try { return withShippedMoves(normalizeTagShortcuts(JSON.parse(localStorage.getItem(SHORTCUTS_KEY) ?? "{}"))); } catch { return withShippedMoves({}); }
}
function writeShortcuts(map) {
  try { localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(map)); } catch { /* storage unavailable: keep in memory */ }
}
import { makeId, nowIso } from "./idClock";
import {
  upsertPad as upsertPadInDb,
  deletePad as deletePadInDb,
  clearPads as clearPadsInDb,
  getAllPads as getAllPadsFromDb,
} from "../persistence/padsDb";

function persistPadToDb(pad) {
  if (!pad) return;
  const snapshot = buildPadSnapshot(pad, { now: nowIso() });
  if (!snapshot) return;
  const plain = JSON.parse(JSON.stringify(snapshot));
  upsertPadInDb(plain).catch((error) => {
    console.error("Failed to persist pad.", error);
  });
}

function mergePads(inMemory, fromDb) {
  const byId = new Map(fromDb.map((c) => [c.id, c]));
  for (const pad of inMemory) {
    const loaded = byId.get(pad.id);
    if (!loaded) {
      byId.set(pad.id, pad);
      continue;
    }
    const memTime = +new Date(pad.updatedAt ?? 0);
    const dbTime = +new Date(loaded.updatedAt ?? 0);
    const memHasThreads = (pad.threads ?? []).length > 0;
    const dbHasThreads = (loaded.threads ?? []).length > 0;
    if (memTime > dbTime || (memHasThreads && !dbHasThreads)) {
      byId.set(pad.id, pad);
    }
  }
  return [...byId.values()];
}

export const usePadStore = defineStore("pad", {
  state: () => ({
    pads: [],
    currentPadId: null,
    isLoaded: false,
    viewingDraftN: null,
    // The draft just revealed by Next Draft, shown as a study beat (G7) until
    // dismissed or until you move to another level or pad. In memory only.
    studyTarget: null,
    // Per-tag workflow shortcuts (Revision 29), and the workflow last written
    // into a thread through "Workflow", so it can be offered as the shortcut.
    tagShortcuts: typeof localStorage === "undefined" ? withShippedMoves({}) : readShortcuts(),
    lastSlot: null,
    // A pad deleted from a quick-action menu waits here while its Undo is
    // offered; it leaves the lists at once and the store when the window ends.
    // In memory only: a reload before then keeps the pad.
    deletingPadId: null,
    // A move being removed (queue close-out-moves): { padId, threadId, hadWork }. Its card and its Home rows are
    // hidden while Undo is offered; finishRemoveMove makes the removal, undoRemoveMove keeps it. Removal waits so
    // that Undo also keeps the requests the thread sent (they are cancelled once it is gone, for good).
    removingMove: null,
    /** Undo for the last answer stated or taken back (Revision 95): { padId, answer, answers }, or null. */
    answerUndo: null,
  }),

  getters: {
    /** ThinkPad's open loops across every pad (Phase 4), reported for the workspace. */
    openLoops() {
      const r = this.removingMove;
      const gone = new Set();
      if (r) {
        const visit = (t) => { gone.add(t.id); (t.subThreads ?? []).forEach(visit); };
        const pad = this.pads.find((p) => p.id === r.padId);
        const t = pad && findThreadByIdOnPad(pad, r.threadId);
        if (t) visit(t);
      }
      return this.pads.flatMap((pad) => openLoopsForPad(pad))
        .filter((row) => !(r && row.place?.pad === r.padId && gone.has(row.place?.thread)));
    },

    /** The current pad as Markdown (Phase 4 export). */
    currentPadMarkdown() {
      return exportPadMarkdownOnPad(this.currentPad);
    },

    currentPad(state) {
      if (!state.currentPadId) return null;
      return state.pads.find((c) => c.id === state.currentPadId) ?? null;
    },

    currentThinkPad() {
      return this.currentPad?.doc ?? { text: "", annotations: [] };
    },

    surfaceHead() {
      return this.currentPad?.surfaceThreadId ?? null;
    },

    viewThreadId() {
      const head = this.surfaceHead;
      return typeof head === "string" && head ? head : null;
    },

    viewPad() {
      return (
        padForThreadOnPad(this.currentPad, this.surfaceHead)
        ?? { text: "", annotations: [] }
      );
    },

    threadPath() {
      return surfaceThreadPathOnPad(this.currentPad);
    },

    /** Undecided open items of a level (null = root document). Open-item gate. */
    openItemsAt() {
      return (padLocator = null) => openItemsOnPad(this.currentPad, padLocator);
    },

    /** Items of a level that already carry a decision (for undo in the gate). */
    decidedItemsAt() {
      return (padLocator = null) => decidedItemsOnPad(this.currentPad, padLocator);
    },

    /** How many undecided open items a level has — for the breadcrumb counts. */
    openCountAt() {
      return (padLocator = null) => openItemsOnPad(this.currentPad, padLocator).length;
    },

    /** Whether the thread on the surface may resolve up: converged and no open items. */
    canResolveSurface() {
      return canResolveOnPad(this.currentPad, this.surfaceHead);
    },

    isDraftFrozen() {
      return (this.viewPad?.phase ?? "stream") === "cultivate";
    },

    stagedOutputs() {
      return this.viewPad?.staged ?? [];
    },

    /** The moves on offer at a passage: each tag that has a routine, then the routines that tag nothing (Revision 79). */
    moves() {
      return movesOf(this.tagShortcuts);
    },

    /** Whether the surface is a synthesis thread (Revisions 19-22). */
    /** The routine the thread in view is running, with its view and result (Revision 79); null for a plain thread. */
    routineHere() {
      return this.currentPad && this.surfaceHead ? routineAtOnPad(this.currentPad, this.surfaceHead) : null;
    },

    /** The synthesis thread on the surface (null when the surface is not one). */
    synthesisThread() {
      if (!this.isSynthesisSurface) return null;
      return this.threadPath.find((t) => t.id === this.surfaceHead) ?? null;
    },

    isSynthesisSurface() {
      const head = this.surfaceHead;
      if (!head) return false;
      return !!this.threadPath.find((t) => t.id === head)?.synthesis;
    },

    /** The paragraphs the synthesis on the surface was opened on (Revision 80). */
    synthesisPicks() {
      if (!this.isSynthesisSurface) return [];
      return synthesisPicksOnPad(this.currentPad, this.surfaceHead);
    },


    /** Syntheses of the level in view not yet in its text: being written, or inserted for the next draft (Revision 82). */
    pendingSynthesesHere() {
      if (!this.currentPad || this.isDraftHistoryView) return [];
      return pendingSynthesesOnPad(this.currentPad, this.surfaceHead);
    },

    /** The connections in the level in view (queue 20261206-connect-as-insertion): [{ ideaId, picks }]. */
    connectionsHere() {
      if (!this.currentPad || this.isDraftHistoryView) return [];
      return connectionsOnPad(this.currentPad, this.surfaceHead);
    },

    /** Top-level paragraphs of the level in view, for selecting in place: [{ id, under, busy }] (Revision 82). */
    unitsHere() {
      const doc = this.viewPad;
      if (!this.currentPad || !doc) return [];
      const reflect = doc.phase === "cultivate";
      const busy = new Set(reflect ? synthesisBusyIdeaIdsOnPad(this.currentPad, this.surfaceHead) : []);
      return topUnits(reflect ? (doc.frozenIdeas ?? doc.ideas ?? []) : (doc.ideas ?? []), doc.groups)
        .filter((u) => (u.text ?? "").trim())
        .map((u) => ({ id: u.id, under: u.under.map((e) => e.id), busy: busy.has(u.id) }));
    },

    /** Links on the surface (URLs and passage snapshots), in document order. */
    linksOnSurface() {
      return linksAtOnPad(this.currentPad, this.surfaceHead);
    },

    /** Groups of staged results that overlap on the surface; Next Draft waits on them (D6). */
    stagedConflictsOnSurface() {
      return stagedConflictsOnPad(this.currentPad, this.surfaceHead);
    },

    /**
     * The study beat for the surface (G7): the draft just revealed and what
     * changed in it, as { n, changes: [{ source, output }] }; null otherwise.
     */
    studyBeat() {
      const t = this.studyTarget;
      if (!t || t.padId !== this.currentPadId || t.padLocator !== this.surfaceHead) return null;
      const entry = this.draftHistory[t.n];
      if (!entry) return null;
      return {
        n: t.n,
        changes: (entry.contributions ?? []).map((c) => ({ source: c.source ?? "", output: c.output ?? "", caveats: c.caveats ?? [] })),
      };
    },

    draftHistory() {
      return this.viewPad?.draftHistory ?? [];
    },

    /** The drafts of the surface, newest first, with the moves that made each. */
    revisionHistory() {
      return this.currentPad ? revisionHistory(this.currentPad, this.surfaceHead) : [];
    },

    isDraftHistoryView() {
      return this.viewingDraftN !== null;
    },

    viewingDraftEntry() {
      if (this.viewingDraftN === null) return null;
      return this.draftHistory[this.viewingDraftN] ?? null;
    },

    /** The pads the document lists show: all but one being deleted. */
    listedPads() {
      return this.padPool.filter((pad) => pad.id !== this.deletingPadId);
    },

    padPool(state) {
      return [...state.pads].sort(
        (a, b) => +new Date(b.updatedAt ?? 0) - +new Date(a.updatedAt ?? 0),
      );
    },
  },

  actions: {
    async loadPads() {
      try {
        const records = await getAllPadsFromDb();
        const now = nowIso();
        const normalized = Array.isArray(records)
          ? records.map((r) => normalizePadRecord(r, { now })).filter(Boolean)
          : [];
        const inMemory = this.pads;
        const merged = inMemory.length
          ? mergePads(inMemory, normalized)
          : normalized;
        this.pads = merged;
        if (
          this.currentPadId
          && !this.pads.some((c) => c.id === this.currentPadId)
        ) {
          this.currentPadId = this.pads[0]?.id ?? null;
        }
        this.isLoaded = true;
      } catch (error) {
        console.error("Failed to load pads.", error);
        if (this.pads.length === 0) this.pads = [];
        this.isLoaded = true;
      }
    },

    setActivePad(padId) {
      this.studyTarget = null;
      if (typeof padId !== "string" || !padId) return false;
      if (!this.pads.some((c) => c.id === padId)) return false;
      this.currentPadId = padId;
      this.viewingDraftN = null;
      return true;
    },

    /** Leaving ThinkPad: save the open pad and put it down, so coming back
     *  opens on the document list instead of the last pad (a reload already did). */
    closePad() {
      this.persistCurrent();
      this.studyTarget = null;
      this.viewingDraftN = null;
      this.currentPadId = null;
    },

    activatePad(padId) {
      if (!this.setActivePad(padId)) return false;
      return this.currentPad != null;
    },

    createNewPad({ title } = {}) {
      this.studyTarget = null;
      const pad = createPad({ title, now: nowIso() }, { makeId });
      this.pads = [pad, ...this.pads];
      this.currentPadId = pad.id;
      return pad;
    },

    newPad({ outcome = "", timeboxMinutes = null } = {}) {
      const trimmed = typeof outcome === "string" ? outcome.trim() : "";
      const now = nowIso();
      let pad = createPad({ title: trimmed, now }, { makeId });
      if (timeboxMinutes != null && [5, 10, 15].includes(Number(timeboxMinutes))) {
        pad = {
          ...pad,
          config: { ...pad.config, timing: { ...pad.config.timing, timeboxMinutes: Number(timeboxMinutes) } },
        };
      }
      this.pads = [pad, ...this.pads];
      this.currentPadId = pad.id;
      persistPadToDb(pad);
      return pad;
    },

    _findReusableBlankPad() {
      return (
        this.padPool.find(
          (pad) =>
            pad.id !== this.deletingPadId
            && (pad.title || "").trim() === ""
            && (pad.doc?.text ?? "").trim() === ""
            && (pad.threads ?? []).length === 0
            && (pad.doc?.phase ?? "stream") !== "cultivate",
        ) ?? null
      );
    },

    ensureBlankPad() {
      if (this.currentPad) return this.currentPad;
      const reusable = this._findReusableBlankPad();
      if (reusable) {
        this.setActivePad(reusable.id);
        return reusable;
      }
      return this.newPad({});
    },

    newBlankPad() {
      this.persistCurrent();
      const reusable = this._findReusableBlankPad();
      if (reusable) {
        this.setActivePad(reusable.id);
        return reusable;
      }
      return this.newPad({});
    },

    deletePad(padId) {
      if (!padId) return;
      this.pads = this.pads.filter((c) => c.id !== padId);
      if (this.currentPadId === padId) {
        this.currentPadId = this.pads[0]?.id ?? null;
      }
      deletePadInDb(padId).catch((error) => {
        console.error("Failed to delete pad.", error);
      });
    },

    /** Delete with Undo: hide the pad now; finishDeletePad removes it, undoDeletePad keeps it.
     *  Removal waits so that Undo also keeps any request the pad answers (handoffs settle on removal). */
    startDeletePad(padId) {
      if (!padId || !this.pads.some((p) => p.id === padId)) return;
      if (this.deletingPadId && this.deletingPadId !== padId) this.finishDeletePad();
      this.deletingPadId = padId;
      if (this.currentPadId === padId) {
        this.closePad();
        this.ensureBlankPad();
      }
    },

    undoDeletePad() {
      this.deletingPadId = null;
    },

    finishDeletePad() {
      const padId = this.deletingPadId;
      if (!padId) return;
      this.deletingPadId = null;
      this.deletePad(padId);
    },

    /** Retitle any pad from the document list, without opening it. A blank title is ignored. */
    renamePad(padId, title) {
      const pad = this.pads.find((p) => p.id === padId);
      if (!pad || typeof title !== "string" || !title.trim()) return;
      const next = setTitleOnPad(pad, title, { now: nowIso() });
      if (next === pad) return;
      this.pads = this.pads.map((p) => (p.id === padId ? next : p));
      persistPadToDb(next);
    },

    clearAll() {
      this.pads = [];
      this.currentPadId = null;
      clearPadsInDb().catch((error) => {
        console.error("Failed to clear pads.", error);
      });
    },

    _replaceCurrent(nextPad) {
      if (!nextPad || !this.currentPadId) return;
      this.pads = this.pads.map((c) =>
        c.id === this.currentPadId ? nextPad : c,
      );
      persistPadToDb(nextPad);
    },

    /** Kept for older callers: entering Reflect is the stamp now. */
    stampDraft({ padLocator = null } = {}) {
      this.enterReflect({ padLocator });
    },

    advanceToNextDraft({ padLocator = null } = {}) {
      if (!this.currentPad) return;
      const doc = padForThreadOnPad(this.currentPad, padLocator);
      if (!doc || doc.phase !== "cultivate" || !(doc.staged?.length)) return;
      const now = nowIso();
      const next = advanceToNextDraftOnPad(this.currentPad, { padLocator }, { now, makeId });
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
      this.viewingDraftN = null;
      const history = padForThreadOnPad(next, padLocator)?.draftHistory ?? [];
      this.studyTarget = { padId: this.currentPadId, padLocator, n: history.length - 1 };
    },

    /**
     * Reflect is a state (Revisions 14-15). Entering freezes the draft and
     * records a version if it changed; leaving applies waiting results first,
     * opens the study beat for them, and returns to writing.
     */
    enterReflect({ padLocator = null } = {}) {
      this.studyTarget = null; // a new Reflect session; the last study beat is done
      this._applyOnPad((pad, now) => enterReflectOnPad(pad, { padLocator }, { now, makeId }));
    },

    leaveReflect({ padLocator = null } = {}) {
      if (!this.currentPad) return;
      const before = padForThreadOnPad(this.currentPad, padLocator);
      const applying = (before?.staged ?? []).length > 0;
      this._applyOnPad((pad, now) => leaveReflectOnPad(pad, { padLocator }, { now, makeId }));
      const after = padForThreadOnPad(this.currentPad, padLocator);
      if (applying && after?.phase === "stream") {
        const history = after.draftHistory ?? [];
        this.studyTarget = { padId: this.currentPadId, padLocator, n: history.length - 1 };
      }
      this.viewingDraftN = null;
    },

    /** Remember that a thread on the current pad is waiting on the library for steps. */
    addPendingSlot({ handoffId, threadId } = {}) {
      this._applyOnPad((pad, now) => addPendingSlotOnPad(pad, { handoffId, threadId }, { now }));
    },

    /** Settle a library reply on whichever pad is waiting for it. */
    settleSlot({ handoffId, steps = [], dropped = false, label = "" } = {}) {
      const pad = this.pads.find((p) => (p.pendingSlots ?? []).some((s) => s.handoffId === handoffId));
      if (!pad) return;
      const slot = pad.pendingSlots.find((s) => s.handoffId === handoffId);
      if (!dropped && steps.length) this.lastSlot = { threadId: slot.threadId, label, steps };
      const now = nowIso();
      const next = dropped
        ? dropSlotOnPad(pad, { handoffId }, { now })
        : applySlotOnPad(pad, { handoffId, steps }, { now, makeId });
      if (next === pad) return;
      this.pads = this.pads.map((p) => (p.id === pad.id ? next : p));
      persistPadToDb(next);
    },

    /**
     * Write a reply another tool sent back into the thread that asked (slice 5), on whichever pad holds that thread,
     * once. Returns whether it was written.
     */
    landReply({ threadId, handoffId, text } = {}) {
      if (typeof threadId !== "string" || !threadId) return false;
      const pad = this.pads.find((p) => padForThreadOnPad(p, threadId));
      if (!pad) return false;
      const next = landReplyIntoOnPad(pad, { threadId, handoffId, text }, { now: nowIso(), makeId });
      if (next === pad) return false;
      this.pads = this.pads.map((p) => (p.id === pad.id ? next : p));
      persistPadToDb(next);
      return true;
    },

    /** Remove the shortcut declared for `tag`. */
    clearTagShortcut(tag) {
      // Taking the person's own routine off a tag brings back the shipped one, if the tag ships with one.
      const next = withShippedMoves(clearTagShortcutInMap(this.tagShortcuts, tag));
      if (JSON.stringify(next) === JSON.stringify(this.tagShortcuts)) return;
      this.tagShortcuts = next;
      if (typeof localStorage !== "undefined") writeShortcuts(next);
    },

    /** Make the workflow last brought into a thread the shortcut for `tag`. */
    declareTagShortcut(tag) {
      const slot = this.lastSlot;
      if (!slot) return;
      const next = setTagShortcut(this.tagShortcuts, tag, { label: slot.label || "Workflow", steps: slot.steps });
      if (next === this.tagShortcuts) return;
      this.tagShortcuts = next;
      if (typeof localStorage !== "undefined") writeShortcuts(next);
    },

    /** Write a tag's shortcut steps into a thread (one tap, no trip to the library). */
    applyTagShortcut({ tag, threadId } = {}) {
      const shortcut = this.tagShortcuts?.[tag];
      if (!shortcut || !threadId) return;
      this._applyOnPad((pad, now) => writeStepsIntoOnPad(pad, { threadId, steps: shortcut.steps }, { now, makeId }));
    },

    /** Run a move in a thread: write its routine in, by the move's id (a tag, or a routine that tags nothing). */
    applyMove({ id, threadId } = {}) {
      const steps = moveSteps(this.tagShortcuts, id);
      if (!steps.length || !threadId) return;
      this._applyOnPad((pad, now) => writeStepsIntoOnPad(pad, { threadId, steps }, { now, makeId }));
    },

    /** A routine thread (Revision 79): show it through another view it fits; write one step's answer into its text. */
    setThreadView({ view } = {}) {
      const threadId = this.surfaceHead;
      this._applyOnPad((pad, now) => setThreadViewOnPad(pad, { threadId, view }, { now }));
    },

    setRoutineAnswer({ index, answer } = {}) {
      const threadId = this.surfaceHead;
      this._applyOnPad((pad, now) => setRoutineAnswerOnPad(pad, { threadId, index, answer }, { now, makeId }));
    },

    /** Pass a step of the pipe in view with its answer; an earlier step changed sends the later ones round again. */
    passRoutineStep({ index, answer } = {}) {
      const threadId = this.surfaceHead;
      this._applyOnPad((pad, now) => passRoutineStepOnPad(pad, { threadId, index, answer }, { now, makeId }));
    },

    /**
     * The open step of the pipe in view calls a move, a routine from the library (its `steps`), or a plain thread, to
     * do its work: a thread opens on the step's answer (or on what it works on), and what it resolves to becomes that
     * answer. Returns the thread, or null.
     */
    callFromStep({ index, move = null, steps: given = null, own = false } = {}) {
      if (!this.currentPad) return null;
      const threadId = this.surfaceHead;
      // (`own`: the step's own breakdown, kept with the step.)
      const steps = own ? null : move ? moveSteps(this.tagShortcuts, move) : Array.isArray(given) ? cleanSteps(given) : null;
      if (!own && (move || given) && !steps.length) return null;
      const now = nowIso();
      const { pad, frame } = callFromStepOnPad(this.currentPad, { threadId, index, steps, own }, { now, makeId });
      if (!frame) return null;
      this._replaceCurrent(pushSurfaceOnPad(pad, frame.id, { now }));
      return frame;
    },

    /**
     * Start a synthesis on paragraphs picked at the surface level. It is written
     * in place (Revision 82): the surface stays; `enter` goes into its thread.
     * Returns the synthesis thread's id, or null.
     */
    startSynthesis({ ideaIds = [], enter = false, connect = false } = {}) {
      if (!this.currentPad) return null;
      // (`connect`: a connection, written after the first pick without moving any; queue 20261206-connect-as-insertion.)
      const { pad, frame } = startSynthesisOnPad(this.currentPad, { padLocator: this.surfaceHead, ideaIds, connect }, { now: nowIso(), makeId });
      if (!frame) return null;
      if (pad !== this.currentPad) this._replaceCurrent(pad);
      if (enter) this.navigateToThread(frame.id);
      return frame.id;
    },

    /** Keep the words of a synthesis being written in place (its thread's text). */
    setSynthesisDraft({ threadId, text = "" } = {}) {
      if (!this.currentPad || !findThreadByIdOnPad(this.currentPad, threadId)?.synthesis) return;
      this.setPadText({ padLocator: threadId, text });
    },

    /**
     * Insert a synthesis written in place (Revision 82). In Reflect it waits for
     * the next draft, shown where it will land; a level being written takes it
     * at once. Returns true when it went in.
     */
    insertSynthesis({ threadId, result } = {}) {
      if (!this.currentPad) return false;
      const frame = findThreadByIdOnPad(this.currentPad, threadId);
      const text = typeof result === "string" ? result.trim() : "";
      if (!frame?.synthesis || !text || openItemsOnPad(this.currentPad, threadId).length) return false;
      const anchor = frame.parentAnchor;
      const childStep = frame.steps?.[0];
      if (!anchor?.annotationId || !childStep) return false;
      const now = nowIso();
      const parentFrameId = anchor.parentFrameId ?? null;
      let pad = setPadTextOnPad(this.currentPad, { padLocator: threadId, text }, { now, makeId });
      if (padForThreadOnPad(pad, parentFrameId)?.phase !== "cultivate") {
        const direct = resolveThreadIntoParentOnPad(pad, { threadId, result: text }, { now, makeId });
        if (!direct.resolved) return false;
        this._replaceCurrent(direct.pad);
        return true;
      }
      pad = setStepOutputOnPad(pad, { stepId: childStep.id, output: text }, { now });
      pad = stageStepOutputOnPad(pad, { stepId: childStep.id, annotationId: anchor.annotationId, text, padLocator: parentFrameId }, { now, makeId });
      this._replaceCurrent(pad);
      return true;
    },

    /** Take an inserted synthesis back out of the next draft: it is being written again. */
    unstageSynthesis({ threadId } = {}) {
      if (!this.currentPad) return;
      const frame = findThreadByIdOnPad(this.currentPad, threadId);
      if (!frame?.synthesis || !frame.parentAnchor) return;
      const padLocator = frame.parentAnchor.parentFrameId ?? null;
      const staged = (padForThreadOnPad(this.currentPad, padLocator)?.staged ?? [])
        .filter((st) => st.annotationId === frame.parentAnchor.annotationId);
      if (!staged.length) return;
      const childStep = frame.steps?.[0];
      this._applyOnPad((pad, now) => {
        let next = staged.reduce((p, st) => unstageOutputOnPad(p, { padLocator, stagedId: st.id }, { now }), pad);
        if (childStep) next = setStepOutputOnPad(next, { stepId: childStep.id, output: null }, { now });
        return next;
      });
    },

    /** Drop a synthesis started by mistake, before a word of it was written. */
    discardSynthesis({ threadId } = {}) {
      if (!this.currentPad) return;
      const frame = findThreadByIdOnPad(this.currentPad, threadId);
      if (!frame?.synthesis || (frame.doc?.text ?? "").trim()) return;
      this._applyOnPad((pad, now) => discardThreadOnPad(pad, threadId, { now }));
    },

    /** Move picked paragraphs of a level up or down together (Revision 82). */
    moveUnits({ padLocator = null, ideaIds = [], dir } = {}) {
      this._applyOnPad((pad, now) => moveUnitsOnPad(pad, { padLocator, ideaIds, dir }, { now, makeId }));
    },

    /** Set or end (empty evidence) the evidence gathered under an idea (Revision 81). */
    setIdeaGroup({ padLocator = null, ideaId, evidence = [] } = {}) {
      this._applyOnPad((pad, now) => setIdeaGroupOnPad(pad, { padLocator, ideaId, evidence }, { now }));
    },

    /** Links and "needs a source" (Revisions 15 and 22), on one level. */
    addLink({ padLocator = null, selectionStart, selectionEnd, selectedText, href } = {}) {
      this._applyOnPad((pad, now) => addLinkOnPad(pad, { padLocator, selectionStart, selectionEnd, selectedText, href }, { now, makeId }));
    },

    addPassageLink({ padLocator = null, selectionStart, selectionEnd, selectedText, targetIdeaId } = {}) {
      this._applyOnPad((pad, now) => addPassageLinkOnPad(pad, { padLocator, selectionStart, selectionEnd, selectedText, targetIdeaId }, { now, makeId }));
    },

    removeLink({ padLocator = null, annotationId } = {}) {
      this._applyOnPad((pad, now) => removeLinkOnPad(pad, { padLocator, annotationId }, { now }));
    },

    /** Answer a move from its card in the margin, without opening its thread. */
    answerMove({ padLocator = null, threadId, result } = {}) {
      this._applyOnPad((pad, now) => answerMoveOnPad(pad, { padLocator, threadId, result }, { now, makeId }));
    },

    /**
     * Set a thread aside (its writing is kept) or bring it back. Works on any
     * pad, not only the one on screen, so the workspace can offer it for the
     * unfinished threads it lists.
     */
    setAsideThread({ padId = this.currentPadId, threadId } = {}) {
      this._applyOnPadById(padId, (pad, now) => setAsideThreadOnPad(pad, { threadId }, { now, makeId }));
    },
    bringBackThread({ padId = this.currentPadId, threadId } = {}) {
      this._applyOnPadById(padId, (pad, now) => bringBackThreadOnPad(pad, { threadId }, { now }));
    },
    _applyOnPadById(padId, reduce) {
      const pad = this.pads.find((c) => c.id === padId);
      if (!pad) return;
      const next = reduce(pad, nowIso());
      if (!next || next === pad) return;
      this.pads = this.pads.map((c) => (c.id === padId ? next : c));
      persistPadToDb(next);
    },

    /** Take back a move that is not resolved, with what is in its thread, at once (no Undo). */
    removeMove({ threadId } = {}) {
      this._applyOnPad((pad, now) => removeMoveOnPad(pad, { threadId }, { now }));
    },

    /**
     * Remove a move with Undo: hidden now, removed by finishRemoveMove, kept by undoRemoveMove. A removal already
     * waiting is made first. False for an unknown or resolved move.
     */
    startRemoveMove({ padId = this.currentPadId, threadId } = {}) {
      const pad = this.pads.find((p) => p.id === padId);
      const card = pad && findThreadByIdOnPad(pad, threadId);
      if (!card) return false;
      if (removeMoveOnPad(pad, { threadId }, { now: nowIso() }) === pad) return false;
      if (this.removingMove) this.finishRemoveMove();
      this.removingMove = { padId, threadId, hadWork: (card.doc?.text ?? "").trim() !== "" };
      return true;
    },

    undoRemoveMove() {
      this.removingMove = null;
    },

    finishRemoveMove() {
      const r = this.removingMove;
      if (!r) return;
      this.removingMove = null;
      this._applyOnPadById(r.padId, (pad, now) => removeMoveOnPad(pad, { threadId: r.threadId }, { now }));
    },

    removeNeedsSource({ padLocator = null, id } = {}) {
      this._applyOnPad((pad, now) => removeNeedsSourceOnPad(pad, { padLocator, id }, { now }));
    },

    markNeedsSource({ padLocator = null, selectionStart, selectionEnd, selectedText } = {}) {
      this._applyOnPad((pad, now) => markNeedsSourceOnPad(pad, { padLocator, selectionStart, selectionEnd, selectedText }, { now, makeId }));
    },

    /** Settle one overlap by keeping one staged result and unstaging the rest of its group. */
    keepStagedOutput({ padLocator = null, keepId, groupIds = [] } = {}) {
      this._applyOnPad((pad, now) => groupIds
        .filter((id) => id !== keepId)
        .reduce((p, stagedId) => unstageOutputOnPad(p, { padLocator, stagedId }, { now }), pad));
    },

    _applyOnPad(reduce) {
      if (!this.currentPad) return;
      const next = reduce(this.currentPad, nowIso());
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    dismissStudyBeat() {
      this.studyTarget = null;
    },

    navigateToDraft(n) {
      if (typeof n === "number" && n >= 0 && n < this.draftHistory.length) {
        this.viewingDraftN = n;
      }
    },

    exitDraftHistory() {
      this.viewingDraftN = null;
    },

    /**
     * Open a thread on a passage, or at a point (`insert`, at the character offset `at`: a routine called with nothing
     * selected, whose output lands as a new paragraph after the one it was called beside). `steps`: a routine from the
     * library, written into the thread as it opens (Miguel, 2026-12-06).
     */
    drillIntoSpan({ parentThreadId = null, title, selectionStart, selectionEnd, selectedText = "", move = "", writeBack = "replace", tag = null, stay = false, insert = false, at = null, steps = null } = {}) {
      if (!this.currentPad) return null;
      const now = nowIso();
      const routine = Array.isArray(steps) ? cleanSteps(steps) : null;
      if (routine && !routine.length) return null;
      let { pad, frame } = drillIntoSpanOnPad(this.currentPad, {
        parentThreadId, title, selectionStart, selectionEnd, selectedText, move, writeBack, tag, insert, at,
      }, { now, makeId });
      if (!frame) return null;
      if (routine) pad = writeStepsIntoOnPad(pad, { threadId: frame.id, steps: routine }, { now, makeId });
      // stay: the move is made and shown beside the page; its thread opens later.
      this._replaceCurrent(stay ? pad : pushSurfaceOnPad(pad, frame.id, { now }));
      return frame;
    },

    navigateToThread(threadId = null) {
      this.studyTarget = null;
      if (!this.currentPad) return;
      const next = navigateToThreadOnPad(this.currentPad, threadId, { now: nowIso() });
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    pushSurface(threadId = null) {
      this.studyTarget = null;
      if (!this.currentPad || !threadId) return;
      const next = pushSurfaceOnPad(this.currentPad, threadId, { now: nowIso() });
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    jumpToSurfaceIndex(index = 0) {
      this.studyTarget = null;
      if (!this.currentPad) return;
      const next = jumpToSurfaceIndexOnPad(this.currentPad, index, { now: nowIso() });
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    setThreadGoal(title) {
      if (!this.currentPad) return;
      const path = surfaceThreadPathOnPad(this.currentPad);
      const stepId = path.length ? path[path.length - 1].steps?.[0]?.id : null;
      if (!stepId) return;
      const next = setStepTitleByIdOnPad(this.currentPad, { stepId, title }, { now: nowIso() });
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    ascendThread() {
      this.studyTarget = null;
      if (!this.currentPad) return;
      const viewId = this.surfaceHead;
      if (typeof viewId !== "string" || !viewId) return;
      const now = nowIso();
      // Parent of the current surface, resolved BEFORE pruning — discarding viewId
      // removes it from the tree, so popSurface could no longer derive its parent.
      const path = surfaceThreadPathOnPad(this.currentPad);
      const parentId = path.length >= 2 ? path[path.length - 2].id : null;
      const pruned = discardThreadOnPad(this.currentPad, viewId, { now });
      const next = navigateToThreadOnPad(pruned, parentId, { now });
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    resolveThreadIntoParent({ threadId, result: explicitResult } = {}) {
      if (!this.currentPad) return null;
      const now = nowIso();
      const path = this.threadPath;
      const frame = path.length > 0 && path[path.length - 1].id === threadId
        ? path[path.length - 1] : null;
      if (!frame) return null;
      // The open-item gate: every open item at this level must be decided first.
      // Convergence is checked below; a typed synthesis can stand in for it.
      if (openItemsOnPad(this.currentPad, threadId).length) return null;

      const anchor = frame.parentAnchor;
      if (!anchor) return null;
      const childStep = frame.steps?.[0];
      if (!childStep) return null;

      const subPadText = (padForThreadOnPad(this.currentPad, threadId)?.text ?? "").trim();
      const synthesized = typeof explicitResult === "string" ? explicitResult.trim() : "";
      if (threadIsOpenCheck(frame) && !synthesized) return null;
      const rollUpText = synthesized || subPadText;
      if (!rollUpText) return null;

      const parentFrameId = anchor.parentFrameId ?? null;
      const annotationId = anchor.annotationId;

      const parentDoc = padForThreadOnPad(this.currentPad, parentFrameId);
      const anchorRec = (parentDoc?.annotations ?? []).find((a) => a.id === annotationId);
      if (anchorRec?.resolved === true) {
        const ascended = popSurfaceOnPad(this.currentPad, { now });
        this._replaceCurrent(ascended);
        return { resolved: true, delta: null };
      }

      // A parent being written is a living document: splice the result straight
      // in. A parent in Reflect keeps it waiting for the next draft.
      if (parentDoc?.phase !== "cultivate") {
        const direct = resolveThreadIntoParentOnPad(this.currentPad, { threadId, result: rollUpText }, { now, makeId });
        if (!direct.resolved) return null;
        this._replaceCurrent(popSurfaceOnPad(direct.pad, { now }));
        return { resolved: true, delta: direct.delta ?? null };
      }

      // Items accepted at this thread's gate travel up as caveats on the result.
      let pad = withCaveatsOnPad(this.currentPad, threadId, { now });
      pad = setStepOutputOnPad(pad, { stepId: childStep.id, output: rollUpText }, { now });
      pad = stageStepOutputOnPad(pad, {
        stepId: childStep.id, annotationId, text: rollUpText, padLocator: parentFrameId,
      }, { now, makeId });

      const ascended = popSurfaceOnPad(pad, { now });
      this._replaceCurrent(ascended);
      return { resolved: true, delta: null };
    },

    /** Decide an open item: accepted / lifted (to `target`) / parked. */
    disposeOpenItem({ padLocator = null, id, kind, note = "", target = null } = {}) {
      if (!this.currentPad) return;
      const next = disposeOpenItemOnPad(this.currentPad, { padLocator, id, kind, note, target }, { now: nowIso(), makeId });
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    /** Undo a decision so the item is open again. */
    clearDisposition({ padLocator = null, id } = {}) {
      if (!this.currentPad) return;
      const next = clearDispositionOnPad(this.currentPad, { padLocator, id }, { now: nowIso() });
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    setPadText({ padLocator = null, text, nodes = null } = {}) {
      if (!this.currentPad) return;
      const next = setPadTextOnPad(
        this.currentPad,
        { padLocator, text, nodes },
        { now: nowIso(), makeId },
      );
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    tagAnnotation({ annotationId, tag, padLocator = null } = {}) {
      if (!this.currentPad || !annotationId) return;
      const next = tagPadAnnotationOnPad(this.currentPad, { padLocator, annotationId, tag }, { now: nowIso() });
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    hideSpanInPad({ padLocator = null, selectionStart, selectionEnd, selectedText = "" } = {}) {
      if (!this.currentPad) return;
      const next = hideSpanOnPad(
        this.currentPad,
        { padLocator, selectionStart, selectionEnd, selectedText },
        { now: nowIso(), makeId },
      );
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    reorderBlock({ padLocator = null, fromIdx, toIdx } = {}) {
      if (!this.currentPad) return;
      const next = reorderBlockOnPad(
        this.currentPad,
        { padLocator, fromIdx, toIdx },
        { now: nowIso(), makeId },
      );
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    revealHiddenInPad({ padLocator = null } = {}) {
      if (!this.currentPad) return;
      const next = revealHiddenInPadOnPad(this.currentPad, { padLocator }, { now: nowIso() });
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    promoteWithinPad({ padLocator = null, title, selectionStart, selectionEnd, selectedText = "", move = "", writeBack = "replace" } = {}) {
      if (!this.currentPad) return null;
      const now = nowIso();
      const { pad, step } = promoteSpanToMoveOnPad(this.currentPad, {
        title, selectionStart, selectionEnd, selectedText, move, writeBack, padLocator,
      }, { now, makeId });
      if (!step) return null;
      this._replaceCurrent(pad);
      return step;
    },

    /**
     * Where the pad landed (Revision 95): Answered or Decided, in a line. A later answer replaces it and the earlier
     * one is kept in the pad's history. Undo (undoAnswer) puts back what was there.
     */
    stateAnswer({ kind, text } = {}) {
      if (!this.currentPad) return false;
      const before = this.currentPad;
      const next = stateAnswerOnPad(before, { kind, text }, { now: nowIso() });
      if (next === before) return false;
      this.answerUndo = { padId: before.id, answer: before.answer ?? null, answers: before.answers ?? null };
      this._replaceCurrent(next);
      return true;
    },

    /** The answer taken back; it stays in the pad's history. With Undo. */
    takeBackAnswer() {
      if (!this.currentPad) return false;
      const before = this.currentPad;
      const next = takeBackAnswerOnPad(before);
      if (next === before) return false;
      this.answerUndo = { padId: before.id, answer: before.answer ?? null, answers: before.answers ?? null };
      this._replaceCurrent(next);
      return true;
    },

    /** Puts back the answer (and its history) as it was before the last change. */
    undoAnswer() {
      const u = this.answerUndo;
      this.answerUndo = null;
      const pad = u && this.pads.find((p) => p.id === u.padId);
      if (!pad) return;
      const { answer: _a, answers: _h, ...rest } = pad;
      const next = { ...rest, ...(u.answer ? { answer: u.answer } : {}), ...(u.answers ? { answers: u.answers } : {}) };
      this.pads = this.pads.map((p) => (p.id === pad.id ? next : p));
      persistPadToDb(next);
    },

    setCurrentPadTitle(title) {
      if (!this.currentPad) return;
      const next = setTitleOnPad(this.currentPad, title, { now: nowIso() });
      if (next === this.currentPad) return;
      this._replaceCurrent(next);
    },

    persistCurrent() {
      persistPadToDb(this.currentPad);
    },
  },
});
