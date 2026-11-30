<script setup>
// The run card (slice 3): Focus's card, now showing the step the run is on and
// only that step. The filled button is Next (Done when that press ends the
// run; "It's happened" on a wait). Beside it, the moves: Back, Step in, Step
// out, Decompose (break this step into smaller ones), and Pause (Park) with an
// optional note. A step that gives a value has its field; a decision its
// choices. End (×) ends the whole run where it stands.
//
// Slice 4: the step's words show the values it reads in place; a values row
// lists what the run has been given; inside a For each, the item this round is
// on; a step that gives a list a For each goes over has a list editor; on an In
// any order block, its parts to choose from; on a wait, since when.
import { computed } from "vue";
import ListField from "./ListField.vue";

const props = defineProps({
  /** The card (runViews.runCard): the engine's runnerView plus Focus's own lines. */
  card: { type: Object, required: true },
  expanded: { type: Boolean, default: false },
  /** The tool this run was sent to for steps and has not come back from ("" when none). */
  awaitingTool: { type: String, default: "" },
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
  "open-awaiting",
  "cancel-awaiting",
  "type",
  "choose",
  "take-part",
]);

const c = computed(() => props.card);
const nextLabel = computed(() =>
  c.value.next === "done" ? "Done" : c.value.next === "itsHappened" ? "It’s happened" : c.value.next === "take" ? `${c.value.choose?.take?.resume ? "Resume" : "Start"} ${c.value.choose?.take?.words ?? "part"}` : "Next",
);
const nextIcon = computed(() => (c.value.next === "done" ? "mdi-check" : "mdi-arrow-right"));
/** The fields under the step: a decision's own field is its choices (or a free answer). */
const fields = computed(() => c.value.fields.filter((f) => !(c.value.decision?.options.length && f.name === c.value.decision.name)));
const values = computed(() => c.value.values.filter((v) => !v.each && !c.value.fields.some((f) => f.name === v.name)));
const PART_STATE = { here: "you are here", down: "put down", waiting: "waiting", new: "not started", finished: "done", stopped: "stopped" };
const openPart = (p) => p.state !== "finished" && p.state !== "stopped";
</script>

