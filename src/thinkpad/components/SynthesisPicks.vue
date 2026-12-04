<script setup>
// The paragraphs a synthesis gathers as its evidence (Revisions 80, 81), shown
// read-only above the box where the broader idea is written. Collapses to one line.
import { ref } from "vue";

defineProps({
  /** [{ ideaId, text }] */
  picks: { type: Array, default: () => [] },
});
const open = ref(true);
</script>

<template>
  <section class="spicks" aria-label="Evidence for this idea">
    <button type="button" class="spicks__head" :aria-expanded="open" @click="open = !open">
      <v-icon icon="mdi-set-merge" size="16" />
      <span>Evidence · {{ picks.length }} paragraphs</span>
      <v-spacer />
      <v-icon :icon="open ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="18" />
    </button>
    <ol v-if="open" class="spicks__list">
      <li v-for="(p, i) in picks" :key="p.ideaId ?? i" class="spicks__item">
        {{ p.text }}
        <span v-if="p.under?.length" class="spicks__under">+{{ p.under.length }} under it</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.spicks {
  border-bottom: 1px solid var(--ms-border, rgba(var(--v-border-color), var(--v-border-opacity)));
  padding: 4px 12px 8px;
}
.spicks__head {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 40px;
  background: transparent;
  border: 0;
  color: inherit;
  font-size: 0.8rem;
  opacity: 0.8;
  cursor: pointer;
}
.spicks__list { list-style: none; margin: 0; padding: 0; max-height: 32vh; overflow-y: auto; }
.spicks__item {
  margin: 0 0 6px;
  padding: 4px 0 4px 10px;
  border-left: 2px solid rgba(var(--v-theme-primary), 0.6);
  font-size: 0.9rem;
  line-height: 1.4;
  opacity: 0.85;
  white-space: pre-wrap;
}
.spicks__under { display: block; font-size: 0.75rem; opacity: 0.7; }
</style>
