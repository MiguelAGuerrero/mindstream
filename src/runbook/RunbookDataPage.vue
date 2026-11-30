<script setup>
// The runbook's data (route "runbook", /runbook): not linked from Home. Slice 2
// of the runbook merge (roadmap Revision 43) adds only what its import needs:
// what is stored, and a runbook-app backup previewed, then Bring in or Cancel,
// with Undo. The run view on this data is slice 3 (Focus).
//
// Lifecycle (CLAUDE.md): the preview is held in memory only. It ends by Bring
// in or Cancel, and leaving this page cancels it (nothing was written, so
// nothing is left half done after a reload either).
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRunbookStore } from "./store/runbookStore";
import { draftOf } from "../engine/draft";
import { openRuns } from "../engine/run";

const store = useRunbookStore();
const fileInput = ref(null);
const refusal = ref("");
const notice = ref(null); // { text } after Bring in, with Undo

onMounted(() => store.hydrate());
onBeforeUnmount(() => store.cancelImport());

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const stored = computed(() => {
  const d = store.data;
  const routines = Object.values(d.routines).filter((r) => r.named && !r.removedAt).length;
  const earlier = Object.keys(d.threads).length + Object.keys(d.activities).length;
  const parts = [count(routines, "routine", "routines"), count(Object.keys(d.runs).length, "run", "runs")];
  if (earlier) parts.push(`${count(earlier, "item", "items")} from the previous app`);
  return parts.join(", ");
});
const open = computed(() => {
  const d = store.data;
  const drafts = Object.keys(d.routines).filter((id) => draftOf(d, id)).length;
  return `${count(openRuns(d).length, "open run", "open runs")}, ${count(drafts, "routine", "routines")} being edited`;
});

function choose() {
  refusal.value = "";
  fileInput.value?.click();
}

async function picked(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  const r = store.previewImport({ text: await file.text() });
  if (!r.ok) refusal.value = r.message ?? "That file could not be read.";
}

function bringIn() {
  const r = store.bringIn();
  if (r.ok) notice.value = { text: "Brought in the backup." };
  else if (r.reason === "changed") refusal.value = "What is here changed since the preview. Check it again.";
}

function undo() {
  if (store.undo?.verb === "import") store.undoLast();
  notice.value = null;
}
</script>

<template>
  <v-main>
    <v-container class="py-6 runbook-data" style="max-width: 880px">
      <h1 class="runbook-data__title">Runbook data</h1>
      <p v-if="store.loadError" class="runbook-data__line" role="alert">Could not open the runbook data: {{ store.loadError }}</p>
      <template v-else-if="store.ready">
        <p class="runbook-data__line" data-test="runbook-stored">Stored: {{ stored }}.</p>
        <p class="runbook-data__line" data-test="runbook-open">{{ open }}.</p>
        <p v-if="store.saveError" class="runbook-data__line" role="alert">Not saved yet: {{ store.saveError }}</p>

        <v-card v-if="store.importPreview" variant="outlined" class="runbook-data__preview" aria-label="Import preview">
          <v-card-text>
            <p data-test="runbook-holds">{{ store.importPreview.holds }}</p>
            <p data-test="runbook-changes">{{ store.importPreview.changes }}</p>
          </v-card-text>
          <v-card-actions>
            <v-btn variant="text" @click="store.cancelImport()">Cancel</v-btn>
            <v-btn variant="outlined" color="primary" :disabled="store.importPreview.plan.identical" @click="bringIn">Bring in</v-btn>
          </v-card-actions>
        </v-card>
        <v-btn v-else variant="outlined" prepend-icon="mdi-file-import-outline" @click="choose">Import a runbook backup</v-btn>
        <input ref="fileInput" type="file" accept="application/json,.json" class="runbook-data__file" aria-label="Runbook backup file" @change="picked" />
        <p v-if="refusal" class="runbook-data__line" role="alert">{{ refusal }}</p>
      </template>

      <v-snackbar :model-value="!!notice" :timeout="8000" location="bottom" @update:model-value="(v) => { if (!v) notice = null; }">
        {{ notice?.text }}
        <template #actions>
          <v-btn variant="text" color="primary" @click="undo">Undo</v-btn>
        </template>
      </v-snackbar>
    </v-container>
  </v-main>
</template>

<style scoped>
.runbook-data__title { font-size: 1.25rem; font-weight: 600; margin-bottom: 12px; }
.runbook-data__line { margin-bottom: 8px; }
.runbook-data__preview { margin: 12px 0; }
.runbook-data__file { display: none; }
</style>
