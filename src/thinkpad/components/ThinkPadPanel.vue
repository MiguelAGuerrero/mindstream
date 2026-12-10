<script>
// Shared by every panel instance: the last page read at each level (Revision 35).
const lastPageByLevel = new Map();
</script>

<script setup>
import { ref, watch, nextTick, computed, onBeforeUnmount, onMounted, inject } from "vue";
import { linesFromRects, pageBreaks } from "../utils/pageBreaks";
import { onClickOutside } from "@vueuse/core";
import { useDisplay } from "vuetify";
import { EditorContent, useEditor } from "@tiptap/vue-3";
import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import HardBreak from "@tiptap/extension-hard-break";
import History from "@tiptap/extension-history";
import Placeholder from "@tiptap/extension-placeholder";
import UniqueID from "@tiptap/extension-unique-id";
import { textToDocJSON, docJSONToText, docJSONToNodes, posToChar, charToPos, textToInlineJSON } from "../editor/thinkPadDoc";
import { ThinkPadHighlights } from "../editor/thinkPadHighlightExtension";
import { tapPick, snapPick, nudgePick, isWholeBlock, wordsOf } from "../domain/spanPick";
import { ThinkPadBlockActions } from "../editor/thinkPadBlockActionsExtension";
import { ThinkPadOutline } from "../editor/thinkPadOutlineExtension";
import { ThinkPadInPlace } from "../editor/thinkPadInPlaceExtension";
import { IosReturn } from "../editor/iosReturn";
import { outlineOf } from "../domain/outline";
import { computeBlockActionStates, computeGutterRows } from "../domain/blockActions";
import { readDocIdeas } from "../domain/ideas";
import IdeaGutter from "./IdeaGutter.vue";
import { emitAudioEvent } from "../../sfx";
import { titleDisplayMode } from "../editor/thinkPadTitle";

/** Think-pad page gutter only — 0.5in at 96dpi (matches letter sheet constants). */
// Scales with the screen: 0.5in on a desktop page, down to 16px on a phone.
const pageMarginInset = "clamp(16px, 5vw, 48px)";

const props = defineProps({
  thinkPad: { type: Object, default: () => ({ text: "", annotations: [] }) },
  /** Document title — rendered as an inline, editable header above the body. */
  title: { type: String, default: "" },
  currentStepTitle: { type: String, default: "" },
  active: { type: Boolean, default: false },
  /** Expanded (wide working surface) vs the default moderate card. */
  expanded: { type: Boolean, default: false },
  /** Embedded in session notes grid instead of a drawer panel. */
  embedded: { type: Boolean, default: false },
  /** On-cue highlighting: when set, ONLY this step's annotation span is painted
   *  (e.g. while its move is hovered in the Moves panel). Null → nothing
   *  highlighted, so a heavily-annotated page stays calm and readable. */
  highlightStepId: { type: [String, null], default: null },
  /** Read-only surface (the parent "peek"): no editing, no popover, no emits. */
  readOnly: { type: Boolean, default: false },
  /** Reflect (cultivate) mode: the document is stamped and the user is making
   *  moves. Enables the bubble menu even though the surface is readOnly for
   *  typing. False in stream mode — writing should be uninterrupted. */
  reflectMode: { type: Boolean, default: false },
  /** Selecting paragraphs in place (Revision 82): { units: [{ id, under, busy }], picked: [ids] }, or null. */
  selecting: { type: Object, default: null },
  /** Syntheses of this level not yet in its text (Reflect), shown where they will land. */
  pendingSyntheses: { type: Array, default: () => [] },
  /** Connections in this level's text (connectionsOf): [{ ideaId, picks }]; their marks are drawn in place. */
  connections: { type: Array, default: () => [] },
  /** The synthesis whose idea is being written here (its thread id), or null. */
  composing: { type: String, default: null },
  /** Which pad this panel edits — null = root document, a frame id = that sub-pad.
   *  Emitted back with update:text so a late flush (debounce or unmount) routes to
   *  THIS pad, not whichever surface is focused when it fires. (wrong-pad race) */
  padLocator: { type: [String, null], default: null },
  /**
   * Drill-down threads anchored to spans in this surface.
   * Each entry: { threadId, annotationId, title, anchorText, hasWork, completed }.
   * When non-empty, a subtle outline trigger appears in the bar and the selection
   * popover offers "Re-open" for any span that already has a drill.
   */
  drillThreads: { type: Array, default: () => [] },
  /** The moves on offer at a passage: [{ tag, label, glyph }], each a tag that runs a routine. */
  moves: { type: Array, default: () => [] },
  /**
   * A + beside the line being written runs a routine at that point (Miguel, 2026-12-06): its output lands as a new
   * paragraph after the paragraph the cursor is in. On while writing when there are routines to run; it also puts
   * "A routine…" on a selected passage.
   */
  canInsert: { type: Boolean, default: false },
  /** Candidate spans from parseBlocks — painted as clickable suggestion handles in
   *  cultivate mode. Each entry: { id, start, end, text }. Empty outside cultivate. */
  candidateSpans: { type: Array, default: () => [] },
  // The page lists threads with its moves (one count, Revision 56); then the
  // panel's own thread menu is not shown.
  threadMenu: { type: Boolean, default: true },
  /** Staged move outputs shown as inline markers beside their anchor blocks. */
  stagedIdeas: { type: Array, default: () => [] },
  /** The empty-page hint; each kind of level says what it is for. */
  hint: { type: String, default: "" },
});

const emit = defineEmits(["update:text", "update:nodes", "update:title", "extract-step", "drill-span", "hide-span", "reveal-hidden", "focus", "reopen-drill", "tag-span", "reorder-block", "idea-peek", "link-span", "source-span", "open-link", "send-span", "ungroup-idea", "toggle-unit", "synth-draft", "synth-action", "select-paragraphs", "insert-at", "routine-span"]);

const bodyRef = ref(null);
const marginsRef = ref(null);
const scrollRef = ref(null);
const editorWrapRef = ref(null);
const popoverRef = ref(null);
const hoverPickerRef = ref(null);
const editorHostRef = ref(null);
const titleRef = ref(null);
const localTitle = ref(props.title ?? "");
// "heading" (short, label-like) vs "quote" (long, sentence-like). Reactive to
// live typing so the title morphs as it crosses the length boundary.
// The moves that tag the passage: only these can restyle an existing mark or sit beside a paragraph.
const tagMoves = computed(() => props.moves.filter((m) => m.tag));
const titleMode = computed(() => titleDisplayMode(localTitle.value));
const selectionState = ref(null);

// The + beside the paragraph the cursor is in, while writing: where it sits (px from the top of the page body) and
// the character offset of the cursor, which says which paragraph a routine called from it lands after.
const insertCaret = ref(null);
function updateInsertCaret(view) {
  if (!props.canInsert || props.readOnly || props.reflectMode || props.selecting || !view || !editorWrapRef.value) {
    insertCaret.value = null;
    return;
  }
  const { selection } = view.state;
  if (!selection.empty) { insertCaret.value = null; return; }
  try {
    const lineTop = view.coordsAtPos(selection.$from.start()).top;
    const top = lineTop - editorWrapRef.value.getBoundingClientRect().top;
    insertCaret.value = { top, at: posToChar(selection.head) };
  } catch {
    insertCaret.value = null;
  }
}
function insertHere() {
  const at = insertCaret.value?.at;
  if (typeof at !== "number") return;
  flushText();
  emit("insert-at", { at });
}
const popoverPos = ref({ top: 0, left: 0 });
// Hover state for annotated spans — shows a small tag picker near the span.
const hoveredAnnotationId = ref(null);
const hoverPickerPos = ref({ top: 0, left: 0, below: false });
let hoverHideTimer = null;
// Block-focus state for the single-block viewing strategy in reflect mode.
// hoveredBlockIdx: transient (clears on mouse-leave).
// focusedBlockIdx: persists after click until selection is dismissed.
// activeBlockIdx drives both the decoration class and the CSS focus-mode class.
const hoveredBlockIdx = ref(null);
const focusedBlockIdx = ref(null);
const activeBlockIdx = computed(() => focusedBlockIdx.value ?? hoveredBlockIdx.value);
// When a full candidate block is the active selection, this is its index in
// candidateSpans — used to show reorder controls in the mini picker.
const selectedBlockIdx = computed(() => {
  if (!selectionState.value || !props.candidateSpans?.length) return null;
  const pick = selectionState.value.pick;
  if (pick) return isWholeBlock(pick) ? focusedBlockIdx.value : null;
  const { start, end } = selectionState.value;
  const idx = props.candidateSpans.findIndex((s) => s.start === start && s.end === end);
  return idx >= 0 ? idx : null;
});
let textDebounceTimer = null;
// Guards so programmatic content/focus changes don't masquerade as user intent.
let programmaticContent = false;
let programmaticFocus = false;
// Bubble-menu gate: only reveal the toolbar once the mouse is released (not
// while dragging to select). Keyboard selections bypass this — they fire
// onSelectionUpdate without a preceding mousedown, so they show immediately.
let isMouseDown = false;
let selectionPending = false;
const currentNodes = ref([]);

const storedIdeas = computed(() => readDocIdeas(props.thinkPad));

/** Live editor nodes win for block widgets — they carry the UniqueID attrs PM matches on. */
const docIdeas = computed(() => {
  const live = currentNodes.value.filter((n) => n?.id);
  if (live.length > 0) return live;
  return storedIdeas.value;
});

