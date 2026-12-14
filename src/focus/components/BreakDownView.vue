<script setup>
// Break down, on its own (Revision 114): over the whole screen, the step being broken down and nothing else of the
// app — no header, no run, no document. Its words at the top; the smaller steps written as lines (Revision 100's
// notation, with "For every …:" and Revision 107's "To …:" blocks) in the steps editor (StepsEditor, its own bar off), read with the values the run
// already has; problems in a set strip; Out · In · Cancel · Start on a set line at the bottom. The same from the
// Steps view's card and from the Document view.
//
// Ends: Start (the step is broken down, its first smaller step is next), Cancel (the step as it was), or walking away
// (a reload or Home: the page holds it, so it is gone and the step is as it was). Other places steps can come from
// (a routine, ThinkPad) leave this view for the request the page makes.
//
// Revision 120: when routines do the step's verb and nothing is written yet, they are offered above the lines, each with
// its steps and what it would be handed; Use this makes the step run it (a call, as a routine from the library does).
// Writing a line hides the offer; ignoring it changes nothing.
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { VBottomSheet } from "vuetify/components";
import { readNotation } from "../../runbook/notation";
import { linesHaveShape, verbRoutineWords } from "../../runbook/fromSteps";
import { verbOf } from "../../engine/verbs";
import StepsEditor from "../../views/StepsEditor.vue";

const props = defineProps({
  /** The runner's card for the step being broken down. */
  card: { type: Object, required: true },
  /** The person's kept routines a line can run (Revision 107): [{ id, words, takes, gives }]. */
  kept: { type: Array, default: () => [] },
  /** Where else steps can come from: { pick, think }. */
  stepSources: { type: Object, default: () => ({}) },
  /** The routines that do the step's verb (engine/verbs.js doersOf): [{ id, words, takes, local, from, steps, uses }]. */
  doers: { type: Array, default: () => [] },
  /** What the step would hand one, as shown ("the chapter"); "" when nothing. */
  handed: { type: String, default: "" },
  /** Words → the routines that do their verb (Revision 120): a line's verb is marked, to choose one. */
  verbs: { type: Function, default: null },
});
const emit = defineEmits(["submit", "cancel", "source", "use"]);

// The offer (Revision 120): the first routine's steps shown, the others' on a tap.
const offering = computed(() => props.doers.length > 0 && !lines.value.trim());
// The verb the routines do, wherever it stands in the step; Keep as names its routine by the step's first verb.
const verb = computed(() => verbOf(c.value.step?.words, props.doers.map((d) => d.words)) ?? "");
const keepVerb = computed(() => verbOf(c.value.step?.words) ?? "");
const opened = ref(props.doers[0]?.id ?? null);
/** A step of one, as it would read handed what the step hands it ("Read the headings of the chapter"). */
const stepShown = (d, t) => {
  const take = d.takes?.[0];
  if (!props.handed || !take) return t;
  return t.replace(new RegExp(`\\{\\s*${take.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\}`, "gi"), props.handed);
};
const whereFrom = (d) => [d.local ? `written in ${d.from}` : "kept routine", d.uses ? `used in ${d.uses} ${d.uses === 1 ? "place" : "places"}` : ""].filter(Boolean).join(" · ");

const c = computed(() => props.card);
const lines = ref("");
const box = ref(null);
const known = computed(() => [...new Set([...(c.value.values ?? []).map((v) => v.name), ...(c.value.fields ?? []).map((f) => f.name)])]);
const reading = computed(() => ({ known: known.value, routines: props.kept, inline: true, ...(props.verbs && { verbs: props.verbs }) }));
const read = computed(() => readNotation(lines.value, reading.value));
const problems = computed(() => (linesHaveShape(read.value) ? read.value.problems : []));
const blocked = computed(() => linesHaveShape(read.value) && read.value.blocking);
const lineAt = (n) => lines.value.split("\n")[n]?.trim() ?? "";
// Revision 120's follow-up: the lines kept as how the step's verb is done, a routine of its own offered at any step with
// that verb. Off until switched on; changes nothing until Start.
const keepName = computed(() => verbRoutineWords(c.value.step?.words));
const keepAs = ref(false);
function start() {
  if (!lines.value.trim() || blocked.value) return;
  emit("submit", { text: lines.value, known: known.value, ...(keepAs.value && keepName.value && { keepAs: true }) });
}

