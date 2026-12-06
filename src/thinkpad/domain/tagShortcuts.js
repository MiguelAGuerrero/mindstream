// ---------------------------------------------------------------------------
// Tag shortcuts (roadmap Revision 29: "a shortcut declared per tag").
// Each tag (question / expand / converge) may have one workflow as its
// shortcut. ThinkPad keeps its own copy, a label and the steps as content, so
// it never reads the library; a newer declaration replaces the older one.
// Since Revision 79 a tag with a shortcut is a move: choosing it on a passage
// opens the thread with the routine written in (this reverses decision 22).
// ---------------------------------------------------------------------------
import { ANNOTATION_TAG_LIST, ANNOTATION_TAG_DISPLAY } from "../moves";
import { cleanSteps } from "../../handoff/steps.js";

/**
 * A step of a breakdown: its words, what it gives, and what it takes (`G`: what the step it breaks down works on;
 * a number: an earlier step of the same breakdown).
 */
const G = "given";
const sub = (prompt, gives, takes = [G], more = {}) => ({ prompt, gives, takes, ...more });
/** In a breakdown of a choice: the step that makes the same choice, from the same things. */
const pick = (prompt, gives, takes) => sub(prompt, gives, takes, { optionsFrom: "caller" });

/**
 * The moves ThinkPad ships with (Revision 79): a tag and the routine it runs. A tag with no routine is not a move
 * and is not offered. Doubt's steps follow an independent review of the first draft (a rival with content, not a
 * negation; a weighing; three outcomes, chosen; a result shaped like the passage). No step is optional: where
 * nothing stands against the claim, the step says so and the verdict records it. A person's own declaration replaces them.
 *
 * Every step is an abstraction with the practice behind it written out (Miguel, 2026-12-05: "the procedure itself
 * should encode that methodology", and "if it can't recursively break down ... there's a problem"). A step is
 * answered as it stands when the practice is already in hand; its `how` is that practice as steps of its own, there
 * to drill into when the guidance is wanted, and never required. A `how` ends on what its step gives, by the same
 * name, so either way the routine goes on from the same thing.
 */
export const SHIPPED_MOVES = Object.freeze({
  question: {
    label: "Doubt",
    when: "A claim you are not sure holds",
    steps: [
      { prompt: "Say its one claim in a plain sentence", gives: "The claim", takes: ["given"], how: [
        sub("List what the passage asserts, one to a line", "The assertions"),
        sub("Name the assertion the others are there to support", "The main assertion", [0], { optionsFrom: 0 }),
        sub("Write it as one plain sentence, with no hedges", "The claim", [1]),
      ] },
      { prompt: "Say what would be true instead if the claim were wrong", gives: "The rival", takes: [0], how: [
        sub("List the ways the claim could be wrong, one to a line", "The ways it fails"),
        sub("Name the way most likely to be so", "The likeliest failure", [0], { optionsFrom: 0 }),
        sub("Say what would be true in its place, as a claim of its own", "The rival", [1]),
      ] },
      { prompt: "Make the best case for the rival, as someone who holds it would", gives: "The case against", takes: [0, 1], how: [
        sub("Name who would hold the rival, and what they have seen that the claim's holder has not", "Its holder"),
        sub("List the reasons they would give, strongest first", "Their reasons", [0]),
        sub("Write those reasons as their case, in their voice", "The case against", [1]),
      ] },
      { prompt: "Say what in that case the claim cannot answer, or that it answers all of it", gives: "What stands against it", takes: [0, 2], how: [
        sub("List the points the case makes, one to a line", "The points"),
        sub("Say how the claim answers each point, or that it cannot", "The answers", [0]),
        sub("Keep the points left unanswered, or say that none is", "What stands against it", [1]),
      ] },
      { prompt: "Decide what that does to the claim", gives: "The verdict", takes: [0, 3], expects: "decide", options: ["It holds", "It needs narrowing", "It falls"], how: [
        sub("Say what the claim would have to give up to meet what stands against it", "What it gives up"),
        sub("Say what is left of the claim without that", "What is left", [0]),
        pick("Decide what that does to the claim", "The verdict", [1]),
      ] },
      { prompt: "Rewrite the passage to say that", gives: "The passage, rewritten", takes: ["given", 3, 4], how: [
        sub("Mark what in the passage the verdict changes", "What changes"),
        sub("Write each changed part anew", "The new parts", [0]),
        sub("Write the whole passage with the new parts in place", "The passage, rewritten", [G, 1]),
      ] },
    ],
  },
});

/**
 * The moves that run a routine without tagging the passage (Revision 79, Miguel, 2026-12-04: "start building from
 * the 4 routines that fit a thread"). Each is a pipe: every step takes what is named and gives something different,
 * and the last step's output is the result. A choice is made from a list written at an earlier step (`optionsFrom`),
 * so no option leads to nothing: whatever is chosen is what the next step works on.
 *
 * Revision 87 (Miguel, 2026-12-05): a step makes its output in the form what reads it needs, so no later step
 * repairs it. Find the question lists its questions as how, why, what or which questions from the start; the step
 * that rewrote the chosen one so a yes or a no could not answer it is gone.
 */
