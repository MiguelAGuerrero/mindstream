<script setup>
// The run as one outline (Revision 60, replacing the separate trail of Revision 8):
// the run's name once, as a heading with how many of its steps are done; its
// steps below, indented by level; and the step the run is on opened in place
// as the card (the slot). Tapping another step jumps there (with Undo). Start
// over, Edit routine and Keep as a routine sit under the heading's ⋯.
import { computed, nextTick, onMounted, ref, watch } from "vue";
import RunDocument from "./RunDocument.vue";

const props = defineProps({
  /** The run's name (runSteps().name). */
  name: { type: String, default: "" },
  /** runSteps().rows: [{ key, path, depth, words, kind, here, within, done }]. */
  rows: { type: Array, default: () => [] },
  canSave: { type: Boolean, default: false },
  canEdit: { type: Boolean, default: false },
  /** Revision 109: "steps" (the outline) or "document" (what was given, in the run's shape, the card below it). */
  view: { type: String, default: "steps" },
  /** documentOf().blocks, shown in the document view. */
  blocks: { type: Array, default: () => [] },
});
const emit = defineEmits(["jump", "restart", "edit", "save-workflow", "pause", "end", "view"]);

// Revision 103: a focus broken down is the one step its smaller steps are under, in the run's own words. The heading
// already says it, so its row is not shown again (Revision 60) and its steps stand one level up; the card still opens
// there, under the heading, when the run comes back to it ("Done with <focus>").
const focusRow = computed(() => {
  const top = props.rows.filter((r) => r.depth === 0);
  return top.length === 1 && top[0].kind === "routine" && top[0].words === props.name ? top[0] : null;
});
const shown = computed(() => (focusRow.value ? props.rows.filter((r) => r !== focusRow.value || r.here).map((r) => (r === focusRow.value ? r : { ...r, depth: r.depth - 1 })) : props.rows));
// Steps you do (not the headings of a step broken down).
const steps = computed(() => props.rows.filter((r) => r.kind !== "routine"));
const doneCount = computed(() => steps.value.filter((r) => r.done).length);
const ICON = { wait: "mdi-timer-sand", routine: "mdi-chevron-down" };

const root = ref(null);
function showHere() {
  root.value?.querySelector?.(".run-outline__here")?.scrollIntoView?.({ block: "nearest" });
}
onMounted(() => nextTick(showHere));
watch(() => props.rows.findIndex((r) => r.here), () => nextTick(showHere));
</script>

<template>
  <section ref="root" class="run-outline" :aria-label="name || 'Run'">
    <header class="run-outline__head">
      <h1 class="run-outline__name">{{ name }}</h1>
      <span v-if="steps.length > 1" class="run-outline__count" :aria-label="`${doneCount} of ${steps.length} steps done`">{{ doneCount }} / {{ steps.length }}</span>
      <v-btn icon="mdi-pause-circle-outline" size="small" variant="text" aria-label="Pause" title="Pause (it stays on the queue)" @click="emit('pause')" />
      <v-menu location="bottom end" offset="4">
        <template #activator="{ props: moreProps }">
          <v-btn icon="mdi-dots-horizontal" size="small" variant="text" aria-label="More for this run" title="More" v-bind="moreProps" />
        </template>
        <v-list density="compact" min-width="200">
          <v-list-item prepend-icon="mdi-restart" title="Start over" @click="emit('restart')" />
          <v-list-item v-if="canEdit" prepend-icon="mdi-pencil-outline" title="Edit routine" @click="emit('edit')" />
          <v-list-item v-if="canSave" prepend-icon="mdi-content-save-outline" title="Keep as a routine" @click="emit('save-workflow')" />
        </v-list>
      </v-menu>
      <v-btn icon="mdi-close" size="small" variant="text" aria-label="End run" title="End this run where it stands" @click="emit('end')" />
    </header>

    <v-btn-toggle
      :model-value="view"
      class="run-outline__views"
      density="compact"
      variant="outlined"
      divided
      mandatory
      aria-label="Show the run as"
      @update:model-value="(v) => emit('view', v)"
    >
      <v-btn value="steps" size="small" prepend-icon="mdi-format-list-checks">Steps</v-btn>
      <v-btn value="document" size="small" prepend-icon="mdi-text-box-outline">Document</v-btn>
    </v-btn-toggle>

    <div v-if="view === 'document'" class="run-outline__document">
      <RunDocument :blocks="blocks" />
      <div class="run-outline__here"><slot name="here" /></div>
    </div>

    <ol v-else class="run-outline__list">
      <li
        v-for="row in shown"
        :key="row.key"
        class="run-outline__row"
        :class="{ 'run-outline__here': row.here, 'run-outline__row--done': row.done, 'run-outline__row--group': row.kind === 'routine' }"
        :style="{ '--depth': row.depth }"
        :aria-current="row.here ? 'step' : undefined"
      >
        <slot v-if="row.here" name="here" />
        <button v-else type="button" class="run-outline__step" :title="`Jump to: ${row.words}`" @click="emit('jump', row.path)">
          <v-icon
            size="16"
            class="run-outline__mark"
            :icon="row.done ? 'mdi-check' : ICON[row.kind] ?? 'mdi-circle-outline'"
          />
          <span class="run-outline__words">{{ row.words }}</span>
        </button>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.run-outline {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  max-width: 640px;
  margin: 0 auto;
  padding: 12px 12px 24px;
}
.run-outline__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 4px 8px;
}
.run-outline__name {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 1rem;
  font-weight: 500;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.run-outline__count {
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.run-outline__views { margin: 0 4px 10px; }
.run-outline__document { min-width: 0; }
.run-outline__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 2px;
}
.run-outline__list, .run-outline__row { min-width: 0; }
.run-outline__row {
  padding-inline-start: calc(var(--depth, 0) * 16px);
}
.run-outline__here {
  margin: 6px 0;
}
.run-outline__step {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  padding: 6px 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.run-outline__step:hover { background: rgba(var(--v-theme-on-surface), 0.04); }
.run-outline__mark { flex: none; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.run-outline__words { min-width: 0; overflow-wrap: anywhere; }
.run-outline__row--done .run-outline__words { color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); text-decoration: line-through; text-decoration-color: rgba(var(--v-theme-on-surface), 0.3); }
.run-outline__row--group .run-outline__words { font-weight: 500; }
</style>
