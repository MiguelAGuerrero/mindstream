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
import { asksOf } from "./asks";
import { getTool } from "../handoff/toolRegistry.js";
import { writeView } from "./writeEach";

const own = (records, id) => (Object.prototype.hasOwnProperty.call(records, id) ? records[id] : undefined);

/**
 * " · waiting on ThinkPad" for a run whose steps wait on other tools (slice 5); "" when none. With the shell's records
 * (`wire`), a request already answered no longer counts (Focus takes its reply in when the run is next opened).
 */
function waitingOn(data, run, wire) {
  const open = asksOf(own(data.runs, run.id)).filter((a) => !wire || !own(wire.handoffs, a.id)?.reply);
  const names = [...new Set(open.map((a) => getTool(a.to ?? own(wire?.handoffs, a.id)?.to?.tool)?.name ?? "another tool"))];
  return names.length ? ` · waiting on ${names.join(", ")}` : "";
}

function runNext(data, run, wire) {
  if (run.reason) return `Paused: ${run.reason}${waitingOn(data, run, wire)}`;
  // Write with a routine (Revision 65): the item it is on and how much is written, not the step's words.
  const w = writeView(data, run.id);
  const on = w?.at ? w.sections[w.at.section]?.text : "";
  if (w) return `${isRunning(data, run) ? "Writing" : "Continue writing"}${on ? `: ${on}` : ""} · ${w.written} of ${w.of} written${waitingOn(data, run, wire)}`;
  const step = runnerView(data, run.id)?.step.words ?? "";
  if (isRunning(data, run)) return `${step ? `Running: ${step}` : "Running"}${waitingOn(data, run, wire)}`;
  return `${step ? `Continue: ${step}` : "Paused"}${waitingOn(data, run, wire)}`;
}

export function openLoopsForRunbook(data, wire = null) {
  if (!data?.runs || !data?.routines) return [];
  // (Goals slice 5: a run another tool lists — a goal's, `ownedBy` — is listed there, not here.)
  const runs = openRuns(data).filter((run) => typeof data.runs[run.id]?.ownedBy !== "string").map((run) => {
    const routine = readRoutine(data, run.routineId);
    const words = routine?.words ?? own(data.routines, run.routineId)?.words ?? "";
    const task = !!routine?.task;
    const loop = {
      tool: "focus",
      id: `run:${run.id}`,
      title: run.label ? `${words} · ${run.label}` : words,
      next: runNext(data, run, wire),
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
