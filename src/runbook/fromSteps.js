// ---------------------------------------------------------------------------
// Steps that arrive as a list (Focus's Decompose, a reply from ThinkPad or the
// library, a request with steps) written into the runbook's data with the
// engine's own edits (slice 3). Pure: (data, …, env) -> { ok, data, … }.
//
// A step is the shared shape (handoff/steps.js): { prompt, produces, expects?,
// options? }. A decision (`expects: "decide"`, or "call" written before) is a
// step that gives a value named by its words, its options kept on the step
// (`options`, `expects`: fields the engine keeps and does not read; Focus's
// card shows them as choices).
// ---------------------------------------------------------------------------
import { editRoutine, readRoutine, routineNamed, runVerb } from "../engine/run";
import { cleanSteps, isDecision, stepOptions } from "../handoff/steps.js";
import { freeName, patchItem, valueName } from "./focusImport";
import { suggestName } from "../engine/values";
import { writeNotation } from "./notation";
import { routineList } from "./routineViews";

const refused = (data, reason) => ({ ok: false, data, reason });

/**
 * Decisions among `steps` made to give their value, with their options, on the items of `seq` (same order); a step
 * that produces an action keeps that on its item (`produces`, a field the engine keeps and does not read).
 */
export function markDecisions(data, seq, steps, env) {
  const items = readRoutine(data, seq)?.items ?? [];
  const taken = new Set(items.map((i) => (typeof i.out === "string" ? i.out.toLowerCase() : "")).filter(Boolean));
  steps.forEach((s, k) => {
    const item = items[k];
    if (item && s.produces === "action") data = patchItem(data, seq, item.id, { produces: "action" });
    if (!item || !isDecision(s)) return;
    // Named as Plan's "Gives…" suggests ("Choose the option…" → {option}), else by its words.
    const name = valueName(suggestName(s.prompt) || s.prompt, taken);
    const r = editRoutine(data, seq, { kind: "gives", item: item.id, name }, env());
    if (!r.ok) return;
    const options = stepOptions(s);
    data = patchItem(r.data, seq, item.id, { expects: "decide", ...(options.length && { options }) });
  });
  return data;
}

/**
 * The step `item` of `seq` broken down into `steps` (Decompose). A run on that step is then inside it, at its first
 * step (the engine's breakDown). Refused as the engine refuses (a step that is not plain, a wait…), or `empty`.
 */
export function stepsInto(data, seq, item, steps, env) {
  const list = cleanSteps(steps);
  if (!list.length) return refused(data, "empty");
  // A focus (a one-step task) broken down becomes its steps, one level: the
  // step is reworded to the first and the rest follow it, so the run's name is
  // not repeated as a step above them (Revision 60).
  const own = readRoutine(data, seq);
  const only = own?.task && own.items.length === 1 && own.items[0].id === item && !own.items[0].ref ? own.items[0] : null;
  if (only) {
    let next = editRoutine(data, seq, { kind: "reword", item, text: list[0].prompt }, env());
    if (!next.ok) return refused(data, next.reason ?? "cannot");
    for (const s of list.slice(1)) {
      next = editRoutine(next.data, seq, { kind: "addStep", text: s.prompt }, env());
      if (!next.ok) return refused(data, next.reason ?? "cannot");
    }
    return { ok: true, data: markDecisions(next.data, seq, list, env), seq };
  }
  const r = editRoutine(data, seq, { kind: "breakDown", item, steps: list.map((s) => s.prompt) }, env());
  if (!r.ok) return refused(data, r.reason ?? "cannot");
  const sub = readRoutine(r.data, seq)?.items.find((i) => i.id === item)?.ref;
  return { ok: true, data: sub ? markDecisions(r.data, sub, list, env) : r.data, seq: sub };
}

/**
 * The person's kept routines as lines can run them (Revision 102): `[{ id, words, takes, gives }]`, each by its name,
 * what it takes and gives from its signature.
 */
export function keptForLines(data) {
  return routineList(data).map((r) => {
    const sig = readRoutine(data, r.id)?.sig;
    return { id: r.id, words: r.words, takes: sig?.takes ?? [], gives: sig?.gives ?? [] };
  });
}

/** Whether the lines say more than a list of plain steps: a For every block, or a value written at a step. */
export function linesHaveShape(read) {
  const walk = (nodes) => nodes.some((n) => n.kind !== "step" || !!n.gives || (n.children && walk(n.children)));
  return !!read && walk(read.tree);
}

/**
 * The routines the lines write ("To test a {feature}:" blocks, Revision 102) made, each a routine of its own kept only
 * inside `owner` (`ownedBy`, and `local`: never listed in Routines or on Home), and the calls in `tree` pointed at
 * them. Answers { data, tree } (the tree with each call's `routine` set), or a refusal.
 */