// The outline (Revision 81): an idea's evidence indented under it, folded in Reflect.
const outlineEntries = computed(() => outlineOf(docIdeas.value, props.thinkPad?.groups));
const openIdeas = ref(new Set());
function toggleIdea(id) {
  const next = new Set(openIdeas.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  openIdeas.value = next;
}
/** The idea a pick sits in, when it has evidence under it (for Ungroup). Any words of it will do. */
const selectedIdea = computed(() => {
  const sel = selectionState.value;
  if (!sel || !props.candidateSpans?.length) return null;
  const idx = props.candidateSpans.findIndex((s) => s.start <= sel.start && sel.end <= s.end);
  const entry = idx < 0 ? null : outlineEntries.value[idx];
  return entry && entry.size > 0 ? entry : null;
});
/** The top-level paragraph a pick sits in (an idea with its evidence counts as one), for "Select paragraphs". */
const selectedUnitId = computed(() => {
  const sel = selectionState.value;
  if (!sel || !props.candidateSpans?.length) return null;
  const idx = props.candidateSpans.findIndex((s) => s.start <= sel.start && sel.end <= s.end);
  let entry = idx < 0 ? null : outlineEntries.value[idx];
  const byId = new Map(outlineEntries.value.map((e) => [e.id, e]));
  while (entry?.parentId) entry = byId.get(entry.parentId);
  return entry?.id ?? null;
});
function selectParagraphs() {
  const id = selectedUnitId.value;
  dismissSelection();
  emit("select-paragraphs", { ideaId: id });
}
function ungroupSelected() {
  const entry = selectedIdea.value;
  if (!entry) return;
  emit("ungroup-idea", { ideaId: entry.id, padLocator: props.padLocator });
  dismissSelection();
}

const popoverStyle = computed(() => ({
  top: `${popoverPos.value.top}px`,
  left: `${popoverPos.value.left}px`,
  // Flip to below-selection when there isn't room above (near the top of the viewport).
  transform: popoverPos.value.below
    ? "translate(-50%, 8px)"
    : "translate(-50%, calc(-100% - 8px))",
}));

const hoverPickerStyle = computed(() => ({
  top: `${hoverPickerPos.value.top}px`,
  left: `${hoverPickerPos.value.left}px`,
  transform: hoverPickerPos.value.below
    ? "translate(-50%, 6px)"
    : "translate(-50%, calc(-100% - 6px))",
}));

// The annotation(s) to actually paint right now — driven by the hovered move in
// the Moves panel. Empty when nothing is cued, so the page shows no highlights
// by default. Depends on both the cue and the annotation geometry.
const cuedAnnotations = computed(() => {
  const id = props.highlightStepId;
  if (!id) return [];
  return (props.thinkPad?.annotations ?? []).filter((a) => a.stepId === id && !a.lost);
});

// Hidden spans collapse ALWAYS (independent of the hover cue); the cued span
// (a hovered move) paints on top. The editor's decoration set is the union.
const hiddenAnnotations = computed(() =>
  // A passage whose words are gone is `lost`; painting it would mark the wrong text.
  (props.thinkPad?.annotations ?? []).filter((a) => a.hidden === true && !a.lost),
);
// Links and "needs a source" marks are always painted, so you can see and tap them.
const markedAnnotations = computed(() =>
  (props.thinkPad?.annotations ?? []).filter((a) => (a.link || a.needsSource === true) && !a.lost && a.hidden !== true),
);
// Passages with a thread on them are always painted (open or resolved), so you
// can find your threads in the text and tap one to reopen it.
const threadAnnotations = computed(() =>
  (props.thinkPad?.annotations ?? []).filter(
    (a) => a.stepId && !a.lost && a.hidden !== true && !a.link && a.needsSource !== true && a.synthesis !== true && !a.disposition,
  ),
);
// Results waiting for Next Draft show in the text as "→ result" after their passage.
const stagedPreviews = computed(() => {
  if (!props.reflectMode) return [];
  const anns = props.thinkPad?.annotations ?? [];
  return (props.thinkPad?.staged ?? []).flatMap((s) => {
    const a = anns.find((x) => x.id === s.annotationId || (s.stepId && x.stepId === s.stepId));
    const t = String(s.text ?? "").replace(/\s+/g, " ").trim();
    if (!a || a.lost || a.synthesis || !t) return [];
    return [{ id: `pv-${a.id}`, stagedPreview: true, end: a.selectionEnd, text: t.length > 140 ? `${t.slice(0, 139)}…` : t }];
  });
});
const paintedAnnotations = computed(() => [...hiddenAnnotations.value, ...markedAnnotations.value, ...threadAnnotations.value, ...cuedAnnotations.value, ...stagedPreviews.value]);
const hiddenCount = computed(() => hiddenAnnotations.value.length);

const blockStates = computed(() => {
  if (!props.reflectMode) return [];
  return computeBlockActionStates(
    docIdeas.value,
    props.thinkPad?.annotations ?? [],
    props.drillThreads ?? [],
  ).map((b) => ({ ...b, moves: tagMoves.value }));
});

const gutterRows = computed(() => {
  if (!props.reflectMode) return [];
  return computeGutterRows(docIdeas.value, props.stagedIdeas ?? []);
});

function handleIdeaPeek(stepId) {
  emit("idea-peek", stepId);
}

// Hover focus (dim the other paragraphs) only where there is a real hover; on a
// phone the last tap leaves a "hover" behind that would keep the page dimmed.
const canHover = typeof window !== "undefined" && window.matchMedia?.("(hover: hover)").matches;
// The word / phrase / sentence lens is for phones (Revision 56), where a finger cannot drag a selection precisely.
// At wider sizes a mouse selects, and the lens only fought it (queue hide-grain-selector-desktop): phones only,
// the same 600px line as the picker's docked phone layout.
const { xs: phoneWidth } = useDisplay();
function setHoveredBlockIdx(idx) {
  if (!canHover && idx !== null) return;
  const next = typeof idx === "number" && idx >= 0 ? idx : null;
  if (next === hoveredBlockIdx.value) return;
  hoveredBlockIdx.value = next;
  if (next !== null) emitAudioEvent("thinkpad", "idea", "hover");
}


/** Scroll the writing column so the caret stays visible. ProseMirror's default
 *  walks ancestors with overflow:hidden on __body and misses __scroll. */
const SCROLL_CARET_MARGIN = { top: 12, bottom: 28 };

// The element that scrolls the text: the text area, or on a phone while
// writing, the whole page column (title and text scroll together).
function activeScroller() {
  const inner = scrollRef.value;
  if (inner && getComputedStyle(inner).overflowY === "visible") return marginsRef.value ?? inner;
  return inner;
}

function scrollSelectionIntoView(view) {
  const scrollEl = activeScroller();
  if (!scrollEl) return false;
  const { head } = view.state.selection;
  const coords = view.coordsAtPos(head);
  const box = scrollEl.getBoundingClientRect();
  if (coords.top < box.top + SCROLL_CARET_MARGIN.top) {
    scrollEl.scrollTop += coords.top - box.top - SCROLL_CARET_MARGIN.top;
  } else if (coords.bottom > box.bottom - SCROLL_CARET_MARGIN.bottom) {
    scrollEl.scrollTop += coords.bottom - box.bottom + SCROLL_CARET_MARGIN.bottom;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Reflect in pages (Revision 31). The text area stops free-scrolling and turns
// a screen at a time, overlapping one line so nothing is lost at the edge.
// The choice of Pages or Document view is remembered in this browser.
// ---------------------------------------------------------------------------
// On phones this bar's contents live in the one thin app bar (Revision 32).
const barHost = inject("thinkpadBarHost", null);
const barInAppBar = computed(() => !props.embedded && !!barHost?.value);

const VIEW_KEY = "mindstream.reflectView";
const reflectView = ref((() => {
  try { return localStorage.getItem(VIEW_KEY) === "document" ? "document" : "pages"; } catch { return "pages"; }
})());
// Selecting or writing a synthesis in place reads as one scroll (Revision 82).
const paged = computed(() => props.reflectMode && !props.embedded && reflectView.value === "pages" && !props.selecting && !props.composing);
function toggleReflectView() {
  reflectView.value = reflectView.value === "pages" ? "document" : "pages";
  try { localStorage.setItem(VIEW_KEY, reflectView.value); } catch { /* per-viewer convenience only */ }
  nextTick(measurePages);
}

// The page you were on at each level, so coming back from a thread returns you
// to where you were reading (the panel is rebuilt when the level changes).
const pageKey = computed(() => `${props.padLocator ?? "root"}|${props.thinkPad?.title ?? ""}`);
const page = ref(lastPageByLevel.get(pageKey.value) ?? 1);
// The page you want to be on; the displayed page is clamped to what exists, so
// an early measurement (before the text is laid out) can't lose your place.
let wantPage = page.value;
const pageCount = ref(1);
const headerRef = ref(null);
// Real pages (Revision 35): each page shows only the lines that fit whole; the
// first line that doesn't fit starts the next page. Below the page's last line
// the text is masked, so you only ever see the page itself.
let pages = [{ start: 0, end: 0 }];
let titleHeight = 0; // the title shows on page 1 only; later pages are taller by this much
const pageVisible = ref(null); // px of the current page that show (null = all)
const pageShift = ref(0); // the text is moved up by this much to show the current page

function measureLines(el) {
  const root = el.querySelector(".ProseMirror");
  if (!root) return [];
  // Content coordinates: undo the page shift (pages never scroll the text area).
  const base = el.getBoundingClientRect().top - pageShift.value - el.scrollTop;
  const rects = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    // Skip widgets inside the text (chips, buttons); the editor itself is
    // non-editable while reflecting, so only widgets below it count.
    acceptNode: (n) => {
      if (!n.textContent.trim()) return NodeFilter.FILTER_REJECT;
      if (n.parentElement?.closest(".thinkpad-staged-preview, .thinkpad-link__picks")) return NodeFilter.FILTER_ACCEPT;
      const widget = n.parentElement?.closest('[contenteditable="false"], button');
      return widget && widget !== root && root.contains(widget) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    },
  });
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) rects.push({ top: r.top - base, bottom: r.bottom - base });
  }
  return linesFromRects(rects);
}

function measurePages() {
  const el = scrollRef.value;
  if (!el || !paged.value) {
    pages = [{ start: 0, end: 0 }]; page.value = 1; pageCount.value = 1;
    pageVisible.value = null; pageShift.value = 0;
    return;
  }
  const head = headerRef.value;
  const titleShown = !!head && getComputedStyle(head).display !== "none";
  if (titleShown) titleHeight = Math.max(0, el.getBoundingClientRect().top - head.getBoundingClientRect().top);
  const later = titleShown ? el.clientHeight + titleHeight : el.clientHeight;
  const first = later - titleHeight;
  const lines = measureLines(el);
  pages = pageBreaks(lines, first, later);
  if (import.meta.env.DEV) window.__thinkpadPages = { lines, pages, first, later, titleShown, titleHeight };
  pageCount.value = pages.length;
  const k = Math.min(pages.length - 1, Math.max(0, wantPage - 1));
  showPage(k);
}

const pagedStyle = computed(() => (paged.value && pageVisible.value != null
  ? { "--page-visible": `${pageVisible.value}px`, "--page-shift": `${pageShift.value}px` }
  : {}));

function showPage(k) {
  const el = scrollRef.value;
  if (!el) return;
  const p = pages[k] ?? pages[0];
  page.value = k + 1;
  if (k + 1 === wantPage) lastPageByLevel.set(pageKey.value, wantPage);
  el.scrollTop = 0;
  pageShift.value = p.start;
  pageVisible.value = Math.max(0, Math.ceil(p.end - p.start) + 2);
}

function turnPage(delta) {
  const target = Math.min(pageCount.value, Math.max(1, page.value + delta));
  if (target === page.value) return;
  page.value = target;
  wantPage = target;
  // The title shows on page 1 only, so the text area changes height: re-measure after render.
  nextTick(measurePages);
}

// Pages never scroll the text area; if something does (scroll anchoring, the
// editor bringing a selection into view), undo it. Pages turn only by swipe,
// the page turner or the keys.
function onPagedScroll() {
  const el = scrollRef.value;
  if (paged.value && el && el.scrollTop !== 0) el.scrollTop = 0;
}

// Swipes turn pages; a long press (selecting words) never does.
let touchStart = null;
function onTouchStart(e) {
  if (!paged.value || e.touches.length !== 1) { touchStart = null; return; }
  const selected = !(window.getSelection()?.isCollapsed ?? true);
  touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), selected };
}
function onTouchEnd(e) {
  if (!touchStart || !paged.value) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;
  const quick = Date.now() - touchStart.t < 600;
  const selecting = touchStart.selected || !(window.getSelection()?.isCollapsed ?? true);
  touchStart = null;
  if (!quick || selecting) return;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) turnPage(dx < 0 ? 1 : -1);
  else if (Math.abs(dy) > 50) turnPage(dy < 0 ? 1 : -1);
}
function onPageKey(e) {
  if (!paged.value || e.defaultPrevented) return;
  const tag = (e.target?.tagName ?? "").toLowerCase();
  if (tag === "input" || tag === "textarea") return;
  if (["ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); turnPage(1); }
  else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); turnPage(-1); }
}
// Switching to Reflect opens on page 1. (A panel that mounts already in Reflect,
// like coming back from a thread, keeps the page you were on.)
const mountedAt = Date.now();
watch(paged, (on) => {
  if (on && Date.now() - mountedAt > 400) { page.value = 1; wantPage = 1; lastPageByLevel.delete(pageKey.value); }
  nextTick(measurePages);
});
watch(() => props.thinkPad?.text, () => nextTick(measurePages));
// What a connection ties, opened or folded under it, changes how much each page holds.
watch(openIdeas, () => nextTick(measurePages));
let pageResize = null;
onMounted(() => {
  const el = scrollRef.value;
  if (el) {
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("scroll", onPagedScroll, { passive: true });
    pageResize = new ResizeObserver(() => measurePages());
    pageResize.observe(el);
  }
  window.addEventListener("keydown", onPageKey);
  nextTick(measurePages);
});
onBeforeUnmount(() => {
  pageResize?.disconnect();
  window.removeEventListener("keydown", onPageKey);
});

