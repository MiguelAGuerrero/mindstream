// ---------------------------------------------------------------------------
// Pad persistence mapper — entity-state model: runtime state lives on entities
// and is never derived from an event log.
//
// The app is pre-deployment and keeps NO persisted-format backwards
// compatibility: there is no schema version and no legacy-field tolerance. The
// normalizer validates the current shape and default-fills missing fields; if
// the in-memory model changes, stored records are re-created, not migrated.
//
// Record shape:
//   { id, title, threads, config, state, createdAt, updatedAt, resumeHint,
//     surfaceThreadId, doc }
//
// Each Thread in `threads` has:
//   { id,
//     steps[],                       // never structurally mutated post-create
//     subThreads: Thread[],
//     doc: { text, annotations[] },                         // its drill-down sub-pad
//     parentAnchor: { annotationId, parentFrameId } | null, // where it resolves into
//     createdAt }
//
// Each Step has:
//   { id, title, output }
// ---------------------------------------------------------------------------

import { normalizeAnswer } from "./answer";
import { INTENT_CLASSES } from "../moves";
import { ideasFromText, ideasToText } from "./ideas";
import { DISPOSITION_KINDS } from "./thinkPadModel";
import { cleanSteps } from "../../handoff/steps.js";

// ---------------------------------------------------------------------------
// Helpers
//
// This module is part of the PURE functional core: it never reads the clock.
// When a persisted record is missing a timestamp, the default comes from an
// injected `now` (an ISO string), threaded down from the normalizer entry
// points (normalizePadRecord / buildPadSnapshot) by the imperative
// shell. Ids are REQUIRED — a record without an id is dropped, never
// fabricated.
// ---------------------------------------------------------------------------

const DEFAULT_CONFIG = Object.freeze({
  timing: { enabled: true, timeboxMinutes: 10 },
});

function normalizeConfig(value) {
  if (!value || typeof value !== "object") return { ...DEFAULT_CONFIG };
  return {
    timing: { ...DEFAULT_CONFIG.timing, ...(value.timing ?? {}) },
  };
}

function normalizeIdea(value) {
  if (!value || typeof value !== "object") return null;
  const id = asString(value.id);
  if (!id) return null;
  return {
    id,
    text: typeof value.text === "string" ? value.text : "",
  };
}

function normalizeThinkPadAnnotation(value, { now } = {}) {
  if (!value || typeof value !== "object") return null;
  const id = asString(value.id);
  const selectionStart = Number(value.selectionStart);
  const selectionEnd = Number(value.selectionEnd);
  // stepId is OPTIONAL: a parked idea (a captured span with no move performed
  // yet) has stepId === null. Only id and a valid range are required — so a
  // parked idea survives persistence instead of being dropped for lacking a step.
  if (!id || !Number.isFinite(selectionStart) || !Number.isFinite(selectionEnd)) return null;
  // An insert point (a routine called with nothing selected) is a point, not a span.
  const insert = value.insert === true;
  if (insert ? selectionStart !== selectionEnd || selectionStart < 0 : selectionStart >= selectionEnd) return null;
  return {
    id,
    ideaId: asString(value.ideaId) ?? asString(value.blockId),
    selectionStart,
    selectionEnd,
    selectedText: typeof value.selectedText === "string" ? value.selectedText : "",
    source: typeof value.source === "string" ? value.source : "",
    stepId: asString(value.stepId),
    stepTitle: typeof value.stepTitle === "string" ? value.stepTitle : "",
    intent: INTENT_CLASSES.includes(value.intent) ? value.intent : null,
    note: typeof value.note === "string" ? value.note : "",
    move: typeof value.move === "string" ? value.move : "",
    writeBack: value.writeBack === "annotate" ? "annotate" : "replace",
    createdAt: asString(value.createdAt) ?? now,
    resolved: value.resolved === true,
    // Pure visibility toggle: a hidden span's text stays in doc.text; the render
    // layer collapses it. Whitelisted here so a hide survives persistence.
    hidden: value.hidden === true,
    placement: ["appended", "annotated"].includes(value.placement) ? value.placement : "anchored",
    resolvedAt: asString(value.resolvedAt),
    // Open-item gate: the decision taken on an open move (accepted / lifted / parked).
    disposition: normalizeDisposition(value.disposition),
    // The stance tag (question / expand / converge). It used to be dropped on load.
    tag: typeof value.tag === "string" && value.tag ? value.tag : null,
    // Links and "needs a source" (Revisions 15 and 22); passages re-found by words may be lost.
    ...(normalizeLink(value.link) ? { link: normalizeLink(value.link) } : {}),
    ...(value.needsSource === true ? { needsSource: true } : {}),
    ...(insert ? { insert: true } : {}),
    ...(value.lost === true ? { lost: true } : {}),
    ...(value.synthesis === true ? { synthesis: true } : {}),
    ...(value.synthesis === true && value.connect === true ? { connect: true } : {}),
    // The paragraphs a synthesis was opened on (Revision 80); older ones covered the whole draft.
    ...(value.synthesis === true && normalizePicks(value.picks) ? { picks: normalizePicks(value.picks) } : {}),
    ...(typeof value.originalText === "string" ? { originalText: value.originalText } : {}),
    ...(Array.isArray(value.caveats) && value.caveats.length
      ? { caveats: value.caveats.filter((c) => typeof c === "string" && c.trim()) }
      : {}),
  };
}

