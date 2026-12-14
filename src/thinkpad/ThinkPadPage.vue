<script setup>
import PadAnswer from "./components/PadAnswer.vue";
import { toRef, ref, watch, nextTick, computed, onBeforeUnmount } from "vue";
import { useDisplay } from "vuetify";
import { storeToRefs } from "pinia";
import { useRoute, useRouter } from "vue-router";
import ThinkPadPanel from "./components/ThinkPadPanel.vue";
import DraftPhaseBar from "./components/DraftPhaseBar.vue";
import RevisionHistoryDrawer from "./components/RevisionHistoryDrawer.vue";
import MoveMargin from "./components/MoveMargin.vue";
import MoveSheet from "./components/MoveSheet.vue";
import { moveCardsAt, removeMove } from "./domain/moveCards";
import SelectionBar from "./components/SelectionBar.vue";
import SynthesisPicks from "./components/SynthesisPicks.vue";
import { isShippedMove } from "./domain/tagShortcuts";
import PipeSteps from "../views/PipeSteps.vue";
import RoutinePickerSheet from "./components/RoutinePickerSheet.vue";
import { useRunbook } from "../runbook/useRunbook";
import { callableRoutines, givenFirst } from "../runbook/callable";
import LinkDialogs from "./dialogs/LinkDialogs.vue";
import SendSheet from "../shelf/SendSheet.vue";
import { useWorkflowSlot } from "./composables/useWorkflowSlot";
import DocumentPickerDialog from "./dialogs/DocumentPickerDialog.vue";
import PadActionsMenu from "./components/PadActionsMenu.vue";
import { useLongPress } from "./composables/useLongPress";
import OpenItemsDialog from "./dialogs/OpenItemsDialog.vue";
import { usePadStore } from "./store/padStore";
import { useSessionUi } from "./composables/useSessionUi";
import { useThinkPadSurface } from "./composables/useThinkPadSurface";
import { useThinkPadWelcome } from "./composables/useThinkPadWelcome";
import { useThinkPadReflect } from "./composables/useThinkPadReflect";
import { useFocusHandoff } from "./composables/useFocusHandoff";

// US-Letter sheet at 96dpi; expand widens the sheet while keeping it centered.
const THINKPAD_PAGE_WIDTH = 816;
const THINKPAD_PAGE_MAX_HEIGHT = 1056;
const THINKPAD_EXPANDED_MAX_WIDTH = 1160;

const surface = useThinkPadSurface();
const sessionUi = useSessionUi();
// Phones: the welcome is a document list with a + button; the question is
// asked in a dialog instead of a full-screen prompt (Revision 33).
const { smAndDown, mdAndUp } = useDisplay();
const padStore = usePadStore();
const { currentPad: currentContext, isLoaded: padStoreIsLoaded, isDraftFrozen, currentPadId } = storeToRefs(padStore);

// Deep link from the workspace's open loops (Phase 4): ?pad=…&thread=… lands on
// that exact place, then the query is dropped so a reload does not repeat it.
const route = useRoute();
const router = useRouter();
watch(
  [() => route.query.pad, padStoreIsLoaded],
  ([padId, loaded]) => {
    if (!loaded || typeof padId !== "string" || !padId) return;
    if (padStore.setActivePad(padId)) {
      const thread = route.query.thread;
      padStore.navigateToThread(typeof thread === "string" && thread ? thread : null);
    }
    const { pad: _p, thread: _t, ...rest } = route.query;
    router.replace({ name: "thinkpad", query: rest });
  },
  { immediate: true },
);

function handlePickerSelect(id) {
  surface.restoreResumableContext({ id });
  sessionUi.documentPickerOpen = false;
}

function handlePickerNew() {
  padStore.newBlankPad();
  sessionUi.documentPickerOpen = false;
}

const focusHandoff = useFocusHandoff({ surface, currentContext });

// Select in place (Revision 82). In Reflect, picked paragraphs are synthesized:
// Next opens a box where the first pick is, Insert puts the idea there for the
// next draft. While writing, picked paragraphs move up and down together.
// ✕ ends selecting with nothing made. A synthesis left half-written stays where
// it is, in progress, and is an open item (no Home row).
// After Next, the operation is chosen (queue 20261206-connect-as-insertion, Miguel: "any aggregate operation … should be
// in the same view"): Synthesize (the picks gathered under a broader idea) or Connect (a paragraph after the first pick
// that ties them, nothing moved). `choosing` is that step; ✕ there goes back to selecting.
const selectMode = ref(null); // { purpose: "synth" | "move", picked: [ids], choosing? }
const composingId = ref(null);
const inPlaceUndo = ref(null); // { text, undo }
const selectableUnits = computed(() => (selectMode.value ? padStore.unitsHere : []));
const selecting = computed(() => (selectMode.value ? { units: selectableUnits.value, picked: selectMode.value.picked } : null));
function enterSelect(purpose, first = null) {
  composingId.value = null;
  const unit = first && padStore.unitsHere.find((u) => u.id === first && !u.busy);
  selectMode.value = { purpose, picked: unit ? [unit.id] : [] };
}
function selectParagraphs({ ideaId }) {
  enterSelect(isDraftFrozen.value ? "synth" : "move", ideaId);
}
function toggleUnit(id) {
  const m = selectMode.value;
  if (!m) return;
  const picked = m.picked.includes(id) ? m.picked.filter((x) => x !== id) : [...m.picked, id];
  // Picks keep document order.
  const order = new Map(padStore.unitsHere.map((u, i) => [u.id, i]));
  selectMode.value = { ...m, choosing: false, picked: picked.sort((a, b) => order.get(a) - order.get(b)) };
}
function stopSelecting() { selectMode.value = null; }
// Leaving the level or the mode ends selecting; nothing was made.
watch([() => surface.surfaceHead, isDraftFrozen, () => currentContext.value?.id], () => { selectMode.value = null; composingId.value = null; });

const composing = computed(() => padStore.pendingSynthesesHere.find((s) => s.threadId === composingId.value && !s.staged) ?? null);
watch(composing, (c) => { if (!c && composingId.value) composingId.value = null; });
let draftTimer = null;
const draftPending = ref(null);
function onSynthDraft({ threadId, text }) {
  draftPending.value = { threadId, text };
  clearTimeout(draftTimer);
  draftTimer = setTimeout(flushDraft, 400);
}
function flushDraft() {
  clearTimeout(draftTimer);
  if (draftPending.value) padStore.setSynthesisDraft(draftPending.value);
  draftPending.value = null;
}
const composeText = computed(() => (draftPending.value?.threadId === composingId.value ? draftPending.value.text : composing.value?.draft ?? ""));
function nextAfterSelect() {
  const m = selectMode.value;
  if ((m?.picked ?? []).length < 2) return;
  selectMode.value = { ...m, choosing: true };
}
function startAggregate(connect) {
  const picked = selectMode.value?.picked ?? [];
  if (picked.length < 2) return;
  const id = padStore.startSynthesis({ ideaIds: picked, connect });
  selectMode.value = null;
  if (id) composingId.value = id;
}
function insertComposed() {
  const id = composingId.value;
  flushDraft();
  const s = composing.value;
  if (!id || !s) return;
  if (!padStore.insertSynthesis({ threadId: id, result: s.draft })) return;
  composingId.value = null;
  inPlaceUndo.value = {
    waitingFor: id,
    text: `${s.connect ? "Connected" : "Synthesized"} ${s.picks.length} paragraphs. It goes in with the next draft.`,
    undo: () => { padStore.unstageSynthesis({ threadId: id }); composingId.value = id; },
  };
}
// Once the next draft takes the synthesis in, there is nothing left to undo here.
watch(() => padStore.pendingSynthesesHere, (pending) => {
  const id = inPlaceUndo.value?.waitingFor;
  if (id && !pending.some((p) => p.threadId === id && p.staged)) inPlaceUndo.value = null;
});
function closeComposer() {
  const id = composingId.value;
  flushDraft();
  composingId.value = null;
  // Started by mistake, nothing written: nothing is kept. Otherwise it stays, in progress.
  if (id && !(padStore.pendingSynthesesHere.find((s) => s.threadId === id)?.draft ?? "").trim()) {
    padStore.discardSynthesis({ threadId: id });
  }
}
function onSynthAction({ kind, threadId }) {
  flushDraft();
  if (kind === "compose") { selectMode.value = null; composingId.value = threadId; return; }
  if (kind === "unstage") { padStore.unstageSynthesis({ threadId }); composingId.value = threadId; return; }
  if (kind === "thread") { composingId.value = null; padStore.navigateToThread(threadId); return; }
  if (kind === "aside") {
    composingId.value = null;
    padStore.setAsideThread({ threadId });
    inPlaceUndo.value = {
      text: "Synthesis set aside. Its writing is kept.",
      undo: () => padStore.bringBackThread({ threadId }),
    };
  }
}
function moveSelected(dir) {
  const m = selectMode.value;
  if (!m?.picked.length) return;
  padStore.moveUnits({ padLocator: surface.surfaceHead, ideaIds: m.picked, dir });
}
const selectionBar = computed(() => {
  if (composingId.value && composing.value) {
    return {
      label: composing.value.connect ? "Connection" : "Synthesis", close: `Close; what is written stays in progress`,
      actions: [{ key: "insert", label: "Insert", primary: true, disabled: !(composeText.value ?? "").trim() }],
    };
  }
  const m = selectMode.value;
  if (!m) return null;
  const n = m.picked.length;
  const label = n ? `${n} selected` : "Select paragraphs";
  if (m.purpose === "move") {
    const units = selectableUnits.value;
    const idx = m.picked.map((id) => units.findIndex((u) => u.id === id));
    const together = idx.every((v, k) => k === 0 || v === idx[k - 1] + 1);
    return {
      label, close: "Stop selecting",
      actions: [
        { key: "up", label: "Move up", icon: "mdi-arrow-up", disabled: !n || (together && idx[0] === 0) },
        { key: "down", label: "Move down", icon: "mdi-arrow-down", disabled: !n || (together && idx[idx.length - 1] === units.length - 1) },
      ],
    };
  }
  if (m.choosing) {
    return {
      label: `${n} selected`, close: "Back to selecting",
      actions: [
        { key: "connect", label: "Connect", icon: "mdi-link-variant", text: true },
        { key: "synthesize", label: "Synthesize", primary: true },
      ],
    };
  }
  return { label, close: "Stop selecting", actions: [{ key: "next", label: "Next", primary: true, disabled: n < 2 }] };
});
function onBarAction(key) {
  if (key === "next") nextAfterSelect();
  else if (key === "synthesize" || key === "connect") startAggregate(key === "connect");
  else if (key === "insert") insertComposed();
  else if (key === "up" || key === "down") moveSelected(key);
}
function onBarClose() {
  if (composingId.value) closeComposer();
  else if (selectMode.value?.choosing) selectMode.value = { ...selectMode.value, choosing: false };
  else stopSelecting();
}
// Ungroup an idea's evidence (Revision 81): the paragraphs stay; Undo puts the group back.
const ungrouped = ref(null);
function ungroupIdea({ ideaId, padLocator }) {
  const evidence = padStore.viewPad?.groups?.[ideaId] ?? [];
  if (!evidence.length) return;
  padStore.setIdeaGroup({ padLocator, ideaId, evidence: [] });
  ungrouped.value = { ideaId, padLocator, evidence };
}
function undoUngroup() {
  const u = ungrouped.value;
  if (u) padStore.setIdeaGroup(u);
  ungrouped.value = null;
}

