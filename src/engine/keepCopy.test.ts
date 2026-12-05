/**
 * Make it a way of working (roadmap Revision 76): a goal's own method (its owned routine and everything it calls,
 * Revision 71) kept in the person's routines under a name they give, as ordinary routines.
 *
 * Expected behaviour comes from the decision: "any created routines in the process of that execution also remains to
 * the user" (Miguel, Revision 71), and the library's rule "one version per name".
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { copyFromLibrary, copyOwned, keepCopy, library } from './library';
import { editRoutine, Env, isRef, readRoutine, routesOf, routineNamed, runVerb } from './run';
import { Data, emptyData, Id } from './types';

let n = 0;
beforeEach(() => {
  n = 0;
});
const env = (): Env => ({ now: '2026-12-02T10:00:00.000Z', id: () => `k${++n}` });
/** Every routine reachable from `id` (itself first), by following its rows and what its decisions lead to. */
function reach(d: Data, id: Id, seen = new Set<Id>()): Id[] {
  if (seen.has(id)) return [];
  seen.add(id);
  const s = readRoutine(d, id);
  return s ? [id, ...s.items.flatMap((i) => (isRef(i) ? reach(d, i.ref, seen) : (routesOf(i)?.routes ?? []).flatMap((r) => reach(d, r, seen))))] : [];
}
const owned = () => {
  const c = copyOwned(emptyData(), library().data, 'goal-make', env(), 'goal-1');
  expect(c.ok).toBe(true);
  return { d: c.data, id: c.routineId! };
};

describe('a goal’s own method kept as a way of working', () => {
  it('is an ordinary routine under the name given: listed, not the goal’s, and everything it calls with it', () => {
    const { d, id } = owned();
    const k = keepCopy(d, id, env(), 'How I make a page');
    expect(k.ok).toBe(true);
    const kept = readRoutine(k.data, k.routineId!)!;
    expect(kept.words).toBe('How I make a page');
    expect(routineNamed(k.data, 'How I make a page')?.id).toBe(k.routineId);
    const all = reach(k.data, k.routineId!);
    expect(all.length).toBe(reach(d, id).length);
    for (const r of all) expect(k.data.routines[r].ownedBy, `${readRoutine(k.data, r)?.words} is still the goal’s`).toBeUndefined();
    // Nothing is shared with the goal's own copy, which is as it was.
    const theirs = new Set(reach(d, id));
    expect(all.some((r) => theirs.has(r))).toBe(false);
    for (const r of theirs) expect(k.data.routines[r]).toBe(d.routines[r]);
    expect(k.made?.[0]).toBe('How I make a page');
  });

  it('keeps what the goal changed: a step reworded in the goal reads that way in the kept one', () => {
    let { d, id } = owned();
    const first = readRoutine(d, id)!.items[0];
    const e = editRoutine(d, id, { kind: 'reword', item: first.id, text: 'The thing I am making is… >aim' }, env());
    expect(e.ok, e.reason).toBe(true);
    d = e.data;
    const k = keepCopy(d, id, env(), 'My way');
    const item = readRoutine(k.data, k.routineId!)!.items[0];
    expect(!isRef(item) && 'text' in item ? item.text : '').toContain('The thing I am making is…');
  });

  it('a routine that calls itself calls its own kept copy', () => {
    const { d, id } = owned();
    const k = keepCopy(d, id, env(), 'My way');
    const fixes = reach(k.data, k.routineId!).filter((r) => readRoutine(k.data, r)?.words.startsWith('Fix a part'));
    expect(fixes).toHaveLength(1);
    expect(reach(k.data, fixes[0]).includes(fixes[0])).toBe(true);
    const inner = reach(k.data, fixes[0]).flatMap((r) => readRoutine(k.data, r)!.items.filter(isRef).map((i) => i.ref));
    expect(inner).toContain(fixes[0]);
  });

  it('uses the person’s routine of the same name when it is the same; copies under a new name when it differs', () => {
    // The person already has "Shape it" exactly as shipped, and a "Look at it fresh" they changed.
    let d = copyFromLibrary(emptyData(), 'way-shape', env()).data;
    d = copyFromLibrary(d, 'way-fresh', env()).data;
    const fresh = routineNamed(d, 'Look at it fresh')!;
    const row = readRoutine(d, fresh.id)!.items.find((i) => !isRef(i) && 'text' in i)!;
    d = editRoutine(d, fresh.id, { kind: 'reword', item: row.id, text: 'Mine, reworded >strength*' }, env()).data;
    const c = copyOwned(d, library().data, 'goal-make', env(), 'goal-1');
    const k = keepCopy(c.data, c.routineId!, env(), 'My way');
    expect(k.ok).toBe(true);
    const names = reach(k.data, k.routineId!).map((r) => readRoutine(k.data, r)!).filter((s) => s.named).map((s) => s.words);
    expect(names).toContain('Shape it');
    expect(reach(k.data, k.routineId!)).toContain(routineNamed(d, 'Shape it')!.id);
    expect(names).toContain('Look at it fresh (My way)');
    expect(reach(k.data, k.routineId!)).not.toContain(fresh.id);
    expect(k.used).toContain('Shape it');
  });

  it('refuses no name, a name already taken, and a routine that is not there; the data unchanged', () => {
    const { d, id } = owned();
    expect(keepCopy(d, id, env(), '  ')).toMatchObject({ ok: false, reason: 'empty', data: d });
    const k = keepCopy(d, id, env(), 'My way');
    expect(keepCopy(k.data, id, env(), 'my WAY')).toMatchObject({ ok: false, reason: 'same-name', data: k.data });
    expect(keepCopy(d, 'nope', env(), 'x')).toMatchObject({ ok: false, reason: 'gone', data: d });
  });

  it('can be started like any routine', () => {
    const { d, id } = owned();
    const k = keepCopy(d, id, env(), 'My way');
    expect(runVerb(k.data, { kind: 'start', routineId: k.routineId! }, env()).ok).toBe(true);
  });
});
