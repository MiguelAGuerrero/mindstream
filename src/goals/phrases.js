// ---------------------------------------------------------------------------
// Goals: the phrasebook (docs/goals-design.md §14.4; roadmap Revision 57).
//
// Goals shows none of the routine's notation. Every value's name underneath
// (a type, maybe with a qualifier: "question · open") reads as a plain phrase
// ("the open questions"), and a step's words read with what was given filled
// in, or the phrase for what it will be. The phrases are in the person's own
// voice ("my question", "what I found"; roadmap Revision 74). Pure.
// ---------------------------------------------------------------------------
import { nameKey, parseWords } from "../engine/values";
import { readTyped } from "./vocabulary";

/** Each type: how a sentence says it (`the`), in the plural (`plural`), as a bare noun for qualifiers (`noun`, `nouns`), and what choosing it means (`choosing`). */
const TYPES = {
  question: { the: "my question", plural: "my questions", noun: "question", nouns: "questions", choosing: "A question I want answered" },
  doubt: { the: "my doubt", plural: "my doubts", noun: "doubt", nouns: "doubts", choosing: "A reason it might be wrong" },
  hypothesis: { the: "my guess", plural: "my guesses", noun: "guess", nouns: "guesses", choosing: "What I expect, before I look" },
  source: { the: "the source", plural: "the sources", noun: "source", nouns: "sources", choosing: "Somewhere to find out: a video, a paper, a person" },
  finding: { the: "what I found", plural: "what I found", noun: "finding", nouns: "findings", choosing: "Something I found out" },
  example: { the: "my examples", plural: "my examples", noun: "example", nouns: "examples", choosing: "Something that has what I want" },
  quote: { the: "the quote", plural: "the quotes", noun: "quote", nouns: "quotes", choosing: "Someone’s exact words" },
  "experiment result": { the: "what my test showed", plural: "what my tests showed", noun: "test result", nouns: "test results", choosing: "What a small test showed" },
  data: { the: "what I counted", plural: "what I counted", noun: "tally", nouns: "tallies", choosing: "Something I counted or noted down" },
  claim: { the: "my claim", plural: "my claims", noun: "claim", nouns: "claims", choosing: "Something I’d say is true" },
  evidence: { the: "what backs it up", plural: "what backs it up", noun: "evidence", nouns: "evidence", choosing: "Something that backs it up" },
  counterpoint: { the: "what cuts against it", plural: "what cuts against it", noun: "counterpoint", nouns: "counterpoints", choosing: "Something that cuts against it" },
  assumption: { the: "what I’m taking for granted", plural: "what I’m taking for granted", noun: "assumption", nouns: "assumptions", choosing: "Something I’m taking for granted" },
  criterion: { the: "what matters", plural: "what matters", noun: "measure", nouns: "measures", choosing: "Something that matters in judging it" },
  option: { the: "the option", plural: "my options", noun: "option", nouns: "options", choosing: "One way I could go" },
  decision: { the: "my decision", plural: "my decisions", noun: "decision", nouns: "decisions", choosing: "What I chose, and why" },
  aim: { the: "my aim", plural: "my aims", noun: "aim", nouns: "aims", choosing: "What I set out to do" },
  audience: { the: "who it’s for", plural: "who it’s for", noun: "audience", nouns: "audiences", choosing: "Who it’s for" },
  outline: { the: "my outline", plural: "my outline", noun: "outline", nouns: "outlines", choosing: "The shape of it, before I make it" },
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
  // The general routine's own values (Revisions 94 to 96).
  "next step · sub": { the: "my plan", choosing: "A step of my plan" },
  "aim · sub": { the: "the parts to work out on their own", choosing: "A part to work out on its own" },
  "finding · sub": { the: "what those came to", choosing: "What a part came to" },
  "finding · early": { the: "what the questions came to", choosing: "What a question came to" },
  "counterpoint · open": { the: "what still falls short", choosing: "Something that still falls short" },
  "question · open": { the: "the open questions", choosing: "Something still unanswered" },
  "question · chase": { the: "the questions to chase", choosing: "A question to chase now" },
  "question · kept": { the: "the questions left open", choosing: "A question left open on purpose" },
  "question · revised": { the: "the new question", choosing: "A better question to ask instead" },
  "question · crux": { the: "what would change my mind", choosing: "What would change my mind" },
  "question · this": { the: "this question", choosing: "The question at hand" },
  "counterpoint · big": { the: "the big problems", choosing: "A problem with the whole thing" },
  "counterpoint · small": { the: "the small things", choosing: "A small thing to fix" },
  "counterpoint · sub": { the: "the smaller fixes", choosing: "A smaller fix" },
  "counterpoint · this": { the: "this problem", choosing: "The problem at hand" },
  "criterion · done": { the: "what “done enough” means", choosing: "What “done enough” means" },
  "criterion · limit": { the: "my limits", choosing: "How much time or effort" },
  "criterion · expected": { the: "what this should leave me with", choosing: "What a step should leave me with" },
  "doubt · early": { the: "my early worries", choosing: "A worry from the start" },
  "doubt · method": { the: "what I’d do differently", choosing: "Something I’d do differently" },
  "strength · method": { the: "what worked in how I went about it", choosing: "Something that worked in how I went about it" },
  "aim · revised": { the: "what I’d do instead", choosing: "Something I’d rather aim for" },
  "option · one-way": { the: "the options that are hard to undo", choosing: "An option that’s hard to undo" },
  "claim · reconciled": { the: "how both could be true", choosing: "How both sides could be true" },
  "claim · revised": { the: "my revised claim", choosing: "A claim, made to survive the other side" },
  "assumption · load-bearing": { the: "what it all rests on", choosing: "Something everything rests on" },
};