// A routine in a thread runs as a pipe, one step at a time (Revision 79); "Text" shows the thread's text, where the answers live.
const routineAsText = ref(false);
watch(() => surface.surfaceHead, () => { routineAsText.value = false; });
const routinePipe = computed(() => (padStore.routineHere?.pipe?.matched ? padStore.routineHere.pipe : null));
// A routine is a function: it has an output only once its last step has given one.
const pipeUnfinished = computed(() => !!routinePipe.value && !routinePipe.value.finished);
const routineViewOn = computed(() => !!routinePipe.value && !isDraftFrozen.value && !padStore.isDraftHistoryView);
const showRoutineView = computed(() => routineViewOn.value && !routineAsText.value);

// An empty thread offers a routine to work the passage through (Revision 79): the ones ThinkPad has kept run in one
// tap, and any other is chosen from whichever tool keeps routines. It goes away once there is writing or a routine.
const keptRoutines = computed(() => padStore.moves);
// What a step can call from the library: the stored routines and the shipped ones that are writing from start to finish.
const runbook = useRunbook();
const callable = computed(() => callableRoutines(runbook.ready ? runbook.data : { routines: {}, runs: {} }));
// A step's call (PipeSteps). Break it down's lines, when kept as how the step's verb is done, are kept as a routine once
// the thread that works them has opened; Undo takes the routine back and leaves the thread.
function onStepCall({ keep = null, ...call }) {
  const frame = padStore.callFromStep(call);
  if (!frame || !keep) return;
  const kept = runbook.keepVerb(keep);
  if (kept?.ok) inPlaceUndo.value = { text: kept.said, undo: () => runbook.undoLast() };
}
const showRoutineOffer = computed(() => (
  !surface.isAtRoot && !padStore.routineHere && !padStore.isSynthesisSurface && !isDraftFrozen.value && !padStore.isDraftHistoryView
  && !(padStore.viewPad?.text ?? "").trim() && (keptRoutines.value.length > 0 || workflowSlot.canUseWorkflow.value)
));

// A routine run in line (Miguel, 2026-12-06): from the + beside the line being written (its output lands after that
// paragraph) or on a selected passage (its output resolves onto the passage). Every routine that is writing only.
// The sheet asks which; closing it starts nothing. Choosing one opens its thread, ended as any thread is.
const routineAsk = ref(null); // { insert: true, at } | { span }
const routineAskOpen = computed({
  get: () => !!routineAsk.value,
  set: (v) => { if (!v) routineAsk.value = null; },
});
function onInsertAt({ at }) {
  routineAsk.value = { insert: true, at };
}
function onRoutineSpan(span) {
  routineAsk.value = { span };
}
function onRoutinePicked(r) {
  const ask = routineAsk.value;
  routineAsk.value = null;
  if (!ask || !r?.steps?.length) return;
  const parentThreadId = padStore.surfaceHead;
  // At a point a routine is given nothing, so one that works on what it is given first asks for it.
  if (ask.insert) padStore.drillIntoSpan({ parentThreadId, title: r.label, insert: true, at: ask.at, steps: givenFirst(r.steps) });
  else padStore.drillIntoSpan({ parentThreadId, ...ask.span, steps: r.steps });
}

// In Reflect, the moves of this level show as comment-style cards: beside the
// page on desktop, in a bottom sheet on phones (which have no margin).
const MOVE_MARGIN_WIDTH = 280;
const moveCardsOn = computed(() => isDraftFrozen.value && !padStore.isDraftHistoryView);
const moveCards = computed(() => (
  moveCardsOn.value ? moveCardsAt(currentContext.value, surface.surfaceHead) : []
).filter((c) => c.threadId == null || c.threadId !== padStore.removingMove?.threadId));
// Moves set aside fold into one group after the cards (queue close-out-moves); the rest are the cards.
const listedMoveCards = computed(() => moveCards.value.filter((c) => !c.setAside));
const asideMoveCards = computed(() => moveCards.value.filter((c) => c.setAside));
const ASIDE_SHEET = "__aside"; // MoveSheet opens on the set-aside group alone
const showMoveMargin = computed(() => mdAndUp.value && moveCards.value.length > 0);
// The selected card, and a move just made (its result field takes the cursor).
const activeMoveId = ref(null);
const freshMoveId = ref(null);
watch(() => surface.surfaceHead, () => { activeMoveId.value = null; freshMoveId.value = null; });
watch(moveCardsOn, (on) => { if (!on) { activeMoveId.value = null; freshMoveId.value = null; } });
// The selected card's passage is lit in the text.
const activeMoveCss = computed(() => (activeMoveId.value && moveCardsOn.value
  ? `.thinkpad-page .thinkpad-editor .ProseMirror [data-annotation-id="${CSS.escape(activeMoveId.value)}"] { background: rgba(var(--v-theme-warning), 0.38) !important; border-bottom-color: rgb(var(--v-theme-warning)) !important; }`
  : ""));

// Picking a tag in Reflect makes the move and stays on the page, with its card
// selected. "Thread" (no tag) still opens the thread's own page.
// A tag that has a routine is a move (Revision 79): one tap opens the thread with the routine already in it.
function onDrillSpan(payload) {
  const move = payload?.move ?? (payload?.tag && padStore.tagShortcuts?.[payload.tag] ? payload.tag : null);
  if (move) {
    const { move: _move, ...span } = payload;
    const made = surface.handleDrillIntoSpan(span);
    if (made) padStore.applyMove({ id: move, threadId: made.id });
    return;
  }
  if (!payload?.tag || !moveCardsOn.value) { surface.handleDrillIntoSpan(payload); return; }
  const frame = surface.handleDrillIntoSpan({ ...payload, stay: true });
  const id = frame?.parentAnchor?.annotationId ?? null;
  activeMoveId.value = id;
  freshMoveId.value = id;
}

// Tapping a passage that has a move selects its card; the menus still jump in.
function onReopenDrill({ threadId, annotationId, fromPassage } = {}) {
  if (fromPassage && moveCardsOn.value && annotationId) {
    freshMoveId.value = null;
    activeMoveId.value = annotationId;
    return;
  }
  if (threadId) surface.navigateToThread(threadId);
}

const openMoveCount = computed(() => moveCards.value.filter((c) => c.status !== "resolved" && !c.setAside).length);

// Phones: one way into the sheet that does not depend on tapping a passage
// (some moves have none to tap: an item moved up, a synthesis).
function openMoveSheet() {
  const first = listedMoveCards.value.find((c) => c.status !== "resolved") ?? listedMoveCards.value[0];
  freshMoveId.value = null;
  activeMoveId.value = first?.id ?? (asideMoveCards.value.length ? ASIDE_SHEET : null);
}

// Set the thread on screen aside and step back out of it.
function setAsideCurrentThread() {
  const threadId = surface.surfaceHead;
  if (!threadId) return;
  padStore.setAsideThread({ threadId });
  surface.handleAscend();
  surface.leftOpen = { status: "aside", title: surface.surfaceTitle, threadId: null, undo: threadId };
}
/** Undo of Set aside: the thread comes back, and the notice goes. */
function undoSetAside() {
  const threadId = surface.leftOpen?.undo;
  surface.leftOpen = null;
  if (threadId) padStore.bringBackThread({ threadId });
}

