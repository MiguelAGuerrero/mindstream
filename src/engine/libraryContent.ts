/**
 * P-104 (B-17 slice 1), P-106 (slice 3): the library's content — the methods and templates that ship with the app,
 * written from the discovery file's "The library, in three layers" (`docs/product/discovery/2026-11-27-standard-library.md`)
 * in its closed vocabulary and house style (`docs/product/library.md`). Read-only: it is never written into the person's
 * data until they Copy (`library.ts`), and an app update replaces it whole without reaching into a copy.
 *
 * Written here in a small notation and built into **the export format** (`LIBRARY_BACKUP`, a backup file's shape:
 * `{ app, exportedAt, data }`), which `library.ts` reads through the import check (`fromBackup`) as an import would.
 * `library.test.ts` fails the build if any routine here fails that check or the house style.
 *
 * Notation: a step is its words, `>name` at the end for the name it gives (as Plan's "Gives…"; `>name*`: a list, one per
 * line); `{ wait }` is a wait (something done or happening outside the app); a call names the
 * routine by its id here, its inputs `{ input: '{name}' }` (a name given above, `with {name} as input`) or
 * `{ input: 'words' }` (typed at the call); `each` is a for each over a list given above, or (`kept`) its own list kept in
 * the routine; `any` is In any order, each part a step broken down; `slot` is a routine row whose routine is a value.
 */
import type { Backup } from './backup';
import { eachWords } from './run';
import { DATA_VERSION, Id, Routine } from './types';

export type Line =
  | string
  | { call: Id; with?: Record<string, string> }
  | { each: string; list: string; kept?: true; carry?: string[]; steps: Line[] }
  | { any: { part: string; steps: Line[] }[] }
  | { slot: string }
  /** Goals slice 6: a wait — something to do or happen outside the app ("It's happened" to go on). */
  | { wait: string }
  /** Revision 64: one question (`>name` as a string step), with a follow-up shown under it as a hint, never asked for. */
  | { ask: string; hint?: string }
  /** Revision 64: consecutive one-answer steps shown together as one form (each its own step and value; the engine is unchanged). */
  | { form: Line[] };

export interface LibraryDef {
  id: Id;
  /** Verb-first; a template's blank is "▢" ("Learn ▢"). */
  name: string;
  /** The heading it sits under in the library view. */
  heading: string;
  /** B-17 (2026-11-28): the one short line on what it is for. */
  for: string;
  /** What it hands back to a caller (its signature's gives): at most two of the names it gives. */
  gives: string[];
  /** A template: copied per aim, named by the person (`Copy…`); `stem` is what the Name field starts with. */
  template?: { stem: string };
  /** Goals slice 4: its declared signature (`sig` on the routine): what a call copies in and hands back. */
  sig?: { takes: string[]; gives: string[] };
  steps: Line[];
}

/**
 * Goals slice 4 (roadmap Revision 58): Mindstream's own library — the three skeletons a goal starts from, the short
 * routines they go round in, and the ways of working they call, written from `docs/goals-starter-library.md` §5 and §6
 * in its plain voice, grounded in the research in `reports/goals-starters-research-*.md`. Every value's name is a type
 * from Goals' vocabulary (`src/goals/vocabulary.js`); every routine says what it takes and gives; nothing a routine gives
 * goes unread (`src/goals/starters.test.js`). A person's copy is theirs to change; this file is never written into it.
 */
export const LIBRARY_HEADINGS: readonly string[] = ['Start a goal', 'Inside a goal', 'Ask', 'Find', 'Argue', 'Decide', 'Make', 'Notice'];

const sig = (takes: string[], gives: string[]) => ({ takes, gives });
const def = (id: Id, name: string, heading: string, forLine: string, s: { takes: string[]; gives: string[] }, steps: Line[]): LibraryDef => ({
  id,
  name,
  heading,
  for: forLine,
  gives: s.gives.slice(0, 2),
  sig: s,
  steps,
});

