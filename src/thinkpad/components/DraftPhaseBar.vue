<script setup>
import { computed, ref } from "vue";
import { usePadStore } from "../store/padStore";
import { useSessionUi } from "../composables/useSessionUi";

const padStore = usePadStore();
const sessionUi = useSessionUi();

const isDraftFrozen      = computed(() => padStore.isDraftFrozen);
const stagedCount        = computed(() => padStore.stagedOutputs.length);
const padLocator         = computed(() => padStore.surfaceHead);
const hasContent         = computed(() => (padStore.viewPad?.text ?? "").trim() !== "");
const draftHistory       = computed(() => padStore.draftHistory);
const draftCount         = computed(() => draftHistory.value.length);
const viewingDraftN      = computed(() => padStore.viewingDraftN);
const isDraftHistoryView = computed(() => padStore.isDraftHistoryView);

// Reflect is a state (Revisions 14-15): the draft is frozen only while you
// reflect. Entering records a version; going back to writing applies any
// waiting results first. Overlapping results are settled before either.
function handleReflect() {
  if (!isDraftFrozen.value && !isDraftHistoryView.value) {
    padStore.enterReflect({ padLocator: padLocator.value });
  }
}

function handleWrite() {
  if (conflicts.value.length) { overlapOpen.value = true; return; }
  padStore.leaveReflect({ padLocator: padLocator.value });
}

// Apply all staged outputs and advance to the next draft version. Overlapping
// results would write over each other, so those are settled first (D6).
const conflicts = computed(() => padStore.stagedConflictsOnSurface);
const overlapOpen = ref(false);
// Open items (Revision 82): a move or synthesis started and not finished. Next
// Draft asks first; they stay open in the next draft, nothing is lost.
const openItemsHere = computed(() => padStore.openItemsAt(padLocator.value));
const openAsk = ref(false);
function handleNextDraft() {
  if (conflicts.value.length) { overlapOpen.value = true; return; }
  if (openItemsHere.value.length) { openAsk.value = true; return; }
  padStore.advanceToNextDraft({ padLocator: padLocator.value });
}
function continueNextDraft() {
  openAsk.value = false;
  padStore.advanceToNextDraft({ padLocator: padLocator.value });
}
const KIND_WORD = { move: "Started", source: "Needs a source", lifted: "Brought up" };
function openItemLabel(item) {
  const syn = padStore.pendingSynthesesHere.find((s) => s.annotationId === item.id);
  if (syn) return { kind: "Synthesis", text: syn.draft.trim() || `${syn.picks.length} paragraphs, no idea written yet` };
  return { kind: KIND_WORD[item.kind] ?? "Open", text: item.text || item.source };
}
function keep(group, item) {
  padStore.keepStagedOutput({
    padLocator: padLocator.value,
    keepId: item.stagedId,
    groupIds: group.map((g) => g.stagedId),
  });
  if (!conflicts.value.length) overlapOpen.value = false;
}

// Navigate draft history: dir = -1 (prev) or +1 (next / exit history).
function handleNavigateDraft(dir) {
  const n = viewingDraftN.value;
  if (n === null && dir > 0) return; // already at most recent; right arrow is a no-op from live view
  const target = n === null ? draftCount.value - 2 : n + dir;
  if (target < 0) return;
  if (target >= draftCount.value) {
    padStore.exitDraftHistory();
    return;
  }
  padStore.navigateToDraft(target);
}
</script>

