<script setup>
// One routine in the library (slice 4 of the runbook merge): its rows as it is
// saved, and, after Edit, as its draft. Every change goes into the draft; Save
// makes it the routine's, Cancel throws it away (with Undo when it held
// changes). A draft walked away from stays, listed on Home with its own Cancel.
//
// What can be built here, each one engine edit (src/engine/run.ts, RoutineEdit):
//   steps        add, reword, reorder, remove, break down, add inside
//   gives        a step gives a value {name}; later steps read it as {name}
//   choices      a giving step's options (a decision), kept beside the engine
//   action       a step that is something done, not words written
//   wait         a step that waits for something to happen
//   a routine    run another routine as a step; its inputs given `with {x}`,
//                `with words as x`, or asked when it runs
//   For each     over a list given above, a list kept in the routine, or its own
//   In any order parts taken up in any order
//   Repeat       from here, until done or a number of rounds
//   Places       a name and a link (or plain words) the routine refers to
//   takes/gives  what the routine takes and gives, read from its steps or
//                declared (Goals slice 3); a value given that nothing reads is
//                flagged when it is declared
//   carry        a For each carries a value from round to round
// Revision 92 (after the ux-audit of 2026-12-06): one vocabulary, plain words
// (src/runbook/editorWords.js; no braces are shown, and plain words typed or
// tapped are read back to the stored name); a step is added as an operation
// (what to do, the values it uses by tap, what it gives, in the person's own
// words with matching types offered); a warning carries its fix; the kinds of
// step used less often are behind "Other kinds". A step is opened by tapping
// it: its sentence, what it gives and (for a decision) what it is chosen from
// are edited in place, with its actions as buttons beneath; there is no row
// menu. Waits, the action mark and carrying between rounds can no longer be
// added here (Miguel, 2026-12-06); one a routine already has can be taken off.
// Its gap line, a step's choices and its action mark are the routine's meta
// (src/runbook/routineMeta.js), kept in the same draft.
import { computed, nextTick, reactive, ref } from "vue";
import { isName, itemNameFor } from "../../engine/values";
import { nameFor, say, suggestions, unbraced, wordParts, written } from "../../runbook/editorWords";
import RoutineLines from "./RoutineLines.vue";
import StepsEditor from "../../views/StepsEditor.vue";
import { readNotation } from "../../runbook/notation";

const props = defineProps({
  /** routineViews.routineEditor. */
  editor: { type: Object, required: true },
  canWriteOut: { type: Boolean, default: false },
  /** How many entries its log holds (Revision 94); none: no way to the log is shown. */
  logCount: { type: Number, default: 0 },
  /** Revision 100: "lines" (the routine as sentences, the main view) or "steps" (this editor's rows). */
  mode: { type: String, default: "steps" },
  /** The routine as lines: { text, cannot } (src/runbook/notation.js). */
  asLines: { type: Object, default: null },
});

const emit = defineEmits(["close", "edit", "save", "cancel", "start", "change", "meta", "copy", "remove", "write-out", "log", "mode", "lines", "draft-lines"]);

const e = computed(() => props.editor);
const change = (seq, edit) => emit("change", { seq, edit });
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

// The new step: what to do, and what it gives.
const adding = ref("");
const giving = ref("");
const doField = ref(null);
/** A step's stored words as they are typed: each value in braces by its plain words. */
const typedForm = (words) => wordParts(words).map((p) => (p.kind === "name" ? `{${p.text}}` : p.text.replace(/[{}]/g, (c) => c + c))).join("");
const stored = (text) => written(text, e.value.known);
const usedNow = (name) => wordParts(stored(adding.value)).some((p) => p.kind === "name" && same(p.name, name));
const givingOffers = computed(() => suggestions(giving.value));

/** A value tapped under "Uses" goes into the step's words, where the cursor is. */
function use(c) {
  const word = `{${c.label}}`;
  const el = doField.value?.$el?.querySelector("textarea");
  const text = adding.value;
  if (el && document.activeElement === el && typeof el.selectionStart === "number") {
    const at = el.selectionStart;
    const lead = at > 0 && !/\s$/.test(text.slice(0, at)) ? " " : "";
    adding.value = `${text.slice(0, at)}${lead}${word}${text.slice(el.selectionEnd ?? at)}`;
  } else adding.value = `${text.replace(/\s+$/, "")}${text.trim() ? " " : ""}${word}`;
}

async function addStep() {
  const text = stored(adding.value.trim());
  if (!text) return;
  const id = e.value.routineId;
  const name = nameFor(giving.value, e.value.known);
  const before = new Set(e.value.rows.map((r) => r.itemId));
  change(id, { kind: "addStep", text });
  adding.value = "";
  giving.value = "";
  if (!isName(name)) return;
  await nextTick();
  const row = e.value.rows.find((r) => r.seq === id && !before.has(r.itemId) && r.canGive);
  if (row) change(row.seq, { kind: "gives", item: row.itemId, name });
}

// One sheet at a time: what it does (`mode`), the row it is for, and what is typed or chosen in it.
const blank = { mode: "reword", row: null, value: "", value2: "", choice: "", input: "", place: null, takes: [], sigList: "gives", sigName: "" };
const sheet = reactive({ open: false, ...blank });

