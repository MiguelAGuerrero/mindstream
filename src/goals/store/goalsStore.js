// ---------------------------------------------------------------------------
// Goals' store (slice 5; docs/goals-design.md §11, §14). The goal records,
// kept in the runbook's database as one meta record (`goals`), beside the
// routines and runs they use. A goal's run is the runbook's (Goals is a view on
// the same engine, as Focus and Routines are: roadmap Revision 43); this store
// starts it, puts it down when the goal is set aside, and hands it back to
// Focus's list when the goal is removed, so it is never left with no ending.
// ---------------------------------------------------------------------------
import { acceptHMRUpdate, defineStore } from "pinia";
import { computed, ref, shallowRef } from "vue";
import { loadMeta, writeChanges } from "../../runbook/persistence/runbookDb";
import { useRunbookStore } from "../../runbook/store/runbookStore";
import { readRecord } from "../../engine/record";
import { readRoutine, readRun } from "../../engine/run";
import { nameKey } from "../../engine/values";
import { createGoal, noteChange, openPartsUnder, partsAt, finishGoal as finishReducer, keptAs as keptReducer, noteStep as noteReducer, openLoopsForGoals, recordOutput as recordReducer, removeGoal as removeReducer, restoreGoal as restoreReducer, setAsideGoal as asideReducer, takeUpGoal as takeUpReducer } from "../goalModel";
import { INVESTIGATE, SKELETONS, skeletonFor } from "../starters";
import { splitAt } from "../split";
import { setUnit as unitReducer } from "../unit";
import { readTyped } from "../vocabulary";
import { goalStep } from "../goalView";
import { applyChange, CHANGES } from "../change";

const KEY = "goals";
const LOADING = { ok: false, reason: "loading" };
const env = () => ({ now: new Date().toISOString(), makeId: () => `goal_${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}` });
const URL = /https?:\/\/\S+/;

