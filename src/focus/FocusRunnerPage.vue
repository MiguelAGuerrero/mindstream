<script setup>
// The Focus page (route name: "focus"), the run view on the runbook's engine
// since slice 3 of the runbook merge. One run is on at a time: its current step
// is the card, its levels and steps the trail beside it. The queue (open runs,
// top first) is the rail or the board, where a run is picked up again. Since
// slice 4 routines live in the library (Workflows, /workflows), where they are
// found, edited and started; "Edit routine" and New routine go there.
// Everything is the runbook store's (src/runbook/); this page only reads its
// data through runViews.js and calls its actions.
import { computed, reactive, ref, watch, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useRunbook } from "../runbook/useRunbook";
import { useFocusUi } from "./composables/useFocusUi";
import { useFocusHandoff } from "./composables/useFocusHandoff";
import { stepsFromText } from "./model/decomposeHandoff.js";
import { readNotation } from "../runbook/notation";
import { keptForLines, linesHaveShape } from "../runbook/fromSteps";
import { boardColumns, givenList, levelCards, queueList, routineList, runCard, runningRunId, runSteps } from "./model/runViews.js";
import { asksOf } from "../runbook/asks";
import { documentOf } from "../runbook/document";
import { readFlow, readRunView, writeFlow, writeRunView } from "./persistence/focusUiStorage.js";
import { WANTS } from "../handoff/toolRegistry.js";
import ContextRail from "./components/ContextRail.vue";
import ContextBoard from "./components/ContextBoard.vue";
import RunOutline from "./components/RunOutline.vue";
import RunCard from "./components/RunCard.vue";
import InlineStep from "./components/InlineStep.vue";
import BreakDownView from "./components/BreakDownView.vue";
import { doersOf, handedOf, verbSpan } from "../engine/verbs";
import FocusComposer from "./components/FocusComposer.vue";
import HandoffReadyCard from "./components/HandoffReadyCard.vue";
import DecomposeReturnDialog from "./components/DecomposeReturnDialog.vue";
import SendSheet from "../shelf/SendSheet.vue";
import AskSheet from "./components/AskSheet.vue";
import GiveSheet from "./components/GiveSheet.vue";
import NextItemSheet from "./components/NextItemSheet.vue";
import FocusSettings from "./components/FocusSettings.vue";

const rb = useRunbook();
const route = useRoute();
const router = useRouter();
const focusUi = useFocusUi();
const handoff = useFocusHandoff();
const sendText = ref("");

const loaded = computed(() => rb.ready);
const data = computed(() => rb.data);
const runningId = computed(() => (loaded.value ? runningRunId(data.value) : null));
const card = computed(() => (runningId.value ? runCard(data.value, runningId.value) : null));
const rows = computed(() => (loaded.value ? queueList(data.value) : []));
const columns = computed(() => (loaded.value ? boardColumns(data.value) : []));
const routines = computed(() => (loaded.value ? routineList(data.value) : []));
// Runs only: the routines are in the library (every library holds some, its starters).
const hasAnything = computed(() => rows.value.length > 0);

/** The routine library: where a routine is opened, edited and started (slice 4). */
const openRoutine = (id) => router.push({ name: "workflows", query: id ? { id } : {} });

const isStackView = computed(() => focusUi.viewMode === "stack");
const trailCards = computed(() => (runningId.value ? levelCards(data.value, runningId.value) : []));
const trailSteps = computed(() => (runningId.value ? runSteps(data.value, runningId.value) : null));
const showCard = computed(() => !!card.value);
// Revision 109: the run as its steps or as its document (a preference, kept across reloads).
const runView = ref(readRunView());
function setRunView(v) {
  runView.value = v === "document" ? "document" : "steps";
  writeRunView(runView.value);
}
// Write straight through (Revision 111): a preference of this device, off by default.
const flow = ref(readFlow());
function setFlow(on) {
  flow.value = !!on;
  writeFlow(flow.value);
}
// At the run's last step, Next opens the review: every answer in one outline; Confirm ends the run.
const reviewing = ref(false);
watch(runningId, () => { reviewing.value = false; });
const docBlocks = computed(() => (runningId.value && runView.value === "document" ? documentOf(data.value, runningId.value, { here: !reviewing.value })?.blocks ?? [] : []));
// The step written in the document (no input boxes); the card for what that form does not hold.
const inlineFits = computed(() => {
  const c = card.value;
  return !!c && !c.choose && !waitingAsks.value.length && !given.value.some((g) => g.here) && !c.fields.some((f) => f.routines);
});
// The caret goes into the next step only after a move made in the document (never on opening the page).
const typedOn = ref(false);
const inlineOn = {
  type: (e) => handleType(e),
  next: () => { typedOn.value = true; handleNext(); },
  back: () => { typedOn.value = true; said(rb.backTo({ runId: card.value.runId })); },
  review: () => { reviewing.value = true; },
  choose: (o) => { typedOn.value = true; handleChoose(o); },
  decompose: () => { decomposing.value = true; },
  ask: () => { asking.value = true; },
  pause: () => handlePause(),
  card: () => { focusUi.expanded = true; },
  "step-in": () => said(rb.stepIn({ runId: card.value.runId })),
  "step-out": () => said(rb.doneLevel({ runId: card.value.runId })),
  "next-item": () => handleNextItem(),
  flow: (on) => setFlow(on),
  park: (note) => said(rb.parkPart({ runId: card.value.runId, note })),
};
function confirmReview() {
  reviewing.value = false;
  handleNext();
}
// The run is shown as one outline with the card inside it (Revision 60); expanded, the card alone.
const showOutline = computed(() => !focusUi.expanded && !!trailSteps.value?.rows.length);

