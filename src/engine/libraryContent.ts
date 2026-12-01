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
  | { wait: string };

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
      'Imagine {aim} is finished and it didn’t work out. What went wrong? Which part are you least sure about? One per line. >doubt · early*',
      { call: 'way-rough' },
      { call: 'way-fresh' },
      { each: 'counterpoint · this', list: 'counterpoint · big', carry: ['draft'], steps: [{ call: 'goal-fix', with: { aim: '{counterpoint · this}' } }] },
      'Is this still what you want to make? If you’d now make something else, write it down: it can be a goal of its own. >aim · revised',
      { call: 'way-done' },
      { call: 'way-change' },
    ]),
  def('goal-find', 'Find something out', 'Start a goal', 'A question you need answered: guess first, split it until one look will do, then put what you found side by side.',
    sig([], ['aim', 'piece', 'claim', 'question · open', 'question · revised', 'doubt · method', 'strength · method']), [
      'What do you want to find out, and why? Say it in a sentence. >aim',
      { call: 'way-question' },
      { call: 'way-guess' },
      'Imagine your answer to {question} turns out wrong a year from now. Why? >doubt · early',
      'What do you need to look into? List the smaller questions, one per line, or just {question} itself if one look will do. >question · sub*',
      { each: 'question · this', list: 'question · sub', steps: [{ call: 'goal-look', with: { question: '{question · this}' } }] },
      { call: 'way-fit' },
      { call: 'way-plain' },
      'Is {question} still the right question? If you’d now ask something else, write it down: it can be a goal of its own. >question · revised',
      'Of {question · open}, which will you chase now, within your limits? One per line; the rest stay open in the write-up. >question · chase*',
      { each: 'question · this', list: 'question · chase', steps: [{ call: 'goal-look', with: { question: '{question · this}' } }] },
      { call: 'way-write' },
      { call: 'way-change' },
    ]),
  def('goal-decide', 'Decide something', 'Start a goal', 'A choice to make: what matters first, then the options, slowing down only for what is hard to undo.',
    sig([], ['aim', 'decision', 'next step', 'question · crux', 'doubt · method', 'strength · method']), [
      'What do you need to decide? Say it in a sentence. >aim',
      'What are you really deciding about {aim}, and why does it matter? >question',
      { call: 'way-options' },
      { each: 'option · this', list: 'option', steps: [{ call: 'way-try-on', with: { option: '{option · this}' } }] },
      'How does each of {option} do on what matters most? Where does each one really lose? One per line. >counterpoint*',
      'Which of {option} would be hard to undo? One per line, or leave it empty. >option · one-way*',
      { each: 'option · this', list: 'option · one-way', steps: [{ call: 'way-weak', with: { claim: '{option · this}' } }] },
      { call: 'way-choose' },
      'What would make you come back and change {decision}? >question · crux',
      { call: 'way-change' },
    ]),

  // ───────── Inside a goal: what the skeletons go round in ─────────
  def('goal-fix', 'Fix a part', 'Inside a goal', 'One problem fixed; a big one split into smaller fixes first.',
    sig(['aim', 'draft', 'strength'], ['draft', 'counterpoint · small']), [
      'Is fixing {aim} one sitting’s work? If not, list the smaller fixes, one per line; if it is, leave this empty. >counterpoint · sub*',
      { each: 'counterpoint · this', list: 'counterpoint · sub', carry: ['draft'], steps: [{ call: 'goal-fix', with: { aim: '{counterpoint · this}' } }] },
      { call: 'way-better', with: { counterpoint: '{aim}' } },
    ]),
  def('goal-look', 'Look into it', 'Inside a goal', 'One question looked into; one too big for a single look split into smaller ones first.',
    sig(['question'], ['finding', 'quote', 'counterpoint', 'question · open']), [
      'Could one look, or one person, answer {question}? If not, list the smaller questions, one per line; if so, leave this empty. >question · sub*',
      { each: 'question · this', list: 'question · sub', steps: [{ call: 'goal-look', with: { question: '{question · this}' } }] },
      { call: 'way-find-read' },
      { call: 'way-together' },
    ]),

  // ───────── Ask ─────────
  def('way-question', 'Find the real question', 'Ask', 'Many questions first, then the one worth answering.', sig(['aim'], ['question']), [
    'Write down every question you have about {aim}, one per line. Don’t answer or judge any of them yet. >question · sub*',
    'Of {question · sub}, which matters most? Turn it into a how or a why if you can, and finish it: “I want to find out ___ so that ___.” Could you start on it this week? If not, make it smaller. >question',
  ]),
  def('way-guess', 'Guess first', 'Ask', 'Say what you expect before you look, and what would change your mind.', sig(['question'], ['hypothesis', 'question · crux']), [
    'Before you look anything up, what do you expect to find about {question}? And what else could be true instead? One answer per line. >hypothesis*',
    'What would you have to see to change your mind? And how sure are you now: a hunch, leaning, pretty sure, near certain? >question · crux',
  ]),

  // ───────── Find ─────────
  def('way-find-read', 'Find and read', 'Find', 'Where to look, then each source read with care.', sig(['question'], ['finding', 'quote', 'doubt']), [
    { call: 'way-where' },
    { each: 'source · this', list: 'source', steps: [{ call: 'way-read', with: { source: '{source · this}' } }] },
  ]),
  def('way-where', 'Where to look', 'Find', 'First-hand before second-hand, and only what you can reach this week.', sig(['question'], ['source']), [
    'Where could you find out {question} this week? Think of who knows it first-hand, where the original is, and a good overview. One per line. >source*',
  ]),
  def('way-read', 'Read it', 'Find', 'Its point, its exact words and where they are, and who stands behind it.', sig(['source'], ['finding', 'quote', 'doubt']), [
    'What’s the main point of {source}, in one line? >finding',
    'Copy their exact words on that point, and where they are: a page, a time, a link. >quote',
    'Who made it, and who paid for it? Where did they get it, and does anyone independent say the same, or the opposite? Anything that makes you doubt it? >doubt',
  ]),
  def('way-ask', 'Ask someone', 'Find', 'What they did or saw, not what they think they would do.', sig(['source', 'question'], ['finding', 'quote']), [
    'Ask {source} about {question} through something that actually happened: “Tell me about the last time you…”, not “Would you…?” What did they do or see? >finding',
    'Anything they said you’d want to quote exactly? And who else should you talk to? >quote',
  ]),
  def('way-count', 'Count it', 'Find', 'The rule and the sample decided before you look, and an “unclear” column kept.', sig(['question'], ['data', 'finding']), [
    'Before you start: what exactly counts as a yes for {question}? Where will your examples come from, and how many will you look at? Decide now. >criterion',
    'Count them by {criterion}, with a column for “unclear”. What did you get? >data',
    'What does {data} say, in one line? >finding',
  ]),
  def('way-try', 'Try it small', 'Find', 'The guess that would sink everything, checked the cheapest way you can.', sig(['hypothesis'], ['experiment result', 'finding']), [
    'Of {hypothesis}, which would sink the whole thing if it were wrong? What’s the smallest, quickest way to check it, and what result would mean you were wrong? >next step',
    { wait: 'Run it: {next step}.' },
    'What happened, in plain numbers or words? >experiment result',
    'Was {experiment result} what you expected? What does it change? >finding',
  ]),
  def('way-together', 'Put findings together', 'Find', 'Side by side: where they agree, where they don’t, and what’s still open.', sig(['finding', 'doubt'], ['finding', 'counterpoint', 'question · open']), [
    'Put {finding} side by side. Where do they disagree? Write each disagreement as it is, one per line. Don’t settle it yet. >counterpoint*',
    'Set aside what would look the same whichever answer is true, and what {doubt} weakens. In one or two sentences, what do the rest say together? >finding',
    'What’s still unanswered? One per line. >question · open*',
  ]),

  // ───────── Argue ─────────
  def('way-plain', 'Say it plainly', 'Argue', 'One sentence a friend would get, how sure you are, and where it stops.', sig(['finding', 'claim · reconciled', 'hypothesis', 'doubt · early'], ['claim', 'question · crux']), [
    'From {finding} and {claim · reconciled}, what’s the one thing you’d now say is true, and where does it stop holding? Say how sure you are: a hunch, leaning, pretty sure, near certain. >claim',
    'Was {hypothesis} right? Does {doubt · early} still worry you? What would you need to see to stop believing it? >question · crux',
  ]),
  def('way-fit', 'Make them fit', 'Argue', 'Results that disagree: reconcile them, look further, or keep both and say so.', sig(['finding', 'counterpoint', 'hypothesis'], ['claim · reconciled', 'counterpoint', 'question · open']), [
    'Look at {counterpoint}, beside {finding} and what you expected, {hypothesis}. Could both sides be true, for different people, places, times or setups? Say how, or leave it empty. >claim · reconciled',
    'If you can’t tell, what question would settle it? One per line. >question · open*',
    'If you set one side aside, say why. If you keep both, say so: that’s allowed. >counterpoint',
  ]),
  def('way-back', 'Back it up', 'Argue', 'What backs it, and whether you’d see it even if you were wrong.', sig(['claim', 'finding'], ['evidence', 'doubt']), [
    'What’s the best you’ve got that backs up {claim}, looking at {finding}? Keep only what you wouldn’t see if you were wrong. One per line. >evidence*',
    'Where does each piece come from? Do several trace back to the same place? Is the backing strong, middling or thin? >doubt',
  ]),
  def('way-other-side', 'Argue the other side', 'Argue', 'Their case put so well they’d nod, and what of it still stands.', sig(['claim'], ['counterpoint', 'claim · revised']), [
    'Who’d disagree with {claim}? Put their case in the words they’d use, so well they’d nod. No digs. >counterpoint',
    'Where do you agree with them, and which of their points still stand after your best answer? Does what you’d say need to shrink to survive {counterpoint}? Rewrite it, or leave this empty. >claim · revised',
  ]),
  def('way-weak', 'Find the weak spots', 'Argue', 'Months from now it went wrong: what happened, and what everything rests on.', sig(['claim'], ['doubt', 'assumption · load-bearing', 'next step']), [
    'Jump ahead: it’s months from now and {claim} turned out wrong. What happened? Write the story. >doubt',
    'What are you taking for granted, about how things work or what matters? One per line. >assumption*',
    'Of {assumption}, which would sink the whole thing if it were false? One per line. >assumption · load-bearing*',
    'Take each of those: what early sign would tell you, and what’s the smallest check you could do now? One per line. >next step*',
  ]),
  def('way-write', 'Write it up', 'Argue', 'What you’d say, what backs it, the other side, and what’s still open.', sig(['claim', 'finding', 'quote', 'counterpoint', 'question · open', 'question · crux'], ['piece']), [
    { wait: 'Write it up: {claim} first, with what backs it ({finding}) and the exact words you kept ({quote}); then the other side, {counterpoint}; then what’s still open, {question · open}, and what would change your mind, {question · crux}.' },
    'Where is it? A link, or a few words. >piece',
  ]),

  // ───────── Decide ─────────
  def('way-options', 'Open up the options', 'Decide', 'What you’re really after, then every way to go, including none.', sig(['question'], ['option', 'criterion']), [
    'What are you really after with {question}? Why does that matter? Ask why once more. >criterion',
    'List every way you could go, one per line, including doing nothing, doing both, and what someone you know did. >option*',
  ]),
  def('way-try-on', 'Try it on', 'Decide', 'One option pictured as an ordinary week, then the thing you’d need to find out, found out.', sig(['option'], ['finding']), [
    'Picture choosing {option}. What would an ordinary week look like? >finding',
    'What would you need to know or try, to be sure? Who has chosen it that you could ask? >next step',
    { wait: 'Find out: {next step}.' },
    'What did you learn? >finding',
  ]),
  def('way-choose', 'Choose', 'Decide', 'What matters first, then your call, its reason, and the next thing to do.', sig(['option', 'criterion', 'finding', 'counterpoint', 'doubt', 'assumption · load-bearing'], ['decision', 'next step']), [
    'With {criterion} first, and {finding}, {counterpoint}, {doubt} and what it all rests on ({assumption · load-bearing}) beside you, which of {option} comes out ahead? Your call, and the one-line reason. >decision',
    'What’s the very next thing you’ll do about it? >next step',
  ]),

  // ───────── Make ─────────
  def('way-shape', 'Shape it', 'Make', 'What you’re borrowing from, the big parts, your limits, and what “done enough” means.', sig(['aim'], ['outline', 'criterion · done', 'criterion · limit']), [
    'Who is {aim} for, and what are two or three things you’ve seen, heard or used that have something you want? One per line. >source*',
    'With {source} in mind, what are the three to five big parts, in order? One per line. It’s a guess you can change. >outline*',
    'How much time or effort will you give it, and what will you use and not use? >criterion · limit',
    'How will you know it’s done enough? Name one or two things it has to do. >criterion · done',
  ]),
  def('way-rough', 'Get a rough one out', 'Make', 'The roughest whole version, start to finish, in a time you can manage.', sig(['outline', 'criterion · limit'], ['draft']), [
    'Within {criterion · limit}, how long will you give a first go today? What’s the roughest whole version of {outline} that fits in that time? >next step',
    { wait: 'Your first go: {next step}. Rough is the point: leave gaps, use stand-ins.' },
    'How did it go? Where is it, or what is it like, and where would you pick up? A link or a few words. >draft',
  ]),
  def('way-fresh', 'Look at it fresh', 'Make', 'What’s working first, then where it falls short, big things apart from small.', sig(['draft', 'criterion · done', 'doubt · early'], ['strength', 'counterpoint · big', 'counterpoint · small']), [
    { wait: 'A night away from {draft}, so you come back to it like a stranger.' },
    'Go through it once without fixing anything. What’s working? What would you hate to lose? One per line. >strength*',
    'Check it against {criterion · done} and your early worries, {doubt · early}. Where does it fall short as a whole: what it’s for, the order, something missing? One per line. >counterpoint · big*',
    'And what small things would you change? One per line. >counterpoint · small*',
  ]),
  def('way-better', 'Make it better', 'Make', 'One problem: a few ways to deal with it, one chosen and made.', sig(['draft', 'counterpoint', 'strength'], ['draft', 'counterpoint · small']), [
    'What are two or three ways you could deal with {counterpoint}? One per line. >option*',
    'Pick one of {option} and make the change, keeping {strength}. Where is the new version, or what changed? A link or a few words. >draft',
    'Anything left over, or anything it broke? One per line, or leave it empty. >counterpoint · small*',
  ]),
  def('way-sketch', 'Sketch to figure it out', 'Make', 'Several tiny, fast versions side by side, then one that takes the best of them.', sig(['question'], ['drawing', 'finding']), [
    { wait: 'Three to six tiny, fast sketches of {question}: boxes, arrows, stick figures, a hummed line. A minute or two each, no erasing.' },
    'Make one more that takes the best bits from the others. Where is it, or what is it like? >drawing',
    'What does {drawing} show you that you didn’t know? >finding',
  ]),
  def('way-done', 'Call it done', 'Make', 'Judged against what you said “done enough” means, and compared to nothing, not to perfect.', sig(['draft', 'criterion · done', 'counterpoint · small'], ['piece', 'next step']), [
    'Look at {criterion · done}, and compare {draft} to not having made it, not to a perfect version. Of {counterpoint · small}, what would anyone else notice? What’s for next time? One per line. >next step*',
    'Share it, or put it to use. Where is it? A link, or a few words. >piece',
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
          block.items = items(l.steps);
          return { id: id(), ref: block.id };
        }
        const any: Routine = { id: seqId(), words: 'In any order', named: false, createdAt: WRITTEN, items: [], any: true };
        put(any);
        any.items = l.any.map((p) => {
          const part: Routine = { id: seqId(), words: p.part, named: false, createdAt: WRITTEN, items: [] };
          put(part);
          part.items = items(p.steps);
          return { id: id(), ref: part.id };
        });
        return { id: id(), ref: any.id };
      });
    const root: Routine = { id: d.id, words: d.name, named: true, createdAt: WRITTEN, items: [], open: true, home: true, ...(d.sig && { sig: { takes: [...d.sig.takes], gives: [...d.sig.gives] } }) };
    put(root);
    root.items = items(d.steps);
  }
  return { app: 'wanderment', exportedAt: WRITTEN, data: { version: DATA_VERSION, threads: {}, activities: {}, routines, runs: {} } };
}

/** The library as it ships: a backup file (the export format). */
export const LIBRARY_BACKUP: Backup = buildLibrary();