const editor = useEditor({
  content: textToDocJSON(props.thinkPad?.text ?? "", storedIdeas.value),
  editable: !props.readOnly,
  extensions: [
    Document,
    Paragraph,
    Text,
    HardBreak,
    History,
    IosReturn,
    UniqueID.configure({ types: ["paragraph"] }),
    Placeholder.configure({
      placeholder: () => props.hint || "Write…",
    }),
    ThinkPadHighlights.configure({
      annotations: paintedAnnotations.value,
      candidateSpans: props.candidateSpans ?? [],
    }),
    ThinkPadBlockActions.configure({
      blockStates: [],
      onBlockAction: handleBlockAction,
    }),
    ThinkPadOutline.configure({ onToggle: (id) => toggleIdea(id) }),
    ThinkPadInPlace.configure({
      onDraft: (threadId, text) => emit("synth-draft", { threadId, text }),
      onAction: (kind, threadId) => (kind === "open-insert"
        ? emit("reopen-drill", { threadId })
        : emit("synth-action", { kind, threadId })),
      onToggle: (key) => toggleIdea(key),
    }),
  ],
  onUpdate({ editor: ed }) {
    if (programmaticContent) return;
    const json = ed.getJSON();
    const nodes = docJSONToNodes(json);
    // Always keep currentNodes current so blockStates (and block action widgets)
    // stay in sync — including in readOnly/reflect mode where UniqueID stamps
    // IDs after mount via appendTransaction.
    currentNodes.value = nodes;
    syncNodeIdsToStore(nodes);
    if (props.readOnly) return;
    updateInsertCaret(ed.view);
    const text = docJSONToText(json);
    clearTimeout(textDebounceTimer);
    textDebounceTimer = setTimeout(() => {
      textDebounceTimer = null;
      emit("update:text", text, props.padLocator, nodes);
      emit("update:nodes", nodes, props.padLocator);
    }, 600);
  },
  onSelectionUpdate({ editor: ed }) {
    updateInsertCaret(ed.view);
    if (props.selecting) return;
    const { from, to } = ed.state.selection;
    if (from === to) {
      selectionPending = false;
      if (selectionState.value) dismissSelection();
    } else if (props.reflectMode) {
      // Mouse drag in progress — wait for mouseup so the popover doesn't
      // flicker while the user is still selecting. Keyboard selection has no
      // preceding mousedown, so isMouseDown is false and we show immediately.
      if (isMouseDown) {
        selectionPending = true;
      } else {
        openSelectionPopover(ed.view, from, to);
      }
    }
    scrollSelectionIntoView(ed.view);
  },
  onFocus() {
    if (programmaticFocus) {
      programmaticFocus = false;
      return;
    }
    emit("focus");
  },
  onBlur() {
    // Commit any pending (debounced) edit the moment focus leaves the editor —
    // e.g. clicking Back / Resolve / a move. This runs BEFORE the click's
    // handler, so a level change reads fresh store state (an untouched drill isn't
    // wrongly discarded) and the edit is never lost. Routing by padLocator keeps
    // it on THIS pad. (wrong-pad text race)
    if (props.readOnly) return;
    flushText();
  },
  editorProps: {
    handleScrollToSelection: scrollSelectionIntoView,
    scrollMargin: SCROLL_CARET_MARGIN,
    // Paste as PLAIN TEXT into the single paragraph: every newline becomes a
    // HardBreak. Without this, ProseMirror's default parser splits blank lines
    // into paragraphs the one-paragraph schema rejects, silently dropping text
    // (the old textarea kept newlines verbatim — this preserves that).
    handlePaste: (_view, event) => {
      const text = event.clipboardData?.getData("text/plain");
      if (text == null || text === "") return false;
      event.preventDefault();
      // Blank lines in pasted text split into separate paragraph nodes;
      // single \n within a paragraph becomes a HardBreak.
      const paras = text.split(/\n\n+/);
      const content = paras.map((p) => {
        const inline = textToInlineJSON(p);
        return inline.length ? { type: "paragraph", content: inline } : { type: "paragraph" };
      });
      if (content.length) editor.value?.commands.insertContent(content);
      return true;
    },
    handleDOMEvents: {
      mousedown: () => { isMouseDown = true; return false; },
      // Hover detection for two kinds of decoration spans:
      //   [data-annotation-id] — an existing annotation → show the tag picker
      //   [data-candidate-index] — a candidate block → single-block view dim/focus
      mouseover: (view, event) => {
        if (!props.reflectMode) return false;

        // Annotated span hover → show the stance tag picker near the span.
        const annTarget = event.target?.closest?.("[data-annotation-id]");
        if (annTarget) {
          clearTimeout(hoverHideTimer);
          const annotationId = annTarget.dataset.annotationId;
          if (annotationId !== hoveredAnnotationId.value) {
            hoveredAnnotationId.value = annotationId;
            const rect = annTarget.getBoundingClientRect();
            const below = rect.top < 60;
            hoverPickerPos.value = {
              top: below ? rect.bottom : rect.top,
              left: rect.left + rect.width / 2,
              below,
            };
          }
          return false;
        }

        // Candidate span hover — single-block viewing strategy (existing logic).
        const target = event.target?.closest?.("[data-candidate-index]");
        if (target) {
          const idx = parseInt(target.dataset.candidateIndex, 10);
          setHoveredBlockIdx(isNaN(idx) ? null : idx);
          return false;
        }
        const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
        if (!coords) { setHoveredBlockIdx(null); return false; }
        const charPos = posToChar(coords.pos);
        const spans = props.candidateSpans ?? [];
        const idx = spans.findIndex((s) => charPos >= s.start && charPos < s.end);
        setHoveredBlockIdx(idx >= 0 ? idx : null);
        return false;
      },
      mouseleave: () => {
        hoveredBlockIdx.value = null;
        scheduleHoverHide();
        return false;
      },
      // Click routing:
      //   [data-annotation-id] → drill into the annotation (or re-open its drill)
      //   [data-candidate-start] → open the tag picker for that block
      click: (view, event) => {
        // Selecting in place (Revision 82): a tap anywhere on a paragraph picks it.
        if (props.selecting) {
          const id = event.target?.closest?.("p[data-id]")?.dataset.id;
          const unit = id && props.selecting.units.find((u) => u.id === id || u.under.includes(id));
          if (unit && !unit.busy) emit("toggle-unit", unit.id);
          return true;
        }
        if (!props.reflectMode) return false;
        // A drag inside one block also fires a click on release. The drag's own
        // selection already opened the picker (handleDocMouseUp); treating this
        // click as a block click would widen it to the whole block (D11).
        if (!view.state.selection.empty) return false;

        // A link: open its sheet (URL or the linked paragraph as it was).
        const linkTarget = event.target?.closest?.('[data-annotation-kind="link"]');
        if (linkTarget) {
          emit("open-link", { annotationId: linkTarget.dataset.annotationId });
          return true;
        }
        // A bare URL in the text opens in a new tab.
        const urlTarget = event.target?.closest?.("[data-href]");
        if (urlTarget) {
          window.open(urlTarget.dataset.href, "_blank", "noopener");
          return true;
        }

        // Annotated span click: focus into the thought (drill / re-open).
        const annTarget = event.target?.closest?.("[data-annotation-id]");
        if (annTarget) {
          const annotationId = annTarget.dataset.annotationId;
          // Re-open if a drill thread already exists for this annotation.
          const drill = (props.drillThreads ?? []).find((d) => d.annotationId === annotationId);
          if (drill) {
            emit("reopen-drill", { threadId: drill.threadId, annotationId, fromPassage: true });
            return true;
          }
          // A "needs a source" mark: its card has the ways to settle or remove it.
          if (annTarget.dataset.annotationKind === "source") {
            emit("reopen-drill", { threadId: null, annotationId, fromPassage: true });
            return true;
          }
          // No drill yet → open the mini picker at this span so user can tag + thread.
          const charStart = parseInt(annTarget.dataset.annotationStart ?? "NaN", 10);
          const charEnd = parseInt(annTarget.dataset.annotationEnd ?? "NaN", 10);
          if (isNaN(charStart) || isNaN(charEnd)) return false;
          const pmStart = charToPos(charStart);
          const pmEnd = charToPos(charEnd);
          const text = view.state.doc.textBetween(pmStart, pmEnd, "\n", "\n");
          selectionState.value = { start: charStart, end: charEnd, text: text || annTarget.dataset.annotationId };
          positionAboveSelection(view, pmStart, pmEnd);
          return true;
        }

        // Candidate span click: treat the pre-highlighted block as a selection
        // and show the tag picker for it.
        const target = event.target?.closest?.("[data-candidate-start]");
        if (!target) return false;
        const charStart = parseInt(target.dataset.candidateStart, 10);
        const charEnd = parseInt(target.dataset.candidateEnd, 10);
        if (isNaN(charStart) || isNaN(charEnd)) return false;
        const idx = parseInt(target.dataset.candidateIndex, 10);
        focusedBlockIdx.value = isNaN(idx) ? null : idx;
        const pmStart = charToPos(charStart);
        const pmEnd = charToPos(charEnd);
        const text = view.state.doc.textBetween(pmStart, pmEnd, "\n", "\n");
        if (!text) return false;
        // Pick words by tap (Revision 56): the first tap takes the sentence under
        // the finger, a tap inside narrows to a word, the next one stretches to it.
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
        const charPos = at ? posToChar(at.pos) : charStart;
        const block = { start: charStart, end: charEnd, text };
        const pick = tapPick(selectionState.value?.pick ?? null, block, charPos);
        if (!pick) return false;
        setPick(pick);
        return true;
      },
    },
  },
});

onClickOutside(
  popoverRef,
  () => {
    if (selectionState.value) dismissSelection();
  },
  { ignore: [editorHostRef, hoverPickerRef, ".thinkpad-pick-more"] },
);

watch(
  () => props.active,
  (isActive) => {
    if (isActive) {
      setEditorContent(props.thinkPad?.text ?? "", storedIdeas.value);
      localTitle.value = props.title ?? "";
      dismissSelection();
      nextTick(autoGrowTitle);
      nextTick(focusPad);
    } else {
      clearTimeout(textDebounceTimer);
    }
  },
);

// Repaint only the cued span(s). Fires when the hovered move changes OR the
// underlying annotation geometry changes (promote / resolve / edit).
watch(paintedAnnotations, (annotations) => {
  editor.value?.commands.setAnnotations(annotations ?? []);
});

// Push candidate spans into the decoration plugin whenever they change.
// Also clear block focus — the old index no longer maps to the new span list.
watch(() => props.candidateSpans, (spans) => {
  hoveredBlockIdx.value = null;
  focusedBlockIdx.value = null;
  editor.value?.commands.setCandidateSpans(spans ?? []);
}, { deep: true });

// Push the active block index into the decoration plugin so it can assign the
// correct CSS class (focused vs receded) without Vue knowing about ProseMirror internals.
watch(activeBlockIdx, (idx) => {
  editor.value?.commands.setFocusedBlockIndex(idx ?? null);
});

// Peek panels mount read-only; keep the editor's editable flag in sync if it flips.
watch(() => [props.canInsert, props.reflectMode, props.readOnly, !!props.selecting], () => {
  if (editor.value) updateInsertCaret(editor.value.view);
});
watch(() => [props.readOnly, !!props.selecting], ([ro, sel]) => {
  // Selecting (Revision 82): commit any edit still waiting, then hold the text
  // still. No update is emitted, so a stale copy cannot land over a move.
  if (sel && !ro) flushText();
  editor.value?.setEditable(!ro && !sel, false);
  if (sel) dismissSelection();
});

// Selecting and syntheses written in place (Revision 82).
// Routines run at a point and not yet resolved: shown where their results will land, each opening its thread.
const openInserts = computed(() => {
  const byAnn = new Map((props.drillThreads ?? []).map((d) => [d.annotationId, d]));
  return (props.thinkPad?.annotations ?? [])
    .filter((a) => a.insert === true && a.resolved !== true)
    .map((a) => {
      const d = byAnn.get(a.id);
      return d && !d.completed ? { threadId: d.threadId, ideaId: a.ideaId ?? null, label: a.stepTitle || "A routine", aside: d.disposition === "parked" } : null;
    })
    .filter(Boolean);
});

watch([() => props.selecting, () => (props.reflectMode ? props.pendingSyntheses : []), () => props.composing, openIdeas, editor, openInserts, () => props.connections],
  ([select, pending, composing, open, ed, inserts, links]) => {
    ed?.commands.setInPlace({ select, pending, composing, open, inserts, links });
  }, { immediate: true, deep: true });

// Seed currentNodes once the editor is ready (useEditor resolves asynchronously).
watch(editor, (ed) => {
  if (!ed) return;
  nextTick(() => {
    const nodes = docJSONToNodes(ed.getJSON());
    currentNodes.value = nodes;
    syncNodeIdsToStore(nodes);
  });
}, { immediate: true });

// Push block state changes into the extension whenever reflect mode, annotations,
// drill threads, or the doc itself changes.
watch([outlineEntries, () => props.reflectMode, openIdeas, editor], ([entries, fold, open, ed]) => {
  ed?.commands.setOutline({ entries, fold, open });
}, { immediate: true });

watch(blockStates, (states) => {
  editor.value?.commands.setBlockStates(states);
}, { deep: true });

// Sync editor content when the underlying text changes externally (e.g. after
// advanceToNextDraft splices new text into the doc without going through the
// editor's onUpdate path). Skip if a user edit is still debouncing — the
// editor is the source of truth during that window.
watch(() => props.thinkPad?.text, (newText) => {
  if (textDebounceTimer !== null) return;
  const ed = editor.value;
  if (!ed) return;
  const currentText = docJSONToText(ed.getJSON());
  if (currentText !== (newText ?? "")) {
    setEditorContent(newText ?? "", storedIdeas.value);
  }
});

/** Replace the editor's content without emitting an update (avoids a feedback loop). */
function setEditorContent(text, ideas = storedIdeas.value) {
  const ed = editor.value;
  if (!ed) return;
  programmaticContent = true;
  ed.commands.setContent(textToDocJSON(text, ideas), { emitUpdate: false });
  programmaticContent = false;
  // Sync nodes after a programmatic content swap so blockStates stays current.
  nextTick(() => {
    const nodes = docJSONToNodes(ed.getJSON());
    currentNodes.value = nodes;
    syncNodeIdsToStore(nodes);
  });
}

/** Align doc.ideas in the store with editor UniqueID attrs (same text, stable ids). */
function syncNodeIdsToStore(nodes) {
  if (!nodes.length) return;
  const stored = storedIdeas.value;
  const same =
    stored.length === nodes.length
    && stored.every((idea, i) => idea.id === nodes[i]?.id && idea.text === nodes[i]?.text);
  if (same) return;
  const ed = editor.value;
  if (!ed) return;
  emit("update:text", docJSONToText(ed.getJSON()), props.padLocator, nodes);
}