/** A refusal said in words, on the notice line. */
const REFUSED = {
  running: "Another run is going: put it down first.",
  asking: "It has no step to stand on yet: add one in its routine.",
  planning: "It is in Plan: resume it first.",
  empty: "Nothing to add.",
  lines: "A line needs fixing first: it says how under it.",
  ended: "That run has ended.",
  gone: "That is gone.",
  "no-steps": "It has no steps yet.",
  "too-deep": "It goes no deeper.",
  "not-a-step": "Only a plain step can be broken down.",
  self: "A routine can't run itself as a step here.",
  changed: "It was changed elsewhere since you began editing.",
  parts: "Every part comes back first.",
  cannot: "That can't be done here.",
};
const refusal = ref("");
function said(r) {
  if (r && !r.ok && r.reason !== "loading") refusal.value = REFUSED[r.reason] ?? "That can't be done here.";
  return r;
}

// ── deep links: ?run=, ?routine=, ?context= (a link from before the runbook) ──
function stripQuery(...keys) {
  const rest = { ...route.query };
  for (const k of keys) delete rest[k];
  return router.replace({ name: "focus", query: rest });
}
function openRun(runId) {
  if (!runId || !data.value.runs[runId] || data.value.runs[runId].endedAt) return;
  if (runningId.value !== runId) said(rb.resumeRun({ runId, putDown: true }));
}
watch(
  [() => route.query.run, () => route.query.routine, () => route.query.context, loaded],
  ([run, routine, context, ready]) => {
    if (!ready) return;
    if (typeof run === "string" && run) {
      openRun(run);
      stripQuery("run");
    } else if (typeof routine === "string" && routine) {
      // A link from before slice 4: the routine opens in the library.
      router.replace({ name: "workflows", query: { id: routine } });
    } else if (context != null && context !== "") {
      openRun(rb.focusImport?.report?.contexts?.[String(context)]);
      stripQuery("context");
    }
  },
  { immediate: true },
);

// ── requests: kept in step with the runs (answers, orphans, replies taken into steps, a link back) ──
watch(
  [loaded, data, () => rb.wire, () => route.query.handoff, () => route.query.asked],
  ([ready]) => {
    if (!ready) return;
    const { replies, runId } = handoff.reconcile(data.value, rb.focusImport?.report?.contexts ?? {});
    for (const r of replies) rb.takeReply(r);
    if (runId) openRun(runId);
  },
  { immediate: true },
);

// ── what the running run waits on, and what its steps were given (slice 5) ──
const runRaw = computed(() => (runningId.value ? data.value.runs[runningId.value] ?? null : null));
const asks = computed(() => asksOf(runRaw.value).map((a) => ({ ...a, ...handoff.askState(a.id), item: a.item ?? handoff.askState(a.id)?.item ?? null })));
/** The requests still waiting, each with what it asked and where: on this step (`here`) or another. */
const waitingAsks = computed(() =>
  asks.value
    .filter((a) => a.status === "waiting")
    .map((a) => ({ id: a.id, tool: a.sourceName || "another tool", words: a.words, here: !!card.value && a.item === card.value.step.itemId })));
/** A reply whose steps wait to be taken up (the first), or null. */
const readyAsk = computed(() => asks.value.find((a) => a.taken && a.status === "ready") ?? null);
const returnOpen = computed(() => !!readyAsk.value && showCard.value);
// An ask marked taken whose steps are no longer there (it was cancelled elsewhere): it waits on nothing.
watch(asks, (list) => {
  for (const a of list) if (a.taken && a.status !== "ready" && runningId.value) rb.endAsk({ runId: runningId.value, id: a.id });
});
const given = computed(() => (runningId.value ? givenList(data.value, runningId.value) : []));
/** The tool that asked for this run, to go back to it in one tap (null when it was not asked for). */
const backTo = computed(() => handoff.routeBackFor(card.value?.handoffId));