function normalizeRoutine(thread) {
  const steps = cleanSteps(thread?.routine?.steps);
  if (!steps.length) return {};
  return {
    routine: {
      given: thread.routine.given === true,
      steps,
      // How far the pipe has got, and answers set aside by a change. A thread saved before has neither.
      ...(Number.isInteger(thread.routine.at) ? { at: Math.max(0, Math.min(steps.length, thread.routine.at)) } : {}),
      ...(thread.routine.before && typeof thread.routine.before === "object"
        ? { before: Object.fromEntries(Object.entries(thread.routine.before).filter(([k, v]) => /^\d+$/.test(k) && typeof v === "string" && v)) }
        : {}),
      ...(thread.routine.seeded && typeof thread.routine.seeded === "object"
        ? { seeded: Object.fromEntries(Object.entries(thread.routine.seeded).filter(([k, v]) => /^\d+$/.test(k) && typeof v === "string" && v)) }
        : {}),
      // Steps past the open one whose answers stood through a change they did not depend on.
      ...(Array.isArray(thread.routine.keep) && thread.routine.keep.length
        ? { keep: thread.routine.keep.filter((i) => Number.isInteger(i) && i >= 0 && i < steps.length) }
        : {}),
    },
    ...(typeof thread.view === "string" && thread.view ? { view: thread.view } : {}),
  };
}

function normalizeLink(value) {
  if (!value || typeof value !== "object") return null;
  if (value.kind === "url" && typeof value.href === "string" && /^https?:\/\//i.test(value.href)) {
    // A place (Revision 79): a link stored before it had a name is named by its address.
    const text = (v) => (typeof v === "string" && v.trim() ? v.replace(/\s+/g, " ").trim() : "");
    const where = text(value.where) || value.href;
    return { kind: "url", href: value.href, name: text(value.name) || where, where };
  }
  if (value.kind === "passage" && typeof value.ideaId === "string" && typeof value.snapshot === "string") {
    return {
      kind: "passage",
      ...(value.quote === true ? { quote: true } : {}),
      ...(value.padLocator === null || typeof value.padLocator === "string" ? { padLocator: value.padLocator } : {}),
      ideaId: value.ideaId,
      snapshot: value.snapshot,
      draftN: Number.isInteger(value.draftN) ? value.draftN : null,
      at: typeof value.at === "string" ? value.at : null,
    };
  }
  return null;
}

/** A decision on an open item (capture-templates-proposal §8.2), or null. */
function normalizeDisposition(value) {
  if (!value || typeof value !== "object") return null;
  if (!DISPOSITION_KINDS.includes(value.kind)) return null;
  return {
    kind: value.kind,
    note: typeof value.note === "string" ? value.note : "",
    target: value.kind === "lifted" ? asString(value.target) : null,
    at: asString(value.at),
  };
}

/** An item lifted into this level from a lower one (capture-templates-proposal §8.2). */
function normalizeLiftedItem(value) {
  if (!value || typeof value !== "object") return null;
  const id = asString(value.id);
  const annotationId = asString(value.from?.annotationId);
  if (!id || !annotationId) return null;
  return {
    id,
    text: typeof value.text === "string" ? value.text : "",
    source: typeof value.source === "string" ? value.source : "",
    from: { padLocator: asString(value.from?.padLocator), annotationId },
    at: asString(value.at),
    disposition: normalizeDisposition(value.disposition),
  };
}

function normalizeStagedOutput(value) {
  if (!value || typeof value !== "object") return null;
  const id = asString(value.id);
  const stepId = asString(value.stepId);
  if (!id || !stepId) return null;
  return {
    id,
    stepId,
    annotationId: asString(value.annotationId),
    ideaId: asString(value.ideaId) ?? asString(value.blockId),
    text: typeof value.text === "string" ? value.text : "",
    at: asString(value.at),
  };
}

