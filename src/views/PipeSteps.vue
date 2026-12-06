<script setup>
// A routine run as a pipe (roadmap Revision 79): one step open at a time, each
// working on what an earlier one gave. This component is given the pipe as it
// stands (`pipeState` in ./pipe.js) and says what was typed and which step was
// passed. It knows no tool, no thread and no store.
import { computed, reactive, ref, watch } from "vue";

const props = defineProps({
  /** `pipeState(...)`'s result when matched: { at, finished, steps, result }. */
  pipe: { type: Object, required: true },
  /** Routines the open step can call to do its work: [{ id, label }]. A plain thread is always offered. */
  calls: { type: Array, default: () => [] },
  /**
   * The library's routines the open step can call: [{ id, label, about, steps }]. Listed in the step itself when
   * "A routine…" is tapped; one tap on a row starts it, and closing the list starts nothing.
   */
  routines: { type: Array, default: () => [] },
});
const emit = defineEmits(["draft", "pass", "text", "call", "open-call"]);
// A step can call out when there is something to work on: what it has written so far, else what it takes.
// A choice can only be worked through its own breakdown, which ends on the same choice.
const canCall = (step) => step.state === "open" && !step.call && (step.how || !step.options.length)
  && !!((!step.options.length && (drafts[step.index] ?? "").trim()) || step.takes.some((t) => (t.text ?? "").trim()));

// The list of library routines, open under one step at a time, and what is typed to narrow it.
const picking = ref(null);
const find = ref("");
const fold = (s) => String(s ?? "").toLowerCase();
const found = computed(() => {
  const q = fold(find.value).trim();
  return q ? props.routines.filter((r) => fold(`${r.label} ${r.about}`).includes(q)) : props.routines;
});
function togglePick(step) {
  picking.value = picking.value === step.index ? null : step.index;
  find.value = "";
}
function callRoutine(step, r) {
  picking.value = null;
  emit("call", { index: step.index, move: null, steps: r.steps });
}

// A step passed earlier, opened again to change it; a locked step being read ahead.
const editing = ref(null);
const peeking = ref(null);
// What is being typed, by step, so the cursor and a trailing space survive the trimmed round trip through the text.
const drafts = reactive({});
const focused = ref(null);

const total = computed(() => props.pipe.steps.length);
const current = computed(() => (editing.value ?? props.pipe.at));

watch(() => props.pipe, (pipe) => {
  for (const step of pipe?.steps ?? []) {
    if (focused.value !== step.index && (drafts[step.index] ?? "").trim() !== step.answer && editing.value !== step.index) drafts[step.index] = step.answer;
  }
  if (editing.value != null && pipe?.steps?.[editing.value]?.state !== "done") editing.value = null;
  if (picking.value != null && pipe?.steps?.[picking.value]?.state !== "open") picking.value = null;
}, { immediate: true, deep: true });

function onInput(step, event) {
  drafts[step.index] = event.target.value;
  // Only the open step is saved as it is typed; a change to an earlier one counts when it is passed.
  if (step.state === "open") emit("draft", { index: step.index, answer: event.target.value });
}
// A step that is a choice: its output is the option picked, nothing is written.
function choose(step, option) {
  drafts[step.index] = option;
  if (step.state === "open") emit("draft", { index: step.index, answer: option });
}
function pass(step) {
  const answer = (drafts[step.index] ?? "").trim();
  if (!answer) return;
  emit("pass", { index: step.index, answer });
  editing.value = null;
  peeking.value = null;
}
function reopen(step) {
  drafts[step.index] = step.answer;
  editing.value = step.index;
  peeking.value = null;
}
function cancelEdit(step) {
  drafts[step.index] = step.answer;
  editing.value = null;
}
const takesLine = (step) => step.takes.map((t) => t.label).join(", and ");
</script>