const SHEET = {
  breakDown: { title: "Break it down", label: "The smaller steps", hint: "One step a line. “For every …:”, “In any order:” and “To …:” take the lines indented under them.", confirm: "Break down", lines: true, steps: true },
  addInside: { title: "Add a step inside", label: "The step", confirm: "Add" },
  rename: { title: "Rename the routine", label: "Its name", confirm: "Rename" },
  gap: { title: "What it is for", label: "Closes the gap when… (optional)", confirm: "Keep", optional: true },
  sigAdd: { title: "", label: "In your words", confirm: "Add" },
  sigName: { title: "", label: "In your words", confirm: "Change" },
  giver: { title: "", label: "", confirm: "" },
  any: { title: "In any order", label: "Its parts", hint: "One part a line. Each part is taken up when you choose; the step after waits for all of them.", confirm: "Add", lines: true, steps: true },
  each: { title: "For each", label: "", confirm: "Add" },
  kept: { title: "The list", label: "Its items, one per line", confirm: "Keep", lines: true, optional: true },
  call: { title: "Run a routine as a step", label: "", confirm: "Add" },
  bind: { title: "", label: "", confirm: "Keep" },
  rounds: { title: "Repeat", label: "How many rounds (empty: until you're done)", confirm: "Keep", optional: true },
  copy: { title: "Copy the routine", label: "The copy's name", confirm: "Copy" },
  place: { title: "A place", label: "", confirm: "Keep" },
};
const sheetCopy = computed(() => SHEET[sheet.mode]);
const lines = (v) => v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const naming = computed(() => ["sigAdd", "sigName"].includes(sheet.mode));
const listOnly = computed(() => sheet.mode === "giver");

function openSheet(mode, row = null, extra = {}) {
  Object.assign(sheet, blank, { mode, row }, extra);
  close();
  if (mode === "rename") sheet.value = e.value.name;
  else if (mode === "gap") sheet.value = e.value.gap;
  else if (mode === "sigName") sheet.value = say(sheet.sigName);
  else if (mode === "kept") sheet.value = (row?.each?.kept ?? []).map((k) => k.words ?? k.text ?? "").join("\n");
  else if (mode === "rounds") sheet.value = row?.repeat ? String(row.repeat) : "";
  else if (mode === "copy") sheet.value = `${e.value.name} (copy)`;
  else if (mode === "each") sheet.choice = e.value.names[0] ? `name:${e.value.names[0]}` : "kept";
  else if (mode === "call") sheet.choice = e.value.callable[0]?.id ?? "";
  sheet.open = true;
}

/** For each: the list it goes over, and the name each item is read by. */
const eachList = computed(() => (sheet.choice.startsWith("name:") ? sheet.choice.slice(5) : sheet.value.trim()));
const eachItem = computed(() => sheet.value2.trim() || (eachList.value ? itemNameFor(eachList.value) : ""));

/** The name a naming sheet would keep, and the ones it offers by tap. */
const named = computed(() => nameFor(sheet.value, e.value.known));
const nameOffers = computed(() => {
  if (!naming.value) return [];
  const sig = e.value.signature;
  const own = sheet.mode === "sigAdd" ? e.value.signatureOffers[sheet.sigList].filter((n) => !sig[sheet.sigList].some((x) => same(x, n))) : [];
  return suggestions(sheet.value, own);
});

// Revision 123: smaller steps and an In any order block's parts are typed in the steps editor, in the notation the
// lines are written in everywhere, read with the values the routine has.
const stepsReading = computed(() => ({ ...(props.asLines?.reading ?? { inline: true, linkMarked: true }), known: e.value.known ?? [] }));
const stepsRead = computed(() => (sheetCopy.value?.steps ? readNotation(sheet.value, stepsReading.value) : null));
/** In any order: a part is a step (P-99), never a For every, a "To …:" block or a routine run. */
const notAPart = computed(() => sheet.mode === "any" && !!stepsRead.value?.tree.some((n) => n.kind !== "step"));

const canConfirm = computed(() => {
  const m = sheet.mode;
  if (sheetCopy.value?.steps) return !!stepsRead.value?.tree.length && !stepsRead.value.blocking && !notAPart.value;
  if (m === "each") return !!eachList.value && !!eachItem.value;
  if (m === "call") return !!sheet.choice;
  if (m === "bind") return sheet.choice === "words" ? !!sheet.value.trim() : !!sheet.choice;
  if (m === "place") return !!sheet.value.trim() && !!sheet.value2.trim();
  if (m === "rounds") return !sheet.value.trim() || /^[1-9]\d{0,2}$/.test(sheet.value.trim());
  if (naming.value) return isName(named.value);
  return sheetCopy.value.optional || !!sheet.value.trim();
});

