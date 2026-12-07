<script setup>
// The bar shown while paragraphs are selected in place, or a synthesis is
// written in place (Revision 82). It stands over the top bar, as a selection
// bar does on phones: ✕ on the left ends it, the action is on the right.
defineProps({
  label: { type: String, required: true },
  /** [{ key, label, icon?, disabled?, primary?, text?, aria? }] (text: a labelled button that is not the primary one) */
  actions: { type: Array, default: () => [] },
  closeLabel: { type: String, default: "Stop selecting" },
});
const emit = defineEmits(["close", "action"]);
</script>

<template>
  <div class="selbar" role="toolbar" :aria-label="label">
    <v-btn icon="mdi-close" variant="text" size="small" color="primary" :aria-label="closeLabel" :title="closeLabel" @click="emit('close')" />
    <span class="selbar__label" aria-live="polite">{{ label }}</span>
    <template v-for="a in actions" :key="a.key">
      <v-btn
        v-if="a.primary"
        color="primary"
        variant="flat"
        rounded="xl"
        :prepend-icon="a.icon"
        :disabled="a.disabled"
        @click="emit('action', a.key)"
      >{{ a.label }}</v-btn>
      <v-btn
        v-else-if="a.text"
        variant="text"
        color="primary"
        :prepend-icon="a.icon"
        :disabled="a.disabled"
        @click="emit('action', a.key)"
      >{{ a.label }}</v-btn>
      <v-btn
        v-else
        :icon="a.icon"
        variant="text"
        size="small"
        color="primary"
        :disabled="a.disabled"
        :aria-label="a.aria ?? a.label"
        :title="a.aria ?? a.label"
        @click="emit('action', a.key)"
      />
    </template>
  </div>
</template>

<style scoped>
.selbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 56px;
  padding: env(safe-area-inset-top, 0) 12px 0 6px;
  background: rgb(var(--v-theme-surface));
  background-image: linear-gradient(rgba(var(--v-theme-primary), 0.08), rgba(var(--v-theme-primary), 0.08));
  border-bottom: 1px solid rgba(var(--v-theme-primary), 0.25);
}
.selbar__label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
  color: rgb(var(--v-theme-primary));
}
</style>
