// ---------------------------------------------------------------------------
// Goals: the phrasebook (docs/goals-design.md §14.4; roadmap Revision 57).
//
// Goals shows none of the routine's notation. Every value's name underneath
// (a type, maybe with a qualifier: "question · open") reads as a plain phrase
// ("the open questions"), and a step's words read with what was given filled
// in, or the phrase for what it will be. Pure.
// ---------------------------------------------------------------------------
import { nameKey, parseWords } from "../engine/values";
import { readTyped } from "./vocabulary";

/** Each type: how a sentence says it (`the`), in the plural (`plural`), as a bare noun for qualifiers (`noun`, `nouns`), and what choosing it means (`choosing`). */
const TYPES = {
  question: { the: "your question", plural: "your questions", noun: "question", nouns: "questions", choosing: "A question you want answered" },
  doubt: { the: "your doubt", plural: "your doubts", noun: "doubt", nouns: "doubts", choosing: "A reason it might be wrong" },
  hypothesis: { the: "your guess", plural: "your guesses", noun: "guess", nouns: "guesses", choosing: "What you expect, before you look" },
  source: { the: "the source", plural: "the sources", noun: "source", nouns: "sources", choosing: "Somewhere to find out: a video, a paper, a person" },
  finding: { the: "what you found", plural: "what you found", noun: "finding", nouns: "findings", choosing: "Something you found out" },
  example: { the: "your examples", plural: "your examples", noun: "example", nouns: "examples", choosing: "Something that has what you want" },
  quote: { the: "the quote", plural: "the quotes", noun: "quote", nouns: "quotes", choosing: "Someone’s exact words" },
  "experiment result": { the: "what your test showed", plural: "what your tests showed", noun: "test result", nouns: "test results", choosing: "What a small test showed" },
  data: { the: "what you counted", plural: "what you counted", noun: "tally", nouns: "tallies", choosing: "Something you counted or noted down" },
  claim: { the: "your claim", plural: "your claims", noun: "claim", nouns: "claims", choosing: "Something you’d say is true" },
  evidence: { the: "what backs it up", plural: "what backs it up", noun: "evidence", nouns: "evidence", choosing: "Something that backs it up" },
  counterpoint: { the: "what cuts against it", plural: "what cuts against it", noun: "counterpoint", nouns: "counterpoints", choosing: "Something that cuts against it" },
  assumption: { the: "what you’re taking for granted", plural: "what you’re taking for granted", noun: "assumption", nouns: "assumptions", choosing: "Something you’re taking for granted" },
  criterion: { the: "what matters", plural: "what matters", noun: "measure", nouns: "measures", choosing: "Something that matters in judging it" },
  option: { the: "the option", plural: "your options", noun: "option", nouns: "options", choosing: "One way you could go" },
  decision: { the: "your decision", plural: "your decisions", noun: "decision", nouns: "decisions", choosing: "What you chose, and why" },
  aim: { the: "your aim", plural: "your aims", noun: "aim", nouns: "aims", choosing: "What you set out to do" },
  audience: { the: "who it’s for", plural: "who it’s for", noun: "audience", nouns: "audiences", choosing: "Who it’s for" },
  outline: { the: "your outline", plural: "your outline", noun: "outline", nouns: "outlines", choosing: "The shape of it, before you make it" },
  draft: { the: "the latest draft", plural: "the drafts", noun: "draft", nouns: "drafts", choosing: "A version in progress" },
  picture: { the: "the picture", plural: "the pictures", noun: "picture", nouns: "pictures", choosing: "A picture, and where it is" },
  drawing: { the: "the sketch", plural: "the sketches", noun: "sketch", nouns: "sketches", choosing: "A sketch, and where it is" },
  piece: { the: "the finished piece", plural: "the finished pieces", noun: "piece", nouns: "pieces", choosing: "The finished thing" },
  feeling: { the: "how it felt", plural: "how it felt", noun: "feeling", nouns: "feelings", choosing: "How it felt" },
  strength: { the: "what’s working", plural: "what’s working", noun: "strength", nouns: "strengths", choosing: "Something that’s working" },
  "next step": { the: "the next step", plural: "the next steps", noun: "next step", nouns: "next steps", choosing: "Something to do next" },
};

