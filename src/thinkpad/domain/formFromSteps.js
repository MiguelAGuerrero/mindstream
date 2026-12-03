// ---------------------------------------------------------------------------
// A workflow run as a document (capture-templates decisions 13 and 19).
//
// ThinkPad has no step-by-step view; a run that arrives here is written out as
// a document: each step's prompt is a theme heading ("# …") and you write the
// answer under it. A decision step lists its options. Plain text in, plain
// text out, so nothing about the workflow is looked up or remembered here.
//
// The form is the views' "routine as text" with no answers yet (Revision 79):
// one definition, so a view can read back what this writes.
// ---------------------------------------------------------------------------
import { writeRoutineText } from "../../views/routineText.js";

export function formTextFromSteps(steps) {
  return writeRoutineText(steps);
}
