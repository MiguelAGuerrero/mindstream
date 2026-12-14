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
//   waiting on another tool for steps→ a step waiting on another tool (askFrom; slice 5,
//                                      several at once, replacing awaitSteps)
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
    { what: "a run", start: ["startRoutine", "queueRoutine", "addTask", "focusOn", "startFromSteps", "startGoalRun"], ends: ["doneLevel", "endRun", "nextStep", "nextItem", "taskOff", "restartRun"] },
    // One run is the one the app is on. Pause, Home or Plan puts it down; it stays open, listed, and is resumed from there.
    { what: "the run the app is on", start: ["startRoutine", "resumeRun", "jumpTo", "takePart", "focusOn", "startFromSteps", "startGoalRun"], ends: ["pauseRun", "leaveRun", "planRun", "endRun", "doneLevel", "nextStep", "nextItem"] },
    // Focus's Decompose: the step the run is on broken down (a Plan edit) puts the run inside it.
    // A routine chosen from the library for a step (callInto) runs inside that step: it is left the same ways. So is a step
// broken down into lines with values and For every blocks (decomposeLines), or into lines kept as how its verb is done
// (keepAsVerb, Revision 120's follow-up: a routine of its own that the step runs).
    { what: "a level stepped into", start: ["stepIn", "editRoutine", "decompose", "decomposeLines", "callInto", "keepAsVerb"], ends: ["doneLevel", "backTo", "nextStep", "nextItem", "jumpTo", "restartRun", "endRun", "parkPart"] },
    { what: "a run in Plan", start: ["planRun"], ends: ["resumeRun", "endRun"] },
    { what: "a pause note", start: ["pauseRun", "setPauseReason"], ends: ["setPauseReason"] },
    { what: "a part on the queue", start: ["queuePart"], ends: ["unqueuePart", "takePart"] },
    // Threads (Revision 121): a part parked with a note of where you left off. The part stays a thread of the block,
    // listed on its row; taking it up reads the note on the way back in (the first move drops it); a part that returns
    // or is stopped keeps none; Undo takes the park back. Nothing waits on a parked part: the note is the person's own.
    { what: "a parked part's note", start: ["parkPart"], ends: ["takePart", "doneLevel", "nextStep", "endRun"] },
    // A routine is removed by the Plan edit "removeRoutine" (with Undo); it is never hard-deleted. Steps another tool
    // hands over to keep (keepSteps) and a Copy make one too. So does the workflows import (below), once.
    // Revision 76: a goal's own method kept as a way of working (keepWay) makes one too, with Undo. So does Copy from the
    // library (copyFromLibrary), with what it calls; each copy is removed as any routine is.
    // Revision 120's follow-up: lines kept as how a verb is done from ThinkPad's Break it down (keepVerb), with Undo.
    { what: "a routine", start: ["newRoutine", "startFromSteps", "keepSteps", "copyRoutine", "keepWay", "copyFromLibrary", "keepVerb"], ends: ["editRoutine"] },
    { what: "a draft of a routine (Edit)", start: ["beginEdit"], ends: ["saveDraft", "cancelDraft"] },
    // Slice 6: the preview is held in memory only. It ends by Bring in (adds beside what is here, one Undo takes it all
    // back) or Cancel; leaving the Import and export page cancels it, and a reload forgets it (nothing was written).
    { what: "an import preview", start: ["previewImport"], ends: ["bringIn", "cancelImport"] },
    // Slice 5: a run's step asks another tool (think, choose-steps, keep), and the run waits on that request, several at
    // once. The request and the wait are written together (one Undo takes both back). It stops waiting when the reply is
    // taken in (takeReply; a reply with steps when they are taken up or put aside: endAsk), when the person stops waiting
    // (stopAsk: the request is answered "abandoned"), or when the run ends (endRun; Focus then cancels the request:
    // nothing waits on behalf of an ended run). A request turned down comes back "abandoned" and is taken in the same way.
    { what: "a step waiting on another tool", start: ["askFrom"], ends: ["takeReply", "endAsk", "stopAsk", "endRun"] },
    // What a step was given: a reply's words and link (takeReply), or the person's own (giveArtifact). Removed with Undo.
    { what: "something kept on a step", start: ["giveArtifact", "takeReply"], ends: ["removeGiven"] },
    // Quiet time (slice 5): off by default; on, each run's sittings are recorded as it is taken up and put down (no row of
    // its own: a sitting rides on the run the app is on, and closes with it). Turned off by the same setting.
    { what: "recording time", start: ["setRecordTime"], ends: ["setRecordTime"] },
  ],
  // linkRun: the request a run answers, kept on it (the run's own ending answers the request).
  // importFocusContexts: once, at once; it leaves nothing open of its own (the runs it makes are runs, above).
  // importWorkflows: the same, for the library's workflows (the routines it makes are routines, above).
  // editDraftMeta: a change inside a draft (its gap line, a step's kind), ended with the draft by Save or Cancel.
  // keepLines, writeLines (Revision 100): the lines typed in a draft, and the draft made to say them; both end with the
  // draft by Save (which writes lines still typed) or Cancel. draftLines (Revision 125): lines written into a draft at
  // one place (Break it down, In any order), with Undo; ended with the draft by Save or Cancel.
  // putWire: the shell's records (requests, the shelf) saved here for their own stores, whose lifecycle.js list them.
  // exportBackup (slice 6): reads, writes nothing and leaves nothing open; the file is the person's.
  // correctEntry (Log, Revision 95): a part of an ended run's entry edited in place, with Undo; it starts nothing (the
  // editing box is the page's own, closed by Done or Cancel, and by leaving the page).
  other: ["hydrate", "refresh", "whenSaved", "setRunLabel", "typeValue", "changeValue", "moveInQueue", "editTask", "editDraft", "editDraftMeta", "keepLines", "writeLines", "draftLines", "undoLast", "dismissNotice", "linkRun", "importFocusContexts", "importWorkflows", "putWire", "exportBackup", "setRunOwner", "applyComputed", "correctEntry"],
};
