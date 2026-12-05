// ---------------------------------------------------------------------------
// Goals: what the Goals page shows of a goal's run (slice 5; docs/goals-design.md
// §14). One step in plain words, what it starts from and what it ends with,
// where you are, and the plan. Built on the engine's own run view
// (runnerView), read through the phrasebook: no braces, no typed names, no
// "routine". Pure.
// ---------------------------------------------------------------------------
import { library } from "../engine/library";
import { bindingsOf, callInto, callIO, eachPlace, heldBy, isRef, outOf, place, readRoutine, readRun, routesOf, slotOf, view, visibleValue } from "../engine/run";
import { runnerView } from "../engine/runView";
import { nameKey } from "../engine/values";
import { phrase, stepParts, stepText } from "./phrases";

const uniq = (xs) => [...new Set(xs.filter(Boolean))];
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

let abouts = null;
/** What a way of working is for, by its name, from the library it was copied from (none for the person's own). */
function aboutOf(words) {
  if (!abouts) abouts = new Map(library().defs.map((d) => [nameKey(d.name), d.for]));
  return abouts.get(nameKey(words ?? "")) ?? "";
}

/** What a call starts from: each input as the caller passes it (bound to another name, or its own). */
function callStarts(data, item) {
  const binds = bindingsOf(item);
  return callIO(data, item.ref).asks.map((input) => {
    const b = binds.find((x) => nameKey(x.input) === nameKey(input));
    return b && "name" in b ? phrase(b.name) : b && "typed" in b ? `“${b.typed}”` : phrase(input);
  });
}

/**
 * The goal's run where it stands, for the screen: `step` (`kind`: "step", a question to answer; "part", a way of working
 * to begin; "each", a block it goes through; "wait"), its words with what was given filled in, `startsFrom` and
 * `endsWith` as phrases, the `field` to answer in, the `path` of where it is, and what the buttons do. Null for no run.
 *
 * Revision 79: a decision's `field` carries its `options` (what is chosen from: words, or the ways of working each
 * leads to, by name); the row after a decision whose options are ways of working is the one chosen, a part to begin.
 */
