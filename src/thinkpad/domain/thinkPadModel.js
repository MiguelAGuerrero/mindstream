// ---------------------------------------------------------------------------
// ThinkPad model — recursive thread tree with state on entities.
//
// A Pad is one independent document surface the user can resume.
// Internally it is a recursive tree of threads:
//   - pad.threads         Thread[] — root-level sibling threads
//   - thread.subThreads   Thread[] — sub-threads opened by drilling into a span
//   - thread.steps        Step[]   — a thread carries a single goal step
//   - thread.doc          the thread's own drill-down sub-pad surface
//   - thread.parentAnchor back-ref to the parent span it resolves into (drills only)
//
// A Step is the thread's goal and its result: { id, title, output }. (Legacy
// timing/pause/notes fields still ride on the persisted step shape pending
// removal, but nothing reads or writes them.) Each Pad and each thread.doc is a
// document surface { text, annotations, phase, ... } that the move and
// draft-phase reducers below operate on.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// This module is the PURE functional core. It never reads the clock or mints
// ids on its own: every timestamp arrives as `now` (an ISO string) and every id
// as the output of `makeId(prefix)`, both supplied by the imperative shell via
// the options object. Functions that build sub-entities forward `makeId` down.
// ---------------------------------------------------------------------------

import { INTENT_CLASSES, ANNOTATION_TAG_LIST } from "../moves";
import { formTextFromSteps } from "./formFromSteps";
import { asPlace, openable } from "../../engine/places";
import { cleanSteps } from "../../handoff/steps.js";
import { answerRange, readRoutineText, resultOf, setAnswer } from "../../views/routineText.js";
import { pipeState, passStep } from "../../views/pipe.js";
import { fit, preferredView, viewById, viewsThatFit } from "../../views/views.js";
import {
  ideasToText,
  syncIdeasFromNodes,
  reconcileIdeasFromText,
  ensureDocIdeas,
  ideaIdForRange,
  docHasMultipleIdeas,
  remapAnnotationsForIdeaReorder,
  ideaRanges,
  ideasFromText,
  reconcileIdeasByText,
  readDocIdeas,
} from "./ideas";
import { outlineOf, topUnits, liveGroups } from "./outline";

const DEFAULT_CONFIG = Object.freeze({
  timing: Object.freeze({ enabled: true, timeboxMinutes: 10 }),
});

/** A fresh, empty document surface (root pad.doc or any thread's sub-pad). */
function emptyDoc() {
  return {
    text: "",
    ideas: [],
    annotations: [],
    phase: "stream",
    frozenText: null,
    frozenIdeas: null,
    staged: [],
    draftHistory: [],
    lifted: [],
  };
}

// ---------------------------------------------------------------------------
// Constructors
// ---------------------------------------------------------------------------

export function createStep({ id, title } = {}, { makeId } = {}) {
  const trimmed = typeof title === "string" ? title.trim() : "";
  return {
    id: typeof id === "string" && id ? id : makeId("step"),
    title: trimmed,
    output: "",
  };
}

export function createThread({ title, id, now } = {}, { makeId } = {}) {
  const trimmed = typeof title === "string" ? title.trim() : "";
  if (!trimmed) return null;
  const step = createStep({ title: trimmed }, { makeId });
  return {
    id: typeof id === "string" && id ? id : makeId("thread"),
    steps: [step],
    subThreads: [],
    // Each thread owns a document surface (its drill-down sub-pad) and a back-ref
    // to the parent anchor it resolves into — empty/null for a base move; a focus
    // drill seeds the doc and sets parentAnchor. (recursive-resolve contract)
    doc: emptyDoc(),
    parentAnchor: null,
    createdAt: now,
  };
}

export function createPad({ id, title, config, now } = {}, { makeId } = {}) {
  const trimmed = typeof title === "string" ? title.trim() : "";
  return {
    id: typeof id === "string" && id ? id : makeId("pad"),
    title: trimmed,
    threads: [],
    // surfaceThreadId: which surface is shown — null = root document, a thread id =
    // that thread's sub-pad. The breadcrumb trail is derived from the tree on read.
    surfaceThreadId: null,
    config: config ? { ...DEFAULT_CONFIG, ...config } : { ...DEFAULT_CONFIG },
    state: "new",
    createdAt: now,
    updatedAt: now,
    resumeHint: null,
    doc: emptyDoc(),
  };
}

// ---------------------------------------------------------------------------
// Thread projections — pure reads
// ---------------------------------------------------------------------------

/**
 * A thread is "open" when its sub-pad contains more than one block (paragraph-
 * separated by a blank line). Open threads need an explicit synthesized result
 * at complete time (the resolve-move prompt); single-block pads can roll up
 * directly. Returns false for empty/single-block pads.
 */
export function threadIsOpen(thread) {
  return docHasMultipleIdeas(thread?.doc);
}

export function findStepInThread(thread, stepId) {
  if (!thread || stepId == null) return null;
  return (thread.steps ?? []).find((s) => s.id === stepId) ?? null;
}

// ---------------------------------------------------------------------------
// Tree traversal
// ---------------------------------------------------------------------------

