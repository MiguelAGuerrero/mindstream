<script setup>
// A column beside the pad, shown while another tool is waiting on a reply (a
// "think" request). Think on the pad as usual, then send back what came of it
// (slice 5): the words (the pad's prose is suggested for you), a link if the
// thinking made or found one, and steps when it came to some (list lines on the
// pad are suggested), written in the steps editor (Revision 121: values in
// braces, "For every …:" with lines indented under it; they go as prompts with
// their own steps, and the tool that asked reads them as lines again). Or ask back a sharper question, or drop it. Every way
// out, and "Back to …" (which leaves it waiting), returns to the item that
// asked. It is its own column so it never takes height from the pad, and
// renders nothing when no one is waiting.
import { computed, ref, watch } from "vue";
import { usePadStore } from "../store/padStore";
import { useDecomposeHandoff } from "../composables/useDecomposeHandoff";
import { itemsFromPadText, proseFromPadText } from "../domain/decomposeReturn.js";
import { stepsOfLines } from "../../handoff/steps.js";
import StepsEditor from "../../views/StepsEditor.vue";
import { getTool } from "../../handoff/toolRegistry.js";

const padStore = usePadStore();
const decompose = useDecomposeHandoff();

const words = ref("");
const draft = ref("");
const linkName = ref("");
const linkWhere = ref("");
// Until you type in a field, it follows the pad.
const touched = ref({ words: false, steps: false });
const padText = computed(() => padStore.currentPad?.doc?.text ?? "");

watch(
  () => decompose.open.value?.id,
  () => {
    touched.value = { words: false, steps: false };
    words.value = proseFromPadText(padText.value);
    draft.value = itemsFromPadText(padText.value).join("\n");
    linkName.value = linkWhere.value = "";
  },
  { immediate: true },
);
watch(padText, (text) => {
  if (!touched.value.words) words.value = proseFromPadText(text);
  if (!touched.value.steps) draft.value = itemsFromPadText(text).join("\n");
});

const count = computed(() => stepsOfLines(draft.value).length);
const canSend = computed(() => !!words.value.trim() || !!linkWhere.value.trim() || count.value > 0);
// A one-way Send has no one to reply to: the pad is simply the work (Revision 56).
const handoff = computed(() => (decompose.open.value?.oneWay ? null : decompose.open.value));
// What asked, named through the shell's registry (never hard-coded here).
const askerName = computed(() => getTool(handoff.value?.replyTo?.tool)?.name ?? "another tool");
const contextLine = computed(() => (handoff.value?.context ?? []).join(" › "));

function onWords(event) {
  touched.value = { ...touched.value, words: true };
  words.value = event.target.value;
}
function onSteps(text) {
  touched.value = { ...touched.value, steps: true };
  draft.value = text;
}
const link = () => (linkWhere.value.trim() ? { name: linkName.value, where: linkWhere.value } : null);
function send() {
  decompose.replyWith({ words: words.value, link: link(), steps: draft.value });
}
function askBack() {
  decompose.replyWith({ words: words.value, question: true });
}

function jumpToReply() {
  const field = document.getElementById("reply-words");
  field?.scrollIntoView({ behavior: "smooth", block: "center" });
  field?.focus({ preventScroll: true });
}
</script>

