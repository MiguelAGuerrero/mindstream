<script setup>
// The routine library (route name: "workflows", /workflows): where routines
// live since slice 4 of the runbook merge, on the runbook store (src/runbook/).
// One page, four views:
//   pick    another tool asked for steps (/workflows?handoff=<id>)
//   editor  one routine (/workflows?id=<id>): Edit, then Save or Cancel
//   shipped the routines that come with the app (/workflows?view=library): find, preview, copy
//   library everything else: find, open, start, new
// Start puts the run on and opens it in Focus. Copy and Remove (with Undo) are
// on the routine. The old workflows were brought in as routines once (useRunbook).
import { say } from "../runbook/editorWords";
import { computed, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useRunbook } from "../runbook/useRunbook";
import { routineEditor, routineList } from "../runbook/routineViews";
import { routineSteps } from "../runbook/routineMeta";
import { useWorkflowsHandoff } from "./composables/useWorkflowsHandoff.js";
import RoutineLibrary from "./components/RoutineLibrary.vue";
import RoutineEditor from "./components/RoutineEditor.vue";
import RoutinePicker from "./components/RoutinePicker.vue";
import ShippedLibrary from "./components/ShippedLibrary.vue";
import LibraryPreviewSheet from "./components/LibraryPreviewSheet.vue";
import PasteRoutineDialog from "./components/PasteRoutineDialog.vue";
import { libraryList, libraryPreviewRows } from "../runbook/libraryList";
import { logOf } from "../runbook/log";
import { draftData } from "../engine/draft";
import { draftMeta } from "../runbook/routineMeta";
import { printNotation } from "../runbook/notation";
import { keptForLines } from "../runbook/fromSteps";
import { doersOf } from "../engine/verbs";

const route = useRoute();
const router = useRouter();
const rb = useRunbook();
const handoff = useWorkflowsHandoff(rb);

const loaded = computed(() => rb.ready);
const query = ref("");
const all = computed(() => (loaded.value ? routineList(rb.data) : []));
const shown = computed(() => (loaded.value ? routineList(rb.data, query.value) : []));
const pickable = computed(() =>
  all.value.map((r) => ({ id: r.id, words: r.words, gap: r.gap, steps: routineSteps(rb.data, r.id) })).filter((r) => r.steps.length),
);

const editingId = computed(() => (typeof route.query.id === "string" ? route.query.id : null));
const editor = computed(() => (editingId.value && loaded.value ? routineEditor(rb.data, editingId.value) : null));
const editorLog = computed(() => (editor.value ? logOf(rb.data, editor.value.routineId) : null));

// Revision 100: a routine is shown as lines (sentences) first; Steps is its rows one by one.
const linesOf = computed(() => {
  if (!editor.value) return null;
  const id = editor.value.routineId;
  const meta = draftMeta(rb.data, id);
  const said = Object.fromEntries(Object.entries(meta.items ?? {}).filter(([, v]) => v?.said).map(([k, v]) => [k, v.said]));
  const printed = printNotation(editor.value.editing ? draftData(rb.data, id) : rb.data, id, said);
  // (Revision 120: a line with quoted words or a value runs another routine by its words, kept or a block written in
  // another routine; a plain step's verb a routine does is marked, to choose one.)
  const data = rb.data;
  const reading = { inline: true, linkMarked: true, routines: keptForLines(data, id), verbs: (words) => doersOf(data, words, [id]) };
  return { text: typeof meta.lines === "string" ? meta.lines : printed.text, cannot: printed.cannot, reading };
});
const chosenMode = ref(null);
watch(editingId, () => (chosenMode.value = null));
const mode = computed(() => chosenMode.value ?? (linesOf.value?.cannot.length ? "steps" : "lines"));
/** To Steps while lines are typed: they are written into the draft first (refused while a problem blocks them). */
function setMode(m) {
  if (m === "steps" && editor.value?.editing && typeof draftMeta(rb.data, editor.value.routineId).lines === "string") {
    if (!said(rb.writeLines({ routineId: editor.value.routineId, text: draftMeta(rb.data, editor.value.routineId).lines })).ok) return;
  }
  chosenMode.value = m;
}


