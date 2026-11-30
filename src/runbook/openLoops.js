// ---------------------------------------------------------------------------
// The runbook's open loops (CLAUDE.md, rule 3): what it reports as unfinished
// so a list (Home's Pick up, later) can show it without reading its data, each
// row with its own ending, an action of the runbook store.
//
//   an open run    ends where it opens (`endsAt: "destination"`): the run view
//                  (Focus, `/focus?run=<id>`) has Next, Done and End. Not from a
//                  list, for the reason Focus contexts were not: End is final
//                  (no Undo, P-102), and the engine refuses it for a run resting
//                  on a wait.
//   a one-off task ends by Done, from its row (with Undo)
//   an open draft  ends by Cancel (the saved routine stays as it was; Undo
//                  brings the draft back when it held changes). Since slice 4
//                  it is the routine library's (Workflows, `/workflows?id=<id>`),
//                  where routines are edited.
// ---------------------------------------------------------------------------
import { isRunning, openRuns, readRoutine } from "../engine/run";
import { runnerView } from "../engine/runView";
import { draftOf } from "../engine/draft";
import { draftChanged, draftChanges } from "./routineMeta";

const own = (records, id) => (Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);

function runNext(data, run) {
  if (run.reason) return `Paused: ${run.reason}`;
  const step = runnerView(data, run.id)?.step.words ?? "";
  if (isRunning(data, run)) return step ? `Running: ${step}` : "Running";
  return step ? `Continue: ${step}` : "Paused";
}

export function openLoopsForRunbook(data) {
  if (!data?.runs || !data?.routines) return [];
  const runs = openRuns(data).map((run) => {
    const routine = readRoutine(data, run.routineId);
    const words = routine?.words ?? own(data.routines, run.routineId)?.words ?? "";
    const task = !!routine?.task;
    const loop = {
      tool: "focus",
      id: `run:${run.id}`,
      title: run.label ? `${words} · ${run.label}` : words,
      next: runNext(data, run),
      where: "Focus",
      place: { run: run.id },
    };
    if (task) loop.end = { label: "Done", action: "taskOff", args: { runId: run.id, how: "done" }, undo: "undoLast", done: `Done: “${words}”.` };
    else loop.endsAt = "destination";
    if (run.touchedAt) loop.since = run.touchedAt;
    return loop;
  });
  const drafts = Object.keys(data.routines)
    .filter((id) => draftOf(data, id) && !own(data.routines, id)?.removedAt)
    .map((id) => {
      const words = own(data.routines, id)?.words ?? "";
      const n = draftChanges(data, id);
      return {
        tool: "workflows",
        id: `draft:${id}`,
        title: words,
        next: n ? `Editing: ${n} unsaved ${n === 1 ? "change" : "changes"}` : "Editing",
        where: "Routines",
        place: { routine: id },
        end: {
          label: "Cancel edit",
          action: "cancelDraft",
          args: { routineId: id },
          // Only when Cancel throws changes away: then the store's Undo slot holds exactly that Cancel.
          ...(draftChanged(data, id) && { undo: "undoLast", done: `Discarded changes to “${words}”.` }),
        },
      };
    });
  return [...runs, ...drafts];
}