export const SHIPPED_ROUTINES = Object.freeze([
  {
    id: "find-question",
    label: "Find the question",
    when: "A passage that circles something without asking it",
    steps: [
      { prompt: "List every question the passage raises, each beginning with how, why, what or which, one to a line, answering none", gives: "The questions", takes: ["given"], how: [
        sub("Name the parts of the passage: what it claims, what it assumes, what it leaves out, one to a line", "The parts"),
        sub("Say what is not known about each part", "The unknowns", [0]),
        sub("Write each unknown as a question beginning with how, why, what or which, one to a line", "The questions", [1]),
      ] },
      { prompt: "Name the one whose answer the passage most depends on", gives: "The key question", takes: ["given", 0], optionsFrom: 0, how: [
        sub("Say for each question what else its answer would settle", "What each settles"),
        pick("Name the one whose answer settles the most", "The key question", [0]),
      ] },
      { prompt: "Say what its answer will be used for", gives: "The use", takes: ["given", 1], how: [
        sub("Say what would be done differently once the question is answered", "What would change"),
        sub("Name the decision or the piece of work that change belongs to", "The use", [0]),
      ] },
      { prompt: "Narrow it to what can be started on this week, keeping that use", gives: "The question", takes: [1, 2], how: [
        sub("Name the part of the question that the use most needs", "The needed part"),
        sub("Say what of that part could be found out this week", "What is in reach", [0]),
        sub("Write the question again, asking only that", "The question", [1]),
      ] },
    ],
  },
  {
    id: "decide",
    label: "Decide",
    when: "A choice you keep putting off",
    steps: [
      { prompt: "State the decision to be made", gives: "The decision", takes: ["given"], how: [
        sub("Say what has to be different once this is decided", "What must change"),
        sub("Write that as a choice between ways of getting there", "The decision", [0]),
      ] },
      { prompt: "List the options, one to a line, with doing nothing as one of them", gives: "The options", takes: [0], how: [
        sub("List the ways already in mind, one to a line", "The ways in mind"),
        sub("Add the ways someone else would take, and doing nothing, one to a line", "The options", [0]),
      ] },
      { prompt: "Write the strongest argument for every option", gives: "The cases", takes: [1], how: [
        sub("Say what each option is best at, one option to a line", "What each is best at"),
        sub("Write that as an argument for each, as its advocate would", "The cases", [0]),
      ] },
      { prompt: "Say where each case is weakest beside the others", gives: "Where each loses", takes: [2], how: [
        sub("Say what each case leaves out that another case covers", "The gaps"),
        sub("Name the worst gap of each option", "Where each loses", [0]),
      ] },
      { prompt: "Name the option whose case survives best", gives: "The leading option", takes: [2, 3], optionsFrom: 1, how: [
        sub("Say which of the losses could be lived with and which could not", "What can be lived with"),
        pick("Name the option whose losses can all be lived with", "The leading option", [0]),
      ] },
      { prompt: "Name the condition that would reverse it, and when to look", gives: "What would reverse it", takes: [4, 3], how: [
        sub("List what the leading option counts on staying true, one to a line", "What it counts on"),
        sub("Name the one most likely to change", "The likeliest change", [0], { optionsFrom: 0 }),
        sub("Write it as a condition to watch for, with when to look", "What would reverse it", [1]),
      ] },
      { prompt: "Name the first act it requires", gives: "The first act", takes: [4], how: [
        sub("List what has to happen for it to be under way, one to a line", "What it takes"),
        sub("Name the one that can be done first, in one sitting", "The first act", [0], { optionsFrom: 0 }),
      ] },
      { prompt: "Decide whether to commit to it", gives: "The commitment", takes: [4, 5], expects: "decide", options: ["Commit", "Not yet"], how: [
        sub("Say what is still missing before committing, or that nothing is", "What is missing"),
        pick("Decide whether to commit to it", "The commitment", [0]),
      ] },
      { prompt: "Write the decision: the option, why it beat the rest, its first act, what would reverse it, and whether it is committed", gives: "The decision, written", takes: [4, 6, 5, 7], how: [
        sub("Put the option, its reason, its first act and what would reverse it in the order a reader needs", "The order"),
        sub("Write it out in that order, in full sentences", "The decision, written", [0]),
      ] },
    ],
  },
  {
    id: "weigh",
    label: "Weigh options",
    when: "Several options and no way to tell them apart",
    steps: [
      { prompt: "List what a good option must do, most important first", gives: "The criteria", takes: ["given"], how: [
        sub("Say what the choice is for", "Its purpose"),
        sub("List what an option must do to serve that, one to a line", "What it must do", [0]),
        sub("Order them, most important first", "The criteria", [1]),
      ] },
      { prompt: "List every option that could do that, one to a line, without judging any", gives: "The options", takes: ["given", 0], how: [
        sub("List the options already in mind, one to a line", "The options in mind"),
        sub("Add every other way of doing what the criteria ask, one to a line", "The options", [0]),
      ] },
      { prompt: "Score every option against every criterion, quickly", gives: "The scores", takes: [1, 0], how: [
        sub("Say how each option does on every criterion, one option to a line", "The readings"),
        sub("Turn each reading into a score: good, fair or poor", "The scores", [0]),
      ] },
      { prompt: "Name the two that score best on what matters most, one to a line", gives: "The contenders", takes: [2], how: [
        sub("Order the options by their score on the first criterion, one to a line", "The order"),
        sub("Keep the top two, one to a line", "The contenders", [0]),
      ] },
      { prompt: "Say how each contender fares if its worst case happens", gives: "The worst cases", takes: [3], how: [
        sub("Name the worst that could happen with each contender", "The worst that could happen"),
        sub("Say what each would cost if it did", "The worst cases", [0]),
      ] },
      { prompt: "Say what new fact would reverse their order", gives: "What would reverse it", takes: [3, 4], how: [
        sub("Say what puts the leader ahead", "The lead"),
        sub("Name the fact that, if found, would take that lead away", "What would reverse it", [0]),
      ] },
      { prompt: "Choose the one to trial", gives: "The one to trial", takes: [3, 4], optionsFrom: 3, how: [
        sub("Say which contender's worst case could be lived with", "What can be lived with"),
        pick("Choose the one to trial", "The one to trial", [0]),
      ] },
      { prompt: "Write the trial: the option to try, and the other as the fallback", gives: "The trial", takes: [6, 3, 5], how: [
        sub("Say what trying it would look like, and how long it runs", "The trial run"),
        sub("Write the trial: the option, how it runs, and the other as the fallback", "The trial", [G, 0]),
      ] },
    ],
  },
]);