export const LIBRARY_DEFS: LibraryDef[] = [
  // ───────── Start a goal: the skeletons ─────────
  def('goal-make', 'Make something', 'Start a goal', 'A song, a site, a plan, a garden: a rough whole first, then the biggest problems one at a time.',
    sig([], ['aim', 'piece', 'next step', 'aim · revised', 'doubt · method', 'strength · method']), [
      'I want to end up with… >aim',
      { call: 'way-shape' },
      { ask: 'It’s later. {aim} is finished and it didn’t work out, because… >doubt · early*', hint: 'Including the part I’m least sure about.' },
      { call: 'way-rough' },
      { call: 'way-fresh' },
      { each: 'counterpoint · this', list: 'counterpoint · big', carry: ['draft'], steps: [{ call: 'goal-fix', with: { aim: '{counterpoint · this}' } }] },
      { ask: 'What I’d rather make now is… >aim · revised', hint: 'Empty if it’s still {aim}. Something else can be a goal of its own.' },
      { call: 'way-done' },
      { call: 'way-change' },
    ]),
  def('goal-find', 'Find something out', 'Start a goal', 'A question I need answered: guess first, split it until one look will do, then put what I found side by side.',
    sig([], ['aim', 'piece', 'claim', 'question · open', 'question · revised', 'doubt · method', 'strength · method']), [
      'I want to find out… >aim',
      { call: 'way-question' },
      { call: 'way-guess' },
      'It’s a year from now and my answer to {question} turned out wrong, because… >doubt · early',
      { ask: 'To answer it, I need to look into… >question · sub*', hint: 'Or just the question itself, if one look will do.' },
      { each: 'question · this', list: 'question · sub', steps: [{ call: 'goal-look', with: { question: '{question · this}' } }] },
      { call: 'way-fit' },
      { call: 'way-plain' },
      { ask: 'The question I’d ask now is… >question · revised', hint: 'Empty if it’s still {question}. Another question can be a goal of its own.' },
      { ask: 'Of {question · open}, the ones I’ll chase now >question · chase*', hint: 'Within my limits. The rest stay open in the write-up.' },
      { each: 'question · this', list: 'question · chase', steps: [{ call: 'goal-look', with: { question: '{question · this}' } }] },
      { call: 'way-write' },
      { call: 'way-change' },
    ]),
  def('goal-decide', 'Decide something', 'Start a goal', 'A choice to make: what matters first, then the options, slowing down only for what is hard to undo.',
    sig([], ['aim', 'decision', 'next step', 'question · crux', 'doubt · method', 'strength · method']), [
      'I need to decide… >aim',
      { ask: 'What I’m really deciding is… >question', hint: 'And why it matters to me.' },
      { call: 'way-options' },
      { each: 'option · this', list: 'option', steps: [{ call: 'way-try-on', with: { option: '{option · this}' } }] },
      { ask: 'Where each one loses, on what matters most to me >counterpoint*', hint: 'One option and its weak spot per line.' },
      { ask: 'The ones I couldn’t easily undo >option · one-way*', hint: 'Empty if none.' },
      { each: 'option · this', list: 'option · one-way', steps: [{ call: 'way-weak', with: { claim: '{option · this}' } }] },
      { call: 'way-choose' },
      'I’d come back and change {decision} if… >question · crux',
      { call: 'way-change' },
    ]),

  // ───────── Inside a goal: what the skeletons go round in ─────────
  def('goal-fix', 'Fix a part', 'Inside a goal', 'One problem fixed; a big one split into smaller fixes first.',
    sig(['aim', 'draft', 'strength'], ['draft', 'counterpoint · small']), [
      { ask: 'To fix {aim}, the smaller fixes I’d make first >counterpoint · sub*', hint: 'Empty if one sitting will do.' },
      { each: 'counterpoint · this', list: 'counterpoint · sub', carry: ['draft'], steps: [{ call: 'goal-fix', with: { aim: '{counterpoint · this}' } }] },
      { call: 'way-better', with: { counterpoint: '{aim}' } },
    ]),
  def('goal-look', 'Look into it', 'Inside a goal', 'One question looked into; one too big for a single look split into smaller ones first.',
    sig(['question'], ['finding', 'quote', 'counterpoint', 'question · open']), [
      { ask: 'To answer {question}, the smaller questions I’d look into first >question · sub*', hint: 'Empty if one look will do.' },
      { each: 'question · this', list: 'question · sub', steps: [{ call: 'goal-look', with: { question: '{question · this}' } }] },
      { call: 'way-find-read' },
      { call: 'way-together' },
    ]),

  // ───────── Ask ─────────
  def('way-question', 'Find the real question', 'Ask', 'Many questions first, then the one worth answering.', sig(['aim'], ['question']), [
    { ask: 'About {aim}, I wonder… >question · sub*', hint: 'No answers or judging yet.' },
    { ask: 'Of {question · sub}, I want to find out… >question', hint: '…so that… A how or a why if it can be; small enough to start on this week.' },
  ]),
  def('way-guess', 'Guess first', 'Ask', 'What I expect before I look, and what would change my mind.', sig(['question'], ['hypothesis', 'question · crux']), [
    { form: [
      { ask: 'Before I look anything up, my guess about {question} is… >hypothesis*', hint: 'Then anything else that could be true instead, one per line.' },
      { ask: 'I’d change my mind if I saw… >question · crux', hint: 'Right now it’s a hunch, I’m leaning, pretty sure, or near certain.' },
    ] },
  ]),

  // ───────── Find ─────────
  def('way-find-read', 'Find and read', 'Find', 'Where to look, then each source read with care.', sig(['question'], ['finding', 'quote', 'doubt']), [
    { call: 'way-where' },
    { each: 'source · this', list: 'source', steps: [{ call: 'way-read', with: { source: '{source · this}' } }] },
  ]),
  def('way-where', 'Where to look', 'Find', 'First-hand before second-hand, and only what I can reach this week.', sig(['question'], ['source']), [
    { ask: 'This week I could find out from… >source*', hint: 'Who knows it first-hand, where the original is, a good overview.' },
  ]),
  def('way-read', 'Read it', 'Find', 'Its point, its exact words and where they are, and who stands behind it.', sig(['source'], ['finding', 'quote', 'doubt']), [
    { form: [
      'The main point of {source}, in one line… >finding',
      { ask: 'In their exact words… >quote', hint: 'And where: a page, a time, a link.' },
      { ask: 'What gives me pause about it is… >doubt', hint: 'Who made it and who paid for it; where they got it; whether anyone independent says the same, or the opposite. Empty if nothing.' },
    ] },
  ]),
  def('way-ask', 'Ask someone', 'Find', 'What they did or saw, not what they think they would do.', sig(['source', 'question'], ['finding', 'quote']), [
    { ask: 'What {source} actually did or saw, about {question}… >finding', hint: 'From something that happened (“Tell me about the last time you…”), not “Would you…?”' },
    'What they said that I’d quote exactly is… >quote',
  ]),
  def('way-count', 'Count it', 'Find', 'The rule and the sample decided before I look, and an “unclear” column kept.', sig(['question'], ['data', 'finding']), [
    { ask: 'For {question}, what counts as a yes is… >criterion', hint: 'And where my examples will come from, and how many I’ll look at, settled before I see any.' },
    { ask: 'Counting by {criterion}, I got… >data', hint: 'With a column for “unclear”.' },
    'In one line, {data} says… >finding',
  ]),
  def('way-try', 'Try it small', 'Find', 'The guess that would sink everything, checked the cheapest way I can.', sig(['hypothesis'], ['experiment result', 'finding']), [
    'Of {hypothesis}, the one that would sink the whole thing if it were wrong is… >hypothesis · this',
    { ask: 'The smallest, quickest way I could check {hypothesis · this} is… >next step', hint: 'I’d be wrong if…' },
    { wait: 'I’m away checking: {next step}.' },
    'What happened, in plain numbers or words… >experiment result',
    { ask: 'Knowing that, what changes is… >finding', hint: 'Whether it was what I expected.' },
  ]),
  def('way-together', 'Put findings together', 'Find', 'Side by side: where they agree, where they don’t, and what’s still open.', sig(['finding', 'doubt'], ['finding', 'counterpoint', 'question · open']), [
    { ask: 'Where {finding} disagree >counterpoint*', hint: 'Each disagreement as it is, not settled yet.' },
    { ask: 'Leaving aside what {doubt} weakens, the rest say together… >finding', hint: 'One or two sentences. Leaving aside too what would look the same whichever answer is true.' },
    'What’s still unanswered >question · open*',
  ]),

  // ───────── Argue ─────────
  def('way-plain', 'Say it plainly', 'Argue', 'One sentence a friend would get, how sure I am, and where it stops.', sig(['finding', 'claim · reconciled', 'hypothesis', 'doubt · early'], ['claim', 'question · crux']), [
    { ask: 'I believe… >claim', hint: 'From {finding} and {claim · reconciled}. Where it stops holding, and how sure I am: a hunch, leaning, pretty sure, near certain.' },
    { ask: 'I’d stop believing it if I saw… >question · crux', hint: 'My guess was {hypothesis}. My early worry was {doubt · early}.' },
  ]),
  def('way-fit', 'Make them fit', 'Argue', 'Results that disagree: reconcile them, look further, or keep both and say so.', sig(['finding', 'counterpoint', 'hypothesis'], ['claim · reconciled', 'counterpoint', 'question · open']), [
    { ask: 'Both sides of {counterpoint} could be true if… >claim · reconciled', hint: 'For different people, places, times or setups. Beside {finding} and what I expected, {hypothesis}. Empty if they can’t.' },
    'If I can’t tell, the questions that would settle it >question · open*',
    { ask: 'The side I’m setting aside is… because… >counterpoint', hint: 'Or both kept, and said so: that’s allowed.' },
  ]),
  def('way-back', 'Back it up', 'Argue', 'What backs it, and whether I’d see it even if I were wrong.', sig(['claim', 'finding'], ['evidence', 'doubt']), [
    { ask: 'What backs up {claim}, from {finding} >evidence*', hint: 'Only what I wouldn’t see if I were wrong.' },
    { ask: 'Each piece comes from… >doubt', hint: 'Whether several trace back to the same place; whether the backing is strong, middling or thin.' },
  ]),
  def('way-other-side', 'Argue the other side', 'Argue', 'Their case put so well they’d nod, and what of it still stands.', sig(['claim'], ['counterpoint', 'claim · revised']), [
    { ask: 'The case against {claim}, as its people would put it… >counterpoint', hint: 'So well they’d nod. No digs.' },
    { ask: 'Having heard that, what I’d say now is… >claim · revised', hint: 'Empty if it holds. And where I agree with them.' },
  ]),
  def('way-weak', 'Find the weak spots', 'Argue', 'Months from now it went wrong: what happened, and what everything rests on.', sig(['claim'], ['doubt', 'assumption · load-bearing', 'next step']), [
    { ask: 'It’s months from now and {claim} turned out wrong. What happened was… >doubt', hint: 'The story of it.' },
    'I’m taking for granted that… >assumption*',
    'Of {assumption}, the ones that would sink the whole thing if false >assumption · load-bearing*',
    { ask: 'The smallest checks I could do now on {assumption · load-bearing} >next step*', hint: 'And the early sign that would tell me it’s going wrong.' },
  ]),
  def('way-write', 'Write it up', 'Argue', 'What I’d say, what backs it, the other side, and what’s still open.', sig(['claim', 'finding', 'quote', 'counterpoint', 'question · open', 'question · crux'], ['piece']), [
    { wait: 'I’m writing it up: {claim} first, with what backs it ({finding}) and the exact words I kept ({quote}); then the other side, {counterpoint}; then what’s still open, {question · open}, and what would change my mind, {question · crux}.' },
    { ask: 'It’s at… >piece', hint: 'A link, or a few words.' },
  ]),

  // ───────── Decide ─────────
  def('way-options', 'Open up the options', 'Decide', 'What I’m really after, then every way to go, including none.', sig(['question'], ['option', 'criterion']), [
    { ask: 'With {question}, what I’m really after is… >criterion', hint: 'And why that matters, and why once more.' },
    { ask: 'I could… >option*', hint: 'Including doing nothing, doing both, and what someone I know did.' },
  ]),
  def('way-try-on', 'Try it on', 'Decide', 'One option pictured as an ordinary week, then the thing I’d need to find out, found out.', sig(['option'], ['finding']), [
    'If I chose {option}, an ordinary week would look like… >finding',
    { ask: 'To be sure, I’d need to know or try… >next step', hint: 'Or someone who has chosen it, to ask.' },
    { wait: 'I’m away finding out: {next step}.' },
    'What I learned is… >finding',
  ]),
  def('way-choose', 'Choose', 'Decide', 'What matters first, then my call, its reason, and the next thing to do.', sig(['option', 'criterion', 'finding', 'counterpoint', 'doubt', 'assumption · load-bearing'], ['decision', 'next step']), [
    { ask: 'I’m going with… because… >decision', hint: 'In front of me: what matters to me first ({criterion}), then {finding}, {counterpoint}, {doubt}, and what it all rests on, {assumption · load-bearing}.' },
    'The very next thing I’ll do about it is… >next step',
  ]),

  // ───────── Make ─────────
  def('way-shape', 'Shape it', 'Make', 'Who it’s for, what I’m borrowing from, the big parts, my limits, and what “done enough” means.', sig(['aim'], ['audience', 'outline', 'criterion · done', 'criterion · limit']), [
    { form: [
      '{aim} is for… >audience',
      { ask: 'Things I’ve seen, heard or used that have something I want >example*', hint: 'Two or three, with what it is about each.' },
    ] },
    { ask: 'With {example} in mind, the big parts are, in order… >outline*', hint: 'Three to five. It’s a guess I can change.' },
    { ask: 'I’ll give it… >criterion · limit', hint: 'And what I’ll use, and won’t.' },
    { ask: 'It’s done enough when… >criterion · done', hint: 'One or two things it has to do.' },
  ]),
  def('way-rough', 'Get a rough one out', 'Make', 'The roughest whole version, start to finish, in a time I can manage.', sig(['outline', 'audience', 'criterion · limit'], ['draft']), [
    { ask: 'The roughest whole version of {outline}, for {audience}, that I could make today is… >next step', hint: 'Within {criterion · limit}. In a time I could manage, and kept rough.' },
    { wait: 'I’m on my first go: {next step}. Rough is the point: gaps and stand-ins are fine.' },
    { ask: 'Where it is, or what it’s like… >draft', hint: 'A link or a few words, and where I’d pick up.' },
  ]),
  def('way-fresh', 'Look at it fresh', 'Make', 'What’s working first, then where it falls short, big things apart from small.', sig(['draft', 'criterion · done', 'doubt · early'], ['strength', 'counterpoint · big', 'counterpoint · small']), [
    { wait: 'I’m leaving {draft} for a night, to come back to it like a stranger.' },
    { ask: 'What’s working, before I fix anything >strength*', hint: 'What I’d hate to lose.' },
    { ask: 'Where it falls short as a whole, against {criterion · done} >counterpoint · big*', hint: 'What it’s for, the order, something missing, and my early worries: {doubt · early}.' },
    'Small things I’d change >counterpoint · small*',
  ]),
  def('way-better', 'Make it better', 'Make', 'One problem: a few ways to deal with it, one chosen and made.', sig(['draft', 'counterpoint', 'strength'], ['draft', 'counterpoint · small']), [
    'Two or three ways I could deal with {counterpoint} >option*',
    { ask: 'I picked one of {option} and made the change. The new version is… >draft', hint: 'Keeping {strength}. A link or a few words.' },
    { ask: 'What’s left over, or what it broke >counterpoint · small*', hint: 'Empty if nothing.' },
  ]),
  def('way-sketch', 'Sketch to figure it out', 'Make', 'Several tiny, fast versions side by side, then one that takes the best of them.', sig(['question'], ['drawing', 'finding']), [
    { wait: 'I’m making three to six tiny, fast sketches of {question}: boxes, arrows, stick figures, a hummed line. A minute or two each, no erasing.' },
    { ask: 'One more, taking the best bits from the others. Where it is, or what it’s like… >drawing', hint: 'A link or a few words.' },
    'What {drawing} shows me that I didn’t know is… >finding',
  ]),
  def('way-done', 'Call it done', 'Make', 'Judged against what I said “done enough” means, and compared to nothing, not to perfect.', sig(['draft', 'criterion · done', 'counterpoint · small'], ['piece', 'next step']), [
    { ask: 'Of {counterpoint · small}, what’s for next time >next step*', hint: 'Against {criterion · done}, and comparing {draft} to not having made it, not to a perfect version.' },
    { ask: 'I’ve shared it, or put it to use. It’s at… >piece', hint: 'A link, or a few words.' },
  ]),

  // ───────── Notice ─────────
  def('way-change', 'What I’d change', 'Notice', 'How I went about it: what to keep doing, and what to do differently.', sig([], ['strength · method', 'doubt · method']), [
    'What worked in how I went about this, that I’d forget to do next time… >strength · method',
    'Next time I’d… >doubt · method*',
  ]),
];