function openSelectionPopover(view, from, to) {
  const text = view.state.doc.textBetween(from, to, "\n", "\n");
  if (!text) { dismissSelection(); return; }
  // posToChar maps PM positions back to the flat-string offsets the domain model
  // stores — the drill-span payload is byte-for-byte what the textarea emitted.
  selectionState.value = { start: posToChar(from), end: posToChar(to), text };
  positionAboveSelection(view, from, to);
}

// Position the bubble menu relative to the selection start using viewport-fixed
// coordinates (position:fixed), so the card is never clipped by the panel's
// overflow:hidden. Centered on the writing column, not the mouse cursor.
// Flips to below-selection when there isn't enough room above (near viewport top).
// The picker is about 100px tall (more with reopen entries). It goes above the
// selection when there is room, otherwise below its last line, never over it.
const BUBBLE_CARD_MAX_HEIGHT = 170;
function positionAboveSelection(view, from, to = from) {
  const coords = view.coordsAtPos(from);
  const end = view.coordsAtPos(Math.max(from, to));
  const margins = marginsRef.value;
  const colRect = margins?.getBoundingClientRect();
  const colCenter = colRect
    ? (colRect.left + colRect.right) / 2
    : coords.left;
  const roomAbove = coords.top >= BUBBLE_CARD_MAX_HEIGHT + 8;
  const roomBelow = end.bottom + BUBBLE_CARD_MAX_HEIGHT + 8 <= window.innerHeight;
  // With full room on neither side, take the side with more of it, so the
  // picker never slides under the top bar (a passage near the top of a phone).
  const below = !roomAbove && (roomBelow || window.innerHeight - end.bottom > coords.top);
  popoverPos.value = { top: below ? end.bottom : coords.top, left: colCenter, below };
  // The picker's real height is only known once drawn (it wraps to several rows
  // on a phone). If it would reach under the bars at the top, drop it below.
  if (!below) {
    nextTick(() => {
      const height = popoverRef.value?.offsetHeight ?? 0;
      const ceiling = (bodyRef.value?.getBoundingClientRect().top ?? 0) + 4;
      if (height && coords.top - 8 - height < ceiling && window.innerHeight - end.bottom > coords.top) {
        popoverPos.value = { top: end.bottom, left: colCenter, below: true };
      }
    });
  }
}

// When the picker closes (any action, or tapping away), the page stops dimming.
watch(selectionState, (v) => { if (!v) focusedBlockIdx.value = null; });

// The words picked inside a paragraph become the selection the moves act on.
// The whole paragraph keeps its exact block range, as before.
function setPick(pick) {
  const whole = isWholeBlock(pick);
  const start = whole ? pick.block.start : pick.start;
  const end = whole ? pick.block.end : pick.end;
  selectionState.value = { start, end, text: whole ? pick.block.text : pick.text, pick };
  const view = editor.value?.view;
  if (view) positionAboveSelection(view, charToPos(pick.start), charToPos(pick.end));
}
function snapSelection(unit) {
  const pick = selectionState.value?.pick;
  if (pick) setPick(snapPick(pick, unit));
}
function nudgeSelection(edge, dir) {
  const pick = selectionState.value?.pick;
  if (pick) setPick(nudgePick(pick, edge, dir));
}
const PICK_UNITS = [
  { id: "word", label: "Word", title: "Pick one word" },
  { id: "phrase", label: "Phrase", title: "Pick the phrase (up to a comma)" },
  { id: "sentence", label: "Sentence", title: "Pick the sentence" },
  { id: "block", label: "¶", title: "Pick the whole paragraph" },
];
const pickUnit = computed(() => {
  const pick = selectionState.value?.pick;
  if (!pick) return null;
  return isWholeBlock(pick) ? "block" : pick.unit;
});
watch(selectionState, (v) => {
  const pick = v?.pick;
  if (!pick) { editor.value?.commands.setPick(null); return; }
  const w = pick.anchor !== null && pick.anchor !== undefined ? wordsOf(pick.block)[pick.anchor] : null;
  editor.value?.commands.setPick({ start: pick.start, end: pick.end, anchorStart: w?.start, anchorEnd: w?.end });
});

function dismissSelection() {
  selectionState.value = null;
  focusedBlockIdx.value = null;
}

/** Move the currently-selected block one slot up or down.
 *  Only active when a full candidate block is selected (selectedBlockIdx != null). */
function reorderBlockUp() {
  const idx = selectedBlockIdx.value;
  if (idx == null || idx === 0) return;
  emit("reorder-block", { fromIdx: idx, toIdx: idx - 1, padLocator: props.padLocator });
  dismissSelection();
}

function reorderBlockDown() {
  const idx = selectedBlockIdx.value;
  if (idx == null || idx >= (props.candidateSpans?.length ?? 0) - 1) return;
  emit("reorder-block", { fromIdx: idx, toIdx: idx + 1, padLocator: props.padLocator });
  dismissSelection();
}

// How a thread's state reads in the thread menu (open-thread hygiene, Phase 1).
const THREAD_STATUS_LABEL = { open: "open", converged: "ready to resolve", resolved: "resolved" };
const unresolvedThreadCount = computed(() =>
  (props.drillThreads ?? []).filter((d) => d.status !== "resolved" && !d.disposition).length,
);

function drillTagIcon(tag) {
  if (tag === "question") return "mdi-help-circle-outline";
  if (tag === "expand") return "mdi-exclamation-thick";
  if (tag === "converge") return "mdi-flag-outline";
  return "mdi-arrow-top-right";
}

function drillTagColor(tag, completed) {
  if (completed) return "success";
  if (tag === "question") return "warning";
  if (tag === "expand") return "info";
  if (tag === "converge") return "primary";
  return undefined;
}

// Drill threads whose annotation overlaps the current selection — used to
// offer "Re-open" in the popover instead of (or alongside) "Focus (drill in)".
// Builds a Map per evaluation so no manual cache invalidation is needed.
const overlappingDrills = computed(() => {
  if (!selectionState.value || !props.drillThreads.length) return [];
  const { start, end } = selectionState.value;
  const drillMap = new Map(props.drillThreads.map((d) => [d.annotationId, d]));
  return (props.thinkPad?.annotations ?? [])
    .filter((a) => {
      const drill = drillMap.get(a.id);
      return drill && a.selectionStart < end && a.selectionEnd > start;
    })
    .map((a) => drillMap.get(a.id));
});

/** Re-enter an existing drill-down thread from the selection popover. */
function refocusDrill(drill) {
  emit("reopen-drill", { threadId: drill.threadId });
  dismissSelection();
}

/**
 * Drill into the selected span with an explicit stance tag.
 * The tag becomes metadata on the drill annotation — a first-level signal of
 * the user's relationship to this thought before the deeper work begins.
 */
function drillWithMove(m) {
  if (!selectionState.value) return;
  const title = selectionState.value.text;
  flushText();
  emit("drill-span", {
    title,
    selectionStart: selectionState.value.start,
    selectionEnd: selectionState.value.end,
    selectedText: selectionState.value.text,
    tag: m.tag ?? undefined,
    move: m.id,
  });
  dismissSelection();
}

/** Run any routine on the selected passage: the page asks which. */
function routineOnSelection() {
  if (!selectionState.value) return;
  flushText();
  emit("routine-span", {
    title: selectionState.value.text,
    selectionStart: selectionState.value.start,
    selectionEnd: selectionState.value.end,
    selectedText: selectionState.value.text,
  });
  dismissSelection();
}

/** Change the stance tag on an existing annotation via the hover picker. */
function changeAnnotationTag(tag) {
  if (!hoveredAnnotationId.value) return;
  emit("tag-span", { annotationId: hoveredAnnotationId.value, tag });
  hoveredAnnotationId.value = null;
}

function scheduleHoverHide() {
  clearTimeout(hoverHideTimer);
  hoverHideTimer = setTimeout(() => { hoveredAnnotationId.value = null; }, 180);
}

function clearHoverTimer() {
  clearTimeout(hoverHideTimer);
}

/** Link the selected text to a URL or another paragraph (the page asks which). */
function linkSelection() {
  if (!selectionState.value) return;
  flushText();
  emit("link-span", {
    selectionStart: selectionState.value.start,
    selectionEnd: selectionState.value.end,
    selectedText: selectionState.value.text,
  });
  dismissSelection();
}

/** Mark the selected text as needing a source: an open item until a link covers it. */
function sourceSelection() {
  if (!selectionState.value) return;
  flushText();
  emit("source-span", {
    selectionStart: selectionState.value.start,
    selectionEnd: selectionState.value.end,
    selectedText: selectionState.value.text,
  });
  dismissSelection();
}

/** Send the selected text elsewhere, one-way (the page shows the destinations). */
function sendSelection() {
  if (!selectionState.value) return;
  emit("send-span", { selectedText: selectionState.value.text });
  dismissSelection();
}

/** Hide the selected text from view — a pure visibility toggle, not a move. The
 *  parent records a hidden marker; the text stays in the doc and can be revealed. */
function hideSelection() {
  if (!selectionState.value) return;
  emit("hide-span", {
    selectionStart: selectionState.value.start,
    selectionEnd: selectionState.value.end,
    selectedText: selectionState.value.text,
  });
  dismissSelection();
}

/**
 * Handle a block widget button click. Routing:
 *   - tag="reopen" + existing drill → re-enter the existing thread
 *   - any other tag → create a new drill anchored to the whole block
 * The block's char range (start/end) is taken from blockStates so the domain
 * reducer receives the same selectionStart/End it would from a text selection.
 */
function handleBlockAction(nodeId, tag, text) {
  if (!props.reflectMode) return;
  const block = blockStates.value.find((b) => b.nodeId === nodeId);
  if (!block) return;
  if (tag === "reopen" && block.drill) {
    emit("reopen-drill", { threadId: block.drill.threadId });
    return;
  }
  flushText();
  emit("drill-span", {
    title: text,
    selectionStart: block.start,
    selectionEnd: block.end,
    selectedText: text,
    tag: tag === "reopen" ? undefined : tag,
  });
}

/** Drill into the selection immediately (no tag — plain thread). */
function focusSelection() {
  if (!selectionState.value) return;
  const title = selectionState.value.text;
  // Flush THIS pad to the store before descending — while viewThreadId still
  // points here. Otherwise a pending debounced edit would flush on unmount AFTER
  // the descend and land stale text on the freshly-seeded sub-pad.
  flushText();
  emit("drill-span", {
    title,
    selectionStart: selectionState.value.start,
    selectionEnd: selectionState.value.end,
    selectedText: selectionState.value.text,
  });
  dismissSelection();
}

let titleResizeObserver = null;

/** Keep the title textarea exactly as tall as its content: it sits on one line
 *  when short (reads as a heading) and wraps into a multi-line quote when long.
 *  Reset to "auto" first so it can shrink as well as grow. */
