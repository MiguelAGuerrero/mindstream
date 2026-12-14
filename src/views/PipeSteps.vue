<script setup>
// A routine run as a pipe (roadmap Revision 79), read as a thread (Revision 116): what it was given once at the
// top, what each earlier step gave below it, growing down, and the step being worked at the bottom as a place to
// write. Only that step's actions are shown, on one line: Back, ⋯ and Next (Resolve at the last step). The steps
// still to come are not listed; ⋯ can show them. This component is given the pipe as it stands (`pipeState` in
// ./pipe.js) and says what was typed, which step was passed, and when the result is to be resolved. It knows no
// tool, no thread and no store.
import { computed, nextTick, reactive, ref, watch } from "vue";
import { doesVerb, verbOf } from "../engine/verbs";
import VerbWords from "./VerbWords.vue";

const props = defineProps({
  /** `pipeState(...)`'s result when matched: { at, finished, steps, result, given }. */
  pipe: { type: Object, required: true },
  /**
   * The library's routines the open step can call: [{ id, label, about, steps }]. Listed in the step when "Use a
   * routine for this step…" is chosen from ⋯; one tap on a row starts it, and closing the list starts nothing.
   */
  routines: { type: Array, default: () => [] },
});
// `call` carries `keep: { text, words }` when Break it down's lines are to be kept as how the step's verb is done.
const emit = defineEmits(["draft", "pass", "text", "call", "open-call", "resolve"]);

// What is being typed, by step, so the cursor and a trailing space survive the trimmed round trip through the text.
const drafts = reactive({});
const focused = ref(null);
// A step passed earlier, opened again to change it.
const editing = ref(null);
// The list of library routines, open under the step; what is typed to narrow it; the steps ahead, shown from ⋯.
const picking = ref(false);
const find = ref("");
const showAhead = ref(false);
// Break it down (Revision 120's follow-up): the step's own lines, one a line, worked in a thread of their own; with
// "Keep as how I <verb>" they are also kept as a routine for the verb. Cancel, or a new step, starts nothing.
const breaking = ref(false);
const breakText = ref("");
const breakKeep = ref(false);

const total = computed(() => props.pipe.steps.length);
const current = computed(() => (editing.value ?? (props.pipe.finished ? null : props.pipe.at)));
const step = computed(() => (current.value == null ? null : props.pipe.steps[current.value] ?? null));
const ahead = computed(() => props.pipe.steps.filter((s) => s.state !== "done" && s.index !== current.value));
const given = computed(() => props.pipe.given ?? { label: "", text: "" });

watch(() => props.pipe, (pipe) => {
  for (const s of pipe?.steps ?? []) {
    if (focused.value !== s.index && (drafts[s.index] ?? "").trim() !== s.answer && editing.value !== s.index) drafts[s.index] = s.answer;
  }
  if (editing.value != null && pipe?.steps?.[editing.value]?.state !== "done") editing.value = null;
}, { immediate: true, deep: true });

// A new step: the list of routines closes, and the step comes into view, as a page fed into a typewriter.
const scrollRef = ref(null);
watch(current, () => {
  picking.value = false;
  find.value = "";
  closeBreak();
  nextTick(() => scrollRef.value?.querySelector(".pipe__now")?.scrollIntoView?.({ block: "nearest" }));
});

// A step can call out when there is something to work on: what it has written so far, else what it takes.
// A choice can only be worked through its own breakdown, which ends on the same choice.
const canCall = (s) => !!s && s.state === "open" && !s.call && (s.how || !s.options.length)
  && !!((!s.options.length && (drafts[s.index] ?? "").trim()) || s.takes.some((t) => (t.text ?? "").trim()));
const canPickRoutine = computed(() => canCall(step.value) && !step.value.options.length && props.routines.length > 0);
const canBreakDown = computed(() => canCall(step.value) && step.value.how);
const canBreakInto = computed(() => canCall(step.value) && !step.value.options.length);
const stepVerb = computed(() => (step.value ? verbOf(step.value.prompt) ?? "" : ""));
const breakLines = computed(() => breakText.value.split("\n").map((l) => l.trim()).filter(Boolean));
function openBreak() {
  picking.value = false;
  breaking.value = true;
  breakText.value = "";
  breakKeep.value = false;
}
function closeBreak() {
  breaking.value = false;
  breakText.value = "";
  breakKeep.value = false;
}
function workBreak() {
  const lines = breakLines.value;
  if (!lines.length || !step.value) return;
  const keep = breakKeep.value && stepVerb.value ? { text: lines.join("\n"), words: step.value.prompt } : null;
  emit("call", { index: step.value.index, move: null, steps: lines, ...(keep && { keep }) });
  closeBreak();
}

