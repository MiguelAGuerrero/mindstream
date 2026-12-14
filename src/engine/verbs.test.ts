/**
 * Roadmap Revision 120: a step's verb offers the routines that do it. "Skim the chapter" and "Skim the page" share the
 * verb "skim"; a kept routine, or a "To skim a {text}:" block written inside any routine, is offered at either, handed
 * what follows the verb. Expected behaviour comes from the decision (Miguel, 2026-12-14), never from running the code.
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { editRoutine, Env, runVerb } from './run';
import { Data, emptyData, Id } from './types';
import { doersOf, doesVerb, handedOf, sameVerb, verbOf, verbSpan } from './verbs';

let n = 0;
beforeEach(() => {
  n = 0;
});
const env = (): Env => ({ now: '2026-12-14T10:00:00.000Z', id: () => `v${++n}` });

function routine(d: Data, words: string, steps: string[], takes?: string[]): { d: Data; id: Id } {
  const made = runVerb(d, { kind: 'new', words }, env());
  expect(made.ok).toBe(true);
  let next = made.data;
  const id = made.routineId!;
  for (const text of steps) next = editRoutine(next, id, { kind: 'addStep', text }, env()).data;
  if (takes) next = editRoutine(next, id, { kind: 'signature', takes, gives: [] }, env()).data;
  return { d: next, id };
}
/** A "To …:" block written inside `owner` (the engine's `local` edit, Revision 118), with its steps. */
function block(d: Data, owner: Id, words: string, steps: string[], takes: string[]): { d: Data; id: Id } {
  const r = editRoutine(d, owner, { kind: 'local', words }, env());
  expect(r.ok).toBe(true);
  const id = Object.values(r.data.routines).find((x) => x.local === true && x.words === words)!.id;
  let next = r.data;
  for (const text of steps) next = editRoutine(next, id, { kind: 'addStep', text }, env()).data;
  next = editRoutine(next, id, { kind: 'signature', takes, gives: [] }, env()).data;
  return { d: next, id };
}

describe('the verb of a step', () => {
  it('is its first word, lower case', () => {
    expect(verbOf('Skim the chapter')).toBe('skim');
    expect(verbOf('  skim, then stop')).toBe('skim');
  });
  it('is none when the step opens on a value, an article or nothing', () => {
    expect(verbOf('{chapter} first')).toBeUndefined();
    expect(verbOf('The chapter')).toBeUndefined();
    expect(verbOf('')).toBeUndefined();
    expect(verbOf(undefined)).toBeUndefined();
  });
  it('matches its simple forms', () => {
    for (const w of ['skims', 'skimming', 'skimmed']) expect(sameVerb('skim', w)).toBe(true);
    expect(sameVerb('note', 'notes')).toBe(true);
    expect(sameVerb('note', 'noting')).toBe(true);
    expect(sameVerb('note', 'noted')).toBe(true);
    expect(sameVerb('study', 'studies')).toBe(true);
    expect(sameVerb('skim', 'scan')).toBe(false);
    expect(sameVerb('read', 'reach')).toBe(false);
  });
});

describe('what a step hands the routine that does its verb', () => {
  it('is the words after the verb, as typed', () => {
    expect(handedOf('Skim the chapter')).toEqual({ typed: 'the chapter' });
  });
  it('is a value by its name when the words after the verb hold one', () => {
    expect(handedOf('Skim the {chapter}')).toEqual({ name: 'chapter' });
  });
  it('is nothing when the verb is all there is', () => {
    expect(handedOf('Skim')).toBeUndefined();
  });
});