/** Find a step anywhere in the tree (recursive — used by note/step lookups). */
export function findStepDeep(pad, stepId) {
  if (!pad || stepId == null) return null;
  function visit(thread) {
    const hit = findStepInThread(thread, stepId);
    if (hit) return hit;
    for (const drill of thread.subThreads ?? []) {
      const r = visit(drill);
      if (r) return r;
    }
    return null;
  }
  for (const thread of pad.threads ?? []) {
    const r = visit(thread);
    if (r) return r;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Immutable update helpers
// ---------------------------------------------------------------------------

function withThreads(pad, threads, { now } = {}) {
  let nextState = pad.state;
  if (nextState === "new" && threads.length > 0) nextState = "active";
  else if (nextState === "active" && threads.length === 0) nextState = "completed";
  return { ...pad, threads, state: nextState, updatedAt: now };
}

// ---------------------------------------------------------------------------
// Push reducers
// ---------------------------------------------------------------------------

export function addRootThread(pad, { title } = {}, { now, makeId } = {}) {
  if (!pad) return { pad, pushed: null };
  const thread = createThread({ title, now }, { makeId });
  if (!thread) return { pad, pushed: null };
  const nextThreads = [...(pad.threads ?? []), thread];
  return { pad: withThreads(pad, nextThreads, { now }), pushed: thread };
}

function patchThreadTree(thread, patchFn) {
  const next = patchFn(thread);
  if (next !== thread) return next;
  const subThreads = thread.subThreads ?? [];
  let changed = false;
  const nextDrills = subThreads.map((drill) => {
    const patched = patchThreadTree(drill, patchFn);
    if (patched !== drill) changed = true;
    return patched;
  });
  return changed ? { ...thread, subThreads: nextDrills } : thread;
}

// ---------------------------------------------------------------------------
// Pad-level mutations
// ---------------------------------------------------------------------------

export function setResumeHint(pad, hint, { now } = {}) {
  if (!pad) return pad;
  const trimmed = typeof hint === "string" ? hint.trim() : null;
  if ((pad.resumeHint ?? null) === (trimmed || null)) return pad;
  return {
    ...pad,
    resumeHint: trimmed || null,
    updatedAt: now,
  };
}

export function setTitle(pad, title, { now } = {}) {
  if (!pad) return pad;
  const trimmed = typeof title === "string" ? title.trim() : "";
  if (pad.title === trimmed) return pad;
  return {
    ...pad,
    title: trimmed,
    updatedAt: now,
  };
}

// Root-document convenience: the padLocator=null case of setPadText (see the
// pad-addressing section below). Kept as the public name the store imports.
export function setThinkPadText(pad, text, { now } = {}) {
  return setPadText(pad, { padLocator: null, text }, { now });
}

// Root-document convenience: the padLocator=null case of addPadAnnotation (see
// the pad-addressing section below). Kept as the public name the store imports.
export function addThinkPadAnnotation(pad, annotation, { now } = {}) {
  return addPadAnnotation(pad, { padLocator: null, annotation }, { now });
}

// ---------------------------------------------------------------------------
// Think-pad-first reducers (promotion, output write-back, history)
//
// A "promoted" step is a sibling step in the active leaf thread, carrying an
// anchor annotation that ties it to the span of think-pad text that motivated
// it. selectedText is the anchor (provenance); stepTitle is the user-authored
// prompt — they are deliberately distinct. On completion, a step's `output`
// REPLACES its anchored span in the document (resolveStepIntoDocument).
// ---------------------------------------------------------------------------

/** Patch a specific step (by id) anywhere in the thread tree; same ref if unchanged. */
function patchStepByIdInThreads(threads, stepId, patchFn) {
  let changed = false;
  const next = (threads ?? []).map((root) =>
    patchThreadTree(root, (thread) => {
      let stepChanged = false;
      const nextSteps = (thread.steps ?? []).map((step) => {
        if (step.id !== stepId) return step;
        const patched = patchFn(step);
        if (patched === step) return step;
        stepChanged = true;
        return patched;
      });
      if (!stepChanged) return thread;
      changed = true;
      return { ...thread, steps: nextSteps };
    }),
  );
  return changed ? next : threads;
}

/**
 * Promote a highlighted span into an INDEPENDENT sibling thread — its own root
 * thread on pad.threads, carrying one step seeded with the authored prompt.
 * The selection is an anchor; `title` is the user-authored prompt (≠ selectedText).
 * Siblings stay at depth 1; nesting (subThreads) is reserved for drill-down.
 * Returns { pad, step, annotationId }.
 */
export function promoteSpanToMove(pad, {
  title, selectionStart, selectionEnd, selectedText = "",
  stepId = null, annotationId = null,
  move = "", writeBack = "replace", padLocator = null,
} = {}, { now, makeId } = {}) {
  const noop = { pad, step: null, annotationId: null };
  if (!pad) return noop;
  const trimmed = typeof title === "string" ? title.trim() : "";
  if (!trimmed) return noop;
  if (
    typeof selectionStart !== "number" ||
    typeof selectionEnd !== "number" ||
    selectionStart >= selectionEnd
  ) return noop;
  // padLocator chooses WHICH pad the anchor is written into (root or a sub-pad),
  // never where the thread lives — a promoted move is always an independent root
  // sibling. Reject an unknown locator before minting, so we never strand a
  // stepless anchor. (recursive-resolve contract §6.3, correction)
  if (padForThread(pad, padLocator) == null) return noop;
  const sid = typeof stepId === "string" && stepId ? stepId : makeId("step");
  const aid = typeof annotationId === "string" && annotationId ? annotationId : makeId("ann");
  const step = createStep({ id: sid, title: trimmed }, { makeId });

  // Every promoted thought is an INDEPENDENT sibling thread: its own root thread
  // on pad.threads, never another step appended to a shared thread. Sibling
  // threads stay at depth 1 — nesting (subThreads) is reserved for drill-down.
  const nextThreads = [...(pad.threads ?? []), {
    id: makeId("thread"),
    steps: [step],
    subThreads: [],
    doc: emptyDoc(),
    parentAnchor: null,
    createdAt: now,
  }];

  let next = withThreads(pad, nextThreads, { now });
  next = addPadAnnotation(next, { padLocator, annotation: {
    id: aid,
    selectionStart,
    selectionEnd,
    selectedText,
    source: typeof selectedText === "string" ? selectedText : "",
    stepId: sid,
    stepTitle: trimmed,
    move: typeof move === "string" ? move : "",
    writeBack: writeBack === "annotate" ? "annotate" : "replace",
    intent: null,
    note: "",
    createdAt: now,
    resolved: false,
    placement: "anchored",
    resolvedAt: null,
  } }, { now, makeId });
  return { pad: next, step, annotationId: aid };
}

/**
 * Capture a highlighted span as a PARKED idea: an entry in doc.annotations
 * with NO step and NO move performed yet (stepId === null). The lowest-friction
 * entry point — it records that a span caught the user's interest, optionally
 * typed by `intent`, without committing to any action. A parked idea later
 * becomes a worked thread via performMoveOnIdea, or stays parked indefinitely.
 * Moves are unaffected: only RESOLVED ideas surface there (getPadMoves).
 * Returns { pad, ideaId }.
 */
export function captureIdea(pad, {
  selectionStart, selectionEnd, selectedText = "",
  intent = null, note = "", ideaId = null,
} = {}, { now, makeId } = {}) {
  const noop = { pad, ideaId: null };
  if (!pad) return noop;
  if (
    typeof selectionStart !== "number" ||
    typeof selectionEnd !== "number" ||
    selectionStart >= selectionEnd
  ) return noop;
  const id = typeof ideaId === "string" && ideaId ? ideaId : makeId("idea");
  const text = typeof selectedText === "string" ? selectedText : "";
  const safe = pad.doc ?? { text: "", annotations: [] };
  return {
    pad: {
      ...pad,
      doc: {
        ...safe,
        annotations: [...(safe.annotations ?? []), {
          id,
          selectionStart,
          selectionEnd,
          selectedText: text,
          source: text,
          // Parked: no step and no move performed yet. stepId === null is the
          // single signal that distinguishes a parked idea from a worked thread.
          stepId: null,
          stepTitle: "",
          intent: INTENT_CLASSES.includes(intent) ? intent : null,
          note: typeof note === "string" ? note : "",
          move: "",
          writeBack: "replace",
          createdAt: now,
          resolved: false,
          placement: "anchored",
          resolvedAt: null,
        }],
      },
      updatedAt: now,
    },
    ideaId: id,
  };
}

/**
 * Perform a move on a PARKED idea: spin up its independent sibling thread (a root
 * thread + one step seeded with `title`) and stamp the move/write-back onto the
 * idea so resolveStepIntoDocument knows how to land the eventual output. This is
 * the deferred twin of promoteSpanToMove (the act-now path): it produces the same
 * thread shape, but starting from an already-captured idea. No-op when the idea
 * is unknown, already worked (has a stepId), or the title is blank.
 * Returns { pad, step }.
 */
export function performMoveOnIdea(pad, ideaId, {
  title, move = "", writeBack = "replace", stepId = null,
} = {}, { now, makeId } = {}) {
  const noop = { pad, step: null };
  if (!pad || typeof ideaId !== "string" || !ideaId) return noop;
  const annotations = pad.doc?.annotations ?? [];
  const idx = annotations.findIndex((a) => a.id === ideaId);
  if (idx === -1) return noop;
  if (annotations[idx].stepId) return noop; // already worked — a move was performed
  const trimmed = typeof title === "string" ? title.trim() : "";
  if (!trimmed) return noop;

  const sid = typeof stepId === "string" && stepId ? stepId : makeId("step");
  const step = createStep({ id: sid, title: trimmed }, { makeId });

  // The worked idea becomes its own INDEPENDENT sibling thread — a root thread at
  // depth 1, mirroring promoteSpanToMove so both entry paths yield identical threads.
  const nextThreads = [...(pad.threads ?? []), {
    id: makeId("thread"),
    steps: [step],
    subThreads: [],
    doc: emptyDoc(),
    parentAnchor: null,
    createdAt: now,
  }];

  const nextAnnotations = annotations.map((a, i) =>
    i === idx
      ? {
          ...a,
          stepId: sid,
          stepTitle: trimmed,
          move: typeof move === "string" ? move : "",
          writeBack: writeBack === "annotate" ? "annotate" : "replace",
        }
      : a,
  );

  let next = withThreads(pad, nextThreads, { now });
  next = {
    ...next,
    doc: {
      ...(next.doc ?? { text: "", annotations: [] }),
      annotations: nextAnnotations,
    },
  };
  return { pad: next, step };
}

/** Set a step's captured output text (by id). */
export function setStepOutput(pad, { stepId = null, output = "" } = {}, { now } = {}) {
  if (!pad || !stepId) return pad;
  const text = typeof output === "string" ? output : "";
  const nextThreads = patchStepByIdInThreads(pad.threads, stepId, (step) =>
    step.output === text ? step : { ...step, output: text },
  );
  if (nextThreads === pad.threads) return pad;
  return withThreads(pad, nextThreads, { now });
}

/**
 * Set a step's title by id, anywhere in the tree — used to rename a drilled
 * thread's goal from the breadcrumb/title. Same ref when unchanged.
 */
export function setStepTitleById(pad, { stepId = null, title = "" } = {}, { now } = {}) {
  if (!pad || !stepId) return pad;
  const trimmed = typeof title === "string" ? title.trim() : "";
  const nextThreads = patchStepByIdInThreads(pad.threads, stepId, (step) =>
    step.title === trimmed ? step : { ...step, title: trimmed },
  );
  if (nextThreads === pad.threads) return pad;
  return withThreads(pad, nextThreads, { now });
}

// ---------------------------------------------------------------------------
// Pad addressing — locate/patch a thread's document surface anywhere in the tree.
// A "pad locator" is null (the root document, pad.doc) or a thread id
// (that thread's doc). This is the spine of the recursive resolve: one splice
// targets the root doc OR any drilled sub-pad. (recursive-resolve contract)
// ---------------------------------------------------------------------------

/** Find a thread anywhere in the tree by id, or null. */
export function findThreadById(pad, threadId) {
  if (!pad || !threadId) return null;
  let found = null;
  function visit(thread) {
    if (found) return;
    if (thread.id === threadId) { found = thread; return; }
    for (const drill of thread.subThreads ?? []) visit(drill);
  }
  for (const thread of pad.threads ?? []) visit(thread);
  return found;
}

/** Patch a thread (by id) anywhere in the tree; same ref if unchanged. */
function patchThreadById(threads, threadId, patchFn) {
  let changed = false;
  const next = (threads ?? []).map((root) =>
    patchThreadTree(root, (thread) => {
      if (thread.id !== threadId) return thread;
      const patched = patchFn(thread);
      if (patched === thread) return thread;
      changed = true;
      return patched;
    }),
  );
  return changed ? next : threads;
}

/** The document surface for a thread, or the root document when locator is null. */
export function padForThread(pad, padLocator = null) {
  if (padLocator == null) return pad?.doc ?? { text: "", annotations: [] };
  const thread = findThreadById(pad, padLocator);
  return thread?.doc ?? null;
}

/** Write a pad back to its location (root pad.doc, or a thread's doc). */
function withPad(pad, padLocator, nextDoc, { now } = {}) {
  if (padLocator == null) return { ...pad, doc: nextDoc, updatedAt: now };
  const nextThreads = patchThreadById(pad.threads, padLocator, (thread) => ({ ...thread, doc: nextDoc }));
  if (nextThreads === pad.threads) return pad;
  return { ...pad, threads: nextThreads, updatedAt: now };
}

/** Set a pad's text — padLocator null = the root document, a thread id = that thread's sub-pad. */
export function setPadText(pad, { padLocator = null, text, nodes = null } = {}, { now, makeId } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad; // unknown thread — same ref
  if (doc.phase === "cultivate") return pad; // frozen — editing blocked until reveal
  const nextText = typeof text === "string" ? text : "";
  const base = ensureDocIdeas(doc, { makeId });
  const ideas = Array.isArray(nodes) && nodes.length > 0
    ? syncIdeasFromNodes(base.ideas ?? [], nodes, { makeId })
    : reconcileIdeasFromText(base.ideas ?? [], nextText, { makeId });
  const syncedText = ideasToText(ideas);
  const prevIdeas = base.ideas ?? [];
  const unchanged = (base.text ?? "") === syncedText
    && prevIdeas.length === ideas.length
    && prevIdeas.every((i, idx) => i.id === ideas[idx]?.id && i.text === ideas[idx]?.text);
  if (unchanged) return pad;
  // Writing moves offsets; keep drilled and hidden passages on their words.
  const annotations = reanchorAnnotations(syncedText, base.annotations ?? []);
  return withPad(pad, padLocator, { ...base, text: syncedText, ideas, annotations }, { now });
}

// ---------------------------------------------------------------------------
// Visibility toggle — hide spans the user no longer wants to see.
//
// A pure view concern, deliberately NOT a move: hiding records a lightweight
// "hidden" marker annotation over a range; the render layer collapses it so the
// text drops out of sight. pad.text is never touched, so revealing simply drops
// the marker and the text reappears. A hidden marker has no step, intent, or
// write-back — it is not an idea or an insight, just a range set out of view.
// ---------------------------------------------------------------------------

/**
 * Hide a span from view in a pad (the root document when padLocator is null, else
 * a sub-pad). Same ref on an invalid range or unknown pad. Returns the next pad.
 */
export function hideSpan(pad, { padLocator = null, selectionStart, selectionEnd, selectedText = "" } = {}, { now, makeId } = {}) {
  if (!pad) return pad;
  if (
    typeof selectionStart !== "number" ||
    typeof selectionEnd !== "number" ||
    selectionStart >= selectionEnd
  ) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const text = typeof selectedText === "string" ? selectedText : "";
  // Pushed directly (not via addPadAnnotation, which requires a stepId): a hidden
  // marker is stepless by design — it carries a range and nothing else.
  const annotation = {
    id: makeId("hide"),
    selectionStart,
    selectionEnd,
    selectedText: text,
    source: text,
    stepId: null,
    stepTitle: "",
    intent: null,
    note: "",
    move: "",
    writeBack: "replace",
    hidden: true,
    createdAt: now,
    resolved: false,
    placement: "anchored",
    resolvedAt: null,
  };
  return withPad(pad, padLocator, { ...doc, annotations: [...(doc.annotations ?? []), annotation] }, { now });
}

/**
 * Reveal everything hidden in a pad — drop every hidden marker. The underlying
 * text was never removed, so it reappears. Same ref when nothing is hidden.
 */
export function revealHiddenInPad(pad, { padLocator = null } = {}, { now } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const annotations = doc.annotations ?? [];
  const next = annotations.filter((a) => a.hidden !== true);
  if (next.length === annotations.length) return pad;
  return withPad(pad, padLocator, { ...doc, annotations: next }, { now });
}

/**
 * Add an anchor annotation to a PAD — padLocator null = the root document, a
 * thread id = that thread's sub-pad. Pad-targeted twin of addThinkPadAnnotation.
 * The stepId-required validation is LOAD-BEARING: a thread drill writes its parent
 * anchor carrying the CHILD step's id, so the roll-up (resolveStepIntoPad) can
 * re-find that anchor by stepId one level up. (recursive-resolve contract §6.3)
 */
export function addPadAnnotation(pad, { padLocator = null, annotation } = {}, { now, makeId } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad; // unknown thread — same ref
  const base = ensureDocIdeas(doc, { makeId });
  const { id, selectionStart, selectionEnd, selectedText, source, stepId, stepTitle, move, writeBack, createdAt, resolved, placement, resolvedAt, intent, note, tag, ideaId, blockId } = annotation ?? {};
  // An insert point (a routine called with nothing selected) holds no words: it is a point after a paragraph.
  const insert = annotation?.insert === true;
  if (
    typeof id !== "string" || !id ||
    typeof stepId !== "string" || !stepId ||
    typeof selectionStart !== "number" ||
    typeof selectionEnd !== "number" ||
    (insert ? selectionStart !== selectionEnd || selectionStart < 0 : selectionStart >= selectionEnd)
  ) return pad;
  const explicitIdeaId = typeof ideaId === "string" && ideaId ? ideaId : blockId;
  const resolvedIdeaId = typeof explicitIdeaId === "string" && explicitIdeaId
    ? explicitIdeaId
    : insert ? null : ideaIdForRange(base.ideas, selectionStart, selectionEnd);
  const nextDoc = {
    ...base,
    annotations: [...(base.annotations ?? []), {
      id,
      ideaId: resolvedIdeaId,
      selectionStart,
      selectionEnd,
      selectedText: typeof selectedText === "string" ? selectedText : "",
      source: typeof source === "string" ? source : "",
      stepId,
      stepTitle: typeof stepTitle === "string" ? stepTitle : "",
      // Intent (the passive noun) and a freeform note ride along uniformly so
      // worked ideas and parked ones share one record shape. The worked path
      // leaves them empty; captureIdea is where they're set.
      intent: INTENT_CLASSES.includes(intent) ? intent : null,
      note: typeof note === "string" ? note : "",
      // Tag: the user's epistemic stance toward this span (question/expand/converge).
      // Distinct from `intent` (what the text IS) — tag is what you're doing with it.
      tag: ANNOTATION_TAG_LIST.includes(tag) ? tag : null,
      // The applied move's id (display/provenance) and its write-back mode
      // (how the splice lands the output). Both default to a freeform replace
      // so non-move promotions behave exactly as before.
      move: typeof move === "string" ? move : "",
      writeBack: writeBack === "annotate" ? "annotate" : "replace",
      createdAt: typeof createdAt === "string" && createdAt ? createdAt : now,
      resolved: resolved === true,
      placement: ["appended", "annotated"].includes(placement) ? placement : "anchored",
      resolvedAt: typeof resolvedAt === "string" && resolvedAt ? resolvedAt : null,
      ...(insert ? { insert: true } : {}),
    }],
  };
  return withPad(pad, padLocator, nextDoc, { now });
}

/** Resolved-annotation moves of a PAD — padLocator null = the root document. */
export function getPadMoves(pad, padLocator = null) {
  if (!pad) return [];
  const doc = padForThread(pad, padLocator);
  if (!doc) return [];
  return (doc.annotations ?? [])
    .filter((a) => a.resolved === true)
    .map((a) => ({
      id: a.id,
      source: a.source ?? "",
      output: a.selectedText ?? "",
      resolvedAt: a.resolvedAt ?? "",
      stepTitle: a.stepTitle ?? "",
      move: a.move ?? "",
    }))
    .sort((a, b) => (a.resolvedAt < b.resolvedAt ? -1 : 1));
}

/**
 * The splice CORE (private): write a step's output into a PAD at its anchor span
 * and report the changed region as `delta`. padLocator null = the root document
 * (pad.doc), a thread id = that thread's sub-pad. Tolerant: exact-range
 * match → re-find by selectedText → append fallback. Trailing annotations after
 * the splice shift by `amount`. Idempotent (an already-resolved step is a no-op)
 * and a no-op when output is empty.
 *
 * Returns { pad, delta } where delta = { padLocator, shiftFrom, amount } for a
 * real splice, or null for every no-op path. resolveStepIntoPad wraps this and
 * discards delta; the recursive roll-up (resolveThreadIntoParent) keeps it.
 *
 * SUSSMAN HOOK (deferred): a child's roll-up can invalidate sibling spans in the
 * parent pad ("goal clobbering"). v1 splices naively. `delta` is returned so a
 * future conflict-aware pass can re-validate siblings and surface clobbers rather
 * than overwrite silently. See docs/recursive-resolve-contract.md §6.6.
 */
function spliceStepIntoPad(pad, { stepId = null, padLocator = null, now, makeId } = {}) {
  const none = { pad, delta: null };
  if (!pad || !stepId) return none;
  const step = findStepDeep(pad, stepId);
  if (!step) return none;
  let output = typeof step.output === "string" ? step.output : "";
  if (!output) return none;
  const doc = padForThread(pad, padLocator);
  if (!doc) return none;
  const annotations = doc.annotations ?? [];
  const annIdx = annotations.findIndex((a) => a.stepId === stepId && a.resolved !== true);
  if (annIdx === -1) return none;

  const ann = annotations[annIdx];
  if (ann.insert === true) return spliceInsert(pad, { padLocator, doc, annIdx, output, now, makeId });
  const text = doc.text ?? "";
  const anchor = typeof ann.selectedText === "string" ? ann.selectedText : "";
  // Perspective moves (Doubt, Support, Branch, …) ANNOTATE: keep the motivating
  // text and add the insight beside it. Convergent moves (Clarify, Resolve) and
  // freeform promotions REPLACE the span outright (mess → result).
  const annotate = ann.writeBack === "annotate";

  // Locate the anchor span: exact stored range → re-find by text → not found.
  let anchorStart;
  let anchorEnd;
  let found = false;
  if (anchor && text.slice(ann.selectionStart, ann.selectionEnd) === anchor) {
    anchorStart = ann.selectionStart;
    anchorEnd = ann.selectionEnd;
    found = true;
  } else if (anchor && text.indexOf(anchor) !== -1) {
    anchorStart = text.indexOf(anchor);
    anchorEnd = anchorStart + anchor.length;
    found = true;
  }

  let newText;
  let outStart; // where `output` begins in newText
  let placement;
  let shiftFrom; // annotations starting at/after this offset move by `amount`
  let amount;

  if (!found) {
    // Anchor gone — append at the end (identical for both write-back modes).
    const sep = text.length > 0 && !text.endsWith("\n") ? "\n" : "";
    outStart = text.length + sep.length;
    newText = text + sep + output;
    placement = "appended";
    shiftFrom = text.length;
    amount = sep.length + output.length;
  } else if (annotate) {
    // Insert the insight as its own block right after the anchor; keep the anchor.
    const after = text.slice(anchorEnd);
    // (A connection is a paragraph of its own: a blank line on either side.)
    const lead = ann.connect === true ? "\n\n" : "\n";
    const trail = after.length > 0 && !after.startsWith("\n") ? lead : "";
    const insertion = lead + output + trail;
    newText = text.slice(0, anchorEnd) + insertion + after;
    outStart = anchorEnd + lead.length;
    placement = "annotated";
    shiftFrom = anchorEnd;
    amount = insertion.length;
  } else {
    // Replace the anchor span with the output. A synthesis writes its idea in
    // the first pick's place and keeps the paragraphs it did not pick.
    if (ann.synthesis === true) output = composeSynthesis(text.slice(anchorStart, anchorEnd), ann.picks ?? null, output);
    newText = text.slice(0, anchorStart) + output + text.slice(anchorEnd);
    outStart = anchorStart;
    placement = "anchored";
    shiftFrom = anchorEnd;
    amount = output.length - (anchorEnd - anchorStart);
  }

  const nextAnnotations = annotations.map((a, i) => {
    if (i === annIdx) {
      return {
        ...a,
        selectionStart: outStart,
        selectionEnd: outStart + output.length,
        selectedText: output,
        resolved: true,
        placement,
        resolvedAt: now,
      };
    }
    if (found && a.selectionStart >= shiftFrom) {
      return { ...a, selectionStart: a.selectionStart + amount, selectionEnd: a.selectionEnd + amount };
    }
    return a;
  });

  const nextDoc = { ...doc, text: newText, annotations: nextAnnotations };
  return {
    pad: withPad(pad, padLocator, nextDoc, { now }),
    delta: { padLocator: padLocator ?? null, shiftFrom, amount },
  };
}

/**
 * Splice the output of a routine called at a point (an insert): it lands as a new paragraph right after the paragraph
 * it was called beside, found by that paragraph's id wherever it has moved; at the start when it was called before
 * any paragraph; at the end when its paragraph is gone. The paragraphs are kept in step with the text, by words.
 */
function spliceInsert(pad, { padLocator, doc, annIdx, output, now, makeId }) {
  const annotations = doc.annotations ?? [];
  const ann = annotations[annIdx];
  const text = doc.text ?? "";
  const ranges = ideaRanges(readDocIdeas(doc));
  const para = ann.ideaId ? ranges.find((r) => r.id === ann.ideaId) : null;
  const gone = !!ann.ideaId && !para;
  const pos = para ? para.end : gone ? text.length : 0;
  const head = text.slice(0, pos).replace(/\s+$/, "");
  const tail = text.slice(pos).replace(/^\s+/, "");
  const newText = [head, output, tail].filter((t) => t).join("\n\n");
  const outStart = head ? head.length + 2 : 0;
  const amount = newText.length - text.length;
  const nextAnnotations = annotations.map((a, i) => {
    if (i === annIdx) {
      return {
        ...a, selectionStart: outStart, selectionEnd: outStart + output.length, selectedText: output,
        resolved: true, placement: gone ? "appended" : "anchored", resolvedAt: now,
      };
    }
    if (a.selectionStart >= pos && !(a.insert === true && a.selectionStart === pos && a.resolved !== true)) {
      return { ...a, selectionStart: a.selectionStart + amount, selectionEnd: a.selectionEnd + amount };
    }
    return a;
  });
  const ideas = reconcileIdeasByText(readDocIdeas(doc), newText, { makeId });
  const nextDoc = { ...doc, text: newText, ideas, annotations: nextAnnotations };
  return {
    pad: withPad(pad, padLocator, nextDoc, { now }),
    delta: { padLocator: padLocator ?? null, shiftFrom: pos, amount },
  };
}

/** Where a routine called at `at` (a character offset) is anchored: after the paragraph the point is in or follows. */
function insertPointAt(doc, at) {
  const ranges = ideaRanges(readDocIdeas(doc));
  const n = Number.isFinite(at) ? at : Infinity;
  const para = ranges.find((r) => n >= r.start && n <= r.end) ?? [...ranges].reverse().find((r) => r.end <= n) ?? null;
  return { ideaId: para?.id ?? null, offset: para ? para.end : 0 };
}

/**
 * KEYSTONE: splice a step's output into a PAD at its anchor span — padLocator
 * null = the root document (pad.doc), a thread id = that thread's sub-pad.
 * Tolerant + idempotent (see spliceStepIntoPad). Returns the next pad only;
 * both the lens write-back and the recursive roll-up go through this splice.
 */
export function resolveStepIntoPad(pad, { stepId = null, padLocator = null, now } = {}) {
  return spliceStepIntoPad(pad, { stepId, padLocator, now }).pad;
}

/**
 * Back-compat base case: resolve a step's output into the ROOT document
 * (pad.doc) — the lens write-back. A drill resolves into its parent
 * thread's pad by passing padLocator (recursive-resolve contract, Slice 2).
 */
export function resolveStepIntoDocument(pad, { stepId = null, now } = {}) {
  return resolveStepIntoPad(pad, { stepId, padLocator: null, now });
}

// ---------------------------------------------------------------------------
// Recursive resolve (drill-down). Drill into a span → it opens its OWN nested
// sub-pad seeded from the span; think there; when it converges, roll the result
// back UP into the parent span. The whole surface (pad / threads / insights) is a
// pure function of the navigation stack head. A drill is the recursive case of a move; the
// lens is the base case. See docs/recursive-resolve-contract.md §6.
// ---------------------------------------------------------------------------

/**
 * Drill a span into its OWN nested sub-pad and (via the store) descend. The
 * recursive case of a move: instead of typing the output (the lens base case),
 * you derive it in a child think-pad seeded from the span. Creates a child thread
 * with one seeded goal step + a sub-pad seeded with selectedText, sets its
 * parentAnchor back-ref, pushes it (root threads when parentThreadId is null, else
 * the parent thread's subThreads), and writes the anchor annotation into the
 * PARENT pad carrying the CHILD step's id (the linchpin that lets the roll-up
 * reuse the keystone splice). The reducer does NOT move the surface pointer — the
 * store does, mirroring navigateToThread. Returns { pad, thread, annotationId }. (§6.1)
 */
export function drillIntoSpan(pad, {
  parentThreadId = null, title, selectionStart, selectionEnd, selectedText = "",
  move = "", writeBack = "replace", stepId = null, annotationId = null, frameId = null, tag = null,
  insert = false, at = null,
} = {}, { now, makeId } = {}) {
  const noop = { pad, frame: null, annotationId: null };
  if (!pad) return noop;
  const trimmed = typeof title === "string" ? title.trim() : "";
  if (!trimmed) return noop;
  // Called with nothing selected (an insert): anchored after the paragraph at `at`, holding no words.
  if (insert === true) {
    const doc = padForThread(pad, parentThreadId);
    if (doc == null) return noop;
    const point = insertPointAt(doc, at);
    return drillAt(pad, { parentThreadId, title: trimmed, move, stepId, annotationId, frameId, point }, { now, makeId });
  }
  if (
    typeof selectionStart !== "number" ||
    typeof selectionEnd !== "number" ||
    selectionStart >= selectionEnd
  ) return noop;
  // The parent pad must exist: the root always does; a thread must be in the tree.
  if (padForThread(pad, parentThreadId) == null) return noop;

  const sid = typeof stepId === "string" && stepId ? stepId : makeId("step");
  const aid = typeof annotationId === "string" && annotationId ? annotationId : makeId("ann");
  const fid = typeof frameId === "string" && frameId ? frameId : makeId("thread");
  const seedText = typeof selectedText === "string" ? selectedText : "";

  // One seeded goal step, an empty sub-pad (user types freely; title carries the
  // context), and a parentAnchor back-ref pointing at the anchor we add below.
  const step = createStep({ id: sid, title: trimmed }, { makeId });
  const frame = {
    id: fid,
    move: typeof move === "string" ? move : "",
    steps: [step],
    subThreads: [],
    doc: emptyDoc(),
    parentAnchor: { annotationId: aid, parentFrameId: parentThreadId ?? null },
    createdAt: now,
  };

  // A root-level drill is a sibling root thread; a nested drill goes on its
  // parent thread's subThreads.
  const nextThreads = parentThreadId == null
    ? [...(pad.threads ?? []), frame]
    : patchThreadById(pad.threads, parentThreadId, (p) => ({
        ...p, subThreads: [...(p.subThreads ?? []), frame],
      }));
  let next = withThreads(pad, nextThreads, { now });

  // Anchor the span in the PARENT pad, carrying the child step's id.
  next = addPadAnnotation(next, { padLocator: parentThreadId ?? null, annotation: {
    id: aid,
    selectionStart,
    selectionEnd,
    selectedText: seedText,
    source: seedText,
    stepId: sid,
    stepTitle: trimmed,
    move: typeof move === "string" ? move : "",
    writeBack: writeBack === "annotate" ? "annotate" : "replace",
    tag: ANNOTATION_TAG_LIST.includes(tag) ? tag : null,
    createdAt: now,
    resolved: false,
    placement: "anchored",
    resolvedAt: null,
  } }, { now, makeId });

  return { pad: next, frame, annotationId: aid };
}

/** A thread opened at a point: the same as a drill, with an anchor that holds no words. */
function drillAt(pad, { parentThreadId, title, move, stepId, annotationId, frameId, point }, { now, makeId }) {
  const sid = typeof stepId === "string" && stepId ? stepId : makeId("step");
  const aid = typeof annotationId === "string" && annotationId ? annotationId : makeId("ann");
  const fid = typeof frameId === "string" && frameId ? frameId : makeId("thread");
  const frame = {
    id: fid,
    move: typeof move === "string" ? move : "",
    steps: [createStep({ id: sid, title }, { makeId })],
    subThreads: [],
    doc: emptyDoc(),
    parentAnchor: { annotationId: aid, parentFrameId: parentThreadId ?? null, insert: true },
    createdAt: now,
  };
  const nextThreads = parentThreadId == null
    ? [...(pad.threads ?? []), frame]
    : patchThreadById(pad.threads, parentThreadId, (p) => ({ ...p, subThreads: [...(p.subThreads ?? []), frame] }));
  let next = withThreads(pad, nextThreads, { now });
  next = addPadAnnotation(next, { padLocator: parentThreadId ?? null, annotation: {
    id: aid, insert: true, ideaId: point.ideaId,
    selectionStart: point.offset, selectionEnd: point.offset, selectedText: "", source: "",
    stepId: sid, stepTitle: title, move: typeof move === "string" ? move : "", writeBack: "replace",
    createdAt: now, resolved: false, placement: "anchored", resolvedAt: null,
  } }, { now, makeId });
  return { pad: next, frame, annotationId: aid };
}

/**
 * Roll a drill's converged result UP into its parent span — the recursive
 * counterpart of the lens write-back, and THE keystone of this feature.
 * Single-loop (always): the result replaces/annotates the focused span in the
 * PARENT pad via the tested splice. Double-loop (optional, reframe.goal): also
 * rewrite the parent thread's goal — the drill changed what the parent is about.
 * Archives, never deletes: the sub-pad/thread stay; the parent anchor flips to
 * resolved (re-opening that span re-enters the drill). Idempotent; no-op on empty
 * result. Returns { pad, resolved, delta, parentFrameId, childStepId }: delta
 * is the reserved Sussman hook; parentFrameId/childStepId let the store ascend +
 * log without a second lookup. (§6.4)
 */
export function resolveThreadIntoParent(pad, { threadId, result, reframe = null } = {}, { now, makeId } = {}) {
  const noop = { pad, resolved: false, delta: null, parentFrameId: null, childStepId: null };
  if (!pad || !threadId) return noop;
  const frame = findThreadById(pad, threadId);
  if (!frame) return noop;
  const text = typeof result === "string" ? result.trim() : "";
  if (threadIsOpen(frame) && !text) return noop; // open thread — synthesize first
  if (!text) return noop; // empty result — nothing to fold up
  const anchor = frame.parentAnchor;
  if (!anchor || typeof anchor.annotationId !== "string" || !anchor.annotationId) return noop;
  const childStep = frame.steps?.[0]; // a focus thread has exactly one seeded goal step
  if (!childStep) return noop;
  const parentFrameId = anchor.parentFrameId ?? null;

  // Idempotency: if the parent anchor is already resolved, return the SAME ref —
  // BEFORE setStepOutput, which would otherwise mint a new ref and report a
  // misleading resolved:true. The only true same-ref no-op on re-resolve.
  const parentDoc = padForThread(pad, parentFrameId);
  const anchorRec = (parentDoc?.annotations ?? []).find((a) => a.id === anchor.annotationId);
  if (anchorRec?.resolved === true) {
    return { pad, resolved: true, delta: null, parentFrameId, childStepId: childStep.id };
  }

  // Single-loop (always): set the child's output, then splice it into the parent
  // pad at the anchor using the tested tolerant logic. Items accepted at this
  // thread's gate travel up as caveats on the result.
  let next = withCaveats(pad, threadId, { now });
  next = setStepOutput(next, { stepId: childStep.id, output: text }, { now });
  const spliced = spliceStepIntoPad(next, { stepId: childStep.id, padLocator: parentFrameId, now, makeId });
  next = spliced.pad;
  if (anchorRec?.synthesis === true) {
    next = settleSynthesis(next, parentFrameId, anchorRec.id, { now, makeId });
  }

  // Double-loop (optional): rewrite the parent's framing/goal.
  const goal = typeof reframe?.goal === "string" ? reframe.goal.trim() : "";
  if (goal && parentFrameId != null) {
    const parentStep = findThreadById(next, parentFrameId)?.steps?.[0];
    if (parentStep) {
      const nextThreads = patchStepByIdInThreads(next.threads, parentStep.id, (s) =>
        s.title === goal ? s : { ...s, title: goal },
      );
      if (nextThreads !== next.threads) next = withThreads(next, nextThreads, { now });
    }
  }
  // parentFrameId == null: the root document has no goal object, so a reframe
  // degrades to span-replacement only. Rewriting the root's framing is a manual
  // title edit in v1 — the price of keeping pad.doc special. (§6.4.3)

  return { pad: next, resolved: true, delta: spliced.delta, parentFrameId, childStepId: childStep.id };
}

// ---------------------------------------------------------------------------
// Surface navigation — a single pointer (pad.surfaceThreadId) drives which pad
// shows; the breadcrumb trail is DERIVED from the owns-tree on read, never
// stored. null = root document, a thread id = that thread's sub-pad. (§6.5)
// ---------------------------------------------------------------------------

/** The surface pointer: null = root document, a thread id = that thread's sub-pad. */
export function surfaceHead(pad) {
  return pad?.surfaceThreadId ?? null;
}

/** Thread id on the surface, or null on the root document. (Alias of surfaceHead.) */
export function surfaceThreadId(pad) {
  return pad?.surfaceThreadId ?? null;
}

function findTreePathToThread(pad, targetId) {
  if (!pad || !targetId) return [];
  function visit(thread, trail) {
    const nextTrail = [...trail, thread];
    if (thread.id === targetId) return nextTrail;
    for (const drill of thread.subThreads ?? []) {
      const hit = visit(drill, nextTrail);
      if (hit) return hit;
    }
    return null;
  }
  for (const root of pad.threads ?? []) {
    const hit = visit(root, []);
    if (hit) return hit;
  }
  return [];
}

/**
 * Root → surface thread chain for the breadcrumb (excludes the root document).
 * Derived from the owns-tree: the surface pointer is only the leaf id, so the
 * ancestor trail is recomputed here rather than stored as a stack.
 */
export function surfaceThreadPath(pad) {
  return findTreePathToThread(pad, pad?.surfaceThreadId ?? null);
}

/** Navigate to a thread at any depth (null = root document). No-op if unknown/unchanged. */
export function navigateToThread(pad, threadId, { now } = {}) {
  if (!pad) return pad;
  const target = typeof threadId === "string" && threadId ? threadId : null;
  if (target !== null && !findThreadById(pad, target)) return pad;
  if ((pad.surfaceThreadId ?? null) === target) return pad;
  return { ...pad, surfaceThreadId: target, updatedAt: now };
}

/** Descend onto a child thread — with a single pointer this just sets the head. */
export function pushSurface(pad, threadId, { now } = {}) {
  return navigateToThread(pad, threadId, { now });
}

/** Ascend one level — move the surface to the current thread's parent (or root). */
export function popSurface(pad, { now } = {}) {
  if (!pad) return pad;
  const path = findTreePathToThread(pad, pad.surfaceThreadId ?? null);
  if (path.length === 0) return pad; // already at the root document
  const parent = path.length >= 2 ? path[path.length - 2].id : null;
  return navigateToThread(pad, parent, { now });
}

/** Jump to a breadcrumb index (0 = root document, i = the i-th ancestor thread). */
export function jumpToSurfaceIndex(pad, index, { now } = {}) {
  if (!pad) return pad;
  const path = findTreePathToThread(pad, pad.surfaceThreadId ?? null);
  const i = typeof index === "number" ? Math.floor(index) : 0;
  const target = i <= 0 ? null : (path[i - 1]?.id ?? null);
  return navigateToThread(pad, target, { now });
}

/**
 * Discard an EMPTY drill on abandon: remove the thread from its parent's
 * subThreads (or the root threads) AND remove its parent-pad anchor — but ONLY
 * when the drill is truly untouched (empty body, no resolved annotation, no step
 * output, no children, not completed). Otherwise same ref: a worked drill is
 * never destroyed. Keeps abandoned loops from littering the breadcrumb without
 * violating "steps never shrink" — a never-worked thread carries no state. Only
 * acts on subThreads (threads with a parentAnchor). (§7.6 / invariant #5)
 */
export function discardThread(pad, threadId, { now, evenTagged = false } = {}) {
  if (!pad || !threadId) return pad;
  const thread = findThreadById(pad, threadId);
  if (!thread || !thread.parentAnchor) return pad; // not a drill — leave it
  const parentFrameId = thread.parentAnchor.parentFrameId ?? null;
  const annotationId = thread.parentAnchor.annotationId ?? null;

  // A drill is "untouched" (abandonable) when the user typed nothing: sub-pads
  // start empty (no seeding), so an empty body means untouched. The anchor must
  // be unresolved to even consider discarding — a resolved anchor means work
  // happened (the result was written back). Plus: no own annotations, no step
  // output, no children, not completed. Any disqualifier → keep.
  const parentDoc = padForThread(pad, parentFrameId);
  const anchorRec = (parentDoc?.annotations ?? []).find((a) => a.id === annotationId) ?? null;
  // A tagged passage is a move in its own right: it stays open beside the page
  // until it is answered or removed by hand (evenTagged), even with no work in it.
  if (anchorRec?.tag && !evenTagged) return pad;
  const seed = anchorRec && anchorRec.resolved !== true ? (anchorRec.selectedText ?? "") : null;
  const bodyUntouched = seed !== null && (thread.doc?.text ?? "") === "";
  const noOwnAnnotations = (thread.doc?.annotations ?? []).length === 0;
  const noOutput = (thread.steps?.[0]?.output ?? "") === "";
  const noChildren = (thread.subThreads ?? []).length === 0;
  const notCompleted = !thread.steps?.[0]?.completedAt;
  if (!(bodyUntouched && noOwnAnnotations && noOutput && noChildren && notCompleted)) return pad;

  const nextThreads = parentFrameId == null
    ? (pad.threads ?? []).filter((t) => t.id !== threadId)
    : patchThreadById(pad.threads, parentFrameId, (p) => ({
        ...p, subThreads: (p.subThreads ?? []).filter((d) => d.id !== threadId),
      }));
  // A plain threads swap, NOT withThreads: abandoning a drill must never complete the
  // document, even when it removes the last root thread (withThreads would flip
  // active→completed on an empty list). State is preserved.
  let next = { ...pad, threads: nextThreads, updatedAt: now };

  // Remove the now-dangling parent-pad anchor.
  if (annotationId) {
    const doc = padForThread(next, parentFrameId);
    const annotations = (doc?.annotations ?? []).filter((a) => a.id !== annotationId);
    if (doc && annotations.length !== doc.annotations.length) {
      next = withPad(next, parentFrameId, { ...doc, annotations }, { now });
    }
  }
  return next;
}

/**
 * Remove a thread on a passage whatever is in it (queue close-out-moves): the thread and the threads inside it, its
 * mark on the passage it was opened on, and items moved up from it that are still undecided where they landed. A
 * screen inside it goes back to where it was started. Same pad for an unknown thread or one not on a passage.
 * Requests it sent are cancelled by the shell once it is gone, which cannot be taken back: callers offer Undo first.
 */
export function removeThread(pad, threadId, { now } = {}) {
  if (!pad || !threadId) return pad;
  const thread = findThreadById(pad, threadId);
  if (!thread || !thread.parentAnchor) return pad;
  const parentFrameId = thread.parentAnchor.parentFrameId ?? null;
  const annotationId = thread.parentAnchor.annotationId ?? null;
  const gone = new Set();
  const visit = (t) => { gone.add(t.id); (t.subThreads ?? []).forEach(visit); };
  visit(thread);

  const nextThreads = parentFrameId == null
    ? (pad.threads ?? []).filter((t) => t.id !== threadId)
    : patchThreadById(pad.threads, parentFrameId, (p) => ({
        ...p, subThreads: (p.subThreads ?? []).filter((d) => d.id !== threadId),
      }));
  // A plain threads swap, as in discardThread: removing a thread never completes the document.
  let next = { ...pad, threads: nextThreads, updatedAt: now };

  if (annotationId) {
    const doc = padForThread(next, parentFrameId);
    const annotations = (doc?.annotations ?? []).filter((a) => a.id !== annotationId);
    if (doc && annotations.length !== doc.annotations.length) next = withPad(next, parentFrameId, { ...doc, annotations }, { now });
  }

  // Items moved up from it (from inside it, or its own move lifted) would be open with nothing behind them.
  const fromIt = (l) => !l.disposition && (
    gone.has(l.from?.padLocator) || (l.from?.annotationId === annotationId && (l.from?.padLocator ?? null) === parentFrameId));
  const locators = [null];
  const walk = (t) => { locators.push(t.id); (t.subThreads ?? []).forEach(walk); };
  (next.threads ?? []).forEach(walk);
  for (const loc of locators) {
    const doc = padForThread(next, loc);
    if (doc?.lifted?.some(fromIt)) next = withPad(next, loc, { ...doc, lifted: doc.lifted.filter((l) => !fromIt(l)) }, { now });
  }

  if (gone.has(next.surfaceThreadId)) next = { ...next, surfaceThreadId: parentFrameId };
  return next;
}

/**
 * Set (or clear) the tag on an annotation in any pad surface.
 * padLocator null = the root document, a thread id = a sub-pad. No-op when
 * the annotation is not found or the tag is already the target value.
 */
export function tagPadAnnotation(pad, { padLocator = null, annotationId, tag } = {}, { now } = {}) {
  if (!pad || !annotationId) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const annotations = doc.annotations ?? [];
  const idx = annotations.findIndex((a) => a.id === annotationId);
  if (idx === -1) return pad;
  const cur = annotations[idx];
  const nextTag = ANNOTATION_TAG_LIST.includes(tag) ? tag : null;
  if ((cur.tag ?? null) === nextTag) return pad;
  const nextAnnotations = [...annotations];
  nextAnnotations[idx] = { ...cur, tag: nextTag };
  return withPad(pad, padLocator, { ...doc, annotations: nextAnnotations }, { now });
}

/** Patch a single annotation by id (offsets, resolved flag, etc.). */
export function updateThinkPadAnnotation(pad, annotationId, patch = {}, { now } = {}) {
  if (!pad || !annotationId) return pad;
  const annotations = pad.doc?.annotations ?? [];
  const idx = annotations.findIndex((a) => a.id === annotationId);
  if (idx === -1) return pad;
  const cur = annotations[idx];
  const merged = { ...cur, ...patch, id: cur.id };
  const changed = Object.keys(merged).some((k) => merged[k] !== cur[k]);
  if (!changed) return pad;
  const nextAnnotations = [...annotations];
  nextAnnotations[idx] = merged;
  return {
    ...pad,
    doc: { ...(pad.doc ?? { text: "", annotations: [] }), annotations: nextAnnotations },
    updatedAt: now,
  };
}

/**
 * Derive the ordered list of moves from resolved annotations.
 * Root-document convenience: the padLocator=null case of getPadMoves.
 */
export function getContextMoves(pad) {
  return getPadMoves(pad, null);
}

/**
 * Project every idea into a unified panel row — the basis for the one Ideas list
 * where parked captures and worked threads share the same space. One array,
 * three derived states:
 *   parked   — stepId === null: a captured span, no move performed yet
 *   active   — has a step, not resolved: a thread in progress
 *   resolved — output written back (also surfaces via getPadMoves)
 * `frameId` is the root thread for worked ideas (null while parked), so the
 * panel can drive focus/lens controls. Order is capture order (newest last).
 */
export function ideasForPanel(pad) {
  if (!pad) return [];
  // Hidden markers are a pure visibility concern, never ideas — keep them out.
  const annotations = (pad.doc?.annotations ?? []).filter((a) => a.hidden !== true);
  const roots = pad.threads ?? [];
  return annotations.map((a) => {
    const parked = !a.stepId;
    const state = parked ? "parked" : a.resolved === true ? "resolved" : "active";
    const thread = parked
      ? null
      : roots.find((t) => (t.steps ?? []).some((s) => s.id === a.stepId)) ?? null;
    return {
      ideaId: a.id,
      state,
      intent: a.intent ?? null,
      note: a.note ?? "",
      text: a.selectedText ?? "",
      source: a.source ?? "",
      move: a.move ?? "",
      stepId: a.stepId ?? null,
      stepTitle: a.stepTitle ?? "",
      frameId: thread ? thread.id : null,
      createdAt: a.createdAt ?? "",
      resolvedAt: a.resolvedAt ?? null,
    };
  });
}

// ---------------------------------------------------------------------------
// Draft phase state machine (stream ↔ cultivate).
//
// Phase is a property of a DOC surface, not a UI mode. A doc starts in
// 'stream' (mutable free-write). Stamping freezes it — setPadText becomes a
// no-op; moves stage against the frozen snapshot; revealReflectPass applies
// all staged splices atomically → new version. Re-streaming forks a new
// free-write sibling thread (no parentAnchor), leaving the cultivating doc
// intact. See docs/stream-reflect-lifecycle.md.
// ---------------------------------------------------------------------------

/**
 * Stamp a doc: freeze it, snapshot text as frozenText, mint version 0, and
 * transition to cultivate mode. No-op when already cultivating.
 * padLocator null = the root document, a thread id = that thread's sub-pad.
 */
export function stampDraft(pad, { padLocator = null } = {}, { now, makeId } = {}) {
  if (!pad) return pad;
  const rawDoc = padForThread(pad, padLocator);
  if (!rawDoc) return pad;
  if (rawDoc.phase === "cultivate") return pad; // already stamped — same ref
  const doc = ensureDocIdeas(rawDoc, { makeId });
  const frozenText = doc.text ?? "";
  const frozenIdeas = (doc.ideas ?? []).map((i) => ({ ...i }));
  const nextDoc = {
    ...doc,
    phase: "cultivate",
    frozenText,
    frozenIdeas,
    staged: doc.staged ?? [],
  };
  return withPad(pad, padLocator, nextDoc, { now });
}

/**
 * Stage a step's intended output against the frozen draft — buffer the splice
 * without applying it. Guard: no-op when the doc is not in cultivate phase or
 * stepId is missing. DOES NOT call resolveStepIntoPad; all staged outputs are
 * applied atomically at revealReflectPass. padLocator null = root document.
 */
export function stageStepOutput(pad, {
  stepId = null, annotationId = null, text = "", padLocator = null,
} = {}, { now, makeId } = {}) {
  if (!pad || !stepId) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc || doc.phase !== "cultivate") return pad; // guard: cultivate only
  const ann = (doc.annotations ?? []).find(
    (a) => a.id === annotationId || a.stepId === stepId,
  );
  const ideaId = ann?.ideaId ?? ann?.blockId ?? null;
  const nextDoc = {
    ...doc,
    staged: [...(doc.staged ?? []), {
      id: makeId("staged"),
      stepId,
      annotationId: typeof annotationId === "string" && annotationId ? annotationId : null,
      ideaId,
      text: typeof text === "string" ? text : "",
      at: now,
    }],
  };
  return withPad(pad, padLocator, nextDoc, { now });
}

/**
 * Staged results whose anchors overlap on the frozen draft (D6; lifecycle §10.8).
 * Splicing them in one pass would write over each other, so the reveal waits
 * until each group is settled. Returns groups (each of 2+ items, in document
 * order): { stagedId, stepId, annotationId, source, text, start, end }.
 * Spans that only touch end-to-start do not overlap. [] when none.
 */
export function stagedConflicts(pad, padLocator = null) {
  if (!pad) return [];
  const doc = padForThread(pad, padLocator);
  if (!doc) return [];
  const annotations = doc.annotations ?? [];
  const items = (doc.staged ?? [])
    .map((st) => {
      const ann = annotations.find((a) => a.id === st.annotationId || a.stepId === st.stepId);
      if (!ann || typeof ann.selectionStart !== "number" || typeof ann.selectionEnd !== "number") return null;
      return {
        stagedId: st.id,
        stepId: st.stepId,
        annotationId: ann.id,
        source: ann.selectedText ?? "",
        text: st.text ?? "",
        start: ann.selectionStart,
        end: ann.selectionEnd,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  // Sweep in start order: an item joins the current group while it starts
  // before the group's furthest end.
  const groups = [];
  let current = [];
  let reach = -Infinity;
  for (const item of items) {
    if (current.length && item.start < reach) {
      current.push(item);
      reach = Math.max(reach, item.end);
    } else {
      if (current.length > 1) groups.push(current);
      current = [item];
      reach = item.end;
    }
  }
  if (current.length > 1) groups.push(current);
  return groups;
}

/**
 * Take one result out of staging. Its thread and step output stay, so the
 * thread can be reopened and resolved again later. Same ref for an unknown id.
 */
export function unstageOutput(pad, { padLocator = null, stagedId } = {}, { now } = {}) {
  if (!pad || !stagedId) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const staged = doc.staged ?? [];
  const next = staged.filter((st) => st.id !== stagedId);
  if (next.length === staged.length) return pad;
  return withPad(pad, padLocator, { ...doc, staged: next }, { now });
}

/**
 * Reveal pass: apply all staged outputs atomically, then clear staging.
 * Splices are applied in REVERSE document order (end → start) so offset shifts
 * from rightward splices do not corrupt leftward anchor positions that haven't
 * been processed yet. Phase stays 'cultivate' after reveal — the study beat is
 * a transient UI state, not stored here. No-op when nothing is staged or the
 * doc is not in cultivate phase.
 */
export function revealReflectPass(pad, { padLocator = null } = {}, { now } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc || doc.phase !== "cultivate") return pad;
  const staged = doc.staged ?? [];
  if (!staged.length) return pad;

  // Determine reverse-document order: find each entry's anchor start position.
  // Falls back to Infinity (end of doc) so position-unknown entries apply last.
  const withPositions = staged.map((s) => {
    const ann = (doc.annotations ?? []).find(
      (a) => a.id === s.annotationId || a.stepId === s.stepId,
    );
    return { ...s, anchorStart: ann?.selectionStart ?? Infinity };
  }).sort((a, b) => b.anchorStart - a.anchorStart);

  // Set each step's output then splice, in the sorted order.
  let next = pad;
  for (const entry of withPositions) {
    next = setStepOutput(next, { stepId: entry.stepId, output: entry.text }, { now });
    next = resolveStepIntoPad(next, { stepId: entry.stepId, padLocator, now });
  }

  // Clear the staging area after applying all splices.
  const updatedDoc = padForThread(next, padLocator) ?? doc;
  const nextDoc = { ...updatedDoc, staged: [] };
  return withPad(next, padLocator, nextDoc, { now });
}

/**
 * Re-stream: unfreeze the current doc so it can be edited directly again.
 * The phase flips back to 'stream'; any staged (unrevealed) outputs are
 * discarded since their offsets may no longer be valid after direct editing.
 * frozenText is preserved as a record of the cultivation pass.
 * padLocator null = root document; a thread id = that sub-pad.
 */
export function restreamDraft(pad, { padLocator = null } = {}, { now } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc || doc.phase !== "cultivate") return pad; // already in stream — no-op
  const nextDoc = { ...doc, phase: "stream", staged: [] };
  return withPad(pad, padLocator, nextDoc, { now });
}

/**
 * Branch from a historical draft: set doc.text to draftHistory[n].text and
 * place the doc back in stream phase, discarding any staged outputs.  The
 * draftHistory array is left intact so the user can still navigate the full
 * history. Freezes/frozenText are cleared (this is equivalent to a fresh edit
 * starting from that snapshot rather than from the latest live text).
 *
 * This is the fix for the navigation-consistency bug: the current `restreamDraft`
 * only knows how to unfreeze from the live frozenText; it has no way to restore
 * from a historical entry. This function provides that capability.
 *
 * padLocator null = root document; a thread id = that sub-pad.
 * n is the index into doc.draftHistory[]. Out-of-range n is a no-op.
 */
export function restreamFromDraftHistory(pad, { padLocator = null, n = 0 } = {}, { now } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const entry = (doc.draftHistory ?? [])[n];
  if (!entry) return pad; // out-of-range or no history — no-op
  const nextDoc = {
    ...doc,
    text: entry.text,
    phase: "stream",
    frozenText: null,
    staged: [],
  };
  return withPad(pad, padLocator, nextDoc, { now });
}

/**
 * Advance to the next draft: collect move contributions from staged outputs,
 * apply them atomically via revealReflectPass, record the transition in
 * draftHistory, then re-stamp so the next cultivation pass begins immediately
 * in reflect (cultivate) mode — the user stays in reflect mode, not stream.
 *
 * draftHistory[0] is seeded with the original frozen text on first call.
 * Each subsequent call appends the new draft text + the contributions that
 * produced it. padLocator null = root document; a thread id = that sub-pad.
 */
export function advanceToNextDraft(pad, { padLocator = null } = {}, { now, makeId } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc || doc.phase !== "cultivate") return pad;
  const staged = doc.staged ?? [];
  if (!staged.length) return pad;
  if (stagedConflicts(pad, padLocator).length > 0) return pad; // settle overlaps first (D6)

  // Collect contributions before reveal clears doc.staged.
  const annotations = doc.annotations ?? [];
  const contributions = staged.map((s) => {
    const ann = annotations.find((a) => a.id === s.annotationId || a.stepId === s.stepId);
    return {
      annotationId: s.annotationId ?? null,
      stepId: s.stepId,
      moveId: ann?.move ?? null,
      intent: ann?.intent ?? null,
      tag: ann?.tag ?? null,
      source: ann?.selectedText ?? ann?.source ?? "",
      output: s.text,
      ...(Array.isArray(ann?.caveats) && ann.caveats.length ? { caveats: ann.caveats } : {}),
    };
  });

  // Seed draftHistory[0] with the original frozen text on first advancement.
  let next = pad;
  const draftHistory = doc.draftHistory ?? [];
  if (draftHistory.length === 0) {
    const seedDoc = {
      ...doc,
      draftHistory: [{
        n: 0,
        text: doc.frozenText ?? doc.text ?? "",
        at: now,
        contributions: [],
      }],
    };
    next = withPad(next, padLocator, seedDoc, { now });
  }

  // Apply the reveal pass (splices text, sets step outputs, clears staging).
  next = revealReflectPass(next, { padLocator }, { now, makeId });

  // Append the new draft snapshot with its contributions.
  const revealedDoc = padForThread(next, padLocator);
  const prevHistory = revealedDoc.draftHistory ?? [];
  const newDoc = {
    ...revealedDoc,
    draftHistory: [
      ...prevHistory,
      { n: prevHistory.length, text: revealedDoc.text ?? "", at: now, contributions },
    ],
  };
  next = withPad(next, padLocator, newDoc, { now });

  // Re-stamp with the new text so the next cultivation pass starts from a clean baseline.
  // frozenText must equal text so new annotations have valid offsets for the next reveal.
  // The reveal splices text only, so bring the paragraph lists (ideas are the source of
  // truth; text is derived) back in step with it, keeping ids paragraph by paragraph.
  const advancedDoc = padForThread(next, padLocator);
  const revealedText = advancedDoc.text ?? "";
  // By words, not place (Revision 81): a result that adds a paragraph must not
  // shift every id after it, or an idea's evidence would name the wrong paragraphs.
  const ideas = reconcileIdeasByText(advancedDoc.ideas ?? [], revealedText, { makeId });
  const restampedDoc = {
    ...advancedDoc,
    ideas,
    frozenIdeas: ideas.map((i) => ({ ...i })),
    frozenText: revealedText,
    staged: [],
  };
  next = withPad(next, padLocator, restampedDoc, { now });
  const synthesisAnn = annotations.find((a) => a.synthesis === true && contributions.some((c) => c.annotationId === a.id));
  return synthesisAnn ? settleSynthesis(next, padLocator, synthesisAnn.id, { now, makeId }) : next;
}

// ---------------------------------------------------------------------------
// Reflect as a state (roadmap Revisions 14 and 15).
//
// The document is living. Entering Reflect freezes it and records a draft
// version when the text changed since the last one; leaving Reflect applies
// any waiting results first (a reflect pass), then returns to writing.
// Writing moves offsets, so drilled passages are re-found by their words on
// the way in; one whose words are gone is marked `lost`.
// ---------------------------------------------------------------------------

/**
 * Re-find each annotation's passage in `text` by its words, choosing the
 * occurrence nearest its old start. Unchanged annotations keep their object;
 * the array is returned as-is when nothing moved. Annotations without anchor
 * text (pins) are left alone.
 */
export function reanchorAnnotations(text, annotations) {
  const source = typeof text === "string" ? text : "";
  let changed = false;
  const next = (annotations ?? []).map((ann) => {
    const words = typeof ann?.selectedText === "string" ? ann.selectedText : "";
    if (!words) return ann;
    const start = Number.isFinite(ann.selectionStart) ? ann.selectionStart : 0;
    if (source.slice(start, start + words.length) === words && ann.selectionEnd === start + words.length && !ann.lost) {
      return ann;
    }
    let best = -1;
    for (let at = source.indexOf(words); at !== -1; at = source.indexOf(words, at + 1)) {
      if (best === -1 || Math.abs(at - start) < Math.abs(best - start)) best = at;
    }
    changed = true;
    if (best === -1) return ann.lost ? ann : { ...ann, lost: true };
    const { lost: _lost, ...rest } = ann;
    return { ...rest, selectionStart: best, selectionEnd: best + words.length };
  });
  return changed ? next : annotations;
}

/** Enter Reflect: re-anchor, freeze, and record a version if the text changed. */
export function enterReflect(pad, { padLocator = null } = {}, { now, makeId } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc || doc.phase === "cultivate") return pad;
  if (!(doc.text ?? "").trim()) return pad;
  const annotations = reanchorAnnotations(doc.text ?? "", doc.annotations ?? []);
  let next = annotations === (doc.annotations ?? [])
    ? pad
    : withPad(pad, padLocator, { ...doc, annotations }, { now });
  next = stampDraft(next, { padLocator }, { now, makeId });
  const stamped = padForThread(next, padLocator);
  const text = stamped.frozenText ?? stamped.text ?? "";
  const history = stamped.draftHistory ?? [];
  if (history.length && history[history.length - 1].text === text) return next;
  const entry = history.length === 0
    ? { n: 0, text, at: now, contributions: [] }
    : { n: history.length, text, at: now, contributions: [], pass: "stream" };
  return withPad(next, padLocator, { ...stamped, draftHistory: [...history, entry] }, { now });
}

