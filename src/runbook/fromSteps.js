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
import { callIO, editRoutine, readRoutine, routineNamed, runVerb } from "../engine/run";
import { cleanSteps, isDecision, stepOptions } from "../handoff/steps.js";
import { freeName, patchItem, valueName } from "./focusImport";
import { suggestName } from "../engine/values";
import { bracedWords, linkedLine, readNotation, skeleton, writeNotation } from "./notation";
import { handedOf, verbSpan } from "../engine/verbs";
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
  // A focus broken down keeps itself as the step its smaller steps are under, as any step does (Revision 103, replacing
  // Revision 60's "becomes its steps, one level"): after the last of them the run comes back to it, "Done with <focus>".
  const r = editRoutine(data, seq, { kind: "breakDown", item, steps: list.map((s) => s.prompt) }, env());
  if (!r.ok) return refused(data, r.reason ?? "cannot");
  const sub = readRoutine(r.data, seq)?.items.find((i) => i.id === item)?.ref;
  return { ok: true, data: sub ? markDecisions(r.data, sub, list, env) : r.data, seq: sub };
}

/**
 * The person's kept routines as lines can run them (Revision 107): `[{ id, words, takes, gives }]`, each by its name,
 * what it takes and gives from its signature; then the "To …:" blocks written in other routines (Revision 120).
 * `routineId`: the routine the lines are written in, left out (with its own blocks).
 */
export function keptForLines(data, routineId) {
  const of = (r) => {
    const sig = readRoutine(data, r.id)?.sig;
    return { id: r.id, words: r.words, takes: sig?.takes ?? [], gives: sig?.gives ?? [] };
  };
  // Revision 120 (Miguel): a "To …:" block written inside any routine is the shared definition of its words, so other
  // routines' lines run it too (not the routine's own: its lines say the block); kept while anything could use it, even
  // once the routine it was written in is removed. A goal's own copy keeps its blocks to itself.
  const blocks = Object.values(data.routines ?? {})
    .filter((r) => r && r.local === true && r.named && !r.removedAt && r.ownedBy !== routineId && r.id !== routineId)
    .filter((r) => {
      const owner = data.routines[r.ownedBy];
      return !!owner && !(typeof owner.ownedBy === "string" && owner.local !== true);
    })
    .sort((a, b) => a.words.localeCompare(b.words) || (a.id < b.id ? -1 : 1));
  return [...routineList(data).filter((r) => r.id !== routineId), ...blocks].map(of);
}

/** Whether the lines say more than a list of plain steps: a For every block, or a value written at a step. */
export function linesHaveShape(read) {
  const walk = (nodes) => nodes.some((n) => n.kind !== "step" || !!n.gives || (n.children && walk(n.children)));
  return !!read && walk(read.tree);
}

/**
 * The routines the lines write ("To test a {feature}:" blocks, Revision 107) made, each a routine of its own kept only
 * inside `owner` (the engine's `local` edit: `ownedBy`, and `local`: never listed in Routines or on Home), and the calls
 * in `tree` pointed at them. One already kept inside `owner` by the same words is written over rather than made again
 * (Routines writes a routine's lines again on every Save, Revision 118). Every edit goes through `apply`, so a draft
 * keeps them. Answers { ok, data, tree } (the tree with each call's `routine` set), or a refusal.
 */
