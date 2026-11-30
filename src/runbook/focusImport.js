// ---------------------------------------------------------------------------
// Focus's contexts brought in as runs, once (roadmap Revision 45, slice 3 of
// the runbook merge). Pure: (data, records, env) -> { data, report }.
//
// Focus kept "contexts" in its own database (`mindstream_focus`, store
// `focusContextsV1`): a stack of frames, the root being the problem and each
// frame below it a smaller focus, any frame holding an ordered plan of steps.
// Each one becomes a routine and a run at the same place, written with the
// engine's own verbs, so every rule the engine keeps holds for what is made:
//
//   the root frame          a routine, named by its words; its steps are the
//                           root's plan (or, with no plan, one step of the
//                           same words, as a one-off focus is)
//   a frame below it        the step it stands for (its plan step, or the one
//                           focus it was decomposed into), broken down into
//                           its own plan when it holds one
//   where it was            the run's place: the step the deepest frame is on
//   parked + waiting on     Pause, with the waiting-on words as the note
//   resolved                a finished run: paused with its takeaway as the
//                           note, then ended (the record keeps the note)
//   live                    put down (open, not running)
//   a decision step         a step that gives a value named by its words, its
//                           options kept on the step (`options`, `expects`)
//   a step's note, a choice that value, given by its step
//   notes, origin, request  kept on the run as `focus` (with the old context id),
//                           so a request Focus accepted still finds its run
//
// What has no place in a run is listed in `report.notCarried` (a note on a
// step done out of order, or on the focus itself), never silently dropped from
// view: the old database is left exactly as it was.
// ---------------------------------------------------------------------------
import { currentRun, editRoutine, isRunning, place, readRoutine, readRun, routineNamed, runVerb } from "../engine/run";
import { isName, MAX_NAME, tidyName } from "../engine/values";
import { cleanOptions, isDecision } from "../handoff/steps.js";

const text = (v) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
const isId = (v) => Number.isFinite(v) || (typeof v === "string" && v.trim().length > 0);

/** A frame as Focus stored it, read leniently (a step was a bare string, or { title, decision } before). */
function readFrame(raw) {
  if (!raw || typeof raw !== "object" || !isId(raw.id) || !text(raw.title)) return null;
  const steps = (Array.isArray(raw.steps) ? raw.steps : [])
    .map((s) => (typeof s === "string" ? { prompt: s } : s))
    .map((s) => (s && typeof s === "object" ? { prompt: text(s.prompt ?? s.title), decision: isDecision(s) || !!s.decision, options: cleanOptions(s.options ?? s.decision?.options) } : null))
    .filter((s) => s && s.prompt);
  const byStep = (values) => steps.map((_, i) => (Array.isArray(values) ? text(values[i]) : ""));
  const at = Number.isInteger(raw.stepIndex) ? Math.min(Math.max(raw.stepIndex, 0), steps.length) : 0;
  return {
    id: raw.id,
    title: text(raw.title),
    result: text(raw.result),
    steps,
    stepIndex: at,
    stepDone: steps.map((_, i) => (Array.isArray(raw.stepDone) ? raw.stepDone[i] === true : i < at)),
    stepResults: byStep(raw.stepResults),
    stepChoices: byStep(raw.stepChoices),
    fromStep: Number.isInteger(raw.fromStep) && raw.fromStep >= 0 ? raw.fromStep : null,
  };
}

/** A context as Focus stored it, or null when it has no usable root. */
export function readContext(raw) {
  if (!raw || typeof raw !== "object" || !isId(raw.id)) return null;
  const stack = (Array.isArray(raw.stack) ? raw.stack : []).map(readFrame).filter(Boolean);
  if (!stack.length) return null;
  const origin = raw.origin && typeof raw.origin === "object" && text(raw.origin.tool) && text(raw.origin.ref) ? { tool: text(raw.origin.tool), ref: text(raw.origin.ref) } : null;
  return {
    id: raw.id,
    stack,
    parked: raw.parked === true,
    waitingOn: text(raw.waitingOn),
    resolved: raw.resolved === true,
    notes: text(raw.notes),
    origin,
    handoffId: text(raw.handoffId) || null,
    awaitingHandoffId: text(raw.awaitingHandoffId) || null,
    spentSeconds: typeof raw.spentSeconds === "number" && raw.spentSeconds > 0 ? raw.spentSeconds : 0,
    createdAt: text(raw.createdAt),
  };
}

/** What a frame breaks down into: its plan's steps, or the one focus decomposed from it (the frame below). */
function childrenOf(stack, i) {
  const f = stack[i];
  if (f.steps.length) return f.steps.map((s) => s.prompt);
  const below = stack[i + 1];
  return below && below.fromStep == null ? [below.title] : [];
}

/** The item of `seq` a frame below stands for: its plan step, or the one focus decomposed into. */
const indexIn = (stack, i) => (stack[i - 1].steps.length ? stack[i].fromStep ?? 0 : 0);