<template>
  <div class="phase-pill" role="toolbar" aria-label="Writing phase">

    <!-- ── Writing: the living document; Reflect freezes it while you reflect ── -->
    <template v-if="!isDraftFrozen && !isDraftHistoryView">
      <span class="phase-pill__mode-label phase-pill__mode-label--stream">Writing</span>
      <span class="phase-pill__sep" aria-hidden="true" />
      <button
        type="button"
        class="phase-pill__stamp-btn"
        :disabled="!hasContent"
        title="Reflect — freeze this draft while you think about it"
        @click="handleReflect"
      >
        <v-icon icon="mdi-lightbulb-on-outline" size="15" />
        <span>Reflect</span>
      </button>
    </template>

    <!-- ── Cultivate mode: history nav + next draft ── -->
    <template v-else>
      <span class="phase-pill__mode-label phase-pill__mode-label--reflect">Reflect</span>

      <!-- Draft navigator: visible once at least one snapshot exists -->
      <template v-if="draftCount > 0">
        <span class="phase-pill__sep" aria-hidden="true" />
        <div class="phase-pill__nav" :class="{ 'phase-pill__nav--history': isDraftHistoryView }">
          <button
            type="button"
            class="phase-pill__nav-arrow"
            :disabled="isDraftHistoryView && viewingDraftN === 0"
            title="Previous draft"
            @click="handleNavigateDraft(-1)"
          >
            <v-icon icon="mdi-chevron-left" size="14" />
          </button>
          <button
            type="button"
            class="phase-pill__nav-label phase-pill__nav-label--button"
            title="Revision history"
            aria-label="Open revision history"
            @click="sessionUi.historyOpen = true"
          >
            {{ isDraftHistoryView ? `Draft ${viewingDraftN + 1}` : `Draft ${draftCount}` }}
            <span class="phase-pill__nav-of">/ {{ draftCount }}</span>
          </button>
          <button
            type="button"
            class="phase-pill__nav-arrow"
            :disabled="!isDraftHistoryView"
            :title="isDraftHistoryView && viewingDraftN === draftCount - 1 ? 'Return to current' : 'Next draft'"
            @click="handleNavigateDraft(1)"
          >
            <v-icon icon="mdi-chevron-right" size="14" />
          </button>
        </div>
      </template>

      <!-- Back to writing (live view only); applies waiting results first -->
      <template v-if="!isDraftHistoryView">
        <span class="phase-pill__sep" aria-hidden="true" />
        <button
          type="button"
          class="phase-pill__write-more"
          :title="stagedCount
            ? `Write — apply ${stagedCount} waiting result${stagedCount !== 1 ? 's' : ''} first, then edit freely`
            : 'Write — unfreeze the draft and edit freely'"
          @click="handleWrite"
        >
          <v-icon icon="mdi-pencil-outline" size="14" />
          <span>Write</span>
        </button>
      </template>

      <!-- Next Draft: only in live cultivate mode with staged moves -->
      <!-- type="transition": the button pulses forever, so without it Vue waits on an
           animationend that never comes and the button never leaves (D12). -->
      <Transition name="phase-reveal" type="transition">
        <button
          v-if="!isDraftHistoryView && isDraftFrozen && stagedCount > 0"
          type="button"
          class="phase-pill__reveal"
          :title="conflicts.length
            ? 'Two results overlap — choose which to keep first'
            : `Apply ${stagedCount} staged move${stagedCount !== 1 ? 's' : ''} → next draft`"
          @click="handleNextDraft"
        >
          <v-icon :icon="conflicts.length ? 'mdi-call-split' : 'mdi-arrow-right-circle-outline'" size="14" />
          <span class="phase-pill__reveal-count">{{ conflicts.length ? "Resolve overlap" : "Next Draft" }}</span>
        </button>
      </Transition>
    </template>

    <v-dialog v-model="openAsk" max-width="520" scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg" aria-label="Open items">
        <v-card-title class="px-6 pt-6 pb-1">Continue with {{ openItemsHere.length }} open item{{ openItemsHere.length === 1 ? "" : "s" }}?</v-card-title>
        <v-card-text class="px-6 py-3">
          <p class="text-body-medium text-medium-emphasis mb-3">They stay open in the next draft. Nothing is lost.</p>
          <ul class="open-ask__list">
            <li v-for="item in openItemsHere" :key="item.id" class="open-ask__item">
              <span class="open-ask__kind">{{ openItemLabel(item).kind }}</span>
              <span class="open-ask__text">{{ openItemLabel(item).text }}</span>
            </li>
          </ul>
        </v-card-text>
        <v-card-actions class="px-4 pb-4">
          <v-btn variant="text" @click="openAsk = false">Go back</v-btn>
          <v-spacer />
          <v-btn color="primary" variant="flat" @click="continueNextDraft">Continue</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="overlapOpen" max-width="560" scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg">
        <v-card-title class="px-6 pt-6 pb-1">These results overlap</v-card-title>
        <v-card-text class="px-6 py-3">
          <p class="text-body-medium text-medium-emphasis mb-4">
            They were drilled from overlapping text, so only one can replace it in the
            next draft. Keep one; the others leave this draft and their threads stay, so
            you can reopen them.
          </p>
          <div v-for="(group, gi) in conflicts" :key="gi" class="overlap-group">
            <div v-for="item in group" :key="item.stagedId" class="overlap-item">
              <p class="overlap-item__source">“{{ item.source }}”</p>
              <p class="overlap-item__arrow">becomes</p>
              <p class="overlap-item__text">{{ item.text }}</p>
              <v-btn size="small" variant="outlined" color="primary" @click="keep(group, item)">Keep this one</v-btn>
            </div>
          </div>
        </v-card-text>
        <v-card-actions class="px-6 pb-5">
          <v-spacer />
          <v-btn variant="text" @click="overlapOpen = false">Not now</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped>
/* Queue footer-phase-chips: a rectangle like the page footer it sits in, its controls with room between them. */
.phase-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 6px;
  border-radius: 8px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  background: rgba(var(--v-theme-surface), 0.88);
}

.phase-pill__sep {
  width: 1px;
  height: 20px;
  background: rgba(var(--v-border-color), var(--v-border-opacity));
  flex-shrink: 0;
}

/* Phase mode label — communicates the current state without a toggle */
.phase-pill__mode-label {
  font-family: var(--font-sans);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding-inline: 10px;
  user-select: none;
}

