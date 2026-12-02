<script setup>
// Break it down: the same steps for each of several things (roadmap Revision 65).
// The things to go through, what each one is called, and the steps written once.
// Nothing is made until Start; Cancel (or the scrim) leaves everything as it was.
import { computed, ref, watch } from "vue";
import ListField from "./ListField.vue";

const props = defineProps({
  open: { type: Boolean, default: false },
  /** What is being worked on, shown on top. */
  subject: { type: String, default: "" },
  /** Saved routines to take the steps from: [{ id, name, setup: { item, items, steps } }]. */
  routines: { type: Array, default: () => [] },
});
const emit = defineEmits(["start", "close"]);

const item = ref("item");
const items = ref([]);
const steps = ref([]);
const keep = ref(false);
const used = ref(null);
// A fresh sheet each time it opens (ListField reads its rows once, so it is remounted by the key).
const round = ref(0);
watch(
  () => props.open,
  (on) => {
    if (!on) return;
    item.value = "item";
    items.value = [];
    steps.value = [];
    keep.value = false;
    used.value = null;
    round.value++;
  },
);
/** Use a saved routine: its steps (and, for one kept this way, what each is called and its items) fill the sheet. */
function use(id) {
  const setup = props.routines.find((r) => r.id === id)?.setup;
  if (!setup) return;
  if (setup.item) item.value = setup.item;
  if (setup.items.length) items.value = [...setup.items];
  steps.value = [...setup.steps];
  round.value++;
}
const one = computed(() => item.value.trim() || "item");
const canStart = computed(() => items.value.length > 0 && steps.value.length > 0);
function start() {
  if (canStart.value) emit("start", { item: one.value, items: items.value, steps: steps.value, keep: keep.value });
}
</script>

<template>
  <v-dialog :model-value="open" max-width="520" scrim="rgba(0,0,0,0.35)" scrollable @update:model-value="(v) => { if (!v) emit('close'); }">
    <v-card rounded="lg" variant="outlined" class="each-sheet" aria-label="The same steps for each">
      <v-card-title class="px-6 pt-6 pb-0 each-sheet__title">The same steps for each</v-card-title>
      <p v-if="subject" class="px-6 mb-0 text-body-medium text-medium-emphasis each-sheet__subject">{{ subject }}</p>
      <v-card-text class="px-6 py-4 each-sheet__body">
        <v-text-field
          v-model="item"
          label="Call each one"
          variant="outlined"
          density="compact"
          hide-details
          class="each-sheet__name"
        />
        <ListField :key="`items-${round}`" name="each" :items="items" :label="`Each ${one}`" :row-label="one" @change="(list) => (items = list)" />
        <ListField :key="`steps-${round}`" name="steps" :items="steps" :label="`Steps for each ${one}`" row-label="Step" @change="(list) => (steps = list)" />
        <v-select
          v-if="routines.length"
          v-model="used"
          :items="routines"
          item-title="name"
          item-value="id"
          label="Use a saved routine"
          variant="outlined"
          density="compact"
          hide-details
          @update:model-value="use"
        />
        <v-checkbox v-model="keep" label="Keep as a routine for next time" density="compact" hide-details />
      </v-card-text>
      <v-card-actions class="px-6 pb-5">
        <span v-if="canStart" class="text-body-small text-medium-emphasis">{{ items.length }} × {{ steps.length }} {{ steps.length === 1 ? "step" : "steps" }}</span>
        <v-spacer />
        <v-btn variant="text" @click="emit('close')">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!canStart" @click="start">Start</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.each-sheet__body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.each-sheet__name {
  max-width: 220px;
}
</style>
