// What a person can start in the runbook (routines and runs, the engine in
// src/engine/), and what ends each thing. See CLAUDE.md.
//
// Rows on a list report their own ending (openLoops.js): an open run ends by
// End (or a one-off task by Done), an open draft by Cancel.
export default {
  store: "runbook",
  starts: [
    // A run ends by Done at the top level, End (the whole run, where it stands), Next off its last step, a task's Done or
    // Remove, or Start over (Restart: that attempt is ended and the run begins again from its first step).
    { what: "a run", start: ["startRoutine", "queueRoutine", "addTask"], ends: ["doneLevel", "endRun", "nextStep", "taskOff", "restartRun"] },
    // One run is the one the app is on. Pause, Home or Plan puts it down; it stays open, listed, and is resumed from there.
    { what: "the run the app is on", start: ["startRoutine", "resumeRun", "jumpTo", "takePart"], ends: ["pauseRun", "leaveRun", "planRun", "endRun", "doneLevel", "nextStep"] },
    { what: "a level stepped into", start: ["stepIn"], ends: ["doneLevel", "backTo", "nextStep", "jumpTo", "restartRun", "endRun"] },
    { what: "a run in Plan", start: ["planRun"], ends: ["resumeRun", "endRun"] },
    { what: "a pause note", start: ["pauseRun", "setPauseReason"], ends: ["setPauseReason"] },
    { what: "a part on the queue", start: ["queuePart"], ends: ["unqueuePart", "takePart"] },
    // A routine is removed by the Plan edit "removeRoutine" (with Undo); it is never hard-deleted.
    { what: "a routine", start: ["newRoutine"], ends: ["editRoutine"] },
    { what: "a draft of a routine (Edit)", start: ["beginEdit"], ends: ["saveDraft", "cancelDraft"] },
    { what: "an import preview", start: ["previewImport"], ends: ["bringIn", "cancelImport"] },
  ],
  other: ["hydrate", "refresh", "whenSaved", "setRunLabel", "typeValue", "changeValue", "moveInQueue", "editTask", "editDraft", "undoLast"],
};
