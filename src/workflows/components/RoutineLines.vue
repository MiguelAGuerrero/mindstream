<script setup>
// A routine as lines (roadmap Revision 100): one sentence a step, a value in
// braces where it is first written, indented lines under "For every …:". Read,
// it shows each line with its values marked (written here: outlined in the
// accent; used: a plain outline; a problem: dashed). In Edit, the lines are
// typed in one box, with Indent and Outdent for the line the cursor is on and
// the lines read back beneath as they are typed; what each name of the
// cursor's line is read as is said under it. The text is kept in the draft as
// it is typed (keepLines); Save writes it (src/runbook/notation.js).
import { computed, nextTick, ref, watch } from "vue";
import { readNotation } from "../../runbook/notation";
import { sayQualified } from "../../runbook/editorWords";

const props = defineProps({
  text: { type: String, default: "" },
  editing: { type: Boolean, default: false },
  /** What the lines can't say yet (a wait, a call…): shown, and the lines can't be edited. */
  cannot: { type: Array, default: () => [] },
});
const emit = defineEmits(["input", "steps"]);

const typed = ref(props.text);
let touched = false;
// What is kept can arrive after the box is shown (the saved draft read again): taken in until something is typed here.
watch(
  () => props.text,
  (t) => {
    if (t !== typed.value && (!touched || document.activeElement !== textarea())) typed.value = t;
  },
);
const shown = computed(() => (props.editing ? typed.value : props.text));
const read = computed(() => readNotation(shown.value));
const box = ref(null);
const caretLine = ref(-1);

const byLine = computed(() => {
  const out = new Map();
  for (const p of read.value.problems) out.set(p.n, [...(out.get(p.n) ?? []), p]);
  return out;
});
// With what the lines can't say yet (a call, a wait…), they are read only and those rows stand as notes: a value one of
// them gives is unseen by the reading, so no problem is shown (it would be false: "No list of these above").
const rows = computed(() =>
  read.value.lines.map((l) =>
    props.cannot.length
      ? { ...l, parts: l.parts.map((p) => (p.kind === "problem" ? { ...p, kind: "used" } : p)), problems: [], here: false }
      : { ...l, problems: byLine.value.get(l.n) ?? [], here: props.editing && l.n === caretLine.value },
  ),
);

function textarea() {
  return box.value?.$el?.querySelector("textarea") ?? null;
}
function onInput(v) {
  touched = true;
  typed.value = v;
  emit("input", v);
  whereAmI();
}
function whereAmI() {
  const t = textarea();
  if (!t) return;
  caretLine.value = t.value.slice(0, t.selectionStart).split("\n").length - 1;
}

/** Indent (by = 1) or outdent (by = -1) every line the selection touches, two spaces a level. */
async function shift(by) {
  const t = textarea();
  if (!t) return;
  const v = typed.value;
  const start = v.lastIndexOf("\n", t.selectionStart - 1) + 1;
  const endAt = v.indexOf("\n", t.selectionEnd);
  const end = endAt < 0 ? v.length : endAt;
  const lines = v.slice(start, end).split("\n");
  let moved = 0;
  const next = lines.map((l, k) => {
    if (by > 0) {
      if (k === 0) moved = 2;
      return `  ${l}`;
    }
    const cut = l.startsWith("  ") ? 2 : l.startsWith(" ") || l.startsWith("\t") ? 1 : 0;
    if (k === 0) moved = -cut;
    return l.slice(cut);
  });
  const out = v.slice(0, start) + next.join("\n") + v.slice(end);
  const caret = Math.max(start, t.selectionStart + moved);
  onInput(out);
  await nextTick();
  t.focus();
  t.setSelectionRange(caret, caret);
}

const PLACEHOLDER = "Pick a {book}\nBreak {book} into {chunks}\nFor every chunk:\n  Write its {main idea}\nJoin the {main ideas} into {notes}";
</script>