/**
 * Leave Reflect for writing. Waiting results are applied first (as a new
 * version), so writing resumes on the newest draft. Same ref while results
 * overlap (settle those first) or when not reflecting.
 */
export function leaveReflect(pad, { padLocator = null } = {}, { now, makeId } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc || doc.phase !== "cultivate") return pad;
  if (stagedConflicts(pad, padLocator).length > 0) return pad;
  const next = (doc.staged ?? []).length > 0
    ? advanceToNextDraft(pad, { padLocator }, { now, makeId })
    : pad;
  const applied = padForThread(next, padLocator);
  return withPad(next, padLocator, {
    ...applied,
    phase: "stream",
    staged: [],
    frozenText: null,
    frozenIdeas: null,
  }, { now });
}

// ---------------------------------------------------------------------------
// Links and "needs a source" (roadmap Revisions 15 and 22).
//
// A link is an annotation on a passage. It points at a URL, or at another
// paragraph as a snapshot connection: it keeps the text and draft version it
// drew on and never changes; linksAt only reports whether that paragraph was
// later refined (or is gone). Attaching a link opens no item. "Needs a source"
// is an annotation that stays an open item until a link overlaps it or it is
// decided at the gate. The document text never changes; textWithLinks writes
// URL links out as Markdown when text leaves the pad.
// ---------------------------------------------------------------------------


