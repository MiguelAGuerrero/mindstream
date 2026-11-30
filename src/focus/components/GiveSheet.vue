<script setup>
// Keep (slice 5): words or a link the step gives, as its artifact. A link is a
// name and where it is: only an http(s) address opens; anything else (a shelf,
// a notebook) is kept as words. Cancel keeps nothing.
import { computed, ref, watch } from "vue";

const props = defineProps({
  open: { type: Boolean, default: false },
  step: { type: String, default: "" },
});
const emit = defineEmits(["give", "close"]);
const words = ref("");
const name = ref("");
const where = ref("");
watch(
  () => props.open,
  (on) => {
    if (on) words.value = name.value = where.value = "";
  },
);
const can = computed(() => !!words.value.trim() || !!where.value.trim());
function give() {
  if (!can.value) return;
  emit("give", { words: words.value, link: where.value.trim() ? { name: name.value, where: where.value } : null });
}
</script>

<template>
  <v-dialog :model-value="open" max-width="480" scrim="rgba(0,0,0,0.35)" @update:model-value="(v) => { if (!v) emit('close'); }">
    <v-card rounded="lg" variant="outlined" class="give-sheet">
      <v-card-title class="px-6 pt-6 pb-1">Keep on this step</v-card-title>
      <v-card-text class="px-6 py-3">
        <p class="give-sheet__step">{{ step }}</p>
        <v-textarea v-model="words" label="Words (optional)" variant="outlined" rows="2" auto-grow hide-details class="mb-3" />
        <v-text-field v-model="name" label="Link name (optional)" variant="outlined" density="compact" hide-details class="mb-2" />
        <v-text-field v-model="where" label="Where: a link, or a place in words" variant="outlined" density="compact" hide-details />
        <p class="give-sheet__hint">Only a web address (http or https) opens; anything else is kept as words.</p>
      </v-card-text>
      <v-card-actions class="px-6 pb-5">
        <v-spacer />
        <v-btn variant="text" @click="emit('close')">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!can" @click="give">Keep</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.give-sheet { background: rgb(var(--v-theme-surface)); }
.give-sheet__step { margin: 0 0 12px; font-weight: 600; overflow-wrap: anywhere; }
.give-sheet__hint { margin: 8px 2px 0; font-size: 0.8rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
</style>
