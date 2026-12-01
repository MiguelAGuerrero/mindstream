<script setup>
// The synthesis board (Revision 56). Synthesize opens on the material: the
// draft's paragraphs and marked words in a tray at the bottom, themes above,
// and the thesis on top. Tap a card, then a theme, to quote it there (or
// "+ Theme" to start one with it); tap two quotes to say how they connect.
// The board is a view of the thread's text (themes are "# " lines, quotes are
// snapshot quotes); "Text" shows that text. The thesis is what Resolve sends up.
import { computed, nextTick, ref, watch } from "vue";
import { readBoard, placeQuote, addLine, renameTheme, removeItem, removeTheme, quotedTimes } from "../domain/synthesisBoard";

const props = defineProps({
  /** The synthesis thread's doc. */
  doc: { type: Object, default: null },
  /** The tray: [{ key, sourceId, text, tag }]. */
  material: { type: Array, default: () => [] },
  thesis: { type: String, default: "" },
});
const emit = defineEmits(["write", "thesis", "text"]);

const board = computed(() => readBoard(props.doc));
const times = computed(() => quotedTimes(board.value));
const unused = computed(() => props.material.filter((m) => !times.value.get(m.text)).length);
const TAG = { question: "?", expand: "!", converge: "⚑", source: "§" };

// What is picked up: a tray card (to place), or a quote on the board (to connect or remove).
const card = ref(null);
const quote = ref(null); // { themeIndex, itemIndex }
const linking = ref(null); // { themeIndex }
const linkText = ref("");
const naming = ref(null);
const nameText = ref("");
const linkField = ref(null);
const nameField = ref(null);

watch(() => props.doc, () => { quote.value = null; });

function write(next) {
  if (next !== board.value) emit("write", next);
}
function pickCard(m) {
  quote.value = null;
  linking.value = null;
  card.value = card.value?.key === m.key ? null : m;
}
function dropInto(themeIndex) {
  if (!card.value) return;
  write(placeQuote(board.value, { source: { id: card.value.sourceId, text: card.value.text }, themeIndex }));
  card.value = null;
}
function newTheme() {
  if (!card.value) return;
  const next = placeQuote(board.value, { source: { id: card.value.sourceId, text: card.value.text }, newTheme: "" });
  card.value = null;
  write(next);
  startNaming(next.themes.length - 1, "");
}
function tapQuote(themeIndex, itemIndex) {
  card.value = null;
  const q = quote.value;
  if (q && (q.themeIndex !== themeIndex || q.itemIndex !== itemIndex)) {
    linking.value = { themeIndex };
    linkText.value = "";
    nextTick(() => linkField.value?.focus());
    return;
  }
  quote.value = q ? null : { themeIndex, itemIndex };
}
function addLink() {
  const words = linkText.value.trim();
  if (words && linking.value) write(addLine(board.value, { themeIndex: linking.value.themeIndex, text: words }));
  linking.value = null;
  quote.value = null;
}
function removePicked() {
  if (!quote.value) return;
  write(removeItem(board.value, quote.value));
  quote.value = null;
}
function startNaming(i, name) {
  naming.value = i;
  nameText.value = name;
  nextTick(() => nameField.value?.[0]?.focus?.() ?? nameField.value?.focus?.());
}
function finishNaming() {
  if (naming.value === null) return;
  write(renameTheme(board.value, { themeIndex: naming.value, name: nameText.value }));
  naming.value = null;
}
function dropTheme(i) {
  write(removeTheme(board.value, { themeIndex: i }));
}
const picked = (t, i) => quote.value && quote.value.themeIndex === t && quote.value.itemIndex === i;

// The thesis is kept as it is typed (a short pause between saves).
const thesisText = ref(props.thesis);
watch(() => props.thesis, (v) => { if (v !== thesisText.value) thesisText.value = v; });
let thesisTimer = null;
function onThesis() {
  clearTimeout(thesisTimer);
  thesisTimer = setTimeout(() => emit("thesis", thesisText.value), 300);
}
</script>