/** A qualifier on its own: how it changes a type's noun. */
const QUALIFY = {
  sub: (t) => `the smaller ${t.nouns}`,
  open: (t) => `the open ${t.nouns}`,
  chase: (t) => `the ${t.nouns} to chase`,
  kept: (t) => `the ${t.nouns} kept`,
  revised: (t) => `the revised ${t.noun}`,
  crux: (t) => `the ${t.noun} that would change my mind`,
  reconciled: (t) => `the ${t.noun} both sides share`,
  shared: (t) => `the ${t.noun} I share`,
  done: (t) => `the ${t.noun} for “done enough”`,
  limit: (t) => `the ${t.noun} that sets my limits`,
  expected: (t) => `the ${t.noun} I expect`,
  early: (t) => `the early ${t.nouns}`,
  "load-bearing": (t) => `the ${t.nouns} everything rests on`,
  "one-way": (t) => `the ${t.nouns} that are hard to undo`,
  method: (t) => `the ${t.nouns} about how I work`,
  keep: (t) => `the ${t.nouns} to keep`,
  big: (t) => `the big ${t.nouns}`,
  small: (t) => `the small ${t.nouns}`,
  this: (t) => `this ${t.noun}`,
};

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * A value's name as a sentence says it: "my question", "the open questions". `form: "plural"` for a type alone in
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
  let before = "";
  return parseWords(String(words ?? "")).map((p) => {
    if (p.kind !== "name") {
      before = p.text;
      return { kind: "text", text: p.text };
    }
    const items = valueOf(values, p.name);
    // A phrase that opens a sentence takes a capital ("My aim is for…"): a stem may begin with what it reads back.
    const opens = /(^|[.!?…]\s+)$/.test(before);
    before = " ";
    return items?.length ? { kind: "value", name: p.name, text: quoted(items) } : { kind: "phrase", name: p.name, text: opens ? capital(phrase(p.name)) : phrase(p.name) };
  });
}

/** A step's words as one line, with no braces. */
export const stepText = (words, values = {}) => stepParts(words, values).map((p) => p.text).join("");

/** A value as a chip says it: its phrase without "my" or "the" ("open questions", "finished piece", "photos"). */
export const chipLabel = (name) => phrase(name).replace(/^(my|the) /, "");