const shippedRoutines = () => SHIPPED_ROUTINES.map((r) => ({ ...r, steps: cleanSteps(r.steps) }));

/** The steps a move writes into a thread: a tag's routine (the person's, else the shipped one), or a shipped routine. */
export function moveSteps(map, id) {
  if ((map ?? {})[id]) return map[id].steps;
  return shippedRoutines().find((r) => r.id === id)?.steps ?? [];
}

/** The person's declarations over the shipped moves. */
export function withShippedMoves(map) {
  return { ...normalizeTagShortcuts(SHIPPED_MOVES), ...(map ?? {}) };
}

/** Whether a tag's routine is the shipped one (so there is nothing of the person's to remove). */
export function isShippedMove(map, tag) {
  const shipped = normalizeTagShortcuts(SHIPPED_MOVES)[tag];
  return !!shipped && JSON.stringify(shipped) === JSON.stringify((map ?? {})[tag]);
}

/**
 * The moves on offer: each tag that has a routine, in the tags' order and named by it, then the routines that run
 * without a tag. `id` is what a move is applied by; `tag` is null for a move that does not tag the passage.
 */
export function movesOf(map) {
  const shipped = normalizeTagShortcuts(SHIPPED_MOVES);
  const tagged = ANNOTATION_TAG_LIST
    .filter((tag) => (map ?? {})[tag])
    .map((tag) => ({
      id: tag,
      tag,
      label: map[tag].label,
      glyph: ANNOTATION_TAG_DISPLAY[tag]?.glyph ?? "",
      when: JSON.stringify(shipped[tag]) === JSON.stringify(map[tag]) ? (SHIPPED_MOVES[tag].when ?? "") : "",
      steps: map[tag].steps.length,
    }));
  const untagged = shippedRoutines().map((r) => ({ id: r.id, tag: null, label: r.label, glyph: "", when: r.when, steps: r.steps.length }));
  return [...tagged, ...untagged];
}

export function normalizeTagShortcuts(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const tag of ANNOTATION_TAG_LIST) {
    const entry = raw[tag];
    const label = typeof entry?.label === "string" ? entry.label.trim() : "";
    const steps = cleanSteps(entry?.steps);
    if (label && steps.length) out[tag] = { label, steps };
  }
  return out;
}

/** Declare (or replace) the shortcut for a tag. Same ref when nothing changes or the input is unusable. */
export function setTagShortcut(map, tag, { label, steps } = {}) {
  const current = map ?? {};
  if (!ANNOTATION_TAG_LIST.includes(tag)) return current;
  const next = normalizeTagShortcuts({ [tag]: { label, steps } })[tag];
  if (!next) return current;
  if (JSON.stringify(current[tag]) === JSON.stringify(next)) return current;
  return { ...current, [tag]: next };
}

/** Remove a tag's shortcut. Same ref when there is none. */
export function clearTagShortcut(map, tag) {
  const current = map ?? {};
  if (!current[tag]) return current;
  const { [tag]: _drop, ...rest } = current;
  return rest;
}