// A kept routine as a line (Revision 107): its words, with what it takes braced where they name it, put at the caret
// to finish (the value it is handed is the person's to say). Closing the list adds nothing.
const picking = ref(false);
const findRoutine = ref("");
const fold = (s) => String(s ?? "").toLowerCase();
const keptFound = computed(() => props.kept.filter((r) => !findRoutine.value.trim() || fold(r.words).includes(fold(findRoutine.value.trim()))));
function lineFor(r) {
  let words = r.words;
  for (const t of r.takes ?? []) {
    const m = new RegExp(`(^|[^\\w{])(${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?=$|[^\\w}])`, "i").exec(words);
    if (m) words = `${words.slice(0, m.index)}${m[1]}{${m[2]}}${words.slice(m.index + m[0].length)}`;
  }
  return words;
}
function openPicker() {
  findRoutine.value = "";
  picking.value = true;
}
function pickRoutine(r) {
  picking.value = false;
  nextTick(() => box.value?.putLine(lineFor(r)));
}

// The view is the screen that is seen: with an on-screen keyboard up, it is the part above it, so Start stays in reach.
const frame = ref(null);
function fit() {
  const vv = typeof window !== "undefined" ? window.visualViewport : null;
  frame.value = vv ? { top: `${vv.offsetTop}px`, height: `${vv.height}px` } : null;
}
onMounted(() => {
  fit();
  window.visualViewport?.addEventListener("resize", fit);
  window.visualViewport?.addEventListener("scroll", fit);
});
onBeforeUnmount(() => {
  window.visualViewport?.removeEventListener("resize", fit);
  window.visualViewport?.removeEventListener("scroll", fit);
});
</script>

<template>
  <Teleport to=".v-application">
    <section class="break-down" :style="frame" role="dialog" aria-modal="true" aria-label="Break down">
      <div class="break-down__head">
        <v-btn icon="mdi-close" size="small" variant="text" aria-label="Cancel break down" @click="emit('cancel')" />
        <span class="break-down__caption">Break down</span>
        <v-spacer />
        <v-btn v-if="kept.length" icon="mdi-play-box-outline" size="small" variant="text" aria-label="Run a routine here" title="Run one of your routines here" @mousedown.prevent @click="openPicker" />
        <v-btn v-if="stepSources.pick" icon="mdi-format-list-numbered" size="small" variant="text" aria-label="Steps from a routine" title="Steps from a routine" class="composer-sources__pick" @mousedown.prevent @click="emit('source', 'pick')" />
        <v-btn v-if="stepSources.think" icon="mdi-notebook-outline" size="small" variant="text" aria-label="Think it through in ThinkPad" title="Think it through in ThinkPad" class="composer-sources__think" @mousedown.prevent @click="emit('source', 'decompose')" />
      </div>
      <p v-if="c.each" class="break-down__each">{{ c.each.name }} {{ c.each.n }} of {{ c.each.of }}: <strong>{{ c.each.text }}</strong></p>
      <h2 class="break-down__step">{{ c.shown }}</h2>
      <section v-if="offering" class="break-down-offer" :aria-label="`Routines that ${verb}`">
        <p class="break-down-offer__head">{{ doers.length === 1 ? "A routine" : `${doers.length} routines` }} for “{{ verb }}”</p>
        <div v-for="d in doers" :key="d.id" class="break-down-offer__match">
          <div class="break-down-offer__name">{{ d.words }}</div>
          <div class="break-down-offer__from">{{ whereFrom(d) }}</div>
          <template v-if="opened === d.id">
            <ol class="break-down-offer__steps">
              <li v-for="(t, k) in d.steps" :key="k">{{ stepShown(d, t) }}</li>
            </ol>
            <p v-if="handed && d.takes.length" class="break-down-offer__with">{{ d.takes[0] }}: <strong>{{ handed }}</strong></p>
            <v-btn color="primary" variant="flat" size="small" :aria-label="`Use ${d.words}`" @click="emit('use', d.id)">Use this</v-btn>
          </template>
          <v-btn v-else size="small" variant="outlined" :aria-label="`Show the steps of ${d.words}`" @click="opened = d.id">Show steps</v-btn>
        </div>
      </section>
      <p class="break-down__hint">One step a line. “For every …:”, “In any order:” and “To …:” take the lines indented under them.</p>
      <StepsEditor ref="box" v-model="lines" class="break-down__lines" label="The smaller steps" placeholder="A smaller step" :reading="reading" :bar="false" autofocus />
      <ul class="break-down__problems" aria-label="Problems" aria-live="polite">
        <li v-for="(p, i) in problems" :key="i"><span class="break-down__problem-line">{{ lineAt(p.n) }}</span> {{ p.text }}</li>
      </ul>
      <label v-if="keepName && lines.trim()" class="break-down__keep">
        <input v-model="keepAs" type="checkbox" class="break-down__keep-box" />
        <span>Keep as how I {{ keepVerb }}<span class="break-down__keep-hint"> · a routine “{{ keepName.words }}”, offered at any “{{ keepVerb }}”</span></span>
      </label>
      <div class="break-down__bar">
        <v-btn size="small" variant="text" prepend-icon="mdi-format-indent-decrease" aria-label="Outdent" @mousedown.prevent @click="box?.shift(-1)">Out</v-btn>
        <v-btn size="small" variant="text" prepend-icon="mdi-format-indent-increase" aria-label="Indent" @mousedown.prevent @click="box?.shift(1)">In</v-btn>
        <v-spacer />
        <v-btn size="small" variant="text" @click="emit('cancel')">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!lines.trim() || blocked" aria-label="Start the first smaller step" @click="start">Start</v-btn>
      </div>
    </section>
    <VBottomSheet v-model="picking" inset>
      <v-card class="break-down-kept" flat role="dialog" aria-label="Run one of your routines">
        <div class="break-down-kept__head">
          <span class="break-down-kept__heading">Run one of your routines</span>
          <v-btn variant="text" color="primary" @click="picking = false">Close</v-btn>
        </div>
        <input v-model="findRoutine" class="break-down-kept__find" type="search" placeholder="Find a routine" aria-label="Find a routine" />
        <ul class="break-down-kept__list" aria-label="Your routines">
          <li v-for="r in keptFound" :key="r.id">
            <button type="button" class="break-down-kept__row" @click="pickRoutine(r)">{{ r.words }}</button>
          </li>
        </ul>
        <p v-if="!keptFound.length" class="break-down-kept__none">No routine by that name.</p>
      </v-card>
    </VBottomSheet>
  </Teleport>
