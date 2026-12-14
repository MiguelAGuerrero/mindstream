/**
 * What an action did, in words, for its notice and its Undo label ("Removed “Tailor the CV”" beside Undo).
 *
 * Moved verbatim from the runbook app's `runView.ts` (its last 140 lines: `quoted`, `alreadyQueued`, `partWords`,
 * `whatChanged`) so that `draft.ts`, which labels each draft edit with `whatChanged`, does not depend on the screens'
 * selectors. Nothing here was rewritten; only the imports changed.
 */
import { placesOf, tidyPlaceText } from './places';
import { anyBlock, eachWords, isRef, isWait, partIn, place, readRoutine, readRun, RoutineEdit, RunState, Verb, view, wordsOf } from './run';
import { Data, Id } from './types';
import { tidyName } from './values';

const tidy = (s: string | undefined) => (s ?? '').trim().replace(/\s+/g, ' ');
const quoted = (words: string) => `“${tidy(words)}”`;

/** P-117: what a push refused as `queued` says — it is on home's queue already, by its name. */
export function alreadyQueued(data: Data, verb: Verb | { kind: 'editRoutine' }): string {
  const r = 'runId' in verb ? readRun(data, verb.runId) : undefined;
  const name = verb.kind === 'push' ? (readRoutine(data, verb.routineId)?.words ?? '') : verb.kind === 'pushPart' && r ? partWords(data, r, verb.part) : '';
  return `${quoted(name)} is already in Up next`;
}

/** P-117: a part's words, in the block of the run's that holds it. */
function partWords(data: Data, run: RunState, part: Id): string {
  for (const f of run.frames) {
    const block = anyBlock(data, run, view(data, run, f.seq)?.items.find((x) => x.id === f.at));
    const p = block?.items.find((x) => x.id === part);
    if (p) return wordsOf(data, run, p);
  }
  return '';
}

/**
 * What an action did, naming the thing it did it to, for its notice ("Removed “Tailor the CV”" beside
 * Undo): read from the data BEFORE the action. '' for what speaks for itself (Next, Done, Pause…:
 * the step simply changed, or `noticeFor` says it).
 */