/** Phrases of their own for a type with a qualifier: how a sentence says it, and what choosing it means. */
const PAIRS = {
  "question · sub": { the: "the smaller questions", choosing: "A smaller question" },
  "question · open": { the: "the open questions", choosing: "Something still unanswered" },
  "question · chase": { the: "the questions you’ll chase", choosing: "A question to chase now" },
  "question · kept": { the: "the questions left open", choosing: "A question left open on purpose" },
  "question · revised": { the: "the new question", choosing: "A better question to ask instead" },
  "question · crux": { the: "what would change your mind", choosing: "What would change your mind" },
  "question · this": { the: "this question", choosing: "The question at hand" },
  "counterpoint · big": { the: "the big problems", choosing: "A problem with the whole thing" },
  "counterpoint · small": { the: "the small things", choosing: "A small thing to fix" },
  "counterpoint · sub": { the: "the smaller fixes", choosing: "A smaller fix" },
  "counterpoint · this": { the: "this problem", choosing: "The problem at hand" },
  "criterion · done": { the: "what “done enough” means", choosing: "What “done enough” means" },
  "criterion · limit": { the: "your limits", choosing: "How much time or effort" },
  "criterion · expected": { the: "what this should leave you with", choosing: "What a step should leave you with" },
  "doubt · early": { the: "your early worries", choosing: "A worry from the start" },
  "doubt · method": { the: "what you’d do differently", choosing: "Something you’d do differently" },
  "strength · method": { the: "what worked in how you went about it", choosing: "Something that worked in how you went about it" },
  "aim · revised": { the: "what you’d do instead", choosing: "Something you’d rather aim for" },
  "option · one-way": { the: "the options that are hard to undo", choosing: "An option that’s hard to undo" },
  "claim · reconciled": { the: "how both could be true", choosing: "How both sides could be true" },
  "claim · revised": { the: "your revised claim", choosing: "A claim, made to survive the other side" },
  "assumption · load-bearing": { the: "what it all rests on", choosing: "Something everything rests on" },
};

/** A qualifier on its own: how it changes a type's noun. */
const QUALIFY = {
  sub: (t) => `the smaller ${t.nouns}`,
  open: (t) => `the open ${t.nouns}`,
  chase: (t) => `the ${t.nouns} to chase`,
  kept: (t) => `the ${t.nouns} kept`,
  revised: (t) => `the revised ${t.noun}`,
  crux: (t) => `the ${t.noun} that would change your mind`,
  reconciled: (t) => `the ${t.noun} both sides share`,
  shared: (t) => `the ${t.noun} you share`,
  done: (t) => `the ${t.noun} for “done enough”`,
  limit: (t) => `the ${t.noun} that sets your limits`,
  expected: (t) => `the ${t.noun} you expect`,
  early: (t) => `the early ${t.nouns}`,
  "load-bearing": (t) => `the ${t.nouns} everything rests on`,
  "one-way": (t) => `the ${t.nouns} that are hard to undo`,
  method: (t) => `the ${t.nouns} about how you work`,
  keep: (t) => `the ${t.nouns} to keep`,
  big: (t) => `the big ${t.nouns}`,
  small: (t) => `the small ${t.nouns}`,
  this: (t) => `this ${t.noun}`,
};

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * A value's name as a sentence says it: "your question", "the open questions". `form: "plural"` for a type alone in
 * the plural. A name outside the vocabulary reads as its own words.
 */
export function phrase(name, { form = "the" } = {}) {
  const r = readTyped(name);
  if (!r.type) return String(name ?? "").trim();
  const t = TYPES[r.type];
  if (r.qualifier === undefined) return form === "plural" ? t.plural : t.the;
  const pair = PAIRS[`${r.type} · ${r.qualifier}`];
  if (pair) return pair.the;
  const q = QUALIFY[r.qualifier];
  return q ? q(t) : `${t.the} (${r.qualifier})`;
}

/** What choosing it means, as a line: "Something that cuts against it". */
export function choosing(name) {
  const r = readTyped(name);
  if (!r.type) return capital(String(name ?? "").trim());
  if (r.qualifier === undefined) return TYPES[r.type].choosing;
  const pair = PAIRS[`${r.type} · ${r.qualifier}`];
  return pair ? pair.choosing : capital(phrase(name));
}

const quoted = (items) => {
  const q = items.map((x) => `“${x}”`);
  return q.length <= 1 ? (q[0] ?? "") : `${q.slice(0, -1).join(", ")} and ${q[q.length - 1]}`;
};
const valueOf = (values, name) => {
  if (!values) return undefined;
  const key = nameKey(name);
  for (const [k, v] of Object.entries(values)) if (nameKey(k) === key) return Array.isArray(v) ? v.filter((x) => String(x).trim()) : [String(v)];
  return undefined;
};

/**
 * A step's words for the screen, in parts: plain text; a value given (`value`, its words quoted); or, before one is
 * given, its phrase (`phrase`). `values`: name → its items (or words).
 */
export function stepParts(words, values = {}) {
  return parseWords(String(words ?? "")).map((p) => {
    if (p.kind !== "name") return { kind: "text", text: p.text };
    const items = valueOf(values, p.name);
    return items?.length ? { kind: "value", name: p.name, text: quoted(items) } : { kind: "phrase", name: p.name, text: phrase(p.name) };
  });
}

/** A step's words as one line, with no braces. */
export const stepText = (words, values = {}) => stepParts(words, values).map((p) => p.text).join("");

/** A value as a chip says it: its phrase without "your" or "the" ("open questions", "finished piece", "photos"). */
export const chipLabel = (name) => phrase(name).replace(/^(your|the) /, "");