/** When the library was written (every record's `createdAt`; a copy takes the time it was copied). */
const WRITTEN = '2026-11-28T00:00:00.000Z';

/** The library in the export format: a backup file holding its routines and nothing else. */
export function buildLibrary(defs: readonly LibraryDef[] = LIBRARY_DEFS): Backup {
  const names = new Map(defs.map((d) => [d.id, d.name]));
  const routines: Record<Id, Routine> = {};
  for (const d of defs) {
    let n = 0;
    let sub = 0;
    let forms = 0;
    const id = () => `${d.id}.${++n}`;
    const seqId = () => `${d.id}/${++sub}`;
    const put = (r: Routine) => (routines[r.id] = r);
    const items = (lines: readonly Line[]): unknown[] =>
      lines.map((l) => {
        if (typeof l === 'string') {
          // `>name*`: the step gives a list (Goals slice 6: its box takes one per line), kept on the step as `list`.
          const m = /^(.*?)\s*>([^>{}]+)$/.exec(l);
          if (!m) return { id: id(), text: l };
          const list = m[2].trim().endsWith('*');
          return { id: id(), text: m[1], out: m[2].trim().replace(/\*$/, '').trim(), ...(list && { list: true }) };
        }
        if ('wait' in l) return { id: id(), wait: l.wait };
        if ('ask' in l) return { ...(items([l.ask])[0] as Record<string, unknown>), ...(l.hint && { hint: l.hint }) };
        if ('form' in l) {
          const group = `${d.id}.form${++forms}`;
          return items(l.form).map((i) => ({ ...(i as Record<string, unknown>), form: group }));
        }
        if ('call' in l) {
          const bind = Object.entries(l.with ?? {}).map(([input, v]) => {
            const named = /^\{([^{}]+)\}$/.exec(v);
            return named ? { input, name: named[1] } : { input, typed: v };
          });
          return { id: id(), ref: l.call, words: names.get(l.call) ?? '', ...(bind.length && { with: bind }) };
        }
        if ('slot' in l) return { id: id(), text: `{${l.slot}}`, slot: true };
        if ('each' in l) {
          const each = { item: l.each, list: l.list, ...(l.kept && { kept: [] as string[] }), ...(l.carry?.length && { carry: [...l.carry] }) };
          const block: Routine = { id: seqId(), words: eachWords(each), named: false, createdAt: WRITTEN, items: [], each };
          put(block);
          block.items = items(l.steps).flat();
          return { id: id(), ref: block.id };
        }
        const any: Routine = { id: seqId(), words: 'In any order', named: false, createdAt: WRITTEN, items: [], any: true };
        put(any);
        any.items = l.any.map((p) => {
          const part: Routine = { id: seqId(), words: p.part, named: false, createdAt: WRITTEN, items: [] };
          put(part);
          part.items = items(p.steps).flat();
          return { id: id(), ref: part.id };
        });
        return { id: id(), ref: any.id };
      });
    const root: Routine = { id: d.id, words: d.name, named: true, createdAt: WRITTEN, items: [], open: true, home: true, ...(d.sig && { sig: { takes: [...d.sig.takes], gives: [...d.sig.gives] } }) };
    put(root);
    root.items = items(d.steps).flat();
  }
  return { app: 'wanderment', exportedAt: WRITTEN, data: { version: DATA_VERSION, threads: {}, activities: {}, routines, runs: {} } };
}

/** The library as it ships: a backup file (the export format). */
export const LIBRARY_BACKUP: Backup = buildLibrary();
