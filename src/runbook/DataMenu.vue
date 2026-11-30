<script setup>
// Home's ⋯ on the app bar (slice 6, Revision 48): the conventional way in to
// taking data in and out, until there is an app-wide settings page. "Import a
// runbook backup" opens the Import and export page (the file is chosen there,
// where the preview is shown); "Export a backup" saves the file at once.
import { ref } from "vue";
import { useRouter } from "vue-router";
import { saveBackup } from "./saveBackup";

const router = useRouter();
const said = ref("");

async function exportNow() {
  const r = await saveBackup();
  said.value = r.ok ? `Saved ${r.name}` : `Could not export: ${r.message}`;
}
</script>

<template>
  <v-menu location="bottom end">
    <template #activator="{ props: menuProps }">
      <v-btn v-bind="menuProps" icon="mdi-dots-vertical" variant="text" title="Import and export" aria-label="More" />
    </template>
    <v-list density="compact" min-width="220">
      <v-list-item prepend-icon="mdi-file-import-outline" title="Import a runbook backup" @click="router.push({ name: 'data' })" />
      <v-list-item prepend-icon="mdi-download-outline" title="Export a backup" @click="exportNow" />
    </v-list>
  </v-menu>
  <v-snackbar :model-value="!!said" :timeout="5000" location="bottom" @update:model-value="(v) => { if (!v) said = ''; }">
    {{ said }}
  </v-snackbar>
</template>