export function goalStep(data, runId) {
  const v = runnerView(data, runId);
  const run = readRun(data, runId);
  if (!v || !run) return null;
  const at = place(data, run);
  const frames = at?.frames ?? [];
  const item = at?.item;
  // Where it is: each level by its routine's name; a level going through a list by the one it is on.
  // A level going through a list also says which one of how many it is on.
  const crumbs = frames.map((f, i) => {
    const s = view(data, run, f.seq);
    if (!s) return null;
    if (s.each) {
      const e = visibleValue(data, run, nameKey(s.each.item), frames.slice(0, i + 1));
      const at = eachPlace(e);
      return e?.items?.length ? { text: `“${e.items.join(", ")}”`, ...(at && { n: at.n, of: at.of }) } : null;
    }
    return s.words ? { text: s.words } : null;
  }).filter(Boolean);
  const path = crumbs.map((c) => c.text);
  // What a name stands for here: inside a routine another passed a value to, the caller's name for it ("this problem",
  // not the routine's own "your aim").
  const j = frames.length - 1;
  const into = j > 0 ? callInto(data, run, frames, j) : undefined;
  const binds = bindingsOf(into);
  const said = (name) => {
    const b = binds.find((x) => nameKey(x.input) === nameKey(name));
    return b && "name" in b ? phrase(b.name) : phrase(name);
  };
  const giving = v.fields.find((f) => f.gives);
  // What a step gave, read back as it was given: a list as its lines (Revision 64; the run view gives only a list it
  // goes through, so the step's own value is read here).
  const givenAt = (it, name) => {
    const e = (run.values ?? []).find((x) => x.item === it?.id && nameKey(x.name) === nameKey(name) && x.level === j);
    return e ? e.items : [];
  };
  // A list: one the run goes through, or a step marked as giving several (Goals slice 6).
  const options = item?.expects === "decide" && Array.isArray(item.options) ? item.options.filter((o) => typeof o === "string" && o.trim()) : [];
  const field = giving
    ? { name: giving.name, label: capital(phrase(giving.name)), list: !!giving.list || item?.list === true, text: giving.text, items: giving.items?.length ? giving.items : givenAt(item, giving.name), ...(options.length > 1 && { options }) }
    : null;
  /**
   * Revision 64: a step's words with what it reads filled in — one value as its words, quoted; a list of several as its
   * phrase, with the list itself shown under the question (`lists`), never "A, B and C" inside a sentence.
   */
  const lists = [];
  const read = (words) =>
    stepParts(words, {}).map((p) => {
      if (p.kind === "text") return p;
      const e = visibleValue(data, run, nameKey(p.name), frames);
      const items = e?.items?.filter((x) => String(x).trim()) ?? [];
      if (items.length > 1) {
        if (!lists.some((l) => nameKey(l.name) === nameKey(p.name))) lists.push({ name: p.name, label: capital(said(p.name)), items });
        return { kind: "phrase", name: p.name, text: said(p.name) };
      }
      return items.length ? { kind: "value", name: p.name, text: `“${items[0]}”` } : { kind: "phrase", name: p.name, text: said(p.name) };
    });
  const hintOf = (it) => (typeof it?.hint === "string" && it.hint.trim() ? read(it.hint).map((p) => p.text).join("") : "");
  let step;
  let startsFrom = [];
  let endsWith = [];
  // The way of working a row runs: the one it names, or (after a decision) the one chosen there.
  const held = slotOf(item) ? heldBy(data, run, frames, item) : undefined;
  const target = isRef(item) ? readRoutine(data, item.ref) : held && "routine" in held ? readRoutine(data, held.routine) : undefined;
  if (v.step.kind === "routine" && target?.named) {
    step = { kind: "part", itemId: item.id, text: target.words, about: aboutOf(target.words) };
    // (A way of working chosen at a decision starts from the routine's own values, said as the caller named them.)
    startsFrom = uniq(held ? callIO(data, target.id).asks.map((n) => said(n)) : callStarts(data, item));
    endsWith = uniq(callIO(data, target.id).gives.map((n) => phrase(n)));
  } else if (v.step.kind === "routine" && target?.each) {
    const inner = target.items.map((i) => (isRef(i) ? readRoutine(data, i.ref)?.words : stepText(i.text ?? ""))).filter(Boolean);
    step = { kind: "each", itemId: item.id, text: `For each of ${phrase(target.each.list)}: ${inner.join(", ")}` };
    startsFrom = [phrase(target.each.list)];
  } else {
    const parts = read(v.step.words);
    const hint = hintOf(item);
    step = { kind: v.step.kind === "wait" ? "wait" : "step", itemId: v.step.itemId, text: parts.map((p) => p.text).join(""), parts, ...(hint && { hint }), ...(v.waiting?.since && { since: v.waiting.since }) };
    startsFrom = uniq(parts.filter((p) => p.kind !== "text" && (!field || nameKey(p.name) !== nameKey(field.name))).map((p) => said(p.name)));
    endsWith = field ? [phrase(field.name)] : [];
  }
  // On the first step of a way of working, what it is for (its Begin screen is passed for the person).
  const level = frames.length ? view(data, run, frames[j].seq) : undefined;
  /**
   * Revision 64: a form — consecutive one-answer steps shown together on one screen, each its own step and value (the
   * engine is unchanged). Each field: its question as its label, its hint, and what was given there.
   */
  const group = item && !isRef(item) && typeof item.form === "string" ? item.form : null;
  // (Only the run of consecutive steps around this one: a step added into the middle of a form splits it.)
  const run_ = (() => {
    if (!group || !level) return [];
    const at = level.items.findIndex((i) => i.id === item.id);
    let a = at;
    let b = at;
    const member = (i) => i && !isRef(i) && i.form === group && outOf(i);
    while (member(level.items[a - 1])) a--;
    while (member(level.items[b + 1])) b++;
    return level.items.slice(a, b + 1);
  })();
  const form = group && level
    ? run_
        .map((i) => {
          const name = outOf(i);
          const words = read(i.text).map((p) => p.text).join("");
          const given = givenAt(i, name);
          return { itemId: i.id, name, label: words, hint: hintOf(i), list: i.list === true, items: given, here: i.id === item.id };
        })
    : null;
  const first = level && level.items[0]?.id === item?.id;
  const partAbout = first && level.named && j > 0 ? aboutOf(level.words) : "";
  return {
    runId,
    name: v.name,
    partAbout,
    ended: v.status === "ended",
    path,
    crumbs,
    // The step's place, for the record of what was answered there: where it is (each round of a list has its own) and which step.
    key: `${path.join(" › ")}|${step.itemId ?? ""}`,
    step,
    lists,
    ...(form && form.length > 1 && { form }),
    startsFrom,
    endsWith,
    field,
    canBegin: step.kind === "part" && v.middle === "stepIn",
    canBack: v.canBack,
    next: v.next,
    ends: v.ends,
  };
}