</template>

<style scoped>
.break-down {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: calc(6px + env(safe-area-inset-top, 0)) 12px calc(8px + env(safe-area-inset-bottom, 0));
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
}
.break-down__head { display: flex; align-items: center; gap: 4px; margin-left: -8px; flex: none; }
.break-down__caption { font-size: 0.875rem; font-weight: 500; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.break-down__each { margin: 0; font-size: 0.8125rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); flex: none; }
.break-down__step { margin: 0; font-size: 1.125rem; font-weight: 500; line-height: 1.35; color: rgb(var(--v-theme-primary)); overflow-wrap: anywhere; flex: none; }
.break-down__hint { margin: 0; font-size: 0.75rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); flex: none; }
.break-down__lines { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.break-down__lines :deep(.cm-editor) { flex: 1 1 auto; min-height: 0; }
.break-down__lines :deep(.cm-scroller) { overflow: auto; }
.break-down__problems { flex: 0 0 auto; height: 3.6em; overflow-y: auto; margin: 0; padding-inline-start: 18px; font-size: 0.8125rem; line-height: 1.2; color: rgb(var(--v-theme-error)); }
.break-down__problem-line { font-weight: 500; }
.break-down__keep { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 0.875rem; flex: none; cursor: pointer; }
.break-down__keep-box { width: 20px; height: 20px; accent-color: rgb(var(--v-theme-primary)); flex: none; }
.break-down__keep-hint { color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.break-down__bar { display: flex; align-items: center; gap: 4px; flex: none; min-height: 44px; }
.break-down-offer { flex: 0 1 auto; overflow-y: auto; max-height: 55%; border: 1px solid rgb(var(--v-theme-primary)); background: rgba(var(--v-theme-primary), 0.07); border-radius: 10px; padding: 10px 12px; display: grid; gap: 8px; }
.break-down-offer__head { margin: 0; font-size: 0.8125rem; font-weight: 600; color: rgb(var(--v-theme-primary)); }
.break-down-offer__match { background: rgb(var(--v-theme-surface)); border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)); border-radius: 8px; padding: 8px 10px; display: grid; gap: 4px; justify-items: start; }
.break-down-offer__name { font-weight: 600; font-size: 0.875rem; }
.break-down-offer__from { font-size: 0.75rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.break-down-offer__steps { margin: 0; padding-inline-start: 20px; font-size: 0.8125rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.break-down-offer__with { margin: 0; font-size: 0.8125rem; }
.break-down-kept { display: grid; gap: 10px; padding: 12px 12px calc(12px + env(safe-area-inset-bottom, 0)); }
.break-down-kept__head { display: flex; align-items: center; justify-content: space-between; }
.break-down-kept__heading { font-weight: 600; }
.break-down-kept__find { min-height: 44px; padding: 8px 12px; border: 1px solid var(--ms-border); border-radius: 8px; font: inherit; color: inherit; background: transparent; }
.break-down-kept__list { display: grid; gap: 4px; max-height: 50vh; margin: 0; padding: 0; overflow-y: auto; list-style: none; }
.break-down-kept__row { width: 100%; min-height: 44px; padding: 8px 12px; border: 0; border-radius: 8px; font: inherit; color: inherit; text-align: left; background: rgba(var(--v-theme-on-surface), 0.04); cursor: pointer; }
.break-down-kept__none { margin: 0; font-size: 0.875rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
</style>
