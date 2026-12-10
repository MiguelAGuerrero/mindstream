<script setup>
// The moves set aside at this level, folded into one group at the end of the cards (queue close-out-moves): out of
// the way, still found, each with Bring back and Remove. Used by the margin (desktop) and the sheet (phones).
import { ref } from "vue";

const props = defineProps({
  cards: { type: Array, default: () => [] },
  /** Open from the start (the sheet shows it when nothing else is left). */
  open: { type: Boolean, default: false },
});
const emit = defineEmits(["bring-back", "remove", "toggle"]);

const expanded = ref(props.open);
function toggle() {
  expanded.value = !expanded.value;
  emit("toggle", expanded.value);
}
</script>

<template>
  <section v-if="cards.length" class="aside-group" aria-label="Moves set aside">
    <button type="button" class="aside-group__head" :aria-expanded="expanded" @click="toggle">
      <v-icon :icon="expanded ? 'mdi-chevron-down' : 'mdi-chevron-right'" size="18" />
      <span>Set aside ({{ cards.length }})</span>
    </button>
    <ul v-if="expanded" class="aside-group__list">
      <li v-for="card in cards" :key="card.id" class="aside-group__row">
        <span class="aside-group__passage">{{ card.passage || card.title }}</span>
        <span class="aside-group__actions">
          <button type="button" class="aside-group__btn" @click="emit('bring-back', card.threadId)">Bring back</button>
          <button type="button" class="aside-group__btn aside-group__btn--quiet" @click="emit('remove', card.threadId)">Remove</button>
        </span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.aside-group {
  display: grid;
  gap: 4px;
  font-size: 0.82rem;
}

.aside-group__head {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 40px;
  padding: 0 4px;
  border: 0;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}

.aside-group__list {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.aside-group__row {
  display: grid;
  gap: 2px;
  padding: 8px 10px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 8px;
}

.aside-group__passage {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  overflow-wrap: anywhere;
}

.aside-group__actions {
  display: flex;
  gap: 8px;
}

.aside-group__btn {
  min-height: 40px;
  padding: 0 8px;
  border: 0;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}

.aside-group__btn--quiet {
  margin-inline-start: auto;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>
