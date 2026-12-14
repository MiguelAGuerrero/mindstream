/**
 * A step's verb and the routines that do it (roadmap Revision 120, Miguel). "Skim the chapter" and "Skim the page" share
 * the verb "skim": a kept routine whose words start with it ("Skim a text"), or a "To skim a {text}:" block written
 * inside any routine (Revision 118's `local` routines), does it, and is offered at either step, handed what follows the
 * verb. Offered, never run by itself: the step can always be answered as it stands (Revision 88).
 *
 * By rule, no agent (scope rule "No AI agent in this horizon"): the verb is a step's first word (after one leading
 * adverb, "Quickly skim…"), or, when no routine does that, the first later word one does ("Before class, skim the
 * chapter"), matched with its simple forms (skim, skims, skimming, skimmed). Pure: (data, words) → answers.
 */
import { callersOf, callIO, isRef, isStep, isWait, readRoutine } from './run';
import { Data, Id } from './types';

/** First words that are not a verb: an article, a pronoun, a "For every …" or "To …" line. */
const NOT_VERBS = new Set(['a', 'an', 'the', 'my', 'your', 'our', 'their', 'its', 'this', 'that', 'these', 'those', 'i', 'we', 'it', 'to', 'for', 'if', 'when', 'then', 'and', 'or']);

