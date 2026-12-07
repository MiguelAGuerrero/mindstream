<script setup>
// The run card (slice 3): Focus's card, now showing the step the run is on and
// only that step. The filled button is Next (Done when that press ends the
// run; "It's happened" on a wait; "Done with <step>" back on a step broken
// down after its last smaller step, Revision 103). Beside it, the moves: Back, Step in, Step
// out, Decompose (break this step into smaller ones), and Pause (Park) with an
// optional note. A step that gives a value has its field; a decision its
// choices. End (×) ends the whole run where it stands.
//
// Slice 4: the step's words show the values it reads in place; a values row
// lists what the run has been given; inside a For each, the item this round is
// on; a step that gives a list a For each goes over has a list editor; on an In
// any order block, its parts to choose from; on a wait, since when.
//
// Slice 5: a step can Ask another tool (the run waits on it: a chip per
// request, which opens the item that answers it, × stops waiting), and keep
// words or a link of its own (Give). What came back is shown on the step that
// asked, as content: the words in full and the link (only an http(s) address
// opens; anything else is words). What other steps were given is in the values
// row. A run another tool asked for has one tap back to it.
import { computed, ref, watch, nextTick } from "vue";
import { VBottomSheet } from "vuetify/components";
import ListField from "./ListField.vue";
import { readNotation } from "../../runbook/notation";
import { linesHaveShape } from "../../runbook/fromSteps";

const props = defineProps({
  /** The card (runViews.runCard): the engine's runnerView plus Focus's own lines. */
  card: { type: Object, required: true },
  expanded: { type: Boolean, default: false },
  /** The requests the run waits on: { id, tool, words, here } (here: sent from this step). */
  asks: { type: Array, default: () => [] },
  /** What the run's steps were given (runViews.givenList). */
  given: { type: Array, default: () => [] },
  /** The tool that asked for this run ("" when none): one tap back to it. */
  backTo: { type: String, default: "" },
  /** Whether another tool can be asked from a step. */
  canAsk: { type: Boolean, default: false },
  /** Decompose is open in the card (Revision 56): its smaller steps are typed under the step. */
  decomposing: { type: Boolean, default: false },
  /** Shown inside the run's outline (Revision 60): the outline names the levels, so no trail here. */
  inline: { type: Boolean, default: false },
  /** The person's kept routines a line can run (Revision 107): [{ id, words, takes, gives }]. */
  kept: { type: Array, default: () => [] },
  /** Where else steps can come from while decomposing: { pick, think }. */
  stepSources: { type: Object, default: () => ({ pick: false, think: false }) },
});

const emit = defineEmits([
  "next",
  "back",
  "step-in",
  "step-out",
  "decompose",
  "pause",
  "end",
  "send",
  "toggle-expand",
  "dismiss-reason",
  "open-ask",
  "stop-ask",
  "ask",
  "give",
  "remove-given",
  "back-to-asker",
  "type",
  "choose",
  "take-part",
  "decompose-submit",
  "decompose-cancel",
  "decompose-source",
]);

const c = computed(() => props.card);
// Revision 103: back on a step broken down after its last smaller step, the press closes that step: "Done with <step>".
const nextLabel = computed(() =>
  c.value.returned ? `Done with ${c.value.shown || c.value.step.words}` : c.value.next === "done" ? "Done" : c.value.next === "itsHappened" ? "It’s happened" : c.value.next === "take" ? `${c.value.choose?.take?.resume ? "Resume" : "Start"} ${c.value.choose?.take?.words ?? "part"}` : "Next",
);
const nextIcon = computed(() => (c.value.next === "done" || c.value.returned ? "mdi-check" : "mdi-arrow-right"));
/** The fields under the step: a decision's own field is its choices (or a free answer). */
const fields = computed(() => c.value.fields.filter((f) => !(c.value.decision?.options.length && f.name === c.value.decision.name)));
const values = computed(() => c.value.values.filter((v) => !v.each && !c.value.fields.some((f) => f.name === v.name)));
/** What this step was given (shown as content), and what other steps were (in the values row). */
const givenHere = computed(() => props.given.filter((g) => g.here));
const givenElsewhere = computed(() => props.given.filter((g) => !g.here && !g.question));
const plainStep = computed(() => c.value.step.kind === "step" && !!c.value.step.itemId && !c.value.choose);
const PART_STATE = { here: "you are here", down: "put down", waiting: "waiting", new: "not started", finished: "done", stopped: "stopped" };
const openPart = (p) => p.state !== "finished" && p.state !== "stopped";

