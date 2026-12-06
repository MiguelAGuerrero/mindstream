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
// A value a step gives is chosen from the vocabulary of types (src/goals/
// vocabulary.js), with other words as a last resort.
// Its gap line, a step's choices and its action mark are the routine's meta
// (src/runbook/routineMeta.js), kept in the same draft.
import { computed, reactive, ref, watch } from "vue";
import { itemNameFor, suggestName } from "../../engine/values";
import { allTypes, FAMILIES, MEANINGS, readTyped, typedName } from "../../goals/vocabulary";
import { chipLabel as chipWords } from "../../goals/phrases";

const props = defineProps({
  /** routineViews.routineEditor. */
  editor: { type: Object, required: true },
  canWriteOut: { type: Boolean, default: false },
});

const emit = defineEmits(["close", "edit", "save", "cancel", "start", "change", "meta", "copy", "remove", "write-out"]);

const e = computed(() => props.editor);
const adding = ref("");

// One sheet at a time: what it does (`mode`), the row it is for, and what is typed or chosen in it.
const sheet = reactive({ open: false, mode: "reword", row: null, value: "", value2: "", choice: "", input: "", place: null, type: "", qualifier: "", other: false, takes: [], gives: [], declared: false, adding: "", addingTo: "gives", giveBack: true, sigList: "gives", sigName: "" });

function addStep() {
  const text = adding.value.trim();
  if (!text) return;
  emit("change", { seq: e.value.routineId, edit: { kind: "addStep", text } });
  adding.value = "";
}