export const useGoalsStore = defineStore("goals", () => {
  const goals = shallowRef({});
  const ready = ref(false);
  const loadError = ref(null);
  const saveError = ref(null);
  let loading = null;
  let chain = Promise.resolve();

  /** Reads the goals once (true when ready). */
  function hydrate() {
    if (!loading)
      loading = loadMeta(KEY).then(
        (m) => {
          goals.value = m && m.goals && typeof m.goals === "object" ? m.goals : {};
          ready.value = true;
          return true;
        },
        (e) => {
          loadError.value = e;
          loading = null;
          return false;
        },
      );
    return loading;
  }
  /** Resolves when every write so far has been saved. */
  const whenSaved = () => chain;

  function put(next) {
    if (next === goals.value) return false;
    goals.value = next;
    const snapshot = next;
    chain = chain.then(() => writeChanges({}, [{ key: KEY, goals: snapshot }])).catch((e) => {
      saveError.value = e;
    });
    return true;
  }
  const runbook = () => useRunbookStore();
  const goalOf = (id) => (Object.prototype.hasOwnProperty.call(goals.value, id) ? goals.value[id] : undefined);
  const runOpen = (g) => {
    const run = g?.runId ? readRun(runbook().data, g.runId) : undefined;
    return run && !run.endedAt ? run : undefined;
  };

  /**
   * A new goal (wizard 1, Start a goal): its run started from `fromGoal`'s routine (how you did it before), else the
   * person's own routine for this kind of goal, else a copy of the skeleton; its first step given the aim. What "done
   * enough" means and the limits are kept as the wizard's answers, offered when the run asks for them.
   */
/** The routine a goal's method was kept as (Revision 76), while it is still in the person's routines; else undefined. */
  const wayOf = (g) => {
    const r = g?.keptAs?.routineId ? readRoutine(runbook().data, g.keptAs.routineId) : undefined;
    return r?.named && !r.removedAt && !r.ownedBy ? r.id : undefined;
  };
  /**
   * Make it a way of working (Revision 76): the goal's own method kept in the person's routines under `name`, and
   * remembered with the goal. The routine is the runbook's (its Undo and its removal are there); nothing is left open
   * here. Answers the runbook's reason when it refuses ("empty", "same-name").
   */
  function keepAsWay({ id, name } = {}) {
    if (!ready.value || !runbook().ready) return LOADING;
    const g = goalOf(id);
    if (!g || g.status === "removed" || !g.routineId) return { ok: false, reason: "cannot" };
    const r = runbook().keepWay({ routineId: g.routineId, words: name });
    if (!r.ok) return r;
    put(keptReducer(goals.value, { id, routineId: r.routineId, name: readRoutine(runbook().data, r.routineId)?.words ?? name }, env()));
    return { ok: true, routineId: r.routineId };
  }
    function startGoal({ aim, kind, done = "", limit = "", fromGoal, cameFrom, partOf, way, given } = {}) {
    if (!ready.value || !runbook().ready) return LOADING;
    // Revision 75: a way of working that fits a step, run as a part of it: titled by the step's words, started from
    // what it takes (`given`), its kind "way".
    if (way) {
      kind = "way";
      aim = aim ?? partOf?.ask ?? way.name;
    }
    // Decision 11: Start a goal asks only for the aim; a goal with no kind chosen is worked by the general routine.
    if (!way && !kind) kind = "work";
    const skeleton = way ? null : (skeletonFor(kind) ?? (kind === "work" ? SKELETONS[0] : null));
    const words = String(aim ?? "").trim();
    if ((!skeleton && !way) || !words) return { ok: false, reason: words ? "cannot" : "empty" };
    const e = env();
    const id = e.makeId();
    const from = fromGoal ? goalOf(fromGoal) : undefined;
    // Decision 10: a goal is worked by the general routine, given its aim; one started from an earlier goal's method
    // runs that method (given the aim when it takes one, else answering its first step with it, as skeletons did).
    const fromRoutine = way ? undefined : wayOf(from) ?? from?.routineId;
    const takesAim = (rid) => (readRoutine(runbook().data, rid)?.sig?.takes ?? []).includes("aim");
    const aimGiven = [{ name: "aim", items: [words] }];
    const run = way
      ? runbook().startGoalRun({ routineId: way.routineId, libId: way.libId, owner: id, given })
      : fromRoutine && !takesAim(fromRoutine)
        ? runbook().startGoalRun({ routineId: fromRoutine, libId: skeleton.id, owner: id, aim: words })
        : runbook().startGoalRun({ routineId: fromRoutine, libId: INVESTIGATE, owner: id, given: aimGiven });
    if (!run.ok) return run;
    const answers = {};
    if (String(done).trim()) answers["criterion · done"] = String(done).trim();
    if (String(limit).trim()) answers["criterion · limit"] = String(limit).trim();
    // Every new goal is a unit (decisions 7 and 10): its run is the general routine's, seen through a lens. Goals made before keep their screen.
    const made = createGoal(goals.value, { aim: words, kind, routineId: run.routineId, answers, cameFrom, partOf, unit: true, ...(way && { way: way.name }) }, { ...e, makeId: () => id });
    put({ ...made.goals, [id]: { ...made.goals[id], runId: run.runId } });
    return { ok: true, id, runId: run.runId, routineId: run.routineId };
  }

  /**
   * Decision 11, Split it (map): the step that finds out what each part comes to starts each part not yet started as a
   * goal of its own, worked by the general routine, part of that step; what each comes to (its claim) is offered back
   * there. Each part ends as any goal does (Done, Set aside with Undo, Remove); setting the goal aside sets its open
   * parts aside with it (D15). Answers { ok, started: [ids] }.
   */
  function startParts({ id } = {}) {
    if (!ready.value || !runbook().ready) return LOADING;
    const g = goalOf(id);
    if (!g || g.status !== "open" || !g.runId) return { ok: false, reason: "cannot" };
    const at = splitAt(runbook().data, g.runId);
    if (!at) return { ok: false, reason: "cannot" };
    const have = new Set(partsAt(goals.value, id, at.key).map((p) => p.aim));
    const started = [];
    for (const aim of at.parts) {
      if (have.has(aim)) continue;
      const r = startGoal({ aim, kind: "work", partOf: { goal: id, key: at.key, ask: aim, need: "claim", split: true } });
      if (r.ok) started.push(r.id);
    }
    return started.length ? { ok: true, started } : { ok: false, reason: "none" };
  }

  /** Set aside: kept, its run put down, with its open parts (D15); taken up again with Take up. */
  function setAsideGoal({ id } = {}) {
    if (!ready.value) return LOADING;
    const g = goalOf(id);
    const next = asideReducer(goals.value, { id }, env());
    if (next === goals.value) return { ok: false, reason: "cannot" };
    // Its open parts are set aside with it (D15): their runs are put down too.
    for (const x of [g, ...openPartsUnder(goals.value, id).map(goalOf)]) {
      const run = runOpen(x);
      if (run && run.status === "running") runbook().leaveRun({ runId: run.id });
    }
    put(next);
    return { ok: true };
  }
  /** Taken up again (the Undo of Set aside). */
  function takeUpGoal({ id } = {}) {
    if (!ready.value) return LOADING;
    return { ok: put(takeUpReducer(goals.value, { id })) };
  }
  /** Removed: never deleted; its run, if open, is listed as a run of its own again (in Focus, where End is). */
  function removeGoal({ id } = {}) {
    if (!ready.value) return LOADING;
    const g = goalOf(id);
    const next = removeReducer(goals.value, { id }, env());
    if (next === goals.value) return { ok: false, reason: "cannot" };
    const run = runOpen(g);
    if (run) runbook().setRunOwner({ runId: run.id, owner: null });
    put(next);
    return { ok: true };
  }
  /** Brought back as it was (the Undo of Remove); its run, if still open, is the goal's again. */
  function restoreGoal({ id } = {}) {
    if (!ready.value) return LOADING;
    const next = restoreReducer(goals.value, { id });
    if (next === goals.value) return { ok: false, reason: "cannot" };
    const run = runOpen(goalOf(id));
    if (run) runbook().setRunOwner({ runId: run.id, owner: id });
    put(next);
    return { ok: true };
  }
  /** The lens a unit is seen through (src/goals/unit.js). Leaves nothing open. */
  function setUnit({ id, lens } = {}) {
    if (!ready.value) return LOADING;
    const next = unitReducer(goals.value, { id, lens });
    return { ok: next === goals.value ? !!goalOf(id)?.unit : put(next) };
  }
  /** What the person answered at a step, kept with the goal under the step's place, with its question. Leaves nothing open. */
  function noteStep({ id, key, text, ask } = {}) {
    if (!ready.value) return LOADING;
    put(noteReducer(goals.value, { id, key, text, ask }, env()));
    return { ok: true };
  }
  /** An output kept with the goal: a type, words and/or a link. */
  function recordOutput({ id, type, words, link, runId } = {}) {
    if (!ready.value) return LOADING;
    return { ok: put(recordReducer(goals.value, { id, type, words, link, runId }, env())) };
  }
  /**
   * Done: the goal's run has ended; what its routine gives back is kept as the goal's outputs (each a type, its words,
   * and a link when the words hold one), and the goal is done.
   */
  function finishGoal({ id } = {}) {
    if (!ready.value) return LOADING;
    const g = goalOf(id);
    if (!g || (g.status !== "open" && g.status !== "aside")) return { ok: false, reason: "cannot" };
    let next = goals.value;
    const raw = g.runId ? runbook().data.runs[g.runId] : undefined;
    // What the run holds at its top level when it ends is what it gave; the record (which stops growing past its size
    // limit) is only the fallback, for a run whose values are gone.
    const held = (g.runId ? readRun(runbook().data, g.runId)?.values : undefined) ?? [];
    const record = readRecord(raw);
    const gives = readRoutine(runbook().data, g.routineId)?.sig?.gives ?? [];
    for (const name of gives) {
      if (!readTyped(name).known || nameKey(name) === "aim") continue;
      const same = (v) => nameKey(v.name) === nameKey(name) && v.items?.length;
      const top = held.filter((v) => v.level === 0 && same(v)).at(-1) ?? record?.values.filter(same).at(-1);
      if (!top) continue;
      const words = top.items.join("\n");
      const where = URL.exec(words)?.[0];
      next = recordReducer(next, { id, type: name, words, ...(where && { link: { name: where, where } }), runId: g.runId }, env());
    }
    next = finishReducer(next, { id }, env());
    put(next);
    return { ok: true };
  }

  /**
   * Change how this goes (wizard 2): the change made on the way of working the step is in (one write, one Undo, from
   * Home's notice or the goal's), and noted with the goal: what, and why. Answers { ok, reach, said }.
   */
  function changeHowItGoes({ id, target, change, why = "" } = {}) {
    if (!ready.value || !runbook().ready) return LOADING;
    const g = goalOf(id);
    if (!g || !target) return { ok: false, reason: "gone" };
    const e = env();
    const before = runbook().data;
    const r = applyChange(before, target, change, { now: e.now, id: () => `${e.makeId()}_s` });
    if (!r.ok) return r;
    const done = runbook().applyComputed({ from: before, to: r.data, said: r.said });
    if (!done.ok) return done;
    const label = CHANGES.find((c) => c.kind === change.kind)?.label ?? change.kind;
    const many = change.kind === "split" ? (Array.isArray(change.lines) ? change.lines : String(change.text ?? "").split(/\r?\n/)).map((l) => l.trim()).filter(Boolean) : null;
    const detail = many ? `: ${many.join(" / ")}` : change.text ? `: “${String(change.text).trim()}”` : "";
    put(noteChange(goals.value, { id, way: target.way, what: `${label}${detail} (${target.text})`, why }, e));
    return { ok: true, reach: r.reach, said: r.said };
  }

  /** Home's rows: each open goal, where it is, ending by Set aside from the row (Undo: Take up). */
  const openLoops = computed(() =>
    openLoopsForGoals(goals.value).map((l) => {
      // Where the work is (D15): the deepest open part, with the path down to it; else the goal itself.
      const path = [];
      let g = goalOf(l.place.goal);
      // (A split's parts are rows of their own: the goal waits on them.)
      for (let child; (child = Object.values(goals.value).find((x) => x.partOf?.goal === g.id && !x.partOf.split && x.status === "open")); g = child) path.push(child.way ?? child.aim);
      const waiting = Object.values(goals.value).filter((x) => x.partOf?.goal === g.id && x.partOf.split && x.status === "open").length;
      const at = g?.runId ? goalStep(runbook().data, g.runId) : null;
      // A wait says so (Goals slice 6): it stays listed, so it is there when the world has moved.
      const here = !at || at.ended ? "Ready to finish" : at.step.kind === "wait" ? at.step.text : `At: ${at.step.text}`;
      const step = waiting ? `Waiting on ${waiting} part${waiting === 1 ? "" : "s"}` : here;
      const next = [l.partOf && `Part of “${l.partOf}”`, path.length ? `${path.join(" › ")} › ${step}` : step].filter(Boolean).join(" · ");
      return { ...l, next, ...(path.length && { path }) };
    }),
  );

  return { goals, ready, loadError, saveError, openLoops, hydrate, whenSaved, changeHowItGoes, startGoal, startParts, setAsideGoal, takeUpGoal, removeGoal, restoreGoal, recordOutput, keepAsWay, wayOf, noteStep, setUnit, finishGoal };
});

if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useGoalsStore, import.meta.hot));
