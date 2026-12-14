/**
 * Mindstream slice 1: the rules the runbook app kept in its store (`src/store/useStore.ts`: `act`, `typingKeeps`,
 * `busyWith`, `undoLast`), moved out as pure functions over `Data`, so a Pinia store only calls them. Nothing here
 * reads a clock, mints an id or holds state. The words of the notices stay with the screens (`said.ts` has the
 * thing an action was done to); this file decides only WHETHER an action leaves an Undo, and whether it may run.
 *
 * Undo (P-95, P-102; the owner: "Why would I want to undo an execution", "You should not undo a 'Done'"):
 * an Undo follows only what loses or reshapes something — a Plan edit, New, Done, Jump to, a label, the queue,
 * a value changed in the values sheet, a run's this-run changes folded, values a move cleared. Moving through a run
 * (Start, Next, Step in, Back, Pause, Resume, Plan, Home) leaves none and clears the slot. Ending a run never leaves
 * one. One slot: each undoable action replaces it.
 *
 * One thing runs at a time (the owner: to switch, you must pause first): the engine's `start` refuses while another
 * run is running, but its `resume` and `jump` take the status and silently put the other run down. The store refused
 * those first; `oneAtATime` is that refusal, and `runGuarded` is `runVerb` behind it.
 */
import { applyUndo, undoEntry, UndoEntry } from './diff';
import { draftOf, undoDraftStep } from './draft';
import { activePart, currentRun, Env, isRunning, place, readRoutine, readRun, Result, RoutineEdit, runVerb, Verb } from './run';
import { Data, Id, Run } from './types';
import { nameKey } from './values';

/** An action on the data: a run verb, or a Plan edit of a routine. */
export type Action = Verb | { kind: 'editRoutine'; routineId: Id; edit: RoutineEdit };

/**
 * What an action asks of the Undo slot before its result is known: `set` leaves an Undo; `clear` empties the slot
 * (nothing stale to take back later); `keep` leaves the slot alone; `ends` (Next) is `set` only if it ended the run.
 */
export type UndoMode = 'set' | 'clear' | 'keep' | 'ends';

export interface UndoModeOptions {
  /**
   * A value typed into a step's own field as the person types (the store's `typeValue` / `typeList`): it keeps the
   * slot (`typingKeeps`). Absent: the values sheet's Change, which leaves an Undo.
   */
  typing?: boolean;
  /** The Undo in the slot now (for `typing`). */
  undo?: UndoEntry;
  /** A Start or Resume whose press also kept words open in Plan: it leaves the slot alone. */
  keepUndo?: boolean;
}

/**
 * F-1 (storage F7): a value typed leaves the Undo slot alone ('keep') — unless the Undo there puts back this run's record
 * of In any order parts (a part taken up, put down, joined): that Undo puts the parts' places back whole but the values
 * entry by entry, so what was typed since would land in another part's thread. Typing then empties the slot.
 */
export function typingKeeps(undo: UndoEntry | undefined, runId: Id): 'keep' | 'clear' {
  const u = undo?.runs?.[runId];
  const parts = (r: Run | null | undefined) => Array.isArray(r?.frames) && (r!.frames as { parts?: unknown }[]).some((f) => f && typeof f === 'object' && f.parts !== undefined);
  return u && (parts(u.before) || parts(u.after)) && JSON.stringify(u.before?.frames) !== JSON.stringify(u.after?.frames) ? 'clear' : 'keep';
}

/** What each action asks of the Undo slot, as the runbook app's store pressed it. */
export function undoModeFor(data: Data, action: Action, opts: UndoModeOptions = {}): UndoMode {
  switch (action.kind) {
    case 'start':
    case 'resume':
      return opts.keepUndo ? 'keep' : 'clear';
    case 'plan':
    case 'pause':
    case 'home':
    case 'stepIn':
    case 'back':
      return 'clear';
    case 'reason':
      return 'keep';
    // P-112: Next over several steps in view at once leaves an Undo; a plain Next only if it ended the run.
    case 'next':
      return action.chunk && action.chunk.length > 1 ? 'set' : 'ends';
    case 'value':
      return opts.typing ? typingKeeps(opts.undo, action.runId) : 'set';
    // P-99: taking up a part puts down the one the run was in, if any — that leaves an Undo, as Jump to does.
    case 'part': {
      const run = readRun(data, action.runId);
      const at = run && place(data, run);
      return run && at && activePart(data, run, at.frames, action.level) !== undefined ? 'set' : 'clear';
    }
    // Threads (Revision 121): Park puts a part down — an Undo takes the run back into it.
    case 'park':
      return 'set';
    case 'new':
    case 'setLabel':
    case 'done':
    // Revision 122: Next item leaves steps of the round behind — an Undo takes the run back to them.
    case 'nextItem':
    case 'jump':
    case 'restart':
    case 'editRoutine':
    case 'queue':
    case 'push':
    case 'pushPart':
    case 'unqueue':
    case 'task':
    case 'taskWords':
    case 'taskOff':
      return 'set';
    default: {
      const never: never = action;
      return never;
    }
  }
}

/** What an action did to the Undo slot, once its result is known. */
export interface UndoOutcome {
  /** `set`: the slot now holds `entry`; `clear`: the slot is emptied; `keep`: the slot is left as it was. */
  slot: 'set' | 'clear' | 'keep';
  entry?: UndoEntry;
  /** The run ended (Done is final: no Undo, ever). */
  ended: boolean;
  /** Values the move cleared (each name once): said, with the move's Undo. */
  cleared: string[];
  /** Values typed over by Next over the steps in view: said ("Changed {x}"), with its Undo. */
  changed: string[];
}

