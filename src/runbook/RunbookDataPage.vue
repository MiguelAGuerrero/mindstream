<script setup>
// Import and export (route "data", /data; reached from Home's ⋯ menu). Slice 2
// of the runbook merge (roadmap Revision 43) built the importer here; slice 6
// (Revision 48) made it reachable, added Export, and made Bring in add beside
// what is here instead of replacing it (importMerge.js).
//
// Lifecycle (CLAUDE.md): the preview is held in memory only. It ends by Bring
// in or Cancel, and leaving this page cancels it (nothing was written, so
// nothing is left half done after a reload either). Bring in leaves one Undo
// that takes everything brought in back.
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useRunbookStore } from "./store/runbookStore";
import { draftOf } from "../engine/draft";
import { openRuns } from "../engine/run";
import { saveBackup } from "./saveBackup";

const store = useRunbookStore();
const router = useRouter();
const fileInput = ref(null);
const refusal = ref("");
const notice = ref(null); // { text, undo } after Bring in or Export
const exporting = ref(false);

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
const preview = computed(() => store.importPreview);

function back() {
  if (window.history.state?.back) router.back();
  else router.push({ name: "home" });
}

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
  if (r.ok) notice.value = { text: "Brought in the backup.", undo: true };
  else if (r.reason === "changed") refusal.value = "What is here changed since the preview. Check it again.";
}

async function exportNow() {
  exporting.value = true;
  try {
    const r = await saveBackup(store);
    notice.value = { text: r.ok ? `Saved ${r.name}.` : `Could not export: ${r.message}`, undo: false };
  } finally {
    exporting.value = false;
  }
}

function undo() {
  if (store.undo?.verb === "import") store.undoLast();
  notice.value = null;
}
</script>

<template>
  <v-main>
    <v-container class="py-4 runbook-data" style="max-width: 880px">
      <div class="runbook-data__head">
        <v-btn icon="mdi-arrow-left" variant="text" size="small" aria-label="Back" title="Back" @click="back" />
        <h1 class="runbook-data__title">Import and export</h1>
      </div>
      <p v-if="store.loadError" class="runbook-data__line" role="alert">Could not open the data: {{ store.loadError }}</p>
      <template v-else-if="store.ready">
        <p class="runbook-data__line" data-test="runbook-stored">Stored: {{ stored }}.</p>
        <p class="runbook-data__line runbook-data__quiet" data-test="runbook-open">{{ open }}.</p>
        <p v-if="store.saveError" class="runbook-data__line" role="alert">Not saved yet: {{ store.saveError }}</p>

        <h2 class="runbook-data__section">Import</h2>
        <section v-if="preview" class="runbook-data__preview" aria-label="Import preview">
          <p data-test="runbook-holds">{{ preview.holds }}</p>
          <p data-test="runbook-adds" class="runbook-data__strong">{{ preview.lines.adds }}</p>
          <template v-if="preview.lines.renamed.length">
            <p>Renamed, because the name is taken here:</p>
            <ul class="runbook-data__renamed" data-test="runbook-renamed">
              <li v-for="r in preview.lines.renamed" :key="r.to">“{{ r.from }}” as “{{ r.to }}”</li>
            </ul>
          </template>
          <p v-if="preview.lines.starters" data-test="runbook-starters">{{ preview.lines.starters }}</p>
          <p v-if="preview.lines.updates" data-test="runbook-updates">{{ preview.lines.updates }}</p>
          <p v-if="preview.lines.matches" data-test="runbook-matches">{{ preview.lines.matches }}</p>
          <p class="runbook-data__quiet">{{ preview.lines.keeps }}</p>
          <div class="runbook-data__actions">
            <v-btn variant="text" @click="store.cancelImport()">Cancel</v-btn>
            <v-btn variant="outlined" color="primary" :disabled="preview.plan.nothing" @click="bringIn">Bring in</v-btn>
          </div>
        </section>
        <template v-else>
          <p class="runbook-data__line runbook-data__quiet">A backup from the runbook app, or one exported here. What it holds is added beside what is here; nothing here is removed.</p>
          <v-btn variant="outlined" prepend-icon="mdi-file-import-outline" @click="choose">Import a runbook backup</v-btn>
        </template>
        <input ref="fileInput" type="file" accept="application/json,.json" class="runbook-data__file" aria-label="Backup file" @change="picked" />
        <p v-if="refusal" class="runbook-data__line" role="alert">{{ refusal }}</p>

        <h2 class="runbook-data__section">Export</h2>
        <p class="runbook-data__line runbook-data__quiet">Routines, runs, requests between tools and the shelf, in one file that Import reads. Think-pads are exported from ThinkPad’s own menu.</p>
        <v-btn variant="outlined" prepend-icon="mdi-download-outline" :loading="exporting" @click="exportNow">Export a backup</v-btn>
      </template>

      <v-snackbar :model-value="!!notice" :timeout="8000" location="bottom" @update:model-value="(v) => { if (!v) notice = null; }">
        {{ notice?.text }}
        <template v-if="notice?.undo" #actions>
          <v-btn variant="text" color="primary" @click="undo">Undo</v-btn>
        </template>
      </v-snackbar>
    </v-container>
  </v-main>
</template>

<style scoped>
.runbook-data__head { display: flex; align-items: center; gap: 4px; margin: 0 0 12px -8px; }
.runbook-data__title { font-size: 1.25rem; font-weight: 600; margin: 0; }
.runbook-data__section {
  margin: 24px 0 8px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.runbook-data__line { margin-bottom: 8px; }
.runbook-data__quiet { color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); font-size: 0.9rem; }
.runbook-data__strong { font-weight: 600; }
.runbook-data__preview {
  padding: 12px 0;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.runbook-data__preview p { margin-bottom: 8px; }
.runbook-data__renamed { margin: 0 0 8px 20px; }
.runbook-data__actions { display: flex; justify-content: flex-end; gap: 8px; }
.runbook-data__file { display: none; }
</style>