function onAnswerMove({ threadId, result }) {
  padStore.answerMove({ padLocator: surface.surfaceHead, threadId, result });
  freshMoveId.value = null;
  if (smAndDown.value) activeMoveId.value = null;
}

// The thread on screen can be removed when it was opened on a passage and is not resolved.
const canRemoveCurrent = computed(() => {
  const pad = currentContext.value;
  const threadId = surface.surfaceHead;
  return !!pad && !!threadId && removeMove(pad, { threadId }, { now: "" }) !== pad;
});

// Inside a thread that was set aside: say so, with the way to bring it back.
const currentSetAside = computed(() => {
  const anchor = surface.currentAnchor;
  if (!anchor) return false;
  const doc = anchor.padLocator == null
    ? currentContext.value?.doc
    : surface.threadPath.find((t) => t.id === anchor.padLocator)?.doc;
  return (doc?.annotations ?? []).find((a) => a.id === anchor.annotationId)?.disposition?.kind === "parked";
});

// A routine thread's last step passed: its answer is the result, resolved as the bar's Resolve would.
function onRoutineResolve() {
  nextTick(() => { if (surface.canResolve && !pipeUnfinished.value) surface.handleResolve(); });
}

// Set aside from its card: the card folds into the set-aside group. On a phone the sheet goes on to the next move,
// or shows the group when none is left, so it is clear where the move went.
function onSetAsideMove(threadId) {
  const at = listedMoveCards.value.findIndex((c) => c.threadId === threadId);
  padStore.setAsideThread({ threadId });
  if (!smAndDown.value || activeMoveId.value == null) return;
  const rest = listedMoveCards.value;
  activeMoveId.value = rest[Math.min(Math.max(at, 0), rest.length - 1)]?.id ?? ASIDE_SHEET;
}

// Bring back from the set-aside group: on a phone the sheet shows the move that came back.
function onBringBackMove(threadId) {
  padStore.bringBackThread({ threadId });
  if (smAndDown.value && activeMoveId.value != null) {
    activeMoveId.value = listedMoveCards.value.find((c) => c.threadId === threadId)?.id ?? activeMoveId.value;
  }
}

// Remove a move with Undo (queue close-out-moves): its card goes now; the removal is made when the notice closes.
const removedMove = ref({ open: false, hadWork: false });
function onRemoveMove(threadId) {
  if (!padStore.startRemoveMove({ threadId })) return;
  removedMove.value = { open: true, hadWork: !!padStore.removingMove?.hadWork };
  activeMoveId.value = null;
  freshMoveId.value = null;
}
/** Remove the thread on screen, from its ⋯: step back out of it first. */
function removeCurrentThread() {
  const threadId = surface.surfaceHead;
  if (!threadId) return;
  surface.handleAscend();
  onRemoveMove(threadId);
}
function onRemovedNotice(open) {
  if (open) return;
  removedMove.value = { ...removedMove.value, open: false };
  padStore.finishRemoveMove();
}
function undoRemoveMove() {
  removedMove.value = { ...removedMove.value, open: false };
  padStore.undoRemoveMove();
}
const moveMarginWidth = `${MOVE_MARGIN_WIDTH}px`;
const welcome = useThinkPadWelcome({ thinkPad: surface, sessionUi, isDraftFrozen });
const reflect = useThinkPadReflect({
  surface,
  sessionUi,
  isBlankPad: toRef(welcome, "isBlankPad"),
  dismissed: toRef(welcome, "dismissed"),
  peekOpen: toRef(surface, "peekOpen"),
});

// Focus the question field whenever the blank-pad prompt appears (cold start or
// returning to a fresh pad) so the user can answer without reaching for the mouse.
const questionInputRef = ref(null);
watch(
  () => welcome.showQuestionPrompt,
  (show) => {
    if (show) nextTick(() => questionInputRef.value?.focus());
  },
  { immediate: true },
);

const pageWidth = `${THINKPAD_PAGE_WIDTH}px`;
const pageMaxHeight = `${THINKPAD_PAGE_MAX_HEIGHT}px`;
const expandedMaxWidth = `${THINKPAD_EXPANDED_MAX_WIDTH}px`;

const drillContextExpanded = ref(false);
const resolveFieldRef = ref(null);
// Links: the selection being linked, and the link whose sheet is open.
const linkPending = ref(null);
const sendText = ref("");
// The thread's source passage starts shortened each time a thread opens.
const quoteExpanded = ref(false);
watch(() => surface.surfaceHead, () => { quoteExpanded.value = false; });
const workflowSlot = useWorkflowSlot();
const tagLabel = (tag) => ({ question: "Doubt", expand: "Expand", converge: "Flag" })[tag] ?? tag;
const viewingLinkId = ref(null);

watch(
  () => surface.resolveDialog.open,
  (open) => {
    if (open) nextTick(() => resolveFieldRef.value?.focus?.());
  },
);

// The empty-page hint says what each kind of level is for.
// The empty page's placeholder: a word or two saying what goes here, never
// instructions (Revision 56). The quote above says what the thread is about.
const surfaceHint = computed(() => {
  if (surface.isAtRoot) return "Write…";
  if (surface.currentStance?.label === "Synthesis") return "The broader idea these share…";
  const tag = surface.currentAnchor?.tag;
  if (tag === "question") return "Your answer…";
  if (tag === "expand") return "Say more…";
  return "Write…";
});

// A few words of a passage, for notices.
function shortTitle(t) {
  const words = String(t ?? "").trim().split(/\s+/);
  return words.length > 6 ? `${words.slice(0, 6).join(" ")}…` : words.join(" ");
}

// Notices close on their own timer (see the template).
let leftOpenTimer = null;
watch(() => surface.leftOpen, (v) => {
  clearTimeout(leftOpenTimer);
  if (v) leftOpenTimer = setTimeout(() => { surface.leftOpen = null; }, 4000);
});
let draftReadyTimer = null;
watch(() => padStore.studyBeat, (v) => {
  clearTimeout(draftReadyTimer);
  if (v) draftReadyTimer = setTimeout(() => padStore.dismissStudyBeat(), 5000);
});
// Leaving a thread clears a notice about the level you just left.
watch(() => surface.surfaceHead, () => { if (surface.leftOpen && surface.leftOpen.threadId === surface.surfaceHead) surface.leftOpen = null; });

// New (the + button or the menu) may land on a blank pad you had already
// started writing in; asking again brings its welcome back, so cancelling the
// dialog leaves you on the list rather than on an empty page.
watch(
  () => sessionUi.newPadDialogOpen,
  (open) => {
    if (open && welcome.isBlankPad) welcome.dismissed = false;
  },
);

watch(
  () => surface.surfaceHead,
  () => { drillContextExpanded.value = false; },
);

// Quick actions on a pad's card: ⋯ or a long press opens Rename and Delete.
// Delete hides the card at once and offers Undo; the pad goes when the notice does.
const cardMenuFor = ref(null);
const cardPress = useLongPress((padId) => { cardMenuFor.value = padId; });
const deletedTitle = ref("");
function padTitle(padId) {
  const pad = padStore.pads.find((p) => p.id === padId);
  const title = (pad?.title || "").trim();
  if (title) return title;
  const words = (pad?.doc?.text ?? "").replace(/\s+/g, " ").trim();
  return words ? (words.length > 40 ? `${words.slice(0, 39).trimEnd()}…` : words) : "Untitled";
}
function deletePadWithUndo(padId) {
  deletedTitle.value = padTitle(padId);
  padStore.startDeletePad(padId);
}
function undoDeletePad() {
  padStore.undoDeletePad();
}
function onDeleteNotice(open) {
  if (!open) padStore.finishDeletePad();
}
// Leaving the page ends the Undo window: the delete goes through.
onBeforeUnmount(() => { padStore.finishDeletePad(); padStore.finishRemoveMove(); });

const renaming = ref({ padId: null, title: "" });
function startRename(padId) {
  const pad = padStore.pads.find((p) => p.id === padId);
  renaming.value = { padId, title: (pad?.title || "").trim() };
}
function saveRename() {
  const { padId, title } = renaming.value;
  if (padId && title.trim()) padStore.renamePad(padId, title);
  renaming.value = { padId: null, title: "" };
}
</script>

