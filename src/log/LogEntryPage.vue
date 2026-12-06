<script setup>
// An entry written as a page (roadmap Revision 96, Miguel: "it would make sense for the log function to use a
// document surface"): a routine that is writing from start to finish is written here rather than run in Focus. Each
// step is a heading with its answer under it on the document surface; the next step shows once the one before is
// done, and what was written above stays on the page, editable.
//
// Endings: Done on the last step adds the entry to the log; End here ends it where it stands (what is written is kept
// as the entry); Close puts it down, still open, found again by Add an entry or on Home.
import { nextTick, ref, watch } from "vue";
import DocumentSurface from "../document/DocumentSurface.vue";

const props = defineProps({
  page: { type: Object, required: true },
});
const emit = defineEmits(["type", "change", "next", "end", "close"]);

const current = ref(null);
const edits = new Map();

const last = () => props.page.steps.length === props.page.total;
const step = () => props.page.steps.find((s) => s.current);

function typed(s, text) {
  if (s.current) emit("type", { item: s.item, name: s.name, text });
  else edits.set(s.item, text);
}
/** An answer above the step the entry is on: kept when the surface is left (one change, one Undo). */
function left(s) {
  if (!edits.has(s.item)) return;
  const text = edits.get(s.item);
  edits.delete(s.item);
  if (s.name && text !== s.text) emit("change", { name: s.name, text });
}
function next() {
  current.value?.flush();
  emit("next");
}
function end() {
  current.value?.flush();
  emit("end");
}
function close() {
  current.value?.flush();
  emit("close");
}

// A new step showing: the caret goes to it.
watch(
  () => step()?.item,
  async (item, was) => {
    if (!item || item === was) return;
    await nextTick();
    current.value?.focus();
  },
);
</script>

<template>
  <article class="entry" aria-label="Entry">
    <header class="entry__head">
      <v-btn variant="text" prepend-icon="mdi-arrow-left" class="entry__back" @click="close">Close</v-btn>
      <h1 class="entry__title">{{ page.words }}</h1>
      <p class="entry__sub">New entry · step {{ page.steps.length }} of {{ page.total }}</p>
    </header>

    <section v-for="s in page.steps" :key="s.item" class="entry__step" :class="{ 'entry__step--now': s.current }">
      <h2 class="entry__q">{{ s.words }}</h2>
      <DocumentSurface
        v-if="s.name"
        :ref="(el) => { if (s.current) current = el; }"
        :model-value="s.text"
        :placeholder="s.current ? 'Write the answer…' : '—'"
        :label="s.words"
        class="entry__a"
        @update:model-value="(t) => typed(s, t)"
        @blur="left(s)"
      />
      <p v-else class="entry__none">This step keeps nothing.</p>
    </section>

    <footer class="entry__foot">
      <v-btn variant="text" @click="end">End here</v-btn>
      <v-spacer />
      <v-btn color="primary" variant="flat" @click="next">{{ last() ? "Done" : "Next" }}</v-btn>
    </footer>
  </article>
</template>

<style scoped>
.entry__head {
  margin-bottom: 16px;
}
.entry__back {
  margin-left: -12px;
}
.entry__title {
  margin: 4px 0 0;
  font-size: 1.35rem;
  font-weight: 600;
}
.entry__sub {
  margin: 2px 0 0;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-size: 0.875rem;
}
.entry__step {
  padding: 12px 0 16px;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.entry__q {
  margin: 0 0 6px;
  font-size: 1.05rem;
  font-weight: 600;
}
.entry__step:not(.entry__step--now) .entry__q {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.entry__step--now .entry__a {
  min-height: 96px;
}
.entry__none {
  margin: 0;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.entry__foot {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 0 24px;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
</style>
