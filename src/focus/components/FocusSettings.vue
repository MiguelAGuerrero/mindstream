<script setup>
// Focus's settings (slice 5). One for now: record time, off by default
// (Miguel, 2026-11-30: "record quietly"). Nothing is shown while working; the
// minutes go into a run's record and into its reply to the tool that asked.
defineProps({
  open: { type: Boolean, default: false },
  time: { type: Boolean, default: false },
  /** Write straight through (Revision 111): Enter goes on in the Document view. */
  flow: { type: Boolean, default: false },
});
const emit = defineEmits(["time", "flow", "close"]);
</script>

<template>
  <v-dialog :model-value="open" max-width="440" scrim="rgba(0,0,0,0.35)" @update:model-value="(v) => { if (!v) emit('close'); }">
    <v-card rounded="lg" variant="outlined" class="focus-settings">
      <v-card-title class="px-6 pt-6 pb-1">Settings</v-card-title>
      <v-card-text class="px-6 py-3">
        <v-switch
          :model-value="time"
          color="primary"
          inset
          hide-details
          label="Record time on runs"
          aria-label="Record time on runs"
          @update:model-value="(v) => emit('time', !!v)"
        />
        <p class="focus-settings__hint">
          Never shown while you work; the minutes go with the run's reply.
        </p>
        <v-switch
          class="mt-4"
          :model-value="flow"
          color="primary"
          inset
          hide-details
          label="Write straight through"
          aria-label="Write straight through"
          @update:model-value="(v) => emit('flow', !!v)"
        />
        <p class="focus-settings__hint">
          In a run's document, Enter goes on to the next step, an empty line ends a list, and Backspace in an empty answer goes back. Never past a choice or a wait. On this device.
        </p>
      </v-card-text>
      <v-card-actions class="px-6 pb-5">
        <v-spacer />
        <v-btn variant="text" @click="emit('close')">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.focus-settings { background: rgb(var(--v-theme-surface)); }
.focus-settings__hint { margin: 8px 2px 0; font-size: 0.85rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
</style>