// ── the composer: Decompose, a new focus, a new routine, Pause ──
const composer = reactive({ open: false, mode: "drill", value: "" });
const composerField = ref(null);
const COPY = {
  drill: { title: "Break down this step", label: "What smaller steps does it take?", confirm: "Break down", requireText: true },
  new: { title: "New focus", label: "What do you want to focus on?", confirm: "Start", requireText: true },
  routine: { title: "New routine", label: "What is it called?", hint: "You add its steps next.", confirm: "Make it", requireText: true },
  pause: { title: "Pause", label: "Waiting on… (optional)", hint: "It stays on the queue, with this note, to pick up again.", confirm: "Pause", requireText: false },
};
const composerCopy = computed(() => COPY[composer.mode]);
const canConfirm = computed(() => !composerCopy.value.requireText || composer.value.trim().length > 0);
function openComposer(mode) {
  composer.mode = mode;
  composer.value = "";
  composer.open = true;
  nextTick(() => composerField.value?.focus?.());
}
function confirmComposer() {
  if (!canConfirm.value) return;
  const text = composer.value;
  const c = card.value;
  if (composer.mode === "drill" && c) said(rb.decompose({ seq: c.step.seq, item: c.step.itemId, steps: stepsFromText(text) }));
  else if (composer.mode === "new") said(rb.focusOn({ words: text }));
  else if (composer.mode === "pause" && c) said(rb.pauseRun({ runId: c.runId, reason: text.trim() }));
  else if (composer.mode === "routine") {
    const made = said(rb.newRoutine({ words: text }));
    if (made.ok) {
      said(rb.beginEdit({ routineId: made.routineId }));
      openRoutine(made.routineId);
    }
  }
  composer.open = false;
}
// Decompose opens in the card (Revision 56); the lines typed there become the step's own steps.
const decomposing = ref(false);
watch(() => (card.value ? `${card.value.runId}:${card.value.step.itemId}:${card.value.depth}` : ""), () => { decomposing.value = false; });
/** The person's kept routines, as a line of a breakdown can run them (Revision 107). */
const keptRoutines = computed(() => (decomposing.value ? keptForLines(rb.data) : []));
/**
 * The routines that do the step's verb (Revision 120): its verb is marked, and Break down offers them while nothing is
 * written. Not the routine being run, nor the steps it is in (a routine would run itself).
 */
const doers = computed(() => {
  const c = card.value;
  return c?.canDecompose ? doersOf(rb.data, c.step.words, [c.routineId, c.step.seq].filter(Boolean)) : [];
});
/** The routines that do a line's verb, as Break down's lines are written (Revision 120). */
const lineDoers = computed(() => {
  const c = card.value;
  const data = rb.data;
  const except = c ? [c.routineId, c.step.seq].filter(Boolean) : [];
  return (words) => doersOf(data, words, except);
});
/** What the step would hand one, as shown: the words after its verb. */
const handedShown = computed(() => {
  const shown = String(card.value?.shown ?? "");
  const at = verbSpan(shown, doers.value.map((d) => d.words));
  return at ? shown.slice(at.end).replace(/[.!?;:]+$/, "").trim() : "";
});
/** A routine that does the step's verb, used: the step runs it, handed what follows the verb, and the run steps in. */
function handleUseDoer(routineId) {
  const c = card.value;
  if (!c) return;
  const r = said(rb.callInto({ seq: c.step.seq, item: c.step.itemId, routineId, hand: handedOf(c.step.words, doers.value.map((d) => d.words)) }));
  if (!r.ok) return;
  typedOn.value = true;
  decomposing.value = false;
  said(rb.stepIn({ runId: c.runId }));
}
// Lines with a shape ("For every test:" with lines under it, a {value} written at a step) are a routine written in
// place (Revision 100's lines); plain lines stay plain steps, list markers and all.
function handleDecomposeSubmit({ text, known, keepAs }) {
  const c = card.value;
  if (!c) return;
  const at = { seq: c.step.seq, item: c.step.itemId };
  // Kept as how the step's verb is done (Revision 120's follow-up): a routine of its own, run here and stepped into.
  if (keepAs) {
    if (!said(rb.keepAsVerb({ ...at, text, known, words: c.step.words })).ok) return;
    decomposing.value = false;
    said(rb.stepIn({ runId: c.runId }));
    return;
  }
  const r = linesHaveShape(readNotation(text, { known, routines: keptRoutines.value, inline: true })) ? rb.decomposeLines({ ...at, text, known }) : rb.decompose({ ...at, steps: stepsFromText(text) });
  if (!said(r).ok) return;
  decomposing.value = false;
}
function handleDecomposeSource(kind) {
  leavingBreakDown = true;
  decomposing.value = false;
  handleAskForSteps(kind);
}
// The phone's Back closes Break down (Revision 115): opening it adds a history entry (?breaking), so Back takes that
// entry away and the view goes with it. Closed any other way (Cancel, Start, the step moving on), the entry is stepped
// back over, so a later Back goes where it went before. Left for a source (a routine, ThinkPad), the entry stays under
// the new page; coming back to it, or reloading on it, it is taken out of the address with Break down closed.
let pushedBreakDown = false;
let leavingBreakDown = false;
watch(decomposing, (on) => {
  if (on) {
    if (route.query.breaking) return;
    pushedBreakDown = true;
    router.push({ name: "focus", query: { ...route.query, breaking: "1" } });
  } else if (route.query.breaking) {
    if (leavingBreakDown) return;
    if (pushedBreakDown) router.back();
    else stripQuery("breaking");
    pushedBreakDown = false;
  }
});
watch(
  () => route.query.breaking,
  (breaking) => {
    if (!breaking && decomposing.value) {
      pushedBreakDown = false;
      decomposing.value = false;
    } else if (breaking && !decomposing.value && !pushedBreakDown) stripQuery("breaking");
    if (!breaking) leavingBreakDown = false;
  },
  { immediate: true },
);
// The card's props and listeners, the same inside the outline or alone.
const cardKey = computed(() => (card.value ? `${card.value.runId}:${card.value.step.itemId}:${card.value.depth}:${card.value.each?.n ?? 0}` : ""));
const cardProps = computed(() => ({
  card: card.value,
  expanded: focusUi.expanded,
  asks: waitingAsks.value,
  given: given.value,
  backTo: backTo.value?.name ?? "",
  canAsk: handoff.askOptions.value.length > 0,
  decomposing: decomposing.value,
  verbMarked: doers.value.length > 0,
  verbNames: doers.value.map((d) => d.words),
}));
// Break down, in its own view over the screen (Revision 114), from the card or the document alike.
const breakDownOn = {
  submit: (e) => { typedOn.value = true; handleDecomposeSubmit(e); },
  cancel: () => { decomposing.value = false; },
  source: (kind) => handleDecomposeSource(kind),
  use: (routineId) => handleUseDoer(routineId),
};
const cardOn = {
  next: (o) => handleNext(o),
  back: () => said(rb.backTo({ runId: card.value.runId })),
  "step-in": () => said(rb.stepIn({ runId: card.value.runId })),
  "step-out": () => said(rb.doneLevel({ runId: card.value.runId })),
  "next-item": () => handleNextItem(),
  decompose: () => { decomposing.value = true; },
  pause: () => handlePause(),
  end: () => { ending.value = true; },
  send: () => { sendText.value = card.value.step.words; },
  "toggle-expand": () => { focusUi.expanded = !focusUi.expanded; },
  "dismiss-reason": () => rb.setPauseReason({ runId: card.value.runId, text: "" }),
  "open-ask": (id) => handleOpenAsk(id),
  "stop-ask": (id) => handleStopAsk(id),
  ask: () => { asking.value = true; },
  give: () => { giving.value = true; },
  "remove-given": (id) => handleRemoveGiven(id),
  "back-to-asker": () => backTo.value && router.push(backTo.value.route),
  type: (e) => handleType(e),
  choose: (o) => handleChoose(o),
  "take-part": (part) => handleTakePart(part),
  park: (note) => said(rb.parkPart({ runId: card.value.runId, note })),
};

