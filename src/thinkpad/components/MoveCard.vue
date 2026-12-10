<script setup>
// One move as a comment-style card: the passage, the thread's last line and
// its state. A short result can be given here; longer work opens the thread.
import { nextTick, onMounted, ref, watch } from "vue";
import { ANNOTATION_TAG_DISPLAY } from "../moves";

const props = defineProps({
  card: { type: Object, required: true },
  active: { type: Boolean, default: false },
  /** One line: a resolved move in the margin until it is selected (queue move-margin-starts-low). */
  compact: { type: Boolean, default: false },
  // A move that was just made: put the cursor in its result field.
  autofocus: { type: Boolean, default: false },
});

const emit = defineEmits(["open", "answer", "link", "remove", "set-aside", "bring-back", "remove-source", "settle"]);

const draft = ref("");
const fieldRef = ref(null);

function focusField() {
  // After the editor has finished with the selection that made the move.
  nextTick(() => setTimeout(() => fieldRef.value?.focus?.({ preventScroll: true }), 60));
}
onMounted(() => { if (props.autofocus) focusField(); });
watch(() => props.autofocus, (v) => { if (v) focusField(); });

function glyph(card) {
  if (card.kind === "source") return "“";
  if (card.kind === "lifted") return "↑";
  if (card.status === "resolved") return "✓";
  return ANNOTATION_TAG_DISPLAY[card.tag]?.glyph ?? "↗";
}

function label(card) {
  if (card.kind === "source") return "Needs a source";
  if (card.kind === "lifted") return "Moved up";
  return ANNOTATION_TAG_DISPLAY[card.tag]?.label ?? "Thread";
}

function meta(card) {
  if (card.kind === "source") return "Open";
  if (card.kind === "lifted") return "Open · from a thread below";
  const caveats = card.caveats ? ` · ${card.caveats} caveat${card.caveats === 1 ? "" : "s"}` : "";
  if (card.status === "resolved") return `Resolved${caveats}`;
  if (card.setAside) return "Set aside";
  if (card.openInside) return `Open · ${card.openInside} open inside`;
  return card.status === "converged" ? "Ready to resolve" : "Open";
}

function answer() {
  const result = draft.value.trim();
  if (!result || !props.card.canAnswer) return;
  emit("answer", { threadId: props.card.threadId, result });
  draft.value = "";
}
</script>

<template>
  <article
    class="move-card"
    :class="{ 'move-card--active': active, 'move-card--resolved': card.status === 'resolved', 'move-card--compact': compact }"
  >
    <header class="move-card__head">
      <span class="move-card__glyph" aria-hidden="true">{{ glyph(card) }}</span>
      <div class="move-card__who">
        <div class="move-card__label">{{ label(card) }}</div>
        <div class="move-card__meta">{{ meta(card) }}</div>
      </div>
      <span
        v-if="card.kind === 'thread' && card.status !== 'resolved'"
        class="move-card__check-wrap"
        :title="card.openInside ? 'Settle what is open inside this thread first' : draft.trim() ? 'Resolve' : 'Write a result first'"
      >
        <button
          type="button"
          class="move-card__check"
          aria-label="Resolve"
          :disabled="!card.canAnswer || !draft.trim()"
          @click.stop="answer"
        >
          <v-icon icon="mdi-check" size="18" />
        </button>
      </span>
    </header>

    <blockquote v-if="card.passage" class="move-card__passage">{{ card.passage }}</blockquote>
    <p v-if="card.kind !== 'source' && card.title && card.title !== card.passage" class="move-card__title">{{ card.title }}</p>
    <p v-if="card.status === 'resolved' && card.result" class="move-card__result">{{ card.result }}</p>
    <p v-else-if="card.latest" class="move-card__latest">Latest: “{{ card.latest }}”</p>

    <textarea
      v-if="card.canAnswer"
      ref="fieldRef"
      v-model="draft"
      class="move-card__field"
      rows="1"
      placeholder="Your result, in a line…"
      :aria-label="`Result for ${label(card)}: ${card.passage}`"
      @keydown.enter.exact.prevent="answer"
    />

    <div class="move-card__actions">
      <template v-if="card.kind === 'thread'">
        <button
          v-if="card.canAnswer && draft.trim()"
          type="button"
          class="move-card__btn move-card__btn--fill"
          @click.stop="answer"
        >Resolve</button>
        <button type="button" class="move-card__btn" @click.stop="emit('open', card.threadId)">
          {{ card.status === "resolved" ? "Reopen thread" : "Open thread" }}
        </button>
        <button
          v-if="card.setAside"
          type="button"
          class="move-card__btn move-card__btn--quiet"
          @click.stop="emit('bring-back', card.threadId)"
        >Bring back</button>
        <button
          v-else-if="card.status !== 'resolved'"
          type="button"
          class="move-card__btn move-card__btn--quiet"
          title="Stop counting this as unfinished. Its writing is kept."
          @click.stop="emit('set-aside', card.threadId)"
        >Set aside</button>
        <!-- Any move not resolved can be removed, writing and all, with Undo (queue close-out-moves). -->
        <button
          v-if="card.canRemove"
          type="button"
          class="move-card__btn move-card__btn--quiet move-card__btn--last"
          :title="card.hasWork ? 'Remove this move and what is written in its thread. Undo is offered.' : 'Remove this move.'"
          @click.stop="emit('remove', card.threadId)"
        >Remove</button>
      </template>
      <template v-else-if="card.kind === 'source'">
        <button type="button" class="move-card__btn" @click.stop="emit('link', card.span)">Attach a link</button>
        <button type="button" class="move-card__btn move-card__btn--quiet" @click.stop="emit('remove-source', card.id)">Remove</button>
      </template>
      <button
        v-else
        type="button"
        class="move-card__btn"
        title="Stop counting this as open here."
        @click.stop="emit('settle', card.id)"
      >Set aside</button>
    </div>
  </article>