export function writeLocal(data, owner, tree, apply) {
  const defs = tree.filter((n) => n.kind === "def");
  if (!defs.length) return { ok: true, data, tree };
  let d = data;
  const ids = new Map();
  const mine = () => Object.values(d.routines ?? {}).filter((r) => r && r.ownedBy === owner && r.local === true && r.named && !r.removedAt);
  for (const def of defs) {
    const had = mine().find((r) => skeleton(bracedWords(r.words, readRoutine(d, r.id)?.sig?.takes ?? [])) === def.key);
    if (had) {
      ids.set(def.key, had.id);
      continue;
    }
    const r = apply(d, owner, { kind: "local", words: def.name });
    if (!r.ok) return refused(data, r.reason ?? "cannot");
    d = r.data;
    ids.set(def.key, r.ids[0]);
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
export function linesInto(data, seq, item, read, env, owner) {
  return linesUnder(data, seq, item, read, applyWith(env), owner);
}

/** Engine edits on live data, as `writeNotation` and `writeLocal` make them: (d, at, edit) → { ok, data, ids }. */
export function applyWith(env) {
  return (d, at, edit) => {
    const ids = [];
    const e = env();
    const r = editRoutine(d, at, edit, { now: e.now, id: () => {
      const x = e.id();
      ids.push(x);
      return x;
    } });
    return r.ok ? { ok: true, data: r.data, ids } : { ok: false, reason: r.reason };
  };
}

/**
 * linesInto's work through `apply(d, seq, edit) → { ok, data, ids, reason }`, so the same lines can be written into
 * live data or a routine's draft (Revision 121: Routines' Break it down). `owner`: where the lines' "To …:" blocks are
 * kept; none, inside the breakdown itself.
 */
export function linesUnder(data, seq, item, read, apply, owner) {
  if (!read || !read.tree.length) return refused(data, "empty");
  if (read.blocking) return refused(data, "lines");
  const first = read.tree.find((n) => n.kind !== "def");
  if (!first) return refused(data, "empty");
  // (A focus broken down keeps itself as the step its lines are under, as in `stepsInto`.)
  const broken = apply(data, seq, { kind: "breakDown", item, steps: [first.kind === "step" ? first.words : first.line] });
  if (!broken.ok) return refused(data, broken.reason ?? "cannot");
  const sub = readRoutine(broken.data, seq)?.items.find((i) => i.id === item)?.ref;
  if (!sub) return refused(data, "cannot");
  // What is written under the step: only the lines' own (no signature for a breakdown); the routines written in them
  // first, each its own, kept inside the breakdown (or with `owner`).
  const local = writeLocal(broken.data, owner ?? sub, read.tree, apply);
  if (!local.ok) return refused(data, local.reason ?? "cannot");
  const w = writeNotation(local.data, sub, { ...read, tree: local.tree, gives: "" }, apply);
  return w.ok ? { ok: true, data: w.data, seq: sub, said: w.said } : refused(data, w.reason ?? "cannot");
}

/**
 * Lines written as an "In any order" block at the end of `seq` (Revision 125): each line a part. A part is a step (its
 * value in braces where it is first written); a "For every …:", a "To …:" block or a line that runs a routine can't be
 * a part (P-99), refused `any-parts`. Through `apply`, as linesUnder. Answers { ok, data, seq, said }.
 */
export function linesAsAny(data, seq, read, apply) {
  if (!read || !read.tree.length) return refused(data, "empty");
  if (read.blocking) return refused(data, "lines");
  if (read.tree.some((n) => n.kind !== "step")) return refused(data, "any-parts");
  const made = apply(data, seq, { kind: "addAny", parts: [] });
  if (!made.ok) return refused(data, made.reason ?? "cannot");
  const sub = made.ids[0];
  const w = writeNotation(made.data, sub, { ...read, gives: "" }, apply);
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
 * refuses (`not-a-step`, `self` for a routine that would call itself…). `hand` (Revision 120): what the step hands the
 * routine as its first input. Answers { ok, data, seq, item: the call's id }.
 */
export function callInto(data, seq, item, routineId, env, hand) {
  const target = readRoutine(data, routineId);
  if (!target || !target.named || target.removedAt) return refused(data, "gone");
  const broken = editRoutine(data, seq, { kind: "breakDown", item, steps: [target.words] }, env());
  if (!broken.ok) return refused(data, broken.reason ?? "cannot");
  const sub = readRoutine(broken.data, seq)?.items.find((i) => i.id === item)?.ref;
  const inner = sub ? readRoutine(broken.data, sub)?.items[0] : undefined;
  if (!inner) return refused(data, "cannot");
  const called = editRoutine(broken.data, sub, { kind: "toCall", item: inner.id, routine: routineId }, env());
  if (!called.ok) return refused(data, called.reason ?? "cannot");
  // Revision 120: what the step hands it (the words after its verb, `{ typed }`, or a value by its name, `{ name }`)
  // is its first input; one that asks for nothing is handed nothing.
  const input = hand ? callIO(called.data, routineId).asks[0] : undefined;
  if (input && (hand.typed || hand.name)) {
    const bound = editRoutine(called.data, sub, { kind: "bind", item: inner.id, input, to: hand.typed ? { typed: hand.typed } : { name: hand.name } }, env());
    if (bound.ok) return { ok: true, data: bound.data, seq: sub, item: inner.id };
  }
  return { ok: true, data: called.data, seq: sub, item: inner.id };
}

/**
 * The name a step's lines are kept under as how its verb is done (Revision 120's follow-up, "Keep as how I skim"): the
 * verb, and what the step hands it as a thing ("Skim the chapter" → "Skim a chapter", taking chapter); a value by its
 * name ("Skim the {chapter}" → the same). Just the verb when nothing follows it; null with no verb.
 */
export function verbRoutineWords(words) {
  const at = verbSpan(words);
  if (!at) return null;
  const verb = at.verb.charAt(0).toUpperCase() + at.verb.slice(1);
  const hand = handedOf(words);
  // What is handed is named by its last word only when it reads as a thing ("the chapter", "my notes"); "what would be
  // true instead" hands no value, and the routine is named by its verb alone.
  const thing = hand && "typed" in hand && DETERMINER.test(hand.typed);
  const input = !hand ? "" : "name" in hand ? hand.name.trim() : thing ? (/([A-Za-z][A-Za-z'-]*)\W*$/.exec(hand.typed)?.[1] ?? "").toLowerCase() : "";
  return { words: input ? `${verb} a ${input}` : verb, input };
}
const DETERMINER = /^(?:a|an|the|this|that|these|those|my|your|our|their|its|his|her|each|every)\s/i;

const escRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/**
 * The lines written for the step `item` of `seq` kept as how its verb is done (Revision 120's follow-up): a kept routine
 * named by verbRoutineWords, taking what the step hands it (the words handed, written in the lines, become that value;
 * the run's values the lines use, `known`, are taken by their names), its steps the lines; then the step runs it, handed
 * what follows its verb, as a routine chosen for it does (callInto). Refused `lines` while a problem keeps the lines from
 * being written, `no-verb` for a step with none. Answers { ok, data, seq, item, routineId }.
 */
export function verbInto(data, seq, item, text, known, stepWords, env) {
  const kept = keptVerbRoutine(data, text, known, stepWords, env);
  if (!kept.ok) return kept;
  const called = callInto(kept.data, seq, item, kept.routineId, env, handedOf(stepWords));
  return called.ok ? { ...called, routineId: kept.routineId } : refused(data, called.reason ?? "cannot");
}

/**
 * The kept routine verbInto makes, on its own: named by verbRoutineWords, taking what the step hands it (the words handed,
 * written in the lines, become that value; `known` names the lines use are taken by their names), its steps the lines.
 * ThinkPad's Break it down keeps one this way, beside the thread it works the lines in. Answers { ok, data, routineId },
 * or refused `no-verb`, `empty`, or `lines` (with the problems).
 */
export function keptVerbRoutine(data, text, known, stepWords, env) {
  const named = verbRoutineWords(stepWords);
  if (!named) return refused(data, "no-verb");
  const hand = handedOf(stepWords);
  let lines = String(text ?? "");
  if (named.input && hand && "typed" in hand) lines = lines.replace(new RegExp(`(^|[^\\w{])${escRe(hand.typed)}(?=$|[^\\w}])`, "gi"), `$1{${named.input}}`);
  // What the lines use of the run's values is taken by name, after what the step hands it.
  const used = (Array.isArray(known) ? known : []).filter((k) => k && k !== named.input && new RegExp(`\\{\\s*${escRe(k)}\\s*\\}`, "i").test(lines));
  const takes = [...(named.input ? [named.input] : []), ...used];
  const head = takes.length ? `Takes ${takes.length > 1 ? `${takes.slice(0, -1).map((t) => `{${t}}`).join(", ")} and {${takes.at(-1)}}` : `{${takes[0]}}`}\n` : "";
  const read = readNotation(head + lines, { inline: true, routines: keptForLines(data) });
  if (!read.tree.length) return refused(data, "empty");
  if (read.blocking) return { ...refused(data, "lines"), problems: read.problems.filter((p) => p.blocking) };
  const made = runVerb(data, { kind: "new", words: freeName(data, named.words) }, env());
  if (!made.ok) return refused(data, made.reason ?? "cannot");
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
  const local = writeLocal(made.data, made.routineId, read.tree, apply);
  if (!local.ok) return refused(data, local.reason ?? "cannot");
  const w = writeNotation(local.data, made.routineId, { ...read, tree: local.tree }, apply);
  if (!w.ok) return refused(data, w.reason ?? "cannot");
  return { ok: true, data: w.data, routineId: made.routineId };
}

/**
 * Routines' lines (Revision 120, Keep as): the step on line `lineNo` (1-based) and the lines indented under it become a
 * "To …:" block, named as verbRoutineWords names it, written just above the top-level line the step stands in, and the
 * step runs it (linkedLine: what followed the verb handed over). The words the step hands, written in the lines, become
 * the block's value. Null when the line has no verb, hands words that name no value, has nothing indented under it, or
 * the text has a block of that name.
 * Answers { text, words, caret } (caret: the end of the step's line in the new text).
 */
export function keepLinesAs(text, lineNo) {
  const rows = String(text ?? "").split("\n");
  const at = lineNo - 1;
  const row = rows[at];
  if (row == null) return null;
  const lead = /^[ \t]*/.exec(row)[0];
  const words = row.trim();
  if (/^(to\s.*:|for every\b|takes\b|gives\b)/i.test(words) || /:$/.test(words)) return null;
  const named = verbRoutineWords(words);
  // Words handed with no value to hand them as ("Say what would be true instead") would be lost from the line.
  if (!named || (!named.input && handedOf(words))) return null;
  const depth = (r) => /^[ \t]*/.exec(r)[0].length;
  let end = at + 1;
  while (end < rows.length && (!rows[end].trim() || depth(rows[end]) > lead.length)) end++;
  while (end > at + 1 && !rows[end - 1].trim()) end--;
  const under = rows.slice(at + 1, end);
  if (!under.some((r) => r.trim())) return null;
  const verb = verbSpan(words).verb.toLowerCase();
  const header = `To ${verb}${named.input ? ` a {${named.input}}` : ""}:`;
  const key = skeleton(header.slice(3, -1));
  if (rows.some((r) => /^\s*to\s.*:\s*$/i.test(r) && skeleton(r.trim().slice(3, -1).trim()) === key)) return null;
  const hand = handedOf(words);
  const least = Math.min(...under.filter((r) => r.trim()).map(depth));
  const swap = named.input && hand && "typed" in hand ? new RegExp(`(^|[^\\w{])${escRe(hand.typed)}(?=$|[^\\w}])`, "gi") : null;
  const body = under.map((r) => (r.trim() ? `  ${r.slice(least)}` : "")).map((r) => (swap ? r.replace(swap, `$1{${named.input}}`) : r));
  const call = `${lead}${linkedLine(words, { words: named.words, takes: named.input ? [named.input] : [] })}`;
  let top = at;
  while (top > 0 && depth(rows[top]) > 0) top--;
  const block = [header, ...body];
  const out = top === at
    ? [...rows.slice(0, at), ...block, call, ...rows.slice(end)]
    : [...rows.slice(0, top), ...block, ...rows.slice(top, at), call, ...rows.slice(end)];
  const callAt = at + block.length;
  const caret = out.slice(0, callAt + 1).join("\n").length;
  return { text: out.join("\n"), words: named.words, caret };
}