// Pause at once, with Undo on the notice; a note can be added on the paused run's card.
function handlePause() {
  const c = card.value;
  if (c) said(rb.pauseRun({ runId: c.runId }));
}
const showStepSources = computed(() => composer.mode === "drill" && (handoff.canPickSteps.value || handoff.canDecomposeElsewhere.value));

// ── the card's moves ──
const runId = () => card.value?.runId;
function handleNext(o) {
  const c = card.value;
  if (!c) return;
  // Revision 122: this step and the steps pulled in after it, taken as done in one press (one Undo).
  if (o?.chunk > 1 && c.next === "next") said(rb.nextStep({ runId: c.runId, chunk: Array.from({ length: o.chunk }, () => ({})) }));
  else if (c.next === "take" && c.choose?.take) said(rb.takePart({ runId: c.runId, level: c.choose.level, part: c.choose.take.part }));
  else said(rb.nextStep({ runId: c.runId }));
}
function handleChoose(option) {
  const c = card.value;
  if (!c?.decision?.name) return;
  const typed = said(rb.typeValue({ runId: c.runId, item: c.step.itemId, name: c.decision.name, text: option }));
  if (typed.ok) said(rb.nextStep({ runId: c.runId }));
}
function handleType({ name, text, items }) {
  const c = card.value;
  if (c) rb.typeValue({ runId: c.runId, item: c.step.itemId, name, text, ...(items && { items }) });
}
/** In any order: take up this part (the one the run is in is put down where it is). */
function handleTakePart(part) {
  const c = card.value;
  if (c?.choose) said(rb.takePart({ runId: c.runId, level: c.choose.level, part }));
}
function handleBackToBoard() {
  if (runId()) said(rb.leaveRun({ runId: runId() }));
}
// Next item (Revision 124): inside a For every, on to the next item without the steps left. What the item still gives is
// asked first (a sheet, a state of this page: Cancel or the press ends it, a reload forgets it); nothing owed, it goes.
const nextItemOpen = ref(false);
function handleNextItem() {
  const m = card.value?.moves.nextItem;
  if (!m) return;
  if (m.owes.length) nextItemOpen.value = true;
  else goNextItem([]);
}
function goNextItem(given) {
  nextItemOpen.value = false;
  typedOn.value = true;
  said(rb.nextItem({ runId: card.value.runId, given }));
}
// End: final (no Undo), so it asks first. The request the run answers is answered "abandoned"; what it waits on is cancelled.
const ending = ref(false);
function confirmEnd() {
  ending.value = false;
  const id = runId();
  if (!id) return;
  handoff.reportEnd(data.value, id, "abandoned");
  // What its steps wait on is cancelled by `reconcile` once the run has ended (nothing waits for an ended run).
  said(rb.endRun({ runId: id }));
}