const SHEET = {
  reword: { title: "Reword the step", label: "The step", confirm: "Change" },
  breakDown: { title: "Break it down", label: "Smaller steps, one per line", confirm: "Break down", lines: true },
  addInside: { title: "Add a step inside", label: "The step", confirm: "Add" },
  rename: { title: "Rename the routine", label: "Its name", confirm: "Rename" },
  gap: { title: "What it is for", label: "Closes the gap when… (optional)", confirm: "Keep", optional: true },
  gives: { title: "Gives a value", label: "Other words", confirm: "Keep" },
  sigAdd: { title: "", label: "Other words", confirm: "Add" },
  sigName: { title: "", label: "Other words", confirm: "Change" },
  carry: { title: "Carry from round to round", label: "", hint: "Each round starts with what the round before left, and the loop leaves the last one.", confirm: "Keep" },
  choices: { title: "Choices", label: "One per line (none: a short answer)", hint: "Running it, you finish this step by choosing one.", confirm: "Keep", lines: true, optional: true },
  wait: { title: "Add a wait", label: "Waiting for…", hint: "The run rests here until you say it has happened.", confirm: "Add" },
  any: { title: "In any order", label: "Its parts, one per line", hint: "Each part is taken up when you choose; the step after waits for all of them.", confirm: "Add", lines: true },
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

function openSheet(mode, row = null, extra = {}) {
  Object.assign(sheet, { mode, row, value: "", value2: "", choice: "", input: "", place: null, type: "", qualifier: "", other: false, takes: [], gives: [], declared: false, adding: "", addingTo: "gives", giveBack: true, sigList: "gives", sigName: "" }, extra);
  if (mode === "reword") sheet.value = row?.words ?? "";
  else if (mode === "rename") sheet.value = e.value.name;
  else if (mode === "gap") sheet.value = e.value.gap;
  else if (mode === "gives") {
    const t = row?.gives ? readTyped(row.gives) : null;
    if (t?.known) Object.assign(sheet, { type: t.type, qualifier: t.qualifier ?? "" });
    else if (row?.gives) Object.assign(sheet, { other: true, value: row.gives });
    else {
      // A name suggested from the step's words is offered only when it is a type ("What did you find?" → finding).
      const s = readTyped(suggestName(row?.words ?? ""));
      if (s.known) sheet.type = s.type;
    }
  } else if (mode === "sigName") {
    const t = readTyped(sheet.sigName);
    if (t.known) Object.assign(sheet, { type: t.type, qualifier: t.qualifier ?? "" });
    else Object.assign(sheet, { other: true, value: sheet.sigName });
  }
  else if (mode === "carry") sheet.takes = [...(row?.carry ?? [])];
  else if (mode === "choices") sheet.value = (row?.meta?.options ?? []).join("\n");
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
const eachRead = computed(() => `{${eachItem.value || "item"}}`);

const canConfirm = computed(() => {
  const m = sheet.mode;
  if (m === "each") return !!eachList.value && !!eachItem.value;
  if (m === "call") return !!sheet.choice;
  if (m === "bind") return sheet.choice === "words" ? !!sheet.value.trim() : !!sheet.choice;
  if (m === "place") return !!sheet.value.trim() && !!sheet.value2.trim();
  if (m === "rounds") return !sheet.value.trim() || /^[1-9]\d{0,2}$/.test(sheet.value.trim());
  if (m === "gives" || m === "sigAdd" || m === "sigName") return sheet.other ? !!sheet.value.trim() : !!sheet.type;
  if (m === "carry") return true;
  return sheetCopy.value.optional || !!sheet.value.trim();
});

function confirmSheet() {
  if (!canConfirm.value) return;
  const text = sheet.value.trim();
  const row = sheet.row;
  const id = e.value.routineId;
  const change = (seq, edit) => emit("change", { seq, edit });
  switch (sheet.mode) {
    case "reword":
      // A step broken down is named by its own sequence's words.
      if (row.broken) change(row.ref, { kind: "rename", words: text });
      else change(row.seq, { kind: "reword", item: row.itemId, text });
      break;
    case "breakDown":
      change(row.seq, { kind: "breakDown", item: row.itemId, steps: lines(sheet.value) });
      break;
    case "addInside":
      change(row.ref, { kind: "addStep", text });
      break;
    case "rename":
      change(id, { kind: "rename", words: text });
      break;
    case "gap":
      emit("meta", { gap: text });
      break;
    case "gives": {
      const name = sheet.other ? text : typedName(sheet.type, sheet.qualifier || undefined);
      if (!name || name === row.gives) break;
      if (row.gives) change(row.scope, { kind: "renameValue", from: row.gives, to: name });
      else {
        change(row.seq, { kind: "gives", item: row.itemId, name });
        // Revision 63: offered in the same tap — the routine gives it back too.
        if (sheet.giveBack && !e.value.signature.gives.some((g) => g.toLowerCase() === name.toLowerCase())) change(id, { kind: "signature", takes: e.value.signature.takes, gives: [...e.value.signature.gives, name] });
      }
      break;
    }
    case "sigAdd": {
      const name = sheet.other ? text : typedName(sheet.type, sheet.qualifier || undefined);
      const sig = e.value.signature;
      if (!name || sig[sheet.sigList].some((n) => n.toLowerCase() === name.toLowerCase())) break;
      change(id, { kind: "signature", takes: sheet.sigList === "takes" ? [...sig.takes, name] : sig.takes, gives: sheet.sigList === "gives" ? [...sig.gives, name] : sig.gives });
      break;
    }
    case "sigName": {
      const name = sheet.other ? text : typedName(sheet.type, sheet.qualifier || undefined);
      const from = sheet.sigName;
      if (!name || name === from) break;
      const sig = e.value.signature;
      // A name its steps use is renamed everywhere in it; one only stated is changed where it is stated.
      const used = e.value.rows.some((r) => r.gives === from) || e.value.rows.some((r) => (r.words ?? "").includes(`{${from}}`));
      if (used) change(id, { kind: "renameValue", from, to: name });
      else change(id, { kind: "signature", takes: sig.takes.map((n) => (n === from ? name : n)), gives: sig.gives.map((n) => (n === from ? name : n)) });
      break;
    }
    case "carry":
      change(row.ref, { kind: "carry", names: sheet.takes });
      break;
    case "choices":
      emit("meta", { item: row.itemId, options: lines(sheet.value) });
      break;
    case "wait":
      change(id, { kind: "addWait", wait: text });
      break;
    case "any":
      change(id, { kind: "addAny", parts: lines(sheet.value) });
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

const move = (row, by) => emit("change", { seq: row.seq, edit: { kind: "move", item: row.itemId, by } });
const remove = (row) => emit("change", { seq: row.seq, edit: { kind: "remove", item: row.itemId } });
const repeatHere = (row) => emit("change", { seq: row.seq, edit: { kind: "divider", from: row.index } });
const dividerMove = (row, by) => emit("change", { seq: row.divider.seq, edit: { kind: "divider", from: row.divider.from + by } });
const dividerOff = (row) => emit("change", { seq: row.divider.seq, edit: { kind: "divider" } });
const stopGiving = (row) => emit("change", { seq: row.seq, edit: { kind: "gives", item: row.itemId } });
const toggleAction = (row) => emit("meta", { item: row.itemId, produces: row.meta?.produces === "action" ? "text" : "action" });
const waitOrStep = (row) => emit("change", { seq: row.seq, edit: { kind: row.kind === "wait" ? "toStep" : "toWait", item: row.itemId } });
const removePlace = (p) => emit("change", { seq: e.value.routineId, edit: { kind: "removePlace", place: p.id } });
function openBind(row, input) {
  const cur = row.call.inputs.find((i) => i.input === input.input);
  const choice = !cur ? "none" : cur.mode === "asks" ? "ask" : cur.mode === "typed" ? "words" : `name:${cur.name}`;
  openSheet("bind", row, { input: input.input, choice, value: cur?.mode === "typed" ? cur.typed : "" });
}
const bindTitle = computed(() => (sheet.mode === "bind" && sheet.row ? `${sheet.row.words}: its {${sheet.input}}` : ""));

/** Revision 63: a chip removed from the Takes or Gives row. */
function removeChip(list, name) {
  const sig = e.value.signature;
  emit("change", { seq: e.value.routineId, edit: { kind: "signature", takes: list === "takes" ? sig.takes.filter((n) => n !== name) : sig.takes, gives: list === "gives" ? sig.gives.filter((n) => n !== name) : sig.gives } });
}
const sigTitle = computed(() => (sheet.mode === "sigAdd" ? (sheet.sigList === "takes" ? "It takes" : "It gives") : sheet.mode === "sigName" ? `Change “${chipWords(sheet.sigName)}”` : ""));
/** Names as a step writes them: "{aim}, {piece}". */
const braced = (names) => names.map((n) => `{${n}}`).join(", ");
// No "which one" choice (2026-12-06, Miguel: the vocabulary's qualifiers mean nothing to a person). A value that already
// has one keeps it while its type stays; another type is the type alone. Two of a type: "Other words…".
watch(() => sheet.type, (t, was) => {
  if (was && t !== was) sheet.qualifier = "";
}, { flush: "sync" });

const repeatWords = (d) => (d.repeat ? `${d.repeat} ${d.repeat === 1 ? "round" : "rounds"}` : "until you're done");
</script>

<template>
  <section class="rt-editor" aria-label="Routine">
    <header class="rt-editor__head">
      <h1 class="rt-editor__name">{{ e.name }}</h1>
      <p v-if="e.gap" class="rt-editor__gap">{{ e.gap }}</p>
      <!-- Revision 63: what it takes, in plain chips; tapped in Edit to change or remove. -->
      <div class="rt-io" role="group" aria-label="Takes">
        <span class="rt-io__label">Takes</span>
        <template v-for="c in e.takes" :key="`t-${c.name}`">
          <v-menu v-if="e.editing" location="bottom start">
            <template #activator="{ props: menu }">
              <v-chip v-bind="menu" size="small" variant="outlined" :aria-label="`Takes ${c.label}`">{{ c.label }}</v-chip>
            </template>
            <v-list density="compact">
              <v-list-item title="Change…" @click="openSheet('sigName', null, { sigList: 'takes', sigName: c.name })" />
              <v-list-item title="Remove" @click="removeChip('takes', c.name)" />
            </v-list>
          </v-menu>
          <v-chip v-else size="small" variant="outlined">{{ c.label }}</v-chip>
        </template>
        <v-chip v-if="e.editing" size="small" variant="text" prepend-icon="mdi-plus" aria-label="Add to what it takes" @click="openSheet('sigAdd', null, { sigList: 'takes' })">Add</v-chip>
        <span v-if="!e.takes.length && !e.editing" class="rt-io__none">nothing</span>
      </div>
      <p v-if="e.unread.length" class="rt-editor__hint">Given, never read: {{ e.unread.map(chipWords).join(", ") }}</p>
      <p v-if="e.editing && e.changed" class="rt-editor__hint">Not saved yet</p>
    </header>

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
        <li class="rt-row" :class="{ 'rt-row--here': row.here, 'rt-row--block': row.each || row.any }" :style="{ paddingInlineStart: `${row.depth * 16}px` }">
          <div class="rt-row__text">
            <span class="rt-row__words">{{ row.words }}</span>
            <span v-if="row.note" class="rt-row__note">{{ row.note }}</span>
            <span v-if="row.each?.kept" class="rt-row__note">{{ row.each.kept.length ? row.each.kept.map((k) => k.words ?? k.text).join(", ") : "no items yet" }}</span>
            <span v-if="row.here" class="rt-row__here" role="img" aria-label="The run is here" title="The run is here"><v-icon icon="mdi-map-marker-outline" size="14" /></span>
          </div>
          <v-menu v-if="row.editable" location="bottom end">
            <template #activator="{ props: menu }">
              <v-btn v-bind="menu" icon="mdi-dots-horizontal" size="small" variant="text" :aria-label="`Change ${row.words}`" />
            </template>
            <v-list density="compact">
              <v-list-item v-if="(row.kind !== 'routine' || row.broken) && !row.each && !row.any" title="Reword" @click="openSheet('reword', row)" />
              <v-list-item v-if="row.canGive" :title="row.gives ? 'Rename its value' : 'Gives a value…'" @click="openSheet('gives', row)" />
              <v-list-item v-if="row.canGive && row.gives" title="Choices…" @click="openSheet('choices', row)" />
              <v-list-item v-if="row.canGive && row.gives" title="Stop giving a value" @click="stopGiving(row)" />
              <v-list-item v-if="row.canGive" :title="row.meta?.produces === 'action' ? 'Mark as words' : 'Mark as an action'" @click="toggleAction(row)" />
              <v-list-item v-if="(row.kind === 'step' && !row.ref) || row.kind === 'wait'" :title="row.kind === 'wait' ? 'Make it a step' : 'Make it a wait'" @click="waitOrStep(row)" />
              <v-list-item v-if="row.canBreakDown" title="Break it down" @click="openSheet('breakDown', row)" />
              <v-list-item v-if="row.opens" :title="row.any ? 'Add a part' : 'Add a step inside'" @click="openSheet('addInside', row)" />
              <v-list-item v-if="row.each?.kept" title="Change the list" @click="openSheet('kept', row)" />
              <v-list-item v-if="row.each && (row.carryOffers?.length || row.carry?.length)" title="Carry from round to round…" @click="openSheet('carry', row)" />
              <v-list-item v-for="input in row.call?.inputs ?? []" :key="input.input" :title="`Its {${input.input}}…`" @click="openBind(row, input)" />
              <v-list-item v-if="!row.inAny && row.index >= 0 && !row.divider" title="Repeat from here" @click="repeatHere(row)" />
              <v-list-item v-if="row.canUp" title="Move up" @click="move(row, -1)" />
              <v-list-item v-if="row.canDown" title="Move down" @click="move(row, 1)" />
              <v-list-item title="Remove" @click="remove(row)" />
            </v-list>
          </v-menu>
        </li>
      </template>
      <li v-if="!e.rows.length" class="rt-row rt-row--empty">No steps yet.</li>
    </ol>

    <!-- Revision 63: what it gives back, in plain chips; one no step gives is flagged. -->
    <div class="rt-io" role="group" aria-label="Gives">
      <span class="rt-io__label">Gives</span>
      <template v-for="c in e.gives" :key="`g-${c.name}`">
        <v-menu v-if="e.editing" location="bottom start">
          <template #activator="{ props: menu }">
            <v-chip v-bind="menu" size="small" variant="outlined" :color="c.flag ? 'warning' : undefined" :aria-label="`Gives ${c.label}${c.flag ? `: ${c.flag}` : ''}`">{{ c.label }}</v-chip>
          </template>
          <v-list density="compact">
            <v-list-item title="Change…" @click="openSheet('sigName', null, { sigList: 'gives', sigName: c.name })" />
            <v-list-item title="Remove" @click="removeChip('gives', c.name)" />
          </v-list>
        </v-menu>
        <v-chip v-else size="small" variant="outlined" :color="c.flag ? 'warning' : undefined">{{ c.label }}</v-chip>
      </template>
      <v-chip v-if="e.editing" size="small" variant="text" prepend-icon="mdi-plus" aria-label="Add to what it gives" @click="openSheet('sigAdd', null, { sigList: 'gives' })">Add</v-chip>
      <span v-if="!e.gives.length && !e.editing" class="rt-io__none">nothing</span>
    </div>
    <p v-for="c in e.gives.filter((x) => x.flag)" :key="`f-${c.name}`" class="rt-editor__hint">{{ c.label }}: {{ c.flag.toLowerCase() }}</p>

    <template v-if="e.editing">
      <div class="rt-editor__add">
        <v-text-field v-model="adding" label="Add a step" title="Write {name} to use a value a step above gives" variant="outlined" density="compact" hide-details :autofocus="!e.rows.length" enterkeyhint="enter" autocapitalize="sentences" @keydown.enter.prevent="addStep" />
        <v-btn variant="text" :disabled="!adding.trim()" @click="addStep">Add</v-btn>
      </div>
      <v-menu location="top start" offset="4">
        <template #activator="{ props: kinds }">
          <v-btn v-bind="kinds" size="small" variant="text" prepend-icon="mdi-plus" class="rt-editor__more-btn" aria-label="Add another kind of step">Wait, repeat, …</v-btn>
        </template>
        <v-list density="compact" min-width="220">
          <v-list-item prepend-icon="mdi-timer-sand" title="Wait" @click="openSheet('wait')" />
          <v-list-item prepend-icon="mdi-repeat" title="For each" @click="openSheet('each')" />
          <v-list-item prepend-icon="mdi-shuffle-variant" title="In any order" @click="openSheet('any')" />
          <v-list-item prepend-icon="mdi-format-list-numbered" title="A routine" :disabled="!e.callable.length" @click="openSheet('call')" />
        </v-list>
      </v-menu>
    </template>

    <section v-if="e.places.length || e.editing" class="rt-places" aria-label="Places">
      <h2 class="rt-places__title">Places</h2>
      <ul v-if="e.places.length" class="rt-places__list">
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
      <v-btn v-if="e.editing" size="small" variant="text" prepend-icon="mdi-plus" @click="openSheet('place')">Add a place</v-btn>
    </section>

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
        <v-card-title class="px-6 pt-6 pb-1 text-wrap">{{ sheet.mode === "bind" ? bindTitle : sigTitle || sheetCopy.title }}</v-card-title>
        <v-card-text class="px-6 py-3">
          <!-- For each: what it goes over. -->
          <template v-if="sheet.mode === 'each'">
            <v-radio-group v-model="sheet.choice" hide-details density="compact" label="It goes over">
              <v-radio v-for="n in e.names" :key="n" :value="`name:${n}`" :label="`{${n}}, given above`" />
              <v-radio value="kept" label="A list kept in the routine" />
              <v-radio value="asked" label="Its own list, asked when it runs" />
            </v-radio-group>
            <v-text-field v-if="!sheet.choice.startsWith('name:')" v-model="sheet.value" label="The list's name" placeholder="photos" persistent-placeholder variant="outlined" density="compact" hide-details class="mt-3" />
            <v-text-field v-model="sheet.value2" label="Each one is called" :placeholder="eachItem || 'photo'" persistent-placeholder variant="outlined" density="compact" hide-details class="mt-3" />
            <p class="rt-sheet__hint">Its steps read it as {{ eachRead }}. Add them inside it.</p>
          </template>
          <!-- A routine as a step. -->
          <v-radio-group v-else-if="sheet.mode === 'call'" v-model="sheet.choice" hide-details density="compact">
            <v-radio v-for="r in e.callable" :key="r.id" :value="r.id" :label="r.words" />
          </v-radio-group>
          <!-- What a call gives one input of the routine it runs. -->
          <template v-else-if="sheet.mode === 'bind'">
            <v-radio-group v-model="sheet.choice" hide-details density="compact">
              <v-radio v-for="n in sheet.row.above" :key="n" :value="`name:${n}`" :label="n.toLowerCase() === sheet.input.toLowerCase() ? `with {${n}}` : `with {${n}} as ${sheet.input}`" />
              <v-radio value="words" :label="`with words as ${sheet.input}`" />
              <v-radio value="ask" label="Ask when it runs" />
              <v-radio value="none" label="By its name, where it runs" />
            </v-radio-group>
            <v-text-field v-if="sheet.choice === 'words'" v-model="sheet.value" label="The words" variant="outlined" density="compact" hide-details class="mt-3" />
          </template>
          <!-- A value a step gives: a type from the vocabulary, or other words. -->
          <template v-else-if="sheet.mode === 'gives' || sheet.mode === 'sigAdd' || sheet.mode === 'sigName'">
            <div v-if="!sheet.other" class="rt-types" role="group" aria-label="What it gives">
              <div v-for="f in FAMILIES" :key="f.id" class="rt-types__family">
                <p class="rt-types__label">{{ f.label }}</p>
                <v-chip-group v-model="sheet.type" selected-class="text-primary" column>
                  <v-chip v-for="t in f.types" :key="t" :value="t" size="small" variant="outlined" filter>{{ t }}</v-chip>
                </v-chip-group>
              </div>
              <p v-if="sheet.type" class="rt-sheet__hint">{{ MEANINGS[sheet.type] }}</p>
              <p v-if="sheet.type" class="rt-sheet__hint">Later steps read it as {{ braced([typedName(sheet.type, sheet.qualifier || undefined)]) }}.</p>
            </div>
            <template v-else>
              <v-text-field v-model="sheet.value" label="Other words" variant="outlined" density="compact" hide-details autofocus />
              <p class="rt-sheet__hint">Later steps read it by writing {{ braced([sheet.value.trim() || "its name"]) }} in their words. A type is easier to match up later.</p>
            </template>
            <v-btn size="small" variant="text" class="mt-2" @click="sheet.other = !sheet.other">{{ sheet.other ? "Choose a type" : "Other words…" }}</v-btn>
            <v-checkbox v-if="sheet.mode === 'gives' && !sheet.row?.gives" v-model="sheet.giveBack" label="Also give it back" density="compact" hide-details class="mt-1" />
          </template>
          <!-- What the routine takes and gives: read from its steps, or declared. -->
          <!-- What a For each carries from round to round. -->
          <template v-else-if="sheet.mode === 'carry'">
            <v-checkbox v-for="n in [...new Set([...(sheet.row.carry ?? []), ...(sheet.row.carryOffers ?? [])])]" :key="n" v-model="sheet.takes" :value="n" :label="braced([n])" density="compact" hide-details />
          </template>
          <!-- A place: a name and a link (or plain words). -->
          <template v-else-if="sheet.mode === 'place'">
            <v-text-field v-model="sheet.value" label="Its name" placeholder="Photo drive" persistent-placeholder variant="outlined" density="compact" hide-details autofocus enterkeyhint="next" />
            <v-text-field v-model="sheet.value2" label="A link, or where it is" placeholder="https://…" persistent-placeholder inputmode="url" autocapitalize="off" variant="outlined" density="compact" hide-details class="mt-3" enterkeyhint="done" @keydown.enter.prevent="confirmSheet" />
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
          <v-btn variant="text" @click="sheet.open = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" :disabled="!canConfirm" @click="confirmSheet">{{ sheetCopy.confirm }}</v-btn>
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

.rt-editor__add {
  display: flex;
  align-items: center;
  gap: 8px;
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
