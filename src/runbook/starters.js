// ---------------------------------------------------------------------------
// Mindstream's starter routines, from docs/GENERIC_PROBLEM_SOLVING_WORKFLOWS.md
// (they were the starter workflows before slice 4 of the runbook merge). They
// are Mindstream's own content, not the runbook app's library. Brought in once,
// by the workflows import, into a library that never had them (workflowImport.js);
// after that they are ordinary routines the person can edit, copy or remove.
// Revision 79 (Miguel, 2026-12-04): each is a procedure. Every step names one operation on what it takes and says
// what it gives; none is optional; the last step's output is the product. Research and synthesize is gone (Find
// something out in Goals is the same procedure, whole) and Make a decision is gone (ThinkPad's Decide and Goals'
// Choose are that move). A person who already has the earlier five keeps them: starters are brought in once.
// ---------------------------------------------------------------------------
const step = (prompt, gives, takes, more = {}) => ({ prompt, gives, takes, ...more });

export const STARTER_ROUTINES = Object.freeze([
  {
    label: "Clarify the problem",
    gap: "The task is vague, overloaded, or emotionally noisy.",
    steps: [
      step("State the problem in one sentence", "The problem", ["given"]),
      step("Say what is lost if it stays unsolved", "Why it matters now", [0]),
      step("Describe what would be seen when it is solved", "Done", [0, 1]),
      step("List what stands between now and done", "The gap", [0, 2]),
      step("Sort the gap into limits to work within and things not yet known", "Limits and unknowns", [3]),
      step("Name the unknown that blocks the most, or say that nothing is unknown", "The blocking unknown", [4]),
      step("Turn it into a question one move could answer", "The focused question", [5, 2]),
      step("Name the smallest move that would answer it", "The first move", [6]),
    ],
  },
  {
    label: "Disambiguate options",
    gap: "There are several plausible paths and no clear pick yet.",
    steps: [
      step("List what a good option must do, most important first", "The criteria", ["given"]),
      step("List every option that could do that, one to a line, without judging any", "The options", ["given", 0]),
      step("Score every option against every criterion, quickly", "The scores", [1, 0]),
      step("Name the two that score best on what matters most, one to a line", "The contenders", [2]),
      step("Say how each contender fares if its worst case happens", "The worst cases", [3]),
      step("Say what new fact would reverse their order", "What would reverse it", [3, 4]),
      step("Choose the one to trial", "The one to trial", [3, 4], { optionsFrom: 3 }),
      step("Write the trial: the option to try, and the other as the fallback", "The trial", [6, 3, 5]),
    ],
  },
  {
    label: "Plan execution",
    gap: "A decision exists but the path to carry it out is unclear.",
    steps: [
      step("State the outcome to reach, with its date", "The target", ["given"]),
      step("Break the target into milestones, each a thing that can be shown", "The milestones", [0]),
      step("Order the milestones so each comes after what it needs", "The sequence", [1]),
      step("Name what could stop each milestone", "The risks", [2]),
      step("Say what would be done about each risk", "The answers to them", [3]),
      step("Say what would show, at each milestone, that it is on track", "The signals", [2]),
      step("Say what would mean stopping to plan again", "The triggers", [3, 5]),
      step("Name the first step of the first milestone that can be done today", "The first step", [2, 4]),
    ],
  },
]);
