/**
 * Mindstream slice 1: the rules the runbook app kept in its store, now pure (`policy.ts`). Expected values come from
 * the store's own comments and the owner's rulings it cites (P-95: no Undo for moving through a run; P-102: none for
 * Done; one thing runs at a time), not from running the code.
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { applyUndo, undoEntry } from './diff';
import { beginDraft, draftEdit, draftOf } from './draft';
import { oneAtATime, runGuarded, runningElsewhere, takeUndo, typingKeeps, undoAfter, undoModeFor, Action } from './policy';
import { editRoutine, Env, Item, readRun, Result, runVerb, Verb } from './run';
import { Data, emptyData, Id, Routine } from './types';

const T0 = Date.UTC(2026, 10, 30, 9, 0, 0);
let n = 0;
let t = 0;
beforeEach(() => {
  n = 0;
  t = 0;
});
const env = (): Env => ({ now: new Date(T0 + 1000 * t++).toISOString(), id: () => `x${++n}` });
const step = (id: string, text = id): Item => ({ id, text });
const seq = (id: string, words: string, items: Item[]): Routine => ({ id, words, named: true, createdAt: '2026-11-01T00:00:00.000Z', items });
const world = (...ss: Routine[]): Data => ({ ...emptyData(), routines: Object.fromEntries(ss.map((s) => [s.id, s])) });
const json = (v: unknown) => JSON.parse(JSON.stringify(v));

/** The store's `act`, reduced to its Undo: the engine's result and what it leaves in the slot. */
function act(d: Data, action: Verb, opts: Parameters<typeof undoModeFor>[2] = {}, valueUndoInSlot = false) {
  const mode = undoModeFor(d, action, opts);
  const r: Result = runVerb(d, action, env());
  return { r, mode, out: undoAfter(d, action, r, mode, valueUndoInSlot) };
}
const started = (d: Data, routineId: Id) => {
  const r = runVerb(d, { kind: 'start', routineId }, env());
  expect(r.ok).toBe(true);
  return { d: r.data, id: r.runId! };
};

describe('Undo: moving through a run leaves none', () => {
  it('Start, Next (mid-run), Step in, Back, Pause, Resume, Home: the slot is cleared, with nothing in it', () => {
    const { d, id } = started(world(seq('R', 'Report', [step('a'), step('b'), step('c')])), 'R');
    const next = act(d, { kind: 'next', runId: id });
    expect(next.mode).toBe('ends');
    expect(next.out).toMatchObject({ slot: 'clear', ended: false });
    expect(next.out.entry).toBeUndefined();
    const back = act(next.r.data, { kind: 'back', runId: id });
    expect(back.out.slot).toBe('clear');
    const pause = act(back.r.data, { kind: 'pause', runId: id });
    expect(pause.out.slot).toBe('clear');
    const resume = act(pause.r.data, { kind: 'resume', runId: id });
    expect(resume.out.slot).toBe('clear');
    expect(undoModeFor(d, { kind: 'stepIn', runId: id })).toBe('clear');
    expect(undoModeFor(d, { kind: 'home', runId: id })).toBe('clear');
    expect(undoModeFor(d, { kind: 'plan', runId: id })).toBe('clear');
    expect(undoModeFor(world(), { kind: 'start', routineId: 'R' })).toBe('clear');
  });

  it('a Start or Resume that kept words open in Plan leaves the slot alone', () => {
    expect(undoModeFor(world(), { kind: 'start', routineId: 'R' }, { keepUndo: true })).toBe('keep');
    expect(undoModeFor(world(), { kind: 'resume', runId: 'r' }, { keepUndo: true })).toBe('keep');
  });

  it('the pause reason, as typed, leaves the slot alone', () => {
    expect(undoModeFor(world(), { kind: 'reason', runId: 'r', text: 'x' })).toBe('keep');
  });
});