function confirmSheet() {
  if (!canConfirm.value) return;
  const text = sheet.value.trim();
  const row = sheet.row;
  const id = e.value.routineId;
  const sig = e.value.signature;
  switch (sheet.mode) {
    case "breakDown":
      emit("draft-lines", { seq: row.seq, item: row.itemId, text: sheet.value, known: stepsReading.value.known });
      break;
    case "addInside":
      change(row.ref, { kind: "addStep", text: stored(text) });
      break;
    case "rename":
      change(id, { kind: "rename", words: text });
      break;
    case "gap":
      emit("meta", { gap: text });
      break;
    case "sigAdd": {
      const name = named.value;
      if (sig[sheet.sigList].some((n) => same(n, name))) break;
      change(id, { kind: "signature", takes: sheet.sigList === "takes" ? [...sig.takes, name] : sig.takes, gives: sheet.sigList === "gives" ? [...sig.gives, name] : sig.gives });
      break;
    }
    case "sigName": {
      const name = named.value;
      const from = sheet.sigName;
      if (name === from) break;
      // A name its steps use is renamed everywhere in it; one only stated is changed where it is stated.
      const used = e.value.rows.some((r) => r.gives === from) || e.value.rows.some((r) => (r.words ?? "").includes(`{${from}}`));
      if (used) change(id, { kind: "renameValue", from, to: name });
      else change(id, { kind: "signature", takes: sig.takes.map((n) => (n === from ? name : n)), gives: sig.gives.map((n) => (n === from ? name : n)) });
      break;
    }
    case "any":
      emit("draft-lines", { seq: id, text: sheet.value, known: stepsReading.value.known });
      break;
    case "each": {
      const own = sheet.choice === "kept" ? "kept" : sheet.choice === "asked" ? "asked" : undefined;
      change(id, { kind: "addEach", item: eachItem.value, list: eachList.value, ...(own && { own }) });
      break;
    }
    case "kept":
      change(row.ref, { kind: "keptList", items: lines(sheet.value) });
      break;
    case "call":
      change(id, { kind: "addCall", routine: sheet.choice });
      break;
    case "bind": {
      const to = sheet.choice === "ask" ? { ask: true } : sheet.choice === "words" ? { typed: text } : sheet.choice === "none" ? undefined : { name: sheet.choice.slice(5) };
      change(row.seq, { kind: "bind", item: row.itemId, input: sheet.input, ...(to && { to }) });
      break;
    }
    case "rounds":
      change(row.seq, { kind: "repeat", ...(text && { times: Number(text) }) });
      break;
    case "copy":
      emit("copy", text);
      break;
    case "place":
      if (sheet.place) change(id, { kind: "changePlace", place: sheet.place.id, name: text, where: sheet.value2.trim() });
      else change(id, { kind: "addPlace", name: text, where: sheet.value2.trim() });
      break;
  }
  sheet.open = false;
}
/** A name offered by tap is kept at once. */
function pickName(o) {
  sheet.value = o.label;
  confirmSheet();
}

const move = (row, by) => change(row.seq, { kind: "move", item: row.itemId, by });
const remove = (row) => change(row.seq, { kind: "remove", item: row.itemId });
const repeatHere = (row) => change(row.seq, { kind: "divider", from: row.index });
const dividerMove = (row, by) => change(row.divider.seq, { kind: "divider", from: row.divider.from + by });
const dividerOff = (row) => change(row.divider.seq, { kind: "divider" });
const toggleAction = (row) => emit("meta", { item: row.itemId, produces: row.meta?.produces === "action" ? "text" : "action" });
const waitOrStep = (row) => change(row.seq, { kind: row.kind === "wait" ? "toStep" : "toWait", item: row.itemId });
const removePlace = (p) => change(e.value.routineId, { kind: "removePlace", place: p.id });
function openBind(row, input) {
  const cur = row.call.inputs.find((i) => i.input === input.input);
  const choice = !cur ? "none" : cur.mode === "asks" ? "ask" : cur.mode === "typed" ? "words" : `name:${cur.name}`;
  openSheet("bind", row, { input: input.input, choice, value: cur?.mode === "typed" ? cur.typed : "" });
}
const bindTitle = computed(() => (sheet.mode === "bind" && sheet.row ? `${sheet.row.label}: its ${say(sheet.input)}` : ""));

/** A chip removed from the Takes or Gives row. */
function removeChip(list, name) {
  const sig = e.value.signature;
  change(e.value.routineId, { kind: "signature", takes: list === "takes" ? sig.takes.filter((n) => n !== name) : sig.takes, gives: list === "gives" ? sig.gives.filter((n) => n !== name) : sig.gives });
}
const sheetTitle = computed(() => {
  if (sheet.mode === "bind") return bindTitle.value;
  if (sheet.mode === "sigAdd") return sheet.sigList === "takes" ? "It takes" : "It gives";
  if (sheet.mode === "sigName") return `Change “${say(sheet.sigName)}”`;
  if (sheet.mode === "giver") return `Which step gives “${say(sheet.sigName)}”?`;
  return sheetCopy.value.title;
});

// A warning's fix, by tap.
/** A step that uses a value nothing gives: this step gives it (its words say it, they no longer read it). */
function giveHere(row, name) {
  change(row.seq, { kind: "reword", item: row.itemId, text: unbraced(row.words, name) });
  change(row.seq, { kind: "gives", item: row.itemId, name });
}
const addToSig = (list, name) => {
  const sig = e.value.signature;
  if (sig[list].some((n) => same(n, name))) return;
  change(e.value.routineId, { kind: "signature", takes: list === "takes" ? [...sig.takes, name] : sig.takes, gives: list === "gives" ? [...sig.gives, name] : sig.gives });
};
/**
 * The last step's value, while nothing uses it: most often what the routine is for, so it is offered on the Gives row
 * (one tap) and not flagged; a value passed over by later steps is flagged on its row.
 */
const product = computed(() => {
  const last = e.value.rows.filter((r) => r.depth === 0 && !r.divider).at(-1);
  return last?.unread ? last : null;
});

/** The steps that could give a value: plain steps that give nothing yet. */
const givers = computed(() => e.value.rows.filter((r) => r.editable && r.canGive && !r.gives));
function giveBy(row) {
  change(row.seq, { kind: "gives", item: row.itemId, name: sheet.sigName });
  sheet.open = false;
}

// One step open at a time, edited in place.
const openKey = ref("");
const edit = reactive({ words: "", gives: "", options: "" });
const canReword = (row) => (row.kind !== "routine" || row.broken) && !row.each && !row.any;
const openRow = computed(() => e.value.rows.find((r) => r.key === openKey.value && r.editable) ?? null);
const was = (row) => ({ words: canReword(row) ? (row.broken ? row.words : typedForm(row.words ?? "")) : "", gives: row.gives ? say(row.gives) : "", options: (row.meta?.options ?? []).join("\n") });
const editOffers = computed(() => suggestions(edit.gives));

