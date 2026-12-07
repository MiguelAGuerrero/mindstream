<script setup>
// Routines' Library view: the routines that ship with the app (src/runbook/libraryList.js), under their headings.
// Find narrows by name or by what each is for; a row opens its preview sheet (the page's), where it is copied, or where
// the person's own of that name is opened. Nothing here writes.
import { computed } from "vue";

const props = defineProps({
  /** libraryList: [{ heading, rows: [{ id, name, about, yours? }] }] */
  sections: { type: Array, default: () => [] },
  query: { type: String, default: "" },
});
const emit = defineEmits(["preview", "update:query"]);

const q = computed({ get: () => props.query, set: (v) => emit("update:query", v ?? "") });
</script>

<template>
  <section aria-label="Library">
    <header class="sh-lib__head">
      <h1 class="sh-lib__title">Routines</h1>
      <p class="sh-lib__sub">Ways of working that come with the app. Copy one to make it yours.</p>
    </header>
    <slot />

    <v-text-field
      v-model="q"
      label="Find"
      prepend-inner-icon="mdi-magnify"
      variant="outlined"
      density="compact"
      clearable
      hide-details
      class="mb-3"
    />

    <p v-if="!sections.length" class="sh-lib__sub">None match.</p>

    <div v-for="s in sections" :key="s.heading" class="sh-lib__section">
      <h2 class="sh-lib__heading">{{ s.heading }}</h2>
      <ul class="sh-lib__list" :aria-label="s.heading">
        <li v-for="r in s.rows" :key="r.id">
          <button type="button" class="sh-lib__row" @click="emit('preview', r.id)">
            <span class="sh-lib__name">{{ r.name }}<span v-if="r.yours" class="sh-lib__yours"> · yours</span></span>
            <span class="sh-lib__about">{{ r.about }}</span>
          </button>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.sh-lib__head {
  margin-bottom: 12px;
}
.sh-lib__title {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 600;
}
.sh-lib__sub,
.sh-lib__about {
  margin: 0;
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.sh-lib__section {
  margin-bottom: 16px;
}
.sh-lib__heading {
  margin: 0 0 4px;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.sh-lib__list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.sh-lib__list li {
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.sh-lib__row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  min-height: 52px;
  padding: 8px 4px;
  border: none;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.sh-lib__row:hover .sh-lib__name {
  color: rgb(var(--v-theme-primary));
}
.sh-lib__name {
  font-size: 0.95rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.sh-lib__yours {
  font-weight: 400;
  color: rgb(var(--v-theme-primary));
}
</style>
