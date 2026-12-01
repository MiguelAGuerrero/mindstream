// What a person can start in Goals, and what ends each thing. See CLAUDE.md.
//
// Slice 2 (roadmap Revision 53) has the goal record's pure reducers and no store yet; this manifest names the reducers,
// which the store's actions will be named after, and src/goals/goalModel.test.js checks it. When the store lands it
// joins src/lifecycle.contract.test.js like the other tools.
//
//   a goal         ends by Done (finishGoal: it gave its output), Set aside (kept, with Take up as its Undo), or
//                  Remove (never deleted; Restore brings it back as it was). Home lists open goals with Set aside.
//   a goal set aside  ends by Take up, Done, or Remove; it is listed on Goals' page, not as unfinished.
//   a removed goal ends by Restore (its Undo). It is listed nowhere.
export default {
  store: "goals",
  starts: [
    { what: "a goal", start: ["createGoal", "takeUpGoal", "restoreGoal"], ends: ["finishGoal", "setAsideGoal", "removeGoal"] },
    { what: "a goal set aside", start: ["setAsideGoal"], ends: ["takeUpGoal", "finishGoal", "removeGoal"] },
    { what: "a removed goal", start: ["removeGoal"], ends: ["restoreGoal"] },
  ],
  // attachRun and recordOutput change an open goal and leave nothing open; the rest read.
  other: ["attachRun", "recordOutput", "goalsView", "openLoopsForGoals"],
};