// A step asks another tool (by verb): the run waits on it, and the tool opens on the item that answers it.
const asking = ref(false);
function handleAsk(want) {
  const c = card.value;
  asking.value = false;
  if (!c) return;
  const sent = handoff.ask(want, { focus: c.step.words, breadcrumb: trailCards.value.map((x) => x.title), runId: c.runId, itemId: c.step.itemId, seq: c.step.seq, ...(want === WANTS.KEEP && levelSteps()) });
  if (!sent?.route) {
    said({ ok: false, reason: "cannot" });
    return;
  }
  composer.open = false;
  router.push(sent.route);
}
function handleAskForSteps(kind) {
  handleAsk(kind === "pick" ? WANTS.CHOOSE_STEPS : WANTS.THINK);
}
function handleOpenAsk(id) {
  const to = handoff.routeForAsk(id);
  if (to) router.push(to);
}
function handleStopAsk(id) {
  said(rb.stopAsk({ runId: runId(), id }));
}
/**
 * The steps that came back go on the step that asked (still a plain step of the run), else on the step it is on. When
 * they came from a routine in the library, that routine runs there (the step broken down into a call to it, stepped
 * into: its values come back to the step); else (or when it cannot: a routine that would run itself) they are copied in.
 */
function handleStartReturned(steps) {
  const c = card.value;
  const a = readyAsk.value;
  if (!c || !a) return;
  const asked = a.item;
  const routineId = a.routine;
  const row = asked ? trailSteps.value?.rows.find((r) => r.itemId === asked && r.kind === "step") : null;
  const at = { seq: row?.seq ?? c.step.seq, item: row?.itemId ?? c.step.itemId };
  const called = routineId ? rb.callInto({ ...at, routineId }) : null;
  const r = called?.ok ? called : said(rb.decompose({ ...at, steps }));
  if (r.ok && row && !row.here) {
    const first = data.value.routines[r.seq]?.items?.[0]?.id;
    if (first) said(rb.jumpTo({ runId: c.runId, to: { path: [...row.path, first] } }));
  }
  if (called?.ok) said(rb.stepIn({ runId: c.runId }));
  rb.endAsk({ runId: c.runId, id: a.id });
}
function handleDismissReturned() {
  if (readyAsk.value) rb.endAsk({ runId: runId(), id: readyAsk.value.id });
}

// A step given words or a link by the person (an artifact of their own).
const giving = ref(false);
function handleGive({ words, link }) {
  const c = card.value;
  giving.value = false;
  if (c) said(rb.giveArtifact({ runId: c.runId, item: c.step.itemId, seq: c.step.seq, words, link }));
}
function handleRemoveGiven(id) {
  said(rb.removeGiven({ runId: runId(), id }));
}
const settingsOpen = ref(false);

// The trail: Jump to, Start over, Edit, Save as workflow.
function handleJump(path) {
  said(rb.jumpTo({ runId: runId(), to: { path } }));
}
function handleRestart() {
  said(rb.restartRun({ runId: runId(), level: 0 }));
}
/** The level's steps (and its name), for "keep". */
function levelSteps() {
  const c = card.value;
  const seq = data.value.routines[c.step.seq];
  const steps = (Array.isArray(seq?.items) ? seq.items : []).map((i) => ({
    prompt: i.text ?? i.wait ?? data.value.routines[i.ref]?.words ?? "",
    ...((i.expects === "decide" || i.expects === "call") && { expects: "decide", options: i.options ?? [] }),
  }));
  return { steps, title: c.depth > 1 ? c.level : c.name };
}
function handleSaveAsWorkflow() {
  handleAsk(WANTS.KEEP);
}

// ── the queue (rail or board) and the routines ──
function handleSwitch(id) {
  const row = rows.value.find((r) => r.id === id) ?? rows.value.find((r) => r.runId === id);
  if (!row) return;
  openRun(row.runId);
  if (row.part !== undefined) said(rb.takePart({ runId: row.runId, level: row.level, part: row.part }));
}
function handleUpdateWaitingOn({ id, reason }) {
  const row = rows.value.find((r) => r.id === id) ?? rows.value.find((r) => r.runId === id);
  if (row) rb.setPauseReason({ runId: row.runId, text: reason ?? "", quiet: true });
}

// ── a request handed to Focus ──
function handleStartHandoff() {
  handoff.accept((seed) => {
    const h = seed.request;
    const r = h.steps?.length ? rb.startFromSteps({ words: h.text, steps: h.steps }) : rb.focusOn({ words: h.text });
    if (!r.ok) return null;
    rb.linkRun({ runId: r.runId, ...(h.replyTo && { handoffId: h.id }), notes: h.context.join(" › "), origin: h.replyTo });
    return r.runId;
  });
}