const fold = (s) => String(s ?? "").toLowerCase();
// Revision 120: the routines that do the step's verb ("Doubt it" and "Doubting a claim"): its verb is marked, a tap on
// it opens the list, and they are listed first.
const verbMatches = computed(() => (step.value ? props.routines.filter((r) => doesVerb(step.value.prompt, r.label)) : []));
const found = computed(() => {
  const q = fold(find.value).trim();
  if (q) return props.routines.filter((r) => fold(`${r.label} ${r.about}`).includes(q));
  const first = new Set(verbMatches.value.map((r) => r.id));
  return [...verbMatches.value, ...props.routines.filter((r) => !first.has(r.id))];
});
function openPick() {
  breaking.value = false;
  picking.value = true;
  find.value = "";
}
function togglePick() {
  picking.value = !picking.value;
  find.value = "";
}
function callRoutine(r) {
  picking.value = false;
  emit("call", { index: step.value.index, move: null, steps: r.steps });
}

function onInput(s, event) {
  drafts[s.index] = event.target.value;
  // Only the open step is saved as it is typed; a change to an earlier one counts when it is passed.
  if (s.state === "open") emit("draft", { index: s.index, answer: event.target.value });
}
// A step that is a choice: its output is the option picked, nothing is written.
function choose(s, option) {
  drafts[s.index] = option;
  if (s.state === "open") emit("draft", { index: s.index, answer: option });
}
const answerOf = (s) => (drafts[s.index] ?? "").trim();
/** Next: pass the step. At the last step, the answer is the result: pass it and resolve. */
function pass() {
  const s = step.value;
  if (!s) return;
  const answer = answerOf(s);
  if (!answer) return;
  emit("pass", { index: s.index, answer });
  editing.value = null;
  if (s.last) emit("resolve");
}
function reopen(s) {
  drafts[s.index] = s.answer;
  editing.value = s.index;
}
function cancelEdit() {
  const s = step.value;
  if (s) drafts[s.index] = s.answer;
  editing.value = null;
}
/** Back: the step before the one on screen, opened to change; from the finished pipe, its last step. */
const backTo = computed(() => {
  if (current.value == null) return props.pipe.steps[total.value - 1] ?? null;
  return current.value > 0 ? props.pipe.steps[current.value - 1] : null;
});
function back() {
  if (backTo.value) reopen(backTo.value);
}
const primaryLabel = computed(() => (step.value ? (step.value.last ? "Resolve" : "Next") : "Resolve"));
const primaryDisabled = computed(() => (step.value ? !answerOf(step.value) : !props.pipe.finished));
function primary() {
  if (step.value) pass();
  else emit("resolve");
}
</script>

