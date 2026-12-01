<script setup>
// A paused run's note (what it waits on). Shown as a field only once there is
// a note or the person asks for one, so a board of paused runs is not a column
// of empty fields (Revision 52).
import { ref, nextTick } from "vue";

const props = defineProps({ text: { type: String, default: "" } });
const emit = defineEmits(["update"]);
const editing = ref(false);
const field = ref(null);
function start() {
  editing.value = true;
  nextTick(() => field.value?.focus?.());
}
</script>

<template>
  <div class="pause-note" @click.stop>
    <v-text-field
      v-if="editing || props.text"
      ref="field"
      :model-value="props.text"
      placeholder="Waiting on…"
      aria-label="What it waits on"
      variant="outlined"
      density="compact"
      hide-details
      @update:model-value="emit('update', $event)"
      @blur="editing = false"
    />
    <button v-else type="button" class="pause-note__add" aria-label="Add a note" @click="start">
      <v-icon icon="mdi-plus" size="14" />
      <span>Note</span>
    </button>
  </div>
</template>

<style scoped>
.pause-note__add {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 32px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font: inherit;
  font-size: 0.8125rem;
  cursor: pointer;
}
</style>