<template>
  <section class="pipe" aria-label="Routine, step by step">
    <div class="pipe__top">
      <span class="pipe__count">{{ pipe.finished && editing == null ? `All ${total} steps done` : `Step ${current + 1} of ${total}` }}</span>
      <button type="button" class="pipe__text" @click="emit('text')">Text</button>
    </div>

    <template v-for="step in pipe.steps" :key="step.index">
      <!-- The step being worked: the open one, or an earlier one opened again. -->
      <div v-if="step.index === current && (step.state === 'open' || editing === step.index)" class="pipe__now">
        <div v-for="(t, i) in step.takes" :key="i" class="pipe__takes">
          <div class="pipe__label">{{ t.label }}</div>
          <div class="pipe__taken">{{ t.text }}</div>
        </div>
        <div v-if="step.takes.length" class="pipe__arrow" aria-hidden="true">↓</div>
        <label class="pipe__op" :for="`pipe-step-${step.index}`">
          {{ step.prompt }}
          <span v-if="step.last" class="pipe__result-tag">the result</span>
        </label>
        <div v-if="step.before && step.state === 'open'" class="pipe__before">
          <div class="pipe__label">Last time</div>
          <div>{{ step.before }}</div>
        </div>
        <div v-if="step.call" class="pipe__call">
          <div class="pipe__label">Being worked in a thread of its own</div>
          <div class="pipe__taken">{{ step.answer }}</div>
          <button type="button" class="pipe__btn" @click="emit('open-call', step.call)">Continue it</button>
          <div class="pipe__hint">What that thread gives becomes this step's answer.</div>
        </div>
        <div v-else-if="step.options.length" class="pipe__choices" role="radiogroup" :aria-label="step.prompt">
          <button
            v-for="o in step.options"
            :key="o"
            type="button"
            role="radio"
            class="pipe__choice"
            :class="{ 'pipe__choice--on': (drafts[step.index] ?? '').trim() === o }"
            :aria-checked="(drafts[step.index] ?? '').trim() === o"
            @click="choose(step, o)"
          >{{ o }}</button>
        </div>
        <textarea
          v-else
          :id="`pipe-step-${step.index}`"
          class="pipe__field"
          rows="3"
          :value="drafts[step.index] ?? ''"
          @focus="focused = step.index"
          @blur="focused = null"
          @input="onInput(step, $event)"
        />
        <div v-if="editing === step.index && step.index < total - 1" class="pipe__hint">Changing this blanks every answer that was made from it.</div>
        <div v-if="canCall(step)" class="pipe__calls" role="group" aria-label="Work this step through a routine">
          <span class="pipe__label">Or work this step through</span>
          <div class="pipe__call-choices">
            <!-- The step's own breakdown: the practice behind it, one step at a time. Never required. -->
            <button
              v-if="step.how"
              type="button"
              class="pipe__btn pipe__btn--quiet"
              title="The practice behind this step, one step at a time. What it gives becomes this step's answer."
              @click="emit('call', { index: step.index, own: true })"
            >Step by step</button>
            <template v-if="!step.options.length">
            <button v-for="c in calls" :key="c.id" type="button" class="pipe__btn pipe__btn--quiet" @click="emit('call', { index: step.index, move: c.id })">{{ c.label }}</button>
            <button
              v-if="routines.length"
              type="button"
              class="pipe__btn pipe__btn--quiet"
              :aria-expanded="picking === step.index"
              @click="togglePick(step)"
            >A routine…</button>
            <button type="button" class="pipe__btn pipe__btn--quiet" @click="emit('call', { index: step.index, move: null })">A thread</button>
            </template>
          </div>
          <!-- The library, listed here: a routine that is writing from start to finish. One tap starts it. -->
          <div v-if="picking === step.index" class="pipe__pick" role="group" aria-label="Routines from the library">
            <div class="pipe__pick-head">
              <input
                v-model="find"
                class="pipe__find"
                type="search"
                placeholder="Find a routine"
                aria-label="Find a routine"
              />
              <button type="button" class="pipe__btn pipe__btn--quiet" @click="togglePick(step)">Close</button>
            </div>
            <ul class="pipe__routines">
              <li v-for="r in found" :key="r.id">
                <button type="button" class="pipe__routine" @click="callRoutine(step, r)">
                  <span class="pipe__routine-name">{{ r.label }}</span>
                  <span v-if="r.about" class="pipe__routine-about">{{ r.about }}</span>
                </button>
              </li>
            </ul>
            <div v-if="!found.length" class="pipe__hint">No routine by that name. Only routines that are writing from start to finish are listed.</div>
          </div>
        </div>
        <div v-if="!step.call" class="pipe__actions">
          <button v-if="editing === step.index" type="button" class="pipe__btn pipe__btn--quiet" @click="cancelEdit(step)">Cancel</button>
          <button type="button" class="pipe__btn" :disabled="!(drafts[step.index] ?? '').trim()" @click="pass(step)">{{ step.last ? "Finish" : "Next" }}</button>
        </div>
      </div>

      <!-- A step already passed: what it gave. Tap to change it. -->
      <button
        v-else-if="step.state === 'done'"
        type="button"
        class="pipe__done"
        :class="{ 'pipe__done--result': step.last && pipe.finished }"
        :aria-label="`Change step ${step.index + 1}: ${step.name}`"
        @click="reopen(step)"
      >
        <span class="pipe__n">{{ step.index + 1 }}</span>
        <span class="pipe__done-body">
          <span class="pipe__label">{{ step.name }}<span v-if="step.last && pipe.finished" class="pipe__result-tag">the result</span></span>
          <span class="pipe__answer">{{ step.answer }}</span>
        </span>
      </button>

      <!-- A step not yet reached: it can be read, never answered. -->
      <div v-else class="pipe__locked" :class="{ 'pipe__locked--open': peeking === step.index }">
        <button
          type="button"
          class="pipe__locked-row"
          :aria-expanded="peeking === step.index"
          :aria-label="`Look ahead at step ${step.index + 1}: ${step.prompt}`"
          @click="peeking = peeking === step.index ? null : step.index"
        >
          <span class="pipe__n">{{ step.index + 1 }}</span>
          <span class="pipe__locked-op">{{ step.prompt }}</span>
          <v-icon icon="mdi-lock-outline" size="16" />
        </button>
        <div v-if="peeking === step.index" class="pipe__peek">
          <div v-if="step.takes.length">Will take: {{ takesLine(step) }}</div>
          <div>Finish step {{ pipe.at + 1 }} to work on this.</div>
        </div>
      </div>
    </template>
    <p v-if="!pipe.finished" class="pipe__foot">The last step's answer is what goes back to the passage. Resolve is there once it is given.</p>
  </section>