/** What is typed in the open step is kept: its words, what it gives, and what it is chosen from. */
function keep() {
  const row = openRow.value;
  if (!row) return;
  const before = was(row);
  const words = edit.words.trim();
  if (canReword(row) && words && words !== before.words) {
    // A step broken down is named by its own sequence's words.
    if (row.broken) change(row.ref, { kind: "rename", words });
    else change(row.seq, { kind: "reword", item: row.itemId, text: stored(words) });
  }
  if (!row.canGive) return;
  const name = nameFor(edit.gives, e.value.known);
  if (!name && row.gives) change(row.seq, { kind: "gives", item: row.itemId });
  else if (isName(name) && name !== row.gives) {
    if (row.gives) change(row.scope, { kind: "renameValue", from: row.gives, to: name });
    else change(row.seq, { kind: "gives", item: row.itemId, name });
  }
  const options = isName(name) ? lines(edit.options) : [];
  if (options.join("\n") !== before.options) emit("meta", { item: row.itemId, options });
}
function close(kept = true) {
  if (kept) keep();
  openKey.value = "";
}
/** A step tapped opens (what was open is kept first); tapped again, it closes. */
function toggle(row) {
  if (!row.editable) return;
  const same_ = openKey.value === row.key;
  close();
  if (same_) return;
  Object.assign(edit, was(row));
  openKey.value = row.key;
}
const useIn = (name) => (edit.words = `${edit.words.replace(/\s+$/, "")}${edit.words.trim() ? " " : ""}{${say(name)}}`);
/** An action on the open step: what was typed is kept, the step closes, the action runs. */
function act(run) {
  const row = openRow.value;
  close();
  if (row) run(row);
}
const stopCarry = (row) => change(row.ref, { kind: "carry", names: [] });

const repeatWords = (d) => (d.repeat ? `${d.repeat} ${d.repeat === 1 ? "round" : "rounds"}` : "until you're done");
</script>

