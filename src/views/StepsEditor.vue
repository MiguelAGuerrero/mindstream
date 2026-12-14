<script setup>
// The one place a routine's steps are typed as lines (Revision 121). Every screen where several steps are written at
// once uses it: Routines' Edit (Lines, and the Steps view's Break it down and In any order), Focus's Break down, a
// goal's "Split it into smaller steps" and ThinkPad's reply with steps. So the lines read the same everywhere, in the
// notation of Revision 100 (`src/runbook/notation.js`: a value in braces where it is first written, "For every …:" and
// "To …:" with lines indented under them, "Takes {x}").
//
// It is the lines editor (LinesEditor: CodeMirror, line numbers, Tab and Shift+Tab, names coloured as read, a verb's
// routines offered) with, under it, Outdent · Indent · Paste steps for a phone (no Tab key), and, when asked, what the
// lines give and the problems that keep them from being written. A screen with a bar of its own (Focus's Break down)
// turns the bar off and calls `shift`. What the lines are read with (`reading`: the values already known, the
// routines a line can run, the verbs) is the screen's: it knows where the lines go.
import { computed, ref } from "vue";
import LinesEditor from "./LinesEditor.vue";
import PasteRoutineDialog from "../workflows/components/PasteRoutineDialog.vue";
import { readNotation } from "../runbook/notation";
import { sayQualified } from "../runbook/editorWords";
import { appendLines } from "../runbook/pasted";

const props = defineProps({
  modelValue: { type: String, default: "" },
  label: { type: String, default: "The steps, one a line" },
  placeholder: { type: String, default: "" },
  autofocus: { type: Boolean, default: false },
  /** How the lines are read (readNotation's options). */
  reading: { type: Object, default: () => ({ inline: true }) },
  /** Outdent · Indent · Paste steps under the box (off where the screen has its own). */
  bar: { type: Boolean, default: true },
  /** "Gives …" at the end of the bar: what the lines give. */
  gives: { type: Boolean, default: false },
  /** The problems listed under the box, each with its line. */
  problems: { type: Boolean, default: false },
});
const emit = defineEmits(["update:modelValue", "caret"]);

const box = ref(null);
const read = computed(() => readNotation(props.modelValue, props.reading ?? { inline: true }));
const lineAt = (n) => String(props.modelValue ?? "").split("\n")[n]?.trim() ?? "";
const shown = computed(() => (props.problems && props.modelValue.trim() ? read.value.problems : []));

const set = (v) => v !== props.modelValue && emit("update:modelValue", v);
/** Paste steps: the lines read from what was pasted, after the last line written. */
const pasting = ref(false);
function addPasted({ lines }) {
  set(appendLines(props.modelValue, lines));
  pasting.value = false;
}

/** Indent (1) or outdent (-1) the lines the selection touches. */
const shift = (by) => box.value?.shift(by);
defineExpose({ shift, putLine: (line) => box.value?.putLine(line), focus: () => box.value?.focus(), read });
</script>

<template>
  <div class="steps-editor">
    <LinesEditor
      ref="box"
      class="steps-editor__box"
      :model-value="modelValue"
      :label="label"
      :placeholder="placeholder"
      :reading="reading"
      :autofocus="autofocus"
      @update:model-value="set"
      @caret="(n) => emit('caret', n)"
    />
    <ul v-if="shown.length" class="steps-editor__problems" aria-label="Problems" aria-live="polite">
      <li v-for="(p, i) in shown" :key="i"><span class="steps-editor__problem-line">{{ lineAt(p.n) }}</span> {{ p.text }}</li>
    </ul>
    <div v-if="bar" class="steps-editor__bar" role="toolbar" aria-label="Indent">
      <v-btn variant="outlined" prepend-icon="mdi-format-indent-decrease" @mousedown.prevent @click="shift(-1)">Outdent</v-btn>
      <v-btn variant="outlined" prepend-icon="mdi-format-indent-increase" @mousedown.prevent @click="shift(1)">Indent</v-btn>
      <v-btn variant="outlined" prepend-icon="mdi-content-paste" @click="pasting = true">Paste steps</v-btn>
      <template v-if="gives">
        <v-spacer />
        <span class="steps-editor__gives">Gives <span v-if="read.gives" class="steps-editor__used">{{ sayQualified(read.gives) }}</span><span v-else>nothing yet</span></span>
      </template>
    </div>
    <PasteRoutineDialog v-if="bar" v-model="pasting" mode="add" @done="addPasted" />
  </div>
</template>

<style scoped>
.steps-editor {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
}
.steps-editor__box {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.steps-editor__box :deep(.cm-editor) {
  flex: 1 1 auto;
  min-height: 0;
}
.steps-editor__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.steps-editor__problems {
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 0.875rem;
  color: rgb(var(--v-theme-warning));
}
.steps-editor__problem-line {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  margin-right: 4px;
}
.steps-editor__problem-line::after {
  content: ":";
}
.steps-editor__gives {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.steps-editor__used {
  color: rgb(var(--v-theme-on-surface));
  border: 1px solid rgba(var(--v-theme-on-surface), 0.45);
  border-radius: 999px;
  padding: 0 7px;
}
</style>
