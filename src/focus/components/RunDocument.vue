<script setup>
// A run's document (Revision 109): everything given so far, in the shape the run took (src/runbook/document.js),
// with the step the run is on written at its place (the "here" slot). Each new block comes in from below, so a move
// reads as the page going up a line, as on a typewriter.
defineProps({
  /** documentOf().blocks: sections, values and, while the run is open, "here". */
  blocks: { type: Array, default: () => [] },
});
</script>

<template>
  <article class="run-document" aria-label="Document">
    <p v-if="!blocks.length" class="run-document__empty">Nothing given yet. What you give at each step is written here.</p>
    <template v-for="b in blocks" :key="b.key">
      <div v-if="b.kind === 'here'" class="run-document__here" :style="{ '--depth': b.depth }"><slot name="here" /></div>
      <h2 v-else-if="b.kind === 'section'" class="run-document__section run-document__block" :style="{ '--depth': b.depth }">{{ b.text }}</h2>
      <div v-else class="run-document__value run-document__block" :style="{ '--depth': b.depth }">
        <span class="run-document__label">{{ b.label }}</span>
        <ul v-if="b.items.length > 1" class="run-document__items">
          <li v-for="(item, k) in b.items" :key="k">{{ item }}</li>
        </ul>
        <p v-else class="run-document__text">{{ b.text }}</p>
      </div>
    </template>
  </article>
</template>

<style scoped>
.run-document {
  display: grid;
  gap: 10px;
  padding: 4px 4px 12px;
  min-width: 0;
}
.run-document__empty {
  margin: 0;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-size: 0.875rem;
}
.run-document__section,
.run-document__value,
.run-document__here {
  margin: 0;
  padding-inline-start: calc(var(--depth, 0) * 14px);
  min-width: 0;
  /* Room for the bar above when a block is scrolled to the top. */
  scroll-margin-top: 72px;
}
.run-document__block { animation: run-document-in 260ms ease-out; }
@keyframes run-document-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .run-document__block { animation: none; }
}
.run-document__section {
  margin-top: 6px;
  font-size: 1rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.run-document__label {
  display: block;
  font-size: 0.75rem;
  letter-spacing: 0.02em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.run-document__text {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.run-document__items {
  margin: 0;
  padding-inline-start: 20px;
  overflow-wrap: anywhere;
}
</style>