<template>
  <div class="thinkpad-page-layout fill-height d-flex flex-column min-h-0">
    <template v-if="currentContext">
      <div
        class="thinkpad-workspace d-flex flex-grow-1 min-h-0"
        :class="{ 'thinkpad-workspace--expanded': sessionUi.padExpanded }"
      >
        <div class="thinkpad-canvas flex-grow-1 min-h-0">
          <v-expand-transition mode="out-in">
            <div
              v-if="welcome.showRecentPanel || (smAndDown && welcome.showQuestionPrompt)"
              class="thinkpad-welcome"
            >
              <p v-if="welcome.recentItems.length" class="thinkpad-welcome__heading text-label-medium text-medium-emphasis">Pick up where you left off</p>
              <p v-else class="thinkpad-welcome__empty text-body-medium text-medium-emphasis">No think-pads yet. Tap + to start one.</p>
              <div class="thinkpad-welcome__grid">
                <div
                  v-for="item in welcome.recentItems"
                  :key="item.contextId"
                  class="thinkpad-doc-tile"
                >
                <button
                  type="button"
                  class="thinkpad-doc-card"
                  v-on="cardPress.handlers(item.contextId)"
                  @click="cardPress.consumeClick() || welcome.handleSelectRecent(item.contextId)"
                >
                  <span class="thinkpad-doc-card__page">
                    <span v-if="item.answer" class="thinkpad-doc-card__answer">
                      <span class="thinkpad-doc-card__answer-label text-label-medium">{{ item.answer.label }}</span>
                      <span class="thinkpad-doc-card__answer-text">{{ item.answer.text }}</span>
                    </span>
                    <span v-if="item.previewText" class="thinkpad-doc-card__preview">{{ item.previewText }}</span>
                    <span v-else class="thinkpad-doc-card__preview thinkpad-doc-card__preview--empty">Empty document</span>
                  </span>
                  <v-icon class="thinkpad-doc-card__icon" icon="mdi-file-document-outline" size="22" />
                  <span class="thinkpad-doc-card__caption">
                    <span class="thinkpad-doc-card__title text-body-medium">{{ item.title || 'Untitled' }}</span>
                    <span v-if="item.updatedAt" class="thinkpad-doc-card__date text-body-small text-medium-emphasis">
                      {{ welcome.formatRelativeTime(item.updatedAt) }}
                    </span>
                    <span v-if="item.whereLeft" class="thinkpad-doc-card__date text-body-small text-medium-emphasis">
                      In: {{ item.whereLeft }}
                    </span>
                    <!-- Phones: when and where on one line under the tile. -->
                    <span v-if="item.updatedAt || item.whereLeft" class="thinkpad-doc-card__meta text-body-small text-medium-emphasis">
                      {{ [item.updatedAt ? welcome.formatRelativeTime(item.updatedAt) : "", item.whereLeft ? `In: ${item.whereLeft}` : ""].filter(Boolean).join(" · ") }}
                    </span>
                  </span>
                </button>
                <PadActionsMenu
                  :open="cardMenuFor === item.contextId"
                  :title="item.title"
                  @update:open="(v) => { cardMenuFor = v ? item.contextId : null; }"
                  @rename="startRename(item.contextId)"
                  @delete="deletePadWithUndo(item.contextId)"
                />
                </div>
              </div>
            </div>
          </v-expand-transition>

          <div v-if="welcome.showQuestionPrompt" class="thinkpad-prompt">
            <template v-if="smAndDown">
              <!-- Phones: one + where the thumb is; it asks the question in a dialog. -->
              <v-btn
                class="thinkpad-new-fab"
                icon="mdi-plus"
                color="primary"
                size="large"
                variant="flat"
                aria-label="New think-pad"
                title="New think-pad"
                @click="sessionUi.newPadDialogOpen = true"
              />
              <v-dialog v-model="sessionUi.newPadDialogOpen" max-width="440">
                <v-card class="thinkpad-new-dialog">
                  <v-card-title class="text-title-medium pt-4 thinkpad-new-dialog__title">What question are you trying to answer?</v-card-title>
                  <v-card-text class="pb-1">
                    <form @submit.prevent="sessionUi.newPadDialogOpen = false; welcome.submitQuestion()">
                      <v-textarea
                        v-model="welcome.questionDraft"
                        placeholder="Your question"
                        aria-label="What question are you trying to answer?"
                        variant="outlined"
                        density="comfortable"
                        rows="1"
                        auto-grow
                        autofocus
                        hide-details
                        autocomplete="off"
                        @keydown.enter.exact.prevent="welcome.questionDraft.trim() && (sessionUi.newPadDialogOpen = false, welcome.submitQuestion())"
                      />
                    </form>
                  </v-card-text>
                  <v-card-actions class="px-4 pb-3">
                    <v-btn variant="text" @click="sessionUi.newPadDialogOpen = false; welcome.handleThinkPadFocus()">Just start writing</v-btn>
                    <v-spacer />
                    <v-btn
                      color="primary"
                      variant="flat"
                      :disabled="!welcome.questionDraft.trim()"
                      @click="sessionUi.newPadDialogOpen = false; welcome.submitQuestion()"
                    >Create</v-btn>
                  </v-card-actions>
                </v-card>
              </v-dialog>
            </template>
            <div v-else class="thinkpad-prompt__inner">
              <p class="thinkpad-prompt__eyebrow text-label-medium text-medium-emphasis">New think-pad</p>
              <h1 class="thinkpad-prompt__heading">What question are you trying to answer?</h1>
              <form class="thinkpad-prompt__form" @submit.prevent="welcome.submitQuestion">
                <input
                  ref="questionInputRef"
                  v-model="welcome.questionDraft"
                  type="text"
                  class="thinkpad-prompt__input"
                  placeholder="Type your question…"
                  aria-label="What question are you trying to answer?"
                  autocomplete="off"
                  autofocus
                />
                <button
                  type="submit"
                  class="thinkpad-prompt__submit"
                  :disabled="!welcome.questionDraft.trim()"
                  aria-label="Start writing"
                >
                  <v-icon icon="mdi-arrow-right" size="20" />
                </button>
              </form>
              <button type="button" class="thinkpad-prompt__skip" @click="welcome.handleThinkPadFocus">
                or just start writing
              </button>
            </div>
          </div>

          <div
            v-else
            class="thinkpad-page-col"
            :class="{ 'thinkpad-page-col--expanded': sessionUi.padExpanded, 'thinkpad-page-col--with-margin': showMoveMargin }"
          >
              <div
                v-if="!surface.isAtRoot"
                class="drill-bar"
                :class="{
                  'drill-bar--expanded': sessionUi.padExpanded,
                  'drill-bar--context-open': drillContextExpanded,
                }"
              >
                <v-btn class="drill-bar__back" icon="mdi-arrow-left" size="small" variant="text" title="Back" aria-label="Back" @click.stop="surface.handleAscend()" />
                <!-- In a routine thread the title is only a title (Revision 116): no path to open, no stance glyphs. -->
                <span v-if="showRoutineView" class="drill-bar__intent drill-bar__intent--plain">
                  <span class="drill-bar__intent-text">{{ surface.currentGoal }}</span>
                </span>
                <button
                  v-else
                  type="button"
                  class="drill-bar__intent"
                  :aria-expanded="drillContextExpanded"
                  :aria-label="`Show thread path — ${surface.currentGoal} (${surface.currentStance.label})`"
                  @click="drillContextExpanded = !drillContextExpanded"
                >
                  <v-icon
                    :icon="drillContextExpanded ? 'mdi-chevron-up' : 'mdi-chevron-down'"
                    size="16"
                    class="drill-bar__intent-chevron"
                  />
                  <span
                    v-if="surface.currentStance.symbol"
                    class="drill-bar__move-symbol"
                    aria-hidden="true"
                  >{{ surface.currentStance.symbol }}</span>
                  <v-icon
                    :icon="surface.currentStance.icon"
                    size="16"
                    class="drill-bar__stance-icon"
                    :title="surface.currentStance.label"
                  />
                  <!-- The thread is named by what it's about (its question or passage);
                       the stance is the icon beside it. -->
                  <span class="drill-bar__intent-text">{{ surface.currentStance.label === "Synthesis" ? "Synthesis" : surface.currentGoal }}</span>
                </button>

                <v-expand-transition>
                  <nav
                    v-if="drillContextExpanded && !showRoutineView"
                    class="drill-bar__thread"
                    aria-label="Thread path"
                    @click.stop
                  >
                    <button type="button" class="drill-crumb" @click="surface.jumpToSurface(0)">
                      <v-icon icon="mdi-home-outline" size="14" />
                      <span class="drill-crumb__label">{{ currentContext.title || 'Document' }}</span>
                        <span v-if="surface.openCountAt(null)" class="drill-crumb__open">· {{ surface.openCountAt(null) }} open</span>
                    </button>
                    <template v-for="(frame, i) in surface.threadPath" :key="frame.id">
                      <v-icon icon="mdi-chevron-right" size="13" class="drill-crumb__sep" />
                      <button
                        type="button"
                        class="drill-crumb"
                        :class="{ 'drill-crumb--current': i === surface.threadPath.length - 1 }"
                        :disabled="i === surface.threadPath.length - 1"
                        @click="surface.jumpToSurface(i + 1)"
                      >
                        <span class="drill-crumb__label">{{ frame.steps?.[0]?.title || 'Untitled' }}</span>
                        <span v-if="surface.openCountAt(frame.id)" class="drill-crumb__open">· {{ surface.openCountAt(frame.id) }} open</span>
                      </button>
                    </template>
                    <button
                      type="button"
                      class="drill-bar__peek"
                      @click="surface.peekOpen = true"
                    >
                      <v-icon icon="mdi-eye-outline" size="14" />
                      Peek parent
                    </button>
                    <!-- Tag this thread's passage. Works by tap, since touch has no
                         hover to reach the tag picker on the passage itself. -->
                    <div v-if="surface.currentAnchor" class="drill-bar__tags" role="group" aria-label="Tag this thread">
                      <button
                        v-for="t in surface.tagChoices"
                        :key="t.id"
                        type="button"
                        class="drill-bar__tag"
                        :class="{ 'drill-bar__tag--on': surface.currentAnchor.tag === t.id }"
                        :aria-pressed="surface.currentAnchor.tag === t.id"
                        @click="surface.setCurrentTag(t.id)"
                      >{{ t.glyph }} {{ t.label }}</button>
                    </div>
                  </nav>
                </v-expand-transition>

                <div class="drill-bar__actions" @click.stop>
                  <v-btn
                    v-if="currentSetAside"
                    size="small"
                    variant="outlined"
                    prepend-icon="mdi-tray-arrow-up"
                    title="This thread is set aside. Bring it back to your unfinished work."
                    @click="padStore.bringBackThread({ threadId: surface.surfaceHead })"
                  >Bring back</v-btn>
                  <v-btn
                    v-else
                    class="drill-bar__btn--squeeze"
                    size="small"
                    variant="text"
                    prepend-icon="mdi-tray-arrow-down"
                    title="Set aside: stop counting this thread as unfinished. Its writing is kept."
                    aria-label="Set aside"
                    @click="setAsideCurrentThread()"
                  >Set aside</v-btn>
                  <v-chip
                    v-if="focusHandoff.focusSummary.value"
                    size="small"
                    variant="outlined"
                    prepend-icon="mdi-history"
                    :title="focusHandoff.focusSummary.value.reflection || undefined"
                  >{{ focusHandoff.focusSummary.value.label }}</v-chip>
                  <v-menu location="bottom end" offset="4">
                    <template #activator="{ props: moreProps }">
                      <v-btn class="drill-bar__btn--squeeze" icon="mdi-dots-horizontal" size="small" variant="text" title="More" aria-label="More for this thread" v-bind="moreProps" />
                    </template>
                    <v-list density="compact" min-width="200">
                      <v-list-item v-if="focusHandoff.canFocus.value" prepend-icon="mdi-format-list-checks" title="Focus on this" @click="focusHandoff.focusOnThisMove()" />
                      <!-- Queue close-out-moves: a thread made by accident is removed from inside it too, with Undo. -->
                      <v-list-item v-if="canRemoveCurrent" prepend-icon="mdi-delete-outline" title="Remove this thread" @click="removeCurrentThread()" />
                    </v-list>
                  </v-menu>
                  <!-- The title sits on a wrapper: a disabled button gets no hover (D2). A routine thread resolves from its
                       last step instead (Revision 116). -->
                  <span v-if="!showRoutineView" :title="pipeUnfinished ? 'Finish the steps first: the last step gives what goes back.' : surface.canResolve ? undefined : 'Nothing to resolve yet. Write in this thread first.'">
                    <v-btn
                      size="small"
                      :color="surface.openItems.length ? 'warning' : 'primary'"
                      :variant="surface.openItems.length ? 'outlined' : 'flat'"
                      prepend-icon="mdi-arrow-up-bold-box-outline"
                      :disabled="!surface.canResolve || pipeUnfinished"
                      @click="surface.handleResolve()"
                    >
                      {{ surface.openItems.length ? `Resolve · ${surface.openItems.length} open` : "Resolve" }}
                    </v-btn>
                  </span>
                </div>
              </div>

              <div class="thinkpad-page-row">
              <div class="thinkpad-page-stack">
                <!-- Reading an earlier draft: say so, with the way back. -->
                <div v-if="padStore.isDraftHistoryView" class="draft-reading" role="status">
                  <v-icon icon="mdi-history" size="16" />
                  <span>Reading Draft {{ padStore.viewingDraftN + 1 }} · read-only</span>
                  <v-spacer />
                  <v-btn size="small" variant="text" color="primary" @click="padStore.exitDraftHistory()">Back to current</v-btn>
                </div>
                <!-- Where the pad landed (Revision 95): on the pad itself, not inside a thread. -->
                <PadAnswer v-if="!surface.surfaceHead && !padStore.isDraftHistoryView" />
                <SynthesisPicks
                  v-if="padStore.isSynthesisSurface && !padStore.isDraftHistoryView"
                  :picks="padStore.synthesisPicks"
                />
                <div
                  class="thinkpad-page"
                  :class="{ 'thinkpad-page--expanded': sessionUi.padExpanded }"
                  @pointerdown.capture="welcome.handleThinkPadFocus"
                >
                  <PipeSteps
                    v-if="showRoutineView"
                    class="thinkpad-page__panel"
                    :pipe="routinePipe"
                    @draft="(a) => padStore.setRoutineAnswer(a)"
                    @pass="(a) => padStore.passRoutineStep(a)"
                    :routines="callable"
                    @text="routineAsText = true"
                    @resolve="onRoutineResolve"
                    @call="onStepCall"
                    @open-call="(c) => padStore.navigateToThread(c.threadId)"
                  />
                  <ThinkPadPanel
                    v-else
                    :key="`${currentContext.id}:${surface.surfaceHead ?? 'root'}:${padStore.viewingDraftN ?? 'live'}`"
                    class="thinkpad-page__panel"
                    :think-pad="reflect.displayThinkPad"
                    :pad-locator="surface.surfaceHead"
                    :title="surface.surfaceTitle"
                    :hint="surfaceHint"
                    :active="true"
                    :expanded="sessionUi.padExpanded"
                    :highlight-step-id="reflect.peekedStepId"
                    :drill-threads="surface.drillThreads"
                    :candidate-spans="reflect.candidateSpans"
                    :staged-ideas="padStore.isDraftHistoryView ? [] : reflect.ideas"
                    :read-only="reflect.isDraftFrozen || padStore.isDraftHistoryView"
                    :reflect-mode="reflect.isDraftFrozen && !padStore.isDraftHistoryView"
                    :thread-menu="!moveCardsOn"
                    :moves="padStore.moves"
                    :can-insert="callable.length > 0"
                    @insert-at="onInsertAt"
                    @routine-span="onRoutineSpan"
                    :selecting="selecting"
                    :pending-syntheses="padStore.pendingSynthesesHere"
                    :connections="padStore.connectionsHere"
                    :composing="composingId"

                    @update:text="surface.handleThinkPadTextUpdate"
                    @update:title="surface.handleSurfaceTitleUpdate"
                    @extract-step="surface.handleExtractStep"
                    @drill-span="onDrillSpan"
                    @tag-span="surface.handleTagAnnotation"
                    @hide-span="surface.handleHideSpan"
                    @reveal-hidden="surface.handleRevealHidden"
                    @focus="welcome.handleThinkPadFocus"

                    @reopen-drill="onReopenDrill"
                    @reorder-block="({ fromIdx, toIdx, padLocator }) => padStore.reorderBlock({ padLocator, fromIdx, toIdx })"
                    @ungroup-idea="ungroupIdea"
                    @select-paragraphs="selectParagraphs"
                    @toggle-unit="toggleUnit"
                    @synth-draft="onSynthDraft"
                    @synth-action="onSynthAction"
                    @idea-peek="reflect.setPeekedStepId"
                    @link-span="(span) => { linkPending = span; }"
                    @source-span="(span) => padStore.markNeedsSource({ padLocator: surface.surfaceHead, ...span })"
                    @open-link="({ annotationId }) => { viewingLinkId = annotationId; }"
                    @send-span="({ selectedText }) => { sendText = selectedText; }"
                  >
                    <template v-if="!surface.isAtRoot" #title>
                      <!-- The passage this thread was opened on. Clamped to three lines so a
                           long passage leaves room to write; tap to read it all. -->
                      <blockquote
                        class="thinkpad-quote"
                        :class="{ 'thinkpad-quote--clamped': !quoteExpanded }"
                        role="button"
                        tabindex="0"
                        :aria-expanded="quoteExpanded"
                        :title="quoteExpanded ? 'Tap to shorten' : 'Tap to read the whole passage'"
                        @click="quoteExpanded = !quoteExpanded"
                        @keydown.enter.prevent="quoteExpanded = !quoteExpanded"
                      >{{ surface.surfaceTitle }}</blockquote>
                    </template>
                    <template #footer>
                      <DraftPhaseBar />
                    </template>
                    <template #bar-end>
                      <button
                        v-if="smAndDown && moveCards.length"
                        type="button"
                        class="thinkpad-bar-action"
                        title="Moves on this page"
                        @click="openMoveSheet"
                      >
                        <v-icon icon="mdi-comment-text-multiple-outline" size="14" />
                        <span>{{ openMoveCount ? `${openMoveCount} open` : "Moves" }}</span>
                      </button>
                      <!-- Select (Revisions 80-82; queue 20261206-connect-as-insertion): select paragraphs in place, then
                           Synthesize (the idea where the first one is) or Connect (a paragraph after it, nothing moved). -->
                      <button
                        v-if="isDraftFrozen && !padStore.isDraftHistoryView && !padStore.isSynthesisSurface"
                        type="button"
                        class="thinkpad-bar-action"
                        aria-label="Select paragraphs"
                        title="Select paragraphs, then Synthesize or Connect them"
                        :disabled="padStore.unitsHere.filter((u) => !u.busy).length < 2"
                        @click="enterSelect('synth')"
                      >
                        <v-icon icon="mdi-set-merge" size="14" />
                        <span>Select</span>
                      </button>
                      <!-- While writing, select paragraphs to move them together (Revision 82). -->
                      <button
                        v-if="!isDraftFrozen && !padStore.isDraftHistoryView && !showRoutineView && padStore.unitsHere.length >= 2"
                        type="button"
                        class="thinkpad-bar-action"
                        title="Select paragraphs to move them together"
                        @click="enterSelect('move')"
                      >
                        <v-icon icon="mdi-checkbox-multiple-marked-circle-outline" size="14" />
                        <span>Select</span>
                      </button>
                      <!-- A tag's shortcut (Revision 29): one tap writes its steps in. -->
                      <button
                        v-if="!surface.isAtRoot && !padStore.routineHere && !showRoutineOffer && surface.currentAnchor?.tag && padStore.tagShortcuts[surface.currentAnchor.tag] && !padStore.isDraftHistoryView"
                        type="button"
                        class="thinkpad-bar-action"
                        :title="`Use the ${tagLabel(surface.currentAnchor.tag)} shortcut: ${padStore.tagShortcuts[surface.currentAnchor.tag].label}`"
                        @click="padStore.applyTagShortcut({ tag: surface.currentAnchor.tag, threadId: surface.surfaceHead })"
                      >
                        <v-icon icon="mdi-lightning-bolt-outline" size="14" />
                        <span>{{ padStore.tagShortcuts[surface.currentAnchor.tag].label }}</span>
                      </button>
                      <!-- A declared shortcut can be taken off again. -->
                      <button
                        v-if="!surface.isAtRoot && surface.currentAnchor?.tag && padStore.tagShortcuts[surface.currentAnchor.tag] && !isShippedMove(padStore.tagShortcuts, surface.currentAnchor.tag) && !padStore.isDraftHistoryView"
                        type="button"
                        class="thinkpad-bar-action thinkpad-bar-action--quiet"
                        :title="`Remove the ${tagLabel(surface.currentAnchor.tag)} shortcut`"
                        :aria-label="`Remove the ${tagLabel(surface.currentAnchor.tag)} shortcut`"
                        @click="padStore.clearTagShortcut(surface.currentAnchor.tag)"
                      >
                        <v-icon icon="mdi-close" size="14" />
                      </button>
                      <!-- Offer the workflow just brought in as this tag's shortcut. -->
                      <button
                        v-if="!surface.isAtRoot && surface.currentAnchor?.tag && padStore.lastSlot?.threadId === surface.surfaceHead && padStore.tagShortcuts[surface.currentAnchor.tag]?.label !== padStore.lastSlot?.label"
                        type="button"
                        class="thinkpad-bar-action"
                        @click="padStore.declareTagShortcut(surface.currentAnchor.tag)"
                      >
                        <v-icon icon="mdi-pin-outline" size="14" />
                        <span>Make it the {{ tagLabel(surface.currentAnchor.tag) }} shortcut</span>
                      </button>
                      <!-- Slot a workflow into this thread: its steps come back as headings. -->
                      <button
                        v-if="!surface.isAtRoot && !showRoutineOffer && !padStore.isSynthesisSurface && !padStore.isDraftHistoryView && workflowSlot.canUseWorkflow.value"
                        type="button"
                        class="thinkpad-bar-action"
                        title="Use a routine here: choose kept steps, written into this thread"
                        @click="workflowSlot.useWorkflow({ threadId: surface.surfaceHead, title: surface.currentGoal })"
                      >
                        <v-icon icon="mdi-format-list-numbered" size="14" />
                        <span>Routine</span>
                      </button>
                      <!-- A routine thread read as text: the way back to its view. -->
                      <button
                        v-if="routineViewOn && routineAsText"
                        type="button"
                        class="thinkpad-bar-action"
                        title="Show this routine step by step"
                        @click="routineAsText = false"
                      >
                        <v-icon icon="mdi-format-list-numbered" size="14" />
                        <span>Steps</span>
                      </button>
                    </template>
                  </ThinkPadPanel>
                  <div v-if="showRoutineOffer" class="routine-offer" role="group" aria-label="Work it through with a routine">
                    <span class="routine-offer__lead">Or work it through with a routine</span>
                    <div class="routine-offer__choices">
                      <button
                        v-for="k in keptRoutines"
                        :key="k.id"
                        type="button"
                        class="thinkpad-bar-action"
                        @click="padStore.applyMove({ id: k.id, threadId: surface.surfaceHead })"
                      >{{ k.label }}</button>
                      <button
                        v-if="workflowSlot.canUseWorkflow.value"
                        type="button"
                        class="thinkpad-bar-action"
                        @click="workflowSlot.useWorkflow({ threadId: surface.surfaceHead, title: surface.currentGoal })"
                      >Choose a routine</button>
                    </div>
                  </div>
                </div>
              </div>
              <MoveMargin
                v-if="showMoveMargin"
                v-model:active-id="activeMoveId"
                :cards="listedMoveCards"
                :aside="asideMoveCards"
                :fresh-id="freshMoveId"
                @open="(threadId) => surface.navigateToThread(threadId)"
                @answer="onAnswerMove"
                @link="(span) => { linkPending = span; }"
                @remove="onRemoveMove"
        @set-aside="onSetAsideMove"
        @bring-back="onBringBackMove"
        @remove-source="(id) => { padStore.removeNeedsSource({ padLocator: surface.surfaceHead, id }); activeMoveId = null; }"
        @settle="(id) => { padStore.disposeOpenItem({ padLocator: surface.surfaceHead, id, kind: 'parked' }); activeMoveId = null; }"
              />
              </div>
          </div>
        </div>
      </div>

      <RevisionHistoryDrawer />

      <MoveSheet
        v-if="smAndDown"
        v-model:active-id="activeMoveId"
        :cards="listedMoveCards"
                :aside="asideMoveCards"
        :fresh-id="freshMoveId"
        @open="(threadId) => surface.navigateToThread(threadId)"
        @answer="onAnswerMove"
        @link="(span) => { linkPending = span; }"
        @remove="onRemoveMove"
        @set-aside="onSetAsideMove"
        @bring-back="onBringBackMove"
        @remove-source="(id) => { padStore.removeNeedsSource({ padLocator: surface.surfaceHead, id }); activeMoveId = null; }"
        @settle="(id) => { padStore.disposeOpenItem({ padLocator: surface.surfaceHead, id, kind: 'parked' }); activeMoveId = null; }"
      />
      <component :is="'style'" v-if="activeMoveCss">{{ activeMoveCss }}</component>

      <!-- A new draft just landed (Revision 34): say so briefly and point at the
           history, instead of the old before / after card. -->
      <v-snackbar
        :model-value="!!padStore.studyBeat && !padStore.isDraftHistoryView"
        :timeout="-1"
        location="bottom"
        content-class="ms-raised-notice"
        @update:model-value="(v) => { if (!v) padStore.dismissStudyBeat(); }"
      >
        <template v-if="padStore.studyBeat">Draft {{ padStore.studyBeat.n + 1 }} is ready.</template>
        <template #actions>
          <v-btn variant="text" color="primary" @click="padStore.dismissStudyBeat(); sessionUi.historyOpen = true">History</v-btn>
        </template>
      </v-snackbar>

      <!-- Notices sit just above the Write / Reflect bar, never over the thread
           strip (Back, Resolve). They close on their own timer, which a finger
           resting on them can't hold open. -->
      <v-snackbar
        :model-value="!!surface.leftOpen"
        :timeout="-1"
        location="bottom"
        content-class="ms-raised-notice"
        @update:model-value="(v) => { if (!v) surface.leftOpen = null; }"
      >
        <template v-if="surface.leftOpen?.status === 'removed'">Empty thread removed.</template>
        <template v-else-if="surface.leftOpen?.status === 'aside'">Set aside. Its writing is kept.</template>
        <template v-if="surface.leftOpen?.undo" #actions>
          <v-btn variant="text" color="primary" @click="undoSetAside">Undo</v-btn>
        </template>
      </v-snackbar>

      <v-snackbar :model-value="!!ungrouped" timeout="6000" location="bottom" class="thinkpad-snack-raised" @update:model-value="(v) => { if (!v) ungrouped = null; }">
        Ungrouped. The paragraphs stay where they are.
        <template #actions>
          <v-btn variant="text" color="primary" @click="undoUngroup">Undo</v-btn>
        </template>
      </v-snackbar>

      <v-snackbar :model-value="!!inPlaceUndo" timeout="6000" location="bottom" class="thinkpad-snack-raised" @update:model-value="(v) => { if (!v) inPlaceUndo = null; }">
        {{ inPlaceUndo?.text }}
        <template #actions>
          <v-btn variant="text" color="primary" @click="() => { inPlaceUndo?.undo(); inPlaceUndo = null; }">Undo</v-btn>
        </template>
      </v-snackbar>

      <RoutinePickerSheet
        v-model="routineAskOpen"
        :routines="callable"
        :heading="routineAsk?.insert ? 'Run a routine here' : 'Work this passage through a routine'"
        :note="routineAsk?.insert ? 'It opens as a thread. When you resolve it, its result is written after this paragraph.' : 'It opens as a thread. When you resolve it, its result takes the passage\'s place.'"
        @pick="onRoutinePicked"
      />
      <SelectionBar
        v-if="selectionBar"
        :label="selectionBar.label"
        :actions="selectionBar.actions"
        :close-label="selectionBar.close"
        @close="onBarClose"
        @action="onBarAction"
      />

      <SendSheet :text="sendText" from="thinkpad" @close="sendText = ''" />

      <LinkDialogs
        :pending="linkPending"
        :viewing-id="viewingLinkId"
        @close="linkPending = null; viewingLinkId = null"
      />

      <DocumentPickerDialog
        v-model="sessionUi.documentPickerOpen"
        :items="surface.padListItems"
        :active-id="currentPadId"
        @select="handlePickerSelect"
        @new="handlePickerNew"
        @delete="deletePadWithUndo"
        @rename="startRename"
      />

      <v-snackbar
        :model-value="!!padStore.deletingPadId"
        timeout="6000"
        location="bottom"
        class="thinkpad-snack-raised"
        @update:model-value="onDeleteNotice"
      >
        Deleted “{{ deletedTitle }}”.
        <template #actions>
          <v-btn variant="text" color="primary" @click="undoDeletePad">Undo</v-btn>
        </template>
      </v-snackbar>

      <v-snackbar
        :model-value="removedMove.open"
        :timeout="6000"
        class="thinkpad-snack-raised"
        @update:model-value="onRemovedNotice"
      >
        {{ removedMove.hadWork ? "Move removed, with what was written in it." : "Move removed." }}
        <template #actions>
          <v-btn variant="text" color="primary" @click="undoRemoveMove">Undo</v-btn>
        </template>
      </v-snackbar>

      <v-dialog
        :model-value="!!renaming.padId"
        max-width="440"
        @update:model-value="(v) => { if (!v) renaming = { padId: null, title: '' }; }"
      >
        <v-card>
          <v-card-title class="text-title-medium pt-4">Rename</v-card-title>
          <v-card-text class="pb-1">
            <form @submit.prevent="saveRename">
              <v-text-field
                v-model="renaming.title"
                aria-label="Pad title"
                placeholder="Title"
                variant="outlined"
                density="comfortable"
                autofocus
                hide-details
                autocomplete="off"
              />
            </form>
          </v-card-text>
          <v-card-actions class="px-4 pb-3">
            <v-spacer />
            <v-btn variant="text" @click="renaming = { padId: null, title: '' }">Cancel</v-btn>
            <v-btn color="primary" variant="flat" :disabled="!renaming.title.trim()" @click="saveRename">Save</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>

      <v-dialog v-model="surface.resolveDialog.open" max-width="520" scrim="rgba(0,0,0,0.35)">
        <v-card rounded="lg">
          <v-card-title class="px-6 pt-6 pb-1">Synthesize your takeaway</v-card-title>
          <v-card-text class="px-6 py-3">
            <p class="text-body-medium text-medium-emphasis mb-3">
              {{ surface.resolveMove?.prompt ?? "Given what you now see, what's your call?" }}
            </p>
            <v-textarea
              ref="resolveFieldRef"
              v-model="surface.resolveDialog.value"
              :label="surface.resolveMove?.resolutionPlaceholder ?? 'My call is…'"
              variant="outlined"
              rows="3"
              auto-grow
              hide-details
              @keydown.enter.exact.prevent="surface.confirmResolve()"
            />
          </v-card-text>
          <v-card-actions class="px-6 pb-5">
            <v-spacer />
            <v-btn variant="text" @click="surface.resolveDialog.open = false">Cancel</v-btn>
            <v-btn
              color="primary"
              variant="flat"
              :disabled="!surface.resolveDialog.value.trim()"
              @click="surface.confirmResolve()"
            >
              Resolve up
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>

      <OpenItemsDialog
        v-model="surface.gateOpen"
        :goal="surface.currentGoal"
        :items="surface.openItems"
        :decided="surface.decidedItems"
        :lift-targets="surface.liftTargets"
        :can-resolve="surface.canResolve"
        @dispose="surface.handleDisposeOpenItem"
        @clear="surface.handleClearDisposition"
        @go-to="surface.handleGoToOpenItem"
        @resolve="surface.handleResolve()"
      />

      <v-dialog v-model="surface.peekOpen" max-width="760">
        <v-card class="peek-card">
          <v-card-title class="text-title-medium d-flex align-center">
            <v-icon icon="mdi-eye-outline" size="18" class="me-2" />
            <span class="text-truncate">Parent · {{ surface.peekTitle }}</span>
            <v-spacer />
            <v-btn icon="mdi-close" variant="text" size="small" @click="surface.peekOpen = false" />
          </v-card-title>
          <v-card-text class="peek-card__body">
            <ThinkPadPanel
              v-if="surface.peekOpen"
              :key="`peek:${surface.peekHighlightStepId}`"
              :think-pad="surface.peekPad"
              :embedded="true"
              :active="false"
              :read-only="true"
              :highlight-step-id="surface.peekHighlightStepId"
            />
          </v-card-text>
        </v-card>
      </v-dialog>
    </template>

    <div v-else class="d-flex align-center justify-center fill-height">
      <v-progress-circular v-if="!padStoreIsLoaded" indeterminate color="primary" />
    </div>
  </div>
