<script setup>
// The box a routine's lines are typed in (roadmap Revision 100), a plain-text
// editor (CodeMirror 6): line numbers; Tab and Shift+Tab indent and outdent
// the lines the selection touches, two spaces a level (indentLines); Enter
// keeps the indent, one level in after a "For every …:" line; each name is
// coloured where it stands by how it is read (written here, used, a problem;
// marksOf), a line with a problem is tinted, and guides show what is under a
// loop. On a phone (no Tab key) the Indent and Outdent buttons beside it call
// shift(). Escape then Tab leaves the box from the keyboard.
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { EditorSelection, EditorState, Prec, StateField } from "@codemirror/state";
import { Decoration, EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers, placeholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import { indentLines } from "../../runbook/notation";
import { lineInto, marksOf, newLineAt } from "../../runbook/notationMarks";
import { cleanPaste } from "../../runbook/pasted";

const props = defineProps({
  modelValue: { type: String, default: "" },
  label: { type: String, default: "" },
  placeholder: { type: String, default: "" },
  autofocus: { type: Boolean, default: false },
  /** How the lines are read for their marks (readNotation's options): Focus's Break down passes the run's values. */
  reading: { type: Object, default: () => ({}) },
});
const emit = defineEmits(["update:modelValue", "caret"]);

const host = ref(null);
let view = null;
// What the box itself sent up comes back down a moment later; by then more may have been typed (an Enter straight after
// a word), so an echo of the box's own text is never taken in: it would undo what was typed since.
const sent = new Set();

/** The decorations for a document: the names marked, problem lines tinted, and the guides in each indent. */
function decorate(doc) {
  const text = doc.toString();
  const { marks, problems } = marksOf(text, props.reading);
  const out = marks.map((m) => Decoration.mark({ class: `cm-ms-${m.kind}` }).range(m.from, m.to));
  for (const line of new Set(problems.map((p) => p.line))) if (line < doc.lines) out.push(Decoration.line({ class: "cm-ms-problem-line" }).range(doc.line(line + 1).from));
  for (let n = 1; n <= doc.lines; n++) {
    const l = doc.line(n);
    const lead = /^[ \t]*/.exec(l.text)[0].length;
    if (lead && lead < l.length) out.push(Decoration.mark({ class: "cm-ms-lead" }).range(l.from, l.from + lead));
  }
  return Decoration.set(out, true);
}
const marksField = StateField.define({
  create: (state) => decorate(state.doc),
  update: (deco, tr) => (tr.docChanged ? decorate(tr.state.doc) : deco),
  provide: (f) => EditorView.decorations.from(f),
});

/** The smallest change that turns `a` into `b`. */
function changeBetween(a, b) {
  let from = 0;
  while (from < a.length && from < b.length && a[from] === b[from]) from++;
  let ea = a.length;
  let eb = b.length;
  while (ea > from && eb > from && a[ea - 1] === b[eb - 1]) {
    ea--;
    eb--;
  }
  return { from, to: ea, insert: b.slice(from, eb) };
}

/** Indent (by = 1) or outdent (by = -1) the lines the selection touches. */
function shift(by) {
  if (!view) return false;
  const doc = view.state.doc.toString();
  const sel = view.state.selection.main;
  const r = indentLines(doc, sel.from, sel.to, by);
  if (r.text !== doc) view.dispatch({ changes: changeBetween(doc, r.text), selection: EditorSelection.single(r.caret, r.end), scrollIntoView: true, userEvent: "input.indent" });
  view.focus();
  return true;
}
// A line break typed any other way (a phone keyboard's Enter often arrives as text, not as a key) is given the same indent.
const indentTypedBreak = EditorView.inputHandler.of((v, from, to, text) => {
  if (text !== "\n") return false;
  const insert = newLineAt(v.state.doc.toString(), from);
  v.dispatch({ changes: { from, to, insert }, selection: EditorSelection.cursor(from + insert.length), scrollIntoView: true, userEvent: "input.type" });
  return true;
});

function enter(v) {
  const sel = v.state.selection.main;
  const insert = newLineAt(v.state.doc.toString(), sel.from);
  v.dispatch({ changes: { from: sel.from, to: sel.to, insert }, selection: EditorSelection.cursor(sel.from + insert.length), scrollIntoView: true, userEvent: "input" });
  return true;
}

const theme = EditorView.theme({
  "&": { fontSize: "1rem", border: "var(--ms-border)", borderRadius: "4px", backgroundColor: "transparent", color: "rgb(var(--v-theme-on-surface))" },
  "&.cm-focused": { outline: "none", borderColor: "rgb(var(--v-theme-primary))" },
  ".cm-scroller": { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", lineHeight: "1.6", minHeight: "8.5em" },
  ".cm-content": { padding: "8px 0", caretColor: "rgb(var(--v-theme-primary))" },
  ".cm-line": { padding: "0 10px 0 6px" },
  ".cm-gutters": { backgroundColor: "transparent", border: "none", borderRight: "var(--ms-border)", color: "rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity))" },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 8px 0 10px", minWidth: "2.2em" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "rgba(var(--v-theme-primary), 0.06)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "rgba(var(--v-theme-primary), 0.28) !important" },
  ".cm-cursor": { borderLeftColor: "rgb(var(--v-theme-primary))", borderLeftWidth: "2px" },
  ".cm-placeholder": { color: "rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity))" },
  ".cm-ms-declared": { color: "rgb(var(--v-theme-primary))", fontWeight: "600" },
  ".cm-ms-used": { color: "rgb(var(--v-theme-primary))", textDecoration: "underline", textDecorationColor: "rgba(var(--v-theme-primary), 0.45)", textUnderlineOffset: "3px" },
  ".cm-ms-problem": { color: "rgb(var(--v-theme-warning))", textDecoration: "underline wavy", textDecorationColor: "rgb(var(--v-theme-warning))", textUnderlineOffset: "3px" },
  // A line that runs one of the person's routines (Revision 107): its words in the accent, underlined.
  ".cm-ms-call": { color: "rgb(var(--v-theme-primary))", textDecoration: "underline", textUnderlineOffset: "3px" },
  ".cm-ms-problem-line": { backgroundColor: "rgba(var(--v-theme-warning), 0.08)" },
  // A guide every two spaces of indent, at the left of each level.
  ".cm-ms-lead": { backgroundImage: "repeating-linear-gradient(to right, var(--ms-border-color) 0 1px, transparent 1px 2ch)" },
});

onMounted(() => {
  view = new EditorView({
    parent: host.value,
    state: EditorState.create({
      doc: props.modelValue,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        drawSelection(),
        history(),
        indentUnit.of("  "),
        EditorState.tabSize.of(2),
        EditorView.lineWrapping,
        placeholder(props.placeholder),
        EditorView.contentAttributes.of({ "aria-label": props.label, "aria-multiline": "true", autocapitalize: "sentences", spellcheck: "true", enterkeyhint: "enter" }),
        Prec.high(keymap.of([
          { key: "Tab", run: () => shift(1) },
          { key: "Shift-Tab", run: () => shift(-1) },
          { key: "Enter", run: enter },
        ])),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        indentTypedBreak,
        // A list pasted from elsewhere (an agent's answer) comes in as lines: numbers, bullets and marks left out.
        EditorView.clipboardInputFilter.of((text) => cleanPaste(text)),
        marksField,
        theme,
        EditorView.updateListener.of((u) => {
          if (u.docChanged) {
            const t = u.state.doc.toString();
            sent.add(t);
            emit("update:modelValue", t);
          }
          if (u.docChanged || u.selectionSet || u.focusChanged) emit("caret", u.state.doc.lineAt(u.state.selection.main.head).number - 1);
        }),
      ],
    }),
  });
  if (props.autofocus) view.focus();
});
onBeforeUnmount(() => {
  view?.destroy();
  view = null;
});

// Text that arrives from outside (the saved draft read again) is taken in, unless it is what the box already holds.
watch(
  () => props.modelValue,
  (t) => {
    if (!view) return;
    const echo = sent.has(t);
    sent.clear();
    if (echo) return;
    const doc = view.state.doc.toString();
    if (t !== doc) view.dispatch({ changes: changeBetween(doc, t ?? "") });
  },
);

/** Put a whole line in at the caret (lineInto): Break down's "Run one of your routines" uses it. */
function putLine(line) {
  if (!view) return;
  const doc = view.state.doc.toString();
  const r = lineInto(doc, view.state.selection.main.head, line);
  view.dispatch({ changes: changeBetween(doc, r.text), selection: EditorSelection.cursor(r.caret), scrollIntoView: true, userEvent: "input" });
  view.focus();
}

defineExpose({ shift, putLine, focus: () => view?.focus() });
</script>

<template>
  <div ref="host" class="lines-editor" />
</template>
