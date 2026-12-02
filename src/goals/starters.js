// ---------------------------------------------------------------------------
// Goals: the three skeletons a goal starts from (docs/goals-starter-library.md
// §5; roadmap Revision 58). Their routines ship in the engine's library
// (src/engine/libraryContent.ts) and are copied into the person's own when a
// goal starts from one; after that the copy is theirs to change.
// ---------------------------------------------------------------------------
export const SKELETONS = Object.freeze([
  { kind: "make", id: "goal-make", label: "Making something" },
  { kind: "find", id: "goal-find", label: "Finding something out" },
  { kind: "decide", id: "goal-decide", label: "Deciding something" },
]);

/**
 * Start a goal asks where the person is, not what kind of thing they want (roadmap Revision 73): whatever the aim is
 * (a song, a certification, a move), what is in the way right now is not knowing enough, a choice, or the making
 * itself, and each starts the way of working for that. In the order a pursuit usually meets them. In the person's own
 * voice (Revision 74): `says` finishes "Right now…", `about` says what choosing it does, `stem` begins that goal's aim.
 */
export const IN_THE_WAY = Object.freeze([
  { kind: "find", says: "I don’t know enough yet", about: "First I’ll find out.", stem: "I want to find out…" },
  { kind: "decide", says: "I have to choose", about: "First I’ll decide.", stem: "I need to decide…" },
  { kind: "make", says: "I need to make it happen", about: "I’ll start with a rough version.", stem: "I want to end up with…" },
]);

/** The skeleton a kind of goal starts from. */
export const skeletonFor = (kind) => SKELETONS.find((s) => s.kind === kind);
