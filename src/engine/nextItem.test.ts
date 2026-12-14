/**
 * Revision 124 (Miguel): Next item — inside a For each, this item's round is ended where it stands and the run goes on to
 * the next item (the innermost loop; an outer one keeps its place). What the round gives and has not been given can be
 * given with the press, so the collected list stays whole. Expected values come from Miguel's answers and P-107's words
 * ("a for each collects", "ends when it passes the last item"), never from running the engine.
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { applyUndo, undoEntry } from './diff';
import { Env, Item, place, readRun, Result, runVerb, Verb, visibleValue } from './run';
import { runnerView } from './runView';
import { Data, emptyData, Id, Routine } from './types';
import { nameKey } from './values';

const T0 = Date.UTC(2026, 11, 14, 9, 0, 0);
let n = 0;
let t = 0;
beforeEach(() => {
  n = 0;
  t = 0;
});
const env = (): Env => ({ now: new Date(T0 + 1000 * t++).toISOString(), id: () => `x${++n}` });
const go = (d: Data, verb: Verb): Result => runVerb(d, verb, env());
const ok = (d: Data, verb: Verb): Data => {
  const r = go(d, verb);
  expect(r.ok, `${JSON.stringify(verb)} refused: ${r.reason}`).toBe(true);
  return r.data;
};
const step = (id: string, text = id): Item => {
  const m = /^(.*?)\s*>(\S.*)$/.exec(text);
  return m ? ({ id, text: m[1], out: m[2] } as Item) : { id, text };
};
const ref = (id: string, to: string): Item => ({ id, ref: to }) as Item;
const seq = (id: string, words: string, items: Item[], extra: Record<string, unknown> = {}): Routine => ({ id, words, named: true, createdAt: '2026-11-01T00:00:00.000Z', items, ...extra });
const block = (id: string, item: string, list: string, items: Item[]): Routine => seq(id, `For each ${item} in {${list}}`, items, { named: false, each: { item, list } });
const world = (...ss: Routine[]): Data => ({ ...emptyData(), routines: Object.fromEntries(ss.map((s) => [s.id, s])) });
const run = (d: Data, id: Id) => readRun(d, id)!;
const here = (d: Data, id: Id) => place(d, run(d, id))!.item!.id;
const next = (d: Data, runId: Id, times = 1) => {
  for (let i = 0; i < times; i++) d = ok(d, { kind: 'next', runId });
  return d;
};
const listed = (d: Data, runId: Id, name: string, items: string[]) => ok(d, { kind: 'value', runId, name, text: items.join('\n'), items, item: here(d, runId) });
const typed = (d: Data, runId: Id, name: string, text: string) => ok(d, { kind: 'value', runId, name, text, item: here(d, runId) });
const seen = (d: Data, runId: Id, name: string) => visibleValue(d, run(d, runId), nameKey(name))?.items ?? [];
const eachOf = (d: Data, id: Id, name: string) => runnerView(d, id)!.values.find((x) => x.name === name);
const json = (v: unknown) => JSON.parse(JSON.stringify(v));

/** "Find photos"; for each photo: Draw it, Check it, Name the drawing (gives {drawing}); then Rank. */
const drawing = () =>
  world(
    seq('D', 'Drawing practice', [step('find', 'Find reference photos >photos'), ref('row', 'E'), step('rank', 'Rank the {drawing}')]),
    block('E', 'photo', 'photos', [step('draw', 'Draw {photo}'), step('check', 'Check it'), step('name', 'Name the drawing >drawing')]),
  );
const inLoop = (d0 = drawing(), photos = ['the dancer', 'the boxer', 'the cellist']) => {
  const r = go(d0, { kind: 'start', routineId: 'D' });
  const id = r.runId!;
  return { d: next(listed(r.data, id, 'photos', photos), id), id };
};