const itemsOf = (data, seq) => readRoutine(data, seq)?.items ?? [];
const copy = (o) => ({ ...o });

/** A name not taken by another routine: the words, else the words with (2), (3)… */
export function freeName(data, words) {
  const base = Array.from(words).slice(0, 200).join("");
  if (!routineNamed(data, base)) return base;
  for (let n = 2; ; n++) if (!routineNamed(data, `${base} (${n})`)) return `${base} (${n})`;
}

/** A value name for a step: its words, tidied and cut to the engine's limit, once in its routine. */
export function valueName(words, taken) {
  let base = Array.from(tidyName(words.replace(/[{}]/g, ""))).slice(0, MAX_NAME - 4).join("").trim() || "answer";
  if (!isName(base)) base = "answer";
  let name = base;
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} ${n}`;
  taken.add(name.toLowerCase());
  return name;
}

/** A record of `data` patched (copy-on-write): the engine keeps fields it does not know. */
export function patchItem(data, seq, itemId, fields) {
  const r = data.routines[seq];
  const items = (Array.isArray(r.items) ? r.items : []).map((i) => (i && i.id === itemId ? { ...i, ...fields } : i));
  return { ...data, routines: { ...data.routines, [seq]: { ...r, items } } };
}
function patchRun(data, runId, fields) {
  return { ...data, runs: { ...data.runs, [runId]: { ...data.runs[runId], ...fields } } };
}

/**
 * One context into `data`: its routine, its run at its place, its values, its state. Returns { data, runId, notCarried }
 * or { data, skipped: reason } (data unchanged).
 */
function importOne(data, ctx, env) {
  const start = data;
  const notCarried = [];
  const step = (r, what) => {
    if (!r.ok) throw new Error(`${what}: ${r.reason}`);
    return r;
  };
  try {
    const { stack } = ctx;
    const root = stack[0];
    // The routine and its first layer.
    const made = step(runVerb(data, { kind: "new", words: freeName(data, root.title) }, env()), "new");
    data = made.data;
    const routineId = made.routineId;
    const top = childrenOf(stack, 0);
    for (const words of top.length ? top : [root.title]) data = step(editRoutine(data, routineId, { kind: "addStep", text: words }, env()), "addStep").data;

    // Down the stack: each frame is the item it stands for, broken down into its own plan.
    const levels = [{ seq: routineId, frame: top.length ? 0 : null }];
    const path = [];
    for (let i = 1; i < stack.length; i++) {
      const seq = levels[levels.length - 1].seq;
      const item = itemsOf(data, seq)[indexIn(stack, i)];
      if (!item) break;
      path.push(item.id);
      const kids = childrenOf(stack, i);
      if (!kids.length) break;
      data = step(editRoutine(data, seq, { kind: "breakDown", item: item.id, steps: kids }, env()), "breakDown").data;
      levels.push({ seq: itemsOf(data, seq).find((x) => x.id === item.id).ref, frame: i });
    }

    // Decisions give a value named by their words, with their options kept on the step; a step with a note or a choice gives one too.
    const values = [];
    for (const { seq, frame } of levels) {
      if (frame == null) continue;
      const f = stack[frame];
      const taken = new Set();
      itemsOf(data, seq).forEach((item, k) => {
        const s = f.steps[k];
        if (!s || item.ref) return;
        const said = f.stepChoices[k] || f.stepResults[k];
        if (!s.decision && !said) return;
        const name = valueName(s.prompt, taken);
        data = step(editRoutine(data, seq, { kind: "gives", item: item.id, name }, env()), "gives").data;
        if (s.decision) data = patchItem(data, seq, item.id, { expects: "decide", ...(s.options.length && { options: s.options }) });
        if (said) {
          values.push({ seq, item: item.id, name, text: said, at: [...pathTo(levels, seq, path), item.id], done: f.stepDone[k] });
          if (f.stepChoices[k] && f.stepResults[k]) notCarried.push({ context: ctx.id, what: "note", text: f.stepResults[k], on: s.prompt });
        }
      });
    }

    // Where it was: the step the deepest frame is on.
    const deepest = stack[stack.length - 1];
    const last = levels[levels.length - 1];
    let to = [...path];
    if (last.frame === stack.length - 1 && deepest.steps.length) {
      const k = Math.min(deepest.stepIndex, deepest.steps.length - 1);
      to = [...pathTo(levels, last.seq, path), itemsOf(data, last.seq)[k].id];
    } else if (!to.length) to = [itemsOf(data, routineId)[0].id];

    // The run, at its place. (Putting it there makes it the one running: whatever was is put back afterwards.)
    const pushed = step(runVerb(data, { kind: "push", routineId }, env()), "push");
    data = pushed.data;
    const runId = pushed.runId;
    // Values first, each at its own step, in order, then the place.
    for (const v of values) {
      if (!v.done && !sameStep(v.at, to)) {
        notCarried.push({ context: ctx.id, what: "note", text: v.text, on: itemsOf(data, v.seq).find((x) => x.id === v.item)?.text ?? "" });
        continue;
      }
      data = step(runVerb(data, { kind: "jump", runId, to: { path: v.at } }, env()), "jump").data;
      data = step(runVerb(data, { kind: "value", runId, name: v.name, text: v.text, item: v.item }, env()), "value").data;
    }
    data = step(runVerb(data, { kind: "jump", runId, to: { path: to } }, env()), "jump").data;
    // A value given at a step past the place (done out of order) is hidden until reached again: listed, not lost from the old database.
    const kept = new Set((readRun(data, runId)?.values ?? []).map((e) => `${e.item}|${e.name}`));
    for (const v of values) if ((v.done || sameStep(v.at, to)) && !kept.has(`${v.item}|${v.name}`)) notCarried.push({ context: ctx.id, what: "note", text: v.text, on: itemsOf(data, v.seq).find((x) => x.id === v.item)?.text ?? "" });

    // A reflection on a focus that is not a step of a plan has no field of its own: it becomes (part of) the note.
    const reflections = stack.filter((f, i) => f.result && !(i > 0 && stack[i - 1].steps.length)).map((f) => f.result);
    const note = [ctx.waitingOn, ...reflections].filter(Boolean).join(" · ");

    // Its state.
    if (ctx.resolved) {
      data = step(runVerb(data, { kind: "pause", runId, ...(note && { reason: note }) }, env()), "pause").data;
      data = step(runVerb(data, { kind: "done", runId, whole: true }, env()), "end").data;
    } else if (ctx.parked || note) {
      data = step(runVerb(data, { kind: "pause", runId, ...(note && { reason: note }) }, env()), "pause").data;
    } else {
      data = step(runVerb(data, { kind: "home", runId }, env()), "home").data;
    }
    // What tied it to other tools, and where it came from.
    data = patchRun(data, runId, {
      focus: {
        context: ctx.id,
        ...(ctx.notes && { notes: ctx.notes }),
        ...(ctx.origin && { origin: copy(ctx.origin) }),
        ...(ctx.handoffId && { handoffId: ctx.handoffId }),
        ...(ctx.awaitingHandoffId && !ctx.resolved && { awaiting: ctx.awaitingHandoffId }),
        ...(ctx.spentSeconds && { spentSeconds: ctx.spentSeconds }),
        imported: env().now,
      },
    });
    return { data, runId, routineId, notCarried };
  } catch (error) {
    return { data: start, skipped: error?.message ?? String(error) };
  }
}

/** The item ids from the first layer down to (not including) the items of `seq`. */
function pathTo(levels, seq, path) {
  const at = levels.findIndex((l) => l.seq === seq);
  return path.slice(0, Math.max(at, 0));
}
const sameStep = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * Every context brought in. `env()` gives the env for one engine write (`{ now, id }`). Nothing that was running is
 * left put down by it, and nothing imported is left running.
 * Report: { contexts: { [contextId]: runId }, routines, runs, finished, paused, putDown, skipped: [{ context, reason }], notCarried }.
 */
export function importContexts(data, records, env) {
  const before = data;
  const wasRunning = (() => {
    const cur = currentRun(data);
    return cur && isRunning(data, cur) ? cur.id : null;
  })();
  const report = { contexts: {}, routines: 0, runs: 0, finished: 0, paused: 0, putDown: 0, skipped: [], notCarried: [] };
  const contexts = (Array.isArray(records) ? records : [])
    .map((raw) => ({ raw, ctx: readContext(raw) }))
    .sort((a, b) => (Number(a.ctx?.id) || 0) - (Number(b.ctx?.id) || 0));
  for (const { raw, ctx } of contexts) {
    if (!ctx) {
      report.skipped.push({ context: raw?.id ?? null, reason: "no focus to bring in" });
      continue;
    }
    const r = importOne(data, ctx, env);
    if (r.skipped) {
      report.skipped.push({ context: ctx.id, reason: r.skipped });
      continue;
    }
    data = r.data;
    report.contexts[String(ctx.id)] = r.runId;
    report.routines++;
    report.runs++;
    const run = data.runs[r.runId];
    if (run.endedAt) report.finished++;
    else if (run.status === "paused") report.paused++;
    else report.putDown++;
    report.notCarried.push(...r.notCarried);
  }
  // What was running before is running again (a jump put it down).
  if (wasRunning && data !== before) {
    const back = runVerb(data, { kind: "resume", runId: wasRunning }, env());
    if (back.ok) data = back.data;
  }
  return { data, report };
}

/** Whether a run still stands where an imported one was put (for tests and the report). */
export const placeOf = (data, runId) => {
  const run = readRun(data, runId);
  const at = run && place(data, run);
  return at ? at.frames.map((f) => f.at) : null;
};