<template>
  <section class="rt-editor" aria-label="Routine">
    <header class="rt-editor__head">
      <h1 class="rt-editor__name">{{ e.name }}</h1>
      <p v-if="e.gap" class="rt-editor__gap">{{ e.gap }}</p>
      <!-- Its log (Revision 94): what its finished runs gave, once there is any. -->
      <v-btn v-if="logCount && !e.editing" variant="text" size="small" prepend-icon="mdi-format-list-text" class="rt-editor__log" @click="emit('log')">Log · {{ logCount }} {{ logCount === 1 ? "entry" : "entries" }}</v-btn>
      <!-- Revision 100: the routine as lines, or as its steps one by one. -->
      <v-btn-toggle v-if="asLines" :model-value="mode" mandatory density="compact" variant="outlined" divided class="rt-mode" aria-label="Show as" @update:model-value="(m) => emit('mode', m)">
        <v-btn value="lines">Lines</v-btn>
        <v-btn value="steps">Steps</v-btn>
      </v-btn-toggle>
      <!-- What it takes, in plain chips; tapped in Edit to change or remove. -->
      <div v-if="mode === 'steps'" class="rt-io" role="group" aria-label="Takes">
        <span class="rt-io__label">Takes</span>
        <template v-for="c in e.takes" :key="`t-${c.name}`">
          <v-menu v-if="e.editing" location="bottom start">
            <template #activator="{ props: menu }">
              <v-chip v-bind="menu" variant="outlined" :aria-label="`Takes ${c.label}`">{{ c.label }}</v-chip>
            </template>
            <v-list density="compact">
              <v-list-item title="Change…" @click="openSheet('sigName', null, { sigList: 'takes', sigName: c.name })" />
              <v-list-item title="Remove" @click="removeChip('takes', c.name)" />
            </v-list>
          </v-menu>
          <v-chip v-else variant="outlined">{{ c.label }}</v-chip>
        </template>
        <v-btn v-if="e.editing" variant="text" prepend-icon="mdi-plus" class="rt-io__add" aria-label="Add to what it takes" @click="openSheet('sigAdd', null, { sigList: 'takes' })">Add</v-btn>
        <span v-if="!e.takes.length && !e.editing" class="rt-io__none">nothing</span>
      </div>
    </header>

    <RoutineLines v-if="mode === 'lines' && asLines" :key="`${e.editing}`" :text="asLines.text" :editing="e.editing" :cannot="asLines.cannot" :reading="asLines.reading" @input="(t) => emit('lines', t)" @steps="emit('mode', 'steps')" />
    <template v-else>
    <ol class="rt-editor__rows">
      <template v-for="row in e.rows" :key="row.key">
        <li v-if="row.divider" class="rt-row rt-row--divider" :style="{ paddingInlineStart: `${row.depth * 16}px` }">
          <div class="rt-row__text">
            <span class="rt-row__words">↻ Repeat from here</span>
            <span class="rt-row__note">{{ repeatWords(row.divider) }}</span>
          </div>
          <v-menu v-if="row.editable" location="bottom end">
            <template #activator="{ props: menu }">
              <v-btn v-bind="menu" icon="mdi-dots-horizontal" size="small" variant="text" aria-label="Change Repeat from here" />
            </template>
            <v-list density="compact">
              <v-list-item title="Rounds…" @click="openSheet('rounds', { seq: row.divider.seq, repeat: row.divider.repeat })" />
              <v-list-item v-if="row.divider.canUp" title="Move up" @click="dividerMove(row, -1)" />
              <v-list-item v-if="row.divider.canDown" title="Move down" @click="dividerMove(row, 1)" />
              <v-list-item title="Stop repeating" @click="dividerOff(row)" />
            </v-list>
          </v-menu>
        </li>
        <li class="rt-row" :class="{ 'rt-row--here': row.here, 'rt-row--block': row.each || row.any, 'rt-row--open': openKey === row.key }" :style="{ paddingInlineStart: `${row.depth * 16}px` }">
          <!-- A step is opened by tapping it. -->
          <div class="rt-row__text" :class="{ 'rt-row__text--tap': row.editable }" :role="row.editable ? 'button' : undefined" :tabindex="row.editable ? 0 : undefined" :aria-label="row.editable ? `Change ${row.label}` : undefined" :aria-expanded="row.editable ? openKey === row.key : undefined" @click="toggle(row)" @keydown.enter.self.prevent="toggle(row)">
            <!-- The step's words: each value it uses by its plain words, marked; one nothing gives is flagged. -->
            <span class="rt-row__words"><template v-for="(p, i) in row.parts" :key="i"><span v-if="p.kind === 'name'" class="rt-value" :class="{ 'rt-value--missing': p.missing }">{{ p.text }}</span><template v-else>{{ p.text }}</template></template></span>
            <span v-if="row.givesLabel" class="rt-row__gives">→ gives <b>{{ row.givesLabel }}</b></span>
            <span v-if="row.says" class="rt-row__note">{{ row.says }}</span>
            <span v-if="row.each?.kept" class="rt-row__note">{{ row.each.kept.length ? row.each.kept.map((k) => k.words ?? k.text).join(", ") : "no items yet" }}</span>
            <span v-if="row.here" class="rt-row__here" role="img" aria-label="The run is here" title="The run is here"><v-icon icon="mdi-map-marker-outline" size="14" /></span>
            <!-- A warning carries its fix. -->
            <div v-for="n in row.needs ?? []" :key="`need-${n}`" class="rt-fix" role="group" :aria-label="`Nothing gives ${say(n)} yet`" @click.stop>
              <span>Nothing gives “{{ say(n) }}” yet.</span>
              <div v-if="row.editable" class="rt-fix__row">
                <v-btn v-if="row.canGive && !row.gives" size="small" variant="outlined" @click="close(false), giveHere(row, n)">This step gives it</v-btn>
                <v-btn size="small" variant="outlined" @click="addToSig('takes', n)">The routine takes it</v-btn>
              </div>
            </div>
            <div v-if="row.unread && row !== product" class="rt-fix" role="group" :aria-label="`Nothing uses ${row.givesLabel} yet`" @click.stop>
              <span>Nothing uses “{{ row.givesLabel }}” yet.</span>
              <div v-if="row.editable" class="rt-fix__row">
                <v-btn size="small" variant="outlined" @click="addToSig('gives', row.gives)">The routine gives it back</v-btn>
              </div>
            </div>
          </div>
          <v-icon v-if="row.editable" :icon="openKey === row.key ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="18" class="rt-row__chev" aria-hidden="true" />
        </li>
        <!-- The open step: edited in place, its actions as buttons. -->
        <li v-if="row.editable && openKey === row.key" class="rt-open" role="group" :aria-label="`Editing ${row.label}`">
          <template v-if="canReword(row)">
            <v-textarea v-model="edit.words" label="The step" variant="outlined" density="compact" rows="1" auto-grow hide-details autocapitalize="sentences" />
            <div v-if="!row.broken && (row.above ?? []).length" class="rt-new__uses" role="group" aria-label="Uses">
              <span class="rt-new__label">Uses</span>
              <v-chip v-for="n in row.above" :key="n" variant="outlined" :aria-label="`Use ${say(n)}`" @click="useIn(n)">{{ say(n) }}</v-chip>
            </div>
          </template>
          <template v-if="row.canGive">
            <v-text-field v-model="edit.gives" label="What it gives (optional)" variant="outlined" density="compact" hide-details autocapitalize="off" enterkeyhint="done" @keydown.enter.prevent="close()" />
            <div v-if="editOffers.length" class="rt-new__uses" role="group" aria-label="Suggested">
              <v-chip v-for="o in editOffers" :key="o.name" variant="outlined" @click="edit.gives = o.label">{{ o.label }}</v-chip>
            </div>
            <v-textarea v-if="edit.gives.trim()" v-model="edit.options" label="Chosen from (one per line; empty for a written answer)" variant="outlined" density="compact" rows="1" auto-grow hide-details />
          </template>
          <div class="rt-open__actions">
            <v-btn v-if="row.canUp" size="small" variant="outlined" prepend-icon="mdi-arrow-up" @click="act((r) => move(r, -1))">Move up</v-btn>
            <v-btn v-if="row.canDown" size="small" variant="outlined" prepend-icon="mdi-arrow-down" @click="act((r) => move(r, 1))">Move down</v-btn>
            <v-btn v-if="row.canBreakDown" size="small" variant="outlined" @click="act((r) => openSheet('breakDown', r))">Break it down</v-btn>
            <v-btn v-if="row.opens" size="small" variant="outlined" @click="act((r) => openSheet('addInside', r))">{{ row.any ? "Add a part" : "Add a step inside" }}</v-btn>
            <v-btn v-if="row.each?.kept" size="small" variant="outlined" @click="act((r) => openSheet('kept', r))">Change the list</v-btn>
            <v-btn v-for="input in row.call?.inputs ?? []" :key="input.input" size="small" variant="outlined" @click="act((r) => openBind(r, input))">Its {{ say(input.input) }}…</v-btn>
            <v-btn v-if="!row.inAny && row.index >= 0 && !row.divider" size="small" variant="outlined" @click="act(repeatHere)">Repeat from here</v-btn>
            <!-- What can no longer be added here, taken off a routine that has it. -->
            <v-btn v-if="row.kind === 'wait'" size="small" variant="outlined" @click="act(waitOrStep)">Make it a step</v-btn>
            <v-btn v-if="row.meta?.produces === 'action'" size="small" variant="outlined" @click="act(toggleAction)">Mark as words</v-btn>
            <v-btn v-if="row.carry?.length" size="small" variant="outlined" @click="act(stopCarry)">Stop carrying</v-btn>
            <v-btn size="small" variant="outlined" color="error" prepend-icon="mdi-delete-outline" @click="act(remove)">Remove</v-btn>
          </div>
          <div class="rt-open__done">
            <v-spacer />
            <v-btn variant="text" @click="close(false)">Cancel</v-btn>
            <v-btn color="primary" variant="flat" @click="close()">Done</v-btn>
          </div>
        </li>
      </template>
      <li v-if="!e.rows.length" class="rt-row rt-row--empty">No steps yet.</li>
    </ol>

    <!-- The new step, as an operation: what to do, what it uses (by tap), what it gives. -->
    <div v-if="e.editing" class="rt-new" role="group" aria-label="New step">
      <v-textarea ref="doField" v-model="adding" label="New step: what to do" variant="outlined" density="compact" rows="1" auto-grow hide-details :autofocus="!e.rows.length" enterkeyhint="enter" autocapitalize="sentences" @keydown.enter.exact.prevent="addStep" />
      <div v-if="e.uses.length" class="rt-new__uses" role="group" aria-label="Uses">
        <span class="rt-new__label">Uses</span>
        <v-chip v-for="c in e.uses" :key="c.name" :variant="usedNow(c.name) ? 'flat' : 'outlined'" :color="usedNow(c.name) ? 'primary' : undefined" :aria-label="`Use ${c.label}`" @click="use(c)">{{ c.label }}</v-chip>
      </div>
      <v-text-field v-model="giving" label="What it gives (optional)" variant="outlined" density="compact" hide-details autocapitalize="off" enterkeyhint="done" @keydown.enter.prevent="addStep" />
      <div v-if="givingOffers.length" class="rt-new__uses" role="group" aria-label="Suggested">
        <v-chip v-for="o in givingOffers" :key="o.name" variant="outlined" @click="giving = o.label">{{ o.label }}</v-chip>
      </div>
      <div class="rt-new__actions">
        <v-menu location="top start" offset="4">
          <template #activator="{ props: kinds }">
            <v-btn v-bind="kinds" variant="text" append-icon="mdi-menu-down" aria-label="Add another kind of step">Other kinds</v-btn>
          </template>
          <v-list density="compact" min-width="240">
            <v-list-item prepend-icon="mdi-repeat" title="For each of a list" @click="openSheet('each')" />
            <v-list-item prepend-icon="mdi-shuffle-variant" title="In any order" @click="openSheet('any')" />
            <v-list-item prepend-icon="mdi-format-list-numbered" title="Run another routine" :disabled="!e.callable.length" @click="openSheet('call')" />
            <v-list-item prepend-icon="mdi-link-variant" title="A place to refer to" @click="openSheet('place')" />
          </v-list>
        </v-menu>
        <v-spacer />
        <v-btn color="primary" variant="flat" :disabled="!adding.trim()" @click="addStep">Add step</v-btn>
      </div>
    </div>

    <!-- What it gives back, in plain chips; one no step gives is flagged, with its fix. -->
    <div class="rt-io" role="group" aria-label="Gives">
      <span class="rt-io__label">Gives</span>
      <template v-for="c in e.gives" :key="`g-${c.name}`">
        <v-menu v-if="e.editing" location="bottom start">
          <template #activator="{ props: menu }">
            <v-chip v-bind="menu" variant="outlined" :color="c.flag ? 'warning' : undefined" :aria-label="`Gives ${c.label}${c.flag ? `: ${c.flag}` : ''}`">{{ c.label }}</v-chip>
          </template>
          <v-list density="compact">
            <v-list-item title="Change…" @click="openSheet('sigName', null, { sigList: 'gives', sigName: c.name })" />
            <v-list-item title="Remove" @click="removeChip('gives', c.name)" />
          </v-list>
        </v-menu>
        <v-chip v-else variant="outlined" :color="c.flag ? 'warning' : undefined">{{ c.label }}</v-chip>
      </template>
      <v-chip v-if="e.editing && product" variant="outlined" prepend-icon="mdi-plus" class="rt-io__offer" :aria-label="`The routine gives ${product.givesLabel}`" @click="addToSig('gives', product.gives)">{{ product.givesLabel }}</v-chip>
      <v-btn v-if="e.editing" variant="text" prepend-icon="mdi-plus" class="rt-io__add" aria-label="Add to what it gives" @click="openSheet('sigAdd', null, { sigList: 'gives' })">Add</v-btn>
      <span v-if="!e.gives.length && !e.editing" class="rt-io__none">nothing</span>
    </div>
    <div v-for="c in e.gives.filter((x) => x.flag)" :key="`f-${c.name}`" class="rt-fix" role="group" :aria-label="`No step gives ${c.label}`">
      <span>No step gives “{{ c.label }}”.</span>
      <div v-if="e.editing" class="rt-fix__row">
        <v-btn v-if="givers.length" size="small" variant="outlined" @click="openSheet('giver', null, { sigName: c.name })">Choose the step that gives it</v-btn>
        <v-btn size="small" variant="outlined" @click="removeChip('gives', c.name)">Remove</v-btn>
      </div>
    </div>

    <!-- Places: on screen once the routine has one (added from Other kinds). -->
    <section v-if="e.places.length" class="rt-places" aria-label="Places">
      <h2 class="rt-places__title">Places</h2>
      <ul class="rt-places__list">
        <li v-for="p in e.places" :key="p.id" class="rt-row">
          <div class="rt-row__text">
            <a v-if="p.href" :href="p.href" target="_blank" rel="noopener noreferrer" class="rt-row__words">{{ p.name }}</a>
            <span v-else class="rt-row__words">{{ p.name }}</span>
            <span class="rt-row__note">{{ p.href ? p.host : p.where }}</span>
          </div>
          <template v-if="e.editing">
            <v-btn icon="mdi-pencil-outline" size="small" variant="text" :aria-label="`Change ${p.name}`" @click="openSheet('place', null, { place: p, value: p.name, value2: p.where })" />
            <v-btn icon="mdi-close" size="small" variant="text" :aria-label="`Remove ${p.name}`" @click="removePlace(p)" />
          </template>
        </li>
      </ul>
    </section>

    </template>

    <footer class="rt-editor__actions">
      <template v-if="e.editing">
        <v-menu location="top start">
          <template #activator="{ props: menu }">
            <v-btn v-bind="menu" variant="text" append-icon="mdi-chevron-up">More</v-btn>
          </template>
          <v-list density="compact">
            <v-list-item title="Rename" @click="openSheet('rename')" />
            <v-list-item title="What it is for…" @click="openSheet('gap')" />
          </v-list>
        </v-menu>
        <v-spacer />
        <span v-if="e.changed" class="rt-editor__unsaved">Not saved yet</span>
        <v-btn variant="text" @click="emit('cancel')">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="emit('save')">Save</v-btn>
      </template>
      <template v-else>
        <v-btn variant="text" prepend-icon="mdi-arrow-left" @click="emit('close')">Routines</v-btn>
        <v-spacer />
        <v-menu location="top end">
          <template #activator="{ props: menu }">
            <v-btn v-bind="menu" icon="mdi-dots-horizontal" variant="text" aria-label="More for this routine" />
          </template>
          <v-list density="compact">
            <v-list-item title="Copy…" @click="openSheet('copy')" />
            <v-list-item v-if="canWriteOut" title="Write it out in ThinkPad" @click="emit('write-out')" />
            <v-list-item title="Remove" @click="emit('remove')" />
          </v-list>
        </v-menu>
        <v-btn variant="text" prepend-icon="mdi-pencil-outline" @click="emit('edit')">Edit</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!e.rows.length" @click="emit('start')">{{ e.runId ? "Resume" : "Start" }}</v-btn>
      </template>
    </footer>

    <v-dialog v-model="sheet.open" max-width="520" scrollable scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg" variant="outlined" class="rt-sheet">
        <v-card-title class="px-6 pt-6 pb-1 text-wrap">{{ sheetTitle }}</v-card-title>
        <v-card-text class="px-6 py-3">
          <!-- For each: what it goes over. -->
          <template v-if="sheet.mode === 'each'">
            <v-radio-group v-model="sheet.choice" hide-details density="compact" label="It goes over">
              <v-radio v-for="n in e.names" :key="n" :value="`name:${n}`" :label="`${say(n)}, given above`" />
              <v-radio value="kept" label="A list kept in the routine" />
              <v-radio value="asked" label="Its own list, asked when it runs" />
            </v-radio-group>
            <v-text-field v-if="!sheet.choice.startsWith('name:')" v-model="sheet.value" label="The list's name" placeholder="photos" persistent-placeholder variant="outlined" density="compact" hide-details class="mt-3" />
            <v-text-field v-model="sheet.value2" label="Each one is called" :placeholder="eachItem || 'photo'" persistent-placeholder variant="outlined" density="compact" hide-details class="mt-3" />
            <p class="rt-sheet__hint">Add its steps inside it; they use “{{ eachItem || "item" }}”.</p>
          </template>
          <!-- A routine as a step. -->
          <v-radio-group v-else-if="sheet.mode === 'call'" v-model="sheet.choice" hide-details density="compact">
            <v-radio v-for="r in e.callable" :key="r.id" :value="r.id" :label="r.words" />
          </v-radio-group>
          <!-- What a call gives one input of the routine it runs. -->
          <template v-else-if="sheet.mode === 'bind'">
            <v-radio-group v-model="sheet.choice" hide-details density="compact">
              <v-radio v-for="n in sheet.row.above" :key="n" :value="`name:${n}`" :label="same(n, sheet.input) ? `“${say(n)}”, given above` : `“${say(n)}” as its ${say(sheet.input)}`" />
              <v-radio value="words" label="Words written here" />
              <v-radio value="ask" label="Ask when it runs" />
              <v-radio value="none" label="By its name, where it runs" />
            </v-radio-group>
            <v-text-field v-if="sheet.choice === 'words'" v-model="sheet.value" label="The words" variant="outlined" density="compact" hide-details class="mt-3" />
          </template>
          <!-- A value's name: in the person's own words, with what fits offered by tap. -->
          <template v-else-if="naming">
            <v-text-field v-model="sheet.value" :label="sheetCopy.label" variant="outlined" density="compact" hide-details autofocus autocapitalize="off" enterkeyhint="done" @keydown.enter.prevent="confirmSheet" />
            <div v-if="nameOffers.length" class="rt-new__uses mt-3" role="group" aria-label="Suggested">
              <v-chip v-for="o in nameOffers" :key="o.name" variant="outlined" @click="pickName(o)">{{ o.label }}</v-chip>
            </div>
          </template>
          <!-- A flagged value: the step that gives it. -->
          <v-list v-else-if="sheet.mode === 'giver'" density="comfortable" class="pa-0">
            <v-list-item v-for="r in givers" :key="r.key" :title="r.label" @click="giveBy(r)" />
          </v-list>
          <!-- A place: a name and a link (or plain words). -->
          <template v-else-if="sheet.mode === 'place'">
            <v-text-field v-model="sheet.value" label="Its name" placeholder="Photo drive" persistent-placeholder variant="outlined" density="compact" hide-details autofocus enterkeyhint="next" />
            <v-text-field v-model="sheet.value2" label="A link, or where it is" placeholder="https://…" persistent-placeholder inputmode="url" autocapitalize="off" variant="outlined" density="compact" hide-details class="mt-3" enterkeyhint="done" @keydown.enter.prevent="confirmSheet" />
          </template>
          <!-- Smaller steps, a block's parts: the steps editor (Revision 123). -->
          <template v-else-if="sheetCopy.steps">
            <StepsEditor v-model="sheet.value" class="rt-sheet__steps" :label="sheetCopy.label" :reading="stepsReading" problems autofocus />
            <p v-if="notAPart" class="rt-sheet__problem" role="alert">A part is one step: a “For every …:”, an “In any order:”, a “To …:” or a routine can't be one.</p>
          </template>
          <v-textarea
            v-else
            v-model="sheet.value"
            :label="sheetCopy.label"
            variant="outlined"
            :rows="sheetCopy.lines ? 3 : 1"
            auto-grow
            hide-details
            autofocus
            @keydown.enter.exact="!sheetCopy.lines && ($event.preventDefault(), confirmSheet())"
          />
          <p v-if="sheetCopy.hint" class="rt-sheet__hint">{{ sheetCopy.hint }}</p>
        </v-card-text>
        <v-card-actions class="px-6 pb-5">
          <v-spacer />
          <v-btn variant="text" @click="sheet.open = false">{{ listOnly ? "Close" : "Cancel" }}</v-btn>
          <v-btn v-if="!listOnly" color="primary" variant="flat" :disabled="!canConfirm" @click="confirmSheet">{{ sheetCopy.confirm }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </section>
</template>

<style scoped>
.rt-editor {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.rt-editor__eyebrow {
  margin: 0 0 4px;
  font-size: 0.7rem;
  letter-spacing: 0.16em;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-mode {
  margin: 8px 0 4px;
}
.rt-editor__name {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.rt-editor__gap {
  margin: 4px 0 0;
  font-size: 0.9rem;
  color: rgba(var(--v-theme-on-surface), 0.7);
}

.rt-io {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
}

.rt-io__label {
  min-width: 3.5rem;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-io__none {
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-editor__sig {
  margin: 4px 0 0;
  font-size: 0.85rem;
}

.rt-editor__sig-from,
.rt-types__label {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-types__label {
  margin: 8px 0 0;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.rt-editor__hint,
.rt-editor__tip,
.rt-sheet__steps :deep(.cm-editor) {
  min-height: 7.5em;
  max-height: 50vh;
}
.rt-sheet__problem {
  margin: 8px 0 0;
  font-size: 0.875rem;
  color: rgb(var(--v-theme-warning));
}
.rt-sheet__hint {
  margin: 4px 0 0;
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-editor__rows,
.rt-places__list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.rt-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.rt-row--empty {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-size: 0.9rem;
}

.rt-row--divider .rt-row__words {
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), 0.7);
}

.rt-row__text {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-width: 0;
  padding: 6px 0;
}

.rt-row__words {
  font-size: 0.95rem;
  overflow-wrap: anywhere;
  color: inherit;
}

.rt-row--here .rt-row__words,
.rt-row--block .rt-row__words {
  font-weight: 600;
}

.rt-row__note {
  font-size: 0.78rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  overflow-wrap: anywhere;
}

.rt-row__gives {
  font-size: 0.82rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-row__gives b {
  font-weight: 500;
  color: rgba(var(--v-theme-on-surface), 0.87);
}

.rt-value {
  padding: 1px 6px;
  border-radius: 6px;
  background: rgba(var(--v-theme-primary), 0.14);
  color: rgb(var(--v-theme-primary));
}

.rt-value--missing {
  background: rgba(var(--v-theme-warning), 0.16);
  color: rgb(var(--v-theme-warning));
}

.rt-fix {
  margin: 6px 0 2px;
  padding: 8px 10px;
  border: 1px solid rgba(var(--v-theme-warning), 0.4);
  border-radius: 8px;
  font-size: 0.85rem;
}

.rt-fix__row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.rt-fix__row .v-btn {
  min-height: 40px;
}

.rt-io__add {
  min-height: 40px;
}

.rt-row__text--tap {
  cursor: pointer;
}

.rt-row__chev {
  flex: 0 0 auto;
  margin-inline-end: 4px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-row--open {
  border-bottom-color: transparent;
}

.rt-open {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 4px 0 12px;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.rt-open__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.rt-open__actions .v-btn {
  min-height: 40px;
}

.rt-open__done {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rt-io__offer {
  border-style: dashed;
}

.rt-new {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 12px;
}

.rt-new__uses {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.rt-new__label {
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-new__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rt-editor__unsaved {
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-editor__more {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: -4px;
}

.rt-places__title {
  margin: 8px 0 6px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rt-editor__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}
.rt-row__here { color: rgb(var(--v-theme-primary)); display: inline-flex; }
</style>