function normalizeDraftHistoryContribution(value) {
  if (!value || typeof value !== "object") return null;
  return {
    annotationId: asString(value.annotationId),
    stepId: asString(value.stepId) ?? "",
    moveId: asString(value.moveId),
    intent: typeof value.intent === "string" ? value.intent : null,
    tag: typeof value.tag === "string" ? value.tag : null,
    source: typeof value.source === "string" ? value.source : "",
    output: typeof value.output === "string" ? value.output : "",
    ...(Array.isArray(value.caveats) && value.caveats.length ? { caveats: value.caveats.filter((c) => typeof c === "string") } : {}),
  };
}

function normalizeDraftHistoryEntry(value) {
  if (!value || typeof value !== "object") return null;
  const n = Number(value.n);
  if (!Number.isFinite(n) || n < 0) return null;
  return {
    n: Math.floor(n),
    text: typeof value.text === "string" ? value.text : "",
    at: asString(value.at),
    contributions: Array.isArray(value.contributions)
      ? value.contributions.map(normalizeDraftHistoryContribution).filter(Boolean)
      : [],
    ...(value.pass === "stream" ? { pass: "stream" } : {}),
  };
}

function normalizeDoc(value, { now } = {}) {
  if (!value || typeof value !== "object") {
    return {
      text: "", ideas: [], annotations: [], phase: "stream",
      frozenText: null, frozenIdeas: null, staged: [], draftHistory: [], lifted: [],
    };
  }
  const text = typeof value.text === "string" ? value.text : "";
  const legacyBlocks = Array.isArray(value.blocks) ? value.blocks : [];
  let ideas = Array.isArray(value.ideas)
    ? value.ideas.map(normalizeIdea).filter(Boolean)
    : [];
  if (!ideas.length) {
    ideas = legacyBlocks.map(normalizeIdea).filter(Boolean);
  }
  if (!ideas.length && text.trim()) {
    let i = 0;
    ideas = ideasFromText(text, { makeId: () => `idea:legacy-${i++}` });
  }
  const legacyFrozen = Array.isArray(value.frozenBlocks) ? value.frozenBlocks : null;
  const frozenIdeas = Array.isArray(value.frozenIdeas)
    ? value.frozenIdeas.map(normalizeIdea).filter(Boolean)
    : legacyFrozen
      ? legacyFrozen.map(normalizeIdea).filter(Boolean)
      : null;
  return {
    text: ideas.length ? ideasToText(ideas) : text,
    ideas,
    annotations: Array.isArray(value.annotations)
      ? value.annotations.map((a) => normalizeThinkPadAnnotation(a, { now })).filter(Boolean)
      : [],
    phase: value.phase === "cultivate" ? "cultivate" : "stream",
    frozenText: typeof value.frozenText === "string" ? value.frozenText : null,
    frozenIdeas,
    staged: Array.isArray(value.staged)
      ? value.staged.map(normalizeStagedOutput).filter(Boolean)
      : [],
    draftHistory: Array.isArray(value.draftHistory)
      ? value.draftHistory.map(normalizeDraftHistoryEntry).filter(Boolean)
      : [],
    lifted: Array.isArray(value.lifted)
      ? value.lifted.map(normalizeLiftedItem).filter(Boolean)
      : [],
    // An idea's evidence (Revision 81): { ideaId: [ideaIds] }. Saved before, a doc has none.
    ...(normalizeGroups(value.groups) ? { groups: normalizeGroups(value.groups) } : {}),
    // A connection's paragraph → the picks as they read when linked (queue 20261206-connect-as-insertion).
    ...(normalizeConnections(value.connections) ? { connections: normalizeConnections(value.connections) } : {}),
  };
}

function normalizeConnections(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const out = {};
  for (const [id, list] of Object.entries(value)) {
    const picks = Array.isArray(list) ? list.filter((p) => p && typeof p.text === "string").map((p) => ({ ideaId: typeof p.ideaId === "string" ? p.ideaId : null, text: p.text })) : [];
    if (id && picks.length) out[id] = picks;
  }
  return Object.keys(out).length ? out : null;
}

function normalizeGroups(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const out = {};
  for (const [id, list] of Object.entries(value)) {
    const ids = Array.isArray(list) ? list.filter((x) => typeof x === "string" && x) : [];
    if (id && ids.length) out[id] = ids;
  }
  return Object.keys(out).length ? out : null;
}

/** A thread's back-reference to the parent anchor it resolves into (recursive-resolve). */
function normalizeParentAnchor(value) {
  if (!value || typeof value !== "object") return null;
  const annotationId = asString(value.annotationId);
  if (!annotationId) return null;
  return { annotationId, parentFrameId: asString(value.parentFrameId), ...(value.insert === true ? { insert: true } : {}) };
}

function asString(value, fallback = null) {
  return typeof value === "string" && value ? value : fallback;
}

// ---------------------------------------------------------------------------
// Entity normalizers
// ---------------------------------------------------------------------------