function autoGrowTitle() {
  const el = titleRef.value;
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${Math.max(el.scrollHeight, 1)}px`;
}

/** Measure on the NEXT tick, after Vue has patched the length-driven mode class
 *  (heading↔quote). Measuring synchronously in @input reads scrollHeight at the
 *  pre-flip font size, mis-sizing the field exactly when the mode changes. */
function scheduleAutoGrow() {
  nextTick(autoGrowTitle);
}

/** Commit the title (on blur / Enter / flush). Independent of the body text.
 *  The title is one conceptual line, so any newlines a paste smuggled into the
 *  textarea collapse to a single space before committing. */
function commitTitle() {
  const next = localTitle.value.replace(/\s*[\r\n]+\s*/g, " ").trim();
  if (next !== localTitle.value) {
    localTitle.value = next; // reflect the cleanup back into the field
    nextTick(autoGrowTitle);
  }
  if (next !== (props.title ?? "")) emit("update:title", next);
}

function handleTitleKeydown(e) {
  if (e.key !== "Enter") return;
  e.preventDefault(); // never insert a newline; Enter commits and leaves the field
  e.target.blur(); // blur commits via @blur
  // ...and carries on into the text, so you can start writing straight away.
  if (!props.readOnly) nextTick(() => editor.value?.commands.focus("end"));
}

function flushText() {
  clearTimeout(textDebounceTimer);
  textDebounceTimer = null;
  const ed = editor.value;
  if (ed) {
    const json = ed.getJSON();
    const text = docJSONToText(json);
    const nodes = docJSONToNodes(json);
    if (text !== (props.thinkPad?.text ?? "")) emit("update:text", text, props.padLocator, nodes);
    emit("update:nodes", nodes, props.padLocator);
  }
  commitTitle();
}

// A freshly-mounted active pad (cold launch, or switching documents) focuses
// the body so the user can type immediately. The active-watch only fires on
// transitions, so the initial mount needs its own focus.
function focusPad() {
  programmaticFocus = true;
  editor.value?.commands.focus("end");
}

// Resolves a pending selection (set during mouse-drag) once the mouse button
// is released. Attached to document so it fires even when the mouseup happens
// outside the editor element.
function handleDocMouseUp() {
  isMouseDown = false;
  if (!selectionPending) return;
  selectionPending = false;
  const ed = editor.value;
  if (!ed || !props.reflectMode) return;
  const { from, to } = ed.state.selection;
  if (from !== to) openSelectionPopover(ed.view, from, to);
}

onMounted(() => {
  document.addEventListener("mouseup", handleDocMouseUp);
  titleResizeObserver = new ResizeObserver(() => autoGrowTitle());
  nextTick(() => {
    autoGrowTitle();
    if (marginsRef.value) titleResizeObserver.observe(marginsRef.value);
  });
  if (props.active) nextTick(focusPad);
});

// Flush pending text/title when the panel unmounts (e.g. switching documents
// via the Open… picker remounts the panel) so nothing in the debounce buffer
// is lost. useEditor tears the editor down on unmount on its own.
onBeforeUnmount(() => {
  document.removeEventListener("mouseup", handleDocMouseUp);
  titleResizeObserver?.disconnect();
  titleResizeObserver = null;
  clearTimeout(hoverHideTimer);
  flushText();
});

defineExpose({ flushText, dismissSelection });
</script>

<template>
  <div
    class="thinkpad-panel d-flex flex-column w-100 h-100 min-h-0 min-w-0"
    :class="{
      'thinkpad-panel--embedded': embedded,
      'thinkpad-panel--card': !embedded,
      'thinkpad-panel--expanded': expanded && !embedded,
      'thinkpad-panel--writing': !reflectMode && !readOnly && !embedded,
      'thinkpad-panel--inserting': canInsert && !reflectMode && !readOnly,
      'thinkpad-panel--paged': paged,
      'thinkpad-panel--selecting': !!selecting,
    }"
  >
    <div v-if="!embedded" class="thinkpad-panel__bar d-flex align-center flex-shrink-0">
      <Teleport defer to="#thinkpad-bar-host" :disabled="!barInAppBar">
      <!-- Reflect reads in pages by default; Document is one long scroll (Revision 31). -->
      <button
        v-if="reflectMode"
        type="button"
        class="thinkpad-reveal-chip thinkpad-view-toggle"
        :title="paged ? 'Switch to Document view (one scroll)' : 'Switch to Pages view'"
        @click="toggleReflectView"
      >
        <v-icon :icon="paged ? 'mdi-book-open-page-variant-outline' : 'mdi-text-long'" size="13" />
        <span class="thinkpad-chip-full">{{ paged ? "Pages" : "Document" }}</span>
      </button>
      <button
        v-if="hiddenCount"
        type="button"
        class="thinkpad-reveal-chip"
        :title="`Show ${hiddenCount} hidden`"
        @click="emit('reveal-hidden')"
      >
        <v-icon icon="mdi-eye-off-outline" size="13" />
        <span>{{ hiddenCount }} hidden</span>
      </button>
      <v-menu v-if="threadMenu && drillThreads.length && reflectMode" location="bottom start" offset="4">
        <template #activator="{ props: menuProps }">
          <button
            type="button"
            class="thinkpad-reveal-chip"
            v-bind="menuProps"
            :title="`${drillThreads.length} thread${drillThreads.length !== 1 ? 's' : ''}, ${unresolvedThreadCount} not resolved`"
          >
            <v-icon icon="mdi-call-split" size="13" />
            <span class="thinkpad-chip-full">{{ drillThreads.length }} thread{{ drillThreads.length !== 1 ? 's' : '' }}<template v-if="unresolvedThreadCount"> · {{ unresolvedThreadCount }} open</template></span>
            <span class="thinkpad-chip-short">{{ drillThreads.length }}<template v-if="unresolvedThreadCount"> · {{ unresolvedThreadCount }} open</template></span>
          </button>
        </template>
        <v-list density="compact" min-width="220" max-width="280" max-height="320">
          <v-list-subheader>Threads</v-list-subheader>
          <v-list-item
            v-for="drill in drillThreads"
            :key="drill.threadId"
            @click="emit('reopen-drill', { threadId: drill.threadId })"
          >
            <template #prepend>
              <v-icon
                :icon="drillTagIcon(drill.tag)"
                :color="drillTagColor(drill.tag, drill.completed)"
                size="14"
              />
            </template>
            <v-list-item-title class="text-body-medium text-truncate">{{ drill.title }}</v-list-item-title>
            <v-list-item-subtitle class="text-body-small">
              {{ drill.disposition === "parked" && drill.status !== "resolved" ? "set aside" : THREAD_STATUS_LABEL[drill.status] ?? "" }}<template v-if="drill.caveats"> · {{ drill.caveats }} caveat{{ drill.caveats === 1 ? "" : "s" }}</template>
            </v-list-item-subtitle>
          </v-list-item>
        </v-list>
      </v-menu>
      <v-spacer />
      <slot name="bar-end" />
      </Teleport>
    </div>
    <div ref="bodyRef" class="thinkpad-panel__body flex-grow-1">
      <!-- Margin frame: inset from the paper edge (card mode). Content scrolls inside
           __content only — the gutter is structural space, not padding on a scroller. -->
      <div ref="marginsRef" class="thinkpad-panel__margins">
        <header ref="headerRef" class="thinkpad-panel__header" :class="{ 'thinkpad-panel__header--away': paged && page > 1 }">
          <!-- Title lives in the margin frame (not the scroller) so it stays aligned
               with the writing column and remains visible while the body scrolls. -->
          <slot name="title">
            <textarea
              v-if="!embedded"
              ref="titleRef"
              v-model="localTitle"
              rows="1"
              class="thinkpad-title"
              :class="`thinkpad-title--${titleMode}`"
              placeholder="Untitled"
              aria-label="Document title"
              :readonly="readOnly"
              @input="scheduleAutoGrow"
              @blur="commitTitle"
              @keydown="handleTitleKeydown"
            />
          </slot>
          <p
            v-if="currentStepTitle && !embedded"
            class="thinkpad-panel__step-caption text-body-small text-medium-emphasis text-truncate"
          >
            {{ currentStepTitle }}
          </p>
        </header>
        <div ref="scrollRef" class="thinkpad-panel__scroll" :style="pagedStyle">
          <div
            ref="editorWrapRef"
            class="thinkpad-editor-wrap"
            :class="{ 'thinkpad-editor-wrap--with-gutter': reflectMode && gutterRows.length }"
          >
            <div class="thinkpad-editor-wrap__body">
              <div
                ref="editorHostRef"
                class="thinkpad-editor"
                :class="{ 'thinkpad-editor--focus-mode': reflectMode && activeBlockIdx !== null }"
              >
                <EditorContent v-if="editor" :editor="editor" class="thinkpad-editor__content" />
              </div>
            </div>
            <!-- The + beside the line being written: run a routine here (its result lands after this paragraph).
                 mousedown is held so the editor keeps its cursor while the + is tapped. -->
            <button
              v-if="insertCaret"
              type="button"
              class="thinkpad-insert"
              :style="{ top: `${insertCaret.top}px` }"
              aria-label="Run a routine here"
              title="Run a routine here"
              @mousedown.prevent
              @click="insertHere"
            >
              <v-icon icon="mdi-plus" size="18" />
            </button>
            <IdeaGutter
              v-if="reflectMode && gutterRows.length"
              :rows="gutterRows"
              :editor="editor"
              :wrap-el="editorWrapRef"
              @peek="handleIdeaPeek"
            />
          </div>
        </div>
      </div>

      <!-- Mini tag picker — replaces the 9-move palette. Three glyphs represent
           the user's stance; picking one drills in immediately with that tag.
           Re-open entries appear first when a drill already exists for this span. -->
      <div
        v-if="selectionState"
        ref="popoverRef"
        class="thinkpad-mini-picker"
        :style="popoverStyle"
        role="menu"
        aria-label="Tag this thought"
      >
        <template v-if="overlappingDrills.length">
          <button
            v-for="drill in overlappingDrills"
            :key="drill.threadId"
            type="button"
            class="thinkpad-mini-picker__reopen"
            :title="drill.hasWork ? 'Continue your previous work' : 'Untouched — re-enter'"
            @click="refocusDrill(drill)"
          >
            <v-icon icon="mdi-arrow-top-right-thick" size="13" />
            <span>{{ drill.title }}</span>
          </button>
          <div class="thinkpad-mini-picker__sep" />
        </template>

        <!-- Pick words inside the paragraph (Revision 56): the unit it covers, and
             each edge moved by one word. Shown when a paragraph was tapped, on a phone. -->
        <div v-if="selectionState.pick && phoneWidth" class="thinkpad-pick-lens">
          <div class="thinkpad-pick-units" role="group" aria-label="Pick">
            <button
              v-for="u in PICK_UNITS"
              :key="u.id"
              type="button"
              class="thinkpad-pick-unit"
              :class="{ 'thinkpad-pick-unit--on': pickUnit === u.id }"
              :aria-pressed="pickUnit === u.id"
              :aria-label="u.title"
              :title="u.title"
              @click="snapSelection(u.id)"
            >{{ u.label }}</button>
          </div>
          <div class="thinkpad-pick-edges">
            <span class="thinkpad-pick-edge">
              <button type="button" class="thinkpad-pick-nudge" aria-label="Start one word earlier" title="Start one word earlier" @click="nudgeSelection('start', -1)"><v-icon icon="mdi-chevron-left" size="18" /></button>
              <button type="button" class="thinkpad-pick-nudge" aria-label="Start one word later" title="Start one word later" @click="nudgeSelection('start', 1)"><v-icon icon="mdi-chevron-right" size="18" /></button>
            </span>
            <span class="thinkpad-pick-edge">
              <button type="button" class="thinkpad-pick-nudge" aria-label="End one word earlier" title="End one word earlier" @click="nudgeSelection('end', -1)"><v-icon icon="mdi-chevron-left" size="18" /></button>
              <button type="button" class="thinkpad-pick-nudge" aria-label="End one word later" title="End one word later" @click="nudgeSelection('end', 1)"><v-icon icon="mdi-chevron-right" size="18" /></button>
            </span>
          </div>
        </div>

        <!-- The moves: each runs its routine on the passage in one tap (Revision 79). -->
        <div v-if="moves.length" class="thinkpad-pick-moves" role="group" aria-label="Work this passage through a routine">
          <button
            v-for="m in moves"
            :key="m.id"
            type="button"
            :class="['thinkpad-pick-move', m.tag ? `thinkpad-pick-move--${m.tag}` : '']"
            :title="`${m.label}: work this passage through its routine`"
            :aria-label="m.label"
            @click="drillWithMove(m)"
          >
            <span class="thinkpad-pick-move__name">{{ m.label }}</span>
            <span v-if="m.when" class="thinkpad-pick-move__when">{{ m.when }}</span>
          </button>
        </div>
        <div class="thinkpad-mini-picker__glyphs">
          <button
            v-if="canInsert"
            type="button"
            class="thinkpad-tag-btn"
            title="Work this passage through any routine"
            aria-label="A routine…"
            @click="routineOnSelection"
          >
            <v-icon icon="mdi-playlist-play" size="16" />
            <span class="thinkpad-tag-name">A routine…</span>
          </button>
          <button
            type="button"
            class="thinkpad-tag-btn thinkpad-tag-btn--thread"
            title="Thread — open a sub-pad without tagging"
            aria-label="Thread"
            @click="focusSelection"
          >
            <v-icon icon="mdi-arrow-top-right" size="16" />
            <span class="thinkpad-tag-name">Thread</span>
          </button>
          <v-menu location="bottom end" offset="4" content-class="thinkpad-pick-more">
            <template #activator="{ props: moreProps }">
              <button type="button" class="thinkpad-tag-btn" aria-label="More for this passage" title="More" v-bind="moreProps">
                <v-icon icon="mdi-dots-horizontal" size="16" />
              </button>
            </template>
            <v-list density="compact" min-width="200">
              <template v-if="selectedBlockIdx !== null">
                <v-list-item prepend-icon="mdi-arrow-up" title="Move up" :disabled="selectedBlockIdx === 0" @click="reorderBlockUp" />
                <v-list-item prepend-icon="mdi-arrow-down" title="Move down" :disabled="selectedBlockIdx >= (candidateSpans?.length ?? 0) - 1" @click="reorderBlockDown" />
              </template>
              <v-list-item v-if="selectedIdea" prepend-icon="mdi-format-indent-decrease" title="Ungroup evidence" @click="ungroupSelected" />
              <v-list-item v-if="selectedUnitId" prepend-icon="mdi-checkbox-multiple-marked-circle-outline" title="Select paragraphs" @click="selectParagraphs" />
              <template v-if="!overlappingDrills.length">
                <v-list-item prepend-icon="mdi-link-variant" title="Link" @click="linkSelection" />
                <v-list-item prepend-icon="mdi-book-search-outline" title="Needs source" @click="sourceSelection" />
                <v-list-item prepend-icon="mdi-send-outline" title="Send…" @click="sendSelection" />
                <v-list-item prepend-icon="mdi-eye-off-outline" title="Hide from view" @click="hideSelection" />
              </template>
            </v-list>
          </v-menu>
          <button
            type="button"
            class="thinkpad-mini-picker__dismiss"
            title="Dismiss"
            aria-label="Dismiss"
            @click="dismissSelection"
          >
            <v-icon icon="mdi-close" size="16" />
          </button>
        </div>
      </div>

      <!-- Hover tag picker — appears over an existing annotated span on hover,
           letting the user change the stance tag without opening the drill. -->
      <div
        v-if="hoveredAnnotationId && !selectionState"
        ref="hoverPickerRef"
        class="thinkpad-hover-picker"
        :style="hoverPickerStyle"
        role="menu"
        aria-label="Change stance tag"
        @mouseenter="clearHoverTimer"
        @mouseleave="scheduleHoverHide"
      >
        <button
          v-for="m in tagMoves"
          :key="m.tag"
          type="button"
          :class="['thinkpad-tag-btn', `thinkpad-tag-btn--${m.tag}`, 'thinkpad-tag-btn--sm']"
          :title="m.label"
          @click="changeAnnotationTag(m.tag)"
        >
          <span class="thinkpad-tag-glyph">{{ m.glyph }}</span>
        </button>
        <div class="thinkpad-mini-picker__sep thinkpad-mini-picker__sep--v" />
        <button
          type="button"
          class="thinkpad-tag-btn thinkpad-tag-btn--sm"
          title="Clear tag"
          @click="changeAnnotationTag(null)"
        >
          <v-icon icon="mdi-close" size="11" />
        </button>
      </div>
    </div>
    <!-- Page turner for Reflect's Pages view: swipe, tap, or arrow keys. -->
    <div v-if="paged && pageCount > 1" class="thinkpad-page-nav" role="group" aria-label="Pages">
      <button type="button" class="thinkpad-page-nav__btn" :disabled="page <= 1" aria-label="Previous page" @click="turnPage(-1)">
        <v-icon icon="mdi-chevron-left" size="18" />
      </button>
      <span class="thinkpad-page-nav__label">{{ page }} / {{ pageCount }}</span>
      <button type="button" class="thinkpad-page-nav__btn" :disabled="page >= pageCount" aria-label="Next page" @click="turnPage(1)">
        <v-icon icon="mdi-chevron-right" size="18" />
      </button>
    </div>
    <footer v-if="!embedded" class="thinkpad-panel__footer">
      <slot name="footer" />
    </footer>
  </div>
</template>

<style scoped>
/* Default surface: a document page (Google-Docs-like paper). The owning route
   sizes it to Letter proportions and centers it; here we paint the paper chrome.
   __body fills the sheet; __margins is the inset frame; __header + __scroll. */
.thinkpad-panel--card {
  --thinkpad-chrome-height: 32px;
  --thinkpad-footer-height: 44px;
  --thinkpad-margin-inset: v-bind(pageMarginInset);
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  background: rgb(var(--v-theme-surface));
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 3px;
  overflow: hidden;
}

/* Chrome trim — overlaid on the sheet edge so it does not steal document height. */
.thinkpad-panel--card .thinkpad-panel__bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 2;
  height: var(--thinkpad-chrome-height);
  min-height: var(--thinkpad-chrome-height);
  padding: 4px 8px;
  box-sizing: border-box;
  background: rgb(var(--v-theme-surface));
  border-bottom: var(--ms-border);
}

.thinkpad-panel--card .thinkpad-panel__body {
  position: absolute;
  top: var(--thinkpad-chrome-height);
  right: 0;
  bottom: var(--thinkpad-footer-height);
  left: 0;
  flex: none;
  width: auto;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.thinkpad-panel--card .thinkpad-panel__footer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: var(--thinkpad-footer-height);
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding: 0 12px;
  border-top: 1px solid rgba(var(--v-border-color), calc(var(--v-border-opacity) * 0.6));
  background: rgba(var(--v-theme-surface), 0.96);
  z-index: 2;
}

.thinkpad-panel--card .thinkpad-reveal-chip {
  padding: 2px 8px;
  font-size: 0.68rem;
}

/* Writing frame — one margin token for inset, vertical gaps, and chrome offset. */
.thinkpad-panel--card .thinkpad-panel__margins {
  position: absolute;
  top: 0;
  right: var(--thinkpad-margin-inset);
  bottom: 0;
  left: var(--thinkpad-margin-inset);
  display: flex;
  flex-direction: column;
  gap: 0;
  padding-top: var(--thinkpad-margin-inset);
  min-width: 0;
  min-height: 0;
}

.thinkpad-panel--embedded .thinkpad-panel__margins {
  position: static;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.thinkpad-panel__header {
  flex-shrink: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--thinkpad-margin-inset, 0);
  margin: 0;
  padding: 0;
}

.thinkpad-panel--card .thinkpad-panel__header {
  position: relative;
  z-index: 1;
  gap: var(--thinkpad-margin-inset);
  padding-bottom: var(--thinkpad-margin-inset);
  background: rgb(var(--v-theme-surface));
}

.thinkpad-panel--card .thinkpad-panel__header .thinkpad-title,
.thinkpad-panel--card .thinkpad-panel__header :deep(.thinkpad-quote),
.thinkpad-panel--card .thinkpad-panel__step-caption {
  margin: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.thinkpad-panel--card .thinkpad-panel__header :deep(.thinkpad-quote) {
  display: block;
  padding-inline-start: 0.85rem;
  border-inline-start: 3px solid rgba(var(--v-theme-primary), 0.5);
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-family: var(--font-sans);
  font-size: 1.15rem;
  font-style: italic;
  font-weight: 500;
  line-height: 1.4;
  white-space: normal;
}

/* A long source passage is shortened to three lines (tap to expand). */
.thinkpad-panel--card .thinkpad-panel__header :deep(.thinkpad-quote--clamped) {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  overflow: hidden;
}

.thinkpad-panel__scroll {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  overflow-y: auto;
}

/* Pull the scroller under the title band so content passes beneath its shadow. */
.thinkpad-panel--card .thinkpad-panel__scroll {
  margin-top: calc(-1 * var(--thinkpad-margin-inset));
  padding-top: var(--thinkpad-margin-inset);
}

/* Reveal chip — an unobtrusive cue that some text is hidden; click to show all. */
.thinkpad-reveal-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border: 0;
  border-radius: 999px;
  background: rgba(var(--v-theme-on-surface), 0.06);
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-family: var(--font-sans);
  font-size: 0.72rem;
  cursor: pointer;
  transition: background-color 0.13s ease, color 0.13s ease;
}

.thinkpad-reveal-chip:hover {
  background: rgba(var(--v-theme-primary), 0.12);
  color: rgb(var(--v-theme-primary));
}


/* Re-open items in the popover: a distinct accent vs the "new drill" item. */
.thinkpad-selection-popover__action--reopen :deep(.v-list-item-title) {
  color: rgb(var(--v-theme-primary));
  font-weight: 500;
}

.thinkpad-panel__body {
  position: relative;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.thinkpad-panel--embedded .thinkpad-panel__body {
  min-height: 8rem;
}

/* Inline document title — in the margin frame header, above the scrolling body.
   Editing it never touches the body text.
   It's a textarea (not an input) so a long title can wrap: short titles read as
   a heading, long ones condense into a quote (see the --heading / --quote
   variants, chosen by length in titleDisplayMode). */
.thinkpad-title {
  flex-shrink: 0;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: var(--font-sans);
  outline: none;
  /* textarea-as-title: hug the content, no scrollbar or drag handle */
  display: block;
  resize: none;
  overflow: hidden;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  word-break: break-word;
  /* No transition on font-size/padding: the heading↔quote switch must be
     instant so autoGrowTitle measures scrollHeight at the final font size
     (a mid-transition measurement would mis-size the textarea height). */
}

/* Short title → a deliberate heading. */
.thinkpad-title--heading {
  font-size: clamp(1.35rem, 1rem + 2vw, 1.75rem);
  font-weight: 600;
  font-style: normal;
  line-height: 1.25;
  letter-spacing: -0.01em;
  min-height: calc(clamp(1.35rem, 1rem + 2vw, 1.75rem) * 1.25);
}

/* Long title → condensed into a pulled quote: smaller, italic, and accented with
   a left rule. Mirrors the read-only sub-pad quote (.thinkpad-quote) so every
   "quote" surface reads the same, whether editable or not. */
.thinkpad-title--quote {
  padding-inline-start: 0.85rem;
  border-inline-start: 3px solid rgba(var(--v-theme-primary), 0.5);
  font-size: 1.2rem;
  font-weight: 500;
  font-style: italic;
  line-height: 1.4;
  letter-spacing: normal;
  min-height: calc(1.2rem * 1.4);
}

.thinkpad-title::placeholder {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-weight: 600;
  font-style: normal;
}

/* The TipTap writing surface grows with content; __scroll is the scrollport. */
.thinkpad-editor {
  position: relative;
  min-height: 12rem;
  min-width: 0;
}

.thinkpad-panel--embedded .thinkpad-editor {
  min-height: 7rem;
}

.thinkpad-editor :deep(.ProseMirror) {
  min-height: 12rem;
  outline: none;
  font-family: var(--font-sans);
  font-size: 1rem;
  line-height: 1.65;
  letter-spacing: normal;
  tab-size: 2;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  word-break: break-word;
  caret-color: rgb(var(--v-theme-primary));
  color: inherit;
}

.thinkpad-panel--embedded .thinkpad-editor :deep(.ProseMirror) {
  min-height: 7rem;
}

/* Paragraphs get the same space between them in both modes (Revision 35); the
   gaps used to come from an invisible row of chips that only sometimes wrapped. */
.thinkpad-editor :deep(.ProseMirror p) {
  margin: 0 0 0.8em;
  position: relative;
}

/* Placeholder: the empty paragraph renders the prompt via a ::before overlay. */
.thinkpad-editor :deep(.ProseMirror p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  pointer-events: none;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

/* Annotation highlights — painted by the ThinkPadHighlights decoration plugin
   (decoration spans live inside the editor DOM, hence :deep). */
.thinkpad-editor :deep(.thinkpad-hl) {
  border-radius: 3px;
}

/* A passage with a thread on it: tinted, with a solid underline (the dashed one
   is every paragraph's in Reflect). Resolved threads turn green. */
/* !important: the mark shares its element with the paragraph's own Reflect
   underline, whose rule comes later. */
.thinkpad-editor :deep(.thinkpad-hl--anchored) {
  background: rgba(var(--v-theme-primary), 0.16) !important;
  border-bottom: 2px solid rgba(var(--v-theme-primary), 0.8) !important;
  cursor: pointer;
}

.thinkpad-editor :deep(.thinkpad-hl--resolved) {
  background: rgba(var(--v-theme-success), 0.13) !important;
  border-bottom: 2px solid rgba(var(--v-theme-success), 0.65) !important;
  cursor: pointer;
}

/* Hidden span: a pure visibility toggle — collapse it out of the document flow.
   The text stays in the model; revealing drops the marker and it reappears. */
.thinkpad-editor :deep(.thinkpad-hl--link),
.thinkpad-editor :deep(.thinkpad-url) {
  color: rgb(var(--v-theme-primary));
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  cursor: pointer;
}

.thinkpad-editor :deep(.thinkpad-hl--quote) {
  font-style: italic;
  color: rgba(var(--v-theme-on-surface), 0.78);
  border-left: 3px solid rgba(var(--v-theme-primary), 0.5);
  padding-left: 8px;
  cursor: pointer;
}

.thinkpad-editor :deep(.thinkpad-theme) {
  font-weight: 600;
  color: rgb(var(--v-theme-primary));
}

.thinkpad-editor :deep(.thinkpad-hl--source) {
  text-decoration: underline wavy rgba(var(--v-theme-warning), 0.8);
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
}

.thinkpad-editor :deep(.thinkpad-hl--hidden) {
  display: none;
}

/* Candidate spans — paragraph blocks surfaced as suggestion handles in cultivate
   mode. Neutral tone (not blue/green) signals "available to declare" vs committed. */
.thinkpad-editor :deep(.thinkpad-hl--candidate) {
  background: rgba(var(--v-theme-on-surface), 0.05);
  border-bottom: 1px dashed rgba(var(--v-theme-on-surface), 0.22);
  border-radius: 2px;
  cursor: pointer;
}

.thinkpad-editor:not(.thinkpad-editor--focus-mode) :deep(.thinkpad-hl--candidate:hover) {
  background: rgba(var(--v-theme-on-surface), 0.09);
  border-bottom-color: rgba(var(--v-theme-on-surface), 0.4);
}

/* Single-block viewing strategy for reflect mode.
   When a block is hovered or clicked, dim the entire editor body and restore
   only the focused span. Color inheritance makes this work: .ProseMirror sets
   a low-opacity text color; the focused span overrides it inline. */
.thinkpad-editor--focus-mode :deep(.ProseMirror) {
  color: rgba(var(--v-theme-on-surface), 0.28);
  transition: color 0.12s ease;
}

.thinkpad-editor--focus-mode :deep(.thinkpad-hl--candidate-focused) {
  color: rgba(var(--v-theme-on-surface), 0.87);
  background: rgba(var(--v-theme-on-surface), 0.07);
  border-bottom: 1px dashed rgba(var(--v-theme-on-surface), 0.45);
}

.thinkpad-editor--focus-mode :deep(.thinkpad-hl--candidate-receded) {
  color: rgba(var(--v-theme-on-surface), 0.16);
  background: rgba(var(--v-theme-on-surface), 0.02);
  border-bottom-color: rgba(var(--v-theme-on-surface), 0.07);
  cursor: pointer;
}

/* ── Mini picker (on fresh selection) ───────────────────────────────── */
.thinkpad-mini-picker {
  position: fixed;
  z-index: 200;
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: rgb(var(--v-theme-surface));
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 10px;
  padding: 6px;
  min-width: 210px;
  max-width: min(640px, calc(100vw - 32px));
  width: max-content;
}

.thinkpad-mini-picker__glyphs {
  display: flex;
  align-items: center;
  gap: 3px;
}

.thinkpad-pick-moves {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 4px;
}

.thinkpad-pick-move {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-height: 44px;
  padding: 6px 10px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font-family: var(--font-sans);
  text-align: start;
  cursor: pointer;
}

.thinkpad-pick-move__name {
  font-size: 0.9rem;
  font-weight: 500;
}

.thinkpad-pick-move__when {
  font-size: 0.78rem;
  color: rgba(var(--v-theme-on-surface), 0.62);
  white-space: normal;
}

.thinkpad-mini-picker__sep {
  height: 1px;
  background: rgba(var(--v-border-color), var(--v-border-opacity));
  margin: 3px 0;
}

.thinkpad-mini-picker__sep--v {
  width: 1px;
  height: 20px;
  margin: 0 2px;
}

.thinkpad-mini-picker__reopen {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  padding: 4px 6px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font-family: var(--font-sans);
  font-size: 0.74rem;
  cursor: pointer;
  width: 100%;
}

.thinkpad-mini-picker__reopen span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.4;
}

.thinkpad-mini-picker__reopen:hover {
  background: rgba(var(--v-theme-primary), 0.1);
}

.thinkpad-mini-picker__dismiss {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  cursor: pointer;
  margin-left: auto;
}

.thinkpad-mini-picker__dismiss:hover {
  background: rgba(var(--v-theme-on-surface), 0.08);
  color: rgba(var(--v-theme-on-surface), 0.7);
}

.thinkpad-mini-picker__hide-row {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  padding-top: 1px;
}

.thinkpad-mini-picker__hide-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 5px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-family: var(--font-sans);
  font-size: 0.72rem;
  cursor: pointer;
}

.thinkpad-mini-picker__hide-link:hover {
  background: rgba(var(--v-theme-on-surface), 0.07);
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

/* ── Tag buttons (shared by mini picker + hover picker) ─────────────── */
.thinkpad-tag-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 7px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.75);
  font-family: var(--font-sans);
  font-size: 0.78rem;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.12s, border-color 0.12s, color 0.12s;
  flex-shrink: 0;
}

.thinkpad-tag-name {
  font-size: 0.875rem;
  margin-inline-start: 6px;
}

.thinkpad-tag-btn--sm {
  padding: 4px 7px;
  font-size: 0.74rem;
}

.thinkpad-tag-glyph {
  font-size: 1em;
  font-weight: 600;
  line-height: 1;
}

.thinkpad-tag-label {
  font-size: 0.72rem;
}

/* Question — blue/indigo */
.thinkpad-tag-btn--question {
  border-color: rgba(var(--v-theme-primary), 0.35);
  color: rgb(var(--v-theme-primary));
}
.thinkpad-tag-btn--question:hover {
  background: rgba(var(--v-theme-primary), 0.12);
  border-color: rgba(var(--v-theme-primary), 0.6);
}

/* Expand — amber/warning */
.thinkpad-tag-btn--expand {
  border-color: rgba(var(--v-theme-warning), 0.4);
  color: rgb(var(--v-theme-warning));
}
.thinkpad-tag-btn--expand:hover {
  background: rgba(var(--v-theme-warning), 0.12);
  border-color: rgba(var(--v-theme-warning), 0.65);
}

/* Converge / Flag — green */
.thinkpad-tag-btn--converge {
  border-color: rgba(var(--v-theme-success), 0.4);
  color: rgb(var(--v-theme-success));
}
.thinkpad-tag-btn--converge:hover {
  background: rgba(var(--v-theme-success), 0.12);
  border-color: rgba(var(--v-theme-success), 0.65);
}

/* Thread (no-tag drill) — neutral */
.thinkpad-tag-btn--thread {
  border-color: rgba(var(--v-border-color), var(--v-border-opacity));
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.thinkpad-tag-btn--thread:hover {
  background: rgba(var(--v-theme-on-surface), 0.07);
}

.thinkpad-tag-btn:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 1px;
}

/* ── Tag-colored highlights inside the editor ───────────────────────── */
.thinkpad-editor :deep(.thinkpad-hl--tag-question) {
  background: rgba(var(--v-theme-primary), 0.14);
  border-bottom: 2px solid rgba(var(--v-theme-primary), 0.55);
}

.thinkpad-editor :deep(.thinkpad-hl--tag-expand) {
  background: rgba(var(--v-theme-warning), 0.13);
  border-bottom: 2px solid rgba(var(--v-theme-warning), 0.5);
}

.thinkpad-editor :deep(.thinkpad-hl--tag-converge) {
  background: rgba(var(--v-theme-success), 0.13);
  border-bottom: 2px solid rgba(var(--v-theme-success), 0.5);
}

/* ── Hover picker (over existing annotated span) ────────────────────── */
.thinkpad-hover-picker {
  position: fixed;
  z-index: 201;
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 4px 6px;
  background: rgb(var(--v-theme-surface));
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 8px;
}

/* Re-open action inside the popover */
.thinkpad-selection-popover__action--reopen :deep(.v-list-item-title) {
  color: rgb(var(--v-theme-primary));
}

/* ── The outline (Revision 81): evidence indented under its idea ───────── */
.thinkpad-editor :deep(p.thinkpad-evidence) {
  border-left: 2px solid rgba(var(--v-theme-primary), 0.35);
  padding-left: 12px;
}
.thinkpad-editor :deep(p.thinkpad-evidence--d1) { margin-left: 4px; }
.thinkpad-editor :deep(p.thinkpad-evidence--d2) { margin-left: 20px; }
.thinkpad-editor :deep(p.thinkpad-evidence--d3) { margin-left: 36px; }
.thinkpad-editor :deep(p.thinkpad-evidence--d4) { margin-left: 52px; }
.thinkpad-editor :deep(p.thinkpad-evidence--folded) { display: none; }
.thinkpad-editor :deep(.thinkpad-fold) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  min-height: 28px;
  margin-right: 6px;
  padding: 0 8px;
  border: 1px solid rgba(var(--v-theme-primary), 0.5);
  border-radius: 14px;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font-size: 0.8rem;
  line-height: 1;
  vertical-align: 2px;
  cursor: pointer;
  user-select: none;
}

/* ── Block action widgets ────────────────────────────────────────────── */
/* The widget is a Decoration.widget inserted at the end of each paragraph
   by ThinkPadBlockActions. It lives inside <p> so p:hover reveals it.
   CSS handles show/hide — no JS hover tracking required.               */

.thinkpad-editor :deep(.thinkpad-block-actions) {
  /* Shown in the space under the paragraph; never takes up a line itself. */
  position: absolute;
  left: 0;
  top: calc(100% - 2px);
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  opacity: 0;
  pointer-events: none;
  user-select: none;
  white-space: nowrap;
  transition: opacity 0.12s ease;
}

.thinkpad-editor :deep(p:hover .thinkpad-block-actions),
.thinkpad-editor :deep(.thinkpad-block-actions:focus-within) {
  opacity: 1;
  pointer-events: auto;
}

.thinkpad-editor :deep(.thinkpad-block-action) {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 20px;
  padding: 0 6px 0 5px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 4px;
  background: rgb(var(--v-theme-surface));
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-family: var(--font-sans);
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.1s, border-color 0.1s, color 0.1s;
}

.thinkpad-editor :deep(.thinkpad-block-action__glyph) {
  font-size: 0.74rem;
  font-weight: 600;
}

.thinkpad-editor :deep(.thinkpad-block-action__label) {
  font-size: 0.68rem;
  font-weight: 500;
  letter-spacing: 0.01em;
}

.thinkpad-editor :deep(.thinkpad-block-action--question) {
  color: rgb(var(--v-theme-primary));
  border-color: rgba(var(--v-theme-primary), 0.3);
}
.thinkpad-editor :deep(.thinkpad-block-action--question:hover) {
  background: rgba(var(--v-theme-primary), 0.1);
  border-color: rgba(var(--v-theme-primary), 0.55);
}

.thinkpad-editor :deep(.thinkpad-block-action--expand) {
  color: rgb(var(--v-theme-warning));
  border-color: rgba(var(--v-theme-warning), 0.35);
}
.thinkpad-editor :deep(.thinkpad-block-action--expand:hover) {
  background: rgba(var(--v-theme-warning), 0.1);
  border-color: rgba(var(--v-theme-warning), 0.6);
}

.thinkpad-editor :deep(.thinkpad-block-action--converge) {
  color: rgb(var(--v-theme-success));
  border-color: rgba(var(--v-theme-success), 0.35);
}
.thinkpad-editor :deep(.thinkpad-block-action--converge:hover) {
  background: rgba(var(--v-theme-success), 0.1);
  border-color: rgba(var(--v-theme-success), 0.6);
}

.thinkpad-editor :deep(.thinkpad-block-action--reopen) {
  color: rgb(var(--v-theme-primary));
  border-color: rgba(var(--v-theme-primary), 0.4);
}
.thinkpad-editor :deep(.thinkpad-block-action--reopen:hover) {
  background: rgba(var(--v-theme-primary), 0.1);
  border-color: rgba(var(--v-theme-primary), 0.65);
}

.thinkpad-editor-wrap {
  position: relative;
  --thinkpad-grid-gap: 10px;
}

/* A routine run at a point, still open: a row where its result will land. */
.thinkpad-editor :deep(.thinkpad-insert-row) {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  margin: 0 0 0.8em;
  padding: 6px 12px;
  border: 1px dashed rgba(var(--v-theme-primary), 0.45);
  border-radius: 8px;
  font: inherit;
  font-size: 0.9375rem;
  color: rgb(var(--v-theme-primary));
  text-align: left;
  background: rgba(var(--v-theme-primary), 0.05);
  cursor: pointer;
}
.thinkpad-editor :deep(.thinkpad-insert-row__name) {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}
.thinkpad-editor :deep(.thinkpad-insert-row__state) {
  font-size: 0.8125rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.thinkpad-editor :deep(.thinkpad-insert-row--aside) {
  border-color: rgba(var(--v-theme-on-surface), 0.25);
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  background: transparent;
}

/* Room on the right of the text for the + while writing, so it never covers words. */
.thinkpad-panel--inserting .thinkpad-editor :deep(.ProseMirror) {
  padding-right: 40px;
}
.thinkpad-insert {
  position: absolute;
  right: 0;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-top: -6px;
  border: 1px solid rgba(var(--v-theme-primary), 0.35);
  border-radius: 50%;
  color: rgb(var(--v-theme-primary));
  background: rgb(var(--v-theme-surface));
  cursor: pointer;
}
.thinkpad-insert::after {
  /* A 44px target around the 36px circle. */
  content: "";
  position: absolute;
  inset: -4px;
}

.thinkpad-editor-wrap--with-gutter {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 28px;
  column-gap: var(--thinkpad-grid-gap);
  align-items: start;
}

.thinkpad-editor-wrap__body {
  min-width: 0;
}

/* Phones: the footer holds the Writing/Reflect pill, whose buttons are 40px
   tall here for tapping; give the strip room so the pill is not clipped. */
@media (max-width: 600px) {
  .thinkpad-panel--card {
    --thinkpad-footer-height: 56px;
    --thinkpad-chrome-height: 48px; /* room for 40px bar actions (Synthesize, Quote) */
  }
}

/* Reflect, Pages view: the text area turns a page at a time instead of scrolling.
   The page turner gets its own strip under the text so it never covers a line. */
/* Only the current page shows: the text is moved up to the page's first line
   and clipped below its last whole line. The text area itself never scrolls. */
.thinkpad-panel--paged .thinkpad-panel__scroll {
  clip-path: inset(0 0 calc(100% - var(--page-visible, 100%)) 0);
}

.thinkpad-panel--paged .thinkpad-panel__scroll > * {
  transform: translateY(calc(-1 * var(--page-shift, 0px)));
}

.thinkpad-panel--paged .thinkpad-panel__scroll {
  overflow-y: hidden;
  margin-bottom: 44px;
  touch-action: pan-x pinch-zoom;
}

.thinkpad-panel__header--away {
  display: none !important;
}

/* Nothing in the bar (writing at the top level): no empty strip above the page. */
.thinkpad-panel--card:not(:has(.thinkpad-panel__bar button)) {
  --thinkpad-chrome-height: 0px !important;
}
.thinkpad-panel--card:not(:has(.thinkpad-panel__bar button)) .thinkpad-panel__bar {
  display: none !important;
}

.thinkpad-page-nav {
  position: absolute;
  left: 50%;
  bottom: calc(var(--thinkpad-footer-height, 44px) + 2px);
  transform: translateX(-50%);
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px 6px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 999px;
  background: rgba(var(--v-theme-surface), 0.94);
}

.thinkpad-page-nav__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  min-height: 36px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.thinkpad-page-nav__btn:disabled { opacity: 0.3; cursor: default; }

.thinkpad-page-nav__label {
  min-width: 48px;
  text-align: center;
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
}

/* Phones, while writing: one continuous scroll. The title and the text scroll
   together instead of the text sliding under a fixed title (Revision 31). */
@media (max-width: 600px) {
  .thinkpad-panel--card.thinkpad-panel--writing .thinkpad-panel__margins {
    overflow-y: auto;
  }
  .thinkpad-panel--card.thinkpad-panel--writing .thinkpad-panel__scroll {
    flex: none;
    overflow: visible;
    margin-top: 0;
  }
}

/* Phones: the page is the screen. No card frame, border or shadow (Revision 32). */
@media (max-width: 600px) {
  .thinkpad-panel--card {
    border: none;
    border-radius: 0;
    box-shadow: none;
  }
}


/* Picking words inside a paragraph (Revision 56). */
.thinkpad-editor :deep(.thinkpad-pick) {
  background: rgba(var(--v-theme-primary), 0.26);
  border-radius: 3px;
}
.thinkpad-editor :deep(.thinkpad-pick-anchor) {
  box-shadow: inset 0 -2px 0 rgb(var(--v-theme-primary));
}
.thinkpad-pick-lens {
  display: grid;
  gap: 4px;
  padding-bottom: 6px;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--ms-border, rgba(var(--v-border-color), var(--v-border-opacity)));
}
.thinkpad-pick-units {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border: 1px solid var(--ms-border, rgba(var(--v-border-color), var(--v-border-opacity)));
  border-radius: 8px;
  overflow: hidden;
}
.thinkpad-pick-unit {
  min-height: 36px;
  border: 0;
  border-right: 1px solid var(--ms-border, rgba(var(--v-border-color), var(--v-border-opacity)));
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.8);
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}
.thinkpad-pick-unit:last-child { border-right: 0; }
.thinkpad-pick-unit--on {
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.1);
  font-weight: 500;
}
.thinkpad-pick-edges {
  display: flex;
  justify-content: space-between;
}
.thinkpad-pick-edge { display: inline-flex; gap: 2px; }
.thinkpad-pick-edge:first-child { border-left: 2px solid rgba(var(--v-theme-primary), 0.6); padding-left: 2px; }
.thinkpad-pick-edge:last-child { border-right: 2px solid rgba(var(--v-theme-primary), 0.6); padding-right: 2px; }
.thinkpad-pick-nudge {
  width: 40px;
  height: 36px;
  display: inline-grid;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.75);
  cursor: pointer;
}
.thinkpad-pick-nudge:hover { background: rgba(var(--v-theme-on-surface), 0.06); }
.thinkpad-mini-picker__glyphs .thinkpad-tag-btn { min-width: 36px; justify-content: center; }

/* Phones: thumb-size controls in the selection picker and the paragraph chips
   (at least 40px tall), the picker wraps inside the screen, and its second row
   reads as active, not greyed out. */
@media (max-width: 600px) {
  .thinkpad-mini-picker {
    max-width: calc(100vw - 16px);
    padding: 8px;
  }
  .thinkpad-mini-picker__glyphs {
    flex-wrap: wrap;
    gap: 6px;
  }
  .thinkpad-tag-btn,
  .thinkpad-tag-btn--sm {
    min-height: 40px;
    padding: 0 12px;
    font-size: 0.85rem;
  }
  .thinkpad-mini-picker__glyphs {
    flex-wrap: nowrap;
    justify-content: space-between;
  }
  .thinkpad-mini-picker__glyphs .thinkpad-tag-btn {
    min-width: 44px;
    padding: 0;
    font-size: 1rem;
  }
  .thinkpad-mini-picker__dismiss {
    min-width: 40px;
    min-height: 40px;
  }
  /* Docked above the Write / Reflect bar, so it never covers the words being
     picked (Revision 56). */
  .thinkpad-mini-picker:has(.thinkpad-pick-lens) {
    top: auto !important;
    bottom: calc(72px + env(safe-area-inset-bottom, 0px)) !important;
    left: 8px !important;
    right: 8px !important;
    width: auto;
    transform: none !important;
  }
  .thinkpad-mini-picker__hide-row {
    gap: 2px 6px;
  }
  .thinkpad-mini-picker__hide-link {
    min-height: 40px;
    padding: 0 10px;
    font-size: 0.82rem;
    color: rgba(var(--v-theme-on-surface), 0.78);
  }
  .thinkpad-mini-picker__sep--v {
    display: none;
  }
}

/* Devices without hover (phones): the paragraph chips are replaced by the
   selection picker (tap or select words), so they are not shown at all. */
@media (hover: none) {
  .thinkpad-editor :deep(.thinkpad-block-actions) {
    display: none;
  }
}

/* Bar chips: full labels on wide screens; on phones the Pages switch is an icon
   and the threads chip a count, so the one thin bar never overflows. */
.thinkpad-reveal-chip { white-space: nowrap; }
.thinkpad-chip-short { display: none; }
@media (max-width: 600px) {
  .thinkpad-chip-full { display: none; }
  .thinkpad-chip-short { display: inline; }
  .thinkpad-reveal-chip { min-height: 36px; min-width: 36px; justify-content: center; }
}

/* A result waiting for Next Draft, shown after the passage it will replace. */
.thinkpad-editor :deep(.thinkpad-staged-preview) {
  color: rgb(var(--v-theme-primary));
  font-style: italic;
  font-size: 0.92em;
  user-select: none;
}

/* Selecting in place (Revision 82): a circle at each paragraph's start; the
   whole paragraph is the tap target. Evidence under an idea goes with it. */
.thinkpad-panel--selecting .thinkpad-editor :deep(.ProseMirror) { user-select: none; -webkit-user-select: none; caret-color: transparent; }
.thinkpad-editor :deep(p.thinkpad-sel),
.thinkpad-editor :deep(p.thinkpad-sel-under) {
  position: relative;
  /* Inside the text's own width: a negative margin here made the page wider
     than a phone screen, so it slid sideways and clipped the circles. */
  padding: 8px 8px 8px 40px;
  box-sizing: border-box;
  max-width: 100%;
  border-radius: 10px;
  cursor: pointer;
  transition: background-color 120ms ease;
}
.thinkpad-editor :deep(p.thinkpad-sel--on),
.thinkpad-editor :deep(p.thinkpad-sel-under--on) { background: rgba(var(--v-theme-primary), 0.08); }
.thinkpad-editor :deep(p.thinkpad-sel--busy) { opacity: 0.5; cursor: default; }
.thinkpad-editor :deep(.thinkpad-sel__circle) {
  position: absolute;
  left: 8px;
  top: 10px;
  width: 22px;
  height: 22px;
  box-sizing: border-box;
  border: 2px solid rgba(var(--v-theme-on-surface), 0.4);
  border-radius: 50%;
}
.thinkpad-editor :deep(.thinkpad-sel__circle--on) {
  border-color: rgb(var(--v-theme-primary));
  background: rgb(var(--v-theme-primary)) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 12.5l4 4 8-9' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 14px no-repeat;
}
.thinkpad-editor :deep(.thinkpad-sel__circle--busy) { border-style: dashed; }

/* A synthesis not yet in the text, where it will land (Revision 82). */
.thinkpad-editor :deep(p.thinkpad-synth-hidden) { display: none; }
.thinkpad-editor :deep(.thinkpad-synth) {
  display: block;
  width: 100%;
  box-sizing: border-box;
  margin: 0 0 1em;
  font: inherit;
  color: inherit;
  text-align: left;
}
.thinkpad-editor :deep(.thinkpad-synth--compose) {
  padding: 12px 14px;
  border: 1.5px solid rgb(var(--v-theme-primary));
  border-radius: 12px;
  background: rgb(var(--v-theme-surface));
}
.thinkpad-editor :deep(.thinkpad-synth--open) {
  padding: 10px 12px;
  border: 1px dashed rgba(var(--v-theme-primary), 0.7);
  border-radius: 10px;
  background: rgba(var(--v-theme-primary), 0.05);
  cursor: pointer;
}
.thinkpad-editor :deep(.thinkpad-synth__label) {
  display: block;
  margin-bottom: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgb(var(--v-theme-primary));
}
.thinkpad-editor :deep(.thinkpad-synth__draft) { display: block; opacity: 0.85; }
.thinkpad-editor :deep(.thinkpad-synth__input) {
  display: block;
  width: 100%;
  min-height: 3.2em;
  padding: 0;
  border: 0;
  outline: none;
  resize: none;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 500;
  line-height: 1.5;
}
.thinkpad-editor :deep(.thinkpad-synth__count) {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  font-size: 0.75rem;
  opacity: 0.75;
}
.thinkpad-editor :deep(.thinkpad-synth__evidence) { list-style: none; margin: 6px 0 0; padding: 0; }
.thinkpad-editor :deep(.thinkpad-synth__pick) {
  margin: 0 0 6px;
  padding-left: 10px;
  border-left: 2px solid rgba(var(--v-theme-primary), 0.45);
  font-size: 0.9em;
  line-height: 1.45;
  opacity: 0.85;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.thinkpad-synth--staged :deep(.thinkpad-synth__pick),
.thinkpad-editor :deep(.thinkpad-synth--staged .thinkpad-synth__pick) { display: block; -webkit-line-clamp: none; }
.thinkpad-editor :deep(.thinkpad-synth__under) { opacity: 0.7; font-size: 0.85em; }
.thinkpad-editor :deep(.thinkpad-synth__idea) { margin: 0; }
/* Connections (queue 20261206-connect-as-insertion): a ↔ mark on every paragraph a connection ties;
   the connection's own paragraph opens with "↔ N", which shows them as they read when linked. */
.thinkpad-editor :deep(p.thinkpad-linked)::before {
  /* (At the line's start, not hanging in the margin: the text area clips anything left of it.) */
  content: "↔";
  margin-right: 0.4em;
  color: rgb(var(--v-theme-primary));
  opacity: 0.8;
  font-size: 0.8em;
  pointer-events: none;
}
.thinkpad-editor :deep(.thinkpad-link) { display: inline; }
.thinkpad-editor :deep(.thinkpad-link__count) {
  min-height: 28px;
  min-width: 40px;
  margin-right: 6px;
  padding: 0 8px;
  border: 1px solid rgba(var(--v-theme-primary), 0.35);
  border-radius: 999px;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font-size: 0.8em;
  cursor: pointer;
}
.thinkpad-editor :deep(.thinkpad-link__count--open) { background: rgba(var(--v-theme-primary), 0.08); }
.thinkpad-editor :deep(.thinkpad-link__picks) { display: block; margin: 6px 0 8px; }
.thinkpad-editor :deep(.thinkpad-synth__foot) { display: flex; align-items: center; gap: 4px; margin-top: 6px; }
.thinkpad-editor :deep(.thinkpad-synth__note) { flex: 1 1 auto; font-size: 0.75rem; opacity: 0.65; }
.thinkpad-editor :deep(.thinkpad-synth__action) {
  min-height: 36px;
  padding: 0 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font: 500 0.85rem/1 inherit;
  font-family: inherit;
  cursor: pointer;
}
</style>