<template>
  <div class="sboard">
    <div class="sboard__thesis">
      <textarea
        v-model="thesisText"
        rows="2"
        class="sboard__thesis-field"
        placeholder="Thesis: what do these add up to?"
        aria-label="Thesis"
        @input="onThesis"
        @blur="emit('thesis', thesisText)"
      />
      <div class="sboard__flow">
        <span class="sboard__flow-icons" aria-hidden="true">
          <v-icon icon="mdi-file-document-multiple-outline" size="14" />
          <v-icon icon="mdi-arrow-right" size="14" />
          <v-icon icon="mdi-format-quote-close" size="14" />
        </span>
        <span>replaces the draft</span>
        <v-spacer />
        <button type="button" class="sboard__text" aria-label="Show as text" @click="emit('text')">Text</button>
      </div>
    </div>

    <div class="sboard__themes">
      <div v-if="board.loose.length" class="sboard__theme sboard__theme--loose">
        <template v-for="(it, i) in board.loose" :key="`l${i}`">
          <p class="sboard__line">{{ it.text }}</p>
        </template>
      </div>
      <section
        v-for="(t, ti) in board.themes"
        :key="`t${ti}`"
        class="sboard__theme"
        :class="{ 'sboard__theme--target': card }"
        :aria-label="`Theme: ${t.name}`"
        @click="card && dropInto(ti)"
      >
        <header class="sboard__name">
          <span aria-hidden="true" class="sboard__hash">#</span>
          <input
            v-if="naming === ti"
            ref="nameField"
            v-model="nameText"
            class="sboard__name-field"
            placeholder="Name this theme"
            aria-label="Theme name"
            @keydown.enter.prevent="finishNaming"
            @blur="finishNaming"
            @click.stop
          >
          <button v-else type="button" class="sboard__name-btn" :aria-label="`Rename ${t.name}`" @click.stop="startNaming(ti, t.name)">{{ t.name }}</button>
          <v-btn icon="mdi-close" size="x-small" variant="text" :aria-label="`Remove theme ${t.name} (its quotes stay)`" @click.stop="dropTheme(ti)" />
        </header>
        <template v-for="(it, ii) in t.items" :key="`${ti}:${ii}`">
          <button
            v-if="it.kind === 'quote'"
            type="button"
            class="sboard__quote"
            :class="{ 'sboard__quote--picked': picked(ti, ii) }"
            :aria-pressed="!!picked(ti, ii)"
            @click.stop="card ? dropInto(ti) : tapQuote(ti, ii)"
          >{{ it.text }}</button>
          <p v-else class="sboard__line"><v-icon icon="mdi-swap-horizontal" size="14" /> {{ it.text }}</p>
        </template>
      </section>
      <button type="button" class="sboard__new" :class="{ 'sboard__new--target': card }" :disabled="!card" @click="newTheme">
        <v-icon icon="mdi-plus" size="16" /> Theme
      </button>
    </div>

    <div v-if="linking" class="sboard__bar" role="group" aria-label="Connect">
      <v-icon icon="mdi-swap-horizontal" size="18" />
      <input ref="linkField" v-model="linkText" class="sboard__bar-field" placeholder="How do they connect?" aria-label="How do they connect?" @keydown.enter.prevent="addLink">
      <v-btn icon="mdi-check" size="small" variant="text" aria-label="Add connection" :disabled="!linkText.trim()" @click="addLink" />
      <v-btn icon="mdi-close" size="small" variant="text" aria-label="Cancel connection" @click="linking = null; quote = null" />
    </div>
    <div v-else-if="quote" class="sboard__bar" role="group" aria-label="Quote">
      <span class="sboard__bar-hint"><v-icon icon="mdi-swap-horizontal" size="16" /> another quote</span>
      <v-spacer />
      <v-btn size="small" variant="text" prepend-icon="mdi-close" aria-label="Take this quote off" @click="removePicked">Take off</v-btn>
    </div>

    <div class="sboard__tray">
      <div class="sboard__tray-head">
        <span>Draft</span>
        <span v-if="material.length">{{ unused }} not used</span>
      </div>
      <div class="sboard__cards" role="list">
        <button
          v-for="m in material"
          :key="m.key"
          type="button"
          role="listitem"
          class="sboard__card"
          :class="{ 'sboard__card--picked': card?.key === m.key, 'sboard__card--used': times.get(m.text) }"
          :aria-pressed="card?.key === m.key"
          @click="pickCard(m)"
        >
          <span v-if="m.tag" class="sboard__tag">{{ TAG[m.tag] ?? "" }}</span>
          {{ m.text }}
          <span v-if="times.get(m.text)" class="sboard__n">×{{ times.get(m.text) }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sboard {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  --line: rgba(var(--v-border-color), var(--v-border-opacity));
}
.sboard__thesis { padding: 12px 16px 10px; border-bottom: 1px solid var(--line); display: grid; gap: 6px; }
.sboard__thesis-field {
  width: 100%;
  resize: none;
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 10px 12px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 1rem;
  outline: none;
}
.sboard__thesis-field:focus { border-color: rgb(var(--v-theme-primary)); }
.sboard__flow {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.sboard__text {
  min-height: 32px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.8125rem;
  cursor: pointer;
}
.sboard__themes { flex: 1; min-height: 0; overflow-y: auto; padding: 12px 16px; display: grid; gap: 12px; align-content: start; }
.sboard__theme { border: 1px solid var(--line); border-radius: 12px; padding: 8px 10px 10px; display: grid; gap: 6px; }
.sboard__theme--loose { border-style: dashed; }
.sboard__theme--target { border-color: rgb(var(--v-theme-primary)); border-style: dashed; cursor: copy; }
.sboard__name { display: flex; align-items: center; gap: 4px; font-weight: 500; }
.sboard__hash { color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.sboard__name-btn { flex: 1; min-width: 0; min-height: 32px; text-align: left; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 500; cursor: text; }
.sboard__name-field { flex: 1; min-width: 0; border: 0; border-bottom: 1px solid rgb(var(--v-theme-primary)); background: transparent; color: inherit; font: inherit; font-weight: 500; padding: 4px 0; outline: none; }
.sboard__quote {
  text-align: left;
  border: 0;
  border-left: 3px solid rgb(var(--v-theme-primary));
  border-radius: 0 6px 6px 0;
  padding: 6px 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}
.sboard__quote--picked { background: rgba(var(--v-theme-primary), 0.16); }
.sboard__line { margin: 0; padding-left: 8px; font-size: 0.875rem; font-style: italic; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.sboard__new { min-height: 44px; border: 1px dashed var(--line); border-radius: 12px; background: transparent; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); font: inherit; display: inline-flex; align-items: center; justify-content: center; gap: 4px; }
.sboard__new--target { border-color: rgb(var(--v-theme-primary)); color: rgb(var(--v-theme-primary)); cursor: pointer; }
.sboard__bar { display: flex; align-items: center; gap: 6px; margin: 0 12px 8px; padding: 4px 4px 4px 10px; border: 1px solid rgb(var(--v-theme-primary)); border-radius: 12px; }
.sboard__bar-field { flex: 1; min-width: 0; border: 0; background: transparent; color: inherit; font: inherit; outline: none; min-height: 36px; }
.sboard__bar-hint { display: inline-flex; align-items: center; gap: 4px; font-size: 0.8125rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.sboard__tray { flex: none; border-top: 1px solid var(--line); padding: 8px 0 12px; }
.sboard__tray-head { display: flex; justify-content: space-between; padding: 0 16px 6px; font-size: 0.75rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.sboard__cards { display: flex; gap: 8px; overflow-x: auto; padding: 4px 16px; scroll-snap-type: x mandatory; }
.sboard__card {
  position: relative;
  flex: none;
  width: 156px;
  min-height: 80px;
  max-height: 112px;
  overflow: hidden;
  text-align: left;
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 8px 10px;
  background: rgb(var(--v-theme-surface));
  color: inherit;
  font: inherit;
  font-size: 0.8125rem;
  line-height: 1.4;
  scroll-snap-align: start;
  cursor: pointer;
  transition: transform 0.15s, border-color 0.15s;
}
.sboard__card--picked { border-color: rgb(var(--v-theme-primary)); background: rgba(var(--v-theme-primary), 0.08); transform: translateY(-3px); }
.sboard__card--used { color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.sboard__tag { color: rgb(var(--v-theme-primary)); font-weight: 600; margin-right: 2px; }
.sboard__n { position: absolute; top: 4px; right: 6px; font-size: 0.75rem; font-weight: 600; color: rgb(var(--v-theme-primary)); }
@media (prefers-reduced-motion: reduce) { .sboard__card { transition: none; } }
</style>