/** A refusal said in words, on the notice line. */
const REFUSED = {
  empty: "Nothing to add.",
  gone: "That is gone.",
  "same-name": "Another routine has that name.",
  self: "A routine can't run itself as a step here.",
  "not-a-step": "Only a plain step can do that.",
  "no-such-step": "That step is not there any more.",
  changed: "It was changed elsewhere since you began editing.",
  "too-deep": "It goes no deeper.",
  "no-draft": "Press Edit first.",
  locked: "It was edited by a newer version of the app; it can't be changed here.",
  cannot: "That can't be done here.",
  lines: "Fix the lines marked first.",
  "any-parts": "A part is one step: a “For every …:”, an “In any order:”, a “To …:” or a routine can't be one.",
};
const refusal = ref("");
function said(r) {
  if (r && !r.ok && r.reason !== "loading") refusal.value = REFUSED[r.reason] ?? REFUSED.cannot;
  return r;
}
// Only what was done here: a notice left by another screen (Focus's "Asked Routines…" on the way in) would sit at the top,
// over the picker's Cancel on a phone.
const openedAt = Date.now();
// (Revision 92: a value is said in plain words here, in a notice too; the engine's own wording names it in braces.)
const plain = (n) => ({ ...n, text: String(n.text ?? "").replace(/\{([^{}]+)\}/g, (_, name) => `“${say(name)}”`) });
const notice = computed(() => (refusal.value ? { text: refusal.value, undo: false } : rb.notice && rb.notice.at >= openedAt ? plain(rb.notice) : null));
function closeNotice() {
  refusal.value = "";
  rb.dismissNotice();
}

function open(id) {
  router.push({ name: "workflows", query: { id } });
}
/** Its log, in Log (Revisions 94 and 95). */
function openLog(id) {
  router.push({ name: "log", query: { routine: id } });
}
function backToLibrary() {
  // Opened from a goal's "Look underneath" (Goals slice 6): back to the goal.
  if (typeof route.query.goal === "string") router.push({ name: "goals", query: { goal: route.query.goal } });
  else router.push({ name: "workflows" });
}

// New: its name first, then its editor, editing.
const naming = reactive({ open: false, value: "" });
function confirmNew() {
  const made = said(rb.newRoutine({ words: naming.value }));
  naming.open = false;
  if (!made.ok) return;
  said(rb.beginEdit({ routineId: made.routineId }));
  naming.value = "";
  open(made.routineId);
}

// Paste: a routine written elsewhere (an agent's answer) made from its name and lines, and opened in Edit with the
// lines as pasted, read and marked, to Save or Cancel as any typed lines (src/runbook/pasted.js).
const pasting = ref(false);
const pasteError = ref("");
watch(pasting, () => (pasteError.value = ""));
function makePasted({ name, lines }) {
  const made = rb.newRoutine({ words: name });
  if (!made.ok) {
    if (made.reason !== "loading") pasteError.value = REFUSED[made.reason] ?? REFUSED.cannot;
    return;
  }
  pasting.value = false;
  if (!said(rb.beginEdit({ routineId: made.routineId })).ok) return open(made.routineId);
  said(rb.keepLines({ routineId: made.routineId, text: lines }));
  open(made.routineId);
}

/** Start (or Resume): the run goes on, the one running is put down, and Focus shows it. */
function start(r) {
  const res = r.runId ? rb.resumeRun({ runId: r.runId, putDown: true }) : rb.startRoutine({ routineId: r.id, putDown: true });
  if (!said(res).ok) return;
  router.push({ name: "focus", query: { run: res.runId ?? r.runId } });
}

const id = () => editingId.value;
function save() {
  const r = rb.saveDraft({ routineId: id() });
  if (!r.ok && r.reason === "changed") {
    if (window.confirm("This routine was changed elsewhere since you began editing. Save your changes over it?")) said(rb.saveDraft({ routineId: id(), anyway: true }));
  } else said(r);
}
function copy(words) {
  const r = said(rb.copyRoutine({ routineId: id(), words }));
  if (r.ok) open(r.routineId);
}
// The Library view: which view is kept in the address, so a reload stays on it. The preview sheet is held here only
// (it writes nothing; a reload or leaving forgets it).
const view = computed(() => (route.query.view === "library" ? "library" : "yours"));
function setView(v) {
  if (v === view.value) return;
  router.replace({ name: "workflows", query: v === "library" ? { view: "library" } : {} });
}
const libQuery = ref("");
const sections = computed(() => (loaded.value ? libraryList(rb.data, libQuery.value) : []));
const previewId = ref(null);
const previewed = computed(() => (previewId.value && loaded.value ? libraryList(rb.data).flatMap((s) => s.rows).find((r) => r.id === previewId.value) ?? null : null));
const previewRows = computed(() => (previewId.value ? libraryPreviewRows(previewId.value) : []));
watch(view, () => (previewId.value = null));
/** Copy to my routines: the copy is opened, with Undo on the notice line. */
function copyShipped(libId) {
  const r = said(rb.copyFromLibrary({ libId }));
  previewId.value = null;
  if (r.ok) open(r.routineId);
}
function openYours(id) {
  previewId.value = null;
  open(id);
}

