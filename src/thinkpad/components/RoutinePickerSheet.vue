<script setup>
// Choose a routine to run here (Miguel, 2026-12-06): at a point in the document (the + beside a line) or on a
// selected passage. Every routine that is writing from start to finish, the person's own and the shipped ones, one
// list, searchable. One tap starts it; Close (or tapping outside) starts nothing.
import { computed, ref, watch } from "vue";
import { VBottomSheet } from "vuetify/components";

const props = defineProps({
  /** Open or not. */
  modelValue: { type: Boolean, default: false },
  /** [{ id, label, about, steps }] */
  routines: { type: Array, default: () => [] },
  /** What the sheet is for, said in its heading. */
  heading: { type: String, default: "Run a routine here" },
  /** One line under the heading: where the result goes. */
  note: { type: String, default: "" },
});
const emit = defineEmits(["update:modelValue", "pick"]);

const find = ref("");
watch(() => props.modelValue, (open) => { if (open) find.value = ""; });
const fold = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
const found = computed(() => {
  const q = fold(find.value).trim();
  return q ? props.routines.filter((r) => fold(`${r.label} ${r.about}`).includes(q)) : props.routines;
});

function close() { emit("update:modelValue", false); }
function pick(r) {
  // The pick first: closing clears what the page was asked for.
  emit("pick", r);
  emit("update:modelValue", false);
}
</script>

<template>
  <VBottomSheet :model-value="modelValue" inset @update:model-value="(v) => { if (!v) close(); }">
    <v-card class="routine-sheet" flat role="dialog" :aria-label="heading">
      <div class="routine-sheet__head">
        <div class="routine-sheet__titles">
          <div class="routine-sheet__heading">{{ heading }}</div>
          <div v-if="note" class="routine-sheet__note">{{ note }}</div>
        </div>
        <v-btn variant="text" color="primary" @click="close">Close</v-btn>
      </div>
      <input
        v-model="find"
        class="routine-sheet__find"
        type="search"
        placeholder="Find a routine"
        aria-label="Find a routine"
      />
      <ul class="routine-sheet__list" aria-label="Routines">
        <li v-for="r in found" :key="r.id">
          <button type="button" class="routine-sheet__row" @click="pick(r)">
            <span class="routine-sheet__name">{{ r.label }}</span>
            <span v-if="r.about" class="routine-sheet__about">{{ r.about }}</span>
          </button>
        </li>
      </ul>
      <div v-if="!found.length" class="routine-sheet__hint">
        {{ routines.length ? "No routine by that name." : "No routines yet." }} Only routines that are writing from start to finish are listed.
      </div>
    </v-card>
  </VBottomSheet>
</template>

<style scoped>
.routine-sheet {
  display: grid;
  gap: 10px;
  padding: 12px 12px calc(12px + env(safe-area-inset-bottom, 0));
}
.routine-sheet__head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.routine-sheet__titles {
  flex: 1 1 auto;
  min-width: 0;
}
.routine-sheet__heading {
  font-weight: 600;
}
.routine-sheet__note,
.routine-sheet__about,
.routine-sheet__hint {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.routine-sheet__find {
  min-height: 44px;
  padding: 8px 12px;
  border: var(--ms-border);
  border-radius: 8px;
  font: inherit;
  color: inherit;
  background: transparent;
}
.routine-sheet__list {
  display: grid;
  gap: 4px;
  max-height: 50vh;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}
.routine-sheet__row {
  display: grid;
  gap: 2px;
  width: 100%;
  min-height: 44px;
  padding: 8px 12px;
  border: 0;
  border-radius: 8px;
  font: inherit;
  color: inherit;
  text-align: left;
  background: rgba(var(--v-theme-on-surface), 0.04);
  cursor: pointer;
}
</style>
