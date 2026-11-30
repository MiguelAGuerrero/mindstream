// What a person can start in the runbook (routines and runs, the engine in
// src/engine/), and what ends each thing. See CLAUDE.md.
//
// Since slice 3 this is also Focus's list: Focus is the run view on this store,
// and its old store (sessionRunStore) is retired. What Focus's own lifecycle.js
// listed is here under the run's words:
//   a context                        → a one-off focus (focusOn) or a run of a routine
//   a decomposed focus, a plan       → a level stepped into (a step broken down, Step in)
//   a parked context                 → a paused run (Pause), resumed from the queue
//   a waiting-on reason              → a pause note
//   waiting on another tool for steps→ the same, on the run (awaitSteps)
//   being on a context               → the run the app is on
//
// Since slice 4 it is also the routine library's (Workflows): the old workflow
// store is retired, and what its lifecycle.js listed is here:
//   a workflow (create → remove)     → a routine (newRoutine, keepSteps, copyRoutine →
//                                      the Plan edit "removeRoutine", with Undo)
//   update                           → a draft (beginEdit → saveDraft / cancelDraft)
//   load (with its seeding)          → importWorkflows, once
//   markUsed                         → none: a routine counts no uses
//
// Rows on a list report their own ending (openLoops.js): an open run ends where
// it opens (the run view), a one-off task by Done, an open draft by Cancel.
export default {
  store: "runbook",
  starts: [
    // A run ends by Done at the top level, End (the whole run, where it stands), Next off its last step, a task's Done or
    // Remove, or Start over (Restart: that attempt is ended and the run begins again from its first step).
    { what: "a run", start: ["startRoutine", "queueRoutine", "addTask", "focusOn", "startFromSteps"], ends: ["doneLevel", "endRun", "nextStep", "taskOff", "restartRun"] },
    // One run is the one the app is on. Pause, Home or Plan puts it down; it stays open, listed, and is resumed from there.
    { what: "the run the app is on", start: ["startRoutine", "resumeRun", "jumpTo", "takePart", "focusOn", "startFromSteps"], ends: ["pauseRun", "leaveRun", "planRun", "endRun", "doneLevel", "nextStep"] },
    // Focus's Decompose: the step the run is on broken down (a Plan edit) puts the run inside it.
    // A routine chosen from the library for a step (callInto) runs inside that step: it is left the same ways.
    { what: "a level stepped into", start: ["stepIn", "editRoutine", "decompose", "callInto"], ends: ["doneLevel", "backTo", "nextStep", "jumpTo", "restartRun", "endRun"] },
    { what: "a run in Plan", start: ["planRun"], ends: ["resumeRun", "endRun"] },
    { what: "a pause note", start: ["pauseRun", "setPauseReason"], ends: ["setPauseReason"] },
    { what: "a part on the queue", start: ["queuePart"], ends: ["unqueuePart", "takePart"] },
    // A routine is removed by the Plan edit "removeRoutine" (with Undo); it is never hard-deleted. Steps another tool
    // hands over to keep (keepSteps) and a Copy make one too. So does the workflows import (below), once.
    { what: "a routine", start: ["newRoutine", "startFromSteps", "keepSteps", "copyRoutine"], ends: ["editRoutine"] },
    { what: "a draft of a routine (Edit)", start: ["beginEdit"], ends: ["saveDraft", "cancelDraft"] },
    { what: "an import preview", start: ["previewImport"], ends: ["bringIn", "cancelImport"] },
    // A run that asked another tool for steps (Decompose in ThinkPad, steps from a workflow) waits on that one request.
    // It stops waiting when the steps are taken or turned down, when the request is cancelled, or when the run ends
    // (Focus then cancels the request: nothing waits on behalf of an ended run).
    { what: "a run waiting on another tool for steps", start: ["awaitSteps"], ends: ["awaitSteps", "endRun"] },
  ],
  // linkRun: the request a run answers, kept on it (the run's own ending answers the request).
  // importFocusContexts: once, at once; it leaves nothing open of its own (the runs it makes are runs, above).
  // importWorkflows: the same, for the library's workflows (the routines it makes are routines, above).
  // editDraftMeta: a change inside a draft (its gap line, a step's kind), ended with the draft by Save or Cancel.
  other: ["hydrate", "refresh", "whenSaved", "setRunLabel", "typeValue", "changeValue", "moveInQueue", "editTask", "editDraft", "editDraftMeta", "undoLast", "dismissNotice", "linkRun", "importFocusContexts", "importWorkflows"],
};
