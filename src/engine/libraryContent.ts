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
      'What do you want to end up with? Say it in a sentence. >aim',
      { call: 'way-shape' },
      { ask: 'Imagine {aim} is finished and it didn’t work out. What went wrong? One per line. >doubt · early*', hint: 'Put in the part you’re least sure about.' },
      { call: 'way-rough' },
      { call: 'way-fresh' },
      { each: 'counterpoint · this', list: 'counterpoint · big', carry: ['draft'], steps: [{ call: 'goal-fix', with: { aim: '{counterpoint · this}' } }] },
      { ask: 'Is this still what you want to make? If not, what would you make instead? >aim · revised', hint: 'Leave it empty if it is. Something else can be a goal of its own.' },
      { call: 'way-done' },
      { call: 'way-change' },
    ]),
  def('goal-find', 'Find something out', 'Start a goal', 'A question you need answered: guess first, split it until one look will do, then put what you found side by side.',
    sig([], ['aim', 'piece', 'claim', 'question · open', 'question · revised', 'doubt · method', 'strength · method']), [
      'What do you want to find out? Say it in a sentence. >aim',
      { call: 'way-question' },
      { call: 'way-guess' },
      'Imagine your answer to {question} turns out wrong a year from now. Why? >doubt · early',
      { ask: 'What smaller questions do you need to look into? One per line. >question · sub*', hint: 'Or just your question itself, if one look will do.' },
      { each: 'question · this', list: 'question · sub', steps: [{ call: 'goal-look', with: { question: '{question · this}' } }] },
      { call: 'way-fit' },
      { call: 'way-plain' },
      { ask: 'Is {question} still the right question? If not, what would you ask instead? >question · revised', hint: 'Leave it empty if it is. Another question can be a goal of its own.' },
      { ask: 'Which of {question · open} will you chase now? One per line. >question · chase*', hint: 'Within your limits. The rest stay open in the write-up.' },
      { each: 'question · this', list: 'question · chase', steps: [{ call: 'goal-look', with: { question: '{question · this}' } }] },
      { call: 'way-write' },
      { call: 'way-change' },
    ]),
  def('goal-decide', 'Decide something', 'Start a goal', 'A choice to make: what matters first, then the options, slowing down only for what is hard to undo.',
    sig([], ['aim', 'decision', 'next step', 'question · crux', 'doubt · method', 'strength · method']), [
      'What do you need to decide? Say it in a sentence. >aim',
      { ask: 'What are you really deciding about {aim}? >question', hint: 'And why does it matter to you?' },
      { call: 'way-options' },
      { each: 'option · this', list: 'option', steps: [{ call: 'way-try-on', with: { option: '{option · this}' } }] },
      { ask: 'Where does each of {option} really lose, on what matters most? One per line. >counterpoint*', hint: 'One option and its weak spot per line.' },
      'Which of {option} would be hard to undo? One per line, or leave it empty. >option · one-way*',
      { each: 'option · this', list: 'option · one-way', steps: [{ call: 'way-weak', with: { claim: '{option · this}' } }] },
      { call: 'way-choose' },
      'What would make you come back and change {decision}? >question · crux',
      { call: 'way-change' },
    ]),

  // ───────── Inside a goal: what the skeletons go round in ─────────
  def('goal-fix', 'Fix a part', 'Inside a goal', 'One problem fixed; a big one split into smaller fixes first.',
    sig(['aim', 'draft', 'strength'], ['draft', 'counterpoint · small']), [
      { ask: 'Is fixing {aim} more than one sitting’s work? If so, what are the smaller fixes? One per line. >counterpoint · sub*', hint: 'Leave it empty if one sitting will do.' },
      { each: 'counterpoint · this', list: 'counterpoint · sub', carry: ['draft'], steps: [{ call: 'goal-fix', with: { aim: '{counterpoint · this}' } }] },
      { call: 'way-better', with: { counterpoint: '{aim}' } },
    ]),
  def('goal-look', 'Look into it', 'Inside a goal', 'One question looked into; one too big for a single look split into smaller ones first.',
    sig(['question'], ['finding', 'quote', 'counterpoint', 'question · open']), [
      { ask: 'Is {question} too big for one look, or one person? If so, what are the smaller questions? One per line. >question · sub*', hint: 'Leave it empty if one look will do.' },
      { each: 'question · this', list: 'question · sub', steps: [{ call: 'goal-look', with: { question: '{question · this}' } }] },
      { call: 'way-find-read' },
      { call: 'way-together' },
    ]),

  // ───────── Ask ─────────
  def('way-question', 'Find the real question', 'Ask', 'Many questions first, then the one worth answering.', sig(['aim'], ['question']), [
    { ask: 'What questions do you have about {aim}? One per line. >question · sub*', hint: 'Don’t answer or judge any of them yet.' },
    { ask: 'Which of {question · sub} matters most? >question', hint: 'Turn it into a how or a why if you can, and finish it: “I want to find out ___ so that ___.” If you couldn’t start on it this week, make it smaller.' },
  ]),
  def('way-guess', 'Guess first', 'Ask', 'Say what you expect before you look, and what would change your mind.', sig(['question'], ['hypothesis', 'question · crux']), [
    { form: [
      { ask: 'Before you look anything up, what do you expect to find about {question}? >hypothesis*', hint: 'Add anything else that could be true instead, one per line.' },
      { ask: 'What would you have to see to change your mind? >question · crux', hint: 'And how sure are you now: a hunch, leaning, pretty sure, near certain?' },
    ] },
  ]),

  // ───────── Find ─────────
  def('way-find-read', 'Find and read', 'Find', 'Where to look, then each source read with care.', sig(['question'], ['finding', 'quote', 'doubt']), [
    { call: 'way-where' },
    { each: 'source · this', list: 'source', steps: [{ call: 'way-read', with: { source: '{source · this}' } }] },
  ]),
  def('way-where', 'Where to look', 'Find', 'First-hand before second-hand, and only what you can reach this week.', sig(['question'], ['source']), [
    { ask: 'Where could you find out {question} this week? One per line. >source*', hint: 'Who knows it first-hand, where the original is, a good overview.' },
  ]),
  def('way-read', 'Read it', 'Find', 'Its point, its exact words and where they are, and who stands behind it.', sig(['source'], ['finding', 'quote', 'doubt']), [
    { form: [
      'What’s the main point of {source}, in one line? >finding',
      { ask: 'Their exact words on that point? >quote', hint: 'With where they are: a page, a time, a link.' },
      { ask: 'What makes you doubt it? >doubt', hint: 'Who made it, and who paid for it? Where did they get it? Does anyone independent say the same, or the opposite?' },
    ] },
  ]),
  def('way-ask', 'Ask someone', 'Find', 'What they did or saw, not what they think they would do.', sig(['source', 'question'], ['finding', 'quote']), [
    { ask: 'What did {source} actually do or see, about {question}? >finding', hint: 'Ask about something that happened: “Tell me about the last time you…”, not “Would you…?”' },
    'Anything they said you’d want to quote exactly? >quote',
  ]),
  def('way-count', 'Count it', 'Find', 'The rule and the sample decided before you look, and an “unclear” column kept.', sig(['question'], ['data', 'finding']), [
    { ask: 'What exactly counts as a yes for {question}? >criterion', hint: 'Decide too where your examples will come from, and how many you’ll look at, before you see any.' },
    { ask: 'Count them by {criterion}. What did you get? >data', hint: 'Keep a column for “unclear”.' },
    'What does {data} say, in one line? >finding',
  ]),
  def('way-try', 'Try it small', 'Find', 'The guess that would sink everything, checked the cheapest way you can.', sig(['hypothesis'], ['experiment result', 'finding']), [
    'Which of {hypothesis} would sink the whole thing if it were wrong? >hypothesis · this',
    { ask: 'What’s the smallest, quickest way to check {hypothesis · this}? >next step', hint: 'Say first what result would mean you were wrong.' },
    { wait: 'Run it: {next step}.' },
    'What happened, in plain numbers or words? >experiment result',
    { ask: 'What does {experiment result} change? >finding', hint: 'Was it what you expected?' },
  ]),
  def('way-together', 'Put findings together', 'Find', 'Side by side: where they agree, where they don’t, and what’s still open.', sig(['finding', 'doubt'], ['finding', 'counterpoint', 'question · open']), [
    { ask: 'Where do {finding} disagree? One per line. >counterpoint*', hint: 'Write each disagreement as it is. Don’t settle it yet.' },
    { ask: 'Leaving aside what {doubt} weakens, what do the rest say together? >finding', hint: 'One or two sentences. Set aside too what would look the same whichever answer is true.' },
    'What’s still unanswered? One per line. >question · open*',
  ]),

  // ───────── Argue ─────────
  def('way-plain', 'Say it plainly', 'Argue', 'One sentence a friend would get, how sure you are, and where it stops.', sig(['finding', 'claim · reconciled', 'hypothesis', 'doubt · early'], ['claim', 'question · crux']), [
    { ask: 'From {finding} and {claim · reconciled}, what’s the one thing you’d now say is true? >claim', hint: 'Say where it stops holding, and how sure you are: a hunch, leaning, pretty sure, near certain.' },
    { ask: 'What would you need to see to stop believing it? >question · crux', hint: 'Was your guess, {hypothesis}, right? Does {doubt · early} still worry you?' },
  ]),
  def('way-fit', 'Make them fit', 'Argue', 'Results that disagree: reconcile them, look further, or keep both and say so.', sig(['finding', 'counterpoint', 'hypothesis'], ['claim · reconciled', 'counterpoint', 'question · open']), [
    { ask: 'Could both sides of {counterpoint} be true, for different people, places, times or setups? How? >claim · reconciled', hint: 'Look at them beside {finding} and what you expected, {hypothesis}. Leave it empty if not.' },
    'If you can’t tell, what question would settle it? One per line. >question · open*',
    { ask: 'Which side do you set aside, and why? >counterpoint', hint: 'If you keep both, say so: that’s allowed.' },
  ]),
  def('way-back', 'Back it up', 'Argue', 'What backs it, and whether you’d see it even if you were wrong.', sig(['claim', 'finding'], ['evidence', 'doubt']), [
    { ask: 'What backs up {claim}, from {finding}? One per line. >evidence*', hint: 'Keep only what you wouldn’t see if you were wrong.' },
    { ask: 'Where does each piece come from? >doubt', hint: 'Do several trace back to the same place? Is the backing strong, middling or thin?' },
  ]),
  def('way-other-side', 'Argue the other side', 'Argue', 'Their case put so well they’d nod, and what of it still stands.', sig(['claim'], ['counterpoint', 'claim · revised']), [
    { ask: 'What’s the case against {claim}, in the words its people would use? >counterpoint', hint: 'So well they’d nod. No digs.' },
    { ask: 'Does what you’d say need to shrink to survive {counterpoint}? Rewrite it. >claim · revised', hint: 'Leave it empty if it holds. Where do you agree with them?' },
  ]),
  def('way-weak', 'Find the weak spots', 'Argue', 'Months from now it went wrong: what happened, and what everything rests on.', sig(['claim'], ['doubt', 'assumption · load-bearing', 'next step']), [
    { ask: 'Jump ahead: it’s months from now and {claim} turned out wrong. What happened? >doubt', hint: 'Write the story.' },
    'What are you taking for granted? One per line. >assumption*',
    'Which of {assumption} would sink the whole thing if it were false? One per line. >assumption · load-bearing*',
    { ask: 'What’s the smallest check you could do now on {assumption · load-bearing}? One per line. >next step*', hint: 'And what early sign would tell you it’s going wrong?' },
  ]),
  def('way-write', 'Write it up', 'Argue', 'What you’d say, what backs it, the other side, and what’s still open.', sig(['claim', 'finding', 'quote', 'counterpoint', 'question · open', 'question · crux'], ['piece']), [
    { wait: 'Write it up: {claim} first, with what backs it ({finding}) and the exact words you kept ({quote}); then the other side, {counterpoint}; then what’s still open, {question · open}, and what would change your mind, {question · crux}.' },
    { ask: 'Where is it? >piece', hint: 'A link, or a few words.' },
  ]),

  // ───────── Decide ─────────
  def('way-options', 'Open up the options', 'Decide', 'What you’re really after, then every way to go, including none.', sig(['question'], ['option', 'criterion']), [
    { ask: 'What are you really after with {question}? >criterion', hint: 'Why does that matter? Ask why once more.' },
    { ask: 'What are all the ways you could go? One per line. >option*', hint: 'Include doing nothing, doing both, and what someone you know did.' },
  ]),
  def('way-try-on', 'Try it on', 'Decide', 'One option pictured as an ordinary week, then the thing you’d need to find out, found out.', sig(['option'], ['finding']), [
    'Picture choosing {option}. What would an ordinary week look like? >finding',
    { ask: 'What would you need to know or try, to be sure? >next step', hint: 'Who has chosen it that you could ask?' },
    { wait: 'Find out: {next step}.' },
    'What did you learn? >finding',
  ]),
  def('way-choose', 'Choose', 'Decide', 'What matters first, then your call, its reason, and the next thing to do.', sig(['option', 'criterion', 'finding', 'counterpoint', 'doubt', 'assumption · load-bearing'], ['decision', 'next step']), [
    { ask: 'Which of {option} comes out ahead, and in one line, why? >decision', hint: 'Weigh {criterion} first, then {finding}, {counterpoint}, {doubt}, and what it all rests on, {assumption · load-bearing}.' },
    'What’s the very next thing you’ll do about it? >next step',
  ]),

  // ───────── Make ─────────
  def('way-shape', 'Shape it', 'Make', 'Who it’s for, what you’re borrowing from, the big parts, your limits, and what “done enough” means.', sig(['aim'], ['audience', 'outline', 'criterion · done', 'criterion · limit']), [
    { form: [
      'Who is {aim} for? >audience',
      { ask: 'What are two or three things you’ve seen, heard or used that have something you want? One per line. >example*', hint: 'Say what it is about each.' },
    ] },
    { ask: 'With {example} in mind, what are the three to five big parts, in order? One per line. >outline*', hint: 'It’s a guess you can change.' },
    { ask: 'How much time or effort will you give it? >criterion · limit', hint: 'And what you’ll use, and won’t.' },
    { ask: 'How will you know it’s done enough? >criterion · done', hint: 'One or two things it has to do.' },
  ]),
  def('way-rough', 'Get a rough one out', 'Make', 'The roughest whole version, start to finish, in a time you can manage.', sig(['outline', 'audience', 'criterion · limit'], ['draft']), [
    { ask: 'What’s the roughest whole version of {outline}, for {audience}, that you could make today? >next step', hint: 'Within {criterion · limit}. Pick a time you could manage, and keep it rough.' },
    { wait: 'Your first go: {next step}. Rough is the point: leave gaps, use stand-ins.' },
    { ask: 'Where is it, or what is it like? >draft', hint: 'A link or a few words, and where you’d pick up.' },
  ]),
  def('way-fresh', 'Look at it fresh', 'Make', 'What’s working first, then where it falls short, big things apart from small.', sig(['draft', 'criterion · done', 'doubt · early'], ['strength', 'counterpoint · big', 'counterpoint · small']), [
    { wait: 'A night away from {draft}, so you come back to it like a stranger.' },
    { ask: 'Without fixing anything, what’s working? One per line. >strength*', hint: 'What would you hate to lose?' },
    { ask: 'Where does it fall short as a whole, against {criterion · done}? One per line. >counterpoint · big*', hint: 'What it’s for, the order, something missing, and your early worries: {doubt · early}.' },
    'And what small things would you change? One per line. >counterpoint · small*',
  ]),
  def('way-better', 'Make it better', 'Make', 'One problem: a few ways to deal with it, one chosen and made.', sig(['draft', 'counterpoint', 'strength'], ['draft', 'counterpoint · small']), [
    'What are two or three ways you could deal with {counterpoint}? One per line. >option*',
    { ask: 'Pick one of {option} and make the change. Where is the new version, or what changed? >draft', hint: 'Keep {strength}. A link or a few words.' },
    { ask: 'Anything left over, or anything it broke? One per line. >counterpoint · small*', hint: 'Leave it empty if not.' },
  ]),
  def('way-sketch', 'Sketch to figure it out', 'Make', 'Several tiny, fast versions side by side, then one that takes the best of them.', sig(['question'], ['drawing', 'finding']), [
    { wait: 'Three to six tiny, fast sketches of {question}: boxes, arrows, stick figures, a hummed line. A minute or two each, no erasing.' },
    { ask: 'Make one more that takes the best bits from the others. Where is it, or what is it like? >drawing', hint: 'A link or a few words.' },
    'What does {drawing} show you that you didn’t know? >finding',
  ]),
  def('way-done', 'Call it done', 'Make', 'Judged against what you said “done enough” means, and compared to nothing, not to perfect.', sig(['draft', 'criterion · done', 'counterpoint · small'], ['piece', 'next step']), [
    { ask: 'Of {counterpoint · small}, what’s for next time? One per line. >next step*', hint: 'Look at {criterion · done}, and compare {draft} to not having made it, not to a perfect version.' },
    { ask: 'Share it, or put it to use. Where is it? >piece', hint: 'A link, or a few words.' },
  ]),

  // ───────── Notice ─────────
  def('way-change', 'What would you change?', 'Notice', 'How you went about it: what to keep doing, and what to do differently.', sig([], ['strength · method', 'doubt · method']), [
    'What worked in how you went about this, that you’d forget to do next time? >strength · method',
    'What would you do differently next time? One per line. >doubt · method*',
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
