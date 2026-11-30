<script setup>
// A routine in Focus (slice 3): its steps as it is saved, and, after Edit, as
// its draft. Every change goes into the draft; Save makes it the routine's,
// Cancel throws it away (with Undo when it held changes). A draft walked away
// from stays, listed on Home with its own Cancel.
//
// The basics only: add, reword, reorder and remove steps; break a step down;
// call another routine; rename. Rows the engine has richer kinds for (For each,
// In any order, kept lists) are shown, and can be moved or removed, but are
// built in the routine library (slice 4).
import { computed, reactive, ref } from "vue";

const props = defineProps({
  /** runViews.routineEditor: { routineId, name, editing, changed, rows, runId, callable }. */
  editor: { type: Object, required: true },
});

const emit = defineEmits(["close", "edit", "save", "cancel", "start", "change"]);

const e = computed(() => props.editor);
const adding = ref("");
const calling = ref(null);
// One row's sheet at a time: what is being done to it, and the words typed.
const sheet = reactive({ open: false, mode: "reword", row: null, value: "" });

function addStep() {
  const text = adding.value.trim();
  if (!text) return;
  emit("change", { seq: e.value.routineId, edit: { kind: "addStep", text } });
  adding.value = "";
}
function addCall() {
  if (!calling.value) return;
  emit("change", { seq: e.value.routineId, edit: { kind: "addCall", routine: calling.value } });
  calling.value = null;
}
function openSheet(mode, row) {
  sheet.mode = mode;
  sheet.row = row;
  sheet.value = mode === "reword" ? row?.words ?? "" : mode === "rename" ? e.value.name : "";
  sheet.open = true;
}
const SHEET = {
  reword: { title: "Reword the step", label: "The step", confirm: "Change" },
  breakDown: { title: "Break it down", label: "Smaller steps, one per line", confirm: "Break down" },
  addInside: { title: "Add a step inside", label: "The step", confirm: "Add" },
  rename: { title: "Rename the routine", label: "Its name", confirm: "Rename" },
};
const sheetCopy = computed(() => SHEET[sheet.mode]);
function confirmSheet() {
  const text = sheet.value.trim();
  const row = sheet.row;
  if (!text) return;
  if (sheet.mode === "reword") {
    // A step broken down is named by its own sequence's words.
    if (row.broken) emit("change", { seq: row.ref, edit: { kind: "rename", words: text } });
    else emit("change", { seq: row.seq, edit: { kind: "reword", item: row.itemId, text } });
  } else if (sheet.mode === "breakDown") {
    const steps = sheet.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    emit("change", { seq: row.seq, edit: { kind: "breakDown", item: row.itemId, steps } });
  } else if (sheet.mode === "addInside") {
    emit("change", { seq: row.ref, edit: { kind: "addStep", text } });
  } else if (sheet.mode === "rename") {
    emit("change", { seq: e.value.routineId, edit: { kind: "rename", words: text } });
  }
  sheet.open = false;
}
const move = (row, by) => emit("change", { seq: row.seq, edit: { kind: "move", item: row.itemId, by } });
const remove = (row) => emit("change", { seq: row.seq, edit: { kind: "remove", item: row.itemId } });
</script>