</template>

<style scoped>
/* The question wraps instead of being cut off on a phone. */
.thinkpad-new-dialog__title {
  white-space: normal;
  line-height: 1.35;
}

.thinkpad-page-layout {
  position: relative;
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}

.thinkpad-workspace {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  min-height: 0;
  /* Container-relative, not viewport-relative: the page renders full-route
     AND inside a dashboard widget cell, so the host decides the bounds. */
  max-height: 100%;
  overflow: hidden;
}

.thinkpad-canvas {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  align-items: stretch;
  overflow: hidden;
  min-height: 0;
  min-width: 0;
  padding: clamp(12px, 3vh, 40px) clamp(8px, 3vw, 40px);
  padding-block-end: clamp(96px, 12vh, 128px);
  gap: 16px;
}

/* Phones: the thread bar's own buttons get a comfortable tap height. */
@media (max-width: 600px) {
  .drill-bar__intent,
  .drill-crumb,
  .drill-bar__peek {
    min-height: 40px;
  }
}



.thinkpad-page {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  width: 100%;
  max-width: 100%;
  height: 100%;
  min-height: 0;
  min-width: 0;
  max-height: min(v-bind(pageMaxHeight), 100%);
}

/* The offer of a routine in an empty thread: under the page, within thumb reach. */
.routine-offer {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 20px 16px;
  border-top: var(--ms-border);
}

