<script setup>
// Where the pad landed (roadmap Revision 95): Answered or Decided, in a line, at the top of the pad, and the sheet
// that states it. The pad keeps refining; a later answer replaces this one, and the earlier one stays in its history.
// Save and Take back carry Undo. The sheet is opened from the band's Change, or from ThinkPad's ⋯ (sessionUi).
import { computed, reactive, ref, watch } from "vue";
import { usePadStore } from "../store/padStore";
import { useSessionUi } from "../composables/useSessionUi";
import { answerOf, refinedSince } from "../domain/answer";

const padStore = usePadStore();
const sessionUi = useSessionUi();

const answer = computed(() => answerOf(padStore.currentPad));
const refined = computed(() => refinedSince(padStore.currentPad));
const LABEL = { answered: "Answered", decided: "Decided" };
const day = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

const form = reactive({ kind: "answered", text: "" });
watch(
  () => sessionUi.answerSheetOpen,
  (open) => {
    if (!open) return;
    form.kind = answer.value?.kind ?? "answered";
    form.text = answer.value?.text ?? "";
  },
);

const undoText = ref("");
function save() {
  if (!form.text.trim()) return;
  const changed = padStore.stateAnswer({ kind: form.kind, text: form.text });
  sessionUi.answerSheetOpen = false;
  if (changed) undoText.value = LABEL[form.kind];
}
function takeBack() {
  const changed = padStore.takeBackAnswer();
  sessionUi.answerSheetOpen = false;
  if (changed) undoText.value = "Answer taken back";
}
function undo() {
  padStore.undoAnswer();
  undoText.value = "";
}
</script>

<template>
  <div v-if="answer" class="pad-answer" role="note" aria-label="Where this pad landed">
    <div class="pad-answer__text">
      <span class="pad-answer__label text-label-medium">{{ LABEL[answer.kind] }} · {{ day(answer.at) }}<template v-if="refined"> · refined since</template></span>
      <span class="pad-answer__words">{{ answer.text }}</span>
    </div>
    <v-btn variant="text" size="small" @click="sessionUi.answerSheetOpen = true">Change</v-btn>
  </div>

  <v-dialog v-model="sessionUi.answerSheetOpen" max-width="520" scrim="rgba(0,0,0,0.35)">
    <v-card rounded="lg" variant="outlined" aria-label="State the answer">
      <v-card-title class="px-6 pt-6 pb-1 text-wrap">Where did this pad land?</v-card-title>
      <v-card-text class="px-6 py-3">
        <v-btn-toggle v-model="form.kind" mandatory divided variant="outlined" class="pad-answer__kinds mb-3" aria-label="Kind">
          <v-btn value="answered">Answered</v-btn>
          <v-btn value="decided">Decided</v-btn>
        </v-btn-toggle>
        <v-textarea v-model="form.text" label="The answer, in a line" variant="outlined" rows="2" auto-grow hide-details autofocus autocapitalize="sentences" />
        <p class="text-body-small text-medium-emphasis mt-2 mb-0">The pad stays open to refine. A later answer replaces this one; this one stays in its history.</p>
      </v-card-text>
      <v-card-actions class="px-6 pb-5">
        <v-btn v-if="answer" variant="text" @click="takeBack">Take back</v-btn>
        <v-spacer />
        <v-btn variant="text" @click="sessionUi.answerSheetOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!form.text.trim()" @click="save">Save</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-snackbar :model-value="!!undoText" timeout="6000" location="bottom" @update:model-value="(v) => { if (!v) undoText = ''; }">
    {{ undoText }}
    <template #actions>
      <v-btn variant="text" color="primary" @click="undo">Undo</v-btn>
    </template>
  </v-snackbar>
</template>

<style scoped>
.pad-answer {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 8px 12px 12px;
  padding: 10px 8px 10px 12px;
  border: 1px solid rgb(var(--v-theme-primary));
  border-radius: 8px;
}
.pad-answer__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1 1 auto;
  min-width: 0;
}
.pad-answer__label {
  color: rgb(var(--v-theme-primary));
}
.pad-answer__words {
  font-size: 1rem;
  overflow-wrap: anywhere;
}
.pad-answer__kinds {
  width: 100%;
}
.pad-answer__kinds .v-btn {
  flex: 1 1 0;
}
</style>
