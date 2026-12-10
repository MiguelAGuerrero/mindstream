// What a person can start in ThinkPad, and what ends each thing.
// Every action of the pad store is classified here; a new action that is not
// fails src/lifecycle.contract.test.js until it is. See CLAUDE.md.
export default {
  store: "pad",
  starts: [
    { what: "a pad", start: ["createNewPad", "newPad", "newBlankPad", "ensureBlankPad"], ends: ["deletePad", "clearAll", "finishDeletePad"] },
    { what: "a pad being deleted (its Undo offered)", start: ["startDeletePad"], ends: ["undoDeletePad", "finishDeletePad"] },
    // Queue close-out-moves: a move removed from its card or its thread, with Undo before the removal is made.
    { what: "a move being removed (its Undo offered)", start: ["startRemoveMove"], ends: ["undoRemoveMove", "finishRemoveMove"] },
    { what: "Reflect (a frozen draft)", start: ["enterReflect", "stampDraft"], ends: ["leaveReflect", "advanceToNextDraft"] },
    { what: "reading an earlier draft", start: ["navigateToDraft"], ends: ["exitDraftHistory"] },
    { what: "a thread on a passage", start: ["drillIntoSpan", "promoteWithinPad", "callFromStep"], ends: ["resolveThreadIntoParent", "answerMove", "setAsideThread", "removeMove", "ascendThread"] },
    { what: "a synthesis over picked paragraphs", start: ["startSynthesis"], ends: ["insertSynthesis", "resolveThreadIntoParent", "setAsideThread", "discardSynthesis", "ascendThread"] },
    { what: "being inside a thread", start: ["pushSurface", "navigateToThread"], ends: ["ascendThread", "jumpToSurfaceIndex", "navigateToThread"] },
    { what: "a thread set aside", start: ["setAsideThread"], ends: ["bringBackThread"] },
    { what: "a decision on an open item", start: ["disposeOpenItem"], ends: ["clearDisposition"] },
    { what: "a needs-a-source mark", start: ["markNeedsSource"], ends: ["removeNeedsSource", "addLink", "addPassageLink", "disposeOpenItem"] },
    { what: "a link on a passage", start: ["addLink", "addPassageLink"], ends: ["removeLink"] },
    { what: "a tag on a passage", start: ["tagAnnotation"], ends: ["tagAnnotation"] },
    { what: "a hidden passage", start: ["hideSpanInPad"], ends: ["revealHiddenInPad"] },
    { what: "a thread waiting for workflow steps", start: ["addPendingSlot"], ends: ["settleSlot"] },
    { what: "a tag's shortcut", start: ["declareTagShortcut"], ends: ["clearTagShortcut", "declareTagShortcut"] },
    // Revision 95: where the pad landed, stated in a line. Taken back (kept in the pad's history), or the statement just
    // made undone. A later answer replaces it. Not an open item: nothing is listed for it.
    { what: "an answer stated on a pad", start: ["stateAnswer"], ends: ["takeBackAnswer", "undoAnswer", "stateAnswer"] },
    { what: "a result waiting for the next draft", start: ["answerMove", "resolveThreadIntoParent", "insertSynthesis"], ends: ["advanceToNextDraft", "leaveReflect", "keepStagedOutput", "unstageSynthesis"] },
  ],
  // Actions that start nothing: loading, choosing what is on screen, editing text in place.
  other: [
    "loadPads", "setActivePad", "activatePad", "closePad", "persistCurrent", "dismissStudyBeat",
    "setPadText", "setCurrentPadTitle", "renamePad", "setThreadGoal", "reorderBlock", "moveUnits", "setIdeaGroup", "setSynthesisDraft", "applyTagShortcut", "applyMove",
    // A routine thread (Revision 79) is a thread on a passage: choosing its view and typing an answer edit it in place.
    "setThreadView", "setRoutineAnswer", "passRoutineStep",
    // A reply another tool sent back, written into the thread that asked (slice 5): text, like any written.
    "landReply",
    // Read-only lookups (getters that take an argument).
    "openItemsAt", "decidedItemsAt", "openCountAt",
    // takeBackAnswer ends an answer (above); undoAnswer puts back what an answer change replaced.
  ],
};