describe('the routines that do a step\'s verb', () => {
  it('are the kept routines whose words start with the same verb', () => {
    let { d } = routine(emptyData(), 'Skim a text', ['Read the headings', 'Note the words that repeat'], ['text']);
    ({ d } = routine(d, 'Read a paper', ['Open it']));
    const found = doersOf(d, 'Skim the chapter');
    expect(found.map((r) => r.words)).toEqual(['Skim a text']);
    expect(found[0]).toMatchObject({ local: false, takes: ['text'], steps: ['Read the headings', 'Note the words that repeat'] });
  });
  it('match the verb in any of its forms', () => {
    const { d } = routine(emptyData(), 'Skimming a text', ['Read the headings']);
    expect(doersOf(d, 'Skim the page').map((r) => r.words)).toEqual(['Skimming a text']);
  });
  it('include a "To …:" block written inside another routine, saying where it was written', () => {
    let { d, id: paper } = routine(emptyData(), 'Read a paper', ['Open it']);
    ({ d } = block(d, paper, 'Skim a text', ['Read the headings'], ['text']));
    const found = doersOf(d, 'Skim the chapter');
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ words: 'Skim a text', local: true, from: 'Read a paper', takes: ['text'] });
  });
  it('keep a block offered once the routine it was written in is removed (Revision 120: it lives on)', () => {
    let { d, id: paper } = routine(emptyData(), 'Read a paper', ['Open it']);
    ({ d } = block(d, paper, 'Skim a text', ['Read the headings'], ['text']));
    d = editRoutine(d, paper, { kind: 'removeRoutine' }, env()).data;
    expect(d.routines[paper].removedAt).toBeTruthy();
    expect(doersOf(d, 'Skim the chapter').map((r) => r.words)).toEqual(['Skim a text']);
  });
  it('leave out removed routines, empty ones, a goal\'s own copies and the ones asked to be left out', () => {
    let { d, id: gone } = routine(emptyData(), 'Skim old', ['A step']);
    d = editRoutine(d, gone, { kind: 'removeRoutine' }, env()).data;
    ({ d } = routine(d, 'Skim nothing', []));
    const own = routine(d, 'Skim for a goal', ['A step']);
    d = { ...own.d, routines: { ...own.d.routines, [own.id]: { ...own.d.routines[own.id], ownedBy: 'goal-1' } } };
    const self = routine(d, 'Skim this', ['A step']);
    d = self.d;
    expect(doersOf(d, 'Skim the chapter', [self.id])).toEqual([]);
  });
  it('are none for a step with no verb', () => {
    const { d } = routine(emptyData(), 'Skim a text', ['A step']);
    expect(doersOf(d, '{chapter} first')).toEqual([]);
  });
  it('say how many routines already use each, most used first', () => {
    let { d, id: a } = routine(emptyData(), 'Skim a text', ['A step']);
    ({ d } = routine(d, 'Skim notes', ['A step']));
    const user = routine(d, 'Study', ['Skim it']);
    d = editRoutine(user.d, user.id, { kind: 'addCall', routine: a }, env()).data;
    const found = doersOf(d, 'Skim the chapter');
    expect(found.map((r) => [r.words, r.uses])).toEqual([
      ['Skim a text', 1],
      ['Skim notes', 0],
    ]);
  });
});

describe('whether a routine by its name does a step\'s verb', () => {
  it('is whether their first words are the same verb', () => {
    expect(doesVerb('Skim the chapter', 'Skimming a text')).toBe(true);
    expect(doesVerb('Skim the chapter', 'Read a text')).toBe(false);
    expect(doesVerb('{x} first', 'Skim a text')).toBe(false);
  });
});

describe('a step that opens on an adverb ("Quickly skim the chapter")', () => {
  it('has the word after the adverb as its verb, and hands what follows that', () => {
    expect(verbOf('Quickly skim the chapter')).toBe('skim');
    expect(handedOf('Quickly skim the chapter')).toEqual({ typed: 'the chapter' });
    expect(doesVerb('Carefully skim it', 'Skim a text')).toBe(true);
  });
  it('keeps a verb that ends in -ly as the verb', () => {
    expect(verbOf('Apply the patch')).toBe('apply');
    expect(verbOf('Reply to the email')).toBe('reply');
    expect(verbOf('Rally the team')).toBe('rally');
  });
  it('says where the verb stands in the words', () => {
    expect(verbSpan('  Quickly skim the chapter')).toEqual({ start: 10, end: 14, verb: 'skim' });
    expect(verbSpan('Skim the chapter')).toEqual({ start: 0, end: 4, verb: 'skim' });
    expect(verbSpan('Quickly')).toBeUndefined();
    expect(verbSpan('The chapter')).toBeUndefined();
  });
});

// Revision 120's follow-up (Miguel: "matching a verb anywhere in the step"): the first word while a routine does it,
// else the first later word one does; never a value, quoted words, or a word after "a", "the", "my" (a thing).
describe('a verb anywhere in the step', () => {
  const names = ['Skim a text', 'List the points'];
  it('is the first later word a routine does when none does the first word', () => {
    expect(verbSpan('Before class, skim the chapter', names)).toEqual({ start: 14, end: 18, verb: 'skim' });
    expect(handedOf('Before class, skim the chapter', names)).toEqual({ typed: 'the chapter' });
    expect(verbOf('Go back and skimming it again', names)).toBe('skimming');
  });
  it('is the first word while a routine does it, and the first word with no routine doing any', () => {
    expect(verbOf('List what to skim', names)).toBe('list');
    expect(verbOf('Open the book and read', names)).toBe('open');
    expect(verbOf('Open the book and read')).toBe('open');
  });
  it('is never a value, quoted words, or a word after an article or a possessive', () => {
    expect(verbOf('Make a list of {skim}', names)).toBe('make');
    expect(verbOf('Open "skim the page"', names)).toBe('open');
    expect(verbOf('Read my skim notes', names)).toBe('read');
  });
  it('is found by doersOf, and doesVerb, wherever it stands', () => {
    let { d } = routine(emptyData(), 'Skim a text', ['Read the headings'], ['text']);
    expect(doersOf(d, 'Before class, skim the chapter').map((r) => r.words)).toEqual(['Skim a text']);
    expect(doersOf(d, 'Make a skim of it')).toEqual([]);
    expect(doesVerb('Then skim the chapter', 'Skim a text')).toBe(true);
  });
});