describe('Undo: what loses or reshapes something leaves one', () => {
  it('Jump to, Start over, New, a label, the queue, a task, the values sheet: set', () => {
    const d = world();
    const set: Action[] = [
      { kind: 'jump', runId: 'r', to: { level: 0, item: 'a' } as never },
      { kind: 'restart', runId: 'r', level: 0 },
      { kind: 'new', words: 'Report' },
      { kind: 'setLabel', runId: 'r', label: 'x' },
      { kind: 'queue', runId: 'r', to: 'top' },
      { kind: 'push', routineId: 'R' },
      { kind: 'pushPart', runId: 'r', level: 0, part: 'p' },
      { kind: 'unqueue', runId: 'r', part: 'p' },
      { kind: 'task', words: 'Call the bank' },
      { kind: 'taskWords', runId: 'r', words: 'x' },
      { kind: 'taskOff', runId: 'r', how: 'done' },
      { kind: 'done', runId: 'r' },
      { kind: 'value', runId: 'r', name: 'x', text: 'y' },
      { kind: 'editRoutine', routineId: 'R', edit: { kind: 'addStep', text: 'b' } as never },
      { kind: 'next', runId: 'r', chunk: [{}, {}] as never },
    ];
    for (const a of set) expect(undoModeFor(d, a), a.kind).toBe('set');
  });

  it('New leaves an Undo that takes the routine away whole', () => {
    const d0 = world();
    const { r, out } = act(d0, { kind: 'new', words: 'Report' });
    expect(out.slot).toBe('set');
    expect(json(applyUndo(r.data, out.entry!))).toEqual(json(d0));
  });

  it('a Plan edit (as the store runs `editRoutine`) leaves an Undo that puts the routine back', () => {
    const d0 = world(seq('R', 'Report', [step('a')]));
    const action: Action = { kind: 'editRoutine', routineId: 'R', edit: { kind: 'addStep', text: 'Check the figures' } };
    const r = editRoutine(d0, 'R', { kind: 'addStep', text: 'Check the figures' }, env());
    const out = undoAfter(d0, action, r, undoModeFor(d0, action));
    expect(out.slot).toBe('set');
    expect(json(applyUndo(r.data, out.entry!))).toEqual(json(d0));
  });

  it('values a move cleared, or typed over, are never cleared silently: the move leaves an Undo', () => {
    const d0 = world(seq('R', 'Report', [step('a')]));
    const d1 = { ...d0, routines: { ...d0.routines } };
    const back: Action = { kind: 'back', runId: 'r' };
    expect(undoAfter(d0, back, { ok: true, data: d1, cleared: ['topic', 'Topic'] }, 'clear')).toMatchObject({ slot: 'set', cleared: ['topic'] });
    expect(undoAfter(d0, { kind: 'next', runId: 'r' }, { ok: true, data: d1, changed: ['topic'] }, 'ends')).toMatchObject({ slot: 'set', changed: ['topic'] });
  });

  it('a write that folded this-run changes into the routine leaves an Undo, whatever the verb (Plan included)', () => {
    const d0 = world();
    const d1 = { ...d0 };
    expect(undoAfter(d0, { kind: 'plan', runId: 'r' }, { ok: true, data: d1, folded: 'Report' }, 'clear').slot).toBe('set');
    expect(undoAfter(d0, { kind: 'plan', runId: 'r' }, { ok: true, data: d1 }, 'clear').slot).toBe('clear');
    expect(undoAfter(d0, { kind: 'resume', runId: 'r' }, { ok: true, data: d1, folded: 'Report' }, 'clear').slot).toBe('set');
  });
});

describe('Undo: none after a finished run (Done is final)', () => {
  it('Next off the last step ends the run: no Undo, the slot is cleared', () => {
    const { d, id } = started(world(seq('R', 'Report', [step('a')])), 'R');
    const { r, out } = act(d, { kind: 'next', runId: id });
    expect(r.said?.kind).toBe('ended');
    expect(out).toMatchObject({ slot: 'clear', ended: true });
    expect(out.entry).toBeUndefined();
  });

  it('Done with the whole run (a paused run’s “End this run”): no Undo', () => {
    const s = started(world(seq('R', 'Report', [step('a'), step('b')])), 'R');
    const id = s.id;
    const d = runVerb(s.d, { kind: 'pause', runId: id }, env()).data;
    const { r, out } = act(d, { kind: 'done', runId: id, whole: true });
    expect(r.said?.kind).toBe('ended');
    expect(out.slot).toBe('clear');
    expect(out.entry).toBeUndefined();
  });
});

describe('Undo: what leaves the slot as it is', () => {
  it('a refusal, and a write that changed nothing', () => {
    const d = world();
    expect(undoAfter(d, { kind: 'next', runId: 'r' }, { ok: false, data: d, reason: 'gone' }, 'ends').slot).toBe('keep');
    expect(undoAfter(d, { kind: 'new', words: 'x' }, { ok: true, data: d }, 'set').slot).toBe('keep');
  });

  it('a Start that answered with the run it made already makes nothing to take back', () => {
    const { d, id } = started(world(seq('R', 'Report', [step('a')])), 'R');
    const after = { ...d, runs: { ...d.runs } };
    expect(undoAfter(d, { kind: 'start', routineId: 'R' }, { ok: true, data: after, runId: id }, 'set').slot).toBe('clear');
  });

  it('P-96 audit F3: a value typed over in the step’s field keeps its Undo through the Next or Step in that follows', () => {
    const { d, id } = started(world(seq('R', 'Report', [step('a'), step('b'), step('c')])), 'R');
    expect(act(d, { kind: 'next', runId: id }, {}, true).out.slot).toBe('keep');
    expect(act(d, { kind: 'pause', runId: id }, {}, true).out.slot).toBe('clear');
  });

  it('typing a value keeps the slot, unless the Undo there puts back In any order parts', () => {
    expect(typingKeeps(undefined, 'r')).toBe('keep');
    const plain = { threads: {}, activities: {}, routines: {}, runs: { r: { before: { frames: [{ seq: 'R', at: 'a', round: 1 }] }, after: { frames: [{ seq: 'R', at: 'b', round: 1 }] } } } } as never;
    expect(typingKeeps(plain, 'r')).toBe('keep');
    const parts = { threads: {}, activities: {}, routines: {}, runs: { r: { before: { frames: [{ seq: 'R', at: 'a', round: 1, parts: {} }] }, after: { frames: [{ seq: 'R', at: 'a', round: 1, parts: { p: {} } }] } } } } as never;
    expect(typingKeeps(parts, 'r')).toBe('clear');
    expect(typingKeeps(parts, 'other')).toBe('keep');
    expect(undoModeFor(world(), { kind: 'value', runId: 'r', name: 'x', text: 'y' }, { typing: true, undo: parts })).toBe('clear');
    expect(undoModeFor(world(), { kind: 'value', runId: 'r', name: 'x', text: 'y' }, { typing: true })).toBe('keep');
  });
});