<template>
  <section class="nl" aria-label="Lines">
    <div v-if="cannot.length" class="nl-cannot" role="note">
      <span>These lines can't say {{ cannot.join(", ") }} yet.</span>
      <v-btn size="small" variant="outlined" @click="emit('steps')">Open in Steps</v-btn>
    </div>

    <template v-if="editing && !cannot.length">
      <v-textarea
        ref="box"
        :model-value="typed"
        variant="outlined"
        auto-grow
        rows="5"
        hide-details
        :placeholder="PLACEHOLDER"
        autocapitalize="sentences"
        spellcheck="true"
        aria-label="The steps, one a line"
        class="nl-box"
        :autofocus="!typed"
        @update:model-value="onInput"
        @click="whereAmI"
        @keyup="whereAmI"
        @focus="whereAmI"
      />
      <div class="nl-bar" role="toolbar" aria-label="Indent">
        <v-btn variant="outlined" prepend-icon="mdi-format-indent-decrease" @mousedown.prevent @click="shift(-1)">Outdent</v-btn>
        <v-btn variant="outlined" prepend-icon="mdi-format-indent-increase" @mousedown.prevent @click="shift(1)">Indent</v-btn>
        <v-spacer />
        <span class="nl-gives">Gives <span v-if="read.gives" class="nl-used">{{ sayQualified(read.gives) }}</span><span v-else>nothing yet</span></span>
      </div>
    </template>

    <ol class="nl-lines" :class="{ 'nl-lines--preview': editing }" :aria-label="editing ? 'As read' : 'Steps'">
      <li v-for="row in rows" :key="row.n" class="nl-line" :class="{ 'nl-line--in': row.level > 0, 'nl-line--here': row.here }" :style="{ marginLeft: row.level ? `${8 + (row.level - 1) * 22}px` : 0 }">
        <span class="nl-words"><template v-for="(p, i) in row.parts" :key="i"><span v-if="p.kind === 'text'">{{ p.text }}</span><span v-else :class="`nl-${p.kind}`">{{ sayQualified(p.text) }}</span></template></span>
        <ul v-if="row.here && row.notes.length" class="nl-notes">
          <li v-for="(n, i) in row.notes" :key="i"><span :class="`nl-${n.kind}`">{{ sayQualified(n.name) }}</span> {{ n.text }}</li>
        </ul>
        <p v-for="(p, i) in row.problems" :key="`p${i}`" class="nl-problem-line">{{ p.text }}</p>
      </li>
      <li v-if="!rows.length && !editing" class="nl-line nl-line--empty">No steps yet.</li>
    </ol>

    <p v-if="!editing && read.gives" class="nl-gives nl-gives--read">Gives <span class="nl-used">{{ sayQualified(read.gives) }}</span></p>
  </section>
</template>

<style scoped>
.nl {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 8px 0 16px;
}
.nl-cannot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.nl-box :deep(textarea) {
  font-size: 1rem;
  line-height: 1.6;
  white-space: pre-wrap;
}
.nl-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.nl-lines {
  list-style: none;
  margin: 0;
  padding: 0;
}
.nl-lines--preview {
  border-top: 1px solid var(--ms-border);
  padding-top: 6px;
}
.nl-line {
  padding: 8px 0;
  font-size: 1rem;
  line-height: 1.7;
}
.nl-line--in {
  border-left: 1px solid var(--ms-border);
  padding-left: 14px;
}
.nl-line--here .nl-words {
  color: rgb(var(--v-theme-primary));
}
.nl-line--empty {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.nl-declared {
  color: rgb(var(--v-theme-primary));
  border: 1px solid rgb(var(--v-theme-primary));
  border-radius: 6px;
  padding: 0 5px;
}
.nl-used {
  color: rgb(var(--v-theme-on-surface));
  border: 1px solid rgba(var(--v-theme-on-surface), 0.45);
  border-radius: 999px;
  padding: 0 7px;
}
.nl-problem {
  color: rgb(var(--v-theme-warning));
  border: 1px dashed rgb(var(--v-theme-warning));
  border-radius: 6px;
  padding: 0 5px;
}
.nl-notes {
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
  font-size: 0.875rem;
  line-height: 1.8;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.nl-problem-line {
  margin: 2px 0 0;
  font-size: 0.875rem;
  color: rgb(var(--v-theme-warning));
}
.nl-gives {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.nl-gives--read {
  margin: 0;
}
</style>
