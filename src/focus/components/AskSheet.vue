<script setup>
// Ask… (slice 5): the step asks another tool, by verb, and the run waits on the
// reply. The choices come from the registry (Focus never names a tool); each
// says what comes back. Cancel closes it with nothing sent.
defineProps({
  open: { type: Boolean, default: false },
  /** The step's words. */
  step: { type: String, default: "" },
  /** { want, tool, label, hint } from useFocusHandoff().askOptions. */
  options: { type: Array, default: () => [] },
});
const emit = defineEmits(["ask", "close"]);
</script>

<template>
  <v-dialog :model-value="open" max-width="480" scrim="rgba(0,0,0,0.35)" @update:model-value="(v) => { if (!v) emit('close'); }">
    <v-card rounded="lg" variant="outlined" class="ask-sheet">
      <v-card-title class="px-6 pt-6 pb-1">Ask about this step</v-card-title>
      <v-card-text class="px-6 py-3">
        <p class="ask-sheet__step">{{ step }}</p>
        <button v-for="o in options" :key="o.want" type="button" class="ask-sheet__option" @click="emit('ask', o.want)">
          <v-icon :icon="o.tool.icon" size="18" />
          <span class="ask-sheet__text">
            <span class="ask-sheet__label">{{ o.label }}</span>
            <span class="ask-sheet__hint">{{ o.hint }}</span>
          </span>
        </button>
        <p class="ask-sheet__note">The run waits on it here, and you can carry on meanwhile.</p>
      </v-card-text>
      <v-card-actions class="px-6 pb-5">
        <v-spacer />
        <v-btn variant="text" @click="emit('close')">Cancel</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.ask-sheet { background: rgb(var(--v-theme-surface)); }
.ask-sheet__step { margin: 0 0 12px; font-weight: 600; overflow-wrap: anywhere; }
.ask-sheet__option {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 52px;
  margin-bottom: 6px;
  padding: 8px 12px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 8px;
  background: transparent;
  color: inherit;
  text-align: start;
  cursor: pointer;
}
.ask-sheet__option:hover { border-color: rgb(var(--v-theme-primary)); }
.ask-sheet__text { display: flex; flex-direction: column; min-width: 0; }
.ask-sheet__label { font-size: 0.95rem; }
.ask-sheet__hint { font-size: 0.8rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.ask-sheet__note { margin: 8px 2px 0; font-size: 0.8rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
</style>
