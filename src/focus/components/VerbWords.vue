<script setup>
// A step's words with its verb marked (roadmap Revision 120): when routines do the step's verb ("Skim" in "Skim the
// chapter"), the verb has a dotted underline and is a button that opens what Break down offers. Nothing runs until a
// routine is chosen there; the step can be answered as it stands. Unmarked, the words as they are.
import { computed } from "vue";

const props = defineProps({
  /** The step's words as shown. */
  words: { type: String, default: "" },
  /** Whether routines do its verb. */
  marked: { type: Boolean, default: false },
});
const emit = defineEmits(["open"]);

const parts = computed(() => {
  const m = /^(\s*)([A-Za-z][A-Za-z'-]*)([\s\S]*)$/.exec(props.words);
  return props.marked && m ? { lead: m[1], verb: m[2], rest: m[3] } : null;
});
</script>

<template>
  <template v-if="parts">{{ parts.lead }}<button type="button" class="verb-words" :aria-label="`Routines that ${parts.verb.toLowerCase()}`" :title="`Routines that ${parts.verb.toLowerCase()}`" @click="emit('open')">{{ parts.verb }}</button>{{ parts.rest }}</template>
  <template v-else>{{ words }}</template>
</template>

<style scoped>
.verb-words {
  font: inherit;
  color: rgb(var(--v-theme-primary));
  background: none;
  border: 0;
  padding: 0;
  margin: 0;
  cursor: pointer;
  text-decoration: underline dotted 2px;
  text-underline-offset: 4px;
  /* A tap target on a phone, without moving the line. */
  position: relative;
}
.verb-words::after { content: ""; position: absolute; inset: -10px -6px; }
</style>
