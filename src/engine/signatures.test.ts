/**
 * Goals slice 1 (roadmap Revision 51; docs/goals-design.md §12): what a goal's routines need from the engine.
 *
 * 1. A declared signature (`sig: { takes, gives }` on a named routine, opt-in): a call copies in exactly what it takes
 *    and hands back exactly what it gives — including what came from an open place (▤ {name}), which an inferred
 *    signature cannot see. A name both taken and given is passed in and handed back in place (replaced, not added).
 * 2. Bindings on an open place: a ▤ row carries `with` as a call row does, so each piece gets its own input.
 * 3. A carried value in a for each (`carry: [names]` on the block): each round reads what the round before it left,
 *    and the loop leaves the last round's value, not the list of every round's.
 * 4. The inference the design relies on: an edit to a routine mid-run reaches a call entered after it.
 *
 * Expected values come from the design (and the review's probes in reports/goals-design-review.md §0), never from
 * running the engine. Routines without a signature or a carry behave as before: the ported tests stay unchanged.
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { fromBackup, toBackup } from './backup';
import { whatChanged } from './said';
import { applyUndo, undoEntry } from './diff';
import { bindingsOf, callIO, editRoutine, Env, Item, place, readRoutine, readRun, Result, RoutineEdit, runVerb, Verb, visibleValue } from './run';
import { runnerView } from './runView';
import { Data, emptyData, Id, Routine } from './types';
import { nameKey } from './values';

const T0 = Date.UTC(2026, 11, 1, 9, 0, 0);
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
const edit = (d: Data, routineId: Id, e: RoutineEdit): Result => editRoutine(d, routineId, e, env());
const okEdit = (d: Data, routineId: Id, e: RoutineEdit): Data => {
  const r = edit(d, routineId, e);
  expect(r.ok, `${JSON.stringify(e)} refused: ${r.reason}`).toBe(true);
  return r.data;
};
const step = (id: string, text = id): Item => {
  const m = /^(.*?)\s*>(\S.*)$/.exec(text);
  return m ? ({ id, text: m[1], out: m[2] } as Item) : { id, text };
};
const call = (id: string, to: string, extra: Record<string, unknown> = {}): Item => ({ id, ref: to, ...extra }) as Item;
const slot = (id: string, name: string, extra: Record<string, unknown> = {}): Item => ({ id, text: `{${name}}`, slot: true, ...extra }) as Item;
const seq = (id: string, words: string, items: Item[], extra: Record<string, unknown> = {}): Routine => ({ id, words, named: true, createdAt: '2026-11-01T00:00:00.000Z', items, ...extra });
const block = (id: string, item: string, list: string, items: Item[], each: Record<string, unknown> = {}): Routine => seq(id, `For each ${item} in {${list}}`, items, { named: false, each: { item, list, ...each } });
const world = (...ss: Routine[]): Data => ({ ...emptyData(), routines: Object.fromEntries(ss.map((s) => [s.id, s])) });
const run = (d: Data, id: Id) => readRun(d, id)!;
const start = (d: Data, routineId: Id) => {
  const r = go(d, { kind: 'start', routineId });
  expect(r.ok, `start refused: ${r.reason}`).toBe(true);
  return { d: r.data, id: r.runId! };
};
const next = (d: Data, runId: Id, times = 1) => {
  for (let i = 0; i < times; i++) d = ok(d, { kind: 'next', runId });
  return d;
};
const stepIn = (d: Data, runId: Id) => ok(d, { kind: 'stepIn', runId });
const here = (d: Data, id: Id) => place(d, run(d, id))!.item!.id;
const give = (d: Data, runId: Id, name: string, text: string, extra: Record<string, unknown> = {}) => ok(d, { kind: 'value', runId, name, text, item: here(d, runId), ...extra } as Verb);
const list = (d: Data, runId: Id, name: string, items: string[]) => ok(d, { kind: 'value', runId, name, text: items.join('\n'), items, item: here(d, runId) });
const seen = (d: Data, runId: Id, name: string) => visibleValue(d, run(d, runId), nameKey(name))?.items ?? [];
const words = (d: Data, id: Id) => runnerView(d, id)!.step.parts.map((p) => (p.kind === 'blank' ? `{${p.name}}` : p.text)).join('');
const json = (v: unknown) => JSON.parse(JSON.stringify(v));
const undone = (before: Data, after: Data) => json(applyUndo(after, undoEntry(before, after)));

// ───────── 1. Declared signatures ─────────

/**
 * The review's probe 1: Make shapes an outline, then ▤ {finish} runs the routine chosen for finishing, which gives
 * {piece}. Top calls Make, then reads {piece}.
 */
