<script setup>
// The document surface as a component (roadmap Revision 96): text as paragraphs, plain text in and out, editable or
// read only. Any tool can show and edit a piece of its text with it; ThinkPad builds its own page on the same editor
// (useDocumentEditor) with its marks and actions added. This component adds nothing a tool did not ask for.
//
//   v-model      the text ("\n\n" between paragraphs, "\n" a soft break)
//   editable     false: read only
//   placeholder  shown while it is empty
//   label        what it is, for screen readers
//
// A change is sent after a short pause and at once when the surface loses focus, so nothing typed is lost to a tap
// elsewhere.
import { onBeforeUnmount, watch } from "vue";
import { EditorContent } from "@tiptap/vue-3";
import { useDocumentEditor } from "./useDocumentEditor";
import { docJSONToText, textToDocJSON } from "./doc";

const props = defineProps({
  modelValue: { type: String, default: "" },
  editable: { type: Boolean, default: true },
  placeholder: { type: String, default: "Write…" },
  label: { type: String, default: "" },
});
const emit = defineEmits(["update:modelValue", "blur"]);

let pending = null;
let timer = null;
let settingContent = false;
function flush() {
  clearTimeout(timer);
  timer = null;
  if (pending === null) return;
  const text = pending;
  pending = null;
  if (text !== props.modelValue) emit("update:modelValue", text);
}

const editor = useDocumentEditor({
  content: textToDocJSON(props.modelValue ?? ""),
  editable: props.editable,
  placeholder: () => props.placeholder,
  editorProps: { attributes: { class: "doc-surface__text", ...(props.label ? { "aria-label": props.label } : {}), role: "textbox", "aria-multiline": "true" } },
  onUpdate({ editor: ed }) {
    if (settingContent) return;
    pending = docJSONToText(ed.getJSON());
    clearTimeout(timer);
    timer = setTimeout(flush, 400);
  },
  onBlur() {
    flush();
    emit("blur");
  },
});

// Text changed from outside (another screen, Undo): shown, unless it is what is being typed.
watch(
  () => props.modelValue,
  (text) => {
    const ed = editor.value;
    if (!ed || pending !== null) return;
    if (docJSONToText(ed.getJSON()) === (text ?? "")) return;
    settingContent = true;
    ed.commands.setContent(textToDocJSON(text ?? ""), false);
    settingContent = false;
  },
);
watch(
  () => props.editable,
  (v) => editor.value?.setEditable(v),
);

/** Puts the caret at the end, for a screen that opens on this surface. */
function focus() {
  editor.value?.commands.focus("end");
}
defineExpose({ focus, flush });

onBeforeUnmount(() => {
  flush();
  editor.value?.destroy();
});
</script>

<template>
  <EditorContent :editor="editor" class="doc-surface" :class="{ 'doc-surface--read': !props.editable }" />
</template>

<style scoped>
.doc-surface :deep(.doc-surface__text) {
  outline: none;
  font-size: 1rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.doc-surface :deep(.doc-surface__text p) {
  margin: 0 0 0.6em;
}
.doc-surface :deep(.doc-surface__text p:last-child) {
  margin-bottom: 0;
}
.doc-surface :deep(p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  pointer-events: none;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>
