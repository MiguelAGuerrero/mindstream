// ---------------------------------------------------------------------------
// A routine run as a pipe (roadmap Revision 79, Miguel, 2026-12-04).
//
// A pipe is a series of transformations: each step takes what an earlier step
// gave (by default the one before it; the first takes what the routine was
// given), does one operation on it, and gives something different. The last
// output is the result. Steps unfold one at a time: a later step can be read,
// never answered, until the steps before it have been passed. Changing an
// earlier answer changes the input of everything after it, so those steps are
// gone through again; what they held is kept beside them as "last time".
//
// The thread's text is still where the answers live (routineText.js). What is
// kept beside it is only how far the pipe has got (`at`: the number of steps
// passed) and the answers set aside by a change (`before`, by step index).
//
// Tool-neutral and pure: no Vue, no store, no clock, no ids.
// ---------------------------------------------------------------------------
import { GIVEN } from "../handoff/steps.js";
import { readRoutineText, writeRoutineText } from "./routineText.js";

const stepsOf = (routine) => (Array.isArray(routine?.steps) ? routine.steps : []);

/** What a step's output is called: its own name for it, else its prompt. */
export function givesName(step) {
  return String(step?.gives ?? "").trim() || String(step?.prompt ?? "").trim();
}

/** What step `index` works on: "given" or earlier step indexes. A source that is not earlier is dropped. */
export function takesOf(routine, index) {
  const step = stepsOf(routine)[index];
  if (!step) return [];
  if (Array.isArray(step.takes)) {
    return step.takes.filter((t) => (t === GIVEN ? routine?.given === true : Number.isInteger(t) && t >= 0 && t < index));
  }
  if (index === 0) return routine?.given === true ? [GIVEN] : [];
  return [index - 1];
}

const MAX_LINES = 12;

/** The lines of an answer as a list: list marks and numbers dropped, blanks and repeats dropped. */
export function linesOf(answer) {
  const seen = new Set();
  return String(answer ?? "")
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*\u2022]|\d+[.)])\s+/, "").trim())
    .filter((line) => line && !seen.has(line.toLowerCase()) && seen.add(line.toLowerCase()))
    .slice(0, MAX_LINES);
}

/**
 * What a step that is a choice chooses from: its own options, else the lines the person wrote at the earlier step
 * it names (`optionsFrom`). Empty means the step is written, not chosen.
 */
export function optionsOf(routine, index, answers) {
  const step = stepsOf(routine)[index];
  if (Array.isArray(step?.options) && step.options.length) return step.options;
  // (In a breakdown: what the step it breaks down chooses from, set when it was called.)
  if (Array.isArray(step?.choices) && step.choices.length) return step.choices;
  const from = step?.optionsFrom;
  if (Number.isInteger(from) && from >= 0 && from < index) return linesOf(answers?.[from]);
  return [];
}

/** The earlier step whose lines a step goes over, one item each (Revision 94), or undefined. */
function listOf(routine, index) {
  const each = stepsOf(routine)[index]?.each;
  return Number.isInteger(each) && each >= 0 && each < index ? each : undefined;
}

/** Whether a later step goes over this step's lines: then it may be passed with nothing. */
function isList(routine, index) {
  return stepsOf(routine).some((_, i) => listOf(routine, i) === index);
}

/** The items a for each step goes over: the lines of its list's answer ([] for any other step). */
export function itemsOf(routine, index, answers) {
  const from = listOf(routine, index);
  return from === undefined ? [] : linesOf(answers?.[from]);
}

/** A for each step over an empty list is passed with nothing: what goes through an empty list is skipped. */
const skipped = (routine, index, answers) => listOf(routine, index) !== undefined && itemsOf(routine, index, answers).length === 0;