<template>
  <section class="rt-editor" aria-label="Routine">
    <header class="rt-editor__head">
      <p class="rt-editor__eyebrow">{{ e.editing ? "EDITING ROUTINE" : "ROUTINE" }}</p>
      <h2 class="rt-editor__name">{{ e.name }}</h2>
      <p v-if="e.editing" class="rt-editor__hint">
        {{ e.changed ? "Changes are kept as a draft until you save." : "Nothing changed yet." }}
      </p>
    </header>

    <ol class="rt-editor__rows">
      <li v-for="row in e.rows" :key="row.key" class="rt-row" :class="{ 'rt-row--here': row.here }" :style="{ paddingInlineStart: `${row.depth * 16}px` }">
        <div class="rt-row__text">
          <span class="rt-row__words">{{ row.words }}</span>
          <span v-if="row.note" class="rt-row__note">{{ row.note }}</span>
          <span v-if="row.here" class="rt-row__note">the run is here</span>
        </div>
        <v-menu v-if="row.editable" location="bottom end">
          <template #activator="{ props: menu }">
            <v-btn v-bind="menu" icon="mdi-dots-horizontal" size="small" variant="text" :aria-label="`Change ${row.words}`" />
          </template>
          <v-list density="compact">
            <v-list-item v-if="row.kind !== 'routine' || row.broken" title="Reword" @click="openSheet('reword', row)" />
            <v-list-item v-if="row.canBreakDown" title="Break it down" @click="openSheet('breakDown', row)" />
            <v-list-item v-if="row.broken" title="Add a step inside" @click="openSheet('addInside', row)" />
            <v-list-item v-if="row.canUp" title="Move up" @click="move(row, -1)" />
            <v-list-item v-if="row.canDown" title="Move down" @click="move(row, 1)" />
            <v-list-item title="Remove" @click="remove(row)" />
          </v-list>
        </v-menu>
      </li>
      <li v-if="!e.rows.length" class="rt-row rt-row--empty">No steps yet.</li>
    </ol>

    <div v-if="e.editing" class="rt-editor__add">
      <v-text-field
        v-model="adding"
        label="Add a step"
        variant="outlined"
        density="compact"
        hide-details
        @keydown.enter.prevent="addStep"
      />
      <v-btn variant="text" :disabled="!adding.trim()" @click="addStep">Add</v-btn>
    </div>
    <div v-if="e.editing && e.callable.length" class="rt-editor__add">
      <v-select
        v-model="calling"
        :items="e.callable"
        item-title="words"
        item-value="id"
        label="Run another routine as a step"
        variant="outlined"
        density="compact"
        hide-details
      />
      <v-btn variant="text" :disabled="!calling" @click="addCall">Add</v-btn>
    </div>

    <footer class="rt-editor__actions">
      <template v-if="e.editing">
        <v-btn variant="text" @click="openSheet('rename', null)">Rename</v-btn>
        <v-spacer />
        <v-btn variant="text" @click="emit('cancel')">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="emit('save')">Save</v-btn>
      </template>
      <template v-else>
        <v-btn variant="text" prepend-icon="mdi-arrow-left" @click="emit('close')">Back</v-btn>
        <v-spacer />
        <v-btn variant="text" prepend-icon="mdi-pencil-outline" @click="emit('edit')">Edit</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!e.rows.length" @click="emit('start')">{{ e.runId ? "Resume" : "Start" }}</v-btn>
      </template>
    </footer>

    <v-dialog v-model="sheet.open" max-width="520" scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg" variant="outlined" class="rt-sheet">
        <v-card-title class="px-6 pt-6 pb-1">{{ sheetCopy.title }}</v-card-title>
        <v-card-text class="px-6 py-3">
          <v-textarea
            v-model="sheet.value"
            :label="sheetCopy.label"
            variant="outlined"
            :rows="sheet.mode === 'breakDown' ? 3 : 1"
            auto-grow
            hide-details
            autofocus
            @keydown.enter.exact="sheet.mode !== 'breakDown' && ($event.preventDefault(), confirmSheet())"
          />
        </v-card-text>
        <v-card-actions class="px-6 pb-5">
          <v-spacer />
          <v-btn variant="text" @click="sheet.open = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" :disabled="!sheet.value.trim()" @click="confirmSheet">{{ sheetCopy.confirm }}</v-btn>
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
  max-width: 560px;
  margin: 0 auto;
  padding: 16px;
}

.rt-editor__eyebrow {
  margin: 0 0 4px;
  font-size: 0.7rem;
  letter-spacing: 0.16em;
  font-weight: 700;
  color: rgba(var(--v-theme-on-surface), 0.45);
}

.rt-editor__name {
  margin: 0;
  font-size: 1.4rem;
  font-weight: 600;
}

.rt-editor__hint {
  margin: 4px 0 0;
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), 0.6);
}

.rt-editor__rows {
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
  color: rgba(var(--v-theme-on-surface), 0.6);
  font-size: 0.9rem;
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
}

.rt-row--here .rt-row__words {
  font-weight: 600;
}

.rt-row__note {
  font-size: 0.78rem;
  color: rgba(var(--v-theme-on-surface), 0.55);
}

.rt-editor__add {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rt-editor__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