<template>
  <section class="pipe" aria-label="Routine, step by step">
    <div ref="scrollRef" class="pipe__scroll">
      <blockquote v-if="given.text" class="pipe__given" :aria-label="given.label">{{ given.text }}</blockquote>

      <template v-for="s in pipe.steps" :key="s.index">
        <!-- The step being worked: the open one, or an earlier one opened again. -->
        <div v-if="s.index === current" class="pipe__now">
          <div class="pipe__count">Step {{ s.index + 1 }} of {{ total }}<template v-if="s.last"> · the result</template></div>
          <label class="pipe__op" :for="`pipe-step-${s.index}`"><VerbWords :words="s.prompt" :marked="canPickRoutine && verbMatches.length > 0" :names="verbMatches.map((r) => r.label)" @open="openPick" /></label>
          <div v-if="s.before && s.state === 'open'" class="pipe__before">
            <div class="pipe__label">Last time</div>
            <div>{{ s.before }}</div>
          </div>
          <div v-if="s.call" class="pipe__call">
            <div class="pipe__label">Being worked in a thread of its own</div>
            <div class="pipe__taken">{{ s.answer }}</div>
            <button type="button" class="pipe__btn" @click="emit('open-call', s.call)">Continue it</button>
            <div class="pipe__hint">What that thread gives becomes this step's answer.</div>
          </div>
          <div v-else-if="s.options.length" class="pipe__choices" role="radiogroup" :aria-label="s.prompt">
            <button
              v-for="o in s.options"
              :key="o"
              type="button"
              role="radio"
              class="pipe__choice"
              :class="{ 'pipe__choice--on': (drafts[s.index] ?? '').trim() === o }"
              :aria-checked="(drafts[s.index] ?? '').trim() === o"
              @click="choose(s, o)"
            >{{ o }}</button>
          </div>
          <textarea
            v-else
            :id="`pipe-step-${s.index}`"
            class="pipe__field"
            rows="4"
            placeholder="Write…"
            :value="drafts[s.index] ?? ''"
            @focus="focused = s.index"
            @blur="focused = null"
            @input="onInput(s, $event)"
          />
          <div v-if="editing === s.index && s.index < total - 1" class="pipe__hint">Changing this blanks every answer that was made from it.</div>

          <!-- Break it down: the step's own lines, worked in a thread of their own. -->
          <div v-if="breaking" class="pipe__pick pipe__break" role="group" aria-label="Break it down">
            <label class="pipe__label" for="pipe-break">Its steps, one a line</label>
            <textarea id="pipe-break" v-model="breakText" class="pipe__field" rows="4" placeholder="Read the headings&#10;Note what repeats" />
            <label v-if="stepVerb" class="pipe__keep">
              <input v-model="breakKeep" type="checkbox" />
              <span>Keep as how I {{ stepVerb }}</span>
            </label>
            <div class="pipe__pick-head">
              <button type="button" class="pipe__btn pipe__btn--quiet" @click="closeBreak">Cancel</button>
              <button type="button" class="pipe__btn" :disabled="!breakLines.length" @click="workBreak">Work through these</button>
            </div>
          </div>

          <!-- The library, listed here: a routine that is writing from start to finish. One tap starts it. -->
          <div v-if="picking" class="pipe__pick" role="group" aria-label="Routines from the library">
            <div class="pipe__pick-head">
              <input v-model="find" class="pipe__find" type="search" placeholder="Find a routine" aria-label="Find a routine" />
              <button type="button" class="pipe__btn pipe__btn--quiet" @click="togglePick">Close</button>
            </div>
            <ul class="pipe__routines">
              <li v-for="r in found" :key="r.id">
                <button type="button" class="pipe__routine" @click="callRoutine(r)">
                  <span class="pipe__routine-name">{{ r.label }}</span>
                  <span v-if="r.about" class="pipe__routine-about">{{ r.about }}</span>
                </button>
              </li>
            </ul>
            <div v-if="!found.length" class="pipe__hint">No routine by that name. Only routines that are writing from start to finish are listed.</div>
          </div>
        </div>

        <!-- A step already passed: what it gave. Tap to change it. -->
        <button
          v-else-if="s.state === 'done'"
          type="button"
          class="pipe__done"
          :class="{ 'pipe__done--result': s.last && pipe.finished }"
          :aria-label="`Change step ${s.index + 1}: ${s.name}`"
          @click="reopen(s)"
        >
          <span class="pipe__label">{{ s.name }}<span v-if="s.last && pipe.finished" class="pipe__result-tag">the result</span></span>
          <span class="pipe__answer">{{ s.answer }}</span>
        </button>
      </template>

      <!-- The steps still to come, only when asked for from ⋯: read, never answered. -->
      <ol v-if="showAhead && ahead.length" class="pipe__ahead" aria-label="Steps ahead">
        <li v-for="s in ahead" :key="s.index" class="pipe__locked">
          <span class="pipe__n">{{ s.index + 1 }}</span>
          <span class="pipe__locked-op">{{ s.prompt }}</span>
        </li>
      </ol>
    </div>

    <!-- The step's actions, and only those: Back · ⋯ · Next. -->
    <div class="pipe__bar">
      <button v-if="backTo" type="button" class="pipe__btn pipe__btn--quiet" @click="back">Back</button>
      <span class="pipe__spacer" />
      <v-menu location="top end" offset="6">
        <template #activator="{ props: menuProps }">
          <button type="button" class="pipe__btn pipe__btn--quiet pipe__more" aria-label="More for this step" title="More" v-bind="menuProps">
            <v-icon icon="mdi-dots-horizontal" size="20" />
          </button>
        </template>
        <v-list density="compact" min-width="230">
          <v-list-item v-if="canPickRoutine" title="Use a routine for this step…" @click="togglePick" />
          <v-list-item v-if="canBreakInto" title="Break it down…" subtitle="Write its steps" @click="openBreak" />
          <v-list-item
            v-if="canBreakDown"
            title="Work it step by step"
            subtitle="The practice behind this step"
            @click="emit('call', { index: step.index, own: true })"
          />
          <v-list-item v-if="ahead.length" :title="showAhead ? 'Hide the steps ahead' : 'Show the steps ahead'" @click="showAhead = !showAhead" />
          <v-list-item title="Write it as text" @click="emit('text')" />
        </v-list>
      </v-menu>
      <button v-if="editing != null" type="button" class="pipe__btn pipe__btn--quiet" @click="cancelEdit">Cancel</button>
      <button
        v-if="!step?.call"
        type="button"
        class="pipe__btn pipe__btn--primary"
        :disabled="primaryDisabled"
        @click="primary"
      >{{ primaryLabel }}</button>
    </div>
  </section>
</template>

