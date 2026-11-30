// ---------------------------------------------------------------------------
// The runbook's open loops (CLAUDE.md, rule 3): what it reports as unfinished
// so a list (Home's Pick up, later) can show it without reading its data, each
// row with its own ending, an action of the runbook store.
//
//   an open run    ends where it opens (`endsAt: "destination"`): the run view
//                  has Done, Next and End. Not from a list, for the reason Focus
//                  contexts are not: End is final (no Undo, P-102), and the
//                  engine refuses it for the run that is running or one resting
//                  on a wait. The run view is slice 3; until then Home does not
//                  list these rows.
//   a one-off task ends by Done, from its row (with Undo)
//   an open draft  ends by Cancel (the saved routine stays as it was; Undo
//                  brings the draft back when it held changes)
// ---------------------------------------------------------------------------
import { isRunning, openRuns, readRoutine } from "../engine/run";
import { draftOf, hasChanges } from "../engine/draft";

const own = (records, id) => (Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);

function runNext(data, run) {
  if (isRunning(data, run)) return "Running";
  if (run.reason) return `Paused: ${run.reason}`;
  return "Paused";
}

export function openLoopsForRunbook(data) {
  if (!data?.runs || !data?.routines) return [];
  const runs = openRuns(data).map((run) => {
    const routine = readRoutine(data, run.routineId);
    const words = routine?.words ?? own(data.routines, run.routineId)?.words ?? "";
    const task = !!routine?.task;
    const loop = {
      tool: "runbook",
      id: `run:${run.id}`,
      title: run.label ? `${words} · ${run.label}` : words,
      next: runNext(data, run),
      where: "Runbook",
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
      const d = draftOf(data, id);
      const words = own(data.routines, id)?.words ?? "";
      return {
        tool: "runbook",
        id: `draft:${id}`,
        title: words,
        next: hasChanges(d) ? `Editing: ${d.log.length} unsaved ${d.log.length === 1 ? "change" : "changes"}` : "Editing",
        where: "Runbook",
        place: { routine: id },
        end: {
          label: "Cancel edit",
          action: "cancelDraft",
          args: { routineId: id },
          // Only when Cancel throws changes away: then the store's Undo slot holds exactly that Cancel.
          ...(hasChanges(d) && { undo: "undoLast", done: `Discarded changes to “${words}”.` }),
        },
      };
    });
  return [...runs, ...drafts];
}