.routine-offer__lead {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.routine-offer__choices {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.thinkpad-page--expanded {
  max-height: min(v-bind(pageMaxHeight), 100%);
}

.thinkpad-page__panel {
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  min-height: 0;
  min-width: 0;
}

.thinkpad-page-stack {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  min-height: 0;
}

.thinkpad-quote {
  flex-shrink: 0;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  margin: 0;
  padding-inline-start: 0.85rem;
  border-inline-start: 3px solid rgba(var(--v-theme-primary), 0.5);
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-family: var(--font-sans);
  font-size: 1.15rem;
  font-style: italic;
  font-weight: 500;
  line-height: 1.4;
  white-space: normal;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.thinkpad-quote--clamped {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  overflow: hidden;
  cursor: pointer;
}

.drill-bar {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px 12px;
  padding: 8px 12px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 8px;
  background: rgba(var(--v-theme-surface), 0.65);
}

.drill-bar--expanded {
  width: 100%;
}

.drill-bar--context-open {
  padding-block-end: 10px;
}

.drill-bar__intent {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  flex: 1 1 auto;
  min-width: 0;
  padding: 2px 4px;
  margin: -2px -4px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgb(var(--v-theme-on-surface));
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.drill-bar__intent:hover {
  background: rgba(var(--v-theme-on-surface), 0.06);
}

.drill-bar__intent-chevron {
  flex-shrink: 0;
  margin-top: 2px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.drill-bar__move-symbol {
  flex-shrink: 0;
  margin-top: 1px;
  font-size: 0.85rem;
  line-height: 1.4;
  color: rgb(var(--v-theme-primary));
}

.thinkpad-bar-action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 28px;
  padding: 2px 10px;
  border: 1px solid rgba(var(--v-theme-primary), 0.45);
  border-radius: 999px;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font-size: 0.75rem;
  cursor: pointer;
}

.thinkpad-bar-action--quiet {
  min-width: 40px;
  justify-content: center;
  border-color: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

@media (max-width: 600px) {
  .thinkpad-bar-action { min-height: 40px; }
}

.drill-bar__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  width: 100%;
  margin-top: 4px;
}

.drill-bar__tag {
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 999px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.75);
  font-size: 0.8rem;
  cursor: pointer;
}

.drill-bar__tag--on {
  border-color: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.1);
}

.drill-bar__stance-icon {
  flex-shrink: 0;
  margin-top: 1px;
  color: rgb(var(--v-theme-primary));
}

.drill-bar__intent-text {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.4;
}

.drill-bar__thread {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px 4px;
  width: 100%;
  padding: 4px 0 0;
  border-top: 1px solid rgba(var(--v-border-color), calc(var(--v-border-opacity) * 0.6));
}

.drill-bar__peek {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-inline-start: auto;
  padding: 2px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font: inherit;
  font-size: 0.78rem;
  cursor: pointer;
}

.drill-bar__peek:hover {
  background: rgba(var(--v-theme-on-surface), 0.08);
  color: rgb(var(--v-theme-on-surface));
}

.drill-crumb {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: min(28ch, 100%);
  padding: 2px 6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.7);
  font: inherit;
  font-size: 0.78rem;
  cursor: pointer;
}

.drill-crumb:hover:not(:disabled) {
  background: rgba(var(--v-theme-on-surface), 0.08);
  color: rgb(var(--v-theme-on-surface));
}

.drill-crumb:disabled {
  cursor: default;
}

.drill-crumb--current {
  color: rgb(var(--v-theme-primary));
  font-weight: 600;
}

.drill-crumb__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drill-crumb__open {
  margin-left: 4px;
  color: rgb(var(--v-theme-warning));
  white-space: nowrap;
}

.drill-crumb__sep {
  color: rgba(var(--v-theme-on-surface), 0.3);
}

.drill-bar__actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 2px;
  margin-inline-start: auto;
}

