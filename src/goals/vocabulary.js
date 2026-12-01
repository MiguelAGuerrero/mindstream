// ---------------------------------------------------------------------------
// Goals: the vocabulary of types (docs/goals-design.md §3, docs/goals-starter-library.md §3; roadmap Revision 50).
//
// A value's name is its type, chosen from this list, so a step's output is
// chosen rather than named, and values match by type because the engine matches
// them by name. Where a routine needs two of one type apart, a qualifier from
// the list follows the type: "question · open". Pure: no Vue, no store.
// ---------------------------------------------------------------------------
import { nameKey } from "../engine/values";

/** The families, in the order the picker shows them, each with its types. */
export const FAMILIES = Object.freeze([
  { id: "ask", label: "Ask", types: ["question", "doubt", "hypothesis"] },
  { id: "find", label: "Find", types: ["source", "example", "finding", "quote", "experiment result", "data"] },
  { id: "argue", label: "Argue", types: ["claim", "evidence", "counterpoint", "assumption"] },
  { id: "decide", label: "Decide", types: ["criterion", "option", "decision"] },
  { id: "make", label: "Make", types: ["aim", "audience", "outline", "draft", "picture", "drawing", "piece"] },
  { id: "notice", label: "Notice", types: ["feeling", "strength", "next step"] },
]);

/** What each type is, in a line (shown beside it when choosing). */
export const MEANINGS = Object.freeze({
  question: "Something you want to know",
  doubt: "A reason something might be wrong",
  hypothesis: "What you expect to be true, before checking",
  source: "Where something can be found out: a video, a paper, a person",
  example: "Something that has what you want: a song, a site, a garden you’ve seen",
  finding: "What a source or an observation showed",
  quote: "Exact words from a source",
  "experiment result": "What a test you set up showed",
  data: "Observations collected in a structured way: a table, a tally",
  claim: "Something you say is true, and how sure you are",
  evidence: "What backs a claim up",
  counterpoint: "What cuts against a claim, or where something falls short",
  assumption: "Something taken as true without checking",
  criterion: "What a choice or a judgement is measured against",
  option: "One possible choice",
  decision: "What was chosen, and why",
  aim: "What a goal sets out to do",
  audience: "Who it’s for",
  outline: "The shape of a piece before it is made",
  draft: "A piece in progress",
  picture: "An image, described, with a link",
  drawing: "A sketch or diagram, described, with a link",
  piece: "The finished thing: a document, a site, a song",
  feeling: "How something felt, or struck you",
  strength: "What is working, and worth keeping",
  "next step": "Something to do next",
});

/** Qualifiers that may follow a type ("question · open"). Chosen, never typed: a typed one breaks matching by name. */
export const QUALIFIERS = Object.freeze([
  "sub", "open", "chase", "kept", "this", "revised", "crux", "reconciled", "shared",
  "done", "limit", "expected", "early", "load-bearing", "one-way", "method", "keep", "big", "small",
]);

/** How sure a claim is: chosen from this list, as part of its words (free words for sureness read very differently). */
export const SURENESS = Object.freeze(["a hunch", "leaning", "pretty sure", "near certain"]);

export const SEPARATOR = " · ";

const TYPES = FAMILIES.flatMap((f) => f.types);
const byKey = new Map(TYPES.map((t) => [nameKey(t), t]));
const qualifierByKey = new Map(QUALIFIERS.map((q) => [nameKey(q), q]));

/** Every type, in the families' order. */
export const allTypes = () => [...TYPES];

/** The family a type belongs to, or undefined for a word that is not a type. */
export function familyOf(type) {
  const t = byKey.get(nameKey(String(type ?? "")));
  return t ? FAMILIES.find((f) => f.types.includes(t)) : undefined;
}

/** "question" and "open" → "question · open"; the type alone without a qualifier. Undefined for a type or qualifier not in the lists. */
export function typedName(type, qualifier) {
  const t = byKey.get(nameKey(String(type ?? "")));
  if (!t) return undefined;
  if (qualifier === undefined || qualifier === null || qualifier === "") return t;
  const q = qualifierByKey.get(nameKey(String(qualifier)));
  return q ? `${t}${SEPARATOR}${q}` : undefined;
}

/**
 * A value's name read against the vocabulary: its type, its qualifier, and whether both are in the lists
 * (`known`). A name outside the vocabulary (an older routine's own word) reads as `{ type: undefined, known: false }`.
 */
export function readTyped(name) {
  const words = String(name ?? "").trim();
  const at = words.indexOf("·");
  const head = (at < 0 ? words : words.slice(0, at)).trim();
  const tail = at < 0 ? undefined : words.slice(at + 1).trim();
  const type = byKey.get(nameKey(head));
  if (!type) return { type: undefined, qualifier: undefined, known: false };
  if (tail === undefined) return { type, qualifier: undefined, known: true };
  const qualifier = qualifierByKey.get(nameKey(tail));
  return { type, qualifier: qualifier ?? tail, known: !!qualifier };
}

/** True when a value's name is in the vocabulary: a type, or a type and a qualifier from the lists. */
export const isTyped = (name) => readTyped(name).known;

/** A claim's words with how sure it is: "Training advice matches the guidelines (pretty sure)". Unknown sureness: the words as they are. */
export function withSureness(words, sureness) {
  const s = SURENESS.find((x) => nameKey(x) === nameKey(String(sureness ?? "")));
  const w = String(words ?? "").trim();
  return s && w ? `${w} (${s})` : w;
}
