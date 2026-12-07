// ---------------------------------------------------------------------------
// A pad's answer (roadmap Revision 95, Miguel). A pad stays an endlessly
// resolving draft; nothing is archived and nothing is locked. But where it
// landed can be said: Answered (a question) or Decided (a choice), in a line,
// dated, with the draft it was given at. A later answer replaces it on the
// pad's tile and the earlier one is kept in `answers`, the pad's history of
// them. Taking it back keeps it there too. Pure, same pad back on a no-op.
// ---------------------------------------------------------------------------

export const ANSWER_KINDS = Object.freeze(["answered", "decided"]);

const tidy = (s) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");
const draftOf = (pad) => (Array.isArray(pad?.doc?.draftHistory) ? pad.doc.draftHistory.length : 0);

/** The pad's answer as it stands, or null. */
export function answerOf(pad) {
  return pad?.answer ?? null;
}

/** The pad has a newer draft than the one its answer was given at. */
export function refinedSince(pad) {
  const a = answerOf(pad);
  return !!a && draftOf(pad) > a.draft;
}

/** States the pad's answer. A blank one, an unknown kind or the same answer again changes nothing. */
export function stateAnswer(pad, { kind, text }, { now }) {
  const words = tidy(text);
  if (!pad || !words || !ANSWER_KINDS.includes(kind)) return pad;
  const had = answerOf(pad);
  if (had && had.kind === kind && had.text === words) return pad;
  return { ...pad, answer: { kind, text: words, at: now, draft: draftOf(pad) }, answers: had ? [...(pad.answers ?? []), had] : [...(pad.answers ?? [])] };
}

/** Takes the answer back; it stays in the pad's history. With none, the same pad. */
export function takeBackAnswer(pad) {
  const had = answerOf(pad);
  if (!had) return pad;
  const { answer: _gone, ...rest } = pad;
  return { ...rest, answers: [...(pad.answers ?? []), had] };
}

/** An answer as stored, or null for anything this version cannot read. */
export function normalizeAnswer(value) {
  if (!value || typeof value !== "object" || !ANSWER_KINDS.includes(value.kind)) return null;
  const text = tidy(value.text);
  if (!text || typeof value.at !== "string") return null;
  return { kind: value.kind, text, at: value.at, draft: Number.isInteger(value.draft) && value.draft >= 0 ? value.draft : 0 };
}