const making = (makeExtra: Record<string, unknown> = {}) =>
  world(
    seq('T', 'Top', [call('mk', 'M'), step('use', 'Show {piece}')]),
    seq('M', 'Make', [step('outline', 'Shape it >outline'), step('pick', 'How will you finish? >finish'), slot('fin', 'finish')], makeExtra),
    seq('F', 'Call it done', [step('ship', 'Put it where it goes >piece')]),
  );
/** Into Make from Top, give the outline, choose Call it done for {finish}, step into it and give the piece. */
const throughMake = (d0: Data) => {
  const s = start(d0, 'T');
  let d = stepIn(s.d, s.id);
  d = next(give(d, s.id, 'outline', 'three parts'), s.id);
  d = next(give(d, s.id, 'finish', 'Call it done', { refs: [{ ref: 'F', name: 'Call it done' }] }), s.id);
  expect(here(d, s.id)).toBe('fin');
  d = stepIn(d, s.id);
  d = give(d, s.id, 'piece', 'the song, v1');
  // Next off Call it done's last step, then off Make's last row: back at Top.
  d = next(d, s.id, 2);
  expect(here(d, s.id)).toBe('use');
  return { d, id: s.id };
};

describe('a declared signature: a call hands back what the routine declares, and only that', () => {
  it('without one (as today): what came from an open place never reaches the caller, and the working values do', () => {
    expect(callIO(making(), 'M')).toEqual({ asks: [], gives: ['outline', 'finish'] });
    const { d, id } = throughMake(making());
    expect(seen(d, id, 'piece')).toEqual([]);
    expect(seen(d, id, 'outline')).toEqual(['three parts']);
  });

  it('with one: callIO is the declaration; the piece comes back; the outline and the chosen way stay inside', () => {
    const d0 = making({ sig: { takes: [], gives: ['piece'] } });
    expect(callIO(d0, 'M')).toEqual({ asks: [], gives: ['piece'] });
    const { d, id } = throughMake(d0);
    expect(seen(d, id, 'piece')).toEqual(['the song, v1']);
    expect(seen(d, id, 'outline')).toEqual([]);
    expect(seen(d, id, 'finish')).toEqual([]);
    expect(words(d, id)).toBe('Show the song, v1');
  });

  it('it takes only what it declares: a name its steps read but it does not take is asked inside, never copied in', () => {
    const d0 = world(
      seq('T', 'Top', [step('a', 'Your aim >aim'), step('s', 'A secret >secret'), call('c', 'R')]),
      seq('R', 'Reach', [step('r1', 'Work toward {aim}'), step('r2', 'Remember {secret}')], { sig: { takes: ['aim'], gives: [] } }),
    );
    const s = start(d0, 'T');
    let d = next(give(s.d, s.id, 'aim', 'a song'), s.id);
    d = next(give(d, s.id, 'secret', 'hum it first'), s.id);
    d = stepIn(d, s.id);
    expect(words(d, s.id)).toBe('Work toward a song');
    d = next(d, s.id);
    expect(seen(d, s.id, 'secret')).toEqual([]);
    expect(words(d, s.id)).toBe('Remember {secret}');
  });

  it('a name both taken and given is passed in and handed back in place: the caller has the new one, not both', () => {
    const d0 = world(
      seq('T', 'Top', [step('a', 'Rough it out >draft'), call('c', 'X'), step('z', 'Look at {draft}')]),
      seq('X', 'Fix a part', [step('x1', 'Change {draft} >draft')], { sig: { takes: ['draft'], gives: ['draft'] } }),
    );
    const s = start(d0, 'T');
    let d = next(give(s.d, s.id, 'draft', 'v1'), s.id);
    d = stepIn(d, s.id);
    expect(words(d, s.id)).toBe('Change v1');
    d = next(give(d, s.id, 'draft', 'v2'), s.id);
    expect(here(d, s.id)).toBe('z');
    expect(seen(d, s.id, 'draft')).toEqual(['v2']);
  });

  it('a routine calling another with a signature lists what that one declares among what it gives', () => {
    const d0 = making({ sig: { takes: ['aim'], gives: ['piece'] } });
    expect(callIO(d0, 'T')).toEqual({ asks: ['aim'], gives: ['piece'] });
  });
});