.phase-pill__mode-label--stream {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.phase-pill__mode-label--reflect {
  color: rgb(var(--v-theme-primary));
}

.overlap-group {
  display: grid;
  gap: 10px;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.overlap-group:last-child { border-bottom: none; margin-bottom: 0; }
.overlap-item {
  padding: 10px 12px;
  border-radius: 6px;
  background: rgba(var(--v-theme-on-surface), 0.04);
}
.overlap-item p { margin: 0 0 4px; }
.overlap-item__source { font-style: italic; opacity: 0.75; }
.overlap-item__arrow { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.55; }
.overlap-item__text { margin-bottom: 8px !important; }

/* Write: quiet, so the easy path while reflecting stays the reflect loop */
.phase-pill__write-more {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.7);
  font-family: var(--font-sans);
  font-size: 0.75rem;
  cursor: pointer;
}

.phase-pill__write-more:hover {
  background: rgba(var(--v-theme-on-surface), 0.06);
  color: rgb(var(--v-theme-on-surface));
}

/* Stamp button: the one-way transition trigger in stream mode */
.phase-pill__stamp-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px 5px 10px;
  border: 0;
  border-radius: 6px;
  background: rgba(var(--v-theme-primary), 0.1);
  color: rgb(var(--v-theme-primary));
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.phase-pill__stamp-btn:hover:not(:disabled) {
  background: rgba(var(--v-theme-primary), 0.2);
}

.phase-pill__stamp-btn:disabled {
  opacity: 0.35;
  cursor: default;
}

/* Draft navigator */
.phase-pill__nav {
  display: inline-flex;
  align-items: center;
  gap: 1px;
  margin-inline: 2px;
}

.phase-pill__nav--history {
  background: rgba(var(--v-theme-secondary), 0.08);
  border-radius: 6px;
  padding-inline: 2px;
}

.phase-pill__nav-arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 28px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.phase-pill__nav-arrow:not(:disabled):hover {
  background: rgba(var(--v-theme-on-surface), 0.07);
  color: rgba(var(--v-theme-on-surface), 0.82);
}

.phase-pill__nav-arrow:disabled {
  opacity: 0.28;
  cursor: default;
}

.phase-pill__nav-label {
  font-family: var(--font-sans);
  font-size: 0.7rem;
  font-weight: 500;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  white-space: nowrap;
  padding-inline: 2px;
  user-select: none;
}

.phase-pill__nav-of {
  opacity: 0.55;
}

/* Next Draft button */
.phase-pill__reveal {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-inline-start: 4px;
  padding: 4px 10px 4px 8px;
  border: 0;
  border-radius: 6px;
  background: rgba(var(--v-theme-primary), 0.14);
  color: rgb(var(--v-theme-primary));
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;
  animation: reveal-pulse 2.4s ease-in-out infinite;
}

.phase-pill__reveal:hover {
  background: rgba(var(--v-theme-primary), 0.24);
}

.phase-pill__reveal-count {
  line-height: 1;
  letter-spacing: 0.01em;
}

.phase-reveal-enter-active,
.phase-reveal-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.phase-reveal-enter-from,
.phase-reveal-leave-to {
  opacity: 0;
  transform: translateX(6px) scale(0.9);
}

@keyframes reveal-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(var(--v-theme-primary), 0); }
  50%       { box-shadow: 0 0 0 3px rgba(var(--v-theme-primary), 0.2); }
}

/* Mobile-first: comfortable tap targets on phones (Revision 14). */
@media (max-width: 600px) {
  .phase-pill__stamp-btn,
  .phase-pill__write-more,
  .phase-pill__reveal,
  .phase-pill__nav-arrow {
    min-height: 40px;
  }
  .phase-pill__nav-arrow {
    min-width: 32px;
  }
}

.phase-pill__nav-label--button {
  border: none;
  background: transparent;
  color: inherit;
  font-family: inherit;
  padding: 4px 6px;
  border-radius: 6px;
  cursor: pointer;
  text-decoration: underline dotted rgba(var(--v-theme-on-surface), 0.35);
  text-underline-offset: 3px;
}

.phase-pill__nav-label--button:hover {
  background: rgba(var(--v-theme-on-surface), 0.06);
}
</style>

<style scoped>
/* Thumb-size target for the history pill on phones (Revision 56). */
@media (max-width: 600px) {
  .phase-pill__nav-label--button {
    min-height: 40px;
    padding-inline: 6px;
  }
}
.open-ask__list { list-style: none; margin: 0; padding: 0; max-height: 40vh; overflow-y: auto; }
.open-ask__item { display: flex; flex-direction: column; gap: 2px; padding: 8px 0; border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)); }
.open-ask__kind { font-size: 0.75rem; font-weight: 600; opacity: 0.75; }
.open-ask__text { font-size: 0.9rem; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
</style>