function writeLocal(data, owner, tree, apply, env) {
  const defs = tree.filter((n) => n.kind === "def");
  if (!defs.length) return { ok: true, data, tree };
  let d = data;
  const ids = new Map();
  for (const def of defs) {
    const e = env();
    const id = e.id();
    ids.set(def.key, id);
    d = { ...d, routines: { ...d.routines, [id]: { id, words: def.name, named: true, createdAt: e.now, items: [], ownedBy: owner, local: true } } };
  }
  const point = (nodes) => nodes.map((n) => (n.kind === "call" && n.def ? { ...n, routine: ids.get(n.def) } : n.children ? { ...n, children: point(n.children) } : n));
  for (const def of defs) {
    const w = writeNotation(d, ids.get(def.key), { tree: point(def.children), gives: def.gives, takes: def.takes, blocking: false }, apply);
    if (!w.ok) return refused(data, w.reason ?? "cannot");
    d = w.data;
  }
  return { ok: true, data: d, tree: point(tree.filter((n) => n.kind !== "def")) };
}

/**
 * The step `item` of `seq` broken down into a routine written as lines (Focus's Break down with the notation of
 * Revision 100: values in braces, "For every …:" blocks). `read` is readNotation's answer for the lines. A focus (a
 * one-step task) whose lines open on a step becomes them, one level (as stepsInto); otherwise the step is broken down
 * and its breakdown made to say the lines. A run on that step is then at the first line. Refused `lines` while a
 * problem keeps the lines from being written, or as the engine refuses. Answers { ok, data, seq, said }.
 */
export function linesInto(data, seq, item, read, env) {
  if (!read || !read.tree.length) return refused(data, "empty");
  if (read.blocking) return refused(data, "lines");
  const apply = (d, at, edit) => {
    const ids = [];
    const e = env();
    const r = editRoutine(d, at, edit, { now: e.now, id: () => {
      const x = e.id();
      ids.push(x);
      return x;
    } });
    return r.ok ? { ok: true, data: r.data, ids } : { ok: false, reason: r.reason };
  };
  const own = readRoutine(data, seq);
  const first = read.tree.find((n) => n.kind !== "def");
  if (!first) return refused(data, "empty");
  // What is written under the step: only the lines' own (no signature for a breakdown).
  const write = (d0, at) => {
    const local = writeLocal(d0, at, read.tree, apply, env);
    if (!local.ok) return local;
    return writeNotation(local.data, at, { ...read, tree: local.tree, gives: "" }, apply);
  };
  const only = own?.task && !own.named && own.items.length === 1 && own.items[0].id === item && !own.items[0].ref && first.kind === "step" ? own.items[0] : null;
  if (only) {
    const w = write(data, seq);
    return w.ok ? { ok: true, data: w.data, seq, said: w.said } : refused(data, w.reason ?? "cannot");
  }
  const broken = editRoutine(data, seq, { kind: "breakDown", item, steps: [first.kind === "step" ? first.words : first.line] }, env());
  if (!broken.ok) return refused(data, broken.reason ?? "cannot");
  const sub = readRoutine(broken.data, seq)?.items.find((i) => i.id === item)?.ref;
  if (!sub) return refused(data, "cannot");
  const w = write(broken.data, sub);
  return w.ok ? { ok: true, data: w.data, seq: sub, said: w.said } : refused(data, w.reason ?? "cannot");
}

/**
 * A named routine of these steps, for a request that arrives with them: the one already named so with the very same
 * steps (run again), else a new one (its name numbered when the name is taken). Answers { ok, data, routineId }.
 */
export function routineFromSteps(data, words, steps, env) {
  const list = cleanSteps(steps);
  const name = typeof words === "string" ? words.replace(/\s+/g, " ").trim() : "";
  if (!name || !list.length) return refused(data, "empty");
  const same = routineNamed(data, name);
  if (same && !same.removedAt && same.items.length === list.length && same.items.every((i, k) => i.text === list[k].prompt)) return { ok: true, data, routineId: same.id };
  const made = runVerb(data, { kind: "new", words: freeName(data, name) }, env());
  if (!made.ok) return refused(data, made.reason ?? "cannot");
  let next = made.data;
  for (const s of list) {
    const r = editRoutine(next, made.routineId, { kind: "addStep", text: s.prompt }, env());
    if (!r.ok) return refused(data, r.reason ?? "cannot");
    next = r.data;
  }
  return { ok: true, data: markDecisions(next, made.routineId, list, env), routineId: made.routineId };
}

/**
 * A routine run as the step `item` of `seq` (Focus asked the library for steps and a routine was chosen): the step
 * broken down into one step, made a call to `routineId` — the step keeps its words, the routine runs inside it and
 * hands its values back to it. A run on that step is then on the call (the engine's breakDown). Refused as the engine
 * refuses (`not-a-step`, `self` for a routine that would call itself…). Answers { ok, data, seq, item: the call's id }.
 */
export function callInto(data, seq, item, routineId, env) {
  const target = readRoutine(data, routineId);
  if (!target || !target.named || target.removedAt) return refused(data, "gone");
  const broken = editRoutine(data, seq, { kind: "breakDown", item, steps: [target.words] }, env());
  if (!broken.ok) return refused(data, broken.reason ?? "cannot");
  const sub = readRoutine(broken.data, seq)?.items.find((i) => i.id === item)?.ref;
  const inner = sub ? readRoutine(broken.data, sub)?.items[0] : undefined;
  if (!inner) return refused(data, "cannot");
  const called = editRoutine(broken.data, sub, { kind: "toCall", item: inner.id, routine: routineId }, env());
  if (!called.ok) return refused(data, called.reason ?? "cannot");
  return { ok: true, data: called.data, seq: sub, item: inner.id };
}
