<script setup>
// A step that gives a list (a For each goes over it): one row per item, Add for
// another, × to take one out. Each change is typed into the step's value as its
// items, as a step's own field is (no notice per keystroke).
import { nextTick, ref } from "vue";

const props = defineProps({
  name: { type: String, required: true },
  items: { type: Array, default: () => [] },
  asked: { type: Boolean, default: false },
  /** Words above the rows, in place of "<name> · one per line". */
  label: { type: String, default: "" },
  /** What a row is called to a screen reader, in place of the name. */
  rowLabel: { type: String, default: "" },
});
const emit = defineEmits(["change"]);

let key = 0;
const rows = ref((props.items.length ? props.items : [""]).map((text) => ({ key: key++, text })));
const list = ref(null);

function send() {
  emit("change", rows.value.map((r) => r.text.trim()).filter(Boolean));
}
function add(at = rows.value.length) {
  rows.value.splice(at, 0, { key: key++, text: "" });
  nextTick(() => list.value?.querySelectorAll("input")[at]?.focus());
}
function remove(i) {
  rows.value.splice(i, 1);
  if (!rows.value.length) rows.value.push({ key: key++, text: "" });
  send();
}
</script>

<template>
  <div class="list-field" role="group" :aria-label="`The list ${name}`">
    <p class="list-field__label">{{ label || `${name}${asked ? " (asked)" : ""} · one per line` }}</p>
    <ol ref="list" class="list-field__rows">
      <li v-for="(row, i) in rows" :key="row.key" class="list-field__row">
        <v-text-field
          v-model="row.text"
          :aria-label="`${rowLabel || name} ${i + 1}`"
          variant="outlined"
          density="compact"
          hide-details
          @update:model-value="send"
          @keydown.enter.prevent="add(i + 1)"
        />
        <v-btn icon="mdi-close" size="small" variant="text" :aria-label="`Take out ${row.text || 'this row'}`" @click="remove(i)" />
      </li>
    </ol>
    <v-btn size="small" variant="text" prepend-icon="mdi-plus" @click="add()">Add</v-btn>
  </div>
</template>

<style scoped>
.list-field__label {
  margin: 0 0 4px;
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.list-field__rows {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.list-field__row {
  display: flex;
  align-items: center;
  gap: 4px;
}
</style>
