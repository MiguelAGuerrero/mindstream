<script setup>
// A routine shown through a view (roadmap Revision 79). The fields are an
// arrangement of a text someone else keeps: this component is given the slots
// (from `arrange` in ./views.js) and says which answer was typed. It knows no
// tool, no thread and no store.
import { reactive, ref, watch } from "vue";

const props = defineProps({
  /** `arrange(...)`'s result when ok: { slots: [{ id, label, items }] }. */
  arranged: { type: Object, required: true },
  /** The id of the view the slots belong to, and the views that can be switched to: [{ id, name }]. */
  view: { type: String, default: "line" },
  views: { type: Array, default: () => [] },
  /** What the given text is called above it. */
  givenLabel: { type: String, default: "The passage" },
});
const emit = defineEmits(["answer", "view", "text"]);

// What is being typed is kept here, so the cursor and a trailing space survive
// the round trip through the text (which keeps answers trimmed).
const drafts = reactive({});
const focused = ref(null);

watch(() => props.arranged, (a) => {
  for (const slot of a?.slots ?? []) {
    for (const item of slot.items) {
      if (!item.editable) continue;
      if (focused.value !== item.from && (drafts[item.from] ?? "").trim() !== item.text) drafts[item.from] = item.text;
    }
  }
}, { immediate: true, deep: true });

function onInput(from, event) {
  drafts[from] = event.target.value;
  emit("answer", { index: from, answer: event.target.value });
}
</script>

<template>
  <section class="rview" :class="`rview--${view}`" aria-label="Routine">
    <div class="rview__switch" role="group" aria-label="Show as">
      <button
        v-for="v in views"
        :key="v.id"
        type="button"
        class="rview__switch-btn"
        :class="{ 'rview__switch-btn--on': v.id === view }"
        :aria-pressed="v.id === view"
        @click="emit('view', v.id)"
      >{{ v.name }}</button>
      <button type="button" class="rview__switch-btn" aria-pressed="false" @click="emit('text')">Text</button>
    </div>

    <div class="rview__slots">
      <div v-for="slot in arranged.slots" :key="slot.id" class="rview__slot" :class="`rview__slot--${slot.id}`">
        <template v-for="item in slot.items" :key="String(item.from)">
          <div v-if="!item.editable" class="rview__item rview__item--given">
            <div class="rview__label">{{ givenLabel }}</div>
            <div class="rview__given">{{ item.text }}</div>
          </div>
          <div v-else class="rview__item" :class="{ 'rview__item--result': item.result }">
            <label class="rview__label" :for="`rview-${item.from}`">
              {{ item.prompt }}
              <span v-if="item.result" class="rview__result-tag">the result</span>
            </label>
            <textarea
              :id="`rview-${item.from}`"
              class="rview__field"
              rows="2"
              enterkeyhint="enter"
              :value="drafts[item.from]"
              @input="onInput(item.from, $event)"
              @focus="focused = item.from"
              @blur="focused = null"
            />
          </div>
        </template>
      </div>
    </div>
  </section>
</template>

<style scoped>
.rview {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  font-size: 1rem;
  line-height: 1.5;
  /* The view scrolls in its own box: a long routine never pushes its controls off the screen. */
  overflow-y: auto;
  box-sizing: border-box;
}

/* In a box of fixed height the parts keep their size and the box scrolls. */
.rview > * {
  flex: none;
}

.rview__switch {
  display: flex;
  align-self: flex-end;
  border: var(--ms-border);
  border-radius: 8px;
  overflow: hidden;
}

.rview__switch-btn {
  min-height: 40px;
  padding: 0 12px;
  border: 0;
  border-inline-start: var(--ms-border);
  background: transparent;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}

.rview__switch-btn:first-child {
  border-inline-start: 0;
}

/* The view in use: primary text, not a fill (Revision 49). */
.rview__switch-btn--on {
  color: rgb(var(--v-theme-primary));
  font-weight: 500;
}

.rview__slots {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
}

/* Side by side: two columns, the rest underneath across both. */
.rview--side-by-side .rview__slots {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 8px;
}

.rview--side-by-side .rview__slot--under {
  grid-column: 1 / -1;
}

.rview__slot {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.rview__item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.rview--side-by-side .rview__slot--left .rview__item,
.rview--side-by-side .rview__slot--right .rview__item {
  flex: 1;
  padding: 12px;
  border: var(--ms-border);
  border-radius: 12px;
}

.rview__label {
  font-size: 0.875rem;
  font-weight: 500;
  overflow-wrap: anywhere;
}

.rview__item--given .rview__label {
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.rview__result-tag {
  margin-inline-start: 6px;
  font-size: 0.75rem;
  font-weight: 400;
  color: rgb(var(--v-theme-primary));
}

.rview__given {
  overflow-wrap: anywhere;
}

.rview__field {
  width: 100%;
  box-sizing: border-box;
  min-height: 72px;
  padding: 10px 12px;
  border: var(--ms-border);
  border-radius: 12px;
  background: transparent;
  color: inherit;
  font: inherit;
  resize: none;
  field-sizing: content;
}

.rview--side-by-side .rview__slot--left .rview__field,
.rview--side-by-side .rview__slot--right .rview__field {
  flex: 1;
  min-height: 96px;
  padding: 0;
  border: 0;
  border-radius: 0;
}

.rview__field:focus {
  outline: 2px solid rgba(var(--v-theme-primary), 0.6);
  outline-offset: 2px;
}

.rview__item--result .rview__field {
  border-color: rgb(var(--v-theme-primary));
}
</style>