const answerLines = (answer) => String(answer ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

/** How many steps have been passed: what is kept, else the answered steps from the start (a thread from before). */
export function passed(routine, answers, at) {
  const n = stepsOf(routine).length;
  let k = 0;
  if (Number.isInteger(at)) k = Math.max(0, Math.min(n, at));
  else while (k < n && (String(answers?.[k] ?? "").trim() || skipped(routine, k, answers))) k += 1;
  while (k < n && skipped(routine, k, answers)) k += 1;
  return k;
}

/** The earlier steps a step's answer is made from: what it takes, and the list it chooses from. */
export function dependsOn(routine, index) {
  const step = stepsOf(routine)[index];
  const from = takesOf(routine, index).filter((t) => t !== GIVEN);
  if (Number.isInteger(step?.optionsFrom) && step.optionsFrom >= 0 && step.optionsFrom < index) from.push(step.optionsFrom);
  if (listOf(routine, index) !== undefined) from.push(listOf(routine, index));
  return [...new Set(from)];
}

/** Every later step whose answer depends on step `index`, directly or through another step. */
export function dependents(routine, index) {
  const n = stepsOf(routine).length;
  const hit = new Set([index]);
  for (let i = index + 1; i < n; i += 1) if (dependsOn(routine, i).some((t) => hit.has(t))) hit.add(i);
  hit.delete(index);
  return [...hit];
}

const keptOf = (keep, done, n) => [...new Set((Array.isArray(keep) ? keep : []).filter((i) => Number.isInteger(i) && i > done && i < n))];

/**
 * The pipe as it stands: `{ matched, at, finished, steps, result }`. Each step is
 * `{ index, prompt, name, state: "done" | "open" | "locked", answer, before, takes: [{ label, text }], last, options }`.
 * `matched` is false when the text no longer holds the routine's headings (then there is nothing to show).
 * A step past the open one is still done when its answer was kept through a change it did not depend on (`keep`).
 */
export function pipeState(routine, { text = "", given = "", givenLabel = "The passage", at, before, keep } = {}) {
  const steps = stepsOf(routine);
  const read = readRoutineText(text, steps);
  if (!steps.length || !read.matched) return { matched: false, at: 0, finished: false, steps: [], result: "" };
  const done = passed(routine, read.answers, at);
  const kept = keptOf(keep, done, steps.length);
  const out = steps.map((step, index) => ({
    index,
    prompt: String(step.prompt ?? ""),
    name: givesName(step),
    state: index < done || kept.includes(index) ? "done" : index === done ? "open" : "locked",
    answer: read.answers[index] ?? "",
    before: String(before?.[index] ?? ""),
    takes: takesOf(routine, index).map((t) => (t === GIVEN
      ? { label: givenLabel, text: String(given ?? "") }
      : { label: givesName(steps[t]), text: read.answers[t] ?? "" })),
    last: index === steps.length - 1,
    options: optionsOf(routine, index, read.answers),
    // The step has a breakdown of its own: it can be answered as it is, or worked through those steps.
    how: Array.isArray(step.how) && step.how.length > 0,
    ...(listOf(routine, index) === undefined ? {} : { items: itemsOf(routine, index, read.answers), skipped: skipped(routine, index, read.answers) }),
  }));
  const finished = done >= steps.length;
  return { matched: true, at: done, finished, steps: out, result: finished ? (read.answers[steps.length - 1] ?? "") : "" };
}

/**
 * Pass a step with an answer: `{ text, at, before, keep }`, or null when it cannot be (no answer, a locked step, a
 * text that is not this routine). Passing the open step moves on to the next step that is not done. Passing a done
 * step with a different answer blanks every answer that depended on it (a routine is a function: a changed input
 * cannot keep its old output) and sets each aside as "last time"; answers that did not depend on it stay, and the
 * first blanked step becomes the open one. With the same answer, nothing changes.
 */
export function passStep(routine, { text = "", at, before, keep } = {}, index, answer) {
  const steps = stepsOf(routine);
  const n = steps.length;
  const read = readRoutineText(text, steps);
  const next = String(answer ?? "").trim();
  if (!read.matched || !Number.isInteger(index) || index < 0 || index >= n) return null;
  if (!next && !isList(routine, index)) return null;
  const done = passed(routine, read.answers, at);
  const kept = keptOf(keep, done, n);
  const isDone = (i) => i < done || kept.includes(i);
  if (index !== done && !isDone(index)) return null;
  // A for each step takes one line per item, in the list's order.
  if (listOf(routine, index) !== undefined && answerLines(next).length !== itemsOf(routine, index, read.answers).length) return null;
  const answers = read.answers.slice();
  const set = { ...(before ?? {}) };
  if (index === done) {
    answers[index] = next;
    delete set[index];
    let to = done + 1;
    while (kept.includes(to) || (to < n && skipped(routine, to, answers))) to += 1;
    return { text: writeRoutineText(steps, answers, read.before), at: to, before: set, keep: kept.filter((i) => i > to) };
  }
  if (answers[index] === next) return { text, at: done, before: set, keep: kept };
  answers[index] = next;
  delete set[index];
  const blank = new Set(dependents(routine, index));
  for (const i of blank) {
    if (answers[i]) set[i] = answers[i];
    answers[i] = "";
  }
  const stillDone = (i) => (isDone(i) && !blank.has(i)) || skipped(routine, i, answers);
  let to = 0;
  while (to < n && stillDone(to)) to += 1;
  const nextKeep = [];
  for (let i = to + 1; i < n; i += 1) if (stillDone(i)) nextKeep.push(i);
  return { text: writeRoutineText(steps, answers, read.before), at: to, before: set, keep: nextKeep };
}

/**
 * What a finished routine hands back in place (Revision 94): `[{ step, ref, text }]`, one per answer that replaces
 * something the host points at. `refs` is the host's: `given` (what the passage given is) and `items` (by list step,
 * one ref per line, null for a line that points at nothing). A step marked inPlace replaces the passage given; a for
 * each step marked inPlace replaces each item, line for line. Nothing until the routine is finished; an answer whose
 * target has no ref is not an edit (it stays the routine's output). The host lands them together.
 */
export function pipeEdits(routine, { text = "", at } = {}, refs = {}) {
  const steps = stepsOf(routine);
  const read = readRoutineText(text, steps);
  if (!steps.length || !read.matched || passed(routine, read.answers, at) < steps.length) return [];
  const edits = [];
  steps.forEach((step, index) => {
    if (step?.inPlace !== true) return;
    const answer = String(read.answers[index] ?? "").trim();
    const from = listOf(routine, index);
    if (from === undefined) {
      if (routine?.given === true && refs?.given && answer) edits.push({ step: index, ref: refs.given, text: answer });
      return;
    }
    const lines = answerLines(answer);
    const targets = Array.isArray(refs?.items?.[from]) ? refs.items[from] : [];
    lines.forEach((line, i) => {
      if (targets[i]) edits.push({ step: index, ref: targets[i], text: line });
    });
  });
  return edits;
}
