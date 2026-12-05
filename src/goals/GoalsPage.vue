<script setup>
// Goals (route "goals", /goals; slice 5, roadmap Revision 59): work toward
// something you want to make, find out or decide, one guided step at a time.
// None of the routine underneath is shown here: its steps read in plain words
// (phrases.js, goalView.js), and "Look underneath" opens it in Routines.
//   list    /goals            open goals, set aside, done; Start a goal
//   wizard  (over the list)   Start a goal: one question per screen
//   goal    /goals?goal=<id>  where the goal stands: one step
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useRunbook } from "../runbook/useRunbook";
import { useGoalsStore } from "./store/goalsStore";
import { goalPlan, goalStep, withoutTitle } from "./goalView";
import { ANSWER_KINDS, CHANGES, changeTarget, ownedOf, previewChange, rowTarget } from "./change";
import { STARTS_A_GOAL, goalsView, partOfGoal, partsAt, writtenSoFar } from "./goalModel";
import { IN_THE_WAY } from "./starters";
import { FAMILIES, givenFor, waysFor } from "./ways";
import { readRoutine, readRun } from "../engine/run";
import { REVIEW_KEY, SLOTS, WORK_KEY, cameBack, lensOf, nextLens, reviewGiven, reviewOf, reviewWays, unitOutline } from "./unit";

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

const notice = ref("");
function said(r, ok = "") {
  if (r && !r.ok && r.reason !== "loading") notice.value = "That can’t be done right now.";
  else if (ok) notice.value = ok;
  return r;
}

// ── Start a goal (wizard 1) ──
const wizard = reactive({ open: false, at: 0, aim: "", kind: "", done: "", limit: "", from: "", cameFrom: "", partOf: null, need: "", ways: [], how: "", more: false, here: false });
const earlier = computed(() => listed.value.filter((g) => g.kind === wizard.kind && g.routineId && g.status !== "removed"));
// Two screens (Revision 74): what I want to end up with, then what's in the way right now. A step being worked out asks
// them the other way round: what's in the way was the reason for opening it. "Done enough" and the limits are asked
// where they are used (Shape it); the plan is on the goal's page.
// 2026-12-03 (Miguel): under "I'm not sure yet", what is in the way opens the library's strategies for it ("how"), by
// cue, the ones that fit the step first; one is started as a part of the step, from the step's own words. "None of
// these" goes on to the aim, as before.
const chosenWay = computed(() => (wizard.partOf && wizard.how && wizard.how !== "own" ? wizard.ways[Number(wizard.how)] ?? null : null));
const SHOWN = 4;
const shownWays = computed(() => (wizard.more ? wizard.ways : wizard.ways.slice(0, SHOWN)));
const questions = computed(() => {
  if (!wizard.partOf) return ["aim", "kind", ...(earlier.value.length ? ["from"] : [])];
  const how = FAMILIES[wizard.kind] && wizard.ways.length ? ["how"] : [];
  const own = !how.length || wizard.how === "own" ? ["aim", ...(earlier.value.length ? ["from"] : [])] : [];
  return ["kind", ...how, ...own];
});
const lastQuestion = computed(() => wizard.at >= questions.value.length - 1);
const aimStem = computed(() => (wizard.partOf && IN_THE_WAY.find((w) => w.kind === wizard.kind)?.stem) || "I want to end up with…");
const question = computed(() => questions.value[wizard.at]);
function startWizard() {
  Object.assign(wizard, { open: true, at: 0, aim: "", kind: "", done: "", limit: "", from: "", cameFrom: "", partOf: null, need: "", ways: [], how: "", more: false, here: false });
}
// "It can be a goal of its own": Start a goal with what a finished goal gave as the aim. Leaving it changes nothing.
function startFrom(g, output) {
  Object.assign(wizard, { open: true, at: 0, aim: output.words, kind: "", done: "", limit: "", from: "", cameFrom: g.id, partOf: null, need: "", ways: [], how: "", more: false, here: false });
}
// A step worked out as a goal of its own (Revision 66): Start a goal with the step's question as the aim, of any kind;
// what it gives when done comes back to this step. Leaving the wizard changes nothing.
// (In a form, each question is its own step: the part is started from, and comes back to, that one question.)
function workOut(f) {
  const v = view.value;
  if (!v || !goal.value) return;
  const ask = f ? f.label : v.step.text;
  const typed = (f ? formAnswers[f.itemId] ?? "" : answer.value).trim();
  const need = f ? f.name : v.field?.name;
  Object.assign(wizard, {
    open: true, at: 0, aim: typed || ask.replace(/…$/, "").trim(), kind: "", done: "", limit: "", from: "", cameFrom: "",
    partOf: { goal: goal.value.id, key: f ? keyOf(f.itemId) : v.key, ask },
    // The strategies are found once what is in the way is chosen (chooseKind); for the step the goal stands on, two
    // answers that change how it goes here (It's too big, I'm waiting on something).
    need: need ?? "", ways: [], how: "", more: false,
    here: !f || !!f.here,
  });
}
const canGoOn = computed(() => (question.value === "aim" ? !!wizard.aim.trim() : question.value === "kind" ? !!wizard.kind : question.value === "how" ? !!wizard.how : true));
/** "Something else" (Revision 75): answers that change how this step goes, made in the change wizard with its Undo. */
const ELSE = Object.freeze([
  { kind: "split", says: "It’s too big", about: "I’ll split it into smaller steps." },
  { kind: "wait", says: "I’m waiting on something", about: "I’ll come back to it when it’s happened." },
]);
function wizardNext() {
  if (!canGoOn.value) return;
  if (lastQuestion.value) return beginGoal();
  wizard.at++;
}
function beginGoal() {
  const way = chosenWay.value;
  if ((!way && !wizard.aim.trim()) || !wizard.kind) return;
  const r = way
    ? said(goals.startGoal({ way, aim: wizard.aim, given: givenFor(rb.data, goal.value.runId, way, wizard.aim), partOf: { ...wizard.partOf, need: way.gives } }))
    : said(goals.startGoal({ aim: wizard.aim, kind: wizard.kind, fromGoal: wizard.from || undefined, cameFrom: wizard.cameFrom || undefined, partOf: wizard.partOf || undefined }));
  if (!r?.ok) return;
  wizard.open = false;
  focusOnArrival = true;
  router.push({ name: "goals", query: { goal: r.id } });
}

// Choosing selects; the button moves on. (The last screen never moves on by itself: a mis-tap would start a goal.)
function chooseKind(k) {
  // It's too big, I'm waiting on something: straight on to that change, as the change wizard asks it (nothing changes
  // until Keep, and Keep has Undo).
  if (k === "split" || k === "wait") {
    wizard.open = false;
    startChange();
    changing.fromSheet = true;
    changing.kind = k;
    changing.at = steps.value.indexOf("detail");
    return;
  }
  if (k !== wizard.kind) {
    const runId = goal.value?.runId;
    const ways = wizard.partOf && runId ? waysFor(rb.data, runId, k, wizard.need || undefined) : [];
    Object.assign(wizard, { ways, how: "", more: false });
  }
  wizard.kind = k;
}

// ── A goal: one step ──
const view = computed(() => (goal.value?.runId && loaded.value ? goalStep(rb.data, goal.value.runId) : null));
const answer = ref("");
/**
 * The answer box is ready to type in after the person moves (Next, Back, Start): one tap fewer on every step. Not on
 * merely opening a goal to look at it, where a keyboard would cover the question.
 */
