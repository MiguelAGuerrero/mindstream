<script setup>
// The box a routine's lines are typed in (roadmap Revision 100), a plain-text
// editor (CodeMirror 6): line numbers; Tab and Shift+Tab indent and outdent
// the lines the selection touches, two spaces a level (indentLines); Enter
// keeps the indent, one level in after a "For every …:" line; each name is
// coloured where it stands by how it is read (written here, used, a problem;
// marksOf), a line with a problem is tinted, and guides show what is under a
// loop. On a phone (no Tab key) the Indent and Outdent buttons beside it call
// shift(). Escape then Tab leaves the box from the keyboard.
//
// Revision 120: with `reading.verbs` (words → the routines that do their verb), a plain step's verb has a dotted
// underline; tapping it lists those routines, and choosing one writes the line to run it (linkedLine: what followed the
// verb handed over, typed words in quotes). "Keep it a plain step", or closing the list, changes nothing. A step with lines
// indented under it can also keep them as how its verb is done (keepLinesAs): they become a "To …:" block above it that
// the step runs, and that every step with the verb is offered once saved. The editor's own Undo takes it back.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { VBottomSheet } from "vuetify/components";
import { EditorSelection, EditorState, Prec, StateField } from "@codemirror/state";
import { Decoration, EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers, placeholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import { indentLines, linkedLine } from "../../runbook/notation";
import { verbOf } from "../../engine/verbs";
import { lineInto, marksOf, newLineAt } from "../../runbook/notationMarks";
import { cleanPaste } from "../../runbook/pasted";
import { keepLinesAs } from "../../runbook/fromSteps";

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
// The routines that do a line's verb, listed from a tap on it (Revision 120).
const verbAt = ref(null); // { line: 1-based, text, doers }
const verbOpen = computed({ get: () => !!verbAt.value, set: (v) => { if (!v) verbAt.value = null; } });
const verbWord = computed(() => verbOf(verbAt.value?.text, (verbAt.value?.doers ?? []).map((d) => d.words)) ?? "");
const verbTap = EditorView.domEventHandlers({
  click(e, v) {
    const el = e.target instanceof Element ? e.target.closest(".cm-ms-verb") : null;
    if (!el || typeof props.reading?.verbs !== "function") return false;
    const line = v.state.doc.lineAt(v.posAtDOM(el));
    const doers = props.reading.verbs(line.text.trim());
    if (!doers.length && !keepLinesAs(v.state.doc.toString(), line.number)) return false;
    verbAt.value = { line: line.number, text: line.text, doers };
    return true;
  },
});
// The step's lines kept as how its verb is done: offered while no routine of that name does it already. A step with lines
// under it has its verb marked for this even when no routine does the verb yet (the list then holds only Keep).
const keeping = computed(() => {
  const at = verbAt.value;
  if (!at || !view || at.line > view.state.doc.lines || view.state.doc.line(at.line).text !== at.text) return null;
  const r = keepLinesAs(view.state.doc.toString(), at.line);
  return r && !at.doers.some((d) => d.words.toLowerCase() === r.words.toLowerCase()) ? r : null;
});
function keepAs() {
  const r = keeping.value;
  verbAt.value = null;
  if (!view || !r) return;
  const doc = view.state.doc.toString();
  view.dispatch({ changes: changeBetween(doc, r.text), selection: EditorSelection.cursor(r.caret), scrollIntoView: true, userEvent: "input" });
}
const doerWhere = (d) => (d.local ? `written in ${d.from}` : "kept routine");
function useDoer(d) {
  const at = verbAt.value;
  verbAt.value = null;
  if (!view || !at || at.line > view.state.doc.lines) return;
  const line = view.state.doc.line(at.line);
  if (line.text !== at.text) return;
  const lead = /^[ \t]*/.exec(line.text)[0];
  const insert = `${lead}${linkedLine(line.text.trim(), d)}`;
  view.dispatch({ changes: { from: line.from, to: line.to, insert }, selection: EditorSelection.cursor(line.from + insert.length), scrollIntoView: true, userEvent: "input" });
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
  ".cm-ms-verb": { color: "rgb(var(--v-theme-primary))", textDecoration: "underline dotted 2px", textUnderlineOffset: "4px", cursor: "pointer" },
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
        verbTap,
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
  <div ref="host" class="lines-editor">
  <VBottomSheet v-model="verbOpen" inset>
    <v-card class="lines-verbs" flat role="dialog" :aria-label="`Routines that ${verbWord}`">
      <p class="lines-verbs__head">{{ verbAt?.doers?.length ? `Routines for “${verbWord}”` : `No routine does “${verbWord}” yet` }}</p>
      <ul class="lines-verbs__list">
        <li v-for="d in verbAt?.doers ?? []" :key="d.id">
          <button type="button" class="lines-verbs__row" :aria-label="`Run ${d.words}`" @click="useDoer(d)">
            <span class="lines-verbs__name">{{ d.words }}</span>
            <span class="lines-verbs__from">{{ doerWhere(d) }}</span>
          </button>
        </li>
      </ul>
      <button v-if="keeping" type="button" class="lines-verbs__row lines-verbs__keep" @click="keepAs">
        <span class="lines-verbs__name">Keep these lines as how I {{ verbWord }}</span>
        <span class="lines-verbs__from">As “{{ keeping.words }}”, offered wherever you {{ verbWord }}</span>
      </button>
      <button type="button" class="lines-verbs__row lines-verbs__plain" @click="verbAt = null">Keep it a plain step</button>
    </v-card>
  </VBottomSheet>
  </div>
</template>

<style scoped>
.lines-verbs { display: grid; gap: 4px; padding: 12px 12px calc(12px + env(safe-area-inset-bottom, 0)); }
.lines-verbs__head { margin: 0 0 4px; font-size: 0.8125rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.lines-verbs__list { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.lines-verbs__row { display: grid; width: 100%; text-align: left; padding: 10px 8px; min-height: 44px; border-radius: 8px; background: none; border: 0; color: inherit; font: inherit; cursor: pointer; }
.lines-verbs__row:hover { background: rgba(var(--v-theme-primary), 0.06); }
.lines-verbs__name { font-weight: 500; }
.lines-verbs__from { font-size: 0.75rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.lines-verbs__keep { border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)); border-radius: 0; margin-top: 4px; color: rgb(var(--v-theme-primary)); }
.lines-verbs__plain { border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)); border-radius: 0; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); margin-top: 4px; }
</style>