// Decompose in the card: each line typed becomes one of this step's own steps. The lines are read as a routine
// (Revision 100's lines): "For every test:" goes through the run's tests, or a list a line above writes ({tests}), and
// the lines after it are indented under it until an empty Enter or Outdent steps back out.
const parts = ref([]); // { text, level }
const draft = ref("");
const level = ref(0);
const partField = ref(null);
watch(() => props.decomposing, (on) => {
  parts.value = [];
  draft.value = "";
  level.value = 0;
  if (on) nextTick(() => partField.value?.focus());
});
/** What the run already has where this step stands: a line may use it, or go through it. */
const known = computed(() => [...new Set([...c.value.values.map((v) => v.name), ...c.value.fields.map((f) => f.name)])]);
const asText = (list) => list.map((p) => `${"  ".repeat(p.level)}${p.text}`).join("\n");
const read = computed(() => readNotation(asText(parts.value), { known: known.value, routines: props.kept, inline: true }));
const shaped = computed(() => linesHaveShape(read.value));
const rows = computed(() => {
  const problems = new Map();
  const last = parts.value.length - 1;
  for (const p of read.value.problems) {
    // A For every just typed has nothing under it yet: the next line goes there, so that is not a problem yet.
    if (p.n === last && level.value > parts.value[last].level && /^Nothing is written under/.test(p.text)) continue;
    problems.set(p.n, [...(problems.get(p.n) ?? []), p.text]);
  }
  return parts.value.map((p, i) => ({ ...p, parts: read.value.lines[i]?.parts ?? [{ text: p.text, kind: "text" }], problems: problems.get(i) ?? [] }));
});
/** A line the next lines go under: a For every, or (at the top) a "To …:" routine written here. */
const opens = (text, at) => ["each", ...(at === 0 ? ["def"] : [])].includes(readNotation(`${text}\n  x`, { inline: true }).lines[0]?.kind);
const isLoop = (text, at = 1) => opens(text, at);
function addPart() {
  const raw = draft.value.split("\n");
  const lines = raw.filter((l) => l.trim());
  if (!lines.length) {
    // An empty Enter steps out of a For every.
    if (level.value > 0) level.value--;
    return;
  }
  // A pasted outline keeps its indentation, under where the cursor stands.
  const base = level.value;
  const lead = Math.min(...lines.map((l) => /^[ \t]*/.exec(l)[0].replace(/\t/g, "  ").length));
  for (const l of lines) {
    const extra = Math.floor((/^[ \t]*/.exec(l)[0].replace(/\t/g, "  ").length - lead) / 2);
    const text = l.trim();
    parts.value.push({ text, level: base + extra });
    level.value = base + extra + (isLoop(text, base + extra) ? 1 : 0);
  }
  draft.value = "";
  nextTick(() => partField.value?.focus());
}
function outdent() {
  if (level.value > 0) level.value--;
  nextTick(() => partField.value?.focus());
}
function removePart(i) {
  parts.value.splice(i, 1);
  const last = parts.value[parts.value.length - 1];
  level.value = last ? last.level + (isLoop(last.text, last.level) ? 1 : 0) : 0;
}

// A kept routine as a line (Revision 107): its words, with what it takes braced where they name it, put in the box to
// finish (the value it is handed is the person's to say). Closing the list adds nothing.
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
function pickRoutine(r) {
  picking.value = false;
  draft.value = lineFor(r);
  nextTick(() => partField.value?.focus());
}
watch(picking, (open) => { if (open) findRoutine.value = ""; });
const blocked = computed(() => shaped.value && read.value.blocking);
/** What the box is for: the first step, a step of the For every or the "To …:" routine it stands under, or nothing. */
const placeholder = computed(() => {
  if (!parts.value.length) return "A smaller step";
  if (!level.value) return "";
  const k = parts.value.map((p) => p.level).lastIndexOf(level.value - 1);
  const under = read.value.lines[k];
  if (under?.kind === "def") return "A step of this routine";
  return `A step for each ${under?.notes[0]?.name ?? "one"}`;
});
function submitParts() {
  addPart();
  if (parts.value.length && !blocked.value) emit("decompose-submit", { text: asText(parts.value), known: known.value });
}
</script>

