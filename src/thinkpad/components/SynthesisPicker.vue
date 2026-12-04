<script setup>
// Synthesize (Revisions 80, 81): pick the paragraphs that share one broader idea.
// They become its evidence; an idea picked here brings its own evidence along.
// A sheet on phones, a dialog on desktop. Tap a paragraph to pick it; two or
// more start the synthesis. Cancel, the scrim or Back close it and nothing is
// made. A paragraph already in an open synthesis cannot be picked again.
import { computed, ref, watch } from "vue";
import { useDisplay } from "vuetify";
import { VBottomSheet, VDialog } from "vuetify/components";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  /** Top-level paragraphs [{ id, text, under, busy }] in document order. */
  candidates: { type: Array, default: () => [] },
});
const emit = defineEmits(["update:modelValue", "start"]);
const { smAndDown } = useDisplay();

const picked = ref([]);
watch(() => props.modelValue, (open) => { if (open) picked.value = []; });

const count = computed(() => picked.value.length);
function toggle(c) {
  if (c.busy) return;
  picked.value = picked.value.includes(c.id) ? picked.value.filter((id) => id !== c.id) : [...picked.value, c.id];
}
function close() {
  emit("update:modelValue", false);
}
function start() {
  if (count.value < 2) return;
  emit("start", [...picked.value]);
  close();
}
</script>

<template>
  <component
    :is="smAndDown ? VBottomSheet : VDialog"
    :model-value="modelValue"
    v-bind="smAndDown ? { inset: true } : { maxWidth: 560 }"
    scrim="rgba(0,0,0,0.35)"
    @update:model-value="(v) => emit('update:modelValue', v)"
  >
    <v-card class="spick" rounded="lg" aria-label="Pick paragraphs to synthesize">
      <div class="spick__head">
        <span class="spick__title">Pick paragraphs to synthesize</span>
      </div>
      <div class="spick__list" role="group" aria-label="Paragraphs">
        <button
          v-for="c in candidates"
          :key="c.id"
          type="button"
          class="spick__row"
          :class="{ 'spick__row--on': picked.includes(c.id), 'spick__row--busy': c.busy }"
          role="checkbox"
          :aria-checked="picked.includes(c.id)"
          :aria-disabled="c.busy"
          :disabled="c.busy"
          @click="toggle(c)"
        >
          <v-icon
            class="spick__box"
            :icon="c.busy ? 'mdi-set-merge' : picked.includes(c.id) ? 'mdi-checkbox-marked' : 'mdi-checkbox-blank-outline'"
            size="20"
          />
          <span class="spick__text">{{ c.text }}</span>
          <span v-if="c.busy" class="spick__note">In a synthesis</span>
          <span v-else-if="c.under" class="spick__note">+{{ c.under }} under it</span>
        </button>
      </div>
      <div class="spick__actions">
        <v-btn variant="text" @click="close">Cancel</v-btn>
        <v-spacer />
        <v-btn color="primary" variant="flat" prepend-icon="mdi-set-merge" :disabled="count < 2" @click="start">
          {{ count >= 2 ? `Synthesize ${count}` : "Synthesize" }}
        </v-btn>
      </div>
    </v-card>
  </component>
</template>

<style scoped>
.spick { display: flex; flex-direction: column; max-height: 80vh; }
.spick__head { padding: 16px 16px 8px; }
.spick__title { font-size: 1rem; font-weight: 500; }
.spick__list { flex: 1 1 auto; overflow-y: auto; padding: 0 12px; }
.spick__row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  margin-bottom: 6px;
  padding: 10px 12px;
  border: 1px solid var(--ms-border, rgba(var(--v-border-color), var(--v-border-opacity)));
  border-radius: 6px;
  background: transparent;
  color: inherit;
  text-align: left;
  font-size: 0.9rem;
  line-height: 1.4;
  cursor: pointer;
}
.spick__row--on { border-color: rgb(var(--v-theme-primary)); background: rgba(var(--v-theme-primary), 0.08); }
.spick__row--on .spick__box { color: rgb(var(--v-theme-primary)); }
.spick__row--busy { opacity: 0.55; cursor: default; }
.spick__box { flex: none; margin-top: 1px; }
.spick__text { flex: 1 1 auto; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.spick__note { flex: none; font-size: 0.75rem; opacity: 0.8; }
.spick__actions { display: flex; align-items: center; gap: 8px; padding: 8px 12px 12px; }
</style>
