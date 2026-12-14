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
import VerbWords from "../../views/VerbWords.vue";
import { computed, ref, watch } from "vue";
import ListField from "./ListField.vue";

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
  /** Break down is open (Revision 114: in its own view, over the screen); the card keeps its Break down button back. */
  decomposing: { type: Boolean, default: false },
  /** Shown inside the run's outline (Revision 60): the outline names the levels, so no trail here. */
  inline: { type: Boolean, default: false },
  /** Routines do the step's verb (Revision 120): the verb is marked and opens Break down's offer. */
  verbMarked: { type: Boolean, default: false },
  /** The words of the routines that do the step's verb (VerbWords finds the verb among them). */
  verbNames: { type: Array, default: () => [] },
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
  "park",
  "next-item",
]);

const c = computed(() => props.card);
// Revision 103: back on a step broken down after its last smaller step, the press closes that step: "Done with <step>".
const nextLabel = computed(() =>
  chunk.value ? `Next: ${chunk.value + 1} steps done` : c.value.returned ? `Done with ${c.value.shown || c.value.step.words}` : c.value.next === "done" ? "Done" : c.value.next === "itsHappened" ? "It’s happened" : c.value.next === "take" ? `${c.value.choose?.take?.resume ? "Resume" : "Start"} ${c.value.choose?.take?.words ?? "part"}` : "Next",
);
const nextIcon = computed(() => (c.value.next === "done" || c.value.returned ? "mdi-check" : "mdi-arrow-right"));
/** The fields under the step: a decision's own field is its choices (or a free answer). */
const fields = computed(() => c.value.fields.filter((f) => !(c.value.decision?.options.length && f.name === c.value.decision.name)));
const values = computed(() => c.value.values.filter((v) => !v.each && !c.value.fields.some((f) => f.name === v.name)));
/** What this step was given (shown as content), and what other steps were (in the values row). */
const givenHere = computed(() => props.given.filter((g) => g.here));
const givenElsewhere = computed(() => props.given.filter((g) => !g.here && !g.question));
const plainStep = computed(() => c.value.step.kind === "step" && !!c.value.step.itemId && !c.value.choose);
// Threads (Revision 121): an In any order block's parts, each a thread with its own place. Open ones first, in the
// block's order (nothing is ranked); ended ones under them with what they gave.
const PART_STATE = { here: "you are here", down: "put down", waiting: "waiting", new: "not started", finished: "done", stopped: "ended early" };
const openPart = (p) => p.state !== "finished" && p.state !== "stopped";
const threadState = (p) => (p.state === "down" && p.note ? "parked" : PART_STATE[p.state] ?? p.state);
const stepText = (p) => (p.step ?? []).map((x) => x.text ?? `{${x.name}}`).join("");
/** Where an open thread is: the steps broken down above it, then the step it is on (none when that is the thread itself). */
const threadAt = (p) => {
  const at = stepText(p);
  const path = p.path ?? [];
  return [...path, ...(at && (at !== p.words || path.length) ? [at] : [])].join(" › ");
};
const openThreads = computed(() => (c.value.choose?.parts ?? []).filter(openPart));
const endedThreads = computed(() => (c.value.choose?.parts ?? []).filter((p) => !openPart(p)));
// Park: the thread the run is in put down with a note of where you left off (written in place, then Park).
const parking = ref(false);
const parkNote = ref("");
watch(() => c.value.step.itemId, () => { parking.value = false; });
function startPark() {
  parkNote.value = c.value.reason ?? "";
  parking.value = true;
}
function park() {
  parking.value = false;
  emit("park", parkNote.value);
}
/** Back to the threads: parked as it stands (a note read on the way in and not yet moved past stays with it). */
const toThreads = () => emit("park", c.value.reason ?? "");
// Step out of a thread that is one step ends that thread early, not the block.
const stepOutLabel = computed(() => (c.value.inPart && c.value.level === "In any order" ? "End this thread" : `Finish ${c.value.moves.stepOut?.name ?? ""}`));

