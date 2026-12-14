<script setup>
// Next item (Revision 122): inside a For every, this item is ended where it stands and the run goes on to the next one.
// What the item gives and has not been given is asked here, one box a value, so the list the loop collects stays
// whole; a box left empty gives nothing. Cancel changes nothing. Not closed by a tap outside: words typed are kept.
import { ref, watch } from "vue";

const props = defineProps({
  open: { type: Boolean, default: false },
  /** The item's name ("photo") and its words ("the dancer"). */
  name: { type: String, default: "" },
  item: { type: String, default: "" },
  owes: { type: Array, default: () => [] },
  last: { type: Boolean, default: false },
});
const emit = defineEmits(["go", "close"]);
const typed = ref({});
watch(
  () => props.open,
  (on) => {
    if (on) typed.value = Object.fromEntries(props.owes.map((n) => [n, ""]));
  },
);
function go() {
  emit("go", props.owes.map((name) => ({ name, text: typed.value[name] ?? "" })).filter((g) => g.text.trim()));
}
</script>

<template>
  <v-dialog :model-value="open" max-width="480" persistent scrim="rgba(0,0,0,0.35)" @update:model-value="(v) => { if (!v) emit('close'); }">
    <v-card rounded="lg" variant="outlined" class="next-item-sheet">
      <v-card-title class="px-6 pt-6 pb-1">{{ last ? `Finish this ${name}` : `Next ${name}` }}</v-card-title>
      <v-card-text class="px-6 py-3">
        <p class="next-item-sheet__item">{{ item }}</p>
        <v-textarea
          v-for="(n, i) in owes"
          :key="n"
          v-model="typed[n]"
          :label="n"
          :autofocus="i === 0"
          variant="outlined"
          rows="1"
          auto-grow
          hide-details
          class="mb-3"
          :data-next-item-field="n"
        />
      </v-card-text>
      <v-card-actions class="px-6 pb-5">
        <v-spacer />
        <v-btn variant="text" @click="emit('close')">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :aria-label="last ? `Finish this ${name}` : `Go to the next ${name}`" @click="go">{{ last ? "Finish" : "Next" }}</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.next-item-sheet { background: rgb(var(--v-theme-surface)); }
.next-item-sheet__item { margin: 0 0 12px; font-weight: 600; overflow-wrap: anywhere; }
</style>