describe('takeUndo', () => {
  it('puts the records back; the slot is then empty', () => {
    const d0 = world(seq('R', 'Report', [step('a')]));
    const r = runVerb(d0, { kind: 'new', words: 'Plan the week' }, env());
    const back = takeUndo(r.data, undoEntry(d0, r.data));
    expect(json(back.data)).toEqual(json(d0));
    expect(back.next).toBeUndefined();
  });

  it('inside a draft, Undo goes back step by step: the edit before is the next Undo, by its words', () => {
    const d0 = world(seq('R', 'Report', [step('a', 'Gather')]));
    const b = beginDraft(d0, 'R', env());
    const e1 = draftEdit(b.data, 'R', { seq: 'R', edit: { kind: 'addStep', text: 'Write' } }, env());
    const e2 = draftEdit(e1.data, 'R', { seq: 'R', edit: { kind: 'addStep', text: 'Send' } }, env());
    expect(e2.ok).toBe(true);
    const u = takeUndo(e2.data, undoEntry(e1.data, e2.data), 'R');
    expect(draftOf(u.data, 'R')!.log).toHaveLength(1);
    expect(u.next?.said).toBe('Added “Write”');
    const u2 = takeUndo(u.data, u.next!.entry, 'R');
    expect(draftOf(u2.data, 'R')!.log).toHaveLength(0);
    expect(u2.next).toBeUndefined();
  });
});

describe('One thing runs at a time', () => {
  const two = () => {
    const d0 = world(seq('A', 'Apply', [step('a1'), step('a2')]), seq('B', 'Budget', [step('b1'), step('b2')]));
    const a = started(d0, 'A');
    const paused = runVerb(a.d, { kind: 'pause', runId: a.id }, env()).data;
    const b = started(paused, 'B');
    const bPaused = runVerb(b.d, { kind: 'pause', runId: b.id }, env()).data;
    const aRunning = runVerb(bPaused, { kind: 'resume', runId: a.id }, env()).data;
    return { d: aRunning, a: a.id, b: b.id };
  };

  it('the engine alone lets Resume take the status and put the running run down — why the rule is needed', () => {
    const { d, a, b } = two();
    const r = runVerb(d, { kind: 'resume', runId: b }, env());
    expect(r.ok).toBe(true);
    expect(readRun(r.data, a)!.status).not.toBe('running');
  });

  it('Resume of another run while one is running: refused, naming what is running; nothing written', () => {
    const { d, a, b } = two();
    expect(runningElsewhere(d, b)).toEqual({ runId: a, name: 'Apply' });
    const r = runGuarded(d, { kind: 'resume', runId: b }, env());
    expect(r).toMatchObject({ ok: false, reason: 'running', running: { runId: a, name: 'Apply' } });
    expect(r.data).toBe(d);
  });

  it('Jump to in another run while one is running: refused', () => {
    const { d, a, b } = two();
    const r = oneAtATime(d, { kind: 'jump', runId: b, to: { level: 0, item: 'b2' } as never });
    expect(r).toMatchObject({ ok: false, reason: 'running', running: { runId: a } });
  });

  it('Resume of the run that is running: answered with it, nothing written', () => {
    const { d, a } = two();
    const r = runGuarded(d, { kind: 'resume', runId: a }, env());
    expect(r).toMatchObject({ ok: true, runId: a });
    expect(r.data).toBe(d);
  });

  it('a second Start of the routine whose run is running: that run, nothing written', () => {
    const { d, a } = two();
    const r = runGuarded(d, { kind: 'start', routineId: 'A' }, env());
    expect(r).toMatchObject({ ok: true, runId: a });
    expect(r.data).toBe(d);
  });

  it('after Pause, the other run can be resumed', () => {
    const { d, a, b } = two();
    const paused = runGuarded(d, { kind: 'pause', runId: a }, env()).data;
    expect(runningElsewhere(paused)).toBeUndefined();
    const r = runGuarded(paused, { kind: 'resume', runId: b }, env());
    expect(r.ok).toBe(true);
    expect(readRun(r.data, b)!.status).toBe('running');
  });

  it('other verbs are the engine’s to decide', () => {
    const { d, b } = two();
    expect(oneAtATime(d, { kind: 'next', runId: b })).toBeUndefined();
    expect(oneAtATime(d, { kind: 'new', words: 'x' })).toBeUndefined();
  });
});
