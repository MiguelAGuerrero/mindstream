<script setup>
// Goals (route "goals", /goals; slice 5, roadmap Revision 59): work toward
// something you want to make, find out or decide, one guided step at a time.
// None of the routine underneath is shown here: its steps read in plain words
// (phrases.js, goalView.js), and "Look underneath" opens it in Routines.
//   list    /goals            open goals, set aside, done; Start a goal
//   wizard  (over the list)   Start a goal: one question per screen
//   goal    /goals?goal=<id>  where the goal stands: one step
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useRunbook } from "../runbook/useRunbook";
import { useGoalsStore } from "./store/goalsStore";
import { goalPlan, goalStep } from "./goalView";
import { STARTS_A_GOAL, goalsView, writtenSoFar } from "./goalModel";
import { SKELETONS, skeletonFor } from "./starters";
import { library } from "../engine/library";
import { readRun, routineNamed } from "../engine/run";

const route = useRoute();
const router = useRouter();
const rb = useRunbook();
const goals = useGoalsStore();
onMounted(() => goals.hydrate());

const loaded = computed(() => rb.ready && goals.ready);
const goalId = computed(() => (typeof route.query.goal === "string" ? route.query.goal : null));
const goal = computed(() => (goalId.value ? goals.goals[goalId.value] : null));
const listed = computed(() => (loaded.value ? goalsView(goals.goals) : []));
const open = computed(() => listed.value.filter((g) => g.status === "open"));
const aside = computed(() => listed.value.filter((g) => g.status === "aside"));
const done = computed(() => listed.value.filter((g) => g.status === "done"));
const where = (g) => {
  const v = g.runId && loaded.value ? goalStep(rb.data, g.runId) : null;
  return v && !v.ended ? v.step.text : "Ready to finish";
};
const KIND = { make: "Making something", find: "Finding something out", decide: "Deciding something" };
const ABOUT = { make: "A song, a site, an essay, a plan", find: "A question you need answered", decide: "A choice you need to make" };

const notice = ref("");
function said(r, ok = "") {
  if (r && !r.ok && r.reason !== "loading") notice.value = "That can’t be done right now.";
  else if (ok) notice.value = ok;
  return r;
}

// ── Start a goal (wizard 1) ──
const wizard = reactive({ open: false, at: 0, aim: "", kind: "", done: "", limit: "", from: "", cameFrom: "" });
const earlier = computed(() => listed.value.filter((g) => g.kind === wizard.kind && g.routineId && g.status !== "removed"));
const questions = computed(() => ["aim", "kind", "done", "limit", ...(earlier.value.length ? ["from"] : []), "plan"]);
const question = computed(() => questions.value[wizard.at]);
function startWizard() {
  Object.assign(wizard, { open: true, at: 0, aim: "", kind: "", done: "", limit: "", from: "", cameFrom: "" });
}
// "It can be a goal of its own": Start a goal with what a finished goal gave as the aim. Leaving it changes nothing.
function startFrom(g, output) {
  Object.assign(wizard, { open: true, at: 0, aim: output.words, kind: "", done: "", limit: "", from: "", cameFrom: g.id });
}
const canGoOn = computed(() => (question.value === "aim" ? !!wizard.aim.trim() : question.value === "kind" ? !!wizard.kind : true));
function wizardNext() {
  if (!canGoOn.value) return;
  if (wizard.at < questions.value.length - 1) wizard.at++;
}
const planPreview = computed(() => {
  if (!wizard.kind || !loaded.value) return [];
  const from = wizard.from ? goals.goals[wizard.from] : null;
  if (from?.routineId) return goalPlan(rb.data, from.routineId);
  const sk = skeletonFor(wizard.kind);
  const mine = routineNamed(rb.data, library().data.routines[sk.id]?.words ?? "");
  return mine ? goalPlan(rb.data, mine.id) : goalPlan(library().data, sk.id);
});
const fromMine = computed(() => {
  if (wizard.from) return true;
  const sk = wizard.kind && skeletonFor(wizard.kind);
  return !!(sk && routineNamed(rb.data, library().data.routines[sk.id]?.words ?? ""));
});
function beginGoal() {
  const r = said(goals.startGoal({ aim: wizard.aim, kind: wizard.kind, done: wizard.done, limit: wizard.limit, fromGoal: wizard.from || undefined, cameFrom: wizard.cameFrom || undefined }));
  if (!r?.ok) return;
  wizard.open = false;
  router.push({ name: "goals", query: { goal: r.id } });
}