function normalizeStep(value) {
  if (!value || typeof value !== "object") return null;
  const id = asString(value.id);
  const title = typeof value.title === "string" ? value.title.trim() : "";
  if (!id || !title) return null;
  return {
    id,
    title,
    output: typeof value.output === "string" ? value.output : "",
  };
}

function normalizeThreadArray(arr, { now } = {}) {
  if (!Array.isArray(arr)) return [];
  return arr.map((t) => normalizeThread(t, { now })).filter(Boolean);
}

function normalizePicks(value) {
  if (!Array.isArray(value)) return null;
  const picks = value
    .filter((p) => p && typeof p.text === "string" && p.text.trim())
    .map((p) => ({
      ideaId: typeof p.ideaId === "string" && p.ideaId ? p.ideaId : null,
      text: p.text,
      ...(Array.isArray(p.under) && p.under.length
        ? { under: p.under.filter((u) => u && typeof u.text === "string").map((u) => ({ ideaId: typeof u.ideaId === "string" ? u.ideaId : null, text: u.text })) }
        : {}),
    }));
  return picks.length ? picks : null;
}

function normalizeThread(value, { now } = {}) {
  if (!value || typeof value !== "object") return null;
  const id = asString(value.id);
  if (!id) return null;
  const steps = Array.isArray(value.steps) ? value.steps.map((s) => normalizeStep(s)).filter(Boolean) : [];
  return {
    id,
    steps,
    subThreads: normalizeThreadArray(value.subThreads ?? [], { now }),
    // recursive-resolve: each thread carries its own document surface + a back-ref
    // to the parent anchor it resolves into.
    doc: normalizeDoc(value.doc, { now }),
    parentAnchor: normalizeParentAnchor(value.parentAnchor),
    createdAt: asString(value.createdAt) ?? now,
    // The move a thread was opened with, and whether it is a synthesis (Revision 22).
    ...(typeof value.move === "string" && value.move ? { move: value.move } : {}),
    ...(value.synthesis === true ? { synthesis: true } : {}),
    ...(value.synthesis === true && value.connect === true ? { connect: true } : {}),
    // The thesis being written on a synthesis board (Revision 56).
    ...(value.synthesis === true && typeof value.thesisDraft === "string" && value.thesisDraft ? { thesisDraft: value.thesisDraft } : {}),
    // The routine a thread is running and the view it shows through (Revision 79). A thread saved before has neither.
    ...normalizeRoutine(value),
  };
}

export function normalizePad(value, { now } = {}) {
  if (!value || typeof value !== "object") return null;
  const id = asString(value.id);
  if (!id) return null;
  const threads = normalizeThreadArray(value.threads, { now });
  const inferredState = threads.length === 0
    ? (value.state === "completed" ? "completed" : "new")
    : "active";
  return {
    id,
    title: typeof value.title === "string" ? value.title.trim() : "",
    threads,
    config: normalizeConfig(value.config),
    state: ["new", "active", "completed"].includes(value.state) ? value.state : inferredState,
    createdAt: asString(value.createdAt) ?? now,
    updatedAt: asString(value.updatedAt) ?? now,
    resumeHint: typeof value.resumeHint === "string" ? value.resumeHint : null,
    surfaceThreadId: asString(value.surfaceThreadId),
    doc: normalizeDoc(value.doc, { now }),
    // Threads waiting on the library for steps (slotting a workflow).
    ...(Array.isArray(value.pendingSlots) && value.pendingSlots.length
      ? { pendingSlots: value.pendingSlots
          .filter((x) => x && typeof x.handoffId === "string" && typeof x.threadId === "string")
          .map((x) => ({ handoffId: x.handoffId, threadId: x.threadId })) }
      : {}),
    // Where the pad landed, and the answers it had before (Revision 95). A pad saved before has neither.
    ...(normalizeAnswer(value.answer) ? { answer: normalizeAnswer(value.answer) } : {}),
    ...(Array.isArray(value.answers) && value.answers.some(normalizeAnswer)
      ? { answers: value.answers.map(normalizeAnswer).filter(Boolean).slice(-50) }
      : {}),
    // Replies from other tools already written into a thread (slice 5): their request ids.
    ...(Array.isArray(value.landed) && value.landed.length
      ? { landed: value.landed.filter((x) => typeof x === "string" && x).slice(-200) }
      : {}),
  };
}

// ---------------------------------------------------------------------------
// Top-level normalizer + snapshot builder
// ---------------------------------------------------------------------------

// Public entry: validate + normalize a persisted record. No versioning — a
// record is either a well-formed pad (normalized) or invalid (null).
export function normalizePadRecord(record, { now } = {}) {
  if (!record || typeof record !== "object") return null;
  return normalizePad(record, { now });
}

export function buildPadSnapshot(pad, { now } = {}) {
  if (!pad) return null;
  return normalizePad({ ...pad, updatedAt: now }, { now });
}