/** Verbs that end in -ly, never taken for an adverb. */
const LY_VERBS = new Set(['apply', 'reply', 'supply', 'imply', 'comply', 'multiply', 'rely', 'ally', 'rally', 'tally', 'bully', 'sully', 'fly', 'belly']);
const WORD = /[A-Za-z][A-Za-z'-]*/y;
/** Words before which a word is a thing, not a verb ("make a list", "the skim"). */
const DETERMINERS = new Set(['a', 'an', 'the', 'my', 'your', 'our', 'their', 'its', 'his', 'her', 'this', 'that', 'these', 'those', 'each', 'every', 'some', 'any', 'no']);

/** The words of `s` with where each stands; words inside a value (`{…}`) or quotes are left out. */
function wordsIn(s: string): { start: number; end: number; word: string }[] {
  const masked = s.replace(/\{[^{}]*\}|"[^"]*"|“[^”]*”/g, (m) => ' '.repeat(m.length));
  const out: { start: number; end: number; word: string }[] = [];
  const re = /[A-Za-z][A-Za-z'-]*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(masked))) out.push({ start: m.index, end: m.index + m[0].length, word: m[0].toLowerCase() });
  return out;
}

/**
 * Where a step's verb stands in its words: its first word, or (Revision 120's follow-up) the word after one leading
 * adverb ("Quickly skim the chapter"); `verb` lower case. None when the words open on a value (`{chapter}`), an
 * article, a pronoun or nothing, or are an adverb alone.
 *
 * With `names` (the routines' words that could do it), a verb anywhere in the step (Revision 120's follow-up, Miguel:
 * "matching a verb anywhere in the step"): the first word while a routine does it; else the first later word a routine
 * does, not inside a value or quotes and not straight after "a", "the", "my" and the like (a thing: "make a list").
 * With none of them done by a routine, the first word as before.
 */
export function verbSpan(words: unknown, names?: readonly string[]): { start: number; end: number; verb: string } | undefined {
  const s = typeof words === 'string' ? words : '';
  const wordAt = (from: number) => {
    let i = from;
    while (i < s.length && /\s/.test(s[i])) i++;
    WORD.lastIndex = i;
    const m = WORD.exec(s);
    return m ? { start: i, end: i + m[0].length, word: m[0].toLowerCase() } : undefined;
  };
  let w = wordAt(0);
  if (w && w.word.length > 3 && w.word.endsWith('ly') && !LY_VERBS.has(w.word)) w = wordAt(w.end);
  const first = w && !NOT_VERBS.has(w.word) ? { start: w.start, end: w.end, verb: w.word } : undefined;
  if (!names?.length) return first;
  const verbs = names.map((n) => verbSpan(n)?.verb).filter((v): v is string => !!v);
  const done = (v: string) => verbs.some((x) => sameVerb(v, x));
  if (first && done(first.verb)) return first;
  const all = wordsIn(s);
  for (let k = 0; k < all.length; k++) {
    const x = all[k];
    if (first && x.start <= first.start) continue;
    if (NOT_VERBS.has(x.word) || (k > 0 && DETERMINERS.has(all[k - 1].word))) continue;
    if (done(x.word)) return { start: x.start, end: x.end, verb: x.word };
  }
  return first;
}

/** A step's verb (verbSpan), lower case; none when it has none. */
export function verbOf(words: unknown, names?: readonly string[]): string | undefined {
  return verbSpan(words, names)?.verb;
}

const VOWEL = /[aeiou]/;
/** The plain forms a word can be of: itself, and with -s, -es, -ies, -ing or -ed taken off (a doubled last letter undone). */
function basesOf(w: string): Set<string> {
  const out = new Set([w]);
  const add = (b: string) => {
    if (b.length >= 2) out.add(b);
  };
  const undouble = (b: string) => {
    add(b);
    add(`${b}e`);
    if (b.length >= 3 && b.at(-1) === b.at(-2) && !VOWEL.test(b.at(-1)!)) add(b.slice(0, -1));
  };
  if (w.endsWith('ies')) add(`${w.slice(0, -3)}y`);
  else if (w.endsWith('es')) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
  } else if (w.endsWith('s') && !w.endsWith('ss')) add(w.slice(0, -1));
  if (w.endsWith('ing')) undouble(w.slice(0, -3));
  if (w.endsWith('ied')) add(`${w.slice(0, -3)}y`);
  else if (w.endsWith('ed')) undouble(w.slice(0, -2));
  return out;
}
/** Two words are the same verb when a plain form of one is a plain form of the other ("skimming" and "skim"). */
export function sameVerb(a: string, b: string): boolean {
  const x = basesOf(a.toLowerCase());
  for (const y of basesOf(b.toLowerCase())) if (x.has(y)) return true;
  return false;
}

/** Whether a routine of the name `name` does the verb of a step of the words `words` (the same verb first). */
export function doesVerb(words: unknown, name: unknown): boolean {
  const a = verbOf(words, typeof name === 'string' ? [name] : undefined);
  const b = verbOf(name);
  return !!a && !!b && sameVerb(a, b);
}

/**
 * What a step hands the routine that does its verb: the words after the verb as typed ("the chapter"), or a value by its
 * name when they hold one ("the {chapter}": the value, so each round of a For every hands its own). None when the verb
 * is all there is. With `names`, the verb is found as verbSpan finds it among them (anywhere in the step).
 */
export function handedOf(words: unknown, names?: readonly string[]): { typed: string } | { name: string } | undefined {
  const s = typeof words === 'string' ? words : '';
  const at = verbSpan(s, names);
  const rest = (at ? s.slice(at.end) : '').replace(/\s+/g, ' ').replace(/[.!?;:]+$/, '').trim();
  if (!rest) return undefined;
  const value = /\{\s*([^{}]*?)\s*\}/.exec(rest);
  if (value && value[1]) return { name: value[1] };
  return { typed: rest };
}

/** A routine that does a step's verb, as offered at it. */
export interface Doer {
  id: Id;
  /** Its name ("Skim a text"). */
  words: string;
  /** What it asks for (the first is what the step hands it). */
  takes: string[];
  gives: string[];
  /** A "To …:" block written inside a routine, rather than a kept routine of its own. */
  local: boolean;
  /** For a block: the routine it was written in, by its words. */
  from?: string;
  /** Its steps, in words, in order. */
  steps: string[];
  /** How many routines run it already. */
  uses: number;
}

/** A row in words: a step's, a call's routine's, a wait's. */
function rowWords(data: Data, item: unknown): string {
  if (isRef(item as never)) return readRoutine(data, (item as { ref: Id }).ref)?.words ?? '';
  if (isWait(item as never)) return String((item as { wait?: unknown }).wait ?? '');
  if (isStep(item as never)) return String((item as { text?: unknown }).text ?? '');
  return '';
}

/**
 * The routines that do the verb of `words`: the person's kept routines (named, not removed, not a goal's own copy, not
 * a task) and the "To …:" blocks written inside any routine (kept while anything could use them, even after the routine
 * they were written in is removed), whose words start with the same verb and that have steps. `except` are left out
 * (the routine being worked, which would run itself). Most used first, then by their words.
 */
export function doersOf(data: Data, words: unknown, except: Id[] = []): Doer[] {
  const found = candidatesOf(data, except);
  const verb = verbOf(words, found.map((c) => c.words));
  if (!verb) return [];
  const out: Doer[] = [];
  for (const { id, from } of found) {
    const r = readRoutine(data, id)!;
    const raw = data.routines[id];
    const local = raw.local === true;
    const own = verbOf(r.words);
    if (!own || !sameVerb(verb, own)) continue;
    const io = callIO(data, id);
    out.push({ id, words: r.words, takes: io.asks, gives: io.gives, local, ...(from !== undefined && { from }), steps: r.items.map((i) => rowWords(data, i)).filter(Boolean), uses: callersOf(data, id).length });
  }
  return out.sort((a, b) => b.uses - a.uses || a.words.localeCompare(b.words) || (a.id < b.id ? -1 : 1));
}

/** The routines that could do a verb (doersOf's sources), with where a block was written. */
function candidatesOf(data: Data, except: Id[]): { id: Id; words: string; from?: string }[] {
  const skip = new Set(except);
  const out: { id: Id; words: string; from?: string }[] = [];
  for (const id of Object.keys(data.routines ?? {})) {
    if (skip.has(id)) continue;
    const r = readRoutine(data, id);
    const raw = data.routines[id];
    if (!r || !raw || !r.named || r.removedAt || raw.task) continue;
    const local = raw.local === true;
    let from: string | undefined;
    if (local) {
      // (A block written in a goal's own copy of a method is that copy's: the goal keeps it.)
      const owner = typeof raw.ownedBy === 'string' ? data.routines[raw.ownedBy] : undefined;
      if (!owner || (typeof owner.ownedBy === 'string' && owner.local !== true)) continue;
      from = owner.words;
    } else if (raw.ownedBy !== undefined) continue;
    if (!r.items.length) continue;
    out.push({ id, words: r.words, ...(from !== undefined && { from }) });
  }
  return out;
}
