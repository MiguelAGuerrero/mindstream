// ---------------------------------------------------------------------------
// The routines a step can call to do its work (roadmap Revision 79: "each step
// in a routine is itself a function that can call routines"; Miguel, 2026-12-05:
// "Let a step call any library routine, not just the four moves").
//
// Offered: the person's stored routines and the routines that ship with the
// app, as one list. Only a routine that is writing from start to finish: every
// row a step that produces words. One with a wait, a call to another routine, a
// list gone through or a decision that branches is work beyond writing, which
// belongs to Focus or Goals, so it is not offered here. Pure.
// ---------------------------------------------------------------------------
import { library } from "../engine/library";
import { isRef, outOf, readRoutine, routesOf, slotOf } from "../engine/run";
import { nameKey, namesIn } from "../engine/values";
import { phrase } from "../goals/phrases";
import { allProduceText, cleanSteps, DECIDE, GIVEN } from "../handoff/steps.js";
import { routineSteps, savedGap } from "./routineMeta";
import { routineList } from "./routineViews";

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Every row is a step to write at: no wait, no call or block, no row that runs a routine chosen, no branching decision. */
export function writingOnly(data, id) {
  const r = readRoutine(data, id);
  return !!r && r.items.length > 0 && r.items.every((i) => !isRef(i) && i.wait === undefined && !slotOf(i) && !routesOf(i) && typeof i.text === "string" && i.text.trim());
}

/**
 * A shipped routine's steps for a thread. Its values' names are types ("question · sub"), which are never shown: each
 * reads as its plain phrase ("the smaller questions"), in a step's words and as the name of what a step gives.
 */
function shippedSteps(data, id) {
  const gave = new Map();
  const steps = [];
  for (const i of readRoutine(data, id).items) {
    const read = namesIn(i.text);
    const out = outOf(i);
    const takes = [...new Set(read.map((n) => (gave.has(n.key) ? gave.get(n.key) : GIVEN)))];
    const options = i.expects === DECIDE && Array.isArray(i.options) ? i.options : [];
    steps.push({
      prompt: read.reduce((w, n) => w.split(`{${n.name}}`).join(phrase(n.name)), i.text),
      ...(out && { gives: capital(phrase(out)) }),
      ...(takes.length && { takes }),
      ...(options.length && { expects: DECIDE, options }),
    });
    if (out) gave.set(nameKey(out), steps.length - 1);
  }
  return cleanSteps(steps);
}

const fold = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

/**
 * The routines a step can call: `[{ id, label, about, steps }]`, the person's own first, then the shipped ones, each
 * by name. A shipped routine the person has a routine of the same name for is theirs, once. `query` narrows by name
 * or by what it is for.
 */
export function callableRoutines(data, query = "") {
  const mine = routineList(data)
    .filter((r) => writingOnly(data, r.id))
    .map((r) => ({ id: r.id, label: r.words, about: savedGap(data, r.id), steps: routineSteps(data, r.id) }))
    .filter((r) => r.steps.length && r.steps.length === readRoutine(data, r.id).items.length && allProduceText(r.steps));
  const have = new Set(mine.map((r) => nameKey(r.label)));
  const lib = library();
  const shipped = lib.defs
    // (`part-…`: what a branching decision leads to, never offered on its own.)
    .filter((d) => !d.id.startsWith("part-") && !have.has(nameKey(d.name)) && writingOnly(lib.data, d.id))
    .map((d) => ({ id: `lib:${d.id}`, label: d.name, about: d.for, steps: shippedSteps(lib.data, d.id) }))
    // (Whole, and a function of what it is called with: one that reads nothing it is given would ignore the step's input.)
    .filter((r) => r.steps.length === readRoutine(lib.data, r.id.slice(4)).items.length && r.steps.some((s) => (s.takes ?? []).includes(GIVEN)))
    .sort((a, b) => a.label.localeCompare(b.label));
  const q = fold(query).trim();
  return [...mine, ...shipped].filter((r) => !q || fold(`${r.label} ${r.about}`).includes(q));
}

/**
 * A routine run at a point is given nothing (Revision 93). One that works on what it is given starts by asking for it:
 * a first step is added, and every step that read what was given reads that step's answer instead, so no step starts
 * from nothing (Revision 87). Indexes to earlier steps move by one. A routine that reads nothing given is returned as
 * it is. Pure.
 */
export function givenFirst(steps) {
  const list = Array.isArray(steps) ? steps : [];
  // (The first step with no `takes` reads what was given by default.)
  const reads = list.some((s, i) => (Array.isArray(s.takes) ? s.takes.includes(GIVEN) : i === 0));
  if (!reads) return steps;
  const shift = (t) => (t === GIVEN ? 0 : Number.isInteger(t) ? t + 1 : t);
  return [
    { prompt: "Write what this works on", gives: "What it works on" },
    ...list.map((s) => ({
      ...s,
      ...(Array.isArray(s.takes) && { takes: [...new Set(s.takes.map(shift))] }),
      ...(Number.isInteger(s.optionsFrom) && { optionsFrom: s.optionsFrom + 1 }),
    })),
  ];
}
