<script setup>
// The step the run is on, written in its document (Revision 109, Miguel: "there's no special input field"). At its
// place in the document: where it is, the prompt, and what is typed as document text, with how it is read under it
// and a slim Back · Next · ⋯ line. Enter goes on where going on needs nothing but writing, Backspace in an empty
// first field goes back (src/focus/model/flow.js); at the run's last step Next opens the review. What this form does
// not hold (Break down, a part to pick, a request to another tool) is the card's: the page shows the card for those.
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { goesOn, isListField, itemsOf, keyAt, readingOf } from "../model/flow.js";
import { say } from "../../runbook/editorWords";
import { readNotation } from "../../runbook/notation";
import { linesHaveShape } from "../../runbook/fromSteps";
import LinesEditor from "../../workflows/components/LinesEditor.vue";

const props = defineProps({
  /** The card (runViews.runCard). */
  card: { type: Object, required: true },
  canAsk: { type: Boolean, default: false },
  /** Write straight through (Revision 111): Enter goes on, Backspace in an empty answer goes back. */
  flow: { type: Boolean, default: false },
  /** Break down is open (Revision 112): the smaller steps are written here, in the lines editor, at the step. */
  decomposing: { type: Boolean, default: false },
  /** The person's kept routines a line can run (Revision 107). */
  kept: { type: Array, default: () => [] },
  /** Put the caret in the first field when shown (after a move made here, never on opening the page). */
  autofocus: { type: Boolean, default: false },
});
const emit = defineEmits(["type", "next", "back", "review", "choose", "decompose", "ask", "pause", "card", "step-in", "step-out", "flow", "decompose-submit", "decompose-cancel"]);

const c = computed(() => props.card);
/** A decision's own field is its choices. */
const fields = computed(() => c.value.fields.filter((f) => !(c.value.decision?.options.length && f.name === c.value.decision.name)));
const drafts = reactive(Object.fromEntries(c.value.fields.map((f) => [f.name, isListField(f) && f.items?.length ? f.items.join("\n") : f.text ?? ""])));
const boxes = ref([]);

// Where Enter would go on (shown as ↵ on Next): only with write straight through on.
const on = computed(() => (props.flow ? goesOn(c.value) : "none"));
const nextLabel = computed(() =>
  c.value.returned ? `Done with ${c.value.shown || c.value.step.words}` : c.value.next === "done" ? "Review" : c.value.next === "itsHappened" ? "It’s happened" : c.value.next === "take" ? `${c.value.choose?.take?.resume ? "Resume" : "Start"} ${c.value.choose?.take?.words ?? "part"}` : "Next",
);
const where = computed(() => (c.value.each ? `${c.value.each.name} ${c.value.each.n} of ${c.value.each.of}` : ""));
const hint = (f) => readingOf(f, drafts[f.name]);
const plainStep = computed(() => c.value.step.kind === "step" && !!c.value.step.itemId);

function fit(el) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}
function input(f, e) {
  drafts[f.name] = e.target.value;
  fit(e.target);
  if (isListField(f)) emit("type", { name: f.name, text: "", items: itemsOf(e.target.value) });
  else emit("type", { name: f.name, text: e.target.value });
}
function next() {
  if (c.value.next === "done" && !c.value.returned) emit("review");
  else emit("next");
}
function keydown(f, i, e) {
  const el = e.target;
  const did = keyAt(c.value, {
    flow: props.flow,
    key: e.key,
    shift: e.shiftKey,
    repeat: e.repeat,
    composing: e.isComposing || e.keyCode === 229,
    field: f,
    index: i,
    count: fields.value.length,
    text: el.value,
    atStart: el.selectionStart === 0 && el.selectionEnd === 0,
    atEnd: el.selectionStart === el.value.length,
  });
  if (did === "type") return;
  e.preventDefault();
  if (did === "field") boxes.value[i + 1]?.focus();
  else if (did === "back") emit("back");
  else if (did === "next" || did === "review") {
    // An empty last line ended the list: it is not kept.
    if (isListField(f) && /\n[ \t]*$/.test(el.value)) {
      drafts[f.name] = el.value.replace(/\s+$/, "");
      emit("type", { name: f.name, text: "", items: itemsOf(drafts[f.name]) });
    }
    next();
  }
}