.peek-card__body {
  max-height: 60vh;
  overflow: auto;
}

.thinkpad-page-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex: 1 1 auto;
  width: 100%;
  max-width: v-bind(pageWidth);
  margin-inline: auto;
  min-height: 0;
  min-width: 0;
  align-items: stretch;
}

.thinkpad-page-col--expanded {
  max-width: v-bind(expandedMaxWidth);
}

/* The move margin sits beside the page, so the column grows by its width. */
.thinkpad-page-col--with-margin {
  max-width: calc(v-bind(pageWidth) + v-bind(moveMarginWidth));
}

.thinkpad-page-col--expanded.thinkpad-page-col--with-margin {
  max-width: calc(v-bind(expandedMaxWidth) + v-bind(moveMarginWidth));
}

.thinkpad-page-row {
  display: flex;
  align-items: stretch;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  min-height: 0;
}

/* Blank-pad prompt — replaces the empty document with a single framing question. */
.thinkpad-prompt {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 0;
}

.thinkpad-prompt__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  width: 100%;
  max-width: 600px;
  padding: 24px;
  text-align: center;
}

.thinkpad-prompt__eyebrow {
  margin: 0;
}

.thinkpad-prompt__heading {
  margin: 0;
  font-family: var(--font-sans);
  font-size: clamp(1.6rem, 4vw, 2.3rem);
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: rgb(var(--v-theme-on-surface));
}

