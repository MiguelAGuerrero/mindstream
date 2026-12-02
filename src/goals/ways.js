// ---------------------------------------------------------------------------
// Goals: the ways of working that fit a step (Revision 75;
// reports/goals-first-person-design.md §4.3, slice 5). Under "I'm not sure yet"
// the step offers up to three, each by its cue: the line the person would say
// when that way is what they need (reports/goals-strategy-catalogue §4). Fit
// decides which are shown: a way fits when it gives what the step's box needs
// (by its exact name, or by its plain type when the need is qualified, never
// the reverse) and everything it takes is on hand, by type. Pure.
// ---------------------------------------------------------------------------
import { library } from "../engine/library";
import { callIO, place, readRoutine, readRun, routineNamed, visibleValue } from "../engine/run";
import { nameKey } from "../engine/values";
import { goalStep } from "./goalView";
import { readTyped } from "./vocabulary";

/** Each shipped way's cue, in the person's own voice (the catalogue's Cue column, first person). */
export const CUES = Object.freeze({
  "way-question": "I don’t even know what I’m asking",
  "way-guess": "I think it’s probably…",
  "way-find-read": "I need to read up on it",
  "way-where": "Where would I even find that?",
  "way-read": "I’ve found something to read",
  "way-ask": "Someone I know would know",
  "way-count": "How often does it actually happen?",
  "way-try": "I’m not sure it’ll work",
  "way-together": "I’ve found things; what do they add up to?",
  "way-plain": "I need to say what I think, plainly",
  "way-fit": "What I found doesn’t agree",
  "way-back": "Is it really true?",
  "way-other-side": "I’m only seeing it my way",
  "way-weak": "What if this goes wrong?",
  "way-write": "I need to write it up",
  "way-options": "Should I or shouldn’t I?",
  "way-try-on": "I can’t picture it yet",
  "way-choose": "I’m ready to choose",
  "way-shape": "Who’s it for?",
  "way-rough": "Start to finish, roughly",
  "way-fresh": "Is it any good?",
  "way-better": "Fix the biggest thing",
  "way-sketch": "I can’t see it yet",
  "way-done": "Is it ready?",
  "way-change": "Done. What would I do differently?",
});

const MAX = 3;
const base = (name) => readTyped(name).type ?? String(name).split(" · ")[0];
const qualified = (name) => String(name).includes(" · ");

/** The names with a value where the run stands, each as it is (its items). */
function onHand(data, run) {
  const frames = place(data, run)?.frames;
  const out = [];
  for (const v of run.values ?? []) {
    if (out.some((o) => nameKey(o.name) === nameKey(v.name))) continue;
    const e = visibleValue(data, run, nameKey(v.name), frames);
    const items = (e?.items ?? []).filter((x) => String(x).trim());
    if (items.length) out.push({ name: v.name, items });
  }
  return out;
}
/** The value on hand for a name a way takes: the same name, else one of the same plain type. */
const forTake = (have, take) => have.find((h) => nameKey(h.name) === nameKey(take)) ?? have.find((h) => nameKey(base(h.name)) === nameKey(base(take)));
/** What of the way's gives answers the need: the need itself, else its plain type for a qualified need. */
const answering = (gives, need) => gives.find((g) => nameKey(g) === nameKey(need)) ?? (qualified(need) ? gives.find((g) => nameKey(g) === nameKey(base(need))) : undefined);

/**
 * Up to three ways that fit the step the goal's run stands on (or, in a form, the box that gives `need`): `{ libId?,
 * routineId?, name, about, cue, gives }`, the shipped ones in the library's order (the person's routine of the same
 * name in its place, never both), then the person's own. None for a
 * step with no box; the ways on the path the step is in are left out.
 */
export function waysAt(data, runId, need) {
  const v = goalStep(data, runId);
  const run = readRun(data, runId);
  const wants = need ?? (v && !v.canBegin ? v.field?.name : undefined);
  if (!v || !run || !wants || v.ended) return [];
  const have = onHand(data, run);
  const onPath = new Set(v.path.map((p) => nameKey(p)));
  const fits = (takes, gives) => {
    const g = answering(gives, wants);
    return g && takes.every((t) => forTake(have, t)) ? g : undefined;
  };
  const lib = library();
  const shipped = lib.defs
    .filter((d) => d.id.startsWith("way-") && !onPath.has(nameKey(d.name)))
    .map((d) => {
      // The person's own routine of a shipped way's name (one they kept: Revision 76) stands in for it, once, with their changes.
      const theirs = routineNamed(data, d.name);
      const io = theirs ? callIO(data, theirs.id) : callIO(lib.data, d.id);
      const gives = fits(io.asks, io.gives);
      return gives && { ...(theirs ? { routineId: theirs.id } : { libId: d.id }), name: d.name, about: d.for, cue: CUES[d.id] ?? d.name, gives };
    })
    .filter(Boolean);
  const shippedNames = new Set(lib.defs.map((d) => nameKey(d.name)));
  const mine = Object.keys(data.routines)
    .map((id) => readRoutine(data, id))
    .filter((r) => r?.named && !r.removedAt && !r.ownedBy && !r.task && !onPath.has(nameKey(r.words)) && !shippedNames.has(nameKey(r.words)) && routineNamed(data, r.words)?.id === r.id)
    .map((r) => {
      const io = callIO(data, r.id);
      const gives = fits(io.asks, io.gives);
      return gives && { routineId: r.id, name: r.words, about: "", cue: r.words, gives };
    })
    .filter(Boolean);
  return [...shipped, ...mine].slice(0, MAX);
}

/** What a way takes, given from what is on hand where the run stands: `[{ name, items }]`, each by the way's own name for it. */
export function givenFor(data, runId, way) {
  const run = readRun(data, runId);
  if (!run || !way) return [];
  const src = way.libId ? library().data : data;
  const takes = callIO(src, way.libId ?? way.routineId).asks;
  const have = onHand(data, run);
  return takes.map((t) => ({ name: t, items: forTake(have, t)?.items ?? [] })).filter((g) => g.items.length);
}