/** P-96 audit F2: the names of the run's values a write took away (one name at one level each, as given). */
export function clearedNames(before: Data, after: Data, runId: Id): string[] {
  const was = readRun(before, runId)?.values ?? [];
  const now = readRun(after, runId)?.values ?? [];
  const has = new Set(now.map((e) => `${e.level}|${nameKey(e.name)}`));
  return was.filter((e) => !has.has(`${e.level}|${nameKey(e.name)}`)).map((e) => e.name);
}

/** P-110: each name once (compared as names are). */
const namesOnce = (names: string[]): string[] => names.filter((n, i) => names.findIndex((m) => nameKey(m) === nameKey(n)) === i);

/**
 * The Undo an action leaves (the runbook app's `act`, without the notice words): from the data before it, the action,
 * the engine's result, and the mode `undoModeFor` gave. `valueUndoInSlot`: the slot holds the Undo of a value typed
 * over in the step's own field (P-96 audit F3: it survives the Next or Step in that follows).
 */
export function undoAfter(before: Data, action: Action, r: Result, mode: UndoMode, valueUndoInSlot = false): UndoOutcome {
  // A refusal, or a write that changed nothing, leaves the slot as it is.
  if (!r.ok || r.data === before) return { slot: 'keep', ended: false, cleared: [], changed: [] };
  let undo = mode;
  // Plan leaves an Undo only when it folded this-run changes into the routine (ruling 3); otherwise, like Pause, it clears the slot.
  if (action.kind === 'plan') undo = r.folded !== undefined ? 'set' : 'clear';
  // Next leaves an Undo only when it finished the run (P-95): that loses the run's place.
  if (undo === 'ends') undo = r.said?.kind === 'ended' ? 'set' : 'clear';
  // Whatever the verb, a write that folded this-run changes into the routine is named, with its Undo (audit F1).
  if (r.folded !== undefined) undo = 'set';
  // P-96 audit F2, P-110: values a move cleared are never cleared silently — named, with the move's Undo.
  const cleared = namesOnce([...(action.kind === 'back' ? clearedNames(before, r.data, action.runId) : []), ...(r.cleared ?? [])]);
  if (cleared.length) undo = 'set';
  // P-99: a value typed over in See ahead's fields is said, with its Undo.
  const changed = r.changed ?? [];
  if (changed.length) undo = 'set';
  // P-96 audit F3: a value typed over in the step's own field keeps its Undo through the move that follows.
  if (undo === 'clear' && (action.kind === 'next' || action.kind === 'stepIn') && valueUndoInSlot) undo = 'keep';
  const ended = r.said?.kind === 'ended';
  if (undo === 'keep') return { slot: 'keep', ended, cleared, changed };
  // P-102: finishing a run is final — nothing to take back. A Start that found a run to resume made nothing to take back.
  const entry = undo === 'set' && !ended && !(r.runId && Object.prototype.hasOwnProperty.call(before.runs, r.runId)) ? undoEntry(before, r.data) : undefined;
  return entry ? { slot: 'set', entry, ended, cleared, changed } : { slot: 'clear', ended, cleared, changed };
}

/**
 * Undo taken (the runbook app's `undoLast`). `draft`: the routine whose draft the Undo in the slot belongs to (P-115).
 * Inside a draft, Undo goes back step by step: after it, the draft's edit before this one is the next Undo (`next`,
 * labelled by that edit's words). Otherwise the slot is empty after it.
 */
export function takeUndo(data: Data, entry: UndoEntry, draft?: Id): { data: Data; next?: { entry: UndoEntry; said: string; draft: Id } } {
  const back = applyUndo(data, entry);
  const d = draft !== undefined ? draftOf(back, draft) : undefined;
  if (draft === undefined || !d || !d.log.length) return { data: back };
  // (An Undo puts back its `before`: here, the draft one edit shorter.)
  const next = undoEntry(undoDraftStep(back, draft).data, back);
  return { data: back, next: { entry: next, said: d.log[d.log.length - 1].said, draft } };
}

/** The run that is running, if it is not `but`: what it is (its routine's words). */
export function runningElsewhere(data: Data, but?: Id): { runId: Id; name: string } | undefined {
  const cur = currentRun(data);
  return cur && isRunning(data, cur) && cur.id !== but ? { runId: cur.id, name: readRoutine(data, cur.routineId)?.words ?? '' } : undefined;
}

/**
 * One thing runs at a time, for the verbs that make a run the running one. Resume or Jump to while a DIFFERENT run is
 * running: refused (`running`, naming it), never a silent put-down. Resume of the run that is running already, or a
 * second Start of the routine whose run is running: answered with that run, nothing written. Anything else: undefined
 * (the engine decides).
 */
export function oneAtATime(data: Data, action: Action): Result | undefined {
  if (action.kind === 'start') {
    const cur = currentRun(data);
    return cur && isRunning(data, cur) && cur.routineId === action.routineId ? { ok: true, data, runId: cur.id } : undefined;
  }
  if (action.kind !== 'resume' && action.kind !== 'jump') return undefined;
  const run = readRun(data, action.runId);
  if (action.kind === 'resume' && run && isRunning(data, run)) return { ok: true, data, runId: action.runId };
  const busy = runningElsewhere(data, action.runId);
  return busy ? { ok: false, data, reason: 'running', running: busy } : undefined;
}

/** `runVerb` behind the one-at-a-time rule. */
export function runGuarded(data: Data, verb: Verb, env: Env): Result {
  return oneAtATime(data, verb) ?? runVerb(data, verb, env);
}