.thinkpad-prompt__form {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-top: 6px;
}

.thinkpad-prompt__input {
  flex: 1 1 auto;
  min-width: 0;
  padding: 12px 16px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 12px;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font-family: var(--font-sans);
  font-size: 1.05rem;
  outline: none;
  transition: border-color 0.13s ease, box-shadow 0.13s ease;
}

.thinkpad-prompt__input:focus {
  border-color: rgba(var(--v-theme-primary), 0.6);
  box-shadow: 0 0 0 3px rgba(var(--v-theme-primary), 0.12);
}

.thinkpad-prompt__input::placeholder {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.thinkpad-prompt__submit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 46px;
  height: 46px;
  border: 0;
  border-radius: 12px;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  cursor: pointer;
  transition: opacity 0.13s ease;
}

.thinkpad-prompt__submit:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.thinkpad-prompt__submit:not(:disabled):hover {
  opacity: 0.92;
}

.thinkpad-prompt__skip {
  padding: 4px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-family: var(--font-sans);
  font-size: 0.85rem;
  cursor: pointer;
  transition: color 0.13s ease, background-color 0.13s ease;
}

.thinkpad-prompt__skip:hover {
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.08);
}

.thinkpad-welcome {
  width: 100%;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.thinkpad-welcome__heading {
  margin: 0;
}

.thinkpad-welcome__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 10px;
}

/* Where an answered pad landed, at the top of its tile (Revision 95). */
.thinkpad-doc-card__answer {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 6px;
}
.thinkpad-doc-card__answer-label {
  color: rgb(var(--v-theme-primary));
}
.thinkpad-doc-card__answer-text {
  font-size: 0.875rem;
  line-height: 1.4;
  color: rgb(var(--v-theme-on-surface));
}

/* A tile: the card opens the pad; ⋯ in its bottom corner opens its quick actions. */
.thinkpad-doc-tile {
  position: relative;
  min-width: 0;
  display: flex;
}
.thinkpad-doc-tile > .thinkpad-doc-card {
  flex: 1 1 auto;
}
.thinkpad-doc-tile :deep(.pad-actions__btn) {
  position: absolute;
  right: 2px;
  bottom: 6px;
}

.thinkpad-doc-card {
  position: relative;
  /* A long press opens the quick actions, not the phone's text selection. */
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 10px;
  background: rgb(var(--v-theme-surface));
  cursor: pointer;
  text-align: left;
  min-width: 0;
  overflow: hidden;
  transition: background-color 0.13s ease, border-color 0.13s ease, box-shadow 0.13s ease;
}

.thinkpad-doc-card:hover {
  border-color: rgba(var(--v-theme-primary), 0.3);
}

.thinkpad-doc-card:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 1px;
}

.thinkpad-doc-card__page {
  display: block;
  height: 120px;
  padding: 12px 12px 0;
  background: rgb(var(--v-theme-surface-bright));
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  overflow: hidden;
}

.thinkpad-doc-card__preview {
  display: -webkit-box;
  -webkit-line-clamp: 6;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 0.72rem;
  line-height: 1.45;
  white-space: pre-wrap;
  color: rgb(var(--v-theme-on-surface-variant));
}

.thinkpad-doc-card__preview--empty {
  font-style: italic;
  opacity: 0.6;
}

.thinkpad-doc-card__caption {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 8px 40px 10px 12px;
}

.thinkpad-doc-card__title {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.thinkpad-doc-card__icon,
.thinkpad-doc-card__meta {
  display: none;
}

.thinkpad-doc-card__date {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}


/* Phones: the page fills the screen edge to edge under the one thin bar
   (Revision 32). A thread's bar keeps a small inset so it reads as a strip. */
@media (max-width: 600px) {
  .thinkpad-canvas {
    padding: 0;
  }
  /* "Pick up where you left off": two columns of page tiles (below). */
  .thinkpad-welcome {
    flex-shrink: 0;
    padding: 8px 8px 0;
    gap: 4px;
  }
  .thinkpad-welcome__heading,
  .thinkpad-welcome__empty {
    padding-inline: 8px;
  }
  .thinkpad-prompt {
    flex: 0 0 0;
  }
  .thinkpad-welcome__empty {
    margin: 16px 0 0;
  }
  .thinkpad-new-fab {
    position: fixed;
    right: 20px;
    bottom: calc(24px + env(safe-area-inset-bottom, 0px));
    z-index: 5;
  }
  /* Two columns of tiles, like a docs app: each tile is a mini page with the
     pad's first lines, captioned with its title and when / where. */
  .thinkpad-welcome__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    padding-inline: 8px;
  }
  /* With no big prompt below, the tiles can use the screen. */
  .thinkpad-welcome {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding-bottom: 96px; /* the last row clears the + button */
  }
  .thinkpad-welcome__grid .thinkpad-doc-card__page {
    height: 112px;
    padding: 10px 10px 0;
  }
  .thinkpad-welcome__grid .thinkpad-doc-card__preview {
    -webkit-line-clamp: 6;
    font-size: 0.68rem;
  }
  .thinkpad-welcome__grid .thinkpad-doc-card__caption {
    padding: 8px 38px 10px 10px;
    min-width: 0;
  }
  .thinkpad-welcome__grid .thinkpad-doc-card__date {
    display: none;
  }
  .thinkpad-welcome__grid .thinkpad-doc-card {
    padding: 0;
  }
  /* Titles get two lines on a narrow tile. */
  .thinkpad-welcome__grid .thinkpad-doc-card__title {
    white-space: normal;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    line-height: 1.3;
  }
  .thinkpad-welcome__grid .thinkpad-doc-card__meta {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .thinkpad-page-col {
    gap: 0;
  }
  /* A thread's strip is one line: its title, then Focus and Back as icons, then Resolve. */
  .drill-bar,
  .drill-bar--expanded {
    flex-wrap: nowrap;
    align-items: center;
    width: auto;
    margin: 4px 8px;
    padding: 2px 4px 2px 10px;
  }
  /* Opened, the path goes under the strip on rows of its own; Set aside and Resolve stay on the screen. */
  .drill-bar--context-open {
    flex-wrap: wrap;
    row-gap: 0;
  }
  .drill-bar--context-open .drill-bar__intent {
    flex: 1 1 0;
  }
  .drill-bar--context-open .drill-bar__thread {
    order: 1;
    flex: 1 1 100%;
    min-width: 0;
    padding-block: 4px 6px;
  }
  .drill-bar--context-open .drill-crumb {
    min-width: 0;
    max-width: 100%;
  }
  .drill-bar__intent {
    min-height: 40px;
    align-items: center;
  }
  .drill-bar__intent-text {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .drill-bar__actions :deep(.drill-bar__btn--squeeze) {
    min-width: 40px;
    padding: 0 8px;
  }
  .drill-bar__actions :deep(.drill-bar__btn--squeeze .v-btn__content) {
    display: none;
  }
  .drill-bar__actions :deep(.drill-bar__btn--squeeze .v-btn__prepend) {
    margin-inline: 0;
  }
}

/* Notices (teleported, so global): lifted above the Write / Reflect bar on phones. */
@media (max-width: 600px) {
  :global(.ms-raised-notice) {
    margin-bottom: calc(112px + env(safe-area-inset-bottom, 0px)) !important; /* above the bar and the page turner */
  }
}

/* Phones: bar actions stay on one line and keep to their own width. */
@media (max-width: 600px) {
  .thinkpad-bar-action {
    white-space: nowrap;
    padding: 0 10px;
    min-height: 36px;
    flex-shrink: 0;
  }
}

/* Dialog titles wrap instead of being cut off on a phone. */
:global(.v-dialog .v-card-title) {
  white-space: normal;
  overflow-wrap: anywhere;
}

.draft-reading {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  min-height: 40px;
  padding: 0 4px 0 12px;
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), 0.8);
  background: rgba(var(--v-theme-primary), 0.1);
  border-bottom: 1px solid rgba(var(--v-theme-primary), 0.25);
}
</style>

<style>
/* Undo notices sit above the Reflect pill, so Next Draft stays in reach (Revision 82). */
.v-snackbar.thinkpad-snack-raised .v-snackbar__wrapper { margin-bottom: 76px; }
</style>
