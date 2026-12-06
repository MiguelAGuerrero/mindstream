<script setup>
// One routine's log (roadmap Revisions 94 and 95): every entry its finished runs made, newest first, each with the
// parts the routine gives. A part is corrected in place: tap it, change the words, Done or Cancel (leaving the page
// cancels too); the store's notice carries Undo. Add an entry starts (or resumes) a run in Focus.
import { nextTick, reactive } from "vue";
import { say } from "../runbook/editorWords";

const props = defineProps({
  /** log.logOf */
  log: { type: Object, required: true },
  /** The routine's open run, if it has one: Add an entry resumes it. */
  runId: { type: String, default: null },
  /** Whether the routine has steps to run. */
  canStart: { type: Boolean, default: true },
});
const emit = defineEmits(["close", "routine", "start", "correct"]);

const day = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
};
const count = (n) => `${n} ${n === 1 ? "entry" : "entries"}`;

// The one part being corrected: its entry and name, and the words as typed. Nothing is written until Done.
const editing = reactive({ key: null, name: null, draft: "" });
const isOpen = (e, p) => editing.key === e.key && editing.name === p.name;
async function open(e, p) {
  editing.key = e.key;
  editing.name = p.name;
  editing.draft = p.text;
  await nextTick();
  document.querySelector(".log-entry__box textarea")?.focus();
}
function cancel() {
  editing.key = null;
  editing.name = null;
}
function done(e) {
  emit("correct", { runId: e.runId, each: e.each, name: editing.name, text: editing.draft });
  cancel();
}
</script>

<template>
  <section class="rt-log" aria-label="Log">
    <header class="rt-log__head">
      <p class="rt-log__kind">Log</p>
      <h1 class="rt-log__name">{{ props.log.words }}</h1>
      <p class="rt-log__sub">{{ props.log.entries.length ? `${count(props.log.entries.length)} · tap a part to correct it` : "No entries yet. Each time you finish this routine, what it gives is added here." }}</p>
    </header>

    <ol v-if="props.log.entries.length" class="rt-log__list">
      <li v-for="e in props.log.entries" :key="e.key" class="rt-log__entry">
        <p class="rt-log__when">{{ day(e.at) }}</p>
        <h2 v-if="e.item" class="rt-log__item">{{ e.item }}</h2>
        <dl class="rt-log__parts">
          <template v-for="p in e.parts" :key="p.name">
            <dt class="rt-log__part">{{ say(p.name) }}</dt>
            <dd class="rt-log__value">
              <div v-if="isOpen(e, p)" class="log-entry__box">
                <v-textarea v-model="editing.draft" :label="say(p.name)" variant="outlined" rows="2" auto-grow hide-details autocapitalize="sentences" />
                <div class="log-entry__actions">
                  <v-btn variant="text" @click="cancel">Cancel</v-btn>
                  <v-btn color="primary" variant="flat" @click="done(e)">Done</v-btn>
                </div>
              </div>
              <button
                v-else
                type="button"
                class="rt-log__text"
                :class="{ 'rt-log__text--blank': !p.text.trim() }"
                :aria-label="`Correct ${say(p.name)}`"
                @click="open(e, p)"
              >{{ p.text.trim() ? p.text : "— (tap to add)" }}</button>
            </dd>
          </template>
        </dl>
      </li>
    </ol>

    <footer class="rt-log__foot">
      <v-btn variant="text" prepend-icon="mdi-arrow-left" @click="emit('close')">Log</v-btn>
      <v-btn variant="text" @click="emit('routine')">Routine</v-btn>
      <v-spacer />
      <v-btn color="primary" variant="flat" prepend-icon="mdi-plus" :disabled="!props.canStart" @click="emit('start')">{{ props.runId ? "Resume entry" : "Add an entry" }}</v-btn>
    </footer>
  </section>
</template>

<style scoped>
.rt-log__head {
  margin-bottom: 12px;
}
.rt-log__kind {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 500;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.rt-log__name {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.rt-log__sub {
  margin: 2px 0 0;
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.rt-log__list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--ms-border);
}
.rt-log__entry {
  padding: 12px 4px;
  border-bottom: 1px solid var(--ms-border);
}
.rt-log__when {
  margin: 0 0 4px;
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.rt-log__item {
  margin: 0 0 6px;
  font-size: 1rem;
  font-weight: 500;
  overflow-wrap: anywhere;
}
.rt-log__parts {
  margin: 0;
}
.rt-log__part {
  font-size: 0.75rem;
  font-weight: 500;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.rt-log__value {
  margin: 0 0 8px;
}
.rt-log__text {
  display: block;
  width: 100%;
  min-height: 32px;
  padding: 2px 0;
  border: none;
  background: none;
  color: inherit;
  text-align: left;
  font-size: 1rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.rt-log__text--blank {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.log-entry__box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 6px;
}
.log-entry__actions {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
}
.rt-log__foot {
  position: sticky;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 12px 0;
  background: rgb(var(--v-theme-background));
}
</style>