// Revision 122: the card shows the step and Next. The moves are behind ⋯ (one menu, the step's own), the run's values
// behind a chip that opens a sheet, and a note left on the way out is one line, read whole by tapping it.
const moreItems = computed(() => [
  ...(c.value.canBack ? [{ title: "Back", icon: "mdi-arrow-left", act: () => emit("back") }] : []),
  ...(c.value.moves.stepOut ? [{ title: stepOutLabel.value, icon: "mdi-check-all", act: () => emit("step-out") }] : []),
  // Revision 124: inside a For every, this item ended where it stands and on to the next one.
  ...(c.value.moves.nextItem ? [{ title: c.value.moves.nextItem.last ? `Finish this ${c.value.moves.nextItem.name}` : `Next ${c.value.moves.nextItem.name}`, icon: "mdi-skip-next-outline", act: () => emit("next-item") }] : []),
  ...(c.value.inPart && !parking.value ? [{ title: "Park…", icon: "mdi-bookmark-outline", act: startPark }] : []),
  ...(c.value.canDecompose && !props.decomposing ? [{ title: "Break down", icon: "mdi-arrow-down-circle-outline", act: () => emit("decompose") }] : []),
  ...(props.canAsk && plainStep.value ? [{ title: "Ask…", icon: "mdi-call-made", act: () => emit("ask"), divider: true }] : []),
  ...(plainStep.value ? [{ title: "Keep words or a link", icon: "mdi-link-variant-plus", act: () => emit("give") }] : []),
  { title: "Send to…", icon: "mdi-send-outline", act: () => emit("send") },
]);
const valuesOpen = ref(false);
const sheetValues = computed(() => c.value.values.filter((v) => !v.each));
const hasValues = computed(() => !!c.value.each || values.value.length > 0 || givenElsewhere.value.length > 0);
const noteOpen = ref(false);
// Revision 122 (chunked Next): the steps ahead, peeked; tapping one pulls it and those before it in, and one Next takes
// them all as done. `pulled`: how many of them are in (0: Next is this step alone).
const pulled = ref(0);
watch(() => c.value.step.itemId, () => { pulled.value = 0; noteOpen.value = false; valuesOpen.value = false; });
const ahead = computed(() => (props.decomposing || parking.value || c.value.decision?.options.length || c.value.next !== "next" ? [] : c.value.ahead ?? []));
const pull = (i) => { pulled.value = pulled.value === i + 1 ? i : i + 1; };
const chunk = computed(() => Math.min(pulled.value, ahead.value.length));
const pressNext = () => emit("next", chunk.value ? { chunk: chunk.value + 1 } : undefined);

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
            <template v-for="m in moreItems" :key="m.title">
              <v-divider v-if="m.divider" />
              <v-list-item :prepend-icon="m.icon" :title="m.title" @click="m.act()" />
            </template>
          </v-list>
        </v-menu>
        <v-btn icon="mdi-close" size="small" variant="text" aria-label="End run" title="End this run where it stands" @click="emit('end')" />
      </div>

      <!-- the step -->
      <div class="srun-body">
        <div v-if="c.inPart" class="srun-thread-top">
          <v-btn size="small" variant="text" prepend-icon="mdi-arrow-left" class="srun-thread-back" :title="`Put ${c.inPart.words} down where it is and see every thread`" @click="toThreads">Threads</v-btn>
          <span class="srun-thread-top__words text-body-small text-medium-emphasis">{{ c.inPart.words }}</span>
        </div>
        <!-- A thread's note of where you left off, read whole on the way back in (Revision 121). -->
        <!-- Revision 122: one line, read whole by tapping it. -->
        <div v-if="c.reason" class="srun-left-off" :aria-label="c.inPart ? 'Where you left off' : 'Was waiting on'">
          <button type="button" class="srun-peek" :class="{ 'srun-peek--open': noteOpen }" :aria-expanded="noteOpen" @click="noteOpen = !noteOpen">
            <span class="srun-peek__label">{{ c.inPart ? "Left off" : "Was waiting on" }}:</span> {{ c.reason }}
          </button>
          <v-btn icon="mdi-close" size="x-small" variant="text" aria-label="Clear the note" @click="emit('dismiss-reason')" />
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
        <!-- Revision 122: the run's values behind one chip; the sheet has them all. -->
        <div v-if="hasValues" class="srun-context">
          <button type="button" class="srun-values-chip" aria-haspopup="dialog" :aria-label="c.each ? `${c.each.name} ${c.each.n} of ${c.each.of}: the run's values` : 'The run\'s values'" @click="valuesOpen = true">
            <template v-if="c.each"><span>{{ c.each.name }}</span> <span class="srun-values-chip__of">{{ c.each.n }} of {{ c.each.of }}</span></template>
            <template v-else>Values</template>
            <v-icon icon="mdi-chevron-down" size="16" />
          </button>
        </div>
        <p v-if="c.each" class="srun-each" aria-label="For each">{{ c.each.text }}</p>
        <h2 class="srun-focus"><VerbWords :words="c.shown" :marked="verbMarked && c.canDecompose && !decomposing" :names="verbNames" @open="emit('decompose')" /></h2>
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
        <v-bottom-sheet v-model="valuesOpen" max-width="460">
          <v-card class="srun-sheet" role="dialog" aria-label="This run's values">
            <div class="srun-sheet__head">
              <span class="srun-sheet__title">This run’s values</span>
              <v-btn icon="mdi-close" size="small" variant="text" aria-label="Close" @click="valuesOpen = false" />
            </div>
            <p v-if="c.each" class="srun-sheet__label">{{ c.each.name.toUpperCase() }} {{ c.each.n }} OF {{ c.each.of }}</p>
            <p v-if="c.each" class="srun-sheet__now">{{ c.each.text }}</p>
            <ul class="srun-values" aria-label="Values">
              <li v-for="v in sheetValues" :key="`${v.level}:${v.name}`" class="srun-value">
                <span class="srun-value__name">{{ v.name }}</span>
                <ul v-if="v.items.length > 1" class="srun-value__items">
                  <li v-for="(x, i) in v.items" :key="i" :class="{ 'srun-value__item--now': c.each && x === c.each.text }">{{ x }}</li>
                </ul>
                <span v-else class="srun-value__text">{{ v.text }}</span>
              </li>
              <li v-for="g in givenElsewhere" :key="g.id" class="srun-value">
                <span class="srun-value__name">{{ g.step || g.from }}</span>
                <a v-if="g.link?.href" :href="g.link.href" target="_blank" rel="noopener noreferrer">{{ g.link.name }}</a>
                <span v-else class="srun-value__text">{{ g.link?.name ?? g.text ?? g.words.split("\n")[0] }}</span>
              </li>
            </ul>
          </v-card>
        </v-bottom-sheet>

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

        <!-- Revision 122: the steps ahead, peeked; tap one to take it (and those before it) with this one. -->
        <ol v-if="ahead.length" class="srun-ahead" aria-label="Steps ahead">
          <li v-for="(a, i) in ahead" :key="i">
            <button type="button" class="srun-ahead__step" :class="{ 'srun-ahead__step--in': i < chunk }" :aria-pressed="i < chunk" :title="i < chunk ? 'Leave it for later' : 'Take it with this step'" @click="pull(i)">
              <v-icon :icon="i < chunk ? 'mdi-check-circle-outline' : 'mdi-circle-outline'" size="18" />
              <span>{{ a.shown || a.words }}</span>
            </button>
          </li>
        </ol>

        <!-- In any order: its threads (Revision 121) — tap one to take it up where it was. -->
        <div v-if="c.choose" class="srun-decide" role="group" aria-label="Threads">
          <template v-if="openThreads.length">
            <p class="srun-decide__label">THREADS</p>
            <ul class="srun-parts">
              <li v-for="p in openThreads" :key="p.item">
                <button type="button" class="srun-part srun-thread" :class="{ 'srun-thread--noted': p.note }" @click="emit('take-part', p.item)">
                  <span class="srun-thread__head">
                    <span class="srun-part__words">{{ p.words }}</span>
                    <span class="srun-part__state">{{ threadState(p) }}</span>
                  </span>
                  <span v-if="threadAt(p)" class="srun-thread__at">{{ threadAt(p) }}</span>
                  <span v-if="p.note" class="srun-thread__note">{{ p.note }}</span>
                </button>
              </li>
            </ul>
          </template>
          <template v-if="endedThreads.length">
            <p class="srun-decide__label srun-threads__done">DONE</p>
            <ul class="srun-parts">
              <li v-for="p in endedThreads" :key="p.item">
                <span class="srun-part srun-part--ended srun-thread">
                  <span class="srun-thread__head">
                    <span class="srun-part__words">{{ p.words }}</span>
                    <span class="srun-part__state">{{ PART_STATE[p.state] ?? p.state }}</span>
                  </span>
                  <span v-if="p.gave" class="srun-thread__at">→ {{ p.gave.join(", ") }}</span>
                </span>
              </li>
            </ul>
          </template>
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

      <div v-if="inline || c.moves.stepIn || backTo" class="srun-moves" role="group" aria-label="Moves">
        <v-btn v-if="c.moves.stepIn" size="small" variant="text" prepend-icon="mdi-arrow-down" @click="emit('step-in')">Step in</v-btn>
        <v-btn v-if="backTo" size="small" variant="text" prepend-icon="mdi-arrow-u-left-top" @click="emit('back-to-asker')">Back to {{ backTo }}</v-btn>
        <v-spacer v-if="inline" />
        <v-menu v-if="inline" location="bottom end" offset="4">
            <template #activator="{ props: moreProps }">
              <v-btn icon="mdi-dots-horizontal" size="small" variant="text" aria-label="More for this step" title="More" v-bind="moreProps" />
            </template>
            <v-list density="compact" min-width="220">
              <template v-for="m in moreItems" :key="m.title">
                <v-divider v-if="m.divider" />
                <v-list-item :prepend-icon="m.icon" :title="m.title" @click="m.act()" />
              </template>
            </v-list>
          </v-menu>
      </div>

      <!-- Park: where you left off, written in place (Revision 121). -->
      <div v-if="parking" class="srun-park" role="group" :aria-label="`Park ${c.inPart?.words ?? ''}`">
        <v-textarea v-model="parkNote" label="Where you left off" rows="2" auto-grow autofocus hide-details variant="outlined" density="compact" />
        <div class="srun-park__actions">
          <v-btn variant="text" @click="parking = false">Cancel</v-btn>
          <v-spacer />
          <v-btn color="primary" variant="flat" prepend-icon="mdi-bookmark-outline" @click="park">Park</v-btn>
        </div>
      </div>
      <div v-if="!decomposing && !parking" class="srun-resolve-row">
        <v-btn class="srun-resolve" color="primary" variant="flat" :prepend-icon="nextIcon" :disabled="c.next === 'edge'" @click="pressNext">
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
  padding: 0.5rem 0 0.75rem;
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