// ── A goal: one step ──
const view = computed(() => (goal.value?.runId && loaded.value ? goalStep(rb.data, goal.value.runId) : null));
const answer = ref("");
const showPlan = ref(false);
const showWritten = ref(false);
const plan = computed(() => (goal.value && loaded.value ? goalPlan(rb.data, goal.value.routineId, goal.value.runId) : []));
const written = computed(() => writtenSoFar(goal.value));
// The field starts with what was given, else what was written here before (kept with the goal), else the wizard's
// answer for it. A question that gives nothing has its notes, kept the same way.
let opened = "";
let writingAt = null;
let writeTimer = null;
watch(
  () => [view.value?.key, view.value?.field?.name, goalId.value],
  () => {
    flushWritten();
    const v = view.value;
    const f = v?.field;
    const written = (v && goal.value?.notes?.[v.key]?.text) || "";
    const given = f ? (f.items.length ? f.items.join("\n") : f.text) : "";
    opened = given || written || (f && goal.value?.answers?.[f.name]) || "";
    answer.value = opened;
    writingAt = v && goal.value ? { id: goal.value.id, key: v.key, ask: v.step.text } : null;
  },
  { immediate: true },
);
// What is written is kept as it is written (a moment after the last key), so leaving or reloading loses nothing.
function flushWritten(always = false) {
  clearTimeout(writeTimer);
  writeTimer = null;
  if (writingAt && (always || answer.value !== opened)) {
    goals.noteStep({ id: writingAt.id, key: writingAt.key, text: answer.value, ask: writingAt.ask });
    opened = answer.value;
  }
}
watch(answer, () => {
  clearTimeout(writeTimer);
  writeTimer = setTimeout(flushWritten, 400);
});
const onHidden = () => document.visibilityState === "hidden" && flushWritten();
onMounted(() => document.addEventListener("visibilitychange", onHidden));
onBeforeUnmount(() => {
  document.removeEventListener("visibilitychange", onHidden);
  flushWritten();
});
// Opening a goal takes its run up (the one running put down).
watch(
  () => [loaded.value, goal.value?.runId],
  () => {
    const g = goal.value;
    if (!loaded.value || !g?.runId || g.status !== "open") return;
    const run = readRun(rb.data, g.runId);
    if (run && !run.endedAt && run.status !== "running") rb.resumeRun({ runId: g.runId, putDown: true });
  },
  { immediate: true },
);
function keepAnswer() {
  const v = view.value;
  if (!v?.field) return;
  const text = answer.value.trim();
  const items = v.field.list ? text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : undefined;
  rb.typeValue({ runId: v.runId, item: v.step.itemId, name: v.field.name, text, ...(items && { items }) });
}
function goOn() {
  const v = view.value;
  if (!v) return;
  if (v.canBegin) return said(rb.stepIn({ runId: v.runId }));
  flushWritten(true); // what was answered here is kept with the goal, to read back later
  keepAnswer();
  said(rb.nextStep({ runId: v.runId }));
  if (readRun(rb.data, v.runId)?.endedAt) said(goals.finishGoal({ id: goalId.value }), "Done. What it gave you is kept with the goal.");
}
function goBack() {
  flushWritten();
  if (view.value?.canBack) said(rb.backTo({ runId: view.value.runId }));
}
const nextLabel = computed(() => {
  const v = view.value;
  if (!v) return "Next";
  if (v.canBegin) return "Begin";
  if (v.step.kind === "each") return "Go through them";
  return v.ends ? "Finish" : "Next";
});
function setAside(id) {
  said(goals.setAsideGoal({ id }), "Set aside. It’s kept under “Set aside”.");
  router.push({ name: "goals" });
}
function remove(id) {
  said(goals.removeGoal({ id }), "Removed. Its steps are kept in Focus, where you can end them.");
  lastRemoved.value = id;
  router.push({ name: "goals" });
}
const lastRemoved = ref(null);
function undoRemove() {
  if (lastRemoved.value) said(goals.restoreGoal({ id: lastRemoved.value }));
  lastRemoved.value = null;
  notice.value = "";
}
function takeUp(id) {
  said(goals.takeUpGoal({ id }));
  router.push({ name: "goals", query: { goal: id } });
}
</script>