describe('the signature edit', () => {
  it('sets takes and gives (tidied, once each without case), and clears with neither; one Undo each', () => {
    const d0 = making();
    const d1 = okEdit(d0, 'M', { kind: 'signature', takes: ['  aim ', 'Aim'], gives: ['piece', 'question · open'] });
    expect(d1.routines.M.sig).toEqual({ takes: ['aim'], gives: ['piece', 'question · open'] });
    expect(readRoutine(d1, 'M')!.sig).toEqual({ takes: ['aim'], gives: ['piece', 'question · open'] });
    expect(undone(d0, d1)).toEqual(json(d0));
    const d2 = okEdit(d1, 'M', { kind: 'signature' });
    expect('sig' in d2.routines.M).toBe(false);
    expect(callIO(d2, 'M')).toEqual(callIO(d0, 'M'));
    // The same again changes nothing.
    expect(edit(d1, 'M', { kind: 'signature', takes: ['aim'], gives: ['piece', 'question · open'] }).data).toBe(d1);
  });

  it('refused: a name that is not one; an unnamed sequence; a stored signature this version cannot read (never written over)', () => {
    const d0 = world(seq('M', 'Make', [step('a')]), block('E', 'part', 'parts', [step('b')]));
    expect(edit(d0, 'M', { kind: 'signature', takes: ['{aim}'] }).reason).toBe('cannot');
    expect(edit(d0, 'E', { kind: 'signature', gives: ['piece'] }).reason).toBe('cannot');
    const odd = world(seq('M', 'Make', [step('a')], { sig: 'gives piece' }));
    expect(readRoutine(odd, 'M')!.sig).toBeUndefined();
    expect(edit(odd, 'M', { kind: 'signature', gives: ['piece'] }).reason).toBe('cannot');
  });

  it('a value renamed in the routine is renamed in its signature', () => {
    const d0 = world(seq('M', 'Make', [step('a', 'Shape it >outline'), step('b', 'Use {outline}')], { sig: { takes: [], gives: ['outline'] } }));
    const d1 = okEdit(d0, 'M', { kind: 'renameValue', from: 'outline', to: 'plan' });
    expect(d1.routines.M.sig).toEqual({ takes: [], gives: ['plan'] });
  });

  it('a copy keeps the signature', () => {
    const d0 = making({ sig: { takes: ['aim'], gives: ['piece'] } });
    const d1 = okEdit(d0, 'M', { kind: 'copy', words: 'Make (mine)' });
    const copy = Object.values(d1.routines).find((r) => r.words === 'Make (mine)')!;
    expect(copy.sig).toEqual({ takes: ['aim'], gives: ['piece'] });
  });
});

// ───────── 2. Bindings on an open place ─────────

/**
 * The review's probe 2: For each {part} in {parts}, the open place ▤ {way} runs the routine chosen, which reads {aim}.
 * Without a binding it reads the parent's {aim}; with "{part} as aim" it reads the piece's own.
 */
const pieces = (slotExtra: Record<string, unknown> = {}) =>
  world(
    seq('T', 'Top', [step('a', 'Your aim >aim'), step('w', 'How will you do each part? >way'), step('p', 'The parts >parts'), call('row', 'E')]),
    block('E', 'part', 'parts', [slot('do', 'way', slotExtra)]),
    seq('D', 'Do a part', [step('d1', 'Work on {aim}')]),
  );
const intoFirstPart = (d0: Data) => {
  const s = start(d0, 'T');
  let d = next(give(s.d, s.id, 'aim', 'a song'), s.id);
  d = next(give(d, s.id, 'way', 'Do a part', { refs: [{ ref: 'D', name: 'Do a part' }] }), s.id);
  d = next(list(d, s.id, 'parts', ['the verse', 'the chorus']), s.id);
  expect(here(d, s.id)).toBe('do');
  return { d: stepIn(d, s.id), id: s.id };
};

describe('an open place takes bindings as a call row does', () => {
  it('without one (as today): the routine it runs reads the caller’s value of the same name', () => {
    const { d, id } = intoFirstPart(pieces());
    expect(words(d, id)).toBe('Work on a song');
  });

  it('the bind edit sets one on a ▤ row, and Step in passes it: each piece gets its own aim', () => {
    const d0 = okEdit(pieces(), 'E', { kind: 'bind', item: 'do', input: 'aim', to: { name: 'part' } });
    expect(bindingsOf((d0.routines.E.items as Item[])[0])).toEqual([{ input: 'aim', name: 'part' }]);
    let { d, id } = intoFirstPart(d0);
    expect(words(d, id)).toBe('Work on the verse');
    d = next(d, id);
    expect([here(d, id), run(d, id).frames.length]).toEqual(['do', 2]);
    d = stepIn(d, id);
    expect(words(d, id)).toBe('Work on the chorus');
  });

  it('typed words and "Ask when it runs" bind too; Undo restores the row exactly', () => {
    const d0 = pieces();
    const d1 = okEdit(d0, 'E', { kind: 'bind', item: 'do', input: 'aim', to: { typed: 'the bridge' } });
    const typedIn = intoFirstPart(d1);
    expect(words(typedIn.d, typedIn.id)).toBe('Work on the bridge');
    expect(undone(d0, d1)).toEqual(json(d0));
    const d2 = okEdit(d0, 'E', { kind: 'bind', item: 'do', input: 'aim', to: { ask: true } });
    const { d, id } = intoFirstPart(d2);
    expect(seen(d, id, 'aim')).toEqual([]);
  });

  it('still refused on a plain step', () => {
    expect(edit(pieces(), 'T', { kind: 'bind', item: 'a', input: 'aim', to: { typed: 'x' } }).reason).toBe('not-a-routine');
  });
});