// ── chrome ──
watch(showCard, (on) => {
  if (!on) focusUi.expanded = false;
});
watch(showCard, (on) => (focusUi.sessionActive = on), { immediate: true });

// The notice: what the last action did, with Undo when it left one.
const notice = computed(() => (refusal.value ? { text: refusal.value, undo: false } : rb.notice));
function closeNotice() {
  refusal.value = "";
  rb.dismissNotice();
}
function handleUndo() {
  rb.undoLast();
}
</script>

<template>
  <div class="session-runner">
    <div v-if="loaded && !focusUi.expanded && !handoff.pending.value" class="session-runner__bar">
      <button
        v-if="showCard"
        type="button"
        class="session-runner__bar-back"
        title="Put this run down (it stays on the queue)"
        @click="handleBackToBoard"
      >
        <v-icon icon="mdi-arrow-left" size="16" />
        <span>{{ isStackView ? "Board" : "Runs" }}</span>
      </button>
      <v-spacer />
      <button
        type="button"
        class="session-runner__bar-action"
        aria-label="Focus settings"
        title="Settings"
        @click="settingsOpen = true"
      >
        <v-icon icon="mdi-cog-outline" size="16" />
      </button>
      <button
        v-if="hasAnything"
        type="button"
        class="session-runner__bar-action"
        :aria-label="isStackView ? 'Switch to the run rail' : 'Switch to the stack board'"
        :title="isStackView ? 'Rail view' : 'Stack view'"
        @click="focusUi.toggleViewMode()"
      >
        <v-icon :icon="isStackView ? 'mdi-view-list-outline' : 'mdi-view-column-outline'" size="16" />
      </button>
    </div>

    <div
      class="session-runner__stage"
      :class="{
        'session-runner__stage--railed': !isStackView && rows.length,
      }"
    >
      <ContextRail
        v-if="!isStackView && rows.length && !focusUi.expanded && !handoff.pending.value"
        :contexts="rows"
        @switch="handleSwitch"
        @new="openComposer('new')"
        @update-waiting-on="handleUpdateWaitingOn"
      />


      <div class="session-runner__main">
        <!-- Waits for load: the run it makes must not be put down by reading what is saved. -->
        <HandoffReadyCard
          v-if="loaded && handoff.pending.value"
          :title="handoff.pending.value.text"
          :notes="handoff.pending.value.context.join(' › ')"
          :step-count="handoff.pending.value.steps?.length ?? 0"
          @start="handleStartHandoff"
          @dismiss="handoff.dismiss"
        />

        <FocusComposer v-else-if="loaded && !hasAnything" @submit="(words) => said(rb.focusOn({ words }))" @routines="openRoutine()" />

        <template v-else-if="showCard">
          <!-- The run as one outline; the step it is on opens in place as the card (Revision 60). -->
          <RunOutline
            v-if="showOutline"
            :name="trailSteps.name"
            :rows="trailSteps.rows"
            :can-save="handoff.canSaveSteps.value"
            :can-edit="!!card?.editable"
            :view="runView"
            :blocks="docBlocks"
            :here-key="cardKey"
            :reviewing="reviewing"
            @view="setRunView"
            @review-cancel="reviewing = false"
            @review-confirm="confirmReview"
            @jump="handleJump"
            @restart="handleRestart"
            @edit="openRoutine(card.routineId)"
            @save-workflow="handleSaveAsWorkflow"
            @pause="handlePause"
            @end="ending = true"
          >
            <template #here>
              <InlineStep v-if="runView === 'document' && inlineFits" :key="cardKey" :card="card" :can-ask="cardProps.canAsk" :flow="flow" :autofocus="typedOn" :verb-marked="doers.length > 0" v-on="inlineOn" />
              <RunCard v-else :key="cardKey" v-bind="cardProps" inline v-on="cardOn" />
            </template>
          </RunOutline>
          <Transition v-else name="focus-pop" mode="out-in">
            <RunCard :key="cardKey" v-bind="cardProps" v-on="cardOn" />
          </Transition>
          <BreakDownView
            v-if="decomposing && card"
            :key="`break-down:${cardKey}`"
            :card="card"
            :kept="keptRoutines"
            :doers="doers"
            :handed="handedShown"
            :verbs="lineDoers"
            :step-sources="{ pick: handoff.canPickSteps.value, think: handoff.canDecomposeElsewhere.value }"
            v-on="breakDownOn"
          />
        </template>

        <div v-else-if="loaded" class="session-runner__pick">
          <ContextBoard v-if="isStackView && rows.length" :columns="columns" @switch="handleSwitch" @new="openComposer('new')" @update-waiting-on="handleUpdateWaitingOn" />
          <template v-else-if="!rows.length">
            <p class="session-runner__pick-title">Nothing running</p>
            <v-btn color="primary" variant="flat" prepend-icon="mdi-plus" @click="openComposer('new')">New focus</v-btn>
          </template>

          <section class="focus-routines" aria-label="Routines">
            <div class="focus-routines__head">
              <h2 class="focus-routines__title">Routines</h2>
              <v-btn size="small" variant="text" prepend-icon="mdi-plus" @click="openComposer('routine')">New routine</v-btn>
            </div>
            <button type="button" class="focus-routines__open" @click="openRoutine()">
              <span class="focus-routines__name">All routines</span>
              <span class="focus-routines__meta">{{ routines.length }} kept · find one, start it or change it</span>
            </button>
          </section>
        </div>
      </div>
    </div>

    <DecomposeReturnDialog
      :open="returnOpen"
      :source-name="readyAsk?.sourceName ?? ''"
      :parent-focus="card?.step.words ?? ''"
      :sub-focuses="readyAsk?.steps ?? []"
      @start="handleStartReturned"
      @dismiss="handleDismissReturned"
    />

    <v-dialog v-model="composer.open" max-width="520" scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg" variant="outlined" class="focus-composer-card">
        <v-card-title class="px-6 pt-6 pb-1">{{ composerCopy.title }}</v-card-title>
        <v-card-text class="px-6 py-3">
          <v-textarea
            ref="composerField"
            v-model="composer.value"
            :label="composerCopy.label"
            variant="outlined"
            rows="2"
            auto-grow
            hide-details
            @keydown.enter.exact.prevent="confirmComposer"
          />
          <p v-if="composerCopy.hint" class="composer-hint">{{ composerCopy.hint }}</p>
          <div v-if="showStepSources" class="composer-sources">
            <span class="composer-sources__label">Or get steps from</span>
            <v-btn v-if="handoff.canPickSteps.value" size="small" variant="outlined" prepend-icon="mdi-format-list-numbered" @click="handleAskForSteps('pick')">
              A routine
            </v-btn>
            <v-btn v-if="handoff.canDecomposeElsewhere.value" size="small" variant="outlined" prepend-icon="mdi-notebook-outline" @click="handleAskForSteps('decompose')">
              Think it through in ThinkPad
            </v-btn>
          </div>
        </v-card-text>
        <v-card-actions class="px-6 pb-5">
          <v-spacer />
          <v-btn variant="text" @click="composer.open = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" :disabled="!canConfirm" @click="confirmComposer">{{ composerCopy.confirm }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="ending" max-width="420" scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg" variant="outlined" class="focus-composer-card">
        <v-card-title class="px-6 pt-6 pb-1">End this run?</v-card-title>
        <v-card-text class="px-6 py-3">It can't be undone.</v-card-text>
        <v-card-actions class="px-6 pb-5">
          <v-spacer />
          <v-btn variant="text" @click="ending = false">Keep it</v-btn>
          <v-btn color="primary" variant="flat" aria-label="End it" @click="confirmEnd">End it</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar :model-value="!!notice" :timeout="5000" location="bottom" @update:model-value="(v) => { if (!v) closeNotice(); }">
      {{ notice?.text }}
      <template #actions>
        <v-btn v-if="notice?.undo && rb.undo" variant="text" color="primary" @click="handleUndo">Undo</v-btn>
      </template>
    </v-snackbar>
    <SendSheet :text="sendText" from="focus" @close="sendText = ''" />
    <AskSheet :open="asking" :step="card?.step.words ?? ''" :options="handoff.askOptions.value" @ask="handleAsk" @close="asking = false" />
    <NextItemSheet
      :open="nextItemOpen && !!card?.moves.nextItem"
      :name="card?.moves.nextItem?.name ?? ''"
      :item="card?.each?.text ?? ''"
      :owes="card?.moves.nextItem?.owes ?? []"
      :last="!!card?.moves.nextItem?.last"
      @go="goNextItem"
      @close="nextItemOpen = false"
    />
    <GiveSheet :open="giving" :step="card?.step.words ?? ''" @give="handleGive" @close="giving = false" />
    <FocusSettings :open="settingsOpen" :time="rb.settings.time" :flow="flow" @time="(on) => said(rb.setRecordTime({ on }))" @flow="setFlow" @close="settingsOpen = false" />
  </div>
</template>

<style scoped>
/* Self-contained layout — deliberately NOT piggybacking on MainLayout's
   pad-coupled `isSessionRoute` styling. A slim chrome bar on top, then the
   stage: rail (left) + centered main in rail view, or the board filling main
   in stack view. */
.session-runner {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  min-height: 0;
  min-width: 0;
}

.session-runner__bar {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 8px;
  height: 36px;
  padding: 0 8px 0 12px;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.session-runner__bar-back,
.session-runner__bar-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-family: var(--font-sans);
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}

.session-runner__bar-back {
  gap: 4px;
  height: 26px;
  padding: 0 8px 0 5px;
  font-size: 0.8rem;
  font-weight: 600;
}

.session-runner__bar-action {
  width: 26px;
  height: 26px;
}

.session-runner__bar-back:hover,
.session-runner__bar-action:hover {
  background: rgba(var(--v-theme-on-surface), 0.08);
  color: rgb(var(--v-theme-on-surface));
}

.session-runner__bar-back:focus-visible,
.session-runner__bar-action:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 1px;
}