// Break down, in place (Revision 112): the smaller steps written as lines (Revision 100's notation, Revision 107's
// "To …:" blocks), read with the values the run already has; Start breaks the step down as the card's Break down does.
const lines = ref("");
const linesBox = ref(null);
const known = computed(() => [...new Set([...c.value.values.map((v) => v.name), ...c.value.fields.map((f) => f.name)])]);
const reading = computed(() => ({ known: known.value, routines: props.kept, inline: true }));
const read = computed(() => readNotation(lines.value, reading.value));
const problems = computed(() => (linesHaveShape(read.value) ? read.value.problems : []));
const blocked = computed(() => linesHaveShape(read.value) && read.value.blocking);
const lineAt = (n) => lines.value.split("\n")[n]?.trim() ?? "";
function startParts() {
  if (!lines.value.trim() || blocked.value) return;
  emit("decompose-submit", { text: lines.value, known: known.value });
}

// The editor is the screen's height under the step's prompt, so the step is brought to the top when it opens; Start,
// Cancel, Out and In stay where they are however many lines are written or problems shown.
const root = ref(null);
const parts = ref(null);
const partsHeight = ref(0);
// The room under the prompt once the step is at the top: to the bottom of what is seen (the visual viewport, so an
// on-screen keyboard is allowed for), less a small gap. Measured, as the page scrolls inside its own frame under a header.
function fitParts() {
  const el = parts.value;
  if (!el || typeof window === "undefined") return;
  const seen = window.visualViewport ? window.visualViewport.offsetTop + window.visualViewport.height : window.innerHeight;
  partsHeight.value = Math.max(260, Math.floor(seen - el.getBoundingClientRect().top - 8));
}
// After the editor has taken the focus (which scrolls the caret into view), in one move.
function bringUp() {
  const up = () => { root.value?.scrollIntoView?.({ block: "start" }); fitParts(); };
  if (typeof requestAnimationFrame === "undefined") return up();
  requestAnimationFrame(() => requestAnimationFrame(up));
}
const refit = () => { if (props.decomposing) fitParts(); };
onMounted(() => window.visualViewport?.addEventListener("resize", refit));
onBeforeUnmount(() => window.visualViewport?.removeEventListener("resize", refit));
watch(() => props.decomposing, (on) => { if (on) nextTick(bringUp); });

onMounted(() => {
  if (props.decomposing) nextTick(bringUp);
  for (const el of boxes.value) fit(el);
  if (!props.autofocus) return;
  nextTick(() => {
    const el = boxes.value[0];
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  });
});
</script>

<template>
  <section ref="root" class="inline-step" aria-label="The step you are on">
    <p v-if="where" class="inline-step__where">{{ where }}</p>
    <p class="inline-step__prompt">{{ c.shown }}</p>
    <p v-if="c.reason" class="inline-step__where">Was waiting on: {{ c.reason }}</p>

    <div v-if="decomposing" ref="parts" class="inline-step__parts" :style="partsHeight ? { height: `${partsHeight}px` } : null" role="group" aria-label="Smaller steps">
      <span class="inline-step__label">Break it down: one step a line. “For every …:” and “To …:” take the lines indented under them.</span>
      <LinesEditor ref="linesBox" v-model="lines" class="inline-step__lines" label="The smaller steps" placeholder="Find a passage that answers it: {passage}&#10;Say my {answer}" :reading="reading" autofocus />
      <ul class="inline-step__problems" aria-live="polite">
        <li v-for="(p, i) in problems" :key="i"><span class="inline-step__problem-line">{{ lineAt(p.n) }}</span> {{ p.text }}</li>
      </ul>
      <div class="inline-step__line inline-step__parts-bar">
        <v-btn size="small" variant="text" prepend-icon="mdi-format-indent-decrease" aria-label="Outdent" @mousedown.prevent @click="linesBox?.shift(-1)">Out</v-btn>
        <v-btn size="small" variant="text" prepend-icon="mdi-format-indent-increase" aria-label="Indent" @mousedown.prevent @click="linesBox?.shift(1)">In</v-btn>
        <v-spacer />
        <v-btn size="small" variant="text" @click="emit('decompose-cancel')">Cancel</v-btn>
        <v-btn size="small" color="primary" variant="flat" :disabled="!lines.trim() || blocked" aria-label="Start the first smaller step" @click="startParts">Start</v-btn>
      </div>
    </div>

    <template v-else>
    <div v-for="(f, i) in fields" :key="f.name" class="inline-step__field">
      <span v-if="fields.length > 1 || !f.gives" class="inline-step__label">{{ say(f.name) }}{{ f.gives ? "" : " (asked)" }}</span>
      <textarea
        :ref="(el) => (boxes[i] = el)"
        class="inline-step__write"
        :class="{ 'inline-step__write--list': isListField(f) }"
        :value="drafts[f.name]"
        :aria-label="f.name"
        :placeholder="isListField(f) ? 'One a line' : 'Write here'"
        :enterkeyhint="!flow || isListField(f) ? 'enter' : i < fields.length - 1 || on !== 'none' ? 'next' : 'enter'"
        rows="1"
        spellcheck="true"
        @input="input(f, $event)"
        @keydown="keydown(f, i, $event)"
      />
      <span v-if="hint(f)" class="inline-step__hint">{{ hint(f) }}</span>
    </div>

    <div v-if="c.decision?.options.length" class="inline-step__options" role="group" aria-label="Choose to go on">
      <button v-for="o in c.decision.options" :key="o" type="button" class="inline-step__option" @click="emit('choose', o)">{{ o }}</button>
    </div>

    <div class="inline-step__line" role="group" aria-label="Moves">
      <v-btn v-if="c.canBack" size="small" variant="text" @click="emit('back')">Back</v-btn>
      <v-spacer />
      <v-btn
        v-if="!c.decision?.options.length"
        class="inline-step__next"
        color="primary"
        variant="flat"
        size="small"
        :disabled="c.next === 'edge'"
        :title="on !== 'none' ? 'Enter goes on' : ''"
        @click="next"
      >
        {{ nextLabel }}<span v-if="on !== 'none'" class="inline-step__enter" aria-hidden="true">↵</span>
      </v-btn>
      <v-menu location="bottom end" offset="4">
        <template #activator="{ props: moreProps }">
          <v-btn icon="mdi-dots-horizontal" size="small" variant="text" aria-label="More for this step" title="More" v-bind="moreProps" />
        </template>
        <v-list density="compact" min-width="220">
          <v-list-item v-if="c.canDecompose" title="Break down" @click="emit('decompose')" />
          <v-list-item v-if="c.moves.stepIn" title="Step in" @click="emit('step-in')" />
          <v-list-item v-if="c.moves.stepOut" :title="`Finish ${c.moves.stepOut.name}`" @click="emit('step-out')" />
          <v-list-item v-if="canAsk && plainStep" title="Ask another tool…" @click="emit('ask')" />
          <v-list-item title="Pause" @click="emit('pause')" />
          <v-list-item title="Open as a card" @click="emit('card')" />
          <v-list-item :title="flow ? 'Stop writing straight through' : 'Write straight through'" :subtitle="flow ? 'Enter goes on' : 'Enter makes a new line'" @click="emit('flow', !flow)" />
        </v-list>
      </v-menu>
    </div>
    </template>
  </section>