// ───────── 3. A carried value ─────────

/**
 * The review's probe 3: rough it out gives {draft}; then for each {problem} the step changes the draft. Without a carry
 * round 2 cannot see round 1's draft, and the loop leaves every round's. With `carry: ['draft']` each round reads the last.
 */
const fixing = (each: Record<string, unknown> = {}) =>
  world(
    seq('T', 'Make', [step('rough', 'Rough it out >draft'), step('probs', 'The big problems >problem list'), call('row', 'E'), step('end', 'Finish {draft}')]),
    block('E', 'problem', 'problem list', [step('fix', 'Fix {problem} in {draft} >draft')], each),
  );
const throughFixes = (d0: Data) => {
  const s = start(d0, 'T');
  let d = next(give(s.d, s.id, 'draft', 'v0'), s.id);
  d = next(list(d, s.id, 'problem list', ['the intro', 'the ending']), s.id);
  expect(here(d, s.id)).toBe('fix');
  return { d, id: s.id };
};

describe('a for each can carry a value from round to round', () => {
  it('without a carry (as today): round 2 asks again, and the loop leaves every round’s value after the one before it', () => {
    let { d, id } = throughFixes(fixing());
    d = next(give(d, id, 'draft', 'v1'), id);
    expect(seen(d, id, 'draft')).toEqual([]);
    d = next(give(d, id, 'draft', 'v2'), id);
    expect(here(d, id)).toBe('end');
    expect(seen(d, id, 'draft')).toEqual(['v0', 'v1', 'v2']);
  });

  it('with one: round 1 reads the draft from before the loop, round 2 reads round 1’s, and the loop leaves the last', () => {
    let { d, id } = throughFixes(fixing({ carry: ['draft'] }));
    expect(words(d, id)).toBe('Fix the intro in v0');
    d = next(give(d, id, 'draft', 'v1'), id);
    expect(words(d, id)).toBe('Fix the ending in v1');
    d = next(give(d, id, 'draft', 'v2'), id);
    expect(here(d, id)).toBe('end');
    expect(seen(d, id, 'draft')).toEqual(['v2']);
    expect(words(d, id)).toBe('Finish v2');
  });

  it('a run stopped in round 2, saved and read back, carries on with round 1’s draft', () => {
    let { d, id } = throughFixes(fixing({ carry: ['draft'] }));
    d = next(give(d, id, 'draft', 'v1'), id);
    d = fromBackup(toBackup(d, new Date(T0)));
    expect(words(d, id)).toBe('Fix the ending in v1');
    d = next(give(d, id, 'draft', 'v2'), id);
    expect(seen(d, id, 'draft')).toEqual(['v2']);
  });

  it('an empty list passes straight through and leaves the draft as it was', () => {
    const s = start(fixing({ carry: ['draft'] }), 'T');
    let d = next(give(s.d, s.id, 'draft', 'v0'), s.id);
    d = next(list(d, s.id, 'problem list', []), s.id);
    expect(here(d, s.id)).toBe('end');
    expect(seen(d, s.id, 'draft')).toEqual(['v0']);
  });

  it('the carry edit: on a for each block only, names tidied, none takes it away; one Undo', () => {
    const d0 = fixing();
    const d1 = okEdit(d0, 'E', { kind: 'carry', names: [' draft ', 'Draft'] });
    expect(d1.routines.E.each).toEqual({ item: 'problem', list: 'problem list', carry: ['draft'] });
    expect(readRoutine(d1, 'E')!.each!.carry).toEqual(['draft']);
    expect(undone(d0, d1)).toEqual(json(d0));
    const d2 = okEdit(d1, 'E', { kind: 'carry', names: [] });
    expect(d2.routines.E.each).toEqual({ item: 'problem', list: 'problem list' });
    expect(edit(d0, 'T', { kind: 'carry', names: ['draft'] }).reason).toBe('cannot');
    expect(edit(d0, 'E', { kind: 'carry', names: ['problem'] }).reason).toBe('cannot');
  });
});

