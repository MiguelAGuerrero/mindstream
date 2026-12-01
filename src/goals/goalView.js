// ---------------------------------------------------------------------------
// Goals: what the Goals page shows of a goal's run (slice 5; docs/goals-design.md
// §14). One step in plain words, what it starts from and what it ends with,
// where you are, and the plan. Built on the engine's own run view
// (runnerView), read through the phrasebook: no braces, no typed names, no
// "routine". Pure.
// ---------------------------------------------------------------------------
import { library } from "../engine/library";
import { bindingsOf, callInto, callIO, eachPlace, isRef, place, readRoutine, readRun, view, visibleValue } from "../engine/run";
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
  // A list: one the run goes through, or a step marked as giving several (Goals slice 6).
  const field = giving ? { name: giving.name, label: capital(phrase(giving.name)), list: !!giving.list || item?.list === true, text: giving.text, items: giving.items ?? [] } : null;
  let step;
  let startsFrom = [];
  let endsWith = [];
  const target = isRef(item) ? readRoutine(data, item.ref) : undefined;
  if (v.step.kind === "routine" && target?.named) {
    step = { kind: "part", itemId: item.id, text: target.words, about: aboutOf(target.words) };
    startsFrom = uniq(callStarts(data, item));
    endsWith = uniq(callIO(data, item.ref).gives.map((n) => phrase(n)));
  } else if (v.step.kind === "routine" && target?.each) {
    const inner = target.items.map((i) => (isRef(i) ? readRoutine(data, i.ref)?.words : stepText(i.text ?? ""))).filter(Boolean);
    step = { kind: "each", itemId: item.id, text: `For each of ${phrase(target.each.list)}: ${inner.join(", ")}` };
    startsFrom = [phrase(target.each.list)];
  } else {
    const values = {};
    for (const p of v.step.parts) if (p.kind === "value") values[p.name] = [p.text];
    const parts = stepParts(v.step.words, values).map((p) => (p.kind === "phrase" ? { ...p, text: said(p.name) } : p));
    step = { kind: v.step.kind === "wait" ? "wait" : "step", itemId: v.step.itemId, text: parts.map((p) => p.text).join(""), parts, ...(v.waiting?.since && { since: v.waiting.since }) };
    startsFrom = uniq(parts.filter((p) => p.kind !== "text" && (!field || nameKey(p.name) !== nameKey(field.name))).map((p) => said(p.name)));
    endsWith = field ? [phrase(field.name)] : [];
  }
  // On the first step of a way of working, what it is for (its Begin screen is passed for the person).
  const level = frames.length ? view(data, run, frames[j].seq) : undefined;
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
  return s.items.map((i, n) => {
    if (!isRef(i)) return mark({ kind: i.wait !== undefined ? "wait" : "step", text: stepText(i.text ?? i.wait ?? "") }, n);
    const t = readRoutine(data, i.ref);
    if (t?.named) return mark({ kind: "part", text: t.words, about: aboutOf(t.words) }, n);
    if (t?.each) {
      const inner = t.items.map((x) => (isRef(x) ? readRoutine(data, x.ref)?.words : stepText(x.text ?? ""))).filter(Boolean);
      return mark({ kind: "each", text: `For each of ${phrase(t.each.list)}: ${inner.join(", ")}` }, n);
    }
    return mark({ kind: "step", text: t?.words ?? "" }, n);
  });
}