.session-runner__stage {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
}

.session-runner__stage--railed,
.session-runner__stage--paneled {
  flex-direction: row;
  align-items: stretch;
}

/* ONE place owns the trail-panel breakpoint. The side panel and the card's
   inline `.srun-trail` must flip together: with the panel up the inline trail
   is pure duplication, and with it hidden the trail is the only orientation
   left. A container query cannot READ a custom property — `@container
   (min-width: var(--x))` is a parse error that drops the whole block — but it
   CAN set one, and custom properties inherit straight through scoped-CSS
   boundaries. So both components just read the answer. */
/* Narrow (a phone): the panel is not hidden, it sits under the card, so the
   plan's steps can still be seen, switched and discarded by tap. */
.session-runner__stage--paneled {
  --focus-trail-panel: flex;
  --focus-trail-inline: block;
  flex-direction: column;
}

.session-runner__stage--paneled :deep(.ctx-trail) {
  order: 2;
  flex: 0 1 auto;
  width: 100%;
  max-height: 40%;
  border-inline-end: 0;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

/* 440px, NOT the ~620 this started at. Two reasons: the panel became a plain
   text list (170px floor) instead of a 248px deck of cards, and a default
   Focus widget cell is only ~608px on a 1280px screen — a 620 gate hid the
   panel in the exact place it most needs to appear, missing by 12px. Keep a
   wide margin here; a marginal threshold fails silently. */
@container (min-width: 440px) {
  .session-runner__stage--paneled {
    --focus-trail-panel: flex;
    --focus-trail-inline: none;
    flex-direction: row;
  }

  .session-runner__stage--paneled :deep(.ctx-trail) {
    order: 0;
    flex: 0 0 var(--ctx-trail-width);
    width: var(--ctx-trail-width);
    max-height: none;
    border-top: 0;
    border-inline-end: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  }

  /* Gutter between the card's outline and the panel's rule. Inside
     the query so the narrow, un-paneled case keeps the full width. */
  .session-runner__stage--paneled .session-runner__main {
    padding-inline: 16px;
  }
}

.session-runner__main {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  overflow-y: auto;
}

.session-runner__pick {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 12px;
  width: 100%;
  padding: 24px;
  text-align: center;
}

.session-runner__pick-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
}

