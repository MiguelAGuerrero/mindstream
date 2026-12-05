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
 * The moves ThinkPad ships with (Revision 79): a tag and the routine it runs. A tag with no routine is not a move
 * and is not offered. Doubt's steps follow an independent review of the first draft (a rival with content, not a
 * negation; a weighing; three outcomes, chosen; a result shaped like the passage). No step is optional: where
 * nothing stands against the claim, the step says so and the verdict records it. A person's own declaration replaces them.
 */
export const SHIPPED_MOVES = Object.freeze({
  question: {
    label: "Doubt",
    when: "A claim you are not sure holds",
    steps: [
      { prompt: "Say its one claim in a plain sentence", gives: "The claim", takes: ["given"] },
      { prompt: "Say what would be true instead if the claim were wrong", gives: "The rival", takes: [0] },
      { prompt: "Make the best case for the rival, as someone who holds it would", gives: "The case against", takes: [0, 1] },
      { prompt: "Say what in that case the claim cannot answer, or that it answers all of it", gives: "What stands against it", takes: [0, 2] },
      { prompt: "Decide what that does to the claim", gives: "The verdict", takes: [0, 3], expects: "decide", options: ["It holds", "It needs narrowing", "It falls"] },
      { prompt: "Rewrite the passage to say that", gives: "The passage, rewritten", takes: ["given", 3, 4] },
    ],
  },
});

/**
 * The moves that run a routine without tagging the passage (Revision 79, Miguel, 2026-12-04: "start building from
 * the 4 routines that fit a thread"). Each is a pipe: every step takes what is named and gives something different,
 * and the last step's output is the result. A choice is made from a list written at an earlier step (`optionsFrom`),
 * so no option leads to nothing: whatever is chosen is what the next step works on.
 */
export const SHIPPED_ROUTINES = Object.freeze([
  {
    id: "find-question",
    label: "Find the question",
    when: "A passage that circles something without asking it",
    steps: [
      { prompt: "List every question the passage raises, one to a line, answering none", gives: "The questions", takes: ["given"] },
      { prompt: "Name the one whose answer the passage most depends on", gives: "The key question", takes: ["given", 0], optionsFrom: 0 },
      { prompt: "Rewrite it so that a yes or a no cannot answer it", gives: "The open form", takes: [1] },
      { prompt: "Say what its answer will be used for", gives: "The use", takes: ["given", 2] },
      { prompt: "Narrow it to what can be started on this week, keeping that use", gives: "The question", takes: [2, 3] },
    ],
  },
  {
    id: "decide",
    label: "Decide",
    when: "A choice you keep putting off",
    steps: [
      { prompt: "State the decision to be made", gives: "The decision", takes: ["given"] },
      { prompt: "List the options, one to a line, with doing nothing as one of them", gives: "The options", takes: [0] },
      { prompt: "Write the strongest argument for every option", gives: "The cases", takes: [1] },
      { prompt: "Say where each case is weakest beside the others", gives: "Where each loses", takes: [2] },
      { prompt: "Name the option whose case survives best", gives: "The leading option", takes: [2, 3], optionsFrom: 1 },
      { prompt: "Name the condition that would reverse it, and when to look", gives: "What would reverse it", takes: [4, 3] },
      { prompt: "Name the first act it requires", gives: "The first act", takes: [4] },
      { prompt: "Decide whether to commit to it", gives: "The commitment", takes: [4, 5], expects: "decide", options: ["Commit", "Not yet"] },
      { prompt: "Write the decision: the option, why it beat the rest, its first act, what would reverse it, and whether it is committed", gives: "The decision, written", takes: [4, 6, 5, 7] },
    ],
  },
  {
    id: "weigh",
    label: "Weigh options",
    when: "Several options and no way to tell them apart",
    steps: [
      { prompt: "List what a good option must do, most important first", gives: "The criteria", takes: ["given"] },
      { prompt: "List every option that could do that, one to a line, without judging any", gives: "The options", takes: ["given", 0] },
      { prompt: "Score every option against every criterion, quickly", gives: "The scores", takes: [1, 0] },
      { prompt: "Name the two that score best on what matters most, one to a line", gives: "The contenders", takes: [2] },
      { prompt: "Say how each contender fares if its worst case happens", gives: "The worst cases", takes: [3] },
      { prompt: "Say what new fact would reverse their order", gives: "What would reverse it", takes: [3, 4] },
      { prompt: "Choose the one to trial", gives: "The one to trial", takes: [3, 4], optionsFrom: 3 },
      { prompt: "Write the trial: the option to try, and the other as the fallback", gives: "The trial", takes: [6, 3, 5] },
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