<template>
  <v-main>
    <v-container class="py-6 goals" style="max-width: 720px">
      <p v-if="!loaded" class="text-medium-emphasis">Opening…</p>

      <!-- A goal: where it stands, one step. -->
      <template v-else-if="goal">
        <nav class="goals__path" aria-label="Where you are">
          <v-btn variant="text" size="small" prepend-icon="mdi-arrow-left" class="goals__back" @click="router.push({ name: 'goals' })">Goals</v-btn>
          <span v-for="(c, i) in view?.crumbs.slice(1) ?? []" :key="i" class="goals__crumb">› {{ c.text }}<span v-if="c.of > 1" class="goals__count-of"> · {{ c.n }} of {{ c.of }}</span></span>
        </nav>
        <h1 class="goals__aim">{{ goal.aim }}</h1>
        <p class="goals__kind">{{ KIND[goal.kind] }}<template v-if="goals.goals[goal.cameFrom]"> · from <a class="goals__from-link" @click.prevent="router.push({ name: 'goals', query: { goal: goal.cameFrom } })" href="#">{{ goals.goals[goal.cameFrom].aim }}</a></template></p>

        <section v-if="goal.status === 'done' || view?.ended" class="goals__done" aria-label="What it gave you">
          <h2 class="goals__label">What it gave you</h2>
          <ul class="goals__list">
            <li v-for="o in goal.outputs" :key="o.id" class="goals__row">
              <span class="goals__row-words goals__written">{{ o.words }}</span>
              <a v-if="o.link" :href="o.link.where" target="_blank" rel="noopener noreferrer" class="goals__row-note">{{ o.link.name }}</a>
              <v-btn v-if="STARTS_A_GOAL.includes(o.type)" variant="outlined" size="small" class="goals__from" @click="startFrom(goal, o)">Start a goal from this</v-btn>
            </li>
            <li v-if="!goal.outputs.length" class="goals__row goals__row-note">Nothing was kept.</li>
          </ul>
          <template v-if="written.length">
            <h2 class="goals__label">What you wrote along the way</h2>
            <ul class="goals__list">
              <li v-for="(w, i) in written" :key="i" class="goals__row">
                <span v-if="w.ask" class="goals__row-note">{{ w.where.length ? `${w.where.join(" › ")} · ` : "" }}{{ w.ask }}</span>
                <span class="goals__row-words goals__written">{{ w.text }}</span>
              </li>
            </ul>
          </template>
        </section>

        <template v-else-if="goal.status === 'aside'">
          <p>This goal is set aside. Everything in it is kept.</p>
          <v-btn color="primary" variant="flat" @click="takeUp(goal.id)">Take it up again</v-btn>
        </template>

        <section v-else-if="view" class="goals__step" aria-label="This step">
          <p class="goals__words">{{ view.step.text }}</p>
          <p v-if="view.step.about" class="goals__about">{{ view.step.about }}</p>
          <dl class="goals__io">
            <template v-if="view.startsFrom.length">
              <dt>Starts from</dt>
              <dd>{{ view.startsFrom.join(", ") }}</dd>
            </template>
            <template v-if="view.endsWith.length">
              <dt>Ends with</dt>
              <dd>{{ view.endsWith.join(", ") }}</dd>
            </template>
          </dl>
          <v-textarea
            v-if="(view.field || view.notes) && !view.canBegin"
            v-model="answer"
            :label="view.field ? view.field.label : 'Your notes'"
            :hint="view.field?.list ? 'One per line. Leave it empty if there are none.' : ''"
            :persistent-hint="!!view.field?.list"
            variant="outlined"
            rows="2"
            auto-grow
            class="mt-2"
          />
          <div class="goals__actions">
            <v-btn v-if="view.canBack" variant="text" @click="goBack">Back</v-btn>
            <v-spacer />
            <v-btn color="primary" variant="flat" @click="goOn">{{ nextLabel }}</v-btn>
          </div>
        </section>

        <section class="goals__more goals__actions" aria-label="More about this goal">
          <v-btn variant="text" size="small" :prepend-icon="showPlan ? 'mdi-chevron-up' : 'mdi-chevron-down'" @click="showPlan = !showPlan">The whole plan</v-btn>
          <v-btn v-if="written.length && goal.status !== 'done'" variant="text" size="small" :prepend-icon="showWritten ? 'mdi-chevron-up' : 'mdi-chevron-down'" @click="showWritten = !showWritten">What you’ve written</v-btn>
          <v-spacer />
          <ol v-if="showPlan" class="goals__list goals__plan">
            <li v-for="(p, i) in plan" :key="i" class="goals__row" :class="{ 'goals__row--here': p.here, 'goals__row--done': p.done }" :aria-current="p.here ? 'step' : undefined">
              <span class="goals__row-words">{{ p.text }}</span>
              <span v-if="p.here" class="goals__row-note goals__here">You are here</span>
              <span v-else-if="p.about" class="goals__row-note">{{ p.about }}</span>
            </li>
          </ol>
          <ul v-if="showWritten && goal.status !== 'done'" class="goals__list goals__plan" aria-label="What you’ve written">
            <li v-for="(w, i) in written" :key="i" class="goals__row">
              <span v-if="w.ask" class="goals__row-note">{{ w.where.length ? `${w.where.join(" › ")} · ` : "" }}{{ w.ask }}</span>
              <span class="goals__row-words goals__written">{{ w.text }}</span>
            </li>
          </ul>
          <!-- One primary action in view (Revision 56): the rest behind ⋯. -->
          <v-menu location="top end">
            <template #activator="{ props: menu }">
              <v-btn v-bind="menu" icon="mdi-dots-horizontal" size="small" variant="text" aria-label="More for this goal" class="goals__menu" />
            </template>
            <v-list density="compact">
              <v-list-item title="Look underneath" subtitle="The steps behind it, in Routines" :to="{ name: 'workflows', query: { id: goal.routineId } }" />
              <v-list-item v-if="goal.status === 'open'" title="Set aside" @click="setAside(goal.id)" />
              <v-list-item v-if="goal.status !== 'removed'" title="Remove" @click="remove(goal.id)" />
            </v-list>
          </v-menu>
        </section>
      </template>

      <!-- The list. -->
      <template v-else>
        <p v-if="goalId" class="text-medium-emphasis">That goal is not here any more.</p>
        <header class="goals__head">
          <h1 class="goals__title">Goals</h1>
          <v-btn color="primary" variant="flat" prepend-icon="mdi-plus" @click="startWizard">Start a goal</v-btn>
        </header>
        <p class="goals__about">Something you want to make, find out or decide, worked toward one guided step at a time.</p>
        <template v-for="[label, rows] in [['Open', open], ['Set aside', aside], ['Done', done]]" :key="label">
          <section v-if="rows.length" :aria-label="label">
            <h2 class="goals__label">{{ label }}</h2>
            <ul class="goals__list">
              <li v-for="g in rows" :key="g.id" class="goals__row">
                <button type="button" class="goals__open" @click="router.push({ name: 'goals', query: { goal: g.id } })">
                  <span class="goals__row-words">{{ g.aim }}</span>
                  <span class="goals__row-note">{{ g.status === "open" ? where(g) : g.status === "aside" ? "Set aside" : `${g.outputs.length} kept` }}</span>
                </button>
              </li>
            </ul>
          </section>
        </template>
        <p v-if="!listed.length" class="goals__row-note">No goals yet.</p>
      </template>
    </v-container>

    <!-- Start a goal: one question per screen. Leaving it changes nothing. -->
    <v-dialog v-model="wizard.open" max-width="560" scrollable scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg" variant="outlined" class="goals__wizard" aria-label="Start a goal">
        <v-card-title class="px-6 pt-6 pb-0 text-wrap">Start a goal</v-card-title>
        <p class="px-6 goals__count">{{ wizard.at + 1 }} of {{ questions.length }}</p>
        <v-card-text class="px-6 py-3">
          <template v-if="question === 'aim'">
            <p class="goals__q">What do you want to end up with?</p>
            <v-textarea v-model="wizard.aim" label="In a sentence" variant="outlined" rows="2" auto-grow hide-details autofocus />
          </template>
          <template v-else-if="question === 'kind'">
            <p class="goals__q">Which is it closest to?</p>
            <v-radio-group v-model="wizard.kind" hide-details>
              <v-radio v-for="s in SKELETONS" :key="s.kind" :value="s.kind">
                <template #label>
                  <span class="goals__choice"><strong>{{ KIND[s.kind] }}</strong><span>{{ ABOUT[s.kind] }}</span></span>
                </template>
              </v-radio>
            </v-radio-group>
          </template>
          <template v-else-if="question === 'done'">
            <p class="goals__q">How will you know it’s done enough?</p>
            <v-textarea v-model="wizard.done" label="One or two things it has to do (you can skip this)" variant="outlined" rows="2" auto-grow hide-details />
          </template>
          <template v-else-if="question === 'limit'">
            <p class="goals__q">How much time or effort will you give it?</p>
            <v-text-field v-model="wizard.limit" label="For example: two evenings (you can skip this)" variant="outlined" hide-details />
          </template>
          <template v-else-if="question === 'from'">
            <p class="goals__q">Have you done something like this before?</p>
            <v-radio-group v-model="wizard.from" hide-details>
              <v-radio v-for="g in earlier" :key="g.id" :value="g.id" :label="`Start from how I did “${g.aim}”`" />
              <v-radio value="" label="Start the usual way" />
            </v-radio-group>
          </template>
          <template v-else>
            <p class="goals__q">Here’s how it will go.</p>
            <ol class="goals__list">
              <li v-for="(p, i) in planPreview" :key="i" class="goals__row">
                <span class="goals__row-words">{{ p.text }}</span>
                <span v-if="p.about" class="goals__row-note">{{ p.about }}</span>
              </li>
            </ol>
            <p class="goals__about">{{ fromMine ? "This is your own way of doing it, with whatever you’ve changed." : "You can change how it goes as you work." }}</p>
          </template>
        </v-card-text>
        <v-card-actions class="px-6 pb-5">
          <v-btn variant="text" @click="wizard.open = false">Cancel</v-btn>
          <v-spacer />
          <v-btn v-if="wizard.at > 0" variant="text" @click="wizard.at--">Back</v-btn>
          <v-btn v-if="question === 'plan'" color="primary" variant="flat" @click="beginGoal">Start</v-btn>
          <v-btn v-else color="primary" variant="flat" :disabled="!canGoOn" @click="wizardNext">{{ question === "done" || question === "limit" ? (wizard[question].trim() ? "Next" : "Skip") : "Next" }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar :model-value="!!notice" :timeout="5000" location="top" @update:model-value="(v) => { if (!v) notice = ''; }">
      {{ notice }}
      <template #actions>
        <v-btn v-if="lastRemoved" variant="text" color="primary" @click="undoRemove">Undo</v-btn>
      </template>
    </v-snackbar>
  </v-main>
</template>

<style scoped>
.goals__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.goals__title, .goals__aim { margin: 0; font-size: 1.35rem; font-weight: 600; overflow-wrap: anywhere; }
.goals__kind, .goals__about, .goals__count, .goals__row-note {
  margin: 4px 0 0;
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.goals__label {
  margin: 20px 0 6px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.goals__list { list-style: none; margin: 0; padding: 0; border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)); }
.goals__row { display: flex; flex-direction: column; padding: 8px 0; border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)); }
.goals__open { display: flex; flex-direction: column; align-items: flex-start; width: 100%; min-height: 40px; text-align: left; background: none; border: 0; padding: 0; color: inherit; font: inherit; cursor: pointer; }
.goals__row-words { overflow-wrap: anywhere; }
.goals__path { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-bottom: 8px; }
.goals__back { margin-left: -12px; }
.goals__crumb { font-size: 0.85rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); overflow-wrap: anywhere; }
.goals__step { margin-top: 20px; padding: 16px; border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)); border-radius: 8px; }
.goals__words { margin: 0; font-size: 1.15rem; font-weight: 500; overflow-wrap: anywhere; }
.goals__io { display: grid; grid-template-columns: auto 1fr; gap: 2px 12px; margin: 12px 0 0; font-size: 0.85rem; }
.goals__io dt { color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.goals__io dd { margin: 0; overflow-wrap: anywhere; }
.goals__actions { display: flex; align-items: center; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
.goals__more { margin-top: 20px; }
.goals__plan { flex: 1 0 100%; order: 3; }
.goals__done { margin-top: 12px; }
/* State is a primary border or primary text, never a shadow (Revision 49). */
.goals__row--here { padding-left: 10px; border-left: 2px solid rgb(var(--v-theme-primary)); }
.goals__here { color: rgb(var(--v-theme-primary)); }
.goals__row--done .goals__row-words { color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.goals__written { white-space: pre-wrap; }
.goals__from { align-self: flex-start; margin-top: 6px; }
.goals__from-link { color: rgb(var(--v-theme-primary)); }
.goals__count-of { white-space: nowrap; }
.goals__q { margin: 0 0 12px; font-size: 1.05rem; font-weight: 500; }
.goals__choice { display: flex; flex-direction: column; padding: 4px 0; }
.goals__choice span { font-size: 0.85rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
</style>
