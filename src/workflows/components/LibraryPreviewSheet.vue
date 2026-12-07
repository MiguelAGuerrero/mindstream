<script setup>
// One shipped routine, read before it is copied: what it is for and its steps in plain words (libraryPreviewRows),
// what it calls and what it goes through indented under it. Copy to my routines makes it the person's (the page does
// the write); when they already have one of that name, Open yours instead. Close, or a tap outside, does nothing.
import { VBottomSheet } from "vuetify/components";

defineProps({
  /** Open or not. */
  modelValue: { type: Boolean, default: false },
  /** The library row: { id, name, about, yours? }, or null. */
  routine: { type: Object, default: null },
  /** libraryPreviewRows: [{ depth, kind, words, gives?, with? }] */
  rows: { type: Array, default: () => [] },
});
const emit = defineEmits(["update:modelValue", "copy", "open-yours"]);

const close = () => emit("update:modelValue", false);
/** What a row says, by its kind. */
function line(r) {
  if (r.kind === "call") return `Runs “${r.words}”${r.with?.length ? ` ${r.with.join(", ")}` : ""}`;
  if (r.kind === "slot") return `Runs the one chosen: ${r.words}`;
  return r.words;
}
</script>

<template>
  <VBottomSheet :model-value="modelValue" inset @update:model-value="(v) => { if (!v) close(); }">
    <v-card v-if="routine" class="lib-sheet" flat role="dialog" :aria-label="routine.name">
      <div class="lib-sheet__head">
        <div class="lib-sheet__titles">
          <div class="lib-sheet__name">{{ routine.name }}</div>
          <div class="lib-sheet__about">{{ routine.about }}</div>
        </div>
        <v-btn variant="text" color="primary" @click="close">Close</v-btn>
      </div>
      <ol class="lib-sheet__steps" aria-label="Its steps">
        <li v-for="(r, i) in rows" :key="i" :class="['lib-sheet__step', `lib-sheet__step--${r.kind}`]" :style="{ paddingLeft: `${r.depth * 16 + 4}px` }">
          <span>{{ line(r) }}</span>
          <span v-if="r.gives" class="lib-sheet__gives">→ {{ r.gives }}</span>
        </li>
      </ol>
      <div class="lib-sheet__actions">
        <v-btn v-if="routine.yours" color="primary" variant="flat" @click="emit('open-yours', routine.yours)">Open yours</v-btn>
        <v-btn v-else color="primary" variant="flat" @click="emit('copy', routine.id)">Copy to my routines</v-btn>
      </div>
    </v-card>
  </VBottomSheet>
</template>

<style scoped>
.lib-sheet {
  display: grid;
  gap: 10px;
  padding: 12px 12px calc(12px + env(safe-area-inset-bottom, 0));
}
.lib-sheet__head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.lib-sheet__titles {
  flex: 1 1 auto;
  min-width: 0;
}
.lib-sheet__name {
  font-weight: 600;
}
.lib-sheet__about,
.lib-sheet__gives {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.lib-sheet__steps {
  display: grid;
  gap: 6px;
  max-height: 50vh;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}
.lib-sheet__step {
  display: grid;
  gap: 2px;
  padding-top: 4px;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.lib-sheet__step--call span:first-child,
.lib-sheet__step--each span:first-child,
.lib-sheet__step--any span:first-child {
  font-weight: 500;
}
.lib-sheet__actions {
  display: flex;
  justify-content: flex-end;
}
</style>