/** Remove: the routine goes (never hard-deleted), with Undo on the notice line. */
function remove() {
  const r = said(rb.editRoutine({ routineId: id(), edit: { kind: "removeRoutine" } }));
  if (r.ok) backToLibrary();
}
</script>

<template>
  <v-main>
    <v-container class="py-8 workflows-page" style="max-width: 880px">
      <template v-if="loaded">
        <v-btn
          v-if="handoff.askedBy.value && !handoff.pickRequest.value"
          class="mb-3"
          size="small"
          variant="text"
          prepend-icon="mdi-arrow-u-left-top"
          @click="router.push(handoff.askedBy.value.route)"
        >Back to {{ handoff.askedBy.value.name }}</v-btn>
        <RoutinePicker
          v-if="handoff.pickRequest.value"
          :request="handoff.pickRequest.value"
          :requester-name="handoff.requesterName.value"
          :routines="pickable"
          @choose="handoff.choose"
          @cancel="handoff.cancelPick"
        />
        <RoutineEditor
          v-else-if="editor"
          :key="editor.routineId"
          :editor="editor"
          :can-write-out="handoff.canWriteOut(editor.routineId)"
          :log-count="editorLog?.entries.length ?? 0"
          :mode="mode"
          :as-lines="linesOf"
          @mode="setMode"
          @lines="(text) => rb.keepLines({ routineId: editor.routineId, text })"
          @log="openLog(editor.routineId)"
          @close="backToLibrary"
          @edit="said(rb.beginEdit({ routineId: editor.routineId }))"
          @save="save"
          @cancel="said(rb.cancelDraft({ routineId: editor.routineId }))"
          @start="start({ id: editor.routineId, runId: editor.runId })"
          @change="({ seq, edit }) => said(rb.editDraft({ routineId: editor.routineId, seq, edit }))"
          @draft-lines="(l) => said(rb.draftLines({ routineId: editor.routineId, ...l }))"
          @meta="(m) => said(rb.editDraftMeta({ routineId: editor.routineId, ...m }))"
          @copy="copy"
          @remove="remove"
          @write-out="handoff.writeOut(editor.routineId)"
        />
        <template v-else>
          <p v-if="editingId" class="text-medium-emphasis mb-4">That routine is not here any more.</p>
          <ShippedLibrary v-if="view === 'library'" v-model:query="libQuery" :sections="sections" @preview="(id) => (previewId = id)">
            <v-btn-toggle :model-value="view" mandatory density="compact" variant="outlined" color="primary" divided class="mb-3" aria-label="Which routines" @update:model-value="setView">
              <v-btn value="yours">Yours</v-btn>
              <v-btn value="library">Library</v-btn>
            </v-btn-toggle>
          </ShippedLibrary>
          <RoutineLibrary v-else v-model:query="query" :routines="shown" :total="all.length" @open="open" @new="naming.open = true" @paste="pasting = true" @start="start">
            <v-btn-toggle :model-value="view" mandatory density="compact" variant="outlined" color="primary" divided class="mb-3" aria-label="Which routines" @update:model-value="setView">
              <v-btn value="yours">Yours</v-btn>
              <v-btn value="library">Library</v-btn>
            </v-btn-toggle>
          </RoutineLibrary>
          <LibraryPreviewSheet
            :model-value="!!previewed"
            :routine="previewed"
            :rows="previewRows"
            @update:model-value="(v) => { if (!v) previewId = null; }"
            @copy="copyShipped"
            @open-yours="openYours"
          />
        </template>
      </template>
    </v-container>

    <PasteRoutineDialog v-model="pasting" mode="new" :error="pasteError" @done="makePasted" />

    <v-dialog v-model="naming.open" max-width="520" scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg" variant="outlined">
        <v-card-title class="px-6 pt-6 pb-1">New routine</v-card-title>
        <v-card-text class="px-6 py-3">
          <v-text-field v-model="naming.value" label="What is it called?" variant="outlined" hide-details autofocus @keydown.enter.prevent="naming.value.trim() && confirmNew()" />
          <p class="text-body-small text-medium-emphasis mt-2 mb-0">You add its steps next.</p>
        </v-card-text>
        <v-card-actions class="px-6 pb-5">
          <v-spacer />
          <v-btn variant="text" @click="naming.open = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" :disabled="!naming.value.trim()" @click="confirmNew">Make it</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- At the top: at the bottom it would cover the editor's Save and Start, at thumb reach on a phone. -->
    <v-snackbar :model-value="!!notice" :timeout="5000" location="bottom" @update:model-value="(v) => { if (!v) closeNotice(); }">
      {{ notice?.text }}
      <template #actions>
        <v-btn v-if="notice?.undo && rb.undo" variant="text" color="primary" @click="rb.undoLast()">Undo</v-btn>
      </template>
    </v-snackbar>
  </v-main>
</template>
