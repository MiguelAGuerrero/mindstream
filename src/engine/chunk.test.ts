/**
 * Revision 122 (the Focus card, chunked): `runnerView(...).ahead` — the steps after the one the run is on, at this level,
 * that one Next could take with it (at most three, in order). Miguel, 2026-12-14: "peek, then pull in"; a chunk "stays
 * within the current level (one item of a For every, or one thread) and works for plain step lists too. It stops before a
 * decision, a wait, or a step that asks for a value not yet given."
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { Env, Item, place, readRun, Result, runVerb, Verb } from './run';
import { runnerView } from './runView';
import { Data, emptyData, Id, Routine } from './types';

let n = 0;
let t = 0;
beforeEach(() => {
  n = 0;
  t = 0;
});
const env = (): Env => ({ now: new Date(Date.UTC(2026, 11, 14, 9) + 1000 * t++).toISOString(), id: () => `x${++n}` });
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
const wait = (id: string, w = id): Item => ({ id, wait: w }) as Item;
const ref = (id: string, to: string): Item => ({ id, ref: to }) as Item;
const seq = (id: string, words: string, items: Item[], extra: Record<string, unknown> = {}): Routine => ({ id, words, named: true, createdAt: '2026-11-01T00:00:00.000Z', items, ...extra });
const world = (...ss: Routine[]): Data => ({ ...emptyData(), routines: Object.fromEntries(ss.map((s) => [s.id, s])) });
const here = (d: Data, id: Id) => place(d, readRun(d, id)!)!.item?.id;
const start = (d0: Data, routineId = 'H') => {
  const r = go(d0, { kind: 'start', routineId });
  return { d: r.data, id: r.runId! };
};
const aheadAt = (d0: Data) => {
  const { d, id } = start(d0);
  return ahead(d, id);
};
const ahead = (d: Data, id: Id) => (runnerView(d, id)!.ahead ?? []).map((a) => a.words);

describe('ahead: the steps one Next could take with it', () => {
  it('a plain list: the next three steps, then fewer as the end nears', () => {
    const { d, id } = start(world(seq('H', 'Release', [step('a', 'Pull'), step('b', 'Build'), step('c', 'Test'), step('e', 'Tag'), step('f', 'Push')])));
    expect(ahead(d, id)).toEqual(['Build', 'Test', 'Tag']);
    const d2 = ok(ok(ok(d, { kind: 'next', runId: id }), { kind: 'next', runId: id }), { kind: 'next', runId: id });
    expect(ahead(d2, id)).toEqual(['Push']);
    expect(ahead(ok(d2, { kind: 'next', runId: id }), id)).toEqual([]);
  });

  it('stops before a wait, a step that asks for a value not given, a routine and a decision', () => {
    expect(aheadAt(world(seq('H', 'R', [step('a'), step('b'), wait('w', 'the build'), step('c')])))).toEqual(['b']);
    expect(aheadAt(world(seq('H', 'R', [step('a'), step('b', 'Ask >answer'), step('c')])))).toEqual([]);
    expect(aheadAt(world(seq('H', 'R', [step('a'), step('b', 'Mail {who}'), step('c')])))).toEqual([]);
    expect(aheadAt(world(seq('H', 'R', [step('a'), step('b'), ref('r', 'O'), step('c')]), seq('O', 'Other', [step('o1')])))).toEqual(['b']);
    const decision = { id: 'q', text: 'Which way >way', options: ['Left', 'Right'], routes: ['O', 'O'] } as unknown as Item;
    expect(aheadAt(world(seq('H', 'R', [step('a'), decision, step('c')]), seq('O', 'Other', [step('o1')])))).toEqual([]);
  });

  it('a step reading a value already given is taken along', () => {
    let { d, id } = start(world(seq('H', 'R', [step('a', 'Name it >who'), step('b'), step('c', 'Mail {who}')])));
    d = ok(d, { kind: 'value', runId: id, name: 'who', text: 'Ana', item: 'a' });
    expect(ahead(d, id)).toEqual(['b', 'Mail {who}']);
    expect(JSON.stringify(runnerView(d, id)!.ahead![1].parts)).toContain('Ana');
  });

  it('nothing on a wait, a routine row or at the end of the run', () => {
    expect(aheadAt(world(seq('H', 'R', [wait('w'), step('b')])))).toEqual([]);
    expect(aheadAt(world(seq('H', 'R', [ref('r', 'O'), step('b')]), seq('O', 'Other', [step('o1')])))).toEqual([]);
  });

  it('a For every: within the item the run is on — never into the next item', () => {
    const block = seq('E', 'For each feature in {features}', [step('h', 'Assert happy path'), step('g', 'Assert edge cases'), step('w', 'Note what broke')], { named: false, each: { item: 'feature', list: 'features' } });
    let { d, id } = start(world(seq('H', 'Test the release', [step('l', 'List the features >features'), ref('row', 'E')]), block));
    d = ok(d, { kind: 'value', runId: id, name: 'features', text: 'Login\nAlerts', items: ['Login', 'Alerts'], item: 'l' });
    d = ok(d, { kind: 'next', runId: id });
    expect(here(d, id)).toBe('h');
    expect(ahead(d, id)).toEqual(['Assert edge cases', 'Note what broke']);
    d = ok(ok(d, { kind: 'next', runId: id }), { kind: 'next', runId: id });
    expect(here(d, id)).toBe('w');
    expect(ahead(d, id)).toEqual([]);
  });

  it('Next with the chunk lands on the step after the last one pulled in, in one write', () => {
    const { d, id } = start(world(seq('H', 'Release', [step('a'), step('b'), step('c'), step('e')])));
    const r = go(d, { kind: 'next', runId: id, chunk: [{}, {}, {}] });
    expect(r.ok).toBe(true);
    expect(here(r.data, id)).toBe('e');
  });

  it('does not change the data it reads', () => {
    const { d, id } = start(world(seq('H', 'Release', [step('a'), step('b'), step('c')])));
    const before = JSON.stringify(d);
    ahead(d, id);
    expect(JSON.stringify(d)).toBe(before);
  });
});
