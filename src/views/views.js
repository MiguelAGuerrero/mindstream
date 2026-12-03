// ---------------------------------------------------------------------------
// Views (roadmap Revision 79; docs/views-and-document-surface-proposal.md).
//
// A view is a general template with named slots. It knows nothing of any one
// routine, and a routine knows nothing of views. A routine fits a view when
// what it has covers the view's needed slots: the passage it was given (if
// any), then each step's answer, fill the slots in order. An override names
// what fills a slot, for when the order is not what the person wants.
//
// What a routine has is named by a source: "given" (the passage it was called
// on) or a step's index. Tool-neutral and pure.
// ---------------------------------------------------------------------------
import { readRoutineText } from "./routineText.js";

const slot = (id, label, holds, needed = false) => Object.freeze({ id, label, holds, needed });
const view = (id, name, slots) => Object.freeze({ id, name, slots: Object.freeze(slots) });

/** The views there are. A slot holds "one" thing or "rest" (whatever is left, in order). */
export const VIEWS = Object.freeze({
  line: view("line", "Line", [slot("all", "", "rest")]),
  sideBySide: view("side-by-side", "Side by side", [slot("left", "", "one", true), slot("right", "", "one", true), slot("under", "", "rest")]),
});

const LIST = Object.freeze(Object.values(VIEWS));

export function viewById(id) {
  return LIST.find((v) => v.id === id) ?? null;
}

const stepsOf = (routine) => (Array.isArray(routine?.steps) ? routine.steps : []);

/** What a routine has to show, in order: the passage it was given, then each step. */
export function sourcesOf(routine) {
  return [...(routine?.given ? ["given"] : []), ...stepsOf(routine).map((_, i) => i)];
}

const things = (n) => `${n} thing${n === 1 ? "" : "s"}`;

/**
 * Fit a routine to a view: `{ ok: true, slots: { [slotId]: source[] } }`, or `{ ok: false, reason }`.
 * `override` is `{ [slotId]: source }` for the slots the person placed by hand.
 */
export function fit(v, routine, override = {}) {
  if (!v) return { ok: false, reason: "There is no such view." };
  const sources = sourcesOf(routine);
  const placed = {};
  const used = new Set();
  for (const [slotId, source] of Object.entries(override ?? {})) {
    const s = v.slots.find((x) => x.id === slotId);
    if (!s || s.holds !== "one") return { ok: false, reason: `${v.name} has no place called “${slotId}”.` };
    if (!sources.includes(source)) return { ok: false, reason: "That is not something this routine has." };
    if (used.has(source)) return { ok: false, reason: "The same thing cannot fill two places." };
    used.add(source);
    placed[slotId] = [source];
  }
  const left = sources.filter((s) => !used.has(s));
  const needed = v.slots.filter((s) => s.holds === "one" && s.needed).length;
  for (const s of v.slots) {
    if (s.holds !== "one" || placed[s.id]) continue;
    if (left.length) placed[s.id] = [left.shift()];
    else if (s.needed) return { ok: false, reason: `${v.name} needs ${things(needed)} to show; this has ${sources.length}.` };
    else placed[s.id] = [];
  }
  const rest = v.slots.find((s) => s.holds === "rest");
  if (!rest && left.length) return { ok: false, reason: `${v.name} has no place for ${things(left.length)} of this.` };
  const slots = {};
  for (const s of v.slots) slots[s.id] = s === rest ? left : placed[s.id];
  return { ok: true, slots };
}

/** The views a routine fits, Line first. */
export function viewsThatFit(routine) {
  return LIST.filter((v) => fit(v, routine).ok);
}

/** The view a routine opens in when none was chosen: the first that arranges it (not Line) and fits, else Line. */
export function preferredView(routine) {
  return LIST.find((v) => v !== VIEWS.line && fit(v, routine).ok) ?? VIEWS.line;
}

/**
 * A view laid over a thread's text: `{ ok: true, slots: [{ id, label, items }] }`, each item
 * `{ from, prompt, text, editable, result }`; or `{ ok: false, reason }` when the routine does not fit, or the text
 * no longer holds its headings (then the text itself is what to show).
 */
export function arrange(v, routine, { given = "", text = "", override = {} } = {}) {
  const fitted = fit(v, routine, override);
  if (!fitted.ok) return fitted;
  const steps = stepsOf(routine);
  const read = readRoutineText(text, steps);
  if (!read.matched) return { ok: false, reason: "The text no longer has this routine's headings." };
  const last = steps.length - 1;
  const item = (from) => (from === "given"
    ? { from, prompt: "", text: String(given ?? ""), editable: false, result: false }
    : { from, prompt: String(steps[from]?.prompt ?? "").replace(/\s+/g, " ").trim(), text: read.answers[from], editable: true, result: from === last });
  return { ok: true, slots: v.slots.map((s) => ({ id: s.id, label: s.label, items: fitted.slots[s.id].map(item) })) };
}