export function whatChanged(data: Data, verb: Verb | { kind: 'editRoutine'; routineId: Id; edit: RoutineEdit }): string {
  if (verb.kind === 'editRoutine') {
    const s = readRoutine(data, verb.routineId);
    const e = verb.edit;
    const item = (id: Id) => {
      const i = s?.items.find((x) => x.id === id);
      return quoted(!i ? '' : isRef(i) ? (readRoutine(data, i.ref)?.words ?? '') : isWait(i) ? i.wait : i.text);
    };
    const index = (id: Id) => (s ? s.items.findIndex((x) => x.id === id) : -1);
    const from = s?.repeatFrom;
    // The last step left in the repeating part: with it gone (or moved out) there is nothing to repeat, so the divider goes too.
    const lastRepeating = (id: Id) => from !== undefined && !!s && from === s.items.length - 1 && index(id) === from;
    const WENT = ' — Repeat from here went with it';
    if (e.kind === 'addStep') return `Added ${quoted(e.text)}`;
    // P-98: a call added, an input's binding, Copy.
    if (e.kind === 'addCall') return `Added ${quoted(readRoutine(data, e.routine)?.words ?? '')}`;
    // P-107: Add's "For each…".
    if (e.kind === 'addEach') return `Added ${quoted(eachWords({ item: tidyName(e.item), list: tidyName(e.list) }))}`;
    // P-99: Add's "In any order".
    if (e.kind === 'addAny') return `Added ${quoted('In any order')}`;
    if (e.kind === 'bind') return `Changed {${tidyName(e.input)}} for ${item(e.item)}`;
    // P-108: a kept list given (+ Add): the item added, else the list changed; a routine row by a name.
    if (e.kind === 'keptList') {
      const had = s?.each?.kept ?? [];
      const now = (Array.isArray(e.items) ? e.items : []).filter((x) => typeof x === 'string' && x.trim());
      const list = s?.each?.list ?? '';
      return now.length === had.length + 1 && had.every((x, i) => x === now[i]) ? `Added ${quoted(now[now.length - 1])} to {${list}}` : `Changed {${list}}`;
    }
    if (e.kind === 'addSlot') return `Added the routine in {${tidyName(e.name)}}`;
    if (e.kind === 'local') return `Wrote ${quoted(e.words)} inside ${quoted(s?.words ?? '')}`;
    if (e.kind === 'copy') return `Copied ${quoted(s?.words ?? '')} as ${quoted(e.words)}`;
    if (e.kind === 'addWait') return `Added a wait for ${quoted(e.wait)}`;
    if (e.kind === 'remove') {
      // Its reach: a step broken down takes its smaller steps (the unnamed sequence is this step's own; a named routine is not).
      const i = s?.items.find((x) => x.id === e.item);
      const own = isRef(i) && readRoutine(data, i.ref)?.named === false;
      return `Removed ${item(e.item)}${own ? ' and its smaller steps' : ''}${lastRepeating(e.item) ? WENT : ''}`;
    }
    if (e.kind === 'move') return `Moved ${item(e.item)}${e.by < 0 && lastRepeating(e.item) ? WENT : ''}`;
    // P-118: steps moved together, grouped, taken apart, copied or removed together.
    if ('items' in e || e.kind === 'ungroup') {
      const ids = e.kind === 'ungroup' ? [e.item] : Array.isArray(e.items) ? e.items : [];
      const some = ids.length === 1 ? item(ids[0]) : `${ids.length} steps`;
      const wordsAt = (seq: Id | undefined, id: Id) => {
        const i = readRoutine(data, seq ?? verb.routineId)?.items.find((x) => x.id === id);
        return quoted(!i ? '' : isRef(i) ? (readRoutine(data, i.ref)?.words ?? '') : isWait(i) ? i.wait : i.text);
      };
      if (e.kind === 'removeMany') return `Removed ${some}`;
      if (e.kind === 'duplicate') return `Copied ${some}`;
      if (e.kind === 'ungroup') return `Took ${some} apart`;
      if (e.kind === 'group') return `Grouped ${some}${'step' in e.as ? ` as ${quoted(e.as.step)}` : 'any' in e.as ? ' as In any order' : ' in a for each'}`;
      if (e.kind === 'nest') return `Moved ${some} under ${wordsAt(e.in, e.under)}`;
      if (e.kind === 'moveTo') {
        const into = e.into && e.into !== verb.routineId ? readRoutine(data, e.into) : undefined;
        return `Moved ${some}${into ? ` into ${quoted(into.words)}` : ''}`;
      }
    }
    if (e.kind === 'reword') return `Changed ${item(e.item)}`;
    if (e.kind === 'breakDown') return `Broke down ${item(e.item)}`;
    if (e.kind === 'toWait') return `Made ${item(e.item)} a wait`;
    // P-110: a step whose words name a routine, made a call to it.
    if (e.kind === 'toCall') return `Made ${item(e.item)} a call to ${quoted(readRoutine(data, e.routine)?.words ?? '')}`;
    if (e.kind === 'toStep') return `Made ${item(e.item)} a step`;
    if (e.kind === 'divider' && e.from !== undefined && s?.items[e.from]) return `Repeat from here ${from === undefined ? 'added' : 'moved'} above ${item(s.items[e.from].id)}`;
    // (An unnamed sequence is a step that was broken down: its words are that step's, and they were changed.)
    if (e.kind === 'rename') return `${s && !s.named ? 'Changed' : 'Renamed'} ${quoted(s?.words ?? '')}`;
    if (e.kind === 'removeRoutine') return `Removed ${quoted(s?.words ?? '')}`;
    if (e.kind === 'open') return 'Changed Ends here';
    if (e.kind === 'gives') return `${item(e.item)} gives ${e.name !== undefined ? `{${tidyName(e.name)}}` : 'nothing'}`;
    if (e.kind === 'renameValue') return `Renamed {${tidyName(e.from)}} to {${tidyName(e.to)}}`;
    // P-97: the Tags sheet's Keep.
    if (e.kind === 'tags') return `Changed the tags of ${quoted(s?.words ?? '')}`;
    // Goals slice 3: what a routine takes and gives, and what a for each carries.
    if (e.kind === 'signature') return e.takes === undefined && e.gives === undefined ? `${quoted(s?.words ?? '')} takes and gives what its steps do` : `Changed what ${quoted(s?.words ?? '')} takes and gives`;
    if (e.kind === 'carry') return Array.isArray(e.names) && e.names.length ? `It carries ${e.names.map((x) => `{${tidyName(x)}}`).join(', ')} from round to round` : 'It carries nothing from round to round';
    // P-109: the Places sheet — each change named by the place.
    if (e.kind === 'addPlace') return `Added ${quoted(tidyPlaceText(e.name))}`;
    if (e.kind === 'changePlace' || e.kind === 'movePlace' || e.kind === 'removePlace') {
      const p = placesOf(data.routines[verb.routineId]?.places).find((x) => x.id === e.place);
      return `${e.kind === 'changePlace' ? 'Changed' : e.kind === 'movePlace' ? 'Moved' : 'Removed'} ${quoted(p?.name ?? '')}`;
    }
    return 'Changed Repeat from here';
  }
  if (verb.kind === 'new') return `Made ${quoted(verb.words)}`;
  if (verb.kind === 'restart') {
    const r = readRun(data, verb.runId);
    const f = r?.frames[verb.level];
    return f ? `Started ${view(data, r!, f.seq)?.words ?? ''} over` : '';
  }
  if (verb.kind === 'value') return `${verb.text.trim() ? 'Changed' : 'Cleared'} {${tidyName(verb.name)}}`;
  // P-99: a part taken up, putting down the one the run was in.
  if (verb.kind === 'part') {
    const r = readRun(data, verb.runId);
    const f = r?.frames[verb.level];
    const block = r && f ? anyBlock(data, r, view(data, r, f.seq)?.items.find((i) => i.id === f.at)) : undefined;
    const p = block?.items.find((i) => i.id === verb.part);
    return p ? `Took up ${quoted(wordsOf(data, r!, p))}` : '';
  }
  // Threads (Revision 121): a part parked, by its words.
  if (verb.kind === 'park') {
    const r = readRun(data, verb.runId);
    const at = r && place(data, r);
    const p = r && at ? partIn(data, r, at.frames) : undefined;
    return p ? `Parked ${quoted(wordsOf(data, r!, p.part))}` : '';
  }
  // P-112: Next over the steps in view.
  if (verb.kind === 'next' && Array.isArray(verb.chunk) && verb.chunk.length > 1) return `Took ${verb.chunk.length} steps as done`;
  // P-100: a row of home's queue moved — named by its routine.
  if (verb.kind === 'queue') {
    const r = readRun(data, verb.runId);
    // (P-117: a part's row, by the part.)
    const name = quoted(r ? (verb.part !== undefined ? partWords(data, r, verb.part) : (readRoutine(data, r.routineId)?.words ?? '')) : '');
    return `Moved ${name} ${verb.to === 'top' ? 'to the top' : verb.to < 0 ? 'up' : 'down'}`;
  }
  // P-117: the work queue — what was put on it, taken off it, or changed there.
  if (verb.kind === 'push') return `Added ${quoted(readRoutine(data, verb.routineId)?.words ?? '')} to Up next`;
  if (verb.kind === 'pushPart' || verb.kind === 'unqueue') {
    const r = readRun(data, verb.runId);
    const name = quoted(r ? partWords(data, r, verb.part) : '');
    return verb.kind === 'pushPart' ? `Added ${name} to Up next` : `Took ${name} off Up next`;
  }
  if (verb.kind === 'task') return `Added ${quoted(verb.words)}`;
  if (verb.kind === 'taskWords' || verb.kind === 'taskOff') {
    const r = readRun(data, verb.runId);
    const name = quoted(r ? (readRoutine(data, r.routineId)?.words ?? '') : '');
    return verb.kind === 'taskWords' ? `Changed ${name}` : verb.how === 'done' ? `Done: ${name}` : `Removed ${name}`;
  }
  return '';
}
