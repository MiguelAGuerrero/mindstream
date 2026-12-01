// ---------------------------------------------------------------------------
// Goals: does a routine fit an open place? (docs/goals-design.md §6)
//
// A routine fits a place when every name it takes is available there and it
// gives every name the place needs. Names are types (vocabulary.js), so this is
// name matching, which is how the engine passes values. Advisory: the person can
// choose a routine that does not fit, and is told what it lacks. Pure.
// ---------------------------------------------------------------------------
import { callIO, isRef, isStep, outOf, readRoutine } from "../engine/run";
import { nameKey, namesIn } from "../engine/values";

const uniq = (names) => {
  const out = [];
  for (const n of names) if (n && !out.some((o) => nameKey(o) === nameKey(n))) out.push(n);
  return out;
};
const has = (names, n) => names.some((x) => nameKey(x) === nameKey(n));
const slotName = (item) => (isStep(item) && item.slot === true ? namesIn(item.text)[0]?.name : undefined);

/** What one row gives: a step its name, a call what its routine gives. */
function givesOf(data, item) {
  if (isRef(item)) {
    const t = readRoutine(data, item.ref);
    return t?.named && !t.removedAt ? callIO(data, item.ref).gives : [];
  }
  const o = outOf(item);
  return o ? [o] : [];
}
/** What one row reads: a step or wait its words' names (an open place: its value), a call what its routine takes, as bound. */
function readsOf(data, item) {
  if (isRef(item)) {
    const t = readRoutine(data, item.ref);
    if (!t?.named || t.removedAt) return [];
    const withs = Array.isArray(item.with) ? item.with : [];
    return callIO(data, item.ref).asks.flatMap((input) => {
      const b = withs.find((w) => w && nameKey(w.input) === nameKey(input));
      if (!b) return [input];
      if (b.name) return [b.name];
      return [];
    });
  }
  return namesIn(item.text ?? item.wait ?? "").map((n) => n.name);
}

/**
 * The open place at row `itemId` of routine `routineId`, as fit reads it:
 *   has   — what is available there: what the routine takes, and what the rows before it give;
 *   needs — what the rows after it read, and what the routine owes, that nothing else gives.
 * Undefined when the routine or the row is not there.
 */
export function placeAt(data, routineId, itemId) {
  const s = readRoutine(data, routineId);
  const at = s ? s.items.findIndex((i) => i.id === itemId) : -1;
  if (!s || at < 0) return undefined;
  const before = s.items.slice(0, at);
  const after = s.items.slice(at + 1);
  const hasHere = uniq([...callIO(data, routineId).asks, ...before.flatMap((i) => givesOf(data, i))]);
  const givenAfter = after.flatMap((i) => givesOf(data, i));
  const owed = s.sig ? s.sig.gives : [];
  const own = slotName(s.items[at]);
  const needs = uniq([...after.flatMap((i) => readsOf(data, i)), ...owed]).filter((n) => !has(hasHere, n) && !has(givenAfter, n) && !(own && nameKey(own) === nameKey(n)));
  return { has: hasHere, needs };
}

/**
 * How a routine fits a place: `lacks`, the names it takes that the place does not have (the run asks for them when
 * it gets there); `short`, the names the place needs that it does not give; `fits` when both are empty.
 */
export function fitOf(data, place, routineId) {
  const t = readRoutine(data, routineId);
  if (!place || !t?.named || t.removedAt) return undefined;
  const io = callIO(data, routineId);
  const lacks = io.asks.filter((n) => !has(place.has, n));
  const short = place.needs.filter((n) => !has(io.gives, n));
  return { fits: !lacks.length && !short.length, lacks, short, takes: io.asks, gives: io.gives };
}

/**
 * The person's routines for a place, the ones that fit first (then the fewest things lacking), each with its fit.
 * Removed and unnamed routines are left out; so is the routine the place is in.
 */
export function routinesFor(data, routineId, itemId) {
  const place = placeAt(data, routineId, itemId);
  if (!place) return [];
  return Object.keys(data.routines)
    .filter((id) => id !== routineId)
    .map((id) => ({ id, routine: readRoutine(data, id) }))
    .filter((x) => x.routine?.named && !x.routine.removedAt && !x.routine.task)
    .map((x) => ({ id: x.id, words: x.routine.words, fit: fitOf(data, place, x.id) }))
    .sort((a, b) => Number(b.fit.fits) - Number(a.fit.fits) || a.fit.lacks.length + a.fit.short.length - (b.fit.lacks.length + b.fit.short.length) || a.words.localeCompare(b.words));
}
