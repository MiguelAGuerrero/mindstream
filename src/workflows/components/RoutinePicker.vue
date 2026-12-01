<script setup>
// Answering another tool's request for steps: choose a routine and its steps
// go back. In Focus the routine itself then runs at the step that asked; in
// ThinkPad its steps are written into the thread as headings. Cancel sends
// nothing back but "not now".
import { computed, ref } from "vue";

const props = defineProps({
  request: { type: Object, required: true },
  requesterName: { type: String, default: "" },
  /** [{ id, words, gap, steps: [{ prompt, expects?, options? }] }], only routines with steps. */
  routines: { type: Array, default: () => [] },
});
const emit = defineEmits(["choose", "cancel"]);

const find = ref("");
const shown = computed(() => {
  const q = find.value.trim().toLowerCase();
  return q ? props.routines.filter((r) => `${r.words} ${r.gap}`.toLowerCase().includes(q)) : props.routines;
});
// Nothing is opened until one is tapped: a list of names first (Revision 56).
const picked = ref(props.routines.length === 1 ? props.routines[0].id : null);
const selected = computed(() => props.routines.find((r) => r.id === picked.value) ?? null);
</script>

<template>
  <section class="rt-pick" aria-label="Pick a routine">
    <header class="rt-pick__head">
      <div class="rt-pick__for">
        <h1 class="rt-pick__title">Pick a routine</h1>
        <p class="rt-pick__for-text" :title="request.text">{{ requesterName ? `${requesterName}: ` : "" }}{{ request.text }}</p>
      </div>
      <v-btn variant="text" prepend-icon="mdi-close" @click="emit('cancel')">Cancel</v-btn>
    </header>

    <v-text-field v-if="routines.length > 5" v-model="find" label="Find" prepend-inner-icon="mdi-magnify" variant="outlined" density="compact" clearable hide-details class="mb-2" />

    <p v-if="!routines.length" class="rt-pick__notes">No routines with steps yet.</p>

    <v-radio-group v-else v-model="picked" hide-details>
      <div v-for="r in shown" :key="r.id" class="rt-pick__item">
        <v-radio :value="r.id">
          <template #label>
            <span class="rt-pick__name">{{ r.words }}</span>
          </template>
        </v-radio>
        <template v-if="r.id === picked">
          <p v-if="r.gap" class="rt-pick__gap">{{ r.gap }}</p>
          <ol class="rt-pick__steps">
            <li v-for="(step, i) in r.steps" :key="i">
              {{ step.prompt }}<span v-if="step.options?.length" class="rt-pick__decision"> · {{ step.options.join(" / ") }}</span>
            </li>
          </ol>
        </template>
      </div>
    </v-radio-group>

    <div class="rt-pick__actions">
      <v-spacer />
      <v-btn color="primary" variant="flat" :disabled="!selected" @click="emit('choose', selected.id)">Use this routine</v-btn>
    </div>
  </section>
</template>

<style scoped>
.rt-pick__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.rt-pick__for {
  min-width: 0;
}

.rt-pick__eyebrow {
  margin: 0 0 4px;
  font-size: 0.7rem;
  letter-spacing: 0.16em;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-pick__title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
}

.rt-pick__for-text {
  margin: 4px 0 0;
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.rt-pick__notes {
  margin: 4px 0 0;
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-pick__item {
  padding: 4px 0 8px;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.rt-pick__name {
  font-weight: 600;
  margin-right: 8px;
}

.rt-pick__count {
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-pick__gap {
  margin: 0 0 4px 40px;
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-pick__steps {
  margin: 0 0 0 40px;
  padding-left: 1.1rem;
  font-size: 0.9rem;
}

.rt-pick__decision {
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-pick__actions {
  position: sticky;
  bottom: 0;
  display: flex;
  margin-top: 20px;
  padding: 8px 0;
  background: rgb(var(--v-theme-surface));
}
</style>