/* Threads (Revision 121): each thread its title and state, where it is, and its note. */
.srun-thread {
  flex-direction: column;
  align-items: stretch;
  gap: 2px;
  padding: 8px 4px;
}
.srun-thread__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}
.srun-thread__at {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  overflow-wrap: anywhere;
}
.srun-thread__note {
  font-size: 0.875rem;
  white-space: pre-line;
  border-inline-start: 2px solid rgb(var(--v-theme-primary));
  padding-inline-start: 8px;
  margin-top: 2px;
}
.srun-thread--noted .srun-part__state {
  color: rgb(var(--v-theme-primary));
}
.srun-threads__done {
  margin-top: 0.75rem;
}
.srun-thread-top {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: -4px 0 4px -8px;
  min-width: 0;
}
.srun-thread-top__words {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.srun-left-off {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  margin-bottom: 0.5rem;
}
.srun-left-off .srun-thread__note {
  flex: 1;
  margin: 0;
}
.srun-park {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 0.6rem;
}
.srun-park__actions {
  display: flex;
  align-items: center;
}

.srun-context { display: flex; margin: 0 0 0.35rem; }
.srun-values-chip {
  display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0 12px;
  border: 1px solid rgb(var(--v-theme-primary)); border-radius: 999px; background: none;
  color: rgb(var(--v-theme-primary)); font-size: 0.8125rem; font-weight: 500; cursor: pointer;
}
.srun-values-chip__of { color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); font-weight: 400; }
.srun-sheet { padding: 0.75rem 1.25rem 1.5rem; max-height: 75vh; overflow-y: auto; }
.srun-sheet__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.25rem; }
.srun-sheet__title { font-size: 1rem; font-weight: 500; }
.srun-sheet__label { margin: 0.25rem 0 0; font-size: 0.7rem; letter-spacing: 0.08em; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.srun-sheet__now { margin: 0 0 0.75rem; font-weight: 500; }
.srun-sheet .srun-values { flex-direction: column; gap: 0; }
.srun-sheet .srun-value { padding: 8px 0; border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)); }
.srun-value__items { margin: 4px 0 0; padding-inline-start: 1.25rem; }
.srun-value__item--now { color: rgb(var(--v-theme-primary)); font-weight: 500; }
.srun-value__text { margin-inline-start: 6px; }
.srun-peek {
  flex: 1; min-width: 0; min-height: 36px; border: 0; border-inline-start: 2px solid rgb(var(--v-theme-primary));
  background: none; padding: 0 8px; text-align: start; font-size: 0.875rem; color: inherit; cursor: pointer;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.srun-peek--open { white-space: pre-line; overflow-wrap: anywhere; }
.srun-peek__label { color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.srun-ahead { list-style: none; margin: 0 0 0.75rem; padding: 0.5rem 0 0; border-top: 1px dashed rgba(var(--v-border-color), var(--v-border-opacity)); }
.srun-ahead__step {
  display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 0; border: 0; background: none;
  text-align: start; font-size: 0.95rem; cursor: pointer; color: rgba(var(--v-theme-on-surface), 0.55);
}
.srun-ahead__step--in { color: rgb(var(--v-theme-on-surface)); }
.srun-ahead__step--in .v-icon { color: rgb(var(--v-theme-primary)); }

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