const wantFocus = ref(false);
let focusOnArrival = false;
// Another goal opened: ready to type only when it was just started here.
watch(goalId, () => {
  wantFocus.value = focusOnArrival;
  focusOnArrival = false;
});
/** Enter in a box that takes one answer goes on, as the keyboard's "Next" says; a list box keeps Enter for a new line. */
function enterOn(e, list, go) {
  if (list || e.shiftKey || e.isComposing) return;
  e.preventDefault();
  go();
}
/** Enter in a form's one-answer box moves to the next box, and from the last goes on. */
function formEnter(e, i) {
  const f = view.value?.form?.[i];
  if (!f || f.list || e.shiftKey || e.isComposing) return;
  e.preventDefault();
  const boxes = [...document.querySelectorAll(".goals__form-field textarea:not(.v-textarea__sizer)")];
  if (boxes[i + 1]) boxes[i + 1].focus();
  else goOn();
}
const showPlan = ref(false);
const showWritten = ref(false);
const plan = computed(() => (goal.value && loaded.value ? goalPlan(rb.data, goal.value.routineId, goal.value.runId) : []));
const written = computed(() => writtenSoFar(goal.value));
// The goals worked out as part of this step, and the goal this one is part of.
const parts = computed(() => (view.value && goal.value ? partsAt(goals.goals, goal.value.id, view.value.key) : []));
// A form's questions are each their own step, so each has its own place (the same shape as the step's `key`).
const keyOf = (itemId) => `${(view.value?.path ?? []).join(" › ")}|${itemId}`;
const partsFor = (itemId) => (goal.value ? partsAt(goals.goals, goal.value.id, keyOf(itemId)) : []);
const gaveFor = (itemId) => partsFor(itemId).filter((p) => p.gave).at(-1)?.gave;
const partOf = computed(() => (goal.value ? partOfGoal(goals.goals, goal.value.id) : null));
const bareWords = (x) => String(x ?? "").trim().replace(/[….\s]+$/u, "").toLowerCase();
const sameWords = (a, b) => bareWords(a) === bareWords(b);
/** A step's words under the goal's title: an opening that only names the title again is left out. */
const titled = (text) => withoutTitle(text, goal.value?.aim);
const showHow = ref(false);
/**
 * Under How this works (2026-12-03): what kind of goal or way this is and what it is for, what the step is about, and
 * how to answer: kept, but not between the question and its box.
 */