/** The plan of a goal's routine, in plain words: each step, each way of working with what it is for, each list it goes through. */
export function goalPlan(data, routineId, runId) {
  const s = readRoutine(data, routineId);
  if (!s) return [];
  // With the goal's run, each row also says whether it is done or where the run is.
  const run = runId ? readRun(data, runId) : undefined;
  const top = run && !run.endedAt ? place(data, run)?.frames?.[0] : undefined;
  const hereAt = top && top.seq === routineId ? s.items.findIndex((i) => i.id === top.at) : -1;
  const mark = (row, i) => (hereAt < 0 ? row : { ...row, ...(i === hereAt && { here: true }), ...(i < hereAt && { done: true }) });
  // (`itemId`: which step of the routine the row is, for the unit's outline.)
  return s.items.map((i, n) => ({ itemId: i.id, ...rowOf(data, i, n, mark, s) }));
}
function rowOf(data, i, n, mark, s) {
  {
    // Revision 79: the row after a decision is one of the ways of working the decision chooses between.
    const slot = slotOf(i);
    if (slot) {
      const routes = routesOf(s.items.find((x) => routesOf(x) && nameKey(outOf(x) ?? "") === nameKey(slot)))?.options ?? [];
      return mark({ kind: "part", text: routes.length ? routes.join(", or ") : capital(phrase(slot)), about: "" }, n);
    }
    if (!isRef(i)) return mark({ kind: i.wait !== undefined ? "wait" : "step", text: stepText(i.text ?? i.wait ?? "") }, n);
    const t = readRoutine(data, i.ref);
    if (t?.named) return mark({ kind: "part", text: t.words, about: aboutOf(t.words) }, n);
    if (t?.each) {
      const inner = t.items.map((x) => (isRef(x) ? readRoutine(data, x.ref)?.words : stepText(x.text ?? ""))).filter(Boolean);
      return mark({ kind: "each", text: `For each of ${phrase(t.each.list)}: ${inner.join(", ")}` }, n);
    }
    return mark({ kind: "step", text: t?.words ?? "" }, n);
  }
}

const bare = (s) => String(s ?? "").trim().replace(/[….\s]+$/u, "").trim().toLowerCase();
/**
 * A step's words shown under a title of the same words, said once (2026-12-03): "About “<title>”, I wonder…" is
 * "I wonder…"; "“<title>” is for…" is "It’s for…". Anything else is as it was. Pure.
 */
export function withoutTitle(text, title) {
  const t = String(text ?? "");
  if (!bare(title)) return text;
  const about = /^About “([^”]+)”,\s*(.+)$/su.exec(t);
  if (about && bare(about[1]) === bare(title)) return about[2].charAt(0).toUpperCase() + about[2].slice(1);
  const is = /^“([^”]+)” is (.+)$/su.exec(t);
  if (is && bare(is[1]) === bare(title)) return `It’s ${is[2]}`;
  return text;
}
