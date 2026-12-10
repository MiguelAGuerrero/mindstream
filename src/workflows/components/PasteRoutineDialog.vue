<script setup>
// Paste a routine, or steps into one, written elsewhere (src/runbook/pasted.js): the text pasted, read as the
// routine's lines beneath it, and the name it gives (a new routine only), changeable. "Copy format for an agent"
// puts the instructions on the clipboard, to paste into an agent with what the routine is for. Nothing here asks an
// agent. Ends with Cancel, or Make routine / Add steps (the lines go into the routine's draft, where they are saved
// or cancelled as any typed lines; the opener closes it once they are in). A stray tap outside does not close it: what was pasted would go.
import { computed, ref, watch } from "vue";
import { AGENT_FORMAT, fromPasted } from "../../runbook/pasted";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  /** "new": makes a routine (asks its name); "add": adds steps to the routine being edited. */
  mode: { type: String, default: "new" },
  /** Why the last Make routine was refused (the name taken…), said under the name. */
  error: { type: String, default: "" },
});
const emit = defineEmits(["update:modelValue", "done"]);

const text = ref("");
const name = ref("");
let nameTyped = false;
const copied = ref("");
const showFormat = ref(false);

const read = computed(() => fromPasted(text.value));
const shown = computed(() => (read.value.lines ? read.value.lines.split("\n") : []));
watch(
  () => read.value.name,
  (n) => {
    if (!nameTyped) name.value = n;
  },
);
watch(
  () => props.modelValue,
  (open) => {
    if (open) return;
    text.value = "";
    name.value = "";
    nameTyped = false;
    copied.value = "";
    showFormat.value = false;
  },
);

const ready = computed(() => !!read.value.lines && (props.mode !== "new" || !!name.value.trim()));

function close() {
  emit("update:modelValue", false);
}
function done() {
  if (!ready.value) return;
  // The one who opened it closes it once the lines are in (a refusal keeps what was pasted here).
  emit("done", { name: name.value.trim(), lines: read.value.lines });
}
function typedName(v) {
  nameTyped = true;
  name.value = v;
}

async function copyFormat() {
  try {
    await navigator.clipboard.writeText(AGENT_FORMAT);
    copied.value = "Copied. Paste it into your agent, say what the routine is for, then paste its answer here.";
    showFormat.value = false;
  } catch {
    // No clipboard (an old browser, or permission refused): the words shown, to select and copy by hand.
    copied.value = "";
    showFormat.value = true;
  }
}
</script>

<template>
  <v-dialog :model-value="modelValue" max-width="640" persistent scrollable scrim="rgba(0,0,0,0.35)" @update:model-value="(v) => emit('update:modelValue', v)">
    <v-card class="pr" :aria-label="mode === 'new' ? 'Paste a routine' : 'Paste steps'">
      <v-card-title class="px-6 pt-6 pb-1">{{ mode === "new" ? "Paste a routine" : "Paste steps" }}</v-card-title>
      <v-card-text class="px-6 pb-2">
        <p class="pr-hint">Paste steps written elsewhere, by you or an agent. Numbers, bullets and the talk around them are left out.</p>
        <div class="pr-copy">
          <v-btn variant="outlined" prepend-icon="mdi-content-copy" @click="copyFormat">Copy format for an agent</v-btn>
          <p v-if="copied" class="pr-hint" role="status">{{ copied }}</p>
        </div>
        <v-textarea v-if="showFormat" :model-value="AGENT_FORMAT" label="Format for an agent (select and copy)" variant="outlined" readonly rows="6" hide-details class="mb-3" />
        <v-textarea v-model="text" label="Paste here" variant="outlined" rows="5" no-resize hide-details autofocus autocapitalize="off" spellcheck="false" />
        <v-text-field
          v-if="mode === 'new'"
          :model-value="name"
          label="What is it called?"
          variant="outlined"
          class="mt-3"
          :error-messages="error || undefined"
          :hide-details="!error"
          @update:model-value="typedName"
        />
        <template v-if="read.lines">
          <p class="pr-label">Reads as {{ shown.length }} {{ shown.length === 1 ? "line" : "lines" }}</p>
          <ol class="pr-lines" aria-label="As read">
            <li v-for="(l, i) in shown" :key="i" :style="{ paddingLeft: `${(l.length - l.trimStart().length) * 8}px` }">{{ l.trim() }}</li>
          </ol>
        </template>
        <p v-else-if="text.trim()" class="pr-hint" role="status">No steps found in that. Put one step on each line.</p>
      </v-card-text>
      <v-card-actions class="px-6 pb-5">
        <v-spacer />
        <v-btn variant="text" @click="close">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!ready" @click="done">{{ mode === "new" ? "Make routine" : "Add steps" }}</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.pr-hint {
  margin: 0 0 12px;
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.pr-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 12px;
}
.pr-copy .pr-hint {
  margin: 0;
}
.pr-label {
  margin: 16px 0 4px;
  font-size: 0.75rem;
  font-weight: 500;
}
.pr-lines {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--ms-border);
}
.pr-lines li {
  padding: 6px 0;
  border-bottom: 1px solid var(--ms-border);
  font-size: 1rem;
}
</style>
