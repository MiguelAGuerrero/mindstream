<script setup>
// A run made by "the same steps for each" shown as a document (roadmap
// Revision 65): a section per item, each step's answer in place, the step the
// run is on open for writing. The same run as the card: "One at a time" shows
// it there, and nothing is lost by switching. Reads `writeView`; writes only
// through the events (the page calls the runbook store).
import { computed } from "vue";

const props = defineProps({
  /** writeView(data, runId). */
  view: { type: Object, required: true },
  canBack: { type: Boolean, default: false },
  /** The tool that asked for this writing, to say where it goes ("" when nobody asked). */
  asker: { type: String, default: "" },
});
const emit = defineEmits(["type", "next", "back", "go", "one-at-a-time", "pause", "end"]);
/** An item before the one the run is on: tapping it goes back to it (every answer stays). */
const canGo = (n) => !!v.value.at && n < v.value.at.section;

const v = computed(() => props.view);
const steps = computed(() => v.value.sections[0]?.answers.length ?? 0);
const current = computed(() => (v.value.at ? v.value.sections[v.value.at.section]?.answers[v.value.at.step] ?? null : null));
const last = computed(() => !!v.value.at && v.value.at.section === v.value.of - 1 && v.value.at.step === steps.value - 1);
const nextLabel = computed(() => {
  if (!v.value.at) return "Next";
  if (last.value) return props.asker ? `Finish and send to ${props.asker}` : "Finish";
  const { section, step } = v.value.at;
  return step < steps.value - 1 ? "Next" : `Next: ${v.value.sections[section + 1]?.text ?? ""}`;
});
</script>

<template>
  <article class="write-doc" aria-label="Writing as a document">
    <div class="write-doc__bar">
      <div class="write-doc__toggle" role="group" aria-label="How to show it">
        <button type="button" class="write-doc__mode write-doc__mode--on" aria-pressed="true">Document</button>
        <button type="button" class="write-doc__mode" aria-pressed="false" @click="emit('one-at-a-time')">One at a time</button>
      </div>
      <v-btn icon="mdi-pause-circle-outline" size="small" variant="text" aria-label="Pause" title="Pause (it stays on the queue)" @click="emit('pause')" />
      <v-btn icon="mdi-close" size="small" variant="text" aria-label="End run" title="End this run where it stands" @click="emit('end')" />
    </div>

    <header class="write-doc__head">
      <p class="text-body-small text-medium-emphasis write-doc__meta">{{ asker ? `For ${asker} · ` : "" }}{{ v.written }} of {{ v.of }} written</p>
      <h1 class="text-title-medium write-doc__subject">{{ v.subject }}</h1>
    </header>

    <section
      v-for="(s, n) in v.sections"
      :key="n"
      class="write-doc__section"
      :class="{ 'write-doc__section--current': s.state === 'current' }"
      :aria-label="s.text"
    >
      <h2 class="text-title-medium write-doc__item">
        <button v-if="canGo(n)" type="button" class="write-doc__go" :aria-label="`Go back to ${s.text}`" @click="emit('go', n)">
          {{ s.text }}<v-icon icon="mdi-pencil-outline" size="16" class="write-doc__go-icon" />
        </button>
        <template v-else>{{ s.text }}</template>
      </h2>
      <template v-if="s.state === 'current'">
        <div v-for="(a, k) in s.answers" :key="k" class="write-doc__answer">
          <p class="text-label-medium write-doc__prompt" :class="{ 'write-doc__prompt--on': a.current }">{{ a.prompt }}</p>
          <v-textarea
            v-if="a.current"
            :model-value="a.text"
            :aria-label="`${a.prompt} (${s.text})`"
            variant="outlined"
            rows="3"
            auto-grow
            hide-details
            autofocus
            @update:model-value="emit('type', { name: a.name, text: $event })"
          />
          <p v-else-if="a.text" class="write-doc__text">{{ a.text }}</p>
        </div>
      </template>
      <template v-else-if="s.answers.some((a) => a.text.trim())">
        <div v-for="(a, k) in s.answers.filter((x) => x.text.trim())" :key="k" class="write-doc__answer">
          <p v-if="steps > 1" class="text-label-medium text-medium-emphasis write-doc__prompt">{{ a.prompt }}</p>
          <p class="write-doc__text">{{ a.text }}</p>
        </div>
      </template>
      <p v-else class="text-body-medium text-medium-emphasis write-doc__empty">Not written yet</p>
    </section>

    <div v-if="current" class="write-doc__foot">
      <v-btn v-if="canBack" variant="outlined" @click="emit('back')">Back</v-btn>
      <v-btn color="primary" variant="flat" class="write-doc__next" @click="emit('next')">{{ nextLabel }}</v-btn>
    </div>
  </article>
</template>

<style scoped>
.write-doc {
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
  padding: 8px 16px 24px;
  display: flex;
  flex-direction: column;
}
.write-doc__bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
}
.write-doc__toggle {
  flex: 1 1 auto;
  display: flex;
  height: 36px;
  border: 1px solid var(--ms-border);
  border-radius: 8px;
  overflow: hidden;
}
.write-doc__mode {
  flex: 1 1 0;
  min-height: 36px;
  border: 0;
  background: transparent;
  color: rgb(var(--v-theme-on-surface));
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}
.write-doc__mode + .write-doc__mode {
  border-left: 1px solid var(--ms-border);
}
.write-doc__mode--on {
  color: rgb(var(--v-theme-primary));
  font-weight: 500;
}
.write-doc__head {
  padding: 12px 0 4px;
}
.write-doc__meta,
.write-doc__subject {
  margin: 0;
}
.write-doc__section {
  padding: 14px 0;
  border-bottom: 1px solid var(--ms-border);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.write-doc__section:last-of-type {
  border-bottom: 0;
}
.write-doc__item {
  margin: 0;
}
.write-doc__go {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.write-doc__go-icon {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.write-doc__section--current .write-doc__item {
  color: rgb(var(--v-theme-primary));
}
.write-doc__answer {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.write-doc__prompt {
  margin: 0;
}
.write-doc__prompt--on {
  color: rgb(var(--v-theme-primary));
}
.write-doc__text {
  margin: 0;
  white-space: pre-wrap;
  line-height: 1.5;
}
.write-doc__empty {
  margin: 0;
}
.write-doc__foot {
  position: sticky;
  bottom: 0;
  display: flex;
  gap: 8px;
  padding: 12px 0;
  background: rgb(var(--v-theme-surface));
  border-top: 1px solid var(--ms-border);
}
.write-doc__next {
  flex: 1 1 auto;
}
</style>