</template>

<style scoped>
.move-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 12px;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font-size: 0.82rem;
  line-height: 1.45;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

/* The selected card: a primary border, not a shadow (Revision 49). */
.move-card--active {
  border-color: rgb(var(--v-theme-primary));
}

.move-card--resolved {
  background: transparent;
}

/* A resolved move, folded to one line until it is selected. */
.move-card--compact {
  gap: 4px;
  padding: 8px 12px;
  cursor: pointer;
}

.move-card--compact .move-card__passage {
  -webkit-line-clamp: 1;
  line-clamp: 1;
}

.move-card--compact .move-card__title,
.move-card--compact .move-card__result,
.move-card--compact .move-card__latest,
.move-card--compact .move-card__actions {
  display: none;
}

.move-card__head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.move-card__glyph {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(var(--v-theme-primary), 0.14);
  color: rgb(var(--v-theme-primary));
  font-weight: 600;
}

.move-card--resolved .move-card__glyph {
  background: rgba(var(--v-theme-success), 0.16);
  color: rgb(var(--v-theme-success));
}

.move-card__who {
  min-width: 0;
}

.move-card__label {
  font-weight: 600;
}

.move-card__meta {
  font-size: 0.74rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.move-card__check-wrap {
  margin-inline-start: auto;
}

.move-card__check {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  cursor: pointer;
}

.move-card__check:hover:not(:disabled) {
  background: rgba(var(--v-theme-primary), 0.12);
}

.move-card__check:disabled {
  color: rgba(var(--v-theme-on-surface), 0.3);
  cursor: not-allowed;
}

.move-card__passage {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  overflow: hidden;
  margin: 0;
  padding-inline-start: 8px;
  border-inline-start: 2px solid rgba(var(--v-theme-warning), 0.7);
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  overflow-wrap: anywhere;
}

.move-card__title,
.move-card__latest,
.move-card__result {
  margin: 0;
  overflow-wrap: anywhere;
}

.move-card__latest {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.move-card__field {
  width: 100%;
  box-sizing: border-box;
  padding: 7px 12px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 16px;
  background: transparent;
  color: inherit;
  font: inherit;
  resize: none;
  field-sizing: content;
}

.move-card__field:focus {
  outline: 2px solid rgba(var(--v-theme-primary), 0.6);
  outline-offset: 0;
}

.move-card__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.move-card__btn {
  margin-inline-start: -6px;
  padding: 4px 6px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}

.move-card__btn:hover {
  background: rgba(var(--v-theme-primary), 0.1);
}

.move-card__btn--quiet {
  margin-inline-start: auto;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

/* Set aside takes the free space; Remove sits right after it. */
.move-card__btn--quiet + .move-card__btn--last {
  margin-inline-start: 0;
}

/* Touch: comfortable tap heights. */
@media (max-width: 959.98px) {
  .move-card__btn {
    min-height: 40px;
    padding-inline: 12px;
  }
  .move-card__field {
    font-size: 1rem; /* no zoom-on-focus on phones */
    padding: 10px 14px;
  }
}

.move-card__btn--fill {
  margin-inline-start: 0;
  padding: 5px 14px;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}

.move-card__btn--fill:hover {
  background: rgb(var(--v-theme-primary));
  opacity: 0.92;
}

@media (prefers-reduced-motion: reduce) {
  .move-card {
    transition: none;
  }
}
</style>
