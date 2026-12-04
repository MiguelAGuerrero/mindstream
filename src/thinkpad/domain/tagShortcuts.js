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

/** The person's declarations over the shipped moves. */
export function withShippedMoves(map) {
  return { ...normalizeTagShortcuts(SHIPPED_MOVES), ...(map ?? {}) };
}

/** Whether a tag's routine is the shipped one (so there is nothing of the person's to remove). */
export function isShippedMove(map, tag) {
  const shipped = normalizeTagShortcuts(SHIPPED_MOVES)[tag];
  return !!shipped && JSON.stringify(shipped) === JSON.stringify((map ?? {})[tag]);
}

/** The moves on offer, in the tags' order: each tag that has a routine, named by it. */
export function movesOf(map) {
  return ANNOTATION_TAG_LIST
    .filter((tag) => (map ?? {})[tag])
    .map((tag) => ({ tag, label: map[tag].label, glyph: ANNOTATION_TAG_DISPLAY[tag]?.glyph ?? "", steps: map[tag].steps.length }));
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
