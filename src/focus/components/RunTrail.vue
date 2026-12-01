<script setup>
// The trail beside the run card (Focus's side panel, kept for the run view in
// slice 3): the levels the run is in, root at the top and the step it is on at
// the bottom, marked with a caret; then every step of the run, as the
// always-available fallback for the whole plan (the card shows only the
// current step). Tapping a step is Jump to (with Undo). Below: Start over,
// Edit the routine, Save the level's steps as a workflow.
import { onMounted, ref, watch } from "vue";

const props = defineProps({
  /** The levels, root → the step it is on (runViews.levelCards). */
  cards: { type: Array, default: () => [] },
  /** Every step of the run (runViews.runSteps): { rows: [{ key, path, depth, words, kind, here, within, done }] }. */
  steps: { type: Object, default: null },
  /** Whether some tool can keep these steps as a workflow. */
  canSave: { type: Boolean, default: false },
  /** The run's routine can be edited (a named routine). */
  canEdit: { type: Boolean, default: false },
});

const emit = defineEmits(["jump", "save-workflow", "restart", "edit"]);

// The current step is always the LAST row, so a stack taller than the panel
// would open scrolled away from the one thing you're working on.
const list = ref(null);
function pinToCurrent() {
  list.value?.querySelector?.(".ctx-steps__row--current")?.scrollIntoView?.({ block: "nearest" });
}
onMounted(pinToCurrent);
watch(() => props.steps?.rows.findIndex((r) => r.here), pinToCurrent, { flush: "post" });
</script>

<template>
  <aside class="ctx-trail" aria-label="Focus stack">
    <!-- The levels are not listed again here: the card names them, and the
         steps below are indented by level (Revision 52). -->

    <section v-if="props.steps?.rows.length" class="ctx-steps" aria-label="Plan steps">
      <p class="ctx-steps__label">
        STEPS · {{ props.steps.rows.filter((r) => r.done).length }} / {{ props.steps.rows.length }}
      </p>
      <ol ref="list" class="ctx-steps__list">
        <li
          v-for="row in props.steps.rows"
          :key="row.key"
          class="ctx-steps__row"
          :class="{ 'ctx-steps__row--done': row.done, 'ctx-steps__row--current': row.here }"
          :style="{ paddingInlineStart: `${row.depth * 12}px` }"
        >
          <button
            type="button"
            class="ctx-steps__step"
            :title="row.here ? row.words : `Jump to: ${row.words}`"
            :disabled="row.here"
            :aria-current="row.here ? 'step' : undefined"
            @click="emit('jump', row.path)"
          >
            <v-icon
              size="13"
              class="ctx-steps__icon"
              :icon="row.done ? 'mdi-check' : row.here ? 'mdi-circle-medium' : row.kind === 'routine' ? 'mdi-chevron-down' : row.kind === 'wait' ? 'mdi-timer-sand' : 'mdi-circle-outline'"
            />
            <span class="ctx-steps__title">{{ row.words }}</span>
          </button>
        </li>
      </ol>
      <v-menu location="top start" offset="4">
        <template #activator="{ props: moreProps }">
          <v-btn size="small" variant="text" prepend-icon="mdi-dots-horizontal" class="ctx-steps__save" aria-label="More for this run" v-bind="moreProps">Run</v-btn>
        </template>
        <v-list density="compact" min-width="200">
          <v-list-item prepend-icon="mdi-restart" title="Start over" @click="emit('restart')" />
          <v-list-item v-if="props.canEdit" prepend-icon="mdi-pencil-outline" title="Edit routine" @click="emit('edit')" />
          <v-list-item v-if="props.canSave" prepend-icon="mdi-content-save-outline" title="Keep as a routine" @click="emit('save-workflow')" />
        </v-list>
      </v-menu>
    </section>
  </aside>
</template>