function overlaps(a, b) {
  return a.selectionStart < b.selectionEnd && b.selectionStart < a.selectionEnd;
}

function coveredByLink(doc, ann) {
  return (doc.annotations ?? []).some((l) => l.link && l.hidden !== true && overlaps(l, ann));
}

function rangeIn(doc, { selectionStart, selectionEnd, selectedText }) {
  const text = doc.text ?? "";
  if (!Number.isInteger(selectionStart) || !Number.isInteger(selectionEnd)) return null;
  if (selectionStart < 0 || selectionEnd > text.length || selectionStart >= selectionEnd) return null;
  const words = text.slice(selectionStart, selectionEnd);
  if (typeof selectedText === "string" && selectedText && selectedText !== words) return null;
  return { selectionStart, selectionEnd, selectedText: words };
}

function withAnnotation(pad, padLocator, doc, annotation, { now }) {
  return withPad(pad, padLocator, { ...doc, annotations: [...(doc.annotations ?? []), annotation] }, { now });
}

/**
 * Attach a place to a passage (a document action; opens nothing). A place is the shared shape, a name and a where
 * (src/engine/places.ts); `href` is the address its one rule would open. Only a where that opens is taken here.
 */
export function addLink(pad, { padLocator = null, selectionStart, selectionEnd, selectedText, href, name, where } = {}, { now, makeId } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const place = asPlace({ name, where: typeof where === "string" && where.trim() ? where : href });
  const url = place ? openable(place.where) : undefined;
  if (!url) return pad;
  const span = rangeIn(doc, { selectionStart, selectionEnd, selectedText });
  if (!span) return pad;
  return withAnnotation(pad, padLocator, doc, {
    id: makeId("ann"), ...span, stepId: null, createdAt: now, link: { kind: "url", href: url, name: place.name, where: place.where },
  }, { now });
}