<style scoped>
.pipe {
  display: flex;
  flex-direction: column;
  min-height: 0;
  font-size: 1rem;
  line-height: 1.5;
  box-sizing: border-box;
}

/* The thread scrolls in its own box: the step's actions stay on the screen however long it grows. */
.pipe__scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 20px 12px;
}

.pipe__scroll > * {
  flex: none;
}

.pipe__given {
  margin: 0;
  padding-inline-start: 10px;
  border-inline-start: 2px solid rgba(var(--v-theme-warning), 0.7);
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* An earlier step: what it gave, under its name. Tap to change it. */
.pipe__done {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  min-height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.pipe__label {
  display: block;
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.pipe__answer {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.pipe__done--result {
  padding: 10px 12px;
  border: 1px solid rgb(var(--v-theme-primary));
  border-radius: 8px;
}

.pipe__result-tag {
  margin-inline-start: 8px;
  color: rgb(var(--v-theme-primary));
}

/* The step being worked: a dashed rule above it, its question, and room to write. No box around it. */
.pipe__now {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 14px;
  border-top: 1px dashed rgba(var(--v-border-color), var(--v-border-opacity));
}

.pipe__now:first-child,
.pipe__given + .pipe__now {
  padding-top: 0;
  border-top: 0;
}

.pipe__count {
  font-size: 0.8rem;
  color: rgb(var(--v-theme-primary));
}

.pipe__op {
  font-size: 1.05rem;
  font-weight: 600;
}

.pipe__field {
  width: 100%;
  min-height: 7.5em;
  box-sizing: border-box;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  resize: none;
  field-sizing: content;
}

.pipe__field:focus,
.pipe__field:focus-visible {
  outline: none;
}

.pipe__field::placeholder {
  color: rgba(var(--v-theme-on-surface), var(--v-disabled-opacity));
}

.pipe__hint {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.pipe__before {
  padding: 8px 12px;
  border: var(--ms-border);
  border-style: dashed;
  border-radius: 8px;
  font-size: 0.875rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.pipe__taken {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.pipe__call {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.pipe__choices {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pipe__choice {
  min-height: 44px;
  padding: 8px 12px;
  border: var(--ms-border);
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

/* The option picked: outlined and in the accent, never filled. */
.pipe__choice--on {
  border: 1px solid rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-primary));
  font-weight: 500;
}

.pipe__pick {
  display: grid;
  gap: 8px;
  padding: 8px;
  border: var(--ms-border);
  border-radius: 8px;
}

.pipe__pick-head {
  display: flex;
  gap: 8px;
  align-items: center;
}

.pipe__break .pipe__pick-head {
  justify-content: flex-end;
}

.pipe__keep {
  display: flex;
  gap: 8px;
  align-items: center;
  min-height: 44px;
  font-size: 0.875rem;
}

.pipe__keep input {
  width: 20px;
  height: 20px;
}

.pipe__find {
  flex: 1;
  min-width: 0;
  min-height: 44px;
  padding: 8px 12px;
  border: var(--ms-border);
  border-radius: 8px;
  font: inherit;
  color: inherit;
  background: transparent;
}

.pipe__routines {
  display: grid;
  gap: 4px;
  max-height: 46vh;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.pipe__routine {
  display: grid;
  gap: 2px;
  width: 100%;
  min-height: 44px;
  padding: 8px 12px;
  border: 0;
  border-radius: 8px;
  font: inherit;
  color: inherit;
  text-align: left;
  background: rgba(var(--v-theme-on-surface), 0.04);
  cursor: pointer;
}

.pipe__routine-about {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

/* The steps ahead, when asked for: numbered, dimmed, not answerable. */
.pipe__ahead {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 10px 0 0;
  border-top: 1px dashed rgba(var(--v-border-color), var(--v-border-opacity));
  list-style: none;
}

.pipe__locked {
  display: flex;
  gap: 10px;
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.pipe__n {
  flex: none;
  width: 20px;
  font-size: 0.75rem;
}

.pipe__locked-op {
  flex: 1;
  min-width: 0;
}

/* One line of actions for the step on screen. */
.pipe__bar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-top: var(--ms-border);
}

.pipe__spacer {
  flex: 1;
}

.pipe__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  padding: 0 14px;
  border: var(--ms-border);
  border-radius: 8px;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
}

.pipe__btn--quiet {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.pipe__more {
  min-width: 40px;
  padding: 0;
  border-color: transparent;
}

.pipe__btn--primary {
  border-color: rgb(var(--v-theme-primary));
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}

.pipe__btn:disabled {
  border-color: rgba(var(--v-border-color), var(--v-border-opacity));
  background: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-disabled-opacity));
  cursor: default;
}
</style>
