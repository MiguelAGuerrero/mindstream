// What a person can start in Goals, and what ends each thing. See CLAUDE.md.
// The store is src/goals/store/goalsStore.js (slice 5, roadmap Revision 59); its rows are openLoopsForGoals
// (goalModel.js). src/lifecycle.contract.test.js checks this file against the store.
//
//   a goal         ends by Done (finishGoal: its run ended, its outputs kept), Set aside (kept, its run put down; Take up
//                  is its Undo; its open parts are set aside with it and come back with Take up: D15), or Remove (never deleted; its open run is listed as a run of its own again, in Focus,
//                  where End is; Restore brings the goal back). Home lists one row per open goal (a part with an open
//                  parent is reached through it), each with Set aside.
//   a split's parts (decision 11: startParts) are goals, each ending as a goal does; each is listed on Home as a row of
//                  its own, naming the goal it is part of, and the goal says it is waiting on them. Setting the goal aside
//                  sets its open parts aside with it (D15). Its split step goes on when every part has ended, or now, with
//                  what came back (a part still open stays open, on its own row).
//   a goal set aside  ends by Take up, Done, or Remove; it is listed on Goals' page, not as unfinished.
//   a removed goal ends by Restore (its Undo). It is listed nowhere; its run, if open, is Focus's.
export default {
  store: "goals",
  starts: [
    { what: "a goal", start: ["startGoal", "takeUpGoal", "restoreGoal"], ends: ["finishGoal", "setAsideGoal", "removeGoal"] },
    { what: "a split's parts, each a goal", start: ["startParts"], ends: ["finishGoal", "setAsideGoal", "removeGoal"] },
    { what: "a goal set aside", start: ["setAsideGoal"], ends: ["takeUpGoal", "finishGoal", "removeGoal"] },
    { what: "a removed goal", start: ["removeGoal"], ends: ["restoreGoal"] },
  ],
  // setUnit sets the lens a unit is seen through, which starts and ends nothing.
  // recordOutput keeps an output with an open goal, noteStep what was answered at a step, changeHowItGoes changes its
  // way of working (one write, with Undo, noted with the goal); none leaves anything open. The rest read.
  // keepAsWay keeps the goal's method as a routine (the runbook's, ended there) and remembers it; wayOf reads.
  other: ["hydrate", "whenSaved", "recordOutput", "noteStep", "setUnit", "changeHowItGoes", "keepAsWay", "wayOf"],
};