<template>
  <!-- Phones: the panel sits below the page, so a thin strip on top says what
       asked and jumps to the reply (Revision 29: one tool per screen). -->
  <v-col v-if="handoff" cols="12" class="decompose-strip-col d-md-none">
    <div class="decompose-strip" role="note">
      <v-icon icon="mdi-reply" size="16" />
      <span class="decompose-strip__text">Asked by {{ askerName }}: <strong>{{ handoff.text }}</strong></span>
      <v-btn size="small" variant="outlined" color="primary" @click="jumpToReply">Reply</v-btn>
    </div>
  </v-col>
  <v-col v-if="handoff" cols="12" md="auto" class="decompose-col">
    <aside class="decompose-panel" :aria-label="`Reply to ${askerName}`">
      <header class="decompose-panel__head">
        <span class="decompose-panel__eyebrow">ASKED BY {{ askerName.toUpperCase() }}</span>
        <span class="decompose-panel__task" :title="handoff.text">{{ handoff.text }}</span>
        <span v-if="contextLine" class="decompose-panel__notes" :title="contextLine">{{ contextLine }}</span>
        <v-btn class="decompose-panel__back" size="small" variant="text" prepend-icon="mdi-arrow-u-left-top" @click="decompose.backToAsker()">
          Back to {{ askerName }}
        </v-btn>
      </header>

      <label class="decompose-panel__label" for="reply-words">What came of it, in your words</label>
      <textarea
        id="reply-words"
        class="decompose-panel__input decompose-panel__input--words"
        :value="words"
        placeholder="What you think now, what you decided, or what you found"
        @input="onWords"
      />

      <label class="decompose-panel__label" for="reply-link">A link or a place (optional)</label>
      <input id="reply-link" v-model="linkWhere" class="decompose-panel__line" placeholder="https://… or where it is" />
      <input v-if="linkWhere.trim()" v-model="linkName" class="decompose-panel__line" aria-label="Its name" placeholder="Its name (optional)" />

      <p class="decompose-panel__label">Steps, one per line (optional)</p>
      <StepsEditor class="decompose-panel__steps" :model-value="draft" label="Steps, one per line" placeholder="First small step&#10;Next step" @update:model-value="onSteps" />

      <footer class="decompose-panel__actions">
        <v-btn color="primary" variant="flat" block :disabled="!canSend" @click="send">
          Send back to {{ askerName }}<template v-if="count"> · {{ count }} {{ count === 1 ? "step" : "steps" }}</template>
        </v-btn>
        <v-btn variant="outlined" block size="small" :disabled="!words.trim()" title="Send your words back as a sharper question" @click="askBack">
          Ask back instead
        </v-btn>
        <v-btn variant="text" block size="small" @click="decompose.drop()">Drop and go back</v-btn>
      </footer>
    </aside>
  </v-col>
</template>

<style scoped>
.decompose-strip-col {
  order: -1;
  padding-bottom: 0;
}

.decompose-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border: 1px solid rgba(var(--v-theme-primary), 0.4);
  border-radius: 8px;
  background: rgba(var(--v-theme-primary), 0.08);
  font-size: 0.85rem;
}

.decompose-strip__text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.decompose-col {
  display: flex;
  flex-direction: column;
  min-height: 0;
  /* A fixed-width side column: the pad keeps the rest of the row. */
  flex: 0 0 340px;
  width: 340px;
  max-width: 100%;
}

.decompose-panel {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  gap: 8px;
  padding: 14px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 8px;
  background: rgb(var(--v-theme-surface));
}

.decompose-panel__head {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.decompose-panel__eyebrow {
  font-size: 0.65rem;
  letter-spacing: 0.16em;
  font-weight: 600;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.decompose-panel__task {
  font-weight: 600;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.decompose-panel__notes {
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  overflow-wrap: anywhere;
}

.decompose-panel__label {
  margin-top: 6px;
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.decompose-panel__steps :deep(.cm-editor) {
  min-height: 6em;
  max-height: 40vh;
}

.decompose-panel__input {
  flex: 1 1 auto;
  min-height: 8rem;
  resize: none;
  padding: 10px 12px;
  font: inherit;
  font-family: var(--font-sans);
  line-height: 1.5;
  color: rgb(var(--v-theme-on-surface));
  background: transparent;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 6px;
}

.decompose-panel__input--words {
  min-height: 6rem;
}

.decompose-panel__line {
  padding: 8px 12px;
  font: inherit;
  font-family: var(--font-sans);
  color: rgb(var(--v-theme-on-surface));
  background: transparent;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 6px;
}

.decompose-panel__back {
  align-self: flex-start;
  margin-top: 4px;
}

.decompose-panel__line:focus-visible,
.decompose-panel__input:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 1px;
}

.decompose-panel__actions {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

@media (max-width: 959px) {
  .decompose-col {
    flex: 0 0 auto;
    width: 100%;
  }

  .decompose-panel__input {
    min-height: 7rem;
  }
}
</style>
