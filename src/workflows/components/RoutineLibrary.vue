<script setup>
// The library (slice 4 of the runbook merge): every routine kept, by name.
// Find narrows it; a row opens the routine; Start (or Resume, when it has a run
// open) runs it in Focus. Copy and Remove are on the routine itself.
import { computed } from "vue";

const props = defineProps({
  /** routineViews.routineList. */
  routines: { type: Array, default: () => [] },
  query: { type: String, default: "" },
  /** How many routines there are before Find narrows them. */
  total: { type: Number, default: 0 },
});
const emit = defineEmits(["open", "new", "paste", "start", "update:query"]);

const q = computed({ get: () => props.query, set: (v) => emit("update:query", v ?? "") });
const meta = (r) => [r.gap || `${r.steps} ${r.steps === 1 ? "step" : "steps"}`, r.draft ? "editing" : "", r.runId ? "on the queue" : ""].filter(Boolean).join(" · ");
</script>

<template>
  <section aria-label="Routines">
    <header class="rt-lib__head">
      <div class="rt-lib__head-text">
        <h1 class="rt-lib__title">Routines</h1>
        <p class="rt-lib__sub">Steps you keep, to run again.</p>
      </div>
      <div class="rt-lib__make">
        <v-btn variant="outlined" prepend-icon="mdi-content-paste" @click="emit('paste')">Paste</v-btn>
        <v-btn variant="outlined" prepend-icon="mdi-plus" @click="emit('new')">New</v-btn>
      </div>
    </header>
    <slot />

    <v-text-field
      v-if="total > 5 || query"
      v-model="q"
      label="Find"
      prepend-inner-icon="mdi-magnify"
      variant="outlined"
      density="compact"
      clearable
      hide-details
      class="mb-3"
    />

    <p v-if="!routines.length" class="rt-lib__sub">{{ query ? "None match." : "No routines yet." }}</p>

    <ul v-else class="rt-lib__list">
      <li v-for="r in routines" :key="r.id" class="rt-lib__item">
        <button type="button" class="rt-lib__row" @click="emit('open', r.id)">
          <span class="rt-lib__name">{{ r.words }}</span>
          <span class="rt-lib__what">{{ meta(r) }}</span>
        </button>
        <v-btn size="small" variant="text" :disabled="!r.steps" :aria-label="`${r.runId ? 'Resume' : 'Start'} ${r.words}`" @click="emit('start', r)">
          {{ r.runId ? "Resume" : "Start" }}
        </v-btn>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.rt-lib__make {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
.rt-lib__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.rt-lib__head-text {
  min-width: 0;
}

.rt-lib__title {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 600;
}

.rt-lib__sub {
  margin: 0;
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-lib__list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.rt-lib__item {
  display: flex;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.rt-lib__row {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  gap: 2px;
  min-width: 0;
  min-height: 52px;
  padding: 8px 4px;
  border: none;
  background: none;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.rt-lib__row:hover .rt-lib__name {
  color: rgb(var(--v-theme-primary));
}

.rt-lib__name {
  font-size: 0.95rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.rt-lib__what {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>