<template>
  <div class="srun-wrap">
    <v-card class="srun-note" :class="{ 'srun-note--inline': inline }" rounded="lg">
      <!-- Expand / Collapse: in the card's corner, one tap, not behind ⋯ (queue 20261207-focus-expand-in-menu). -->
      <v-btn v-if="inline" class="srun-expand" icon="mdi-arrow-expand" size="small" variant="text" aria-label="Expand step" title="Expand: this step alone" @click="emit('toggle-expand')" />
      <!-- trail + level controls -->
      <div v-if="!inline" class="srun-top">
        <div v-if="!inline" class="srun-trail" :title="c.trail">{{ c.trail }}</div>
        <v-spacer />
        <v-btn v-if="expanded" icon="mdi-arrow-collapse" size="small" variant="text" aria-label="Collapse step" title="Collapse: back to the outline" @click="emit('toggle-expand')" />
        <v-btn icon="mdi-pause-circle-outline" size="small" variant="text" aria-label="Pause" title="Pause (it stays on the queue)" @click="emit('pause')" />
        <v-menu location="bottom end" offset="4">
          <template #activator="{ props: moreProps }">
            <v-btn icon="mdi-dots-horizontal" size="small" variant="text" aria-label="More for this step" title="More" v-bind="moreProps" />
          </template>
          <v-list density="compact" min-width="220">
            <v-list-item v-if="canAsk && plainStep" prepend-icon="mdi-call-made" title="Ask…" @click="emit('ask')" />
            <v-list-item v-if="plainStep" prepend-icon="mdi-link-variant-plus" title="Keep words or a link" @click="emit('give')" />
            <v-list-item prepend-icon="mdi-send-outline" title="Send to…" @click="emit('send')" />
          </v-list>
        </v-menu>
        <v-btn icon="mdi-close" size="small" variant="text" aria-label="End run" title="End this run where it stands" @click="emit('end')" />
      </div>

      <!-- the step -->
      <div class="srun-body">
        <div v-if="c.reason" class="srun-waiting">
          <v-chip size="small" variant="outlined" color="warning" prepend-icon="mdi-pause-circle-outline" closable @click:close="emit('dismiss-reason')">
            Was waiting on: {{ c.reason }}
          </v-chip>
        </div>
        <div v-if="asks.length" class="srun-waiting srun-asks" role="group" aria-label="Waiting on">
          <v-chip
            v-for="a in asks"
            :key="a.id"
            size="small"
            variant="outlined"
            color="primary"
            prepend-icon="mdi-timer-sand"
            closable
            close-label="Stop waiting"
            class="srun-ask"
            :title="`Open it in ${a.tool}`"
            @click="emit('open-ask', a.id)"
            @click:close="emit('stop-ask', a.id)"
          >
            <span class="srun-ask__text">Waiting on {{ a.tool }}<template v-if="!a.here"> for “{{ a.words }}”</template> · open</span>
          </v-chip>
        </div>
        <p v-if="c.each" class="srun-each" aria-label="For each">{{ c.each.name }} {{ c.each.n }} of {{ c.each.of }}: <strong>{{ c.each.text }}</strong></p>
        <h2 class="srun-focus">{{ c.shown }}</h2>
        <!-- Decompose, in the card: the smaller steps grow under this one. -->
        <div v-if="decomposing" class="srun-parts-new" role="group" aria-label="Smaller steps">
          <div v-for="(p, i) in rows" :key="i" class="srun-part-new-row" :style="{ paddingLeft: `${p.level * 20}px` }">
            <div class="srun-part-new">
              <span class="srun-part-new__dot" aria-hidden="true" />
              <span class="srun-part-new__words"><template v-for="(x, k) in p.parts" :key="k"><span v-if="x.kind === 'text'">{{ x.text }}</span><span v-else :class="`srun-v srun-v--${x.kind}`">{{ x.text }}</span></template></span>
              <v-btn icon="mdi-close" size="small" variant="text" :aria-label="`Remove ${p.text}`" @click="removePart(i)" />
            </div>
            <p v-for="(msg, k) in p.problems" :key="k" class="srun-part-new__problem">{{ msg }}</p>
          </div>
          <div class="srun-part-new" :style="{ paddingLeft: `${level * 20}px` }">
            <span class="srun-part-new__dot" aria-hidden="true" />
            <textarea
              ref="partField"
              v-model="draft"
              rows="1"
              class="srun-part-new__field"
              :placeholder="placeholder"
              aria-label="A smaller step"
              @keydown.enter.exact.prevent="addPart"
              @paste="$nextTick(() => draft.includes('\n') && addPart())"
            />
            <v-btn v-if="level > 0" icon="mdi-format-indent-decrease" size="small" variant="text" aria-label="Out of the For every" title="Out of the For every" @mousedown.prevent @click="outdent" />
            <v-btn v-if="kept.length && (parts.length || draft)" icon="mdi-play-box-outline" size="small" variant="text" aria-label="Run a routine here" title="Run one of your routines here" @mousedown.prevent @click="picking = true" />
            <span v-if="!parts.length && !draft" class="srun-part-new__sources">
              <v-btn v-if="stepSources.pick" icon="mdi-format-list-numbered" size="small" variant="text" aria-label="Steps from a routine" title="Steps from a routine" class="composer-sources__pick" @mousedown.prevent @click="emit('decompose-source', 'pick')" />
              <v-btn v-if="stepSources.think" icon="mdi-notebook-outline" size="small" variant="text" aria-label="Think it through in ThinkPad" title="Think it through in ThinkPad" class="composer-sources__think" @mousedown.prevent @click="emit('decompose-source', 'decompose')" />
            </span>
          </div>
          <div class="srun-parts-new__foot">
            <v-btn icon="mdi-close" size="small" variant="text" aria-label="Cancel break down" @click="emit('decompose-cancel')" />
            <v-btn color="primary" variant="flat" size="small" prepend-icon="mdi-check" :disabled="(!parts.length && !draft.trim()) || blocked" aria-label="Start the first smaller step" @click="submitParts">Start</v-btn>
          </div>
          <VBottomSheet v-model="picking" inset>
            <v-card class="srun-kept" flat role="dialog" aria-label="Run one of your routines">
              <div class="srun-kept__head">
                <span class="srun-kept__heading">Run one of your routines</span>
                <v-btn variant="text" color="primary" @click="picking = false">Close</v-btn>
              </div>
              <input v-model="findRoutine" class="srun-kept__find" type="search" placeholder="Find a routine" aria-label="Find a routine" />
              <ul class="srun-kept__list" aria-label="Your routines">
                <li v-for="r in keptFound" :key="r.id">
                  <button type="button" class="srun-kept__row" @click="pickRoutine(r)">{{ r.words }}</button>
                </li>
              </ul>
              <p v-if="!keptFound.length" class="srun-kept__none">No routine by that name.</p>
            </v-card>
          </VBottomSheet>
        </div>
        <p v-if="c.waiting" class="srun-notes text-medium-emphasis"><v-icon icon="mdi-timer-sand" size="14" /> Waiting{{ c.waitingSince ? ` since ${c.waitingSince}` : "" }}</p>
        <p v-if="c.notes" class="srun-notes text-medium-emphasis text-truncate" :title="c.notes">{{ c.notes }}</p>
        <p v-if="c.lastOfRound" class="srun-notes text-medium-emphasis">Last step of this round</p>
        <!-- What this step was given: by another tool's reply, or kept by you. Content, not a chip. -->
        <section v-for="g in givenHere" :key="g.id" class="srun-given" :aria-label="`From ${g.from}`">
          <div class="srun-given__head">
            <span class="srun-given__from">{{ g.question ? `${g.from} asks back` : `From ${g.from}` }}</span>
            <v-btn icon="mdi-close" size="x-small" variant="text" :aria-label="`Remove what ${g.from} gave`" @click="emit('remove-given', g.id)" />
          </div>
          <p v-if="g.text && g.text !== g.words.split('\n')[0]" class="srun-given__line">{{ g.text }}</p>
          <p v-if="g.words" class="srun-given__words">{{ g.words }}</p>
          <p v-if="g.link" class="srun-given__link">
            <v-icon icon="mdi-link-variant" size="14" />
            <a v-if="g.link.href" :href="g.link.href" target="_blank" rel="noopener noreferrer">{{ g.link.name }}</a>
            <span v-else>{{ g.link.name }}</span>
            <span class="srun-given__where">{{ g.link.href ? g.link.host : g.link.where !== g.link.name ? g.link.where : "" }}</span>
          </p>
        </section>
        <ul v-if="values.length || givenElsewhere.length" class="srun-values" aria-label="Values">
          <li v-for="v in values" :key="`${v.level}:${v.name}`" class="srun-value">
            <span class="srun-value__name">{{ v.name }}</span> {{ v.text }}
          </li>
          <li v-for="g in givenElsewhere" :key="g.id" class="srun-value">
            <span class="srun-value__name">{{ g.step || g.from }}</span>
            <a v-if="g.link?.href" :href="g.link.href" target="_blank" rel="noopener noreferrer">{{ g.link.name }}</a>
            <template v-else>{{ g.link?.name ?? g.text ?? g.words.split("\n")[0] }}</template>
          </li>
        </ul>

        <!-- A step that gives a value (or asks for one): its field. -->
        <div v-for="f in fields" :key="f.name" class="srun-field">
          <ListField
            v-if="f.list"
            :name="f.name"
            :items="f.items ?? []"
            :asked="!f.gives"
            @change="(items) => emit('type', { name: f.name, text: '', items })"
          />
          <v-text-field
            v-else
            :model-value="f.text"
            :label="f.gives ? f.name : `${f.name} (asked)`"
            variant="outlined"
            density="compact"
            hide-details
            @update:model-value="emit('type', { name: f.name, text: $event })"
          />
        </div>

        <!-- In any order: the parts to take up. -->
        <div v-if="c.choose" class="srun-decide" role="group" aria-label="Parts">
          <p class="srun-decide__label">PICK A PART</p>
          <ul class="srun-parts">
            <li v-for="p in c.choose.parts" :key="p.item">
              <button v-if="openPart(p)" type="button" class="srun-part" @click="emit('take-part', p.item)">
                <span class="srun-part__words">{{ p.words }}</span>
                <span class="srun-part__state">{{ PART_STATE[p.state] ?? p.state }}</span>
              </button>
              <span v-else class="srun-part srun-part--ended">
                <span class="srun-part__words">{{ p.words }}</span>
                <span class="srun-part__state">{{ PART_STATE[p.state] ?? p.state }}</span>
              </span>
            </li>
          </ul>
        </div>
      </div>

      <!-- A decision: finished by choosing its output. -->
      <div v-if="c.decision?.options.length" class="srun-decide" role="group" aria-label="Decide to continue">
        <p class="srun-decide__label"><v-icon size="14" icon="mdi-call-split" class="mr-1" />DECIDE TO CONTINUE</p>
        <div class="srun-decide__options">
          <v-btn v-for="option in c.decision.options" :key="option" color="primary" variant="outlined" class="srun-decide__option" @click="emit('choose', option)">
            {{ option }}
          </v-btn>
        </div>
      </div>

      <div class="srun-moves" role="group" aria-label="Moves">
        <v-btn v-if="c.canBack" size="small" variant="text" prepend-icon="mdi-arrow-left" @click="emit('back')">Back</v-btn>
        <v-btn v-if="c.moves.stepOut" class="srun-finish" size="small" variant="text" prepend-icon="mdi-check-all" :title="`Finish ${c.moves.stepOut.name} here, even with steps left`" @click="emit('step-out')">Finish {{ c.moves.stepOut.name }}</v-btn>
        <v-btn v-if="c.moves.stepIn" size="small" variant="text" prepend-icon="mdi-arrow-down" @click="emit('step-in')">Step in</v-btn>
        <v-btn v-if="c.canDecompose && !decomposing" size="small" variant="text" prepend-icon="mdi-arrow-down-circle-outline" @click="emit('decompose')">Break down</v-btn>
        <v-btn v-if="backTo" size="small" variant="text" prepend-icon="mdi-arrow-u-left-top" @click="emit('back-to-asker')">Back to {{ backTo }}</v-btn>
        <v-spacer v-if="inline" />
        <v-menu v-if="inline" location="bottom end" offset="4">
            <template #activator="{ props: moreProps }">
              <v-btn icon="mdi-dots-horizontal" size="small" variant="text" aria-label="More for this step" title="More" v-bind="moreProps" />
            </template>
            <v-list density="compact" min-width="220">
              <v-list-item v-if="canAsk && plainStep" prepend-icon="mdi-call-made" title="Ask…" @click="emit('ask')" />
              <v-list-item v-if="plainStep" prepend-icon="mdi-link-variant-plus" title="Keep words or a link" @click="emit('give')" />
              <v-list-item prepend-icon="mdi-send-outline" title="Send to…" @click="emit('send')" />
            </v-list>
          </v-menu>
      </div>

      <div v-if="!decomposing" class="srun-resolve-row">
        <v-btn class="srun-resolve" color="primary" variant="flat" :prepend-icon="nextIcon" :disabled="c.next === 'edge'" @click="emit('next')">
          {{ nextLabel }}
        </v-btn>
      </div>
    </v-card>
  </div>
