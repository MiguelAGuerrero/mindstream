// Revision 79 (Miguel, 2026-12-04): "we can support decisions insofar as those decisions meaningfully map to routines
// that depend on that decision as input", and "an option shouldn't lead to nothing". A decision's options can be
// routines: the option chosen is held by the value as that routine, and the row after it runs it. Every route gives
// the same named output, which the caller goes on with.
import { describe, expect, it } from 'vitest';
import { fromBackup } from './backup';
import { copyFromLibrary, copyOwned, keepCopy } from './library';
import { buildLibrary, LibraryDef } from './libraryContent';
import { heldBy, place, readRoutine, readRun, routesOf, runVerb, visibleValue } from './run';
import { emptyData } from './types';
import { nameKey } from './values';

let n = 0;
const env = () => ({ now: '2026-12-05T10:00:00.000Z', id: () => `t${++n}` });
const defs: LibraryDef[] = [
  { id: 'top', name: 'Fix it', heading: 'Make', for: '', gives: ['draft'], sig: { takes: [], gives: ['draft'] }, steps: [
    'Describe the draft >draft',
    { decide: 'Decide how to fix it >the way', routes: ['one', 'parts'] },
    { slot: 'the way' },
    'Share {draft}',
  ] },
  { id: 'one', name: 'Fix it in one sitting', heading: 'Make', for: '', gives: ['draft'], sig: { takes: ['draft'], gives: ['draft'] }, steps: ['Rewrite {draft} with the fix made >draft'] },
  { id: 'parts', name: 'Fix it in parts', heading: 'Make', for: '', gives: ['draft'], sig: { takes: ['draft'], gives: ['draft'] }, steps: ['List the parts of {draft} >the parts*', 'Rewrite {draft} part by part, from {the parts} >draft'] },
];
const lib = { data: fromBackup(JSON.stringify(buildLibrary(defs))), defs };
const ok = (d: ReturnType<typeof emptyData>, verb: Parameters<typeof runVerb>[1]) => {
  const r = runVerb(d, verb, env());
  if (!r.ok) throw new Error(`${JSON.stringify(verb)} refused: ${r.reason}`);
  return r;
};
const at = (d: ReturnType<typeof emptyData>, runId: string) => place(d, readRun(d, runId)!)!;
const seen = (d: ReturnType<typeof emptyData>, runId: string, name: string) => visibleValue(d, readRun(d, runId)!, nameKey(name))?.items ?? [];

function started() {
  n = 0;
  const c = copyFromLibrary(emptyData(), 'top', env(), {}, lib);
  expect(c.ok).toBe(true);
  const s = ok(c.data, { kind: 'start', routineId: c.routineId! });
  let d = s.data;
  const runId = s.runId!;
  d = ok(d, { kind: 'value', runId, name: 'draft', text: 'draft 1', item: at(d, runId).item!.id }).data;
  d = ok(d, { kind: 'next', runId }).data;
  return { d, runId, routineId: c.routineId! };
}

describe('a decision whose options are routines', () => {
  it('is written with the routines as its options, and a copy brings them and points at its own copies', () => {
    const { d, routineId } = started();
    const decision = readRoutine(d, routineId)!.items[1];
    const r = routesOf(decision)!;
    expect(r.options).toEqual(['Fix it in one sitting', 'Fix it in parts']);
    expect(r.routes.map((id) => readRoutine(d, id)?.words)).toEqual(r.options);
    expect(r.routes.every((id) => !(id in lib.data.routines))).toBe(true);
    expect(Object.values(d.routines).filter((x) => x.named).map((x) => x.words).sort()).toEqual(['Fix it', 'Fix it in one sitting', 'Fix it in parts']);
  });

  it('the option chosen is held as its routine, the next row runs it, and what it gives comes back', () => {
    let { d, runId } = started();
    d = ok(d, { kind: 'value', runId, name: 'the way', text: 'Fix it in parts', item: at(d, runId).item!.id }).data;
    d = ok(d, { kind: 'next', runId }).data;
    const here = at(d, runId);
    const held = heldBy(d, readRun(d, runId)!, here.frames, here.item);
    expect(held && 'routine' in held && readRoutine(d, held.routine)?.words).toBe('Fix it in parts');
    d = ok(d, { kind: 'stepIn', runId }).data;
    expect(at(d, runId).item).toMatchObject({ text: 'List the parts of {draft}' });
    expect(seen(d, runId, 'draft')).toEqual(['draft 1']);
    d = ok(d, { kind: 'value', runId, name: 'the parts', text: 'a\nb', items: ['a', 'b'], item: at(d, runId).item!.id }).data;
    d = ok(d, { kind: 'next', runId }).data;
    d = ok(d, { kind: 'value', runId, name: 'draft', text: 'draft 2', item: at(d, runId).item!.id }).data;
    d = ok(d, { kind: 'next', runId }).data;
    expect(at(d, runId).frames.length).toBe(1);
    expect(at(d, runId).item).toMatchObject({ text: 'Share {draft}' });
    expect(seen(d, runId, 'draft')).toEqual(['draft 2']);
  });

  it('the other option runs the other routine; words that are no option are held as words and run nothing', () => {
    let { d, runId } = started();
    const item = at(d, runId).item!.id;
    const one = ok(d, { kind: 'next', runId: runId }, ).ok && ok(ok(d, { kind: 'value', runId, name: 'the way', text: 'fix it in one sitting', item }).data, { kind: 'next', runId }).data;
    const here = at(one as typeof d, runId);
    const held = heldBy(one as typeof d, readRun(one as typeof d, runId)!, here.frames, here.item);
    expect(held && 'routine' in held && readRoutine(one as typeof d, held.routine)?.words).toBe('Fix it in one sitting');
    d = ok(ok(d, { kind: 'value', runId, name: 'the way', text: 'Something else', item }).data, { kind: 'next', runId }).data;
    expect(runVerb(d, { kind: 'stepIn', runId }, env()).ok).toBe(false);
  });

  it('a goal’s own copy and a copy kept as a way of working carry the routes to their own copies', () => {
    const { d, routineId } = started();
    const owned = copyOwned(d, d, routineId, env(), 'goal-1');
    const mine = routesOf(readRoutine(owned.data, owned.routineId!)!.items[1])!;
    expect(mine.routes.every((id) => owned.data.routines[id]?.ownedBy === 'goal-1')).toBe(true);
    const kept = keepCopy(owned.data, owned.routineId!, env(), 'My fix');
    expect(kept.ok).toBe(true);
    const theirs = routesOf(readRoutine(kept.data, kept.routineId!)!.items[1])!;
    expect(theirs.routes.every((id) => readRoutine(kept.data, id)?.named && !kept.data.routines[id]?.ownedBy)).toBe(true);
    expect(theirs.options).toEqual(theirs.routes.map((id) => readRoutine(kept.data, id)!.words));
  });
});