<style scoped>
.ctx-trail {
  /* Fluid so the panel survives a dashboard widget cell. A plain text list
     needs far less room than the deck of cards this started as, so the floor
     is low: 170px still fits ~24 characters at 0.85rem, and the card keeps
     ~400px in a default widget. Below the breakpoint in FocusRunnerPage it is
     display:none entirely. */
  --ctx-trail-width: clamp(170px, 20cqw, 240px);
  --ctx-trail-inset: 14px;
  /* Gutter the caret sits in, so every row's TEXT starts at the same x and the
     list keeps one clean left edge instead of the current row jutting in. */
  --ctx-trail-marker: 14px;

  /* Set by the @container block in FocusRunnerPage; the fallback keeps the
     panel visible anywhere the variable was never declared. */
  display: var(--focus-trail-panel, flex);
  flex-direction: column;
  /* flex-shrink defaults to 1 — without the 0 the panel gets squeezed rather
     than holding its width. align-items: stretch does NOT cover this. */
  flex: 0 0 var(--ctx-trail-width);
  width: var(--ctx-trail-width);
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
  /* Sits left of the card, so the rule goes on its trailing edge (mirrors
     under dir=rtl, same as the rail's). */
  border-inline-end: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.ctx-trail__list {
  display: flex;
  flex-direction: column;
  /* Shrinks (and scrolls) rather than filling the panel, so the steps sit right
     under the stack instead of being pushed to the bottom. */
  flex: 0 1 auto;
  min-height: 0;
  margin: 0;
  padding: 16px var(--ctx-trail-inset);
  list-style: none;
  overflow-y: auto;
}

.ctx-trail__row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex: 0 0 auto;
  min-width: 0;
  /* Hanging caret: the gutter is padding on every row, and the marker is
     absolutely placed into it, so ancestors and the current row share one
     text edge. */
  position: relative;
  padding: 5px 0 5px var(--ctx-trail-marker);
}

.ctx-trail__row--current::before {
  content: "▸";
  position: absolute;
  inset-inline-start: 0;
  font-size: 0.75rem;
  line-height: inherit;
  color: rgb(var(--v-theme-primary));
}

.ctx-trail--resolved .ctx-trail__row--current::before {
  color: rgb(var(--v-theme-success));
}

.ctx-trail__title {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 0.85rem;
  font-weight: 400;
  line-height: 1.4;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  /* Rows stay one line; the full text is on the title attribute. */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ctx-trail__row--current .ctx-trail__title {
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}

.ctx-trail--resolved .ctx-trail__row--current .ctx-trail__title {
  color: rgb(var(--v-theme-success));
}

.ctx-steps {
  display: flex;
  flex-direction: column;
  flex: 0 1 auto;
  min-height: 0;
  padding: 12px var(--ctx-trail-inset) 16px;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.ctx-steps__label {
  margin: 0 0 6px;
  font-size: 0.65rem;
  letter-spacing: 0.16em;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.ctx-steps__list {
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-y: auto;
  min-height: 0;
}

.ctx-steps__row {
  min-width: 0;
}

.ctx-steps__step {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  min-height: 40px; /* a thumb can hit it (Revision 52) */
  padding: 4px 4px 4px 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  font: inherit;
  text-align: start;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  cursor: pointer;
}

.ctx-steps__step:hover:not(:disabled) {
  background: rgba(var(--v-theme-on-surface), 0.06);
  color: rgb(var(--v-theme-on-surface));
}

.ctx-steps__step:disabled {
  cursor: default;
}

.ctx-steps__step:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 1px;
}

.ctx-steps__icon {
  flex-shrink: 0;
  align-self: center;
}

.ctx-steps__title {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 0.85rem;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ctx-steps__decision {
  flex-shrink: 0;
  align-self: center;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.ctx-steps__row--done .ctx-steps__step {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.ctx-steps__row--done .ctx-steps__icon {
  color: rgba(var(--v-theme-primary), 0.7);
}

.ctx-steps__row--current .ctx-steps__step {
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}

.ctx-steps__row--current .ctx-steps__icon {
  color: rgb(var(--v-theme-primary));
}

.ctx-steps__save {
  align-self: flex-start;
  margin-top: 6px;
  text-transform: none;
}

.ctx-steps__choice {
  margin: 0 0 2px 19px;
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.35;
  color: rgb(var(--v-theme-primary));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ctx-steps__note {
  margin: 0 0 4px 19px;
  font-size: 0.78rem;
  line-height: 1.35;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ctx-trail__mark {
  flex-shrink: 0;
  align-self: center;
  color: rgba(var(--v-theme-primary), 0.7);
}
</style>
