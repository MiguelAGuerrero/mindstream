// ---------------------------------------------------------------------------
// A routine written as sentences (roadmap Revision 100). One line is one step;
// a name in braces the first time it appears is a value written at that step,
// and every later `{name}` uses it. "For every chunk:" goes through the list
// `chunks` (matched by its plural), and the lines indented under it run once
// per chunk. After the loop, "the {main ideas}" reads every main idea it wrote.
// The routine gives the last value written at the top, or what a last line
// "Gives {x}" names. What it takes is named by a first line "Takes {x}" (and
// "Takes {x} and {y}"): given when it runs, in scope from the top.
//
// Three pure parts:
//   readNotation(text)              the lines as read: each line's pieces and
//                                   notes (for the editor), its problems, and
//                                   the tree the engine is written from
//   printNotation(data, routineId)  a routine as these lines (the person's own
//                                   sentence when the step still says it)
//   writeNotation(data, routineId,  the engine edits that make the routine say
//     read, apply)                  the lines, keeping every step whose words
//                                   did not change (and so its runs, choices
//                                   and breakdown)
//
// How a line is stored: the value a line declares is the step's `out`, and its
// braces come off in the words (so the step does not ask for it); a name it
// uses keeps its braces (`{book}`), in the engine's own name (`{main idea}`
// for "the {main ideas}"). The sentence as typed is kept beside the step
// (`said: { line, words, out }`), and printed back while the step still says
// the same; changed elsewhere (Steps, a rename), it is printed from the words.
// ---------------------------------------------------------------------------
import { bindingsOf, isRef, isStep, outOf, readRoutine } from "../engine/run";
import { isName, nameKey, tidyName } from "../engine/values";
import { handedOf } from "../engine/verbs";

const own = (records, id) => (records && Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);
const tidy = (s) => String(s ?? "").trim().replace(/\s+/g, " ");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const IRREGULAR = { criterion: "criteria", analysis: "analyses", person: "people", child: "children", thesis: "theses", hypothesis: "hypotheses", phenomenon: "phenomena", datum: "data", index: "indices" };

/** The plural forms a name may be written in: "chunk" → chunks, chunkes; "story" → stories; "main idea" → main ideas. */
export function pluralsOf(name) {
  const k = nameKey(name);
  if (!k) return [];
  const out = new Set([`${k}s`, `${k}es`]);
  if (/[^aeiou]y$/.test(k)) out.add(`${k.slice(0, -1)}ies`);
  const last = k.split(" ").pop();
  if (IRREGULAR[last]) out.add(k.slice(0, k.length - last.length) + IRREGULAR[last]);
  return [...out];
}

/** The singular forms a plural name may stand for: "chunks" → chunk; "stories" → story. */
export function singularsOf(name) {
  const k = nameKey(name);
  const out = [];
  if (/ies$/.test(k)) out.push(`${k.slice(0, -3)}y`);
  if (/es$/.test(k)) out.push(k.slice(0, -2));
  if (/s$/.test(k) && !/ss$/.test(k)) out.push(k.slice(0, -1));
  const last = k.split(" ").pop();
  for (const [one, many] of Object.entries(IRREGULAR)) if (last === many) out.push(k.slice(0, k.length - last.length) + one);
  return out.filter(Boolean);
}

const LOOP = /^(for each|for every|for all|each)\s+(?:of\s+)?(?:the\s+|my\s+)?(.+?)(?:\s+in\s+(?:the\s+|my\s+)?(.+?))?\s*(:?)\s*$/i;
const GIVES = /^gives\s+(?:the\s+|my\s+)?(.+?)\s*\.?\s*$/i;
// "Takes {aim}", "Takes {aim} and {question}", "Takes {a}, {b} and {c}"; a bare "Takes" too (flagged). Braces only, so a
// step that starts with the word ("Takes a walk") stays a step.
const TAKES = /^takes(?:\s+(\{[^{}]+\}(?:\s*(?:,|and)\s*\{[^{}]+\})*))?\s*\.?\s*$/i;
const ARROW = /\s*(?:→|->)\s*\{([^{}]+)\}\s*$/;
const unbrace = (s) => tidy(String(s ?? "").replace(/^\{\s*/, "").replace(/\s*\}$/, ""));
// "To test a {feature}:": a routine written inside the lines (Revision 107), run where a line says its words.
const DEF = /^to\s+(.+?)\s*:\s*$/i;
/** Threads (Revision 121): "In any order:" — the lines under it are its threads (parts), taken up in any order. */
const ANY = /^in any order\s*:?\s*$/i;

/** A line in these words of their own (For every …, To …:, Takes, Gives): what a paste keeps when it drops talk around a list. */
export const isNotationLine = (text) => [LOOP, DEF, GIVES, TAKES].some((re) => re.test(String(text ?? "").trim()));
/** A line that has lines under it: "For every …:" anywhere, "To …:" at the top. */
export const opensLines = (text, top) => (LOOP.test(text) && /:\s*$/.test(text)) || (top && DEF.test(text));
/** Words handed as they are (Revision 120): in straight or curly double quotes, a slot like a value in braces. */
const QUOTED = /"[^"\n]*"|“[^”\n]*”/g;
const isQuoted = (p) => /^(?:"[^"\n]*"|“[^”\n]*”)$/.test(p);
const ARTICLES = new Set(["a", "an", "the", "my", "its", "their", "your", "this", "that"]);
/** The names in braces in some words, in order. */
const bracedIn = (s) => [...String(s ?? "").matchAll(/\{([^{}]*)\}/g)].map((m) => tidy(m[1]));
/**
 * What a routine's words and a line that runs it have in common: the words, lower case, a value in braces standing for
 * any value, without "a", "the" and the like or end punctuation. "To test a {feature}" and "Test the {login}" agree.
 */