</template>

<style scoped>
.pipe {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  font-size: 1rem;
  line-height: 1.5;
  /* Scrolls in its own box: a long pipe never pushes the thread's controls off the screen. */
  overflow-y: auto;
  box-sizing: border-box;
}

.pipe > * {
  flex: none;
}

.pipe__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pipe__count {
  font-size: 0.875rem;
  font-weight: 500;
  color: rgb(var(--v-theme-primary));
}

.pipe__text,
.pipe__btn {
  min-height: 40px;
  padding: 0 16px;
  border: var(--ms-border);
  border-radius: 20px;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
}

.pipe__text,
.pipe__btn--quiet {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font-weight: 400;
}

.pipe__btn:disabled {
  color: rgba(var(--v-theme-on-surface), var(--v-disabled-opacity));
  cursor: default;
}

.pipe__now {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 1px solid rgb(var(--v-theme-primary));
  border-radius: 12px;
}

.pipe__takes {
  padding-inline-start: 12px;
  border-inline-start: 3px solid rgb(var(--v-theme-primary));
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.pipe__label {
  display: block;
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.pipe__arrow {
  align-self: center;
  line-height: 1;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.pipe__op {
  font-weight: 500;
}

.pipe__result-tag {
  margin-inline-start: 8px;
  font-size: 0.75rem;
  font-weight: 400;
  color: rgb(var(--v-theme-primary));
}

.pipe__hint,
.pipe__peek {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.pipe__before {
  padding: 8px 12px;
  border: var(--ms-border);
  border-style: dashed;
  border-radius: 10px;
  font-size: 0.875rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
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
  border-radius: 10px;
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

.pipe__field {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border: var(--ms-border);
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  resize: vertical;
}

.pipe__field:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 1px;
}

.pipe__calls,
.pipe__call {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pipe__call-choices {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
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

.pipe__foot {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.pipe__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.pipe__done,
.pipe__locked-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  width: 100%;
  min-height: 40px;
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.pipe__n {
  flex: none;
  width: 20px;
  font-size: 0.75rem;
  font-weight: 500;
  color: rgb(var(--v-theme-primary));
}

.pipe__done-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.pipe__answer {
  font-size: 0.875rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.pipe__done--result {
  padding: 10px 12px;
  border: 1px solid rgb(var(--v-theme-primary));
  border-radius: 12px;
}

.pipe__done--result .pipe__answer {
  font-size: 1rem;
}

.pipe__locked-row {
  align-items: center;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.pipe__locked-row .pipe__n {
  color: inherit;
}

.pipe__locked-op {
  flex: 1;
  min-width: 0;
  font-size: 0.875rem;
}

.pipe__locked--open {
  padding: 0 12px 10px;
  border: var(--ms-border);
  border-radius: 12px;
}

.pipe__peek {
  padding-inline-start: 30px;
}
</style>
