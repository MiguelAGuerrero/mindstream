/**
 * Revision 103 (Miguel, 2026-12-07): finishing the last smaller step of a step broken down goes back to that step, not
 * past it. "You're done when the entire context stack is empty": the step itself is closed by its own press ("Done with
 * <step>"), one level at a time, and the run ends only when its top level is. A call, a for each and an In any order
 * block are passed as before; Step out ("Finish <step>") still finishes the level and goes on.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { Env, Item, readRun, Result, runVerb, Verb } from './run';
import { panelView, runnerView } from './runView';
import { Data, emptyData, Id, Routine } from './types';

let n = 0;
beforeEach(() => {
  n = 0;
});
const env = (): Env => ({ now: '2026-12-07T10:00:00.000Z', id: () => `n${++n}` });
const step = (id: string): Item => ({ id, text: id }) as Item;
const ref = (id: string, to: string): Item => ({ id, ref: to });
const seq = (id: string, items: Item[], extra: Record<string, unknown> = {}): Routine => ({ id, words: id, named: true, createdAt: '2026-11-01T00:00:00.000Z', items, ...extra });
const inner = (id: string, items: Item[]): Routine => seq(id, items, { named: false });
const world = (...ss: Routine[]): Data => ({ ...emptyData(), routines: Object.fromEntries(ss.map((s) => [s.id, s])) });
const go = (d: Data, v: Verb): Result => {
  const r = runVerb(d, v, env());
  expect(r.ok, `${JSON.stringify(v)} refused: ${r.reason}`).toBe(true);
  return r;
};
const start = (d: Data, routineId: Id): { d: Data; runId: Id } => {
  const r = go(d, { kind: 'start', routineId });
  return { d: r.data, runId: r.runId! };
};
const on = (d: Data, runId: Id) => runnerView(d, runId)!;
const press = (d: Data, runId: Id) => go(d, { kind: 'next', runId }).data;
const stepIn = (d: Data, runId: Id) => go(d, { kind: 'stepIn', runId }).data;

/** A focus "Write the essay" broken down into outline, draft; draft broken down again into intro, body. */
const essay = (): Data => world(seq('R', [ref('W', 'w')]), inner('w', [step('outline'), ref('D', 'dd')]), inner('dd', [step('intro'), step('body')]));

describe('Revision 103: Next after the last smaller step goes back to the step broken down', () => {
  it('lands on the step itself, one level at a time; the run ends only when its top level is done', () => {
    let { d, runId } = start(essay(), 'R');
    d = stepIn(d, runId);
    expect(on(d, runId).step.words).toBe('outline');
    d = press(d, runId);
    expect(on(d, runId).step.words).toBe('dd');
    d = stepIn(d, runId);
    expect(on(d, runId).step.words).toBe('intro');
    d = press(d, runId);
    // On the last smaller step, Next does not end anything: it says Next, and "then:" is the step broken down.
    expect(on(d, runId)).toMatchObject({ step: { words: 'body' }, next: 'next', ends: false });
    expect(panelView(d, runId)!.then).toBe('dd');
    d = press(d, runId);
    // Back on "draft" (the inner step broken down), marked as returned to.
    expect(on(d, runId)).toMatchObject({ step: { words: 'dd' }, returned: true, depth: 2, ends: false });
    d = press(d, runId);
    expect(on(d, runId)).toMatchObject({ step: { words: 'w' }, returned: true, depth: 1, ends: true, next: 'done' });
    expect(readRun(d, runId)!.endedAt).toBeUndefined();
    d = press(d, runId);
    expect(readRun(d, runId)!.endedAt).toBeDefined();
  });

  it('a step not yet stepped into is not "returned"; the mark goes once the run moves off it, and survives a reload', () => {
    let { d, runId } = start(world(seq('R', [step('a'), ref('B', 'bb'), step('c')]), inner('bb', [step('b1')])), 'R');
    d = press(d, runId);
    expect(on(d, runId)).toMatchObject({ step: { words: 'bb' } });
    expect(on(d, runId).returned).toBeUndefined();
    d = stepIn(d, runId);
    d = press(d, runId);
    expect(on(d, runId)).toMatchObject({ step: { words: 'bb' }, returned: true });
    // Stored on the run: read back as written (a reload).
    const reloaded = JSON.parse(JSON.stringify(d));
    expect(on(reloaded, runId).returned).toBe(true);
    d = press(d, runId);
    expect(on(d, runId)).toMatchObject({ step: { words: 'c' } });
    expect(on(d, runId).returned).toBeUndefined();
    // Back onto it: not returned (its smaller steps are gone over again by stepping in).
    d = go(d, { kind: 'back', runId }).data;
    expect(on(d, runId).returned).toBeUndefined();
  });

  it('Step out ("Finish <step>") still finishes the step and goes on past it', () => {
    let { d, runId } = start(world(seq('R', [ref('B', 'bb'), step('c')]), inner('bb', [step('b1'), step('b2')])), 'R');
    d = stepIn(d, runId);
    expect(on(d, runId).step.words).toBe('b1');
    d = go(d, { kind: 'done', runId }).data;
    expect(on(d, runId).step.words).toBe('c');
  });

  it('a called routine is passed as before: Next after its last step goes on after the call', () => {
    let { d, runId } = start(world(seq('R', [ref('C', 'Q'), step('c')]), seq('Q', [step('q1')])), 'R');
    expect(on(d, runId).step.words).toBe('Q');
    d = stepIn(d, runId);
    d = press(d, runId);
    expect(on(d, runId).step.words).toBe('c');
  });
});