.session-runner__pick-hint {
  margin: 0;
  font-size: 0.95rem;
  max-width: 28rem;
}

/* The stack pop. Decompose pushes a card in below the current one and resolve
   pops it back off, so the leaving card lifts UP and out (back under its
   parent) and the arriving one settles down into the vacated place. `out-in`
   keeps them from overlapping — you see one card at a time, like a real deck.
   These class names land on RunCard's root, which carries this
   file's scope id as the child component root. */
.focus-pop-enter-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.focus-pop-leave-active {
  transition: opacity 0.14s ease, transform 0.14s ease;
}

.focus-pop-enter-from {
  opacity: 0;
  transform: translateY(-10px) scale(0.985);
}

.focus-pop-leave-to {
  opacity: 0;
  transform: translateY(-16px) scale(0.97);
}

@media (prefers-reduced-motion: reduce) {
  .focus-pop-enter-active,
  .focus-pop-leave-active {
    transition: none;
  }
}

/* The board sits above the routines in the picker: as tall as its columns, not the screen. */
.session-runner__pick :deep(.ctx-board) {
  flex: 0 0 auto;
}

.focus-routines {
  width: 100%;
  max-width: 560px;
  margin-top: 24px;
  text-align: start;
}

.focus-routines__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.focus-routines__title {
  margin: 0;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.focus-routines__open {
  display: flex;
  width: 100%;
  margin-top: 8px;
  flex-direction: column;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 48px;
  justify-content: center;
  padding: 6px 4px;
  border: 0;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  background: none;
  color: inherit;
  text-align: start;
  cursor: pointer;
}

.focus-routines__name {
  font-size: 0.95rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.focus-routines__meta {
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.composer-sources {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
}

.composer-sources__label {
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.composer-hint {
  margin: 8px 2px 0;
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}




/* Container query, not media query: the runner lives both full-route and in a
   dashboard widget cell, so "narrow" means MY box, not the screen. The nearest
   container is the widget shell body or the standalone route shell. 560px ≈
   rail (268px) + minimum usable card; below it the rail stacks on top.
   Stack view never matches: the board's answer to "narrow" is shrink-and-scroll
   its columns, not stack vertically. */
@container (max-width: 560px) {
  .session-runner__stage--railed {
    flex-direction: column;
  }
}

/* Mobile-first: comfortable tap targets for the bar on phones. */
@media (max-width: 600px) {
  .session-runner__bar-back,
  .session-runner__bar-action {
    min-height: 40px;
    min-width: 40px;
  }
}
</style>