/**
 * Link a passage to another paragraph of the same level: a snapshot connection
 * keeping the target's text and the current draft version.
 */
export function addPassageLink(pad, { padLocator = null, selectionStart, selectionEnd, selectedText, targetIdeaId } = {}, { now, makeId } = {}) {
  if (!pad) return pad;
  const raw = padForThread(pad, padLocator);
  if (!raw) return pad;
  const doc = ensureDocIdeas(raw, { makeId });
  const span = rangeIn(doc, { selectionStart, selectionEnd, selectedText });
  if (!span) return pad;
  const target = ideaRanges(doc.ideas ?? []).find((r) => r.id === targetIdeaId);
  if (!target) return pad;
  if (span.selectionStart >= target.start && span.selectionEnd <= target.end) return pad; // its own paragraph
  const history = doc.draftHistory ?? [];
  return withAnnotation(pad, padLocator, doc, {
    id: makeId("ann"), ...span, stepId: null, createdAt: now,
    link: { kind: "passage", ideaId: target.id, snapshot: target.text, draftN: history.length ? history.length - 1 : null, at: now },
  }, { now });
}

/** Take a link off. Same ref for an unknown id or a non-link annotation. */
export function removeLink(pad, { padLocator = null, annotationId } = {}, { now } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc || !(doc.annotations ?? []).some((a) => a.id === annotationId && a.link)) return pad;
  return withPad(pad, padLocator, { ...doc, annotations: doc.annotations.filter((a) => a.id !== annotationId) }, { now });
}

/** Mark a passage as needing a source: an open item until a link covers it or it is decided. */
export function markNeedsSource(pad, { padLocator = null, selectionStart, selectionEnd, selectedText } = {}, { now, makeId } = {}) {
  if (!pad) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const span = rangeIn(doc, { selectionStart, selectionEnd, selectedText });
  if (!span) return pad;
  return withAnnotation(pad, padLocator, doc, {
    id: makeId("ann"), ...span, stepId: null, createdAt: now, needsSource: true,
  }, { now });
}

/** Take a "needs a source" mark off a passage. Same pad when there is no such mark. */
export function removeNeedsSource(pad, { padLocator = null, id } = {}, { now } = {}) {
  const doc = padForThread(pad, padLocator);
  if (!pad || !doc || !(doc.annotations ?? []).some((a) => a.id === id && a.needsSource === true)) return pad;
  return withPad(pad, padLocator, { ...doc, annotations: doc.annotations.filter((a) => a.id !== id) }, { now });
}

/**
 * The links at one level, in document order: { annotationId, kind, selectionStart,
 * selectionEnd, selectedText, href } for URLs, and for passages { ideaId, snapshot,
 * draftN, current, refined, lost }.
 */
export function linksAt(pad, padLocator = null) {
  const doc = padForThread(pad, padLocator);
  if (!doc) return [];
  // A quote's source lives on the level the synthesis was opened from.
  const ideasFor = (link) => (link.padLocator === undefined ? doc : padForThread(pad, link.padLocator))?.ideas ?? [];
  return (doc.annotations ?? [])
    .filter((a) => a.link && a.hidden !== true)
    .sort((a, b) => a.selectionStart - b.selectionStart)
    .map((a) => {
      const base = {
        annotationId: a.id, kind: a.link.kind,
        selectionStart: a.selectionStart, selectionEnd: a.selectionEnd, selectedText: a.selectedText ?? "",
        lostAnchor: a.lost === true,
      };
      if (a.link.kind === "url") return { ...base, href: a.link.href, name: a.link.name ?? a.link.href, where: a.link.where ?? a.link.href };
      const target = ideasFor(a.link).find((i) => i.id === a.link.ideaId);
      return {
        ...base,
        ...(a.link.quote ? { quote: true } : {}),
        ideaId: a.link.ideaId,
        snapshot: a.link.snapshot,
        draftN: a.link.draftN ?? null,
        current: target ? target.text : null,
        refined: !!target && target.text !== a.link.snapshot,
        lost: !target,
      };
    });
}

/** The level's text with URL links written as Markdown, for text leaving the pad. */
export function textWithLinks(pad, padLocator = null) {
  const doc = padForThread(pad, padLocator);
  if (!doc) return "";
  let text = doc.text ?? "";
  const urls = (doc.annotations ?? [])
    .filter((a) => a.link?.kind === "url" && !a.lost && text.slice(a.selectionStart, a.selectionEnd) === a.selectedText)
    .sort((a, b) => b.selectionStart - a.selectionStart);
  let lastStart = Infinity;
  for (const a of urls) {
    if (a.selectionEnd > lastStart) continue; // overlapping links: keep the later one
    text = `${text.slice(0, a.selectionStart)}[${a.selectedText}](${a.link.href})${text.slice(a.selectionEnd)}`;
    lastStart = a.selectionStart;
  }
  return text;
}

// ---------------------------------------------------------------------------
// Synthesize: pick paragraphs, write a broader idea over them (Revisions 80, 81).
//
// A synthesis is a thread opened on two or more top-level paragraphs picked in
// Reflect (thread and anchor carry `synthesis: true`; the anchor keeps `picks`,
// a snapshot of each pick and of the evidence already under it). The anchor
// spans from the first pick to the end of the last. Resolving writes the idea
// in the first pick's place, gathers the picks right after it as its evidence
// (`doc.groups`, read through `outline.js`), and lets the paragraphs between
// them that were not picked follow. Nothing is removed: the argument keeps its
// evidence. Threads open on any paragraph stay on it.
// ---------------------------------------------------------------------------