describe('Next item', () => {
  it('is offered inside a for each, by the item’s name, with what the round still owes; not outside one', () => {
    const { d, id } = inLoop();
    expect(runnerView(d, id)!.moves.nextItem).toEqual({ name: 'photo', owes: ['drawing'], last: false });
    const out = go(drawing(), { kind: 'start', routineId: 'D' });
    expect(runnerView(out.data, out.runId!)!.moves.nextItem).toBeUndefined();
    expect(go(out.data, { kind: 'nextItem', runId: out.runId! }).ok).toBe(false);
  });

  it('from the first step of an item: the next item at its first step, what was given with the press collected', () => {
    let { d, id } = inLoop();
    d = ok(d, { kind: 'nextItem', runId: id, given: [{ name: 'drawing', text: 'dancer sketch' }] });
    expect(here(d, id)).toBe('draw');
    expect(eachOf(d, id, 'photo')).toMatchObject({ text: 'the boxer', each: { n: 2, of: 3 } });
    // The second item walked through; the third jumped again.
    d = typed(next(d, id, 2), id, 'drawing', 'boxer sketch');
    d = next(d, id);
    expect(eachOf(d, id, 'photo')).toMatchObject({ text: 'the cellist' });
    expect(runnerView(d, id)!.moves.nextItem).toEqual({ name: 'photo', owes: ['drawing'], last: true });
    d = ok(d, { kind: 'nextItem', runId: id, given: [{ name: 'drawing', text: 'cellist sketch' }] });
    // Past the last item: after the block, the list whole and in order.
    expect(here(d, id)).toBe('rank');
    expect(seen(d, id, 'drawing')).toEqual(['dancer sketch', 'boxer sketch', 'cellist sketch']);
  });

  it('nothing given with the press: the item gives nothing, and the others are still collected', () => {
    let { d, id } = inLoop();
    d = ok(d, { kind: 'nextItem', runId: id });
    d = typed(next(d, id, 2), id, 'drawing', 'boxer sketch');
    d = next(d, id);
    d = ok(d, { kind: 'nextItem', runId: id, given: [{ name: 'drawing', text: '  ' }] });
    expect(here(d, id)).toBe('rank');
    expect(seen(d, id, 'drawing')).toEqual(['boxer sketch']);
  });

  it('a value already given this round is kept, and is not owed', () => {
    let { d, id } = inLoop();
    d = typed(next(d, id, 2), id, 'drawing', 'dancer sketch');
    d = ok(d, { kind: 'back', runId: id });
    expect(runnerView(d, id)!.moves.nextItem!.owes).toEqual([]);
    d = ok(d, { kind: 'nextItem', runId: id, given: [{ name: 'drawing', text: 'something else' }] });
    d = ok(d, { kind: 'done', runId: id });
    expect(seen(d, id, 'drawing')).toEqual(['dancer sketch']);
  });

  it('one Undo puts the place and the values back', () => {
    const { d, id } = inLoop();
    const after = ok(d, { kind: 'nextItem', runId: id, given: [{ name: 'drawing', text: 'dancer sketch' }] });
    expect(json(applyUndo(after, undoEntry(d, after)))).toEqual(json(d));
  });

  it('a loop inside a loop: the inner loop goes to its next item and the outer keeps its place; past the inner’s last, the outer round goes on', () => {
    const d0 = world(
      seq('B', 'Read the book', [step('list', 'List the chapters >chapters'), ref('outer', 'C'), step('sum', 'Sum up {note}')]),
      block('C', 'chapter', 'chapters', [step('split', 'List the sections of {chapter} >sections'), ref('inner', 'S'), step('close', 'Close {chapter}')]),
      block('S', 'section', 'sections', [step('skim', 'Skim {section}'), step('mark', 'Mark it'), step('note', 'Write a note >note')]),
    );
    const r = go(d0, { kind: 'start', routineId: 'B' });
    const id = r.runId!;
    let d = next(listed(r.data, id, 'chapters', ['one', 'two']), id);
    d = next(listed(d, id, 'sections', ['1.1', '1.2']), id);
    expect(here(d, id)).toBe('skim');
    expect(runnerView(d, id)!.moves.nextItem).toEqual({ name: 'section', owes: ['note'], last: false });
    d = ok(d, { kind: 'nextItem', runId: id, given: [{ name: 'note', text: 'n 1.1' }] });
    expect(here(d, id)).toBe('skim');
    expect(eachOf(d, id, 'section')).toMatchObject({ text: '1.2', each: { n: 2, of: 2 } });
    expect(eachOf(d, id, 'chapter')).toMatchObject({ text: 'one', each: { n: 1, of: 2 } });
    d = ok(d, { kind: 'nextItem', runId: id, given: [{ name: 'note', text: 'n 1.2' }] });
    // The inner loop is passed: the outer round goes on at the step after it, still on chapter one.
    expect(here(d, id)).toBe('close');
    expect(eachOf(d, id, 'chapter')).toMatchObject({ text: 'one' });
    expect(seen(d, id, 'note')).toEqual(['n 1.1', 'n 1.2']);
  });

  it('from inside a step broken down within the round: the level is left with the item', () => {
    const d0 = world(
      seq('D', 'Drawing practice', [step('find', 'Find reference photos >photos'), ref('row', 'E'), step('rank', 'Rank the {drawing}')]),
      block('E', 'photo', 'photos', [ref('do', 'X'), step('name', 'Name the drawing >drawing')]),
      seq('X', 'Draw {photo}', [step('x1', 'Rough it in'), step('x2', 'Shade it')], { named: false }),
    );
    let { d, id } = inLoop(d0, ['the dancer', 'the boxer']);
    d = ok(d, { kind: 'stepIn', runId: id });
    expect(here(d, id)).toBe('x1');
    expect(runnerView(d, id)!.moves.nextItem).toMatchObject({ name: 'photo', last: false });
    d = ok(d, { kind: 'nextItem', runId: id, given: [{ name: 'drawing', text: 'dancer sketch' }] });
    expect(here(d, id)).toBe('do');
    expect(run(d, id).frames.length).toBe(2);
    expect(eachOf(d, id, 'photo')).toMatchObject({ text: 'the boxer' });
    d = ok(d, { kind: 'nextItem', runId: id, given: [{ name: 'drawing', text: 'boxer sketch' }] });
    expect(seen(d, id, 'drawing')).toEqual(['dancer sketch', 'boxer sketch']);
  });

  it('a loop that ends a step broken down: past its last item the run lands on that step (Revision 103), not past it', () => {
    const d0 = world(
      seq('F', 'Read the book', [ref('top', 'X')]),
      seq('X', 'Read the book', [step('find', 'List the photos >photos'), ref('row', 'E')], { named: false }),
      block('E', 'photo', 'photos', [step('draw', 'Draw {photo}'), step('name', 'Name it >drawing')]),
    );
    const r = go(d0, { kind: 'start', routineId: 'F' });
    const id = r.runId!;
    let d = ok(r.data, { kind: 'stepIn', runId: id });
    d = next(listed(d, id, 'photos', ['the dancer']), id);
    expect(here(d, id)).toBe('draw');
    d = ok(d, { kind: 'nextItem', runId: id });
    expect(run(d, id).endedAt).toBeFalsy();
    expect(here(d, id)).toBe('top');
    expect(runnerView(d, id)!.returned).toBe(true);
  });

  it('a loop that is the routine’s last step: Next item on the last item ends the run', () => {
    const d0 = world(seq('D', 'Drawing practice', [step('find', 'Find reference photos >photos'), ref('row', 'E')]), block('E', 'photo', 'photos', [step('draw', 'Draw {photo}'), step('name', 'Name it >drawing')]));
    const { d, id } = inLoop(d0, ['the dancer']);
    const r = go(d, { kind: 'nextItem', runId: id });
    expect(r.ok).toBe(true);
    expect(run(r.data, id).endedAt).toBeTruthy();
  });
});