</template>

<style scoped>
.inline-step {
  min-width: 0;
  padding: 2px 0 4px;
}
.inline-step__where,
.inline-step__label,
.inline-step__hint {
  display: block;
  margin: 0;
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.inline-step__prompt {
  margin: 2px 0 0;
  font-size: 0.9375rem;
  font-weight: 500;
  color: rgb(var(--v-theme-primary));
  overflow-wrap: anywhere;
}
.inline-step__field { margin-top: 4px; min-width: 0; }
/* Written as document text: no box, no border; the caret is the only sign it can be typed in. */
.inline-step__write {
  display: block;
  width: 100%;
  box-sizing: border-box;
  margin: 0;
  padding: 2px 0;
  border: 0;
  outline: none;
  resize: none;
  overflow: hidden;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 1rem;
  line-height: 1.45;
  caret-color: rgb(var(--v-theme-primary));
}
.inline-step__write::placeholder { color: rgba(var(--v-theme-on-surface), 0.38); }
.inline-step__options { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.inline-step__option {
  min-height: 40px;
  padding: 6px 14px;
  border: 1px solid rgba(var(--v-theme-primary), 0.5);
  border-radius: 20px;
  background: transparent;
  color: rgb(var(--v-theme-primary));
  font: inherit;
  font-size: 0.9375rem;
  cursor: pointer;
}
.inline-step__line {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 6px;
}
/* Under the prompt, the rest of the screen (measured in fitParts(); this is before it is): the editor takes what is left,
   problems a set strip, the buttons a set line at the bottom, so nothing moves as lines are written. */
.inline-step { scroll-margin-top: 72px; }
.inline-step__parts { margin-top: 6px; display: flex; flex-direction: column; gap: 6px; min-width: 0; height: calc(100dvh - 160px); min-height: 260px; }
.inline-step__lines { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.inline-step__lines :deep(.cm-editor) { flex: 1 1 auto; min-height: 0; }
.inline-step__lines :deep(.cm-scroller) { overflow: auto; }
.inline-step__problems { flex: 0 0 auto; height: 3.6em; overflow-y: auto; margin: 0; padding-inline-start: 18px; font-size: 0.8125rem; line-height: 1.2; color: rgb(var(--v-theme-error)); }
.inline-step__parts-bar { flex: 0 0 auto; margin-top: 0; }
.inline-step__problem-line { font-weight: 500; }
.inline-step__enter { margin-left: 6px; opacity: 0.8; }
</style>