const paragraphsIn = (text) => (typeof text === "string" ? text : "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/** The text a synthesis writes over its span: the idea, the picks with their evidence, then what was not picked. */
export function composeSynthesis(spanText, picks, idea) {
  const head = (idea ?? "").trim();
  if (!Array.isArray(picks)) return head; // saved before picks: the idea replaces the whole span
  const gathered = picks.flatMap((p) => [p.text, ...(p.under ?? []).map((u) => u.text)]).map((t) => (t ?? "").trim()).filter(Boolean);
  const remaining = [...gathered];
  const kept = [];
  for (const para of paragraphsIn(spanText)) {
    const i = remaining.indexOf(para);
    if (i === -1) kept.push(para);
    else remaining.splice(i, 1);
  }
  return [head, ...gathered, ...kept].filter(Boolean).join("\n\n");
}

function synthesisThreadsAt(pad, padLocator) {
  const doc = padForThread(pad, padLocator);
  const threads = padLocator == null ? (pad.threads ?? []) : (findThreadById(pad, padLocator)?.subThreads ?? []);
  return threads
    .filter((t) => t.synthesis)
    .map((t) => ({ thread: t, ann: (doc?.annotations ?? []).find((a) => a.id === t.parentAnchor?.annotationId) }))
    .filter(({ ann }) => ann && ann.resolved !== true);
}

function levelRanges(doc) {
  return ideaRanges(doc?.frozenIdeas ?? doc?.ideas ?? []);
}

/** Paragraph ids of a level already inside an open synthesis (they cannot be picked again). */
export function synthesisBusyIdeaIds(pad, padLocator = null) {
  if (!pad) return [];
  const open = synthesisThreadsAt(pad, padLocator);
  if (!open.length) return [];
  return levelRanges(padForThread(pad, padLocator))
    .filter((r) => open.some(({ ann }) => r.start < ann.selectionEnd && r.end > ann.selectionStart))
    .map((r) => r.id);
}

/** Start a synthesis on picked paragraphs of a level in Reflect: { pad, frame }. */
export function startSynthesis(pad, { padLocator = null, ideaIds = [], connect = false } = {}, { now, makeId } = {}) {
  const noop = { pad, frame: null };
  if (!pad) return noop;
  const doc = padForThread(pad, padLocator);
  if (!doc || doc.phase !== "cultivate") return noop;
  const text = doc.frozenText ?? doc.text ?? "";
  const wanted = new Set(Array.isArray(ideaIds) ? ideaIds : []);
  const ranges = levelRanges(doc);
  const byId = new Map(ranges.map((r) => [r.id, r]));
  // Only top-level paragraphs can be picked; each brings the evidence under it.
  const units = topUnits(doc.frozenIdeas ?? doc.ideas ?? [], doc.groups).filter((u) => wanted.has(u.id));
  if (units.length < 2 || units.length !== wanted.size) return noop;
  if (units.some((u) => [u, ...u.under].some((e) => !byId.has(e.id) || text.slice(byId.get(e.id).start, byId.get(e.id).end) !== e.text))) return noop;
  const busy = new Set(synthesisBusyIdeaIds(pad, padLocator));
  if (units.some((u) => busy.has(u.id))) return noop;
  const picks = units.map((u) => byId.get(u.id));
  const first = picks[0];
  const lastUnit = units[units.length - 1];
  const last = byId.get((lastUnit.under.at(-1) ?? lastUnit).id);
  // A connection (queue 20261206-connect-as-insertion) is anchored on the first pick only and written after it: the
  // picks are not replaced, moved or folded.
  const end = connect ? byId.get(units[0].id).end : last.end;
  const d = drillIntoSpan(pad, {
    parentThreadId: padLocator, title: connect ? "Connection" : "Synthesis",
    selectionStart: first.start, selectionEnd: end, selectedText: text.slice(first.start, end),
  }, { now, makeId });
  if (!d.frame) return noop;
  let next = withThreads(d.pad, patchThreadById(d.pad.threads, d.frame.id, (t) => ({ ...t, synthesis: true, ...(connect && { connect: true }) })), { now });
  const parentDoc = padForThread(next, padLocator);
  next = withPad(next, padLocator, {
    ...parentDoc,
    annotations: parentDoc.annotations.map((a) => (a.id === d.annotationId
      ? {
        ...a, synthesis: true,
        ...(connect && { connect: true, writeBack: "annotate" }),
        picks: units.map((u) => ({
          ideaId: u.id, text: u.text,
          ...(u.under.length ? { under: u.under.map((e) => ({ ideaId: e.id, text: e.text })) } : {}),
        })),
      }
      : a)),
  }, { now });
  return { pad: next, frame: findThreadById(next, d.frame.id) };
}

/**
 * The paragraphs a synthesis thread was opened on: [{ ideaId, text }]. A
 * synthesis saved before picks existed covered the whole draft: its paragraphs.
 */
export function synthesisPicks(pad, threadId) {
  const thread = findThreadById(pad, threadId);
  if (!thread?.synthesis) return [];
  const doc = padForThread(pad, thread.parentAnchor?.parentFrameId ?? null);
  const ann = (doc?.annotations ?? []).find((a) => a.id === thread.parentAnchor?.annotationId);
  if (!ann) return [];
  if (Array.isArray(ann.picks) && ann.picks.length) return ann.picks;
  return paragraphsIn(ann.source ?? ann.selectedText).map((t) => ({ ideaId: null, text: t }));
}

/**
 * The syntheses of one level that are not in its text yet (Revision 82), in
 * text order: started and being written (`staged: false`, with the words typed
 * so far in `draft`), or inserted and waiting for the next draft (`staged: true`,
 * with the idea in `idea`). Each names its picks and every paragraph id they
 * cover (the picks and the evidence under them), so the page can show the idea
 * where it will land with the picks folded under it.
 */
export function pendingSyntheses(pad, padLocator = null) {
  const doc = padForThread(pad, padLocator);
  if (!doc) return [];
  const threads = padLocator == null ? (pad.threads ?? []) : (findThreadById(pad, padLocator)?.subThreads ?? []);
  const byAnchor = new Map(threads.filter((t) => t.synthesis && t.parentAnchor).map((t) => [t.parentAnchor.annotationId, t]));
  const stagedBy = new Map((doc.staged ?? []).filter((st) => st.annotationId).map((st) => [st.annotationId, st]));
  return (doc.annotations ?? [])
    .filter((a) => a.synthesis === true && Array.isArray(a.picks) && a.picks.length && a.resolved !== true
      && a.hidden !== true && !a.disposition && !a.lost && byAnchor.has(a.id))
    .sort((x, y) => x.selectionStart - y.selectionStart)
    .map((a) => {
      const thread = byAnchor.get(a.id);
      const st = stagedBy.get(a.id);
      return {
        annotationId: a.id,
        threadId: thread.id,
        picks: a.picks,
        // A connection hides nothing: it is shown after its first pick (`after`).
        ...(a.connect === true && { connect: true, after: a.picks[0]?.ideaId ?? null }),
        coveredIds: a.connect === true ? [] : a.picks.flatMap((p) => [p.ideaId, ...(p.under ?? []).map((u) => u.ideaId)]).filter(Boolean),
        staged: !!st,
        idea: st ? (st.text ?? "") : "",
        draft: thread.doc?.text ?? "",
      };
    });
}

/** After a synthesis was written into a level: keep ids by words, and gather the picks under the idea. */
function settleSynthesis(pad, padLocator, synthesisAnnotationId, { now, makeId }) {
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const text = doc.text ?? "";
  const synth = (doc.annotations ?? []).find((a) => a.id === synthesisAnnotationId);
  const step = synth?.stepId ? findStepDeep(pad, synth.stepId) : null;
  const idea = (typeof step?.output === "string" && step.output.trim()) || synth?.selectedText || text;
  const ideaStart = synth && text.slice(synth.selectionStart, synth.selectionStart + idea.length) === idea
    ? synth.selectionStart : Math.max(0, text.indexOf(idea));
  const stillOpen = (a) => a.id !== synthesisAnnotationId && !a.disposition && a.hidden !== true
    && ((typeof a.stepId === "string" && a.stepId && a.resolved !== true) || a.needsSource === true);
  const others = (doc.annotations ?? []).filter((a) => a.id !== synthesisAnnotationId);
  const found = new Map(reanchorAnnotations(text, others).map((a) => [a.id, a]));
  const annotations = (doc.annotations ?? []).map((a) => {
    if (a.id === synthesisAnnotationId) return a;
    const re = found.get(a.id) ?? a;
    if (!stillOpen(a) || !re.lost) return re;
    // Words gone (a synthesis saved before picks replaced them): move onto the idea.
    const { lost: _lost, ...rest } = re;
    return {
      ...rest, selectionStart: ideaStart, selectionEnd: ideaStart + idea.length, selectedText: idea,
      originalText: a.originalText ?? a.selectedText ?? "", writeBack: "annotate",
    };
  });
  const picks = Array.isArray(synth?.picks) ? synth.picks : null;
  const pickIds = new Set((picks ?? []).flatMap((p) => [p.ideaId, ...(p.under ?? []).map((u) => u.ideaId)]).filter(Boolean));
  let ideas = reconcileIdeasByText(doc.ideas ?? [], text, { makeId });
  // The idea is a new paragraph: it never takes a pick's id.
  const ideaIdx = ideas.findIndex((i) => i.text === idea);
  if (ideaIdx !== -1 && (pickIds.has(ideas[ideaIdx].id) || ideas.some((i, k) => k !== ideaIdx && i.id === ideas[ideaIdx].id))) {
    ideas = ideas.map((i, k) => (k === ideaIdx ? { ...i, id: makeId("idea") } : i));
  }
  let groups = doc.groups ?? {};
  let connections = doc.connections;
  if (synth?.connect === true) {
    // A connection: the new paragraph keeps the picks as they read when linked; nothing is gathered under it.
    if (picks && ideaIdx !== -1) connections = { ...(connections ?? {}), [ideas[ideaIdx].id]: picks.map((p) => ({ ideaId: p.ideaId, text: p.text })) };
  } else if (picks && ideaIdx !== -1) {
    const used = new Set();
    const evidence = picks.map((p) => {
      const hit = ideas.find((i, k) => k > ideaIdx && !used.has(i.id) && (i.id === p.ideaId || i.text === p.text));
      if (hit) used.add(hit.id);
      return hit?.id;
    }).filter(Boolean);
    groups = { ...groups, [ideas[ideaIdx].id]: evidence };
  }
  groups = liveGroups(ideas, groups);
  const frozen = doc.phase === "cultivate"
    ? { frozenText: text, frozenIdeas: ideas.map((i) => ({ ...i })) }
    : {};
  return withPad(pad, padLocator, { ...doc, annotations, ideas, groups, ...(connections && { connections }), ...frozen }, { now });
}

/**
 * The connections of a level whose paragraph is still there: [{ ideaId, picks: [{ ideaId, text }] }], in text order.
 * `picks` are the paragraphs as they read when linked; each still there carries a ↔ mark (queue 20261206-connect-as-insertion).
 */
export function connectionsOf(pad, padLocator = null) {
  const doc = padForThread(pad, padLocator);
  const all = doc?.connections;
  if (!all) return [];
  const ideas = (doc.phase === "cultivate" ? doc.frozenIdeas : null) ?? doc.ideas ?? [];
  return ideas.filter((i) => Array.isArray(all[i.id]) && all[i.id].length).map((i) => ({ ideaId: i.id, picks: all[i.id] }));
}

/** Set (or, with no evidence, end) the evidence gathered under an idea (Revision 81). */
export function setIdeaGroup(pad, { padLocator = null, ideaId, evidence = [] } = {}, { now } = {}) {
  if (!pad || typeof ideaId !== "string" || !ideaId) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const list = Array.isArray(evidence) ? evidence.filter((id) => typeof id === "string" && id) : [];
  const current = doc.groups?.[ideaId] ?? [];
  if (current.length === list.length && current.every((id, i) => id === list[i])) return pad;
  const { [ideaId]: _gone, ...rest } = doc.groups ?? {};
  const groups = list.length ? { ...rest, [ideaId]: list } : rest;
  return withPad(pad, padLocator, { ...doc, groups }, { now });
}

// ---------------------------------------------------------------------------
// Block reorder — move a paragraph block to a new position within a doc.
// ---------------------------------------------------------------------------

/**
 * Reorder an idea within a doc by index into doc.ideas.
 * `fromIdx` / `toIdx` match the UI block indices (candidateSpans / hoveredBlockIdx).
 */
export function reorderBlock(pad, { padLocator = null, fromIdx, toIdx } = {}, { now, makeId } = {}) {
  if (!pad) return pad;
  if (typeof fromIdx !== "number" || typeof toIdx !== "number" || fromIdx === toIdx) return pad;

  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;

  const base = ensureDocIdeas(doc, { makeId });
  const ideas = (base.ideas ?? []).filter((i) => (i.text ?? "").trim().length > 0);
  if (fromIdx < 0 || fromIdx >= ideas.length || toIdx < 0 || toIdx >= ideas.length) return pad;

  // An idea moves with its evidence, past one neighbour at its own level (Revision 81).
  // With no groups this is the plain one-step move it always was.
  const out = outlineOf(ideas, base.groups);
  const from = out[fromIdx];
  const run = (i) => [i, i + out[i].size + 1];
  let reordered;
  if (out.every((e) => e.depth === 0)) {
    reordered = [...ideas];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
  } else {
    let a; let b; // the two runs to swap, a before b
    if (toIdx < fromIdx) {
      let j = fromIdx - 1;
      while (j >= 0 && out[j].depth > from.depth) j--;
      if (j < 0 || out[j].depth !== from.depth || out[j].parentId !== from.parentId) return pad;
      a = run(j); b = run(fromIdx);
    } else {
      const k = fromIdx + from.size + 1;
      if (k >= out.length || out[k].depth !== from.depth || out[k].parentId !== from.parentId) return pad;
      a = run(fromIdx); b = run(k);
    }
    reordered = [...ideas.slice(0, a[0]), ...ideas.slice(b[0], b[1]), ...ideas.slice(a[0], a[1]), ...ideas.slice(b[1])];
  }
  return withIdeaOrder(pad, padLocator, base, ideas, reordered, { now });
}

/** Write a new order of a level's paragraphs: text, annotations and the frozen draft follow. */
function withIdeaOrder(pad, padLocator, base, ideas, reordered, { now }) {
  const newText = ideasToText(reordered);
  const newAnnotations = remapAnnotationsForIdeaReorder(base.annotations, ideas, reordered);

  let frozenText = base.frozenText ?? null;
  let frozenIdeas = base.frozenIdeas ?? null;
  if (base.phase === "cultivate" && frozenText != null) {
    const frozenList = (base.frozenIdeas ?? base.ideas ?? []).filter((i) => (i.text ?? "").trim());
    const order = new Map(reordered.map((i, n) => [i.id, n]));
    if (frozenList.length === reordered.length && frozenList.every((i) => order.has(i.id))) {
      const nextFrozen = [...frozenList].sort((x, y) => order.get(x.id) - order.get(y.id));
      frozenIdeas = nextFrozen.map((i) => ({ ...i }));
      frozenText = ideasToText(nextFrozen);
    }
  }

  return withPad(pad, padLocator, {
    ...base,
    text: newText,
    ideas: reordered,
    annotations: newAnnotations,
    frozenText,
    frozenIdeas,
  }, { now });
}

/**
 * Move several picked paragraphs one place up or down together (Revision 82).
 * Each brings the evidence under it; picks that are apart are gathered first,
 * at the first pick's place (up) or the last pick's place (down). Only
 * top-level paragraphs move this way. Same pad when nothing would change.
 */
export function moveUnits(pad, { padLocator = null, ideaIds = [], dir } = {}, { now, makeId } = {}) {
  if (!pad || (dir !== "up" && dir !== "down")) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const base = ensureDocIdeas(doc, { makeId });
  const ideas = (base.ideas ?? []).filter((i) => (i.text ?? "").trim().length > 0);
  const wanted = new Set(Array.isArray(ideaIds) ? ideaIds : []);
  const units = topUnits(ideas, base.groups);
  const picked = units.filter((u) => wanted.has(u.id));
  if (!picked.length) return pad;
  const rest = units.filter((u) => !wanted.has(u.id));
  const firstAt = units.indexOf(picked[0]);
  const lastAt = units.indexOf(picked[picked.length - 1]);
  const before = (at) => units.slice(0, at).filter((u) => !wanted.has(u.id)).length;
  const at = dir === "up" ? Math.max(0, before(firstAt) - 1) : Math.min(rest.length, before(lastAt) + 1);
  const order = [...rest.slice(0, at), ...picked, ...rest.slice(at)];
  if (order.every((u, k) => u === units[k])) return pad;
  const byId = new Map(ideas.map((i) => [i.id, i]));
  const reordered = order.flatMap((u) => [u, ...u.under].map((e) => byId.get(e.id)));
  if (reordered.length !== ideas.length || reordered.some((i) => !i)) return pad;
  return withIdeaOrder(pad, padLocator, base, ideas, reordered, { now });
}

// ---------------------------------------------------------------------------
// Open-item gate (docs/capture-templates-proposal.md §8).
//
// An OPEN ITEM is a move you started at a level that hasn't resolved: an anchor
// annotation carrying a stepId that is not resolved, not staged for the next
// reveal, not hidden, and has no disposition. An item LIFTED up from a lower
// level is an open item at its new level too (doc.lifted). Writing never creates
// an open item; starting a move does. A thread cannot resolve up while it has any
// undecided open item, so nothing is lost on the way up.
//
// Each open item is closed by working it (it resolves) or by one disposition:
//   accepted — room for doubt: go ahead anyway; the note becomes a caveat later
//   lifted   — out of scope here: it becomes an open item at an ancestor level
//   parked   — its own work: it leaves this inquiry (to the shelf, once it exists)
// ---------------------------------------------------------------------------

export const DISPOSITION_KINDS = Object.freeze(["accepted", "lifted", "parked"]);

function isOpenAnchor(annotation, stagedIds) {
  return !!annotation
    && typeof annotation.stepId === "string" && annotation.stepId !== ""
    && annotation.resolved !== true
    && annotation.hidden !== true
    && !annotation.disposition
    && !stagedIds.has(annotation.id);
}

/** The thread whose goal step is `stepId` (drills and promoted moves alike), or null. */
function threadIdForStep(pad, stepId) {
  let found = null;
  function visit(thread) {
    if (found) return;
    if ((thread.steps ?? []).some((s) => s.id === stepId)) { found = thread.id; return; }
    for (const drill of thread.subThreads ?? []) visit(drill);
  }
  for (const thread of pad?.threads ?? []) visit(thread);
  return found;
}

/**
 * Levels strictly above `padLocator`, nearest last: [null (root), ...thread ids].
 * [] for the root (nothing is above it); null for an unknown thread.
 */
function ancestorLocators(pad, padLocator) {
  if (padLocator == null) return [];
  const path = findTreePathToThread(pad, padLocator);
  if (!path.length) return null;
  return [null, ...path.slice(0, -1).map((t) => t.id)];
}

/**
 * The undecided open items of one level (null = root document, a thread id = its
 * sub-pad), in document order then lift order:
 *   { id, kind: "move",   text, source, threadId }   a started, unresolved move
 *   { id, kind: "lifted", text, source, from }        an item lifted from below
 * [] for an unknown level.
 */
export function openItems(pad, padLocator = null) {
  const doc = padForThread(pad, padLocator);
  if (!doc) return [];
  const stagedIds = new Set((doc.staged ?? []).map((s) => s.annotationId).filter(Boolean));
  const moves = (doc.annotations ?? [])
    .filter((a) => isOpenAnchor(a, stagedIds))
    .map((a) => ({
      id: a.id,
      kind: "move",
      text: a.stepTitle || a.selectedText || "",
      source: a.selectedText ?? "",
      threadId: threadIdForStep(pad, a.stepId),
    }));
  // "Needs a source" (Revision 15): open until a link covers the passage or it is decided.
  const sources = (doc.annotations ?? [])
    .filter((a) => a.needsSource === true && !a.disposition && a.hidden !== true && !coveredByLink(doc, a))
    .map((a) => ({ id: a.id, kind: "source", text: a.selectedText ?? "", source: a.selectedText ?? "" }));
  const lifted = (doc.lifted ?? [])
    .filter((l) => !l.disposition)
    .map((l) => ({
      id: l.id,
      kind: "lifted",
      text: l.text,
      source: l.source,
      from: { padLocator: l.from?.padLocator ?? null, annotationId: l.from?.annotationId ?? null },
    }));
  return [...moves, ...sources, ...lifted];
}

/**
 * Decide an open item at a level: accept it as room for doubt, park it as its own
 * work, or lift it to a strict ancestor (`target`: null = root, else a thread id),
 * where it becomes an open item with `note` (or the item's own text) as its text.
 * Same ref when the level or item is unknown, the item is not open, the kind is
 * invalid, or a lift target is not a strict ancestor.
 */
export function disposeOpenItem(pad, {
  padLocator = null, id, kind, note = "", target = null,
} = {}, { now, makeId } = {}) {
  if (!pad || typeof id !== "string" || !id) return pad;
  if (!DISPOSITION_KINDS.includes(kind)) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const liftTarget = target ?? null;
  if (kind === "lifted") {
    const ancestors = ancestorLocators(pad, padLocator);
    if (!ancestors || !ancestors.includes(liftTarget)) return pad;
  }
  const item = openItems(pad, padLocator).find((i) => i.id === id);
  if (!item) return pad;

  const trimmed = typeof note === "string" ? note.trim() : "";
  const disposition = { kind, note: trimmed, target: kind === "lifted" ? liftTarget : null, at: now };
  const nextDoc = item.kind === "move" || item.kind === "source"
    ? { ...doc, annotations: doc.annotations.map((a) => (a.id === id ? { ...a, disposition } : a)) }
    : { ...doc, lifted: doc.lifted.map((l) => (l.id === id ? { ...l, disposition } : l)) };
  let next = withPad(pad, padLocator, nextDoc, { now });

  if (kind === "lifted") {
    const targetDoc = padForThread(next, liftTarget);
    next = withPad(next, liftTarget, {
      ...targetDoc,
      lifted: [...(targetDoc.lifted ?? []), {
        id: makeId("lifted"),
        text: trimmed || item.text,
        source: item.source,
        from: { padLocator: padLocator ?? null, annotationId: id },
        at: now,
        disposition: null,
      }],
    }, { now });
  }
  return next;
}

/**
 * Undo a decision so the item is open again. Undoing a lift also removes the item
 * it opened above — but only while that item is still undecided; once it was
 * decided at its new level the lift stands (same ref). Same ref when the item has
 * no decision.
 */
export function clearDisposition(pad, { padLocator = null, id } = {}, { now } = {}) {
  if (!pad || typeof id !== "string" || !id) return pad;
  const doc = padForThread(pad, padLocator);
  if (!doc) return pad;
  const annotation = (doc.annotations ?? []).find((a) => a.id === id && a.disposition);
  const liftedEntry = annotation ? null : (doc.lifted ?? []).find((l) => l.id === id && l.disposition);
  const disposition = annotation?.disposition ?? liftedEntry?.disposition;
  if (!disposition) return pad;

  let next = pad;
  if (disposition.kind === "lifted") {
    const targetLocator = disposition.target ?? null;
    const targetDoc = padForThread(next, targetLocator);
    const entry = (targetDoc?.lifted ?? []).find((l) =>
      l.from?.annotationId === id && (l.from?.padLocator ?? null) === (padLocator ?? null));
    if (entry?.disposition) return pad; // decided above — the lift stands
    if (entry) {
      next = withPad(next, targetLocator, {
        ...targetDoc, lifted: targetDoc.lifted.filter((l) => l !== entry),
      }, { now });
    }
  }
  const currentDoc = padForThread(next, padLocator);
  const nextDoc = annotation
    ? { ...currentDoc, annotations: currentDoc.annotations.map((a) => (a.id === id ? { ...a, disposition: null } : a)) }
    : { ...currentDoc, lifted: currentDoc.lifted.map((l) => (l.id === id ? { ...l, disposition: null } : l)) };
  return withPad(next, padLocator, nextDoc, { now });
}

/**
 * The threads drilled from one level, in creation order, as the surface lists
 * them: { threadId, annotationId, title, anchorText, hasWork, completed, tag,
 * status }. status is "resolved" (its result has come back up), "converged"
 * (ready to resolve: one block, no undecided open items) or "open".
 * padLocator null = the root document; a thread id = that sub-pad. Every level
 * is the same primitive, so a sub-pad lists its own threads exactly as the
 * root does. [] for no pad, an unknown level, or a level with no threads.
 */
export function drillThreadsAt(pad, padLocator = null) {
  if (!pad) return [];
  const doc = padForThread(pad, padLocator);
  if (!doc) return [];
  const threads = padLocator === null || padLocator === undefined
    ? (pad.threads ?? [])
    : (findThreadById(pad, padLocator)?.subThreads ?? []);
  const annotations = doc.annotations ?? [];
  return threads
    .filter((t) => t.parentAnchor)
    .map((t) => {
      const ann = annotations.find((a) => a.id === t.parentAnchor.annotationId);
      // Resolved = its result went up: the step carries an output (staged or
      // applied) or the anchor was spliced. completedAt is no longer written.
      const step = t.steps?.[0];
      const isResolved = ann?.resolved === true
        || (typeof step?.output === "string" && step.output.trim() !== "")
        || !!step?.completedAt;
      return {
        threadId: t.id,
        annotationId: t.parentAnchor.annotationId,
        title: t.steps?.[0]?.title ?? "Untitled",
        anchorText: ann?.originalText ?? ann?.selectedText ?? "",
        hasWork: (t.doc?.text ?? "").trim() !== "",
        completed: isResolved,
        tag: ann?.tag ?? null,
        status: isResolved ? "resolved" : canResolve(pad, t.id) ? "converged" : "open",
        caveats: Array.isArray(ann?.caveats) ? ann.caveats.length : 0,
        // Decided at the level that holds it (accepted / lifted / parked), or null.
        disposition: ann?.disposition?.kind ?? null,
        synthesis: t.synthesis === true,
      };
    });
}

/**
 * Set a thread aside: the move it came from is parked at the level that holds
 * it, so it stops counting as unfinished. Nothing is deleted; the thread and
 * its text stay and it can be brought back. Same pad for an unknown thread,
 * one already resolved, or one already decided.
 */
export function setAsideThread(pad, { threadId } = {}, { now, makeId } = {}) {
  const at = locateThread(pad, threadId);
  if (!at) return pad;
  return disposeOpenItem(pad, { padLocator: at.padLocator, id: at.annotationId, kind: "parked" }, { now, makeId });
}

/** Bring a set-aside thread back: its move is open again. */
export function bringBackThread(pad, { threadId } = {}, { now } = {}) {
  const at = locateThread(pad, threadId);
  if (!at) return pad;
  return clearDisposition(pad, { padLocator: at.padLocator, id: at.annotationId }, { now });
}

/** Where a thread hangs: the level that holds its passage, and that passage's mark. */
function locateThread(pad, threadId) {
  const thread = findThreadById(pad, threadId);
  const anchor = thread?.parentAnchor;
  if (!anchor?.annotationId) return null;
  return { padLocator: anchor.parentFrameId ?? null, annotationId: anchor.annotationId };
}

/**
 * Whether a thread may resolve up into its parent: it has converged to one
 * non-empty block and has no undecided open items. False for the root document
 * (nothing is above it) and for an unknown thread.
 */
export function canResolve(pad, threadId) {
  if (!pad || typeof threadId !== "string" || !threadId) return false;
  const thread = findThreadById(pad, threadId);
  if (!thread) return false;
  if ((thread.doc?.text ?? "").trim() === "") return false;
  if (threadIsOpen(thread)) return false;
  return openItems(pad, threadId).length === 0;
}

/**
 * The items of one level that already carry a decision, in document order then
 * lift order: { id, kind: "move" | "lifted", text, source, disposition }. Lets
 * the gate show what was decided (and offer undo). [] for an unknown level.
 */
export function decidedItems(pad, padLocator = null) {
  const doc = padForThread(pad, padLocator);
  if (!doc) return [];
  const moves = (doc.annotations ?? [])
    .filter((a) => a.disposition && typeof a.stepId === "string" && a.stepId)
    .map((a) => ({
      id: a.id,
      kind: "move",
      text: a.stepTitle || a.selectedText || "",
      source: a.selectedText ?? "",
      disposition: a.disposition,
    }));
  const sources = (doc.annotations ?? [])
    .filter((a) => a.disposition && a.needsSource === true)
    .map((a) => ({ id: a.id, kind: "source", text: a.selectedText ?? "", source: a.selectedText ?? "", disposition: a.disposition }));
  const lifted = (doc.lifted ?? [])
    .filter((l) => l.disposition)
    .map((l) => ({ id: l.id, kind: "lifted", text: l.text, source: l.source, disposition: l.disposition }));
  return [...moves, ...sources, ...lifted];
}

// ---------------------------------------------------------------------------
// Slotting a workflow into a thread (roadmap Phase 2). ThinkPad asks the
// library for steps (want "choose-steps"); the pad remembers which thread is
// waiting (pad.pendingSlots), and the reply is written into that thread as a
// document: a heading per step, after whatever is already there.
// ---------------------------------------------------------------------------

/** Remember that `threadId` is waiting on request `handoffId`. Same ref for an unknown thread. */
export function addPendingSlot(pad, { handoffId, threadId } = {}, { now } = {}) {
  if (!pad || typeof handoffId !== "string" || !handoffId || !findThreadById(pad, threadId)) return pad;
  const pending = (pad.pendingSlots ?? []).filter((s) => s.handoffId !== handoffId);
  return { ...pad, pendingSlots: [...pending, { handoffId, threadId }], updatedAt: now };
}

/** Forget a pending request (it came back empty or was abandoned). */
export function dropSlot(pad, { handoffId } = {}, { now } = {}) {
  if (!pad || !(pad.pendingSlots ?? []).some((s) => s.handoffId === handoffId)) return pad;
  return { ...pad, pendingSlots: pad.pendingSlots.filter((s) => s.handoffId !== handoffId), updatedAt: now };
}

/** Write a reply's steps into the waiting thread as a document, and forget the request. */
export function applySlot(pad, { handoffId, steps } = {}, { now, makeId } = {}) {
  const slot = (pad?.pendingSlots ?? []).find((s) => s.handoffId === handoffId);
  if (!slot) return pad;
  const next = dropSlot(pad, { handoffId }, { now });
  return writeStepsInto(next, { threadId: slot.threadId, steps }, { now, makeId });
}

/** Write steps into a thread as a document (a # heading per step), after what is there. */
export function writeStepsInto(pad, { threadId, steps } = {}, { now, makeId } = {}) {
  let next = pad;
  const doc = padForThread(next, threadId);
  // Written from the steps as they are kept (prompts tidied and capped), so the thread's routine reads its own text.
  const kept = cleanSteps(steps);
  const form = formTextFromSteps(kept.length ? kept : steps);
  if (!doc || !form || !threadId) return next;
  if (doc.phase === "cultivate") next = leaveReflect(next, { padLocator: threadId }, { now, makeId });
  const before = (padForThread(next, threadId)?.text ?? "").trim();
  next = setPadText(next, { padLocator: threadId, text: before ? `${before}\n\n${form}` : form }, { now, makeId });
  return rememberRoutine(next, threadId, steps, { now });
}

// ---------------------------------------------------------------------------
// A routine run in a thread, shown through a view (roadmap Revision 79;
// docs/views-and-document-surface-proposal.md §4). The thread remembers the
// steps written into it (its own copy) and the view it shows through. The
// thread's text stays the source of truth: a view reads it and writes answers
// back as text (src/views/). The last step's answer is the result. Nothing new
// is started: this is a thread on a passage, ended as any thread is.
// ---------------------------------------------------------------------------

function rememberRoutine(pad, threadId, steps, { now } = {}) {
  const thread = findThreadById(pad, threadId);
  const added = cleanSteps(steps);
  if (!thread || !added.length) return pad;
  // A second routine follows the first: what its steps take from one another is counted from where it starts.
  const old = thread.routine?.steps ?? [];
  const shifted = added.map((s) => (Array.isArray(s.takes) ? { ...s, takes: s.takes.map((t) => (Number.isInteger(t) ? t + old.length : t)) } : s));
  const routine = {
    ...(thread.routine ?? {}),
    // A routine called at a point is given nothing (Revision 79: "called with nothing selected, it takes nothing").
    given: !!thread.parentAnchor && thread.parentAnchor.insert !== true,
    steps: cleanSteps([...old, ...shifted]),
    ...(old.length ? {} : { at: 0 }),
  };
  const view = viewById(thread.view) && fit(viewById(thread.view), routine).ok ? thread.view : preferredView(routine).id;
  return withThreads(pad, patchThreadById(pad.threads, threadId, (t) => ({ ...t, routine, view })), { now });
}

/**
 * The routine a thread is running: `{ routine, view, views, given, matched, result }`, or null for a plain thread.
 * `given` is the passage it was called on; `views` the ids of the views it fits; `matched` whether the text still
 * holds its headings; `result` the last step's answer ("" until there is one).
 */
export function routineAt(pad, threadId) {
  const thread = findThreadById(pad, threadId);
  const routine = thread?.routine;
  if (!routine?.steps?.length) return null;
  const anchor = thread.parentAnchor;
  const parentDoc = anchor ? padForThread(pad, anchor.parentFrameId ?? null) : null;
  const ann = (parentDoc?.annotations ?? []).find((a) => a.id === anchor?.annotationId);
  const text = padForThread(pad, threadId)?.text ?? "";
  const given = ann?.originalText ?? ann?.selectedText ?? "";
  const pipe = pipeState(routine, { text, given, at: routine.at, before: routine.before, keep: routine.keep });
  // A step being worked in a thread of its own (a call): its answer waits for what that thread gives.
  if (pipe.matched) {
    const calls = openCalls(pad, threadId, routine, text);
    pipe.steps = pipe.steps.map((st) => {
      if (calls[st.index]) return { ...st, call: calls[st.index] };
      // A call that gave nothing back (backed out of, set aside): the input it started from is not the answer.
      if (st.state === "open" && st.answer && routine.seeded?.[st.index] === st.answer) return { ...st, answer: "" };
      return st;
    });
  }
  return {
    routine,
    view: viewById(thread.view) ? thread.view : preferredView(routine).id,
    views: viewsThatFit(routine).map((v) => v.id),
    given: ann?.originalText ?? ann?.selectedText ?? "",
    matched: readRoutineText(text, routine.steps).matched,
    result: pipe.result,
    pipe,
  };
}

/**
 * Pass a step of a thread's pipe with its answer (src/views/pipe.js): the open step moves on by one; an earlier step
 * with a different answer sets aside every later answer, to be gone through again. Same ref when it cannot be passed.
 */
export function passRoutineStep(pad, { threadId, index, answer } = {}, { now, makeId } = {}) {
  const thread = findThreadById(pad, threadId);
  const doc = thread?.routine ? padForThread(pad, threadId) : null;
  if (!doc) return pad;
  const r = thread.routine;
  const next = passStep(r, { text: doc.text ?? "", at: r.at, before: r.before, keep: r.keep }, index, answer);
  if (!next) return pad;
  const same = next.text === (doc.text ?? "") && next.at === r.at && JSON.stringify(next.before) === JSON.stringify(r.before ?? {}) && JSON.stringify(next.keep) === JSON.stringify(r.keep ?? []);
  if (same) return pad;
  let out = next.text === (doc.text ?? "") ? pad : setPadText(pad, { padLocator: threadId, text: next.text }, { now, makeId });
  out = withThreads(out, patchThreadById(out.threads, threadId, (t) => ({ ...t, routine: { ...t.routine, at: next.at, before: next.before, keep: next.keep } })), { now });
  return out;
}

/**
 * A step calls a routine, or a plain thread, to do its work (Miguel, 2026-12-05: a step in a routine "should operate
 * as any other routine and allow recursive calls or calls to other functions"). It is a drill on a span, as any
 * breakdown is: the span is the open step's answer so far, or, with nothing written, what the step works on, written
 * in as where the answer starts. A thread opens on that span (with `steps`, running them); its result replaces the
 * span when it resolves, so what the call gives is the step's answer, which the person then passes. Returns
 * `{ pad, frame }`; the same pad and no frame when the step is not the open one, is a choice, or has nothing to work on.
 */
export function callFromStep(pad, { threadId, index, steps: asked = null, own = false } = {}, { now, makeId } = {}) {
  const none = { pad, frame: null };
  const at = routineAt(pad, threadId);
  const step = at?.pipe?.matched ? at.pipe.steps[index] : null;
  if (!step || step.state !== "open" || step.call) return none;
  // `own`: the step's own breakdown (the practice behind it, as steps). Where the step is a choice, the breakdown's
  // choosing step chooses from the same things, so what it gives is one of them. Any other call is not for a choice.
  const how = own ? at.routine.steps[index]?.how : null;
  if (own && !how?.length) return none;
  if (step.options.length && !own) return none;
  const steps = own
    ? how.map(({ optionsFrom, ...s }) => (optionsFrom === "caller" ? { ...s, ...(step.options.length && { choices: step.options }) } : { ...s, ...(optionsFrom != null && { optionsFrom }) }))
    : asked;
  const seed = ((step.options.length ? "" : step.answer) || step.takes.map((t) => t.text.trim()).filter(Boolean).join("\n\n")).trim();
  if (!seed) return none;
  const routine = findThreadById(pad, threadId).routine;
  let next = step.answer === seed ? pad : setPadText(pad, { padLocator: threadId, text: setAnswer(padForThread(pad, threadId).text ?? "", routine.steps, index, seed) }, { now, makeId });
  const text = padForThread(next, threadId)?.text ?? "";
  const range = answerRange(text, routine.steps, index);
  if (!range) return none;
  const made = drillIntoSpan(next, {
    parentThreadId: threadId,
    title: step.prompt,
    selectionStart: range.start,
    selectionEnd: range.end,
    selectedText: text.slice(range.start, range.end),
  }, { now, makeId });
  if (!made.frame) return none;
  next = Array.isArray(steps) && steps.length ? writeStepsInto(made.pad, { threadId: made.frame.id, steps }, { now, makeId }) : made.pad;
  // What was written in for the call to start from is the step's input, not an answer: remembered, so that if the
  // call is backed out of or set aside the step is not left holding its own input as its output.
  if (step.answer !== seed) {
    next = withThreads(next, patchThreadById(next.threads, threadId, (t) => ({ ...t, routine: { ...t.routine, seeded: { ...(t.routine.seeded ?? {}), [index]: seed } } })), { now });
  }
  return { pad: next, frame: made.frame };
}

/** The open calls of a routine thread, by the step each is working: `{ [index]: { threadId, title } }`. */
function openCalls(pad, threadId, routine, text) {
  const doc = padForThread(pad, threadId);
  const out = {};
  for (const d of drillThreadsAt(pad, threadId)) {
    if (d.completed || d.disposition) continue;
    const ann = (doc?.annotations ?? []).find((a) => a.id === d.annotationId);
    if (!ann) continue;
    for (let i = 0; i < routine.steps.length; i += 1) {
      const r = answerRange(text, routine.steps, i);
      if (r && ann.selectionStart >= r.start && ann.selectionStart < r.end) { out[i] = { threadId: d.threadId, title: d.title }; break; }
    }
  }
  return out;
}

/** Show a routine thread through another view it fits. Same ref for a plain thread, a view it does not fit, or no change. */
export function setThreadView(pad, { threadId, view } = {}, { now } = {}) {
  const thread = findThreadById(pad, threadId);
  const v = viewById(view);
  if (!thread?.routine || !v || !fit(v, thread.routine).ok || thread.view === v.id) return pad;
  return withThreads(pad, patchThreadById(pad.threads, threadId, (t) => ({ ...t, view: v.id })), { now });
}

/** Write the open step's answer into the thread's text as it is typed (no other step takes one). Same ref when nothing changes. */
export function setRoutineAnswer(pad, { threadId, index, answer } = {}, { now, makeId } = {}) {
  const thread = findThreadById(pad, threadId);
  const doc = thread?.routine ? padForThread(pad, threadId) : null;
  if (!doc) return pad;
  if (pipeState(thread.routine, { text: doc.text ?? "", at: thread.routine.at, keep: thread.routine.keep }).at !== index) return pad;
  // A step being worked in a thread of its own takes its answer from there.
  if (routineAt(pad, threadId)?.pipe?.steps?.[index]?.call) return pad;
  const text = setAnswer(doc.text ?? "", thread.routine.steps, index, answer);
  if (text === (doc.text ?? "")) return pad;
  return setPadText(pad, { padLocator: threadId, text }, { now, makeId });
}


// ---------------------------------------------------------------------------
// Replies landing as content (slice 5 of the runbook merge). What another tool
// sends back to a thread that asked it (Focus's reply to "Focus on this") is
// written into that thread as text, after what is there, once: the pad keeps
// the request ids it landed (`pad.landed`), so it is never written twice.
// ---------------------------------------------------------------------------

/** Whether the reply to `handoffId` has been written into this pad already. */
export function hasLanded(pad, handoffId) {
  return (pad?.landed ?? []).includes(handoffId);
}

/**
 * Write a reply's text into the thread that asked, after what is there, and remember it landed. Same ref when the
 * thread is not in this pad, there is no text, or it landed already.
 */
export function landReplyInto(pad, { threadId, handoffId, text } = {}, { now, makeId } = {}) {
  const body = typeof text === "string" ? text.trim() : "";
  if (!pad || !body || typeof handoffId !== "string" || !handoffId || hasLanded(pad, handoffId)) return pad;
  let next = pad;
  const doc = padForThread(next, threadId);
  if (!doc || !threadId) return pad;
  if (doc.phase === "cultivate") next = leaveReflect(next, { padLocator: threadId }, { now, makeId });
  const before = (padForThread(next, threadId)?.text ?? "").trim();
  next = setPadText(next, { padLocator: threadId, text: before ? `${before}\n\n${body}` : body }, { now, makeId });
  return { ...next, landed: [...(next.landed ?? []), handoffId].slice(-200), updatedAt: now };
}

// ---------------------------------------------------------------------------
// Caveats (capture-templates §8.2; roadmap §4.2). An item accepted at a
// thread's gate ("go ahead anyway") travels up with its result: the note
// written when accepting it, or the item's own text. Stored on the parent
// anchor annotation as `caveats`.
// ---------------------------------------------------------------------------

/** Copy the thread's accepted items onto its parent anchor as caveats. */
export function withCaveats(pad, threadId, { now } = {}) {
  const thread = findThreadById(pad, threadId);
  const anchor = thread?.parentAnchor;
  if (!anchor?.annotationId) return pad;
  const caveats = decidedItems(pad, threadId)
    .filter((d) => d.disposition?.kind === "accepted")
    .map((d) => (d.disposition.note || d.text || "").trim())
    .filter(Boolean);
  if (!caveats.length) return pad;
  const level = anchor.parentFrameId ?? null;
  const doc = padForThread(pad, level);
  if (!doc) return pad;
  return withPad(pad, level, {
    ...doc,
    annotations: (doc.annotations ?? []).map((a) => (a.id === anchor.annotationId ? { ...a, caveats } : a)),
  }, { now });
}

/** The caveats a resolved passage carries ([] when none). */
export function caveatsFor(pad, padLocator, annotationId) {
  const doc = padForThread(pad, padLocator);
  const ann = (doc?.annotations ?? []).find((a) => a.id === annotationId);
  return Array.isArray(ann?.caveats) ? ann.caveats : [];
}

// ---------------------------------------------------------------------------
// Open loops (roadmap Phase 4). ThinkPad reports its own unfinished work so a
// workspace view can list it without reading ThinkPad's data: every thread at
// any depth that has not been resolved, with one next step and a place.
// ---------------------------------------------------------------------------

export function openLoopsFor(pad) {
  if (!pad) return [];
  const loops = [];
  function visit(locator) {
    for (const t of drillThreadsAt(pad, locator)) {
      // Set aside (or otherwise decided) where it was started: not unfinished,
      // and neither is anything under it.
      if (t.disposition) continue;
      // A synthesis is found where it sits, in the document (Revision 82): no row of its own.
      if (t.status !== "resolved" && !t.synthesis) {
        loops.push({
          tool: "thinkpad",
          id: `${pad.id}:${t.threadId}`,
          title: t.title,
          where: pad.title || "Untitled pad",
          next: t.status === "converged" ? "Ready to resolve" : t.hasWork ? "Keep working it" : "Start it",
          at: pad.updatedAt ?? null,
          place: { pad: pad.id, thread: t.threadId },
          // How the row is ended from wherever it is listed (store action names).
          end: {
            label: "Set aside",
            done: "Set aside. Its writing is kept.",
            action: "setAsideThread",
            undo: "bringBackThread",
            args: { padId: pad.id, threadId: t.threadId },
          },
        });
      }
      visit(t.threadId);
    }
  }
  visit(null);
  return loops;
}

// ---------------------------------------------------------------------------
// Export (roadmap Phase 4): one pad to Markdown. The current draft on top
// (links written as Markdown), then every thread nested below with its
// state, the passage it was opened on, any caveats, and its own text.
// ---------------------------------------------------------------------------

const STATUS_WORDS = { open: "open", converged: "ready to resolve", resolved: "resolved" };

export function exportPadMarkdown(pad) {
  if (!pad) return "";
  const lines = [`# ${pad.title || "Untitled pad"}`, ""];
  const root = textWithLinks(pad, null).trim();
  if (root) lines.push(root, "");
  const threadLines = [];
  function visit(locator, depth) {
    for (const t of drillThreadsAt(pad, locator)) {
      const hashes = "#".repeat(Math.min(6, depth + 2));
      threadLines.push(`${hashes} ${t.title} · ${STATUS_WORDS[t.status] ?? t.status}`, "");
      if (t.anchorText) threadLines.push(`> ${t.anchorText.replace(/\n+/g, " ")}`, "");
      for (const c of caveatsFor(pad, locator, t.annotationId)) threadLines.push(`*Caveat: ${c}*`, "");
      const body = textWithLinks(pad, t.threadId).trim();
      if (body) threadLines.push(body, "");
      visit(t.threadId, depth + 1);
    }
  }
  visit(null, 1);
  if (threadLines.length) lines.push("---", "", "## Threads", "", ...threadLines);
  return lines.join("\n");
}