const howItWorks = computed(() => {
  const v = view.value;
  const g = goal.value;
  if (!v || !g) return [];
  const kind = g.kind === "way" ? g.way : KIND[g.kind];
  const lines = [v.partAbout ? `${v.path.at(-1)}: ${v.partAbout}` : kind, v.step.about];
  if (v.form) for (const f of v.form) lines.push(f.hint && (v.form.length > 1 ? `${titled(f.label)} ${f.hint}` : f.hint));
  else lines.push(v.step.hint);
  return lines.filter((x) => x && String(x).trim());
});
// The field starts with what was given, else what a goal worked out for this step gave, else the wizard's answer for it.
watch(
  () => [view.value?.step.itemId, view.value?.field?.name, view.value?.key, goalId.value],
  () => {
    const f = view.value?.field;
    const gave = parts.value.filter((p) => p.gave).at(-1)?.gave;
    answer.value = f ? (f.items.length ? f.items.join("\n") : f.text || gave || goal.value?.answers?.[f.name] || "") : "";
  },
  { immediate: true },
);
// Opening a goal takes its run up (the one running put down).
watch(
  () => [loaded.value, goal.value?.runId],
  () => {
    const g = goal.value;
    if (!loaded.value || !g?.runId || g.status !== "open") return;
    const run = readRun(rb.data, g.runId);
    if (run && !run.endedAt && run.status !== "running") rb.resumeRun({ runId: g.runId, putDown: true });
    settle();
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
// ── A form (Revision 64): consecutive one-answer steps on one screen, each its own step and value ──
const formAnswers = reactive({});
const formKey = (itemId) => `mindstream.goals.form.${goalId.value}.${itemId}`;
const readDraft = (itemId) => {
  try {
    return globalThis.localStorage?.getItem(formKey(itemId)) ?? null;
  } catch {
    return null;
  }
};
const writeDraft = (itemId, text) => {
  try {
    if (text) globalThis.localStorage?.setItem(formKey(itemId), text);
    else globalThis.localStorage?.removeItem(formKey(itemId));
  } catch {
    /* a private window: the answer is kept only on Next */
  }
};
watch(
  () => (view.value?.form ?? []).map((f) => f.itemId).join(","),
  () => {
    for (const k of Object.keys(formAnswers)) delete formAnswers[k];
    for (const f of view.value?.form ?? []) formAnswers[f.itemId] = f.items.length ? f.items.join("\n") : (readDraft(f.itemId) ?? gaveFor(f.itemId) ?? goal.value?.answers?.[f.name] ?? "");
  },
  { immediate: true },
);
// Each field kept on this device as it is typed (the steps not reached yet have no value to hold it).
watch(formAnswers, () => {
  for (const f of view.value?.form ?? []) writeDraft(f.itemId, (formAnswers[f.itemId] ?? "").trim());
});
/** Next on a form: each field given to its own step, in order, each recorded with its own question; then on. */
function submitForm() {
  const v0 = view.value;
  for (const f of v0.form) {
    const v = view.value;
    if (!v || v.step.itemId !== f.itemId) continue;
    const text = (formAnswers[f.itemId] ?? "").trim();
    const items = f.list ? text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : undefined;
    rb.typeValue({ runId: v.runId, item: f.itemId, name: f.name, text, ...(items && { items }) });
    if (goal.value) goals.noteStep({ id: goal.value.id, key: v.key, text, ask: f.label });
    writeDraft(f.itemId, "");
    said(rb.nextStep({ runId: v.runId }));
  }
}

// Kept as it is typed (Goals slice 6): Back or a reload loses nothing.
let typing = null;
watch(answer, () => {
  clearTimeout(typing);
  typing = setTimeout(() => {
    const v = view.value;
    if (v?.field && answer.value.trim() !== (v.field.items.length ? v.field.items.join("\n") : v.field.text)) keepAnswer();
  }, 600);
});
// What was used without asking again (the wizard's answers), said on the next screen.
const used = ref([]);
/**
 * Goals slice 6: what keeps nothing is passed for the person — a way of working is begun (its first step says what it
 * is for), a list is gone into, and a question the wizard already answered takes that answer.
 */
function settle() {
  const usedNow = [];
  for (let i = 0; i < 12; i++) {
    const v = view.value;
    if (!v || v.ended) break;
    if (v.canBegin) rb.stepIn({ runId: v.runId });
    else if (v.step.kind === "each") rb.nextStep({ runId: v.runId });
    else if (v.field && !v.field.text && !v.field.items.length && goal.value?.answers?.[v.field.name]) {
      const text = goal.value.answers[v.field.name];
      rb.typeValue({ runId: v.runId, item: v.step.itemId, name: v.field.name, text });
      rb.nextStep({ runId: v.runId });
      usedNow.push(`${v.field.label}: “${text}”`);
    } else break;
  }
  if (usedNow.length) used.value = usedNow;
}
/** A decision's option chosen: given as the answer, and on to the next step. */
function choose(option) {
  answer.value = option;
  goOn();
}
function goOn() {
  const v = view.value;
  if (!v) return;
  clearTimeout(typing);
  used.value = [];
  wantFocus.value = true;
  if (v.canBegin) said(rb.stepIn({ runId: v.runId }));
  else if (v.form) submitForm();
  else {
    keepAnswer();
    // What was answered here is also kept with the goal, with its question and where it was, to read back later.
    if (v.field && goal.value) goals.noteStep({ id: goal.value.id, key: v.key, text: answer.value.trim(), ask: v.step.text });
    said(rb.nextStep({ runId: v.runId }));
  }
  // (No notice on finishing: the screen turns to what it gave you.)
  if (readRun(rb.data, v.runId)?.endedAt) return said(goals.finishGoal({ id: goalId.value }));
  settle();
}
// ── Change how this goes (wizard 2, Goals slice 6b) ──
// ── Make it a way of working (Revision 76): the goal's own method kept in Routines, under a name ──
const keeping = reactive({ open: false, name: "", error: "" });
const keptWay = computed(() => (goal.value && loaded.value && goals.wayOf(goal.value) ? goal.value.keptAs : null));
function startKeep() {
  Object.assign(keeping, { open: true, name: "", error: "" });
}
function keep() {
  if (!goal.value || !keeping.name.trim()) return;
  const r = goals.keepAsWay({ id: goal.value.id, name: keeping.name });
  if (r?.ok) keeping.open = false;
  else keeping.error = r?.reason === "same-name" ? "That name is taken in Routines." : r?.reason === "loading" ? "" : "That can’t be kept right now.";
}
const changing = reactive({ open: false, at: 0, target: null, picked: "", kind: "", text: "", lines: "", type: "finding", why: "", fromSheet: false });
const steps = computed(() => {
  const needs = CHANGES.find((c) => c.kind === changing.kind)?.needs;
  // (Before a change is chosen its detail screen is counted, so the count never grows as you go.)
  return [...(changing.fromPlan ? ["pick"] : []), "what", ...(needs || !changing.kind ? ["detail"] : []), "preview"];
});
const changeAt = computed(() => steps.value[changing.at]);
const planRows = computed(() => {
  const g = goal.value;
  if (!g || !loaded.value) return [];
  return (rb.data.routines[g.routineId]?.items ?? []).map((i) => rowTarget(rb.data, g.routineId, i.id)).filter(Boolean);
});
/** From a step: that step. From a finished goal: a step of its plan, chosen first. */
function startChange() {
  const v = view.value;
  const t = v && !v.ended && goal.value?.status === "open" ? changeTarget(rb.data, goal.value.runId) : null;
  Object.assign(changing, { open: true, at: 0, target: t, fromPlan: !t, fromSheet: false, picked: "", kind: "", text: "", lines: "", type: "finding", why: "" });
}
watch(
  () => changing.picked,
  (i) => {
    if (changing.fromPlan) changing.target = planRows.value[Number(i)] ?? null;
  },
);
watch(
  () => changing.kind,
  (k) => {
    if (k === "reword") changing.text = changing.target?.text ?? "";
    if (k === "split") changing.lines = changing.target?.text ? `${changing.target.text}\n` : "";
  },
);
// (A wait from "I'm waiting on something" is waited on now: Revision 75.)
const changeSpec = computed(() => ({ kind: changing.kind, text: changing.text, lines: changing.lines.split(/\r?\n/), type: changing.type, ...(changing.fromSheet && changing.kind === "wait" && { now: true }) }));
let previewN = 0;
const preview = computed(() => (changing.target && changing.kind && changeAt.value === "preview" ? previewChange(rb.data, changing.target, changeSpec.value, { now: new Date().toISOString(), id: () => `preview${++previewN}` }) : []));
const canGoOnChange = computed(() => {
  const at = changeAt.value;
  if (at === "pick") return !!changing.target;
  if (at === "what") return !!changing.kind;
  if (at === "detail") return changing.kind === "split" ? changing.lines.split(/\r?\n/).filter((l) => l.trim()).length >= 2 : !!changing.text.trim();
  return preview.value.length > 0;
});
/** Choosing a change moves on by itself, as choosing a kind does. */
function chooseChange(k) {
  changing.kind = k;
  if (changeAt.value === "what") changing.at++;
}
/** On the change's own screens, Enter goes on (Keep on the last). */
function changeEnter(e) {
  if (e.shiftKey || e.isComposing || !canGoOnChange.value) return;
  e.preventDefault();
  if (changeAt.value === "preview") keepChange();
  else changing.at++;
}
/** The old words are selected when the box opens, so typing replaces them; a tap puts the cursor in to edit instead. */
const selectAll = (e) => e.target?.select?.();
const lastChange = ref(false);
/** Revision 71: whether the change is to this goal's own copy (else a copy goals started before it still share). */
const changeOwned = computed(() => loaded.value && ownedOf(rb.data, changing.target));
function keepChange() {
  const r = goals.changeHowItGoes({ id: goalId.value, target: changing.target, change: changeSpec.value, why: changing.why });
  if (!r?.ok) return said(r);
  changing.open = false;
  lastRemoved.value = null;
  lastAside.value = null;
  lastChange.value = true;
  notice.value = r.said;
  settle();
}
function undoChange() {
  rb.undoLast();
  lastChange.value = false;
  notice.value = "";
}
/** What the finished goal's last step said you'd do differently. */
const differently = computed(() => {
  const run = goal.value?.runId && loaded.value ? rb.data.runs[goal.value.runId] : null;
  return (run?.record?.values ?? []).filter((x) => x.name === "doubt · method" && Array.isArray(x.items)).flatMap((x) => x.items);
});
/** Look underneath: the way of working the step is in, else the goal's own routine. */
const underneath = computed(() => {
  const t = view.value && !view.value.ended && goal.value?.runId ? changeTarget(rb.data, goal.value.runId) : null;
  return { name: "workflows", query: { id: t?.wayId ?? goal.value?.routineId, goal: goal.value?.id } };
});

/** Coming back after a while: the last thing written, and when. */
const lastTime = computed(() => {
  const run = goal.value?.runId && loaded.value ? rb.data.runs[goal.value.runId] : null;
  const at = run?.touchedAt ? Date.parse(run.touchedAt) : NaN;
  if (!run || !Number.isFinite(at) || Date.now() - at < 3 * 3600 * 1000) return "";
  const last = (run.record?.values ?? []).filter((x) => Array.isArray(x.items) && x.items.length).at(-1);
  const days = Math.round((Date.now() - at) / 86400000);
  const when = days <= 0 ? "earlier today" : days === 1 ? "yesterday" : `${days} days ago`;
  const When = when.charAt(0).toUpperCase() + when.slice(1);
  return last ? `${When} I wrote: “${last.items.join(", ")}”` : `Last here ${when}`;
});
function goBack() {
  if (!view.value?.canBack) return;
  wantFocus.value = true;
  said(rb.backTo({ runId: view.value.runId }));
  // Back into a form lands on its first question, so the whole form is answered again together.
  for (let i = 0; i < 8; i++) {
    const v = view.value;
    if (!v?.form || v.form[0].here || !v.canBack) break;
    rb.backTo({ runId: v.runId });
  }
}
const nextLabel = computed(() => {
  const v = view.value;
  if (!v) return "Next";
  if (v.canBegin) return "Begin";
  if (v.step.kind === "each") return "Go through them";
  if (v.step.kind === "wait") return "I’m back";
  return v.ends ? "Finish" : "Next";
});
function setAside(id) {
  const r = said(goals.setAsideGoal({ id }), "Set aside. It’s kept under “Set aside”.");
  lastChange.value = false;
  lastRemoved.value = null;
  lastAside.value = r?.ok ? id : null;
  router.push({ name: "goals" });
}
const lastAside = ref(null);
function undoAside() {
  if (lastAside.value) said(goals.takeUpGoal({ id: lastAside.value }));
  lastAside.value = null;
  notice.value = "";
}
function remove(id) {
  said(goals.removeGoal({ id }), "Removed. Its steps are kept in Focus, where you can end them.");
  lastAside.value = null;
  lastChange.value = false;
  lastRemoved.value = id;
  router.push({ name: "goals" });
}
const lastRemoved = ref(null);
function undoRemove() {
  if (lastRemoved.value) said(goals.restoreGoal({ id: lastRemoved.value }));
  lastRemoved.value = null;
  notice.value = "";
}
// Revision 79: a revised aim or question is always written (the same words when it stands), so "Start a goal from this"
// is offered only when it moved: words unlike the goal's aim and unlike the question it had.
const startsAGoal = (o) =>
  STARTS_A_GOAL.includes(o.type) && !sameWords(o.words, goal.value?.aim) && !(goal.value?.outputs ?? []).some((x) => x !== o && /^question(?! · revised)/.test(x.type) && sameWords(x.words, o.words));

// ── The investigate unit (docs/general-routine-proposal.md, decisions 6 and 7) ──
// A goal made as a unit reads Aim · How · I expect · Doing · Came back · So · Then. Doing is the run's outline: done
// steps folded to one line each, the step being worked opened in place (the step card below, unchanged), later ones
// dimmed. Goals made before have no unit and keep the screen they had.
const isUnit = computed(() => !!goal.value?.unit);
// The aim is said once, as the title (Revision 78): a first step that only gave the aim is not shown again.
const outline = computed(() => {
  if (!isUnit.value || !loaded.value) return [];
  const rows = unitOutline(rb.data, goal.value).map((r, i) => ({ ...r, n: i + 1 }));
  return rows[0]?.state === "done" && sameWords(rows[0].gave, goal.value.aim) ? rows.slice(1).map((r) => ({ ...r, n: r.n - 1 })) : rows;
});
const hereAt = computed(() => outline.value.findIndex((r) => r.state === "here"));
const rowsBefore = computed(() => (hereAt.value < 0 ? outline.value : outline.value.slice(0, hereAt.value)));
const rowsAfter = computed(() => (hereAt.value < 0 ? [] : outline.value.slice(hereAt.value + 1)));
const hereRow = computed(() => (hereAt.value < 0 ? null : outline.value[hereAt.value]));
// The work a review left open, each a goal of its own, part of this one; once done, what it gave comes back here.
const workParts = computed(() => (isUnit.value && goal.value ? partsAt(goals.goals, goal.value.id, WORK_KEY) : []));
const back = computed(() => cameBack(outline.value, workParts.value));
const lens = computed(() => lensOf(goal.value));
const unitHow = computed(() => (isUnit.value && loaded.value ? readRoutine(rb.data, goal.value.routineId)?.words ?? "" : ""));
const doneWhen = computed(() => goal.value?.answers?.["criterion · done"] ?? "");
const unfolded = reactive({});
const showBack = ref(false);
const unitWrite = (field, text) => goal.value && goals.setUnit({ id: goal.value.id, [field]: text ?? "" });
function changeLens() {
  if (!goal.value) return;
  const to = nextLens(goal.value);
  goals.setUnit({ id: goal.value.id, lens: to });
  notice.value = `Lens: ${lensOf(goal.value).name}. Only the words changed.`;
}
// ── Review (decision 8): a suite of strategies, offered once something has come back ──
const review = computed(() => (isUnit.value && goal.value ? reviewOf(goals.goals, goal.value.id) : null));
const reviews = computed(() => (isUnit.value && loaded.value && back.value.count ? reviewWays(rb.data, goal.value) : []));
const showReviews = ref(false);
/** A strategy started as a part of this goal, from what it has: what it is for, what was expected, what came back. */
function startReview(way) {
  const g = goal.value;
  if (!g) return;
  const r = said(goals.startGoal({ way, aim: way.name, given: reviewGiven(rb.data, way, g, back.value), partOf: { goal: g.id, key: REVIEW_KEY, ask: way.name, need: "claim" } }));
  if (!r?.ok) return;
  showReviews.value = false;
  focusOnArrival = true;
  router.push({ name: "goals", query: { goal: r.id } });
}
/** The goal already started for a piece of work the review left open, by its words. */
const workFor = (line) => workParts.value.find((p) => sameWords(p.aim, line) && p.status !== "removed");
/** A piece of work the review left open, worked as a goal of its own, part of this one (leaving the wizard changes nothing). */
function workIt(line) {
  if (!goal.value) return;
  Object.assign(wizard, { open: true, at: 0, aim: line, kind: "", done: "", limit: "", from: "", cameFrom: "", partOf: { goal: goal.value.id, key: WORK_KEY, ask: line }, need: "", ways: [], how: "", more: false, here: false });
}
/** A change to how the work is done, proposed as a change to the way: a step chosen, then what changes; its reason kept. */
function proposeChange(line) {
  Object.assign(changing, { open: true, at: 0, target: null, fromPlan: true, fromSheet: false, picked: "", kind: "", text: "", lines: "", type: "finding", why: line });
}
const openGoal = (id) => router.push({ name: "goals", query: { goal: id } });
const stepLine = (t) => String(t ?? "").replace(/\s*\(one per line.*\)$/i, "").replace(/,? one per line$/i, "");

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
        <!-- The aim is said once, as the title (2026-12-03): what kind of goal it is is under How this works. -->
        <p v-if="goals.goals[goal.cameFrom]" class="goals__kind">From <a class="goals__from-link" href="#" @click.prevent="router.push({ name: 'goals', query: { goal: goal.cameFrom } })">{{ goals.goals[goal.cameFrom].aim }}</a></p>
        <p v-if="partOf" class="goals__kind">Part of <a class="goals__from-link" href="#" @click.prevent="router.push({ name: 'goals', query: { goal: partOf.goal.id } })">{{ partOf.goal.aim }}</a><template v-if="partOf.ask && !sameWords(partOf.ask, goal.aim)">: {{ partOf.ask }}</template></p>

        <!-- The investigate unit: Aim · How · I expect, then Doing (the done steps folded, one line each). -->
        <section v-if="isUnit" class="unit" aria-label="The goal, slot by slot">
          <div class="unit__lens-row"><v-btn variant="outlined" size="small" class="unit__lens" :aria-label="`Lens: ${lens.name}. Change it`" @click="changeLens">{{ lens.name }} ▾</v-btn>
          <!-- For a unit, ⋯ sits at the top, beside the lens: at the bottom a notice (with Undo) covered it on a phone. -->
              <v-menu location="bottom end">
                <template #activator="{ props: menu }">
                  <v-btn v-bind="menu" icon="mdi-dots-horizontal" size="small" variant="text" aria-label="More for this goal" class="goals__menu" />
                </template>
                <v-list density="compact">
                  <v-list-item v-if="goal.status !== 'removed'" title="Change how this goes…" @click="startChange" />
                  <v-list-item v-if="goal.status !== 'removed' && !keptWay" title="Keep as a way of working…" subtitle="How this goal goes, as a routine in Routines" @click="startKeep" />
                  <v-list-item title="Look underneath" subtitle="The steps behind it, in Routines" :to="underneath" />
                  <v-list-item v-if="goal.status === 'open'" title="Set aside" @click="setAside(goal.id)" />
                  <v-list-item v-if="goal.status !== 'removed'" title="Remove" @click="remove(goal.id)" />
                </v-list>
              </v-menu>
          </div>
          <div v-if="doneWhen" class="unit__slot">
            <div class="unit__lab">{{ SLOTS[0] }} <i>{{ lens.words[0] }}</i></div>
            <div class="unit__val">Done when: {{ doneWhen }}</div>
          </div>
          <div class="unit__slot">
            <div class="unit__lab">{{ SLOTS[1] }} <i>{{ lens.words[1] }}</i></div>
            <div class="unit__val"><strong>{{ unitHow }}</strong><span v-if="goal.status === 'open'"> · <a href="#" class="goals__from-link" @click.prevent="startChange">Change how this goes</a></span></div>
          </div>
          <div class="unit__slot">
            <label class="unit__lab" :for="`expect-${goal.id}`">{{ SLOTS[2] }} <i>{{ lens.words[2] }}</i></label>
            <div class="unit__val">
              <v-textarea :id="`expect-${goal.id}`" :model-value="goal.unit.expect ?? ''" :placeholder="lens.expect" rows="1" auto-grow density="compact" variant="outlined" hide-details @update:model-value="(t) => unitWrite('expect', t)" />
            </div>
          </div>
          <div class="unit__slot">
            <div class="unit__lab">{{ SLOTS[3] }} <i>{{ lens.words[3] }}</i></div>
            <ol class="unit__steps" aria-label="Doing">
              <li v-for="(r, i) in rowsBefore" :key="r.itemId">
                <button type="button" class="unit__fold" :aria-expanded="!!unfolded[r.itemId]" @click="unfolded[r.itemId] = !unfolded[r.itemId]">
                  <span class="unit__num">{{ r.n }}.</span> <span class="unit__step">{{ stepLine(r.text) }}</span>
                  <span v-if="r.gave" class="unit__gave" :class="{ 'unit__gave--all': unfolded[r.itemId] }">{{ r.gave }}</span>
                </button>
              </li>
              <li v-if="hereRow && (view?.crumbs?.length ?? 0) > 1" class="unit__here-row" aria-current="step"><span class="unit__num">{{ hereRow.n }}.</span> {{ stepLine(hereRow.text) }}</li>
            </ol>
          </div>
        </section>

        <section v-if="goal.status === 'done' || view?.ended" class="goals__done" aria-label="What came of it">
          <v-btn v-if="partOf" color="primary" variant="flat" prepend-icon="mdi-arrow-left" class="mb-2" @click="router.push({ name: 'goals', query: { goal: partOf.goal.id } })">Back to “{{ partOf.goal.aim }}”</v-btn>
          <h2 class="goals__label">What came of it</h2>
          <ul class="goals__list">
            <li v-for="o in goal.outputs" :key="o.id" class="goals__row">
              <span class="goals__row-words goals__written">{{ o.words }}</span>
              <a v-if="o.link" :href="o.link.where" target="_blank" rel="noopener noreferrer" class="goals__row-note">{{ o.link.name }}</a>
              <v-btn v-if="startsAGoal(o)" variant="outlined" size="small" class="goals__from" @click="startFrom(goal, o)">Start a goal from this</v-btn>
            </li>
            <li v-if="!goal.outputs.length" class="goals__row goals__row-note">Nothing was kept.</li>
          </ul>
          <template v-if="written.length">
            <h2 class="goals__label">Written along the way</h2>
            <ul class="goals__list">
              <li v-for="(w, i) in written" :key="i" class="goals__row">
                <span v-if="w.ask" class="goals__row-note">{{ w.where.length ? `${w.where.join(" › ")} · ` : "" }}{{ w.ask }}</span>
                <span class="goals__row-words goals__written">{{ w.text }}</span>
              </li>
            </ul>
          </template>
          <template v-if="differently.length">
            <h2 class="goals__label">Next time I’d…</h2>
            <ul class="goals__list">
              <li v-for="(d, i) in differently" :key="i" class="goals__row">{{ d }}</li>
            </ul>
            <v-btn class="mt-3" color="primary" variant="flat" @click="startChange">Change how it goes next time</v-btn>
          </template>
          <!-- Revision 76: how this goal went, kept as a routine of the person's own. -->
          <p v-if="keptWay" class="goals__about">Kept as <router-link class="goals__from-link" :to="{ name: 'workflows', query: { id: keptWay.routineId } }">{{ keptWay.name }}</router-link>, in Routines.</p>
          <v-btn v-else variant="outlined" size="small" class="mt-3 goals__keep" @click="startKeep">Keep as a way of working</v-btn>
        </section>

        <template v-else-if="goal.status === 'aside'">
          <p>This goal is set aside. Everything in it is kept.</p>
          <v-btn color="primary" variant="flat" @click="takeUp(goal.id)">Take it up again</v-btn>
        </template>

        <p v-if="lastTime && goal.status === 'open'" class="goals__about">{{ lastTime }}</p>
        <section v-if="view && goal.status === 'open' && !view.ended" class="goals__step" aria-label="This step">
          <p v-for="u in used" :key="u" class="goals__about">As I said. {{ u }}</p>
          <p v-if="!view.form" class="goals__words" :class="{ goals__waiting: view.step.kind === 'wait' }">{{ titled(view.step.text) }}</p>
          <template v-if="!view.form">
            <div v-for="l in view.lists" :key="l.name" class="goals__given">
              <p class="goals__label">{{ l.label }}</p>
              <ul class="goals__given-list">
                <li v-for="(x, i) in l.items" :key="i">{{ x }}</li>
              </ul>
            </div>
          </template>
          <p v-if="view.step.kind === 'wait'" class="goals__about">On Home{{ view.step.since ? ` since ${new Date(view.step.since).toLocaleDateString()}` : "" }}.</p>
          <!-- A form: one question, one box, each its own step (Revision 64). -->
          <div v-if="view.form" class="goals__form" role="group" aria-label="These questions together">
            <div v-for="(f, fi) in view.form" :key="f.itemId" class="goals__form-field">
              <p class="goals__words">{{ titled(f.label) }}</p>
              <v-textarea
                v-model="formAnswers[f.itemId]"
                :label="f.list ? 'One per line' : undefined"
                :aria-label="f.label"
                :autofocus="wantFocus && fi === 0"
                :enterkeyhint="f.list ? 'enter' : fi < view.form.length - 1 ? 'next' : 'done'"
                autocapitalize="sentences"
                variant="outlined"
                rows="2"
                auto-grow
                hide-details
                class="mt-1"
                @keydown.enter="formEnter($event, fi)"
              />
              <ul v-if="partsFor(f.itemId).length" class="goals__list goals__parts" aria-label="Worked out as goals of their own">
                <li v-for="p in partsFor(f.itemId)" :key="p.id" class="goals__row">
                  <button type="button" class="goals__open" @click="router.push({ name: 'goals', query: { goal: p.id } })">
                    <span class="goals__row-words">{{ p.way ?? p.aim }}</span>
                    <span class="goals__row-note">{{ p.status === "done" ? (p.gave ? `Gave: ${p.gave}` : "Done") : p.status === "aside" ? "Set aside" : "Being worked out" }}</span>
                  </button>
                </li>
              </ul>
              <v-btn variant="text" size="small" prepend-icon="mdi-source-branch" class="goals__workout" @click="workOut(f)">I’m not sure yet</v-btn>
            </div>
          </div>
          <!-- Revision 79: a decision offers its options; choosing one gives it and moves on (as choosing does elsewhere). -->
          <div v-if="view.field?.options && !view.canBegin && !view.form" class="goals__options" role="group" :aria-label="view.step.text">
            <v-btn v-for="o in view.field.options" :key="o" variant="outlined" class="goals__option" :class="{ 'goals__option--chosen': sameWords(answer, o) }" @click="choose(o)">{{ o }}</v-btn>
          </div>
          <v-textarea
            v-if="view.field && !view.field.options && !view.canBegin && !view.form"
            :key="view.key"
            v-model="answer"
            :autofocus="wantFocus"
            :enterkeyhint="view.field.list ? 'enter' : 'next'"
            autocapitalize="sentences"
            :label="view.field.list ? 'One per line' : undefined"
            :aria-label="view.step.text"
            variant="outlined"
            rows="2"
            auto-grow
            class="mt-2"
            @keydown.enter="enterOn($event, view.field.list, goOn)"
          />
          <!-- Revision 66: a step can be worked out as a goal of its own, of any kind; what it gives comes back here. -->
          <ul v-if="parts.length && !view.form" class="goals__list goals__parts" aria-label="Worked out as goals of their own">
            <li v-for="p in parts" :key="p.id" class="goals__row">
              <button type="button" class="goals__open" @click="router.push({ name: 'goals', query: { goal: p.id } })">
                <span class="goals__row-words">{{ p.way ?? p.aim }}</span>
                <span class="goals__row-note">{{ p.status === "done" ? (p.gave ? `Gave: ${p.gave}` : "Done") : p.status === "aside" ? "Set aside" : "Being worked out" }}</span>
              </button>
            </li>
          </ul>
          <v-btn v-if="view.field && view.step.kind === 'step' && !view.canBegin && !view.form" variant="text" size="small" prepend-icon="mdi-source-branch" class="goals__workout" @click="workOut()">I’m not sure yet</v-btn>
          <!-- What the way is and how to answer, for whoever wants it: one tap away, after the question and its box, not between them. -->
          <template v-if="howItWorks.length">
            <v-btn variant="text" size="small" :prepend-icon="showHow ? 'mdi-chevron-up' : 'mdi-information-outline'" class="goals__how" :aria-expanded="showHow" @click="showHow = !showHow">How this works</v-btn>
            <div v-if="showHow" class="goals__how-text">
              <p v-for="(h, i) in howItWorks" :key="i" class="goals__hint">{{ h }}</p>
            </div>
          </template>
          <div class="goals__actions">
            <v-btn v-if="view.canBack" variant="text" @click="goBack">Back</v-btn>
            <v-spacer />
            <v-btn color="primary" variant="flat" :disabled="!!view.field?.options && !view.canBegin && !view.field.options.some((o) => sameWords(o, answer))" @click="goOn">{{ nextLabel }}</v-btn>
          </div>
        </section>

        <section v-if="isUnit" class="unit unit--tail" aria-label="What came back, and what it comes to">
          <ol v-if="rowsAfter.length" class="unit__steps unit__later" aria-label="Later">
            <li v-for="r in rowsAfter" :key="r.itemId" class="unit__later-row"><span class="unit__num">{{ r.n }}.</span> {{ stepLine(r.text) }}</li>
          </ol>
          <div class="unit__slot">
            <div class="unit__lab">{{ SLOTS[4] }} <i>{{ lens.words[4] }}</i></div>
            <div class="unit__val">
              <template v-if="back.count">{{ back.count }} back <a href="#" class="goals__from-link" :aria-expanded="showBack" @click.prevent="showBack = !showBack">{{ showBack ? "Hide" : "Show all" }}</a></template>
              <span v-else class="goals__row-note">Nothing yet.</span>
              <ul v-if="showBack" class="unit__back">
                <li v-for="(b, i) in back.items" :key="i"><span class="goals__row-note">{{ stepLine(b.text) }} →</span> {{ b.gave }}</li>
              </ul>
            </div>
          </div>
          <div class="unit__slot">
            <label class="unit__lab" :for="`so-${goal.id}`">{{ SLOTS[5] }} <i>{{ lens.words[5] }}</i></label>
            <div class="unit__val">
              <v-textarea :id="`so-${goal.id}`" :model-value="goal.unit.so ?? ''" :placeholder="lens.so" rows="2" auto-grow density="compact" variant="outlined" hide-details @update:model-value="(t) => unitWrite('so', t)" />
              <span v-if="goal.unit.expect" class="goals__row-note">{{ goal.status === "done" ? "You expected" : "Against" }}: {{ goal.unit.expect }}</span>
              <p v-if="review && review.status !== 'done'" class="unit__review-open">
                Reviewing with <a href="#" class="goals__from-link" @click.prevent="openGoal(review.id)">{{ review.name }}</a><span class="goals__row-note"> · {{ review.status === "aside" ? "set aside" : "not finished" }}</span>
              </p>
              <template v-if="review?.status === 'done'">
                <div class="unit__review" :aria-label="`What ${review.name} gave`">
                  <p class="goals__row-note">From {{ review.name }}:</p>
                  <template v-if="review.work.length">
                    <h3 class="unit__sub">Still open</h3>
                    <ul class="unit__list">
                      <li v-for="w in review.work" :key="w" class="unit__item">
                        <span class="unit__item-words">{{ w }}</span>
                        <v-btn v-if="workFor(w)" variant="text" size="small" class="unit__item-go" @click="openGoal(workFor(w).id)">{{ workFor(w).status === "done" ? "Done" : "Open" }}</v-btn>
                        <v-btn v-else-if="goal.status !== 'aside'" variant="outlined" size="small" class="unit__item-go" :aria-label="`Work on: ${w}`" @click="workIt(w)">Work on it</v-btn>
                      </li>
                    </ul>
                  </template>
                  <template v-if="review.keep.length">
                    <h3 class="unit__sub">Keep doing</h3>
                    <ul class="unit__list">
                      <li v-for="k in review.keep" :key="k" class="unit__item"><span class="unit__item-words">{{ k }}</span></li>
                    </ul>
                  </template>
                  <template v-if="review.change.length">
                    <h3 class="unit__sub">Do differently</h3>
                    <ul class="unit__list">
                      <li v-for="c in review.change" :key="c" class="unit__item">
                        <span class="unit__item-words">{{ c }}</span>
                        <v-btn v-if="goal.status !== 'aside'" variant="outlined" size="small" class="unit__item-go" :aria-label="`Change the way: ${c}`" @click="proposeChange(c)">Change the way</v-btn>
                      </li>
                    </ul>
                  </template>
                </div>
              </template>
              <template v-if="reviews.length && goal.status !== 'aside' && review?.status !== 'open'">
                <v-btn variant="outlined" size="small" class="mt-2 unit__review-btn" :aria-expanded="showReviews" @click="showReviews = !showReviews">{{ review ? "Review again" : "Review what came back" }}</v-btn>
                <ul v-if="showReviews" class="unit__ways" aria-label="Ways to review">
                  <li v-for="w in reviews" :key="w.libId ?? w.routineId">
                    <button type="button" class="unit__way" @click="startReview(w)"><strong>{{ w.name }}</strong><span v-if="w.about" class="goals__row-note">{{ w.about }}</span></button>
                  </li>
                </ul>
              </template>
            </div>
          </div>
          <div v-if="goal.status === 'open'" class="unit__slot">
            <div class="unit__lab">{{ SLOTS[6] }} <i>{{ lens.words[6] }}</i></div>
            <div class="unit__val unit__then">
              <v-btn variant="outlined" size="small" @click="startChange">Change how</v-btn>
              <v-btn variant="outlined" size="small" @click="setAside(goal.id)">Set aside</v-btn>
            </div>
          </div>
        </section>

        <section class="goals__more goals__actions" aria-label="More about this goal">
          <v-btn v-if="!isUnit" variant="text" size="small" :prepend-icon="showPlan ? 'mdi-chevron-up' : 'mdi-chevron-down'" @click="showPlan = !showPlan">The whole plan</v-btn>
          <v-btn v-if="written.length && goal.status !== 'done'" variant="text" size="small" :prepend-icon="showWritten ? 'mdi-chevron-up' : 'mdi-chevron-down'" @click="showWritten = !showWritten">Written so far</v-btn>
          <v-spacer />
          <ul v-if="showWritten && goal.status !== 'done'" class="goals__list goals__plan" aria-label="Written so far">
            <li v-for="(w, i) in written" :key="i" class="goals__row">
              <span v-if="w.ask" class="goals__row-note">{{ w.where.length ? `${w.where.join(" › ")} · ` : "" }}{{ w.ask }}</span>
              <span class="goals__row-words goals__written">{{ w.text }}</span>
            </li>
          </ul>
          <ol v-if="showPlan" class="goals__list goals__plan">
            <li v-for="(p, i) in plan" :key="i" class="goals__row" :class="{ 'goals__row--here': p.here, 'goals__row--done': p.done }" :aria-current="p.here ? 'step' : undefined">
              <span class="goals__row-words">{{ p.text }}</span>
              <span v-if="p.here" class="goals__row-note goals__here">Here</span>
              <span v-else-if="p.about" class="goals__row-note">{{ p.about }}</span>
            </li>
            <li v-for="(c, i) in goal.changes ?? []" :key="`c${i}`" class="goals__row goals__row-note">Changed: {{ c.what }}<template v-if="c.why"> — {{ c.why }}</template></li>
          </ol>
          <!-- One primary action in view (Revision 56): the rest behind ⋯. -->
          <v-menu v-if="!isUnit" location="top end">
            <template #activator="{ props: menu }">
              <v-btn v-bind="menu" icon="mdi-dots-horizontal" size="small" variant="text" aria-label="More for this goal" class="goals__menu" />
            </template>
            <v-list density="compact">
              <v-list-item v-if="goal.status !== 'removed'" title="Change how this goes…" @click="startChange" />
              <v-list-item v-if="goal.status !== 'removed' && !keptWay" title="Keep as a way of working…" subtitle="How this goal goes, as a routine in Routines" @click="startKeep" />
              <v-list-item title="Look underneath" subtitle="The steps behind it, in Routines" :to="underneath" />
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
        <p v-if="!listed.length" class="goals__about">Something I want, worked toward one step at a time.</p>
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
      </template>
    </v-container>

    <!-- Start a goal: one question per screen. Leaving it changes nothing. -->
    <!-- Persistent: a stray tap outside closed it and lost what was typed; Cancel is the way out. -->
    <v-dialog v-model="wizard.open" max-width="560" scrollable persistent scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg" variant="outlined" class="goals__wizard" aria-label="Start a goal">
        <v-card-title class="px-6 pt-6 pb-0 text-wrap">{{ wizard.partOf ? "I’m not sure yet" : "Start a goal" }}</v-card-title>
        <p class="px-6 goals__count">{{ wizard.at + 1 }} of {{ questions.length }}</p>
        <v-card-text class="px-6 py-3">
          <p v-if="wizard.partOf" class="goals__about">{{ wizard.partOf.ask }}</p>
          <template v-if="question === 'aim'">
            <p class="goals__q">{{ aimStem }}</p>
            <v-textarea v-model="wizard.aim" :aria-label="aimStem" variant="outlined" rows="2" auto-grow hide-details autofocus :enterkeyhint="lastQuestion ? 'done' : 'next'" autocapitalize="sentences" @keydown.enter="enterOn($event, false, wizardNext)" />
          </template>
          <template v-else-if="question === 'kind'">
            <p class="goals__q">Right now…</p>
            <v-radio-group :model-value="wizard.kind" hide-details @update:model-value="chooseKind">
              <v-radio v-for="w in IN_THE_WAY" :key="w.kind" :value="w.kind">
                <template #label>
                  <span class="goals__choice"><strong>{{ w.says }}</strong><span>{{ w.about }}</span></span>
                </template>
              </v-radio>
            </v-radio-group>
            <template v-if="wizard.partOf && wizard.here">
              <p class="goals__label mt-3">Something else</p>
              <v-radio-group :model-value="wizard.kind" hide-details aria-label="Something else" @update:model-value="chooseKind">
                <v-radio v-for="w in ELSE" :key="w.kind" :value="w.kind">
                  <template #label>
                    <span class="goals__choice"><strong>{{ w.says }}</strong><span>{{ w.about }}</span></span>
                  </template>
                </v-radio>
              </v-radio-group>
            </template>
          </template>
          <!-- The strategies for what is in the way, each by its cue in my own voice; the ones that fit the step first. -->
          <template v-else-if="question === 'how'">
            <p class="goals__q">Which is closest?</p>
            <v-radio-group v-model="wizard.how" hide-details class="goals__ways" aria-label="Ways to go about it">
              <v-radio v-for="w in shownWays" :key="w.name" :value="String(wizard.ways.indexOf(w))">
                <template #label>
                  <span class="goals__choice"><strong>{{ w.cue }}</strong><span>{{ w.name }}</span></span>
                </template>
              </v-radio>
              <v-radio value="own">
                <template #label>
                  <span class="goals__choice"><strong>None of these</strong><span>I’ll say what I want to {{ wizard.kind === "find" ? "find out" : wizard.kind === "decide" ? "decide" : "make" }}</span></span>
                </template>
              </v-radio>
            </v-radio-group>
            <v-btn v-if="!wizard.more && wizard.ways.length > SHOWN" variant="text" size="small" prepend-icon="mdi-chevron-down" class="mt-1" @click="wizard.more = true">More ways ({{ wizard.ways.length - SHOWN }})</v-btn>
          </template>
          <template v-else>
            <p class="goals__q">I’ll go about it…</p>
            <v-radio-group v-model="wizard.from" hide-details>
              <v-radio v-for="g in earlier" :key="g.id" :value="g.id" :label="goals.wayOf(g) ? `my way “${g.keptAs.name}”` : `the way I did “${g.aim}”`" />
              <v-radio value="" label="the usual way" />
            </v-radio-group>
          </template>
        </v-card-text>
        <v-card-actions class="px-6 pb-5">
          <v-btn variant="text" @click="wizard.open = false">Cancel</v-btn>
          <v-spacer />
          <v-btn v-if="wizard.at > 0" variant="text" @click="wizard.at--">Back</v-btn>
          <v-btn color="primary" variant="flat" :disabled="!canGoOn" @click="wizardNext">{{ lastQuestion ? "Start" : "Next" }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Make it a way of working: one field. Leaving it keeps nothing. -->
    <v-dialog v-model="keeping.open" max-width="560" persistent scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg" variant="outlined" class="goals__wizard" aria-label="Keep as a way of working">
        <v-card-title class="px-6 pt-6 pb-0 text-wrap">Keep as a way of working</v-card-title>
        <v-card-text class="px-6 py-3">
          <p class="goals__q">I’d call this way of working…</p>
          <v-text-field v-model="keeping.name" aria-label="I’d call this way of working…" variant="outlined" autofocus enterkeyhint="done" autocapitalize="sentences" :error-messages="keeping.error ? [keeping.error] : []" @update:model-value="keeping.error = ''" @keydown.enter.prevent="keep" />
          <p class="goals__about">How this goal goes, with what was changed in it, is kept in Routines under that name.</p>
        </v-card-text>
        <v-card-actions class="px-6 pb-5">
          <v-btn variant="text" @click="keeping.open = false">Cancel</v-btn>
          <v-spacer />
          <v-btn color="primary" variant="flat" :disabled="!keeping.name.trim()" @click="keep">Keep</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Change how this goes: one question per screen; nothing changes until Keep. -->
    <v-dialog v-model="changing.open" max-width="560" scrollable persistent scrim="rgba(0,0,0,0.35)">
      <v-card rounded="lg" variant="outlined" aria-label="Change how this goes">
        <v-card-title class="px-6 pt-6 pb-0 text-wrap">Change how this goes</v-card-title>
        <p class="px-6 goals__count">{{ changing.at + 1 }} of {{ steps.length }}</p>
        <v-card-text class="px-6 py-3">
          <template v-if="changeAt === 'pick'">
            <p class="goals__q">Which part?</p>
            <v-radio-group v-model="changing.picked" hide-details>
              <v-radio v-for="(t, i) in planRows" :key="t.item" :value="String(i)" :label="t.text" />
            </v-radio-group>
          </template>
          <template v-else-if="changeAt === 'what'">
            <p class="goals__about mb-2">“{{ changing.target?.text }}”</p>
            <p class="goals__q">What do you want to change?</p>
            <v-radio-group :model-value="changing.kind" hide-details @update:model-value="chooseChange">
              <v-radio v-for="c in CHANGES" :key="c.kind" :value="c.kind" :label="c.label" />
            </v-radio-group>
          </template>
          <template v-else-if="changeAt === 'detail'">
            <template v-if="changing.kind === 'extra'">
              <p class="goals__q">What should it ask, every time?</p>
              <v-textarea v-model="changing.text" label="The question" variant="outlined" rows="2" auto-grow hide-details autofocus autocapitalize="sentences" />
              <p class="goals__q mt-4">What will the answer be?</p>
              <v-radio-group v-model="changing.type" hide-details>
                <v-radio v-for="k in ANSWER_KINDS" :key="k.type" :value="k.type" :label="k.label" />
              </v-radio-group>
            </template>
            <template v-else-if="changing.kind === 'reword'">
              <p class="goals__q">How should it say it?</p>
              <v-textarea v-model="changing.text" label="In your words" variant="outlined" rows="2" auto-grow hide-details autofocus enterkeyhint="next" autocapitalize="sentences" @focus.once="selectAll" @keydown.enter="changeEnter" />
            </template>
            <template v-else-if="changing.kind === 'split'">
              <p class="goals__q">What are the smaller steps? One per line.</p>
              <v-textarea v-model="changing.lines" label="One per line" variant="outlined" rows="3" auto-grow hide-details autofocus autocapitalize="sentences" />
            </template>
            <template v-else>
              <p class="goals__q">What do you wait for first?</p>
              <v-text-field v-model="changing.text" label="For example: a walk to think it over" variant="outlined" hide-details autofocus enterkeyhint="next" @keydown.enter="changeEnter" />
            </template>
          </template>
          <template v-else>
            <p class="goals__q">Here’s how “{{ changing.target?.way }}” will go.</p>
            <ol class="goals__list">
              <li v-for="(p, i) in preview" :key="i" class="goals__row" :class="{ 'goals__row--changed': p.changed }">
                <span class="goals__row-words">{{ p.text }}</span>
                <span v-if="p.here" class="goals__row-note">You’re here</span>
                <span v-if="p.changed" class="goals__row-note">Changed</span>
              </li>
            </ol>
            <p class="goals__about">{{ (changing.kind === "wait" && !changing.fromSheet) || changing.fromPlan ? "From the next time this comes up" : "From now on" }}, {{ changeOwned ? (changing.fromPlan ? "in this goal’s way of doing it. Start a goal from how you did this one to use it" : "in this goal only") : `here and in every goal that uses “${changing.target?.way}”` }}.</p>
            <v-text-field v-model="changing.why" label="Why? (you can skip this)" variant="outlined" hide-details class="mt-3" enterkeyhint="done" @keydown.enter="changeEnter" />
          </template>
        </v-card-text>
        <v-card-actions class="px-6 pb-5">
          <v-btn variant="text" @click="changing.open = false">Cancel</v-btn>
          <v-spacer />
          <v-btn v-if="changing.at > 0" variant="text" @click="changing.at--">Back</v-btn>
          <v-btn v-if="changeAt === 'preview'" color="primary" variant="flat" :disabled="!canGoOnChange" @click="keepChange">Keep</v-btn>
          <v-btn v-else color="primary" variant="flat" :disabled="!canGoOnChange" @click="changing.at++">Next</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- At the bottom, by the thumb: at the top it covered "← Goals". -->
    <v-snackbar :model-value="!!notice" :timeout="6000" location="bottom" @update:model-value="(v) => { if (!v) { notice = ''; lastChange = false; lastAside = null; } }">
      {{ notice }}
      <template #actions>
        <v-btn v-if="lastRemoved" variant="text" color="primary" @click="undoRemove">Undo</v-btn>
        <v-btn v-else-if="lastAside" variant="text" color="primary" @click="undoAside">Undo</v-btn>
        <v-btn v-else-if="lastChange" variant="text" color="primary" @click="undoChange">Undo</v-btn>
      </template>
    </v-snackbar>
  </v-main>
</template>

<style scoped>
.goals__options { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
.goals__option { justify-content: flex-start; text-transform: none; letter-spacing: 0; height: auto !important; min-height: 44px; white-space: normal; text-align: left; padding: 8px 14px; }
.goals__option :deep(.v-btn__content) { white-space: normal; }
.goals__option--chosen { border-color: rgb(var(--v-theme-primary)); color: rgb(var(--v-theme-primary)); }
/* The investigate unit: a label column beside each slot; one column on a phone. */
.unit { display: grid; gap: 10px; margin-top: 12px; min-width: 0; }
.unit--tail { margin-top: 16px; }
.unit__lens-row { display: flex; justify-content: flex-end; align-items: center; gap: 4px; }
.unit__lens { text-transform: none; letter-spacing: 0; }
.unit__slot { display: grid; grid-template-columns: 84px 1fr; gap: 8px; align-items: start; min-width: 0; }
.unit__lab { font-size: 0.7rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); padding-top: 4px; line-height: 1.25; }
.unit__lab i { display: block; font-style: normal; font-weight: 400; text-transform: none; letter-spacing: 0; color: rgb(var(--v-theme-primary)); }
.unit__val { min-width: 0; display: grid; gap: 4px; overflow-wrap: anywhere; }
.unit__steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; min-width: 0; }
.unit__steps > li { min-width: 0; }
.unit__fold { display: block; width: 100%; min-width: 0; text-align: left; font: inherit; font-size: 0.9rem; color: inherit; background: rgba(var(--v-theme-on-surface), 0.04); border: none; border-left: 2px solid rgb(var(--v-theme-primary)); border-radius: 0 8px 8px 0; padding: 8px 10px; min-height: 44px; cursor: pointer; overflow: hidden; }
.unit__gave { display: block; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.unit__gave--all { white-space: normal; }
.unit__gave::before { content: "→ "; color: rgb(var(--v-theme-primary)); }
.unit__num { color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
.unit__here-row { font-weight: 600; font-size: 0.9rem; padding: 4px 0 0 12px; border-left: 2px solid rgb(var(--v-theme-primary)); }
.unit__later { margin-left: 92px; }
.unit__later-row { font-size: 0.9rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); padding: 6px 10px; border-left: 2px solid rgba(var(--v-theme-on-surface), 0.12); }
.unit__back { margin: 4px 0 0; padding-left: 18px; }
.unit__then { display: flex; flex-wrap: wrap; gap: 6px; }
.unit__review-open { margin: 6px 0 0; }
.unit__review { margin-top: 8px; }
.unit__sub { font-size: 0.8rem; font-weight: 600; margin: 8px 0 2px; }
.unit__list { list-style: none; margin: 0; padding: 0; }
.unit__item { display: flex; align-items: center; gap: 8px; padding: 4px 0; min-width: 0; }
.unit__item-words { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.unit__item-go { flex: none; }
.unit__ways { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 6px; }
.unit__way { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; width: 100%; min-height: 44px; padding: 8px 10px; text-align: left; border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)); border-radius: 8px; background: transparent; color: inherit; font: inherit; }
@media (max-width: 420px) {
  .unit__slot { grid-template-columns: 1fr; gap: 2px; }
  .unit__lab i { display: inline; margin-left: 6px; }
  .unit__later { margin-left: 0; }
}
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
.goals__count-of { white-space: nowrap; }
.goals__from { align-self: flex-start; margin-top: 6px; }
.goals__parts { margin-top: 8px; }
.goals__workout { margin: 6px 0 0 -8px; }
.goals__from-link { color: rgb(var(--v-theme-primary)); }
.goals__q { margin: 0 0 12px; font-size: 1.05rem; font-weight: 500; }
.goals__waiting { color: rgb(var(--v-theme-primary)); }
.goals__how { margin: 2px 0 0 -8px; }
.goals__how-text { margin: 0 0 4px; }
.goals__hint { margin: 4px 0 0; font-size: 0.85rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); overflow-wrap: anywhere; }
.goals__given { margin-top: 10px; }
.goals__given .goals__label { margin: 0 0 2px; }
.goals__given-list { margin: 0; padding-left: 20px; font-size: 0.95rem; }
.goals__form { display: flex; flex-direction: column; gap: 18px; }
.goals__row--changed .goals__row-words { font-weight: 600; }
.goals__choice { display: flex; flex-direction: column; padding: 4px 0; }
.goals__choice span { font-size: 0.85rem; color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)); }
</style>