export function skeleton(words) {
  return String(words ?? "")
    .toLowerCase()
    .replace(QUOTED, " {} ")
    .replace(/\{[^{}]*\}/g, " {} ")
    .replace(/[.,!?;:"“”‘’'()]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !ARTICLES.has(w))
    .join(" ");
}
/** A routine's name from its "To …:" words: the values unbraced, the first letter capital ("Test a feature"). */
const plainWords = (s) => {
  const t = tidy(String(s ?? "").replace(/\{\s*([^{}]*?)\s*\}/g, "$1"));
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** How far a line is indented: a space counts one, a tab two. */
const widthOf = (line) => [.../^[ \t]*/.exec(line)[0]].reduce((n, c) => n + (c === "\t" ? 2 : 1), 0);

/**
 * Indent (by = 1) or outdent (by = -1) every line the selection [from, to] touches, snapped to two spaces a level:
 * an odd indent goes to the next even one in, or the one below out; a tab counts two and comes out as spaces. Blank
 * lines stay blank. Answers `{ text, caret, end }`: the selection kept on the same letters (after the indent when an
 * end of it was inside one), so the same lines stay selected for the next press.
 */
export function indentLines(text, from, to, by) {
  const v = String(text ?? "");
  const start = v.lastIndexOf("\n", from - 1) + 1;
  const endAt = v.indexOf("\n", to);
  const end = endAt < 0 ? v.length : endAt;
  let caret = from;
  let last = to;
  let oldAt = start; // where each line starts, before and after
  let newAt = start;
  const moved = (p, lead, want, k0) => (p - k0 <= lead ? newAt + want : newAt + p - k0 + want - lead);
  const next = v
    .slice(start, end)
    .split("\n")
    .map((l) => {
      const lead = /^[ \t]*/.exec(l)[0].length;
      const want = !l.trim() ? lead : by > 0 ? (Math.floor(widthOf(l) / 2) + 1) * 2 : Math.max(0, (Math.ceil(widthOf(l) / 2) - 1) * 2);
      const out = l.trim() ? " ".repeat(want) + l.slice(lead) : l;
      if (from >= oldAt && from <= oldAt + l.length) caret = moved(from, lead, want, oldAt);
      if (to >= oldAt && to <= oldAt + l.length) last = moved(to, lead, want, oldAt);
      oldAt += l.length + 1;
      newAt += out.length + 1;
      return out;
    });
  return { text: v.slice(0, start) + next.join("\n") + v.slice(end), caret, end: Math.max(caret, last) };
}

/**
 * Indentation as levels, read against the lines above (as a person reads it, not by counting spaces): indented
 * further than the line above is one level in, whether by one space or four; back at the indent of an earlier line
 * is that line's level; between two indents is the deeper one.
 */
function levelsOf(widths) {
  const open = [{ width: 0, level: 0 }];
  return widths.map((w) => {
    while (open.length > 1 && open[open.length - 1].width > w) open.pop();
    const top = open[open.length - 1];
    if (w === top.width) return top.level;
    open.push({ width: w, level: top.level + 1 });
    return top.level + 1;
  });
}

/**
 * The lines read. Answers `{ lines, tree, gives, problems, blocking }`:
 *   lines    one per written line, in order: { n (0-based line of the text), level, kind: "step" | "each" | "gives",
 *            parts: [{ text, kind: "text" | "declared" | "used" | "problem" }], notes: [{ name, kind, text }] }
 *   tree     what the engine is written from: { kind: "step", line, words, gives? } and { kind: "each", line, item,
 *            list, children }
 *   gives    what the routine gives ("" when nothing is written)
 *   problems [{ n, text, blocking }]: blocking ones keep it from being saved
 */
export function readNotation(text, { known = [], routines = [], inline = false, linkMarked = false } = {}) {
  const src = [];
  String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .forEach((l, n) => {
      if (l.trim()) src.push({ n, text: tidy(l), width: widthOf(l) });
    });
  levelsOf(src.map((s) => s.width)).forEach((level, k) => (src[k].level = level));
  const problems = [];
  const problem = (n, words, blocking = true) => problems.push({ n, text: words, blocking });

  // Each line's level made sound: one deeper than a "For …:" (or, at the top, a "To …:") line at most, never deeper otherwise.
  const opens = (s) => LOOP.test(s.text) || ANY.test(s.text) || (s.level === 0 && DEF.test(s.text));
  // (The line a line is under: the nearest above it that is less indented.)
  const parentOf = (k) => {
    for (let j = k - 1; j >= 0; j--) if (src[j].level < src[k].level) return src[j];
    return null;
  };
  for (let k = 0; k < src.length; k++) {
    const prev = src[k - 1];
    const max = prev ? prev.level + (opens(prev) ? 1 : 0) : 0;
    if (src[k].level > max) {
      // (A thread of an In any order block is one line: it is broken down once it is taken up.)
      if (prev && !opens(prev) && ANY.test(parentOf(k - 1)?.text ?? "")) problem(src[k].n, "Under “In any order:” each line is a thread of its own: break it down once you are in it.");
      else if (!prev || !opens(prev)) problem(src[k].n, "Only a “For every …:”, “In any order:” or “To …:” line has lines under it.", false);
      src[k].level = max;
    }
  }
  // A loop line with no colon still counts when lines are indented under it.
  const loopAt = (k) => LOOP.test(src[k].text) && (/:\s*$/.test(src[k].text) || (src[k + 1] && src[k + 1].level > src[k].level));

  // Routines written inside these lines ("To test a {feature}:" with its lines under it), found first so a line can
  // run one written further down. Each is read on its own, given what it takes, to know what it gives.
  const defs = new Map();
  src.forEach((s, k) => {
    const d = s.level === 0 && src[k + 1]?.level > 0 && DEF.exec(s.text);
    if (!d) return;
    const header = d[1];
    const takes = bracedIn(header).filter(isName).map(tidyName);
    const body = [];
    for (let j = k + 1; j < src.length && src[j].level > 0; j++) body.push(`${"  ".repeat(src[j].level - 1)}${src[j].text}`);
    const sub = readNotation(body.join("\n"), { known: takes, routines, linkMarked });
    const key = skeleton(header);
    if (defs.has(key)) problem(s.n, `A routine is already written as “To ${header}”.`);
    else defs.set(key, { key, n: s.n, name: plainWords(header), takes, gives: sub.gives });
    if (!inline) problem(s.n, "A routine written inside a routine (“To …:”) can be written in Focus's Break down for now.");
  });
  // Kept routines a line can run by their words; one written in these lines comes first.
  const kept = new Map();
  for (const r of Array.isArray(routines) ? routines : []) {
    const takes = (r?.takes ?? []).filter(isName).map(tidyName);
    const entry = { id: r?.id, name: tidy(r?.words), takes: [], gives: (r?.gives ?? []).filter(isName).map(tidyName)[0] ?? "" };
    // Run as named ("Test a feature": what it takes by the same names, or asked), or with what it takes braced where
    // its words name it ("Test the {login}" for "Test a feature" that takes feature).
    const plain = skeleton(r?.words);
    if (plain && !kept.has(plain)) kept.set(plain, entry);
    let words = tidy(r?.words);
    const named = [];
    for (const t of takes) {
      const m = new RegExp(`(^|[^\\w{])(${esc(t)})(?=$|[^\\w}])`, "i").exec(words);
      if (!m) continue;
      words = `${words.slice(0, m.index)}${m[1]}{${m[2]}}${words.slice(m.index + m[0].length)}`;
      named.push(t);
    }
    const braced = skeleton(words);
    // (In the order the words say them, which is the order a line hands them over.)
    if (named.length && !kept.has(braced)) kept.set(braced, { ...entry, takes: bracedIn(words).map(tidyName) });
  }

  // Values already in hand where the lines are written (a run's, for Focus's Break down): used, never written again.
  let scope = (Array.isArray(known) ? known : []).filter(isName).map((name) => ({ name: tidyName(name), key: nameKey(name), level: 0, kind: "known", n: -1 })); // { name, key, level, kind: "known" | "value" | "item" | "collected" | "taken" | "param", n }
  const takes = [];
  let gives = "";
  let saidGives = null;
  const lines = [];
  const roots = [];
  const stack = [{ level: -1, children: roots }];
  // Inside a "To …:" block: its node, and the scope outside it, given back when the block ends.
  let inDef = null;
  let outer = null;

  const find = (name) => {
    const k = nameKey(name);
    for (let j = scope.length - 1; j >= 0; j--) {
      const e = scope[j];
      if (e.key === k) return { e, how: e.kind };
      if (e.kind === "collected" && pluralsOf(e.key).includes(k)) return { e, how: "collected" };
    }
    return null;
  };
  const say = (r) => (r.how === "item" ? `each of ${r.e.of}` : r.how === "collected" ? `every ${r.e.name} the loop wrote` : r.how === "known" ? "already in this run" : r.how === "param" ? "what this routine is given" : `from line ${r.e.n + 1}`);
  const from = (e) => (e.kind === "known" ? "already in this run" : e.kind === "param" ? "what this routine is given" : `from line ${e.n + 1}`);
  const endDef = () => {
    if (!inDef) return;
    inDef.gives = inDef.saidGives ?? inDef.gives;
    delete inDef.saidGives;
    scope = outer;
    inDef = null;
  };

  src.forEach((s, k) => {
    if (inDef && s.level === 0) endDef();
    // Leaving an In any order block: what its threads wrote, held apart while they were written, is back in scope.
    while (stack[stack.length - 1].level >= s.level) {
      const left = stack.pop();
      if (left.held) scope.push(...left.held);
    }
    // Leaving a loop (or a block): what was written inside it is collected, under the same name, one level out.
    scope = scope.flatMap((e) => (e.level <= s.level ? [e] : e.kind === "value" ? [{ ...e, kind: "collected", level: s.level }] : []));
    const into = stack[stack.length - 1].children;
    // A thread of an In any order block: the threads before it are not read here (threads never reach into each other).
    const block = stack[stack.length - 1].held ? stack[stack.length - 1] : null;
    if (block) {
      block.held.push(...scope.filter((e) => e.level >= s.level));
      scope = scope.filter((e) => e.level < s.level);
    }
    if (block && (loopAt(k) || ANY.test(s.text) || (s.level === 0 && DEF.test(s.text)))) problem(s.n, "Under “In any order:” each line is a thread: a plain step.");
    const parts = [];
    const notes = [];

    // What the routine takes: given when it is run (or called), in scope from the top; the first line only.
    const t = TAKES.exec(s.text);
    if (t) {
      parts.push({ text: "Takes ", kind: "text" });
      const names = [...String(t[1] ?? "").matchAll(/\{([^{}]+)\}/g)].map((x) => tidy(x[1]));
      if (k !== 0) problem(s.n, "Takes goes on the first line.");
      else if (!names.length) problem(s.n, "Name what it takes in braces: Takes {aim}.");
      names.forEach((name, i) => {
        if (i) parts.push({ text: i === names.length - 1 ? " and " : ", ", kind: "text" });
        const ok = k === 0 && isName(name) && !takes.some((x) => nameKey(x) === nameKey(name));
        parts.push({ text: name, kind: ok ? "declared" : "problem" });
        if (!ok) return;
        takes.push(tidyName(name));
        notes.push({ name, kind: "declared", text: "taken: given when the routine runs" });
        // ("taken", not "value": used like one, but never what the routine gives by default.)
        scope.push({ name: tidyName(name), key: nameKey(name), level: 0, kind: "taken", n: s.n });
      });
      lines.push({ n: s.n, level: 0, kind: "takes", parts, notes });
      return;
    }

    // A routine written here: its lines run only where a line says its words.
    const def = s.level === 0 && src[k + 1]?.level > 0 && DEF.exec(s.text) && defs.get(skeleton(DEF.exec(s.text)[1]));
    if (def && def.n === s.n) {
      parts.push({ text: "To ", kind: "text" });
      for (const p of DEF.exec(s.text)[1].split(/(\{[^{}]*\})/).filter(Boolean)) parts.push(/^\{[^{}]*\}$/.test(p) ? { text: unbrace(p), kind: "declared" } : { text: p, kind: "text" });
      parts.push({ text: ":", kind: "text" });
      for (const t of def.takes) notes.push({ name: t, kind: "declared", text: "what it is given each time it runs" });
      notes.push({ name: def.name, kind: "call", text: def.gives ? `a routine of these lines only, giving ${def.gives}` : "a routine of these lines only" });
      const node = { kind: "def", n: s.n, line: s.text, key: def.key, name: def.name, takes: def.takes, gives: "", children: [] };
      roots.push(node);
      stack.push({ level: 0, children: node.children });
      outer = scope;
      scope = def.takes.map((t) => ({ name: t, key: nameKey(t), level: 1, kind: "param", n: s.n }));
      inDef = node;
      lines.push({ n: s.n, level: 0, kind: "def", parts, notes });
      return;
    }

    const g = (s.level === 0 || (inDef && s.level === 1)) && GIVES.exec(s.text);
    if (g) {
      const name = unbrace(g[1]);
      const r = find(name);
      parts.push({ text: "Gives ", kind: "text" }, { text: name, kind: r ? "used" : "problem" });
      if (r) {
        if (inDef) inDef.saidGives = r.e.name;
        else saidGives = r.e.name;
        notes.push({ name, kind: "used", text: inDef ? "what this routine gives" : "what the routine gives" });
      } else problem(s.n, `Nothing above writes “${name}”.`);
      lines.push({ n: s.n, level: s.level, kind: "gives", parts, notes });
      return;
    }

    // Threads (Revision 121): "In any order:" — the lines under it are its threads.
    if (!block && ANY.test(s.text)) {
      parts.push({ text: s.text, kind: "text" });
      notes.push({ name: "In any order", kind: "call", text: "each line under it a thread, taken up in any order; what follows waits for all of them" });
      const node = { kind: "any", n: s.n, line: s.text, children: [] };
      into.push(node);
      stack.push({ level: s.level, children: node.children, held: [] });
      lines.push({ n: s.n, level: s.level, kind: "any", parts, notes });
      return;
    }

    // A line that says a routine's words runs it: one written in these lines, else one kept.
    const sk = skeleton(s.text);
    // (Routines, `linkMarked`: a kept routine only by a line that hands it something, quoted words or a value; a plain
    // line reads as it always has, a step. Revision 120.)
    const keptOk = !linkMarked || /[{"“]/.test(s.text);
    const target = !block && !loopAt(k) && sk && (defs.get(sk) ?? (keptOk ? kept.get(sk) : undefined));
    if (target) {
      const args = [];
      for (const p of s.text.split(/(\{[^{}]*\}|"[^"\n]*"|“[^”\n]*”)/).filter(Boolean)) {
        if (isQuoted(p)) {
          // Words handed as they are (Revision 120).
          parts.push({ text: p, kind: "call" });
          const typed = tidy(p.slice(1, -1));
          if (typed) args.push({ typed });
          continue;
        }
        if (!/^\{[^{}]*\}$/.test(p)) {
          parts.push({ text: p, kind: "call" });
          continue;
        }
        const name = unbrace(p);
        const r = isName(name) ? find(name) : null;
        parts.push({ text: name, kind: r ? "used" : "problem" });
        if (r) {
          notes.push({ name, kind: "used", text: say(r) });
          args.push({ name: r.e.name });
        } else problem(s.n, `Nothing above writes “${name}”.`);
      }
      if (args.length > target.takes.length) problem(s.n, target.takes.length ? `“${target.name}” is given ${target.takes.length === 1 ? "one value" : `${target.takes.length} values`}: ${target.takes.join(", ")}.` : `“${target.name}” is given nothing.`);
      const bound = target.takes
        .map((input, j) => (args[j]?.typed ? { input, typed: args[j].typed } : { input, name: args[j]?.name }))
        .filter((b) => b.typed || (b.name && nameKey(b.name) !== nameKey(b.input)));
      for (const t of target.takes.slice(args.length)) if (!find(t)) notes.push({ name: t, kind: "problem", text: "asked for when it runs" });
      notes.unshift({ name: target.name, kind: "call", text: target.id ? "runs your routine" : `runs the routine written at line ${target.n + 1}` });
      const out = target.gives || "";
      if (out) {
        notes.push({ name: out, kind: "declared", text: "what it gives, from here on" });
        scope.push({ name: out, key: nameKey(out), level: s.level, kind: "value", n: s.n });
        if (inDef && s.level === 1) inDef.gives = out;
        else if (!inDef && s.level === 0) gives = out;
      }
      into.push({ kind: "call", line: s.text, words: target.name, ...(target.id ? { routine: target.id } : { def: target.key }), with: bound, ...(out && { gives: out }) });
      lines.push({ n: s.n, level: s.level, kind: "call", parts, notes });
      return;
    }

    const m = !block && loopAt(k) && LOOP.exec(s.text);
    if (m) {
      const word = unbrace(m[2]);
      const named = m[3] ? unbrace(m[3]) : "";
      let list = null;
      let item = word;
      if (named) list = find(named)?.e ?? null;
      else {
        // "For every chunk": the list is the word's plural.
        for (let j = scope.length - 1; j >= 0 && !list; j--) if (scope[j].kind !== "item" && pluralsOf(word).includes(scope[j].key)) list = scope[j];
        // "For each of the chunks": the word is the list, and its item the singular.
        if (!list) {
          const r = find(word);
          if (r) {
            list = r.e;
            item = singularsOf(word)[0] ?? "";
          }
        }
      }
      parts.push({ text: `${m[1]} `, kind: "text" });
      const ok = list && isName(item) && nameKey(item) !== list.key;
      parts.push({ text: word, kind: ok ? "used" : "problem" });
      if (named) parts.push({ text: " in ", kind: "text" }, { text: named, kind: list ? "used" : "problem" });
      parts.push({ text: ":", kind: "text" });
      if (ok) {
        notes.push({ name: tidyName(item), kind: "used", text: `each of ${list.name}, ${from(list)}` });
        scope.push({ name: tidyName(item), key: nameKey(item), level: s.level + 1, kind: "item", of: list.name, n: s.n });
      } else problem(s.n, `No list of these above. Write {${pluralsOf(word)[0] ?? word}} in an earlier line.`);
      const node = { kind: "each", n: s.n, line: s.text, item: ok ? tidyName(item) : tidyName(word), list: list ? list.name : "", children: [] };
      into.push(node);
      stack.push({ level: s.level, children: node.children });
      lines.push({ n: s.n, level: s.level, kind: "each", parts, notes });
      return;
    }

    // A step: `{name}` new here is what it writes; known, it uses it.
    let body = s.text;
    let arrowed = null;
    const a = ARROW.exec(body);
    if (a) {
      arrowed = tidy(a[1]);
      body = body.slice(0, a.index);
    }
    let out = null;
    const words = [];
    for (const p of body.split(/(\{[^{}]*\})/).filter(Boolean)) {
      if (!/^\{[^{}]*\}$/.test(p)) {
        parts.push({ text: p, kind: "text" });
        words.push(p);
        continue;
      }
      const name = unbrace(p);
      if (!isName(name)) {
        problem(s.n, name ? `“${name}” is too long for a name (40 letters at most).` : "Empty braces: write a name inside them.");
        parts.push({ text: name || "{}", kind: "problem" });
        words.push(name);
        continue;
      }
      const r = find(name);
      if (r) {
        parts.push({ text: name, kind: "used" });
        notes.push({ name, kind: "used", text: say(r) });
        words.push(`{${r.e.name}}`);
      } else if (!out && !arrowed) {
        out = tidyName(name);
        parts.push({ text: name, kind: "declared" });
        notes.push({ name, kind: "declared", text: "new: written at this step" });
        words.push(name);
        scope.push({ name: out, key: nameKey(name), level: s.level, kind: "value", n: s.n });
      } else {
        // (Revision 100 (4): a line may write two values; for now it writes the first, and asks for this one as it runs.)
        parts.push({ text: name, kind: "problem" });
        notes.push({ name, kind: "problem", text: "one new value a line for now: this one is asked for when it runs" });
        problem(s.n, `One new value a line for now: “${name}” is asked for when the step runs. Write it in a line of its own to make it a value.`, false);
        words.push(`{${tidyName(name)}}`);
      }
    }
    if (arrowed) {
      if (!isName(arrowed)) problem(s.n, `“${arrowed}” can't be a name.`);
      else {
        out = tidyName(arrowed);
        parts.push({ text: " → ", kind: "text" }, { text: arrowed, kind: "declared" });
        notes.push({ name: arrowed, kind: "declared", text: "written at this step" });
        if (!find(arrowed)) scope.push({ name: out, key: nameKey(arrowed), level: s.level, kind: "value", n: s.n });
      }
    }
    if (out && inDef && s.level === 1) inDef.gives = out;
    else if (out && !inDef && s.level === 0) gives = out;
    const stored = tidy(words.join(""));
    if (!stored) problem(s.n, "A line needs words as well as its value.");
    into.push({ kind: "step", line: s.text, words: stored, ...(out && { gives: out }) });
    lines.push({ n: s.n, level: s.level, kind: "step", parts, notes });
  });

  endDef();
  // A loop with nothing under it does nothing.
  const empty = (nodes) => nodes.forEach((x) => (x.kind === "each" || x.kind === "def" || x.kind === "any") && (x.children.length ? empty(x.children) : problem(x.n, `Nothing is written under “${x.line}”: indent the lines it runs.`)));
  empty(roots);
  if (!gives) {
    const last = [...scope].reverse().find((e) => e.level === 0 && (e.kind === "value" || e.kind === "collected"));
    if (last) gives = last.name;
  }
  return { lines, tree: roots, takes, gives: saidGives ?? gives, saidGives: !!saidGives, problems, blocking: problems.some((p) => p.blocking) };
}

// ── printing a routine as lines ──

/** The raw item record (with the fields the engine keeps and does not read) of `id` in sequence `seq`. */
const rawItem = (data, seq, id) => (Array.isArray(own(data.routines, seq)?.items) ? own(data.routines, seq).items.find((i) => i && i.id === id) : undefined);

/** A step's words with what it gives written in: the first plain mention braced, else "→ {name}" after them. */
function stepLine(words, out) {
  if (!out) return words;
  const re = new RegExp(`(^|[^{\\w])(${esc(out)})(?=$|[^}\\w])`, "i");
  const m = re.exec(words);
  if (m) return `${words.slice(0, m.index)}${m[1]}{${m[2]}}${words.slice(m.index + m[0].length)}`;
  return `${words} → {${out}}`;
}

/** "For every chunk:" when the list is the item's plural, else "For each chunk in {parts}:". */
const loopLine = (each) => (pluralsOf(each.item).includes(nameKey(each.list)) ? `For every ${each.item}:` : `For each ${each.item} in {${each.list}}:`);

/** What the lines can't say yet, by kind, in the words the editor uses. */
const KIND = { choice: "a choice between options", wait: "a wait", call: "another routine run as a step", any: "an In any order block", broken: "a step broken down", own: "a For each over a list of its own", repeat: "a Repeat" };

/**
 * The routine as lines. `said`: sentences kept for items not saved yet (the draft's, by item id). Answers `{ text,
 * cannot: [words] }`; `cannot` names what the lines can't say yet (those rows are printed as a note and the lines
 * are not offered for writing).
 */
/**
 * The line `item` was written as (`kept`: its `said`), while it still says what the item does: a step's words and what
 * it gives unchanged, a For each's item and list unchanged. Undefined otherwise (edited since, or never written as lines).
 */
function keptLine(data, item, kept) {
  if (!kept || typeof kept.line !== "string") return undefined;
  if (isStep(item)) return kept.words === item.text && (kept.out ?? "") === (outOf(item) ?? "") ? kept.line : undefined;
  const sub = isRef(item) ? readRoutine(data, item.ref) : undefined;
  return sub?.each && kept.item === sub.each.item && kept.list === sub.each.list ? kept.line : undefined;
}

/** A step or For each row of `seq` as it was written in Lines, when that is still what it does (see `keptLine`). */
export function lineAsWritten(data, seq, itemId) {
  const i = readRoutine(data, seq)?.items.find((x) => x.id === itemId);
  const raw = i && rawItem(data, seq, itemId);
  return i && raw ? keptLine(data, i, raw.said) : undefined;
}

/** A routine's words with what it takes braced where the words name it, each as `names` says (else by its own name). */
export function bracedWords(words, takes, names = {}) {
  let out = tidy(words);
  for (const t of takes) {
    const m = new RegExp(`(^|[^{\\w])(${esc(t)})(?=$|[^}\\w])`, "i").exec(out);
    if (m) out = `${out.slice(0, m.index)}${m[1]}{${names[nameKey(t)] ?? m[2]}}${out.slice(m.index + m[0].length)}`;
  }
  return out;
}
const upFirst = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/**
 * A line linked to a routine that does its verb (Revision 120): the routine's words (what it takes braced), handed what
 * followed the line's verb in place of its first input: words as typed in quotes ('Skim "the chapter"'), a value
 * braced ("Skim {chapter}"). A routine that takes nothing is its words alone. `doer`: { words, takes }.
 */
export function linkedLine(words, doer) {
  const takes = doer?.takes ?? [];
  const line = upFirst(bracedWords(doer?.words ?? "", takes));
  const hand = handedOf(words, doer?.words ? [doer.words] : undefined);
  if (!takes[0] || !hand) return line;
  const put = "typed" in hand ? `"${hand.typed.replace(/["“”]/g, "")}"` : `{${hand.name}}`;
  return line.replace(new RegExp(`(?:\\b(?:a|an|the)\\s+)?\\{${esc(takes[0])}\\}`, "i"), put);
}

/** A routine written in these lines (Revision 118): kept inside `rootId`, by the engine's `local` edit. */
const isLocalTo = (data, ref, rootId) => {
  const r = own(data.routines, ref);
  return !!r && r.local === true && r.ownedBy === rootId && r.named && !r.removedAt;
};

export function printNotation(data, routineId, said = {}) {
  const cannot = new Set();
  // The routines written in these lines ("To …:" blocks) that a line runs, in the order first run.
  const locals = [];
  const walk = (seq, level, out) => {
    const s = readRoutine(data, seq);
    if (!s) return;
    if (s.repeatFrom !== undefined) cannot.add(KIND.repeat);
    const pad = "  ".repeat(level);
    for (const i of s.items) {
      const raw = rawItem(data, seq, i.id) ?? i;
      const kept = own(said, i.id) ?? raw.said;
      if (isStep(i) && !raw.slot) {
        const o = outOf(i);
        if (raw.expects === "decide" || raw.expects === "call") cannot.add(KIND.choice);
        out.push(pad + (keptLine(data, i, kept) ?? stepLine(i.text, o)));
      } else if (isRef(i)) {
        const sub = readRoutine(data, i.ref);
        if (sub?.each && !sub.each.own && !sub.named) {
          out.push(pad + (keptLine(data, i, kept) ?? loopLine(sub.each)));
          walk(sub.id, level + 1, out);
        } else if (sub?.any && !sub.named && sub.items.every((x) => isStep(x) && !rawItem(data, sub.id, x.id)?.slot && !["decide", "call"].includes(rawItem(data, sub.id, x.id)?.expects))) {
          // Threads (Revision 121): an In any order block whose parts are plain steps.
          out.push(`${pad}In any order:`);
          walk(sub.id, level + 1, out);
        } else if (sub?.named && isLocalTo(data, i.ref, routineId)) {
          // A line that runs a routine written here: as typed while it still says the same, else from its words.
          if (!locals.includes(i.ref)) locals.push(i.ref);
          const names = Object.fromEntries(bindingsOf(i).filter((b) => b && typeof b.name === "string").map((b) => [nameKey(b.input), b.name]));
          const built = upFirst(bracedWords(sub.words, sub.sig?.takes ?? [], names));
          const typed = kept && typeof kept.line === "string" ? kept.line : "";
          const same = typed && skeleton(typed) === skeleton(built) && bracedIn(typed).map(nameKey).join("|") === bracedIn(built).map(nameKey).join("|");
          out.push(pad + (same ? typed : built));
        } else if (sub?.named && !sub.removedAt) {
          // Revision 120: a line that runs another routine (kept, or a block written in another routine): as typed while
          // it still says the same, else from its words with what it is handed in place (a value braced, words quoted).
          const bs = bindingsOf(i);
          const names = Object.fromEntries(bs.filter((b) => b && typeof b.name === "string").map((b) => [nameKey(b.input), b.name]));
          let built = upFirst(bracedWords(sub.words, sub.sig?.takes ?? [], names));
          for (const b of bs.filter((x) => x && typeof x.typed === "string")) {
            built = built.replace(new RegExp(`(?:\\b(?:a|an|the)\\s+)?\\{${esc(b.input)}\\}`, "i"), `"${b.typed}"`);
          }
          const typed = kept && typeof kept.line === "string" ? kept.line : "";
          const handed = (t) => [...bracedIn(t).map(nameKey), ...[...t.matchAll(QUOTED)].map((m) => tidy(m[0].slice(1, -1)))].join("|");
          const same = typed && skeleton(typed) === skeleton(built) && handed(typed) === handed(built);
          out.push(pad + (same ? typed : built));
        } else {
          const kind = sub?.named ? KIND.call : sub?.any ? KIND.any : sub?.each ? KIND.own : KIND.broken;
          cannot.add(kind);
          out.push(`${pad}(${kind}: ${sub?.words ?? ""})`);
        }
      } else {
        cannot.add(KIND.wait);
        out.push(`${pad}(${KIND.wait}: ${i.wait ?? ""})`);
      }
    }
  };
  const body = [];
  walk(routineId, 0, body);
  // Each routine written here, as its block: "To test a {feature}:" and its lines under it (a block may run another).
  const blocks = [];
  for (let k = 0; k < locals.length; k++) {
    const sub = readRoutine(data, locals[k]);
    const takes = sub?.sig?.takes ?? [];
    const lines = [];
    walk(locals[k], 1, lines);
    const inner = lines.map((l) => l.slice(2)).join("\n");
    const g = sub?.sig?.gives ?? [];
    if (g.length === 1 && nameKey(readNotation(inner, { known: takes, inline: true }).gives) !== nameKey(g[0])) lines.push(`  Gives {${g[0]}}`);
    const header = bracedWords(sub?.words ?? "", takes);
    blocks.push(`To ${header.charAt(0).toLowerCase()}${header.slice(1)}:`, ...lines);
  }
  const out = [...blocks, ...body];
  const r = readRoutine(data, routineId);
  // What it takes, first: "Takes {aim}", "Takes {aim} and {question}", "Takes {a}, {b} and {c}".
  const sigTakes = r?.sig?.takes ?? [];
  if (sigTakes.length) {
    const braced = sigTakes.map((n) => `{${n}}`);
    out.unshift(`Takes ${braced.length > 1 ? `${braced.slice(0, -1).join(", ")} and ${braced.at(-1)}` : braced[0]}`);
  }
  // What it gives, when it is not the last value written at the top.
  const sigGives = r?.sig?.gives ?? [];
  const text = out.join("\n");
  if (sigGives.length === 1 && !cannot.size) {
    const read = readNotation(text, { inline: true });
    if (nameKey(read.gives) !== nameKey(sigGives[0])) out.push(`Gives {${sigGives[0]}}`);
  }
  return { text: out.join("\n"), cannot: [...cannot] };
}

// ── writing lines into a routine ──

const stepKey = (words, out) => `s|${tidy(words)}|${nameKey(out ?? "")}`;
const eachKey = (item, list) => `e|${nameKey(item)}|${nameKey(list)}`;
/** A call by what it runs and the values it is handed by another name. */
const callKey = (ref, withs) =>
  `c|${ref}|${(withs ?? [])
    .filter((b) => b && (typeof b.name === "string" || typeof b.typed === "string"))
    .map((b) => (typeof b.typed === "string" ? `${nameKey(b.input)}="${tidy(b.typed)}"` : `${nameKey(b.input)}=${nameKey(b.name)}`))
    .sort()
    .join(",")}`;

/** The pairs of the longest common run of keys: [[i in a, j in b], …] in order. */
function common(a, b) {
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const pairs = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      pairs.push([i, j]);
      i++;
      j++;
    } else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

/**
 * The routine made to say the lines `read` (from readNotation), by engine edits made through `apply(data, seq, edit)`
 * (→ { ok, data, ids, reason }: the data after, and the ids the edit made, in order). Steps whose words and value did
 * not change are kept; a step whose words changed is reworded in place when it stands where a step stood; the rest
 * are removed and added. Answers `{ ok, data, said, reason? }`, `said` the sentence for each item written (by id).
 */
export function writeNotation(data, routineId, read, apply) {
  if (read.blocking) return { ok: false, data, reason: "cannot" };
  let d = data;
  const said = {};
  const run = (seq, edit) => {
    const r = apply(d, seq, edit);
    if (!r.ok) throw Object.assign(new Error(r.reason ?? "cannot"), { reason: r.reason ?? "cannot" });
    d = r.data;
    return r.ids ?? [];
  };
  const reconcile = (seq, wanted) => {
    // (A "To …:" block is a routine of its own, written before these lines are: never a row here.)
    const want = wanted.filter((w) => w.kind !== "def");
    const items = readRoutine(d, seq)?.items ?? [];
    const eachOf = (i) => (isRef(i) ? readRoutine(d, i.ref) : undefined);
    const curKey = (i) => {
      if (isStep(i)) return stepKey(i.text, outOf(i));
      const sub = eachOf(i);
      if (sub?.named) return callKey(i.ref, bindingsOf(i));
      if (sub?.any) return "a|";
      return sub?.each && !sub.named ? eachKey(sub.each.item, sub.each.list) : `x|${i.id}`;
    };
    const wantKey = (w) => (w.kind === "each" ? eachKey(w.item, w.list) : w.kind === "any" ? "a|" : w.kind === "call" ? callKey(w.routine, w.with) : stepKey(w.words, w.gives));
    const pairs = common(items.map(curKey), want.map(wantKey));
    const mate = new Array(want.length).fill(null);
    for (const [i, j] of pairs) mate[j] = items[i];
    // Between two kept lines, a step that changed its words stays the same step (reworded), in order.
    const anchors = [[-1, -1], ...pairs, [items.length, want.length]];
    for (let k = 0; k + 1 < anchors.length; k++) {
      const [i0, j0] = anchors[k];
      const [i1, j1] = anchors[k + 1];
      const olds = items.slice(i0 + 1, i1).filter((i) => isStep(i));
      const news = want.slice(j0 + 1, j1).map((w, x) => [w, j0 + 1 + x]).filter(([w]) => w.kind === "step");
      for (let x = 0; x < Math.min(olds.length, news.length); x++) mate[news[x][1]] = olds[x];
    }
    const kept = new Set(mate.filter(Boolean).map((i) => i.id));
    for (const i of items) if (!kept.has(i.id)) run(seq, { kind: "remove", item: i.id });
    let prev = null;
    want.forEach((w, j) => {
      let id;
      const m = mate[j];
      if (w.kind === "step") {
        if (m) {
          id = m.id;
          if (tidy(m.text) !== w.words) run(seq, { kind: "reword", item: id, text: w.words });
        } else id = run(seq, { kind: "addStep", text: w.words, after: prev })[0];
        const now = outOf(readRoutine(d, seq)?.items.find((i) => i.id === id));
        if (nameKey(now ?? "") !== nameKey(w.gives ?? "")) run(seq, { kind: "gives", item: id, ...(w.gives && { name: w.gives }) });
        said[id] = { line: w.line, words: w.words, out: w.gives ?? "" };
      } else if (w.kind === "call") {
        if (!w.routine) throw Object.assign(new Error("gone"), { reason: "gone" });
        if (m) id = m.id;
        else {
          id = run(seq, { kind: "addCall", routine: w.routine, after: prev })[0];
          for (const b of w.with ?? []) run(seq, { kind: "bind", item: id, input: b.input, to: b.typed ? { typed: b.typed } : { name: b.name } });
        }
        said[id] = { line: w.line };
      } else if (w.kind === "any") {
        // Threads (Revision 121): an In any order block, its threads the lines under it.
        let sub;
        if (m) {
          id = m.id;
          sub = m.ref;
        } else {
          const ids = run(seq, { kind: "addAny", after: prev });
          sub = ids[0];
          id = ids[1];
        }
        reconcile(sub, w.children);
      } else {
        let sub;
        if (m) {
          id = m.id;
          sub = m.ref;
        } else {
          const ids = run(seq, { kind: "addEach", item: w.item, list: w.list, after: prev });
          sub = ids[0];
          id = ids[1];
        }
        said[id] = { line: w.line, item: w.item, list: w.list };
        reconcile(sub, w.children);
      }
      prev = id;
    });
  };
  try {
    reconcile(routineId, read.tree);
    const r = readRoutine(d, routineId);
    const gives = read.gives ? [read.gives] : [];
    // (What a Takes line names, or a "To …:" block's own; none, it takes nothing: the first use of a name is then
    // written at that step.)
    const takes = [...(read.takes ?? [])];
    if (r?.named && JSON.stringify(r.sig ?? null) !== JSON.stringify({ takes, gives })) run(routineId, { kind: "signature", takes, gives });
  } catch (e) {
    return { ok: false, data, reason: e.reason ?? "cannot" };
  }
  return { ok: true, data: d, said };
}
