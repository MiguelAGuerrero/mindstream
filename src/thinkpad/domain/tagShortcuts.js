// ---------------------------------------------------------------------------
// Tag shortcuts (roadmap Revision 29: "a shortcut declared per tag").
// Each tag (question / expand / converge) may have one workflow as its
// shortcut. ThinkPad keeps its own copy, a label and the steps as content, so
// it never reads the library; a newer declaration replaces the older one.
// Since Revision 79 a tag with a shortcut is a move: choosing it on a passage
// opens the thread with the routine written in (this reverses decision 22).
// ---------------------------------------------------------------------------
import { ANNOTATION_TAG_LIST, ANNOTATION_TAG_DISPLAY } from "../moves";
import { DECIDE, isDecision } from "../../handoff/steps.js";

function cleanSteps(steps) {
  if (!Array.isArray(steps)) return [];
  return steps
    .map((s) => ({
      prompt: String(s?.prompt ?? "").trim(),
      produces: s?.produces === "action" ? "action" : "text",
      ...(isDecision(s) ? { expects: DECIDE, options: Array.isArray(s.options) ? s.options.map(String) : [] } : {}),
    }))
    .filter((s) => s.prompt);
}

/**
 * The moves ThinkPad ships with (Revision 79): a tag and the routine it runs. A tag with no routine is not a move
 * and is not offered. Doubt's steps are the ones Miguel walked through; a person's own declaration replaces them.
 */
export const SHIPPED_MOVES = Object.freeze({
  question: {
    label: "Doubt",
    steps: [
      { prompt: "What I believe that goes against this is…", produces: "text" },
      { prompt: "Where the two clash is…", produces: "text" },
      { prompt: "So what I think now is…", produces: "text" },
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