// ───────── The exit test: a small Make something, by hand ─────────

describe('a small Make something: a draft carried through two fixes, and only the piece handed back', () => {
  const skeleton = () =>
    world(
      seq('G', 'A goal', [step('aim', 'What are you making? >aim'), call('mk', 'M', { with: [{ input: 'aim', name: 'aim' }] }), step('show', 'Share {piece}')]),
      seq(
        'M',
        'Make something',
        [step('rough', 'Rough out {aim} >draft'), step('look', 'What are the big problems? >problem list'), call('row', 'E'), step('pick', 'How will you finish? >finish'), slot('fin', 'finish')],
        { sig: { takes: ['aim'], gives: ['piece'] } },
      ),
      block('E', 'problem', 'problem list', [call('fx', 'X', { with: [{ input: 'aim', name: 'problem' }] })], { carry: ['draft'] }),
      seq('X', 'Fix a part', [step('x1', 'Fix {aim} in {draft} >draft')], { sig: { takes: ['aim', 'draft'], gives: ['draft'] } }),
      seq('F', 'Call it done', [step('f1', 'Put {draft} where it goes >piece')], { sig: { takes: ['draft'], gives: ['piece'] } }),
    );

  it('goes through, and the goal above sees the piece and nothing of the making', () => {
    const s = start(skeleton(), 'G');
    let d = next(give(s.d, s.id, 'aim', 'a song'), s.id);
    d = stepIn(d, s.id);
    expect(words(d, s.id)).toBe('Rough out a song');
    d = next(give(d, s.id, 'draft', 'v0'), s.id);
    d = next(list(d, s.id, 'problem list', ['the intro', 'the ending']), s.id);
    expect(here(d, s.id)).toBe('fx');
    d = stepIn(d, s.id);
    expect(words(d, s.id)).toBe('Fix the intro in v0');
    d = next(give(d, s.id, 'draft', 'v1'), s.id);
    expect(here(d, s.id)).toBe('fx');
    d = stepIn(d, s.id);
    expect(words(d, s.id)).toBe('Fix the ending in v1');
    d = next(give(d, s.id, 'draft', 'v2'), s.id);
    expect(here(d, s.id)).toBe('pick');
    d = next(give(d, s.id, 'finish', 'Call it done', { refs: [{ ref: 'F', name: 'Call it done' }] }), s.id);
    d = stepIn(d, s.id);
    expect(words(d, s.id)).toBe('Put v2 where it goes');
    d = next(give(d, s.id, 'piece', 'song v1, on the web'), s.id, 2);
    expect(here(d, s.id)).toBe('show');
    expect(words(d, s.id)).toBe('Share song v1, on the web');
    for (const name of ['draft', 'problem list', 'finish']) expect(seen(d, s.id, name)).toEqual([]);
  });

  it('it survives a backup round trip: the signature, the bindings on calls and the carry', () => {
    const d0 = skeleton();
    expect(json(fromBackup(toBackup(d0, new Date(T0))))).toEqual(json(d0));
  });
});

// ───────── 4. An edit mid-run reaches a call entered after it ─────────

describe('an edit to a routine mid-run reaches a call entered after it', () => {
  it('a step added to Fix a part while the run is before the call shows when the call is stepped into', () => {
    const d0 = world(seq('T', 'Top', [step('a', 'First'), call('c', 'X')]), seq('X', 'Fix a part', [step('x1', 'Change it')]));
    const s = start(d0, 'T');
    let d = okEdit(s.d, 'X', { kind: 'addStep', text: 'Who paid for this?', after: null });
    d = stepIn(next(d, s.id), s.id);
    expect(words(d, s.id)).toBe('Who paid for this?');
  });
});

describe('what the notice says', () => {
  it('names a signature set or cleared, and what a for each carries', () => {
    const d = making();
    expect(whatChanged(d, { kind: 'editRoutine', routineId: 'M', edit: { kind: 'signature', takes: ['aim'], gives: ['piece'] } })).toBe('Changed what “Make” takes and gives');
    expect(whatChanged(d, { kind: 'editRoutine', routineId: 'M', edit: { kind: 'signature' } })).toBe('“Make” takes and gives what its steps do');
    expect(whatChanged(fixing(), { kind: 'editRoutine', routineId: 'E', edit: { kind: 'carry', names: ['draft'] } })).toBe('It carries {draft} from round to round');
  });
});