</template>

<style scoped>
/* Long words stay inside the card: a waiting chip is cut short, never wider
   than the screen (Revision 60). */
.srun-wrap, .srun-note { min-width: 0; max-width: 100%; }
.srun-ask { max-width: 100%; }
.srun-ask :deep(.v-chip__content) { min-width: 0; overflow: hidden; }
.srun-ask__text { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* A long level name is cut, not pushed off the card (the filled button's "Done with <step>" too). */
.srun-resolve { max-width: 100%; }
.srun-resolve :deep(.v-btn__content) { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.srun-finish { max-width: 100%; }
.srun-finish :deep(.v-btn__content) { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; }

/* The card sits at the top, where the eye starts (Revision 56); it no longer
   floats in the middle of the screen. */
.srun-wrap {
  display: flex;
  width: 100%;
  align-items: flex-start;
  justify-content: center;
}

.srun-parts-new {
  display: grid;
  /* (One column no wider than the card: an indented line and its buttons never push Start off the edge.) */
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: 2px;
  margin: 8px 0 4px 6px;
  padding-left: 12px;
  border-left: 2px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.srun-part-new {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
}
.srun-part-new__dot {
  flex: none;
  width: 9px;
  height: 9px;
  border: 2px solid rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  border-radius: 50%;
}
.srun-part-new__words { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.srun-part-new__problem {
  margin: 0 0 4px 17px;
  font-size: 0.875rem;
  color: rgb(var(--v-theme-warning));
}
/* A value in a line, as Routines' lines mark it: written here (accent), used (plain outline), a problem (dashed). */
.srun-v { border-radius: 6px; padding: 0 5px; }
.srun-v--declared { color: rgb(var(--v-theme-primary)); border: 1px solid rgb(var(--v-theme-primary)); }
.srun-v--used { border: 1px solid rgba(var(--v-theme-on-surface), 0.45); border-radius: 999px; padding: 0 7px; }
.srun-v--problem { color: rgb(var(--v-theme-warning)); border: 1px dashed rgb(var(--v-theme-warning)); }
/* A line that runs a routine (Revision 107): its words in the accent, underlined, no box. */
.srun-v--call { color: rgb(var(--v-theme-primary)); border-radius: 0; padding: 0; text-decoration: underline; text-underline-offset: 3px; }
.srun-kept { display: grid; gap: 10px; padding: 12px 12px calc(12px + env(safe-area-inset-bottom, 0)); }
.srun-kept__head { display: flex; align-items: center; justify-content: space-between; }
.srun-kept__heading { font-weight: 600; }
.srun-kept__find { min-height: 44px; padding: 8px 12px; border: 1px solid var(--ms-border); border-radius: 8px; font: inherit; color: inherit; background: transparent; }
.srun-kept__list { display: grid; gap: 4px; max-height: 50vh; margin: 0; padding: 0; overflow-y: auto; list-style: none; }
.srun-kept__row { width: 100%; min-height: 44px; padding: 8px 12px; border: 0; border-radius: 8px; font: inherit; color: inherit; text-align: left; background: rgba(var(--v-theme-on-surface), 0.04); cursor: pointer; }
.srun-kept__none { margin: 0; font-size: 0.875rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.srun-part-new__field {
  flex: 1;
  min-width: 0;
  resize: none;
  border: 0;
  border-bottom: 1px solid rgb(var(--v-theme-primary));
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 1rem;
  padding: 6px 0;
  outline: none;
}
.srun-part-new__sources { display: inline-flex; flex: none; }
.srun-parts-new__foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 6px;
}

.srun-note {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 460px;
  max-height: 90vh;
  padding: 1.5rem;
  /* Plain and outlined (Revision 49): the card's border comes from the
     outlined default; nothing raised, no coloured cap. */
}


.srun-note--inline { position: relative; }
.srun-expand { position: absolute; top: 0.5rem; right: 0.5rem; }
/* The step's words keep clear of the corner button. */
.srun-note--inline .srun-focus { padding-right: 2rem; }

.srun-top {
  display: flex;
  align-items: center;
  min-height: 32px;
  margin-bottom: 0.5rem;
}

.srun-trail {
  /* Hidden inside the run's outline, which names the levels;
     FocusRunnerPage's @container block owns that decision and hands the answer
     down as a custom property. The fallback keeps the trail visible in rail
     view and anywhere the variable was never declared. */
  display: var(--focus-trail-inline, block);
  font-size: 0.8125rem;
  font-weight: 500;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.srun-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0.5rem 0 1.25rem;
}

.srun-waiting {
  margin-bottom: 0.75rem;
}

.srun-eyebrow {
  font-size: 0.7rem;
  letter-spacing: 0.16em;
  font-weight: 600;
  margin: 0 0 0.4rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.srun-focus {
  font-size: clamp(1.25rem, 4vw, 1.5rem);
  line-height: 1.35;
  font-weight: 500;
  margin: 0 0 0.75rem;
  color: rgb(var(--v-theme-on-surface));
}

.srun-notes {
  font-size: 0.9rem;
  margin: -0.35rem 0 0.75rem;
}
.srun-result {
  display: flex;
  align-items: flex-start;
  font-size: 0.9rem;
  margin: 0 0 0.75rem;
  color: rgb(var(--v-theme-primary));
}





.srun-decide {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
  margin-bottom: 0.6rem;
}

.srun-decide__label {
  display: flex;
  align-items: center;
  margin: 0;
  font-size: 0.65rem;
  letter-spacing: 0.16em;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.srun-decide__options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.srun-decide__option {
  flex: 1 1 auto;
  text-transform: none;
}

.srun-decide__free {
  display: flex;
  gap: 8px;
  align-items: center;
}

.srun-values {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin: 0 0 0.75rem;
  padding: 0;
  list-style: none;
  font-size: 0.85rem;
}

.srun-value__name {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.srun-value__name::after {
  content: ":";
}

.srun-asks {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.srun-ask {
  max-width: 100%;
}

.srun-ask__text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.srun-given {
  margin: 0 0 0.75rem;
  padding: 0.25rem 0 0.25rem 0.75rem;
  border-inline-start: 2px solid rgba(var(--v-theme-primary), 0.45);
}

.srun-given__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.srun-given__from {
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  font-weight: 600;
  text-transform: uppercase;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.srun-given__line {
  margin: 0 0 0.25rem;
  font-weight: 600;
}

.srun-given__words {
  margin: 0 0 0.25rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 12em;
  overflow-y: auto;
  font-size: 0.95rem;
  line-height: 1.5;
}

.srun-given__link {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 0.9rem;
  overflow-wrap: anywhere;
}

.srun-given__where {
  font-size: 0.78rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.srun-each {
  margin: 0 0 0.4rem;
  font-size: 0.9rem;
  color: rgba(var(--v-theme-on-surface), 0.7);
}

.srun-parts {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.srun-parts li {
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.srun-part {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  padding: 6px 4px;
  border: 0;
  background: none;
  color: inherit;
  text-align: start;
  font-size: 0.95rem;
  cursor: pointer;
}

.srun-part--ended {
  cursor: default;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.srun-part__state {
  flex-shrink: 0;
  font-size: 0.78rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.srun-field {
  margin: 0.25rem 0 0.5rem;
}

.srun-moves {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  flex-shrink: 0;
  margin-bottom: 0.6rem;
}

.srun-resolve-row {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.srun-resolve {
  flex: 1 1 auto;
}


</style>
