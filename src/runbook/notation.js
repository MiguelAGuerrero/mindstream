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
import { isRef, isStep, outOf, readRoutine } from "../engine/run";
import { isName, nameKey, tidyName } from "../engine/values";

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

/** How far a line is indented: a space counts one, a tab two. */
const widthOf = (line) => [.../^[ \t]*/.exec(line)[0]].reduce((n, c) => n + (c === "\t" ? 2 : 1), 0);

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
export function readNotation(text, { known = [] } = {}) {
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

  // Each line's level made sound: one deeper than a "For …:" line at most, never deeper otherwise.
  const isLoopText = (t) => LOOP.test(t);
  for (let k = 0; k < src.length; k++) {
    const prev = src[k - 1];
    const max = prev ? prev.level + (isLoopText(prev.text) ? 1 : 0) : 0;
    if (src[k].level > max) {
      if (!prev || !isLoopText(prev.text)) problem(src[k].n, "Only a “For every …:” line has lines under it.", false);
      src[k].level = max;
    }
  }
  // A loop line with no colon still counts when lines are indented under it.
  const loopAt = (k) => LOOP.test(src[k].text) && (/:\s*$/.test(src[k].text) || (src[k + 1] && src[k + 1].level > src[k].level));

  // Values already in hand where the lines are written (a run's, for Focus's Break down): used, never written again.
  let scope = (Array.isArray(known) ? known : []).filter(isName).map((name) => ({ name: tidyName(name), key: nameKey(name), level: 0, kind: "known", n: -1 })); // { name, key, level, kind: "known" | "value" | "item" | "collected", n }
  const takes = [];
  let gives = "";
  let saidGives = null;
  const lines = [];
  const roots = [];
  const stack = [{ level: -1, children: roots }];

  const find = (name) => {
    const k = nameKey(name);
    for (let j = scope.length - 1; j >= 0; j--) {
      const e = scope[j];
      if (e.key === k) return { e, how: e.kind };
      if (e.kind === "collected" && pluralsOf(e.key).includes(k)) return { e, how: "collected" };
    }
    return null;
  };
  const say = (r) => (r.how === "item" ? `each of ${r.e.of}` : r.how === "collected" ? `every ${r.e.name} the loop wrote` : r.how === "known" ? "already in this run" : `from line ${r.e.n + 1}`);
  const from = (e) => (e.kind === "known" ? "already in this run" : `from line ${e.n + 1}`);

  src.forEach((s, k) => {
    // Leaving a loop: what was written inside it is collected, under the same name, one level out.
    scope = scope.flatMap((e) => (e.level <= s.level ? [e] : e.kind === "value" ? [{ ...e, kind: "collected", level: s.level }] : []));
    while (stack[stack.length - 1].level >= s.level) stack.pop();
    const into = stack[stack.length - 1].children;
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

    const g = s.level === 0 && GIVES.exec(s.text);
    if (g) {
      const name = unbrace(g[1]);
      const r = find(name);
      parts.push({ text: "Gives ", kind: "text" }, { text: name, kind: r ? "used" : "problem" });
      if (r) {
        saidGives = r.e.name;
        notes.push({ name, kind: "used", text: "what the routine gives" });
      } else problem(s.n, `Nothing above writes “${name}”.`);
      lines.push({ n: s.n, level: 0, kind: "gives", parts, notes });
      return;
    }

    const m = loopAt(k) && LOOP.exec(s.text);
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
    if (out && s.level === 0) gives = out;
    const stored = tidy(words.join(""));
    if (!stored) problem(s.n, "A line needs words as well as its value.");
    into.push({ kind: "step", line: s.text, words: stored, ...(out && { gives: out }) });
    lines.push({ n: s.n, level: s.level, kind: "step", parts, notes });
  });

  // A loop with nothing under it does nothing.
  const empty = (nodes) => nodes.forEach((x) => x.kind === "each" && (x.children.length ? empty(x.children) : problem(x.n, `Nothing is written under “${x.line}”: indent the lines it runs.`)));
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

export function printNotation(data, routineId, said = {}) {
  const out = [];
  const cannot = new Set();
  const walk = (seq, level) => {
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
          walk(sub.id, level + 1);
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
  walk(routineId, 0);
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
    const read = readNotation(text);
    if (nameKey(read.gives) !== nameKey(sigGives[0])) out.push(`Gives {${sigGives[0]}}`);
  }
  return { text: out.join("\n"), cannot: [...cannot] };
}

// ── writing lines into a routine ──

const stepKey = (words, out) => `s|${tidy(words)}|${nameKey(out ?? "")}`;
const eachKey = (item, list) => `e|${nameKey(item)}|${nameKey(list)}`;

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
  const reconcile = (seq, want) => {
    const items = readRoutine(d, seq)?.items ?? [];
    const eachOf = (i) => (isRef(i) ? readRoutine(d, i.ref) : undefined);
    const curKey = (i) => {
      if (isStep(i)) return stepKey(i.text, outOf(i));
      const sub = eachOf(i);
      return sub?.each && !sub.named ? eachKey(sub.each.item, sub.each.list) : `x|${i.id}`;
    };
    const wantKey = (w) => (w.kind === "each" ? eachKey(w.item, w.list) : stepKey(w.words, w.gives));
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
    // (What a Takes line names; none, it takes nothing: the first use of a name is then written at that step.)
    const takes = [...(read.takes ?? [])];
    if (r?.named && JSON.stringify(r.sig ?? null) !== JSON.stringify({ takes, gives })) run(routineId, { kind: "signature", takes, gives });
  } catch (e) {
    return { ok: false, data, reason: e.reason ?? "cannot" };
  }
  return { ok: true, data: d, said };
}