<template>
  <div class="srun-wrap">
    <v-card class="srun-note" rounded="lg" elevation="4">
      <!-- trail + level controls -->
      <div class="srun-top">
        <div class="srun-trail" :title="c.trail">{{ c.trail }}</div>
        <v-spacer />
        <v-btn icon="mdi-send-outline" size="small" variant="text" aria-label="Send to…" title="Send this step elsewhere (one-way)" @click="emit('send')" />
        <v-btn
          :icon="expanded ? 'mdi-arrow-collapse' : 'mdi-arrow-expand'"
          size="small"
          variant="text"
          :aria-label="expanded ? 'Collapse' : 'Expand'"
          @click="emit('toggle-expand')"
        />
        <v-btn size="small" variant="text" prepend-icon="mdi-pause-circle-outline" aria-label="Pause" @click="emit('pause')">Pause</v-btn>
        <v-btn icon="mdi-close" size="small" variant="text" aria-label="End run" title="End this run where it stands" @click="emit('end')" />
      </div>

      <!-- the step -->
      <div class="srun-body">
        <div v-if="c.reason" class="srun-waiting">
          <v-chip size="small" variant="tonal" color="warning" prepend-icon="mdi-pause-circle-outline" closable @click:close="emit('dismiss-reason')">
            Was waiting on: {{ c.reason }}
          </v-chip>
        </div>
        <div v-if="awaitingTool" class="srun-waiting">
          <v-chip
            size="small"
            variant="tonal"
            color="primary"
            prepend-icon="mdi-timer-sand"
            closable
            close-label="Stop waiting"
            @click="emit('open-awaiting')"
            @click:close="emit('cancel-awaiting')"
          >
            Waiting on {{ awaitingTool }} for steps · open
          </v-chip>
        </div>
        <p class="srun-eyebrow">{{ c.waiting ? "WAITING FOR" : "FOCUSING ON" }}</p>
        <p v-if="c.each" class="srun-each" aria-label="For each">{{ c.each.name }} {{ c.each.n }} of {{ c.each.of }}: <strong>{{ c.each.text }}</strong></p>
        <h2 class="srun-focus">{{ c.shown }}</h2>
        <p v-if="c.waiting" class="srun-notes text-medium-emphasis">Waiting{{ c.waitingSince ? ` since ${c.waitingSince}` : "" }}. Press “It’s happened” when it has.</p>
        <p v-if="c.notes" class="srun-notes text-medium-emphasis text-truncate" :title="c.notes">{{ c.notes }}</p>
        <p v-if="c.lastOfRound" class="srun-notes text-medium-emphasis">Last step of this round</p>
        <ul v-if="values.length" class="srun-values" aria-label="Values">
          <li v-for="v in values" :key="`${v.level}:${v.name}`" class="srun-value">
            <span class="srun-value__name">{{ v.name }}</span> {{ v.text }}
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
          <v-btn v-for="option in c.decision.options" :key="option" color="primary" variant="tonal" class="srun-decide__option" @click="emit('choose', option)">
            {{ option }}
          </v-btn>
        </div>
      </div>

      <div class="srun-moves" role="group" aria-label="Moves">
        <v-btn v-if="c.canBack" size="small" variant="text" prepend-icon="mdi-arrow-left" @click="emit('back')">Back</v-btn>
        <v-btn v-if="c.moves.stepOut" size="small" variant="text" prepend-icon="mdi-arrow-up" :title="`Leave ${c.moves.stepOut.name}`" @click="emit('step-out')">Step out</v-btn>
        <v-btn v-if="c.moves.stepIn" size="small" variant="text" prepend-icon="mdi-arrow-down" @click="emit('step-in')">Step in</v-btn>
        <v-btn v-if="c.canDecompose" size="small" variant="text" prepend-icon="mdi-arrow-down-circle-outline" @click="emit('decompose')">Decompose</v-btn>
      </div>

      <div class="srun-resolve-row">
        <v-btn class="srun-resolve" color="primary" variant="flat" :prepend-icon="nextIcon" :disabled="c.next === 'edge'" @click="emit('next')">
          {{ nextLabel }}
        </v-btn>
      </div>
    </v-card>
  </div>
</template>

<style scoped>
.srun-wrap {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
}

.srun-note {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 460px;
  max-height: 90vh;
  padding: 1.5rem;
  background-color: rgb(var(--v-theme-surface));
  border-top: 4px solid rgb(var(--v-theme-primary));
}


.srun-top {
  display: flex;
  align-items: center;
  min-height: 32px;
  margin-bottom: 0.5rem;
}

.srun-trail {
  /* Hidden when the RunTrail panel is showing the same ancestors in full;
     FocusRunnerPage's @container block owns that decision and hands the answer
     down as a custom property. The fallback keeps the trail visible in rail
     view and anywhere the variable was never declared. */
  display: var(--focus-trail-inline, block);
  font-size: 0.8125rem;
  font-weight: 500;
  color: rgba(var(--v-theme-on-surface), 0.55);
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
  font-weight: 700;
  margin: 0 0 0.4rem;
  color: rgba(var(--v-theme-on-surface), 0.45);
}

.srun-focus {
  font-size: clamp(1.4rem, 4.5vw, 2.4rem);
  line-height: 1.3;
  font-weight: 600;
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
  font-weight: 700;
  color: rgba(var(--v-theme-on-surface), 0.55);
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
  color: rgba(var(--v-theme-on-surface), 0.55);
}

.srun-value__name::after {
  content: ":";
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
  color: rgba(var(--v-theme-on-surface), 0.5);
}

.srun-part__state {
  flex-shrink: 0;
  font-size: 0.78rem;
  color: rgba(var(--v-theme-on-surface), 0.55);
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
