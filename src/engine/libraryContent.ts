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
 * the routine; `decide` is a decision (its options, or the routines its options lead to); `any` is In any order, each part a step broken down; `slot` is a routine row whose routine is a value.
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
  /**
   * Revision 79: a decision — a step that gives the option chosen (`>name` in its words). `options`: what is chosen
   * from. `routes` instead: each option is a routine (by its id here), named as that routine is, and the value holds
   * it, so a `slot` row after it runs the routine chosen. Every route gives the same named output.
   */
  | { decide: string; options?: string[]; routes?: Id[] };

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
 * and grounded in the research in `reports/goals-starters-research-*.md`. Every routine says what it takes and gives, and
 * nothing a routine gives goes unread (`src/goals/starters.test.js`). A person's copy is theirs to change; this file is
 * never written into it.
 *
 * Revision 79 (rewritten 2026-12-05 from `docs/routines-as-procedures-draft.md`): every routine is a procedure. A step
 * names one operation on what it reads and gives its answer a name; no first person, no hint, no form, nothing optional.
 * What passes between routines (a signature, a list gone through, a value bound at a call) is a type from Goals'
 * vocabulary (`src/goals/vocabulary.js`); a step's own answer, read only by the steps after it, has a plain name ("the
 * key question"). A decision is passed on to the step after it, or each option is a routine (`routes`) and the row after
 * it runs the one chosen; every such routine gives the same named output first. Those routines (`part-…`) sit under
 * Inside a goal and are not offered as ways of working.
 */
export const LIBRARY_HEADINGS: readonly string[] = ['Start a goal', 'Inside a goal', 'Ask', 'Find', 'Argue', 'Decide', 'Make', 'Notice', 'Review'];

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
    sig([], ['aim', 'piece', 'next step', 'aim · revised']), [
      'Name the thing to end up with >aim',
      { call: 'way-shape' },
      'Suppose {aim} is finished and it failed. List the reasons, going through {outline} part by part >doubt · early*',
      { call: 'way-rough' },
      { call: 'way-fresh' },
      { decide: 'Decide whether any of {counterpoint · big} has to be fixed before {draft} can meet {criterion · done} >what to do about the big problems', routes: ['part-fix-big', 'part-keep-draft'] },
      { slot: 'what to do about the big problems' },
      { decide: 'Decide whether {draft} is still the thing aimed at: {aim} >whether the aim stands', options: ['It is', 'The aim has moved'] },
      'Given {whether the aim stands}, state the aim that {draft} serves now >aim · revised',
      { call: 'way-done' },
    ]),
  def('goal-find', 'Find something out', 'Start a goal', 'A question I need answered: guess first, look until one look will do, then put what I found side by side.',
    sig([], ['aim', 'piece', 'claim', 'question · open', 'question · revised']), [
      'Name what is to be found out >aim',
      { call: 'way-question' },
      { call: 'way-guess' },
      'Suppose a year has passed and {hypothesis} was the wrong answer to {question}. Say what was missed >doubt · early',
      { call: 'goal-look' },
      { call: 'way-fit' },
      { decide: 'Decide whether any of {question · open} must be answered before a claim can be made from {claim · reconciled} >whether to look again', routes: ['part-look-again', 'part-claim-stands'] },
      { slot: 'whether to look again' },
      { call: 'way-plain' },
      { decide: 'Decide whether {claim} answers the question as first asked: {question} >whether the question stands', options: ['It does', 'It answers a different question'] },
      'Given {whether the question stands}, state the question that {claim} answers >question · revised',
      { call: 'way-write' },
    ]),
  def('goal-decide', 'Decide something', 'Start a goal', 'A choice to make: what matters first, then the options, slowing down only for what is hard to undo.',
    sig([], ['aim', 'decision', 'next step', 'question · crux']), [
      'Name the choice to be made >aim',
      'Restate {aim} as the question it has to answer >question',
      { call: 'way-options' },
      { each: 'option · this', list: 'option', steps: [{ call: 'way-try-on', with: { option: '{option · this}' } }] },
      'Say where each of {option} loses on {criterion}, going by {finding} >counterpoint*',
      { decide: 'Decide whether any of {option} would be hard to undo, going by {finding} >how carefully to check', routes: ['part-one-way', 'part-undo'] },
      { slot: 'how carefully to check' },
      { call: 'way-choose' },
    ]),

  // Decision 11 (2026-12-06, Miguel): the general routine is enough on its own to break any aim down recursively, each
  // step answerable as it stands, its practice a way to drill into when wanted. One output per step; a breakdown always
  // ends by giving its step's output (map, then reduce). The seven slots are a view over its steps.
  def('goal-investigate', 'Work it out', 'Start a goal', 'Any aim: what done means, a guess, then done directly or split into parts worked out the same way, a look back, then what next.',
    sig(['aim'], ['claim', 'doubt · method', 'aim · revised']), [
      'Say what {aim} is for and what done enough looks like, as points that can be checked >criterion · done*',
      'List, point by point, what working on {aim} will come to against {criterion · done}, before starting >hypothesis*',
      { decide: 'Decide whether {aim} can be done directly, in one sitting, as it stands >how big', routes: ['part-do-it', 'part-split'] },
      { slot: 'how big' },
      'Set {hypothesis} beside {finding}, point by point: what held, what missed, and what came that was not expected >the gaps*',
      'State {finding} as a claim about {aim}, against {criterion · done}, given {the gaps} >claim',
      'List the points of {criterion · done} that {claim} still leaves unmet, each as an aim that stands on its own and says what it gives {aim}, or say that none is >next step*',
      'List what to do differently in how the work is done, from {the gaps}, or say that nothing should change >doubt · method*',
      { decide: 'Decide whether the work still open, {next step}, has to be worked out before {aim} counts as done >whether to go deeper', routes: ['part-go-deeper', 'part-settle-now'] },
      { slot: 'whether to go deeper' },
      { decide: 'Decide whether {claim} settles {aim} as it was set >what next', routes: ['part-send-up', 'part-reaim', 'part-rehow'] },
      { slot: 'what next' },
    ]),
  // The base case: the work done as it stands. How to do it is a way to drill into (Make it, Find it out, Decide it),
  // each ending on what came of it.
  def('part-do-it', 'Do it', 'Inside a goal', 'Done directly, in one sitting: what came of it, against what done means.',
    sig(['aim', 'criterion · done'], ['finding']), [
      'Describe what came of doing {aim}, against {criterion · done}, with where it is >finding',
    ]),
  // The recursive case (map, then reduce): parts that each say what they give the aim, each worked out as a goal of its
  // own by this same routine, then what they come to together.
  def('part-split', 'Split it', 'Inside a goal', 'Parts that each say what they give the aim, each worked out the same way as a goal of its own, then put together.',
    sig(['aim', 'criterion · done'], ['finding']), [
      'List the parts {aim} splits into, each as an aim that stands on its own and says what it gives {aim}, in the order to work them >the parts*',
      'Add to {the parts} a part for every point of {criterion · done} that none of them covers, or say that none is missing >aim · sub*',
      'Find out what each of {aim · sub} comes to, each worked out as a goal of its own >finding · sub*',
      'State what {finding · sub} come to together for {aim}, against {criterion · done} >finding',
    ]),
  def('part-go-deeper', 'Work out what is still open', 'Inside a goal', 'Each piece of work still open, worked out the same way as a goal of its own, then what it all comes to.',
    sig(['aim', 'next step', 'claim', 'criterion · done'], ['claim']), [
      'Find out what each of {next step} comes to, each worked out as a goal of its own >finding · sub*',
      'State what {claim} comes to for {aim} now, with {finding · sub}, against {criterion · done} >claim',
    ]),
  def('part-settle-now', 'Settle it on what came back', 'Inside a goal', 'Nothing still open has to be worked out first: what came back is enough.',
    sig(['claim'], ['claim']), [
      'State {claim} as it stands, on what came back >claim',
    ]),
  def('part-send-up', 'Send it up', 'Inside a goal', 'It settles the aim: what it comes to goes to whatever it was for.',
    sig(['claim'], ['claim']), [
      'State {claim} as the answer, to hand on >claim',
    ]),
  def('part-reaim', 'Rewrite the aim', 'Inside a goal', 'It settles a different aim: the aim rewritten, the old one kept, and the new one worked out.',
    sig(['aim', 'claim'], ['claim', 'aim · revised', 'doubt · method']), [
      'Rewrite {aim} as what {claim} shows it is really about >aim · revised',
      { call: 'goal-investigate', with: { aim: '{aim · revised}' } },
    ]),
  def('part-rehow', 'Go about it another way', 'Inside a goal', 'The way taken fell short: why, then the same aim worked out again, another way.',
    sig(['aim', 'claim'], ['claim', 'doubt · method', 'aim · revised']), [
      'Say what in the way taken kept {claim} short of {aim} >doubt · method*',
      { call: 'goal-investigate', with: { aim: '{aim}' } },
    ]),
  // Ways to drill into from Do it (decision 11): each works an aim through and ends on what came of it.
  def('way-make', 'Make it', 'Make', 'A rough whole first, then the biggest problems one at a time; what it shows comes back.',
    sig(['aim'], ['finding', 'piece']), [
      { call: 'way-shape' },
      'Suppose {aim} is finished and it failed. List the reasons, going through {outline} part by part >doubt · early*',
      { call: 'way-rough' },
      { call: 'way-fresh' },
      { decide: 'Decide whether any of {counterpoint · big} has to be fixed before {draft} can meet {criterion · done} >what to do about the big problems', routes: ['part-fix-big', 'part-keep-draft'] },
      { slot: 'what to do about the big problems' },
      { call: 'way-done' },
      'State what {piece} shows about {aim}, against {criterion · done} and {doubt · early}, with {next step} still to do >finding',
    ]),
  def('way-find-out', 'Find it out', 'Find', 'The real question, a guess, a look until one look will do, then what was found, side by side.',
    sig(['aim'], ['finding', 'piece']), [
      { call: 'way-question' },
      { call: 'way-guess' },
      'Suppose a year has passed and {hypothesis} was the wrong answer to {question}. Say what was missed >doubt · early',
      { call: 'goal-look' },
      { call: 'way-fit' },
      { decide: 'Decide whether any of {question · open} must be answered before a claim can be made from {claim · reconciled} >whether to look again', routes: ['part-look-again', 'part-claim-stands'] },
      { slot: 'whether to look again' },
      { call: 'way-plain' },
      { call: 'way-write' },
      'State what {claim} finds out about {aim}, by {piece} >finding',
    ]),
  def('way-decide', 'Decide it', 'Decide', 'What matters first, then the options, slowing down only for what is hard to undo.',
    sig(['aim'], ['finding', 'decision']), [
      'Restate {aim} as the question it has to answer >question',
      { call: 'way-options' },
      { each: 'option · this', list: 'option', steps: [{ call: 'way-try-on', with: { option: '{option · this}' } }] },
      'Say where each of {option} loses on {criterion}, going by {finding} >counterpoint*',
      { decide: 'Decide whether any of {option} would be hard to undo, going by {finding} >how carefully to check', routes: ['part-one-way', 'part-undo'] },
      { slot: 'how carefully to check' },
      { call: 'way-choose' },
      'State {decision} and what it rests on, for {aim}: what would reverse it, {question · crux}, and its first act, {next step} >finding',
    ]),
  // ───────── Inside a goal: what the skeletons go round in, and what their decisions lead to ─────────
  def('goal-fix', 'Fix a part', 'Inside a goal', 'One problem fixed: in one sitting, or split into smaller fixes first.',
    sig(['aim', 'draft', 'strength'], ['draft', 'counterpoint · small']), [
      { decide: 'Decide whether {aim} can be fixed in {draft} in one sitting >how to fix it', routes: ['part-fix-once', 'part-fix-parts'] },
      { slot: 'how to fix it' },
    ]),
  def('part-fix-once', 'Fix it in one sitting', 'Inside a goal', 'A few ways to deal with it, one chosen and made.',
    sig(['aim', 'draft', 'strength'], ['draft', 'counterpoint · small']), [
      { call: 'way-better', with: { counterpoint: '{aim}' } },
    ]),
  def('part-fix-parts', 'Split it into smaller fixes', 'Inside a goal', 'The smaller fixes it splits into, each made from the draft the one before left.',
    sig(['aim', 'draft', 'strength'], ['draft', 'counterpoint · small']), [
      'List the smaller fixes {aim} splits into, in the order to make them in {draft} >counterpoint · sub*',
      { each: 'counterpoint · this', list: 'counterpoint · sub', carry: ['draft'], steps: [{ call: 'goal-fix', with: { aim: '{counterpoint · this}' } }] },
    ]),
  def('part-fix-big', 'Fix the big problems', 'Inside a goal', 'Each big problem fixed in turn, each from the draft the one before left.',
    sig(['counterpoint · big', 'draft', 'strength'], ['draft', 'counterpoint · small']), [
      { each: 'counterpoint · this', list: 'counterpoint · big', carry: ['draft'], steps: [{ call: 'goal-fix', with: { aim: '{counterpoint · this}' } }] },
    ]),
  def('part-keep-draft', 'Keep the draft as it stands', 'Inside a goal', 'Nothing big has to be fixed: the draft goes on as it is.',
    sig(['draft'], ['draft']), [
      'State {draft} as it stands, to go on with >draft',
    ]),
  def('goal-look', 'Look into it', 'Inside a goal', 'One question looked into: in one look, or split into smaller questions first.',
    sig(['question'], ['finding', 'quote', 'counterpoint', 'question · open']), [
      { decide: 'Decide whether one look will answer {question} >how to look into it', routes: ['way-find-read', 'part-look-parts'] },
      { slot: 'how to look into it' },
      { call: 'way-together' },
    ]),
  def('part-look-parts', 'Split it into smaller questions', 'Inside a goal', 'The smaller questions whose answers add up, each looked into.',
    sig(['question'], ['finding', 'quote', 'doubt']), [
      'List the smaller questions whose answers add up to the answer to {question} >question · sub*',
      { each: 'question · this', list: 'question · sub', steps: [{ call: 'goal-look', with: { question: '{question · this}' } }] },
      'Say what still gives pause in {finding} and {quote}, given {counterpoint} and {question · open}, or say that nothing does >doubt',
    ]),
  def('part-look-again', 'Look into the open questions', 'Inside a goal', 'The open questions that cannot wait, each looked into, then fitted with the rest.',
    sig(['question · open', 'finding', 'counterpoint'], ['claim · reconciled', 'finding', 'quote', 'counterpoint', 'question · open']), [
      'List the ones of {question · open} to answer now, most needed first >question · chase*',
      { each: 'question · this', list: 'question · chase', steps: [{ call: 'goal-look', with: { question: '{question · this}' } }] },
      { call: 'way-fit' },
    ]),
  def('part-claim-stands', 'Go on with what the findings say', 'Inside a goal', 'Nothing open has to be answered first: what the findings say together stands.',
    sig(['claim · reconciled'], ['claim · reconciled']), [
      'State what the findings say together, as {claim · reconciled} has it >claim · reconciled',
    ]),
  def('part-one-way', 'Check the ones that are hard to undo', 'Inside a goal', 'The options with no way back, each checked for how it could go wrong.',
    sig(['option', 'finding'], ['doubt']), [
      'List the ones of {option} that could not easily be undone, going by {finding} >option · one-way*',
      { each: 'option · this', list: 'option · one-way', steps: [{ call: 'way-weak', with: { claim: '{option · this}' } }] },
      'Say what stands against each of {option · one-way}: how it went wrong in {doubt}, what it rests on in {assumption · load-bearing}, and the checks still to make in {next step} >doubt*',
    ]),
  def('part-undo', 'Say how each could be undone', 'Inside a goal', 'Nothing is hard to undo: how each option could be taken back.',
    sig(['option', 'finding'], ['doubt']), [
      'Say how each of {option} could be undone if it proved wrong, going by {finding} >doubt*',
    ]),
  def('part-share-as-is', 'Share it as it stands', 'Inside a goal', 'It is done enough: the draft is what gets shared.',
    sig(['draft'], ['draft']), [
      'State {draft} as it stands, to share >draft',
    ]),
  def('part-last-fix', 'Make one last fix', 'Inside a goal', 'Not done enough yet: the one fix that would make it so.',
    sig(['draft', 'counterpoint'], ['draft']), [
      'Name the one fix from {counterpoint} that would make {draft} done enough >the last fix',
      { wait: 'Make the fix: {the last fix}.' },
      'Give the draft with {the last fix} made, by its link or its title >draft',
    ]),

  // ───────── Ask ─────────
  // 2026-12-05 (Miguel, Revision 87): a step is answered as it stands and asks for its output in the form what reads it
  // needs (open questions, so nothing later rewrites them). How to produce it is a routine of its own, Raise the
  // questions, offered on the step (I'm not sure yet) for when that guidance is wanted: never a required part.
  def('way-raise', 'Raise the questions', 'Ask', 'The aim taken part by part, and what is not known about each part, asked openly.', sig(['aim'], ['question · sub']), [
    'Name the parts of {aim}: who is involved, what is made or changed, when, where, and the result wanted >aim · sub*',
    { each: 'aim · this', list: 'aim · sub', steps: ['Ask what about {aim · this} is not known yet, each as a question that starts with how, why, what or which >question · sub*'] },
  ]),
  def('way-question', 'Find the real question', 'Ask', 'Many questions first, then the one worth answering.', sig(['aim'], ['question']), [
    'List every question {aim} raises, each as a question that starts with how, why, what or which, answering none >question · sub*',
    'Name the one of {question · sub} whose answer {aim} most depends on >the key question',
    'Say what the answer to {the key question} will be used for in {aim} >the use',
    'Narrow {the key question} to what can be started on this week, keeping {the use} >question',
  ]),
  def('way-guess', 'Guess first', 'Ask', 'What I expect before I look, what else could be true, and what would tell them apart.', sig(['question'], ['hypothesis', 'question · crux']), [
    'Say the answer expected to {question}, before looking anything up >the guess',
    'List what else could be true instead of {the guess} >the rivals*',
    'Say what would be seen if {the guess} were right and not if any of {the rivals} were >question · crux',
    { decide: 'Decide how sure {the guess} is, against {the rivals} and {question · crux} >how sure', options: ['A hunch', 'Leaning', 'Pretty sure', 'Near certain'] },
    'Write {the guess} and each of {the rivals} as claims that {question · crux} could tell apart, the guess first with {how sure} >hypothesis*',
  ]),

  // ───────── Find ─────────
  def('way-find-read', 'Find and read', 'Find', 'Where to look, then each source read with care.', sig(['question'], ['finding', 'quote', 'doubt']), [
    { call: 'way-where' },
    { each: 'source · this', list: 'source', steps: [{ call: 'way-read', with: { source: '{source · this}' } }] },
  ]),
  def('way-where', 'Where to look', 'Find', 'First-hand before second-hand, and only what I can reach this week.', sig(['question'], ['source']), [
    'Say what kind of thing would settle {question}: a record, a measurement, a person’s account >what would settle it',
    'List who or what holds {what would settle it}, first-hand before second-hand >the candidates*',
    'Keep the ones of {the candidates} reachable this week, in the order to try them. If none is, name the nearest thing that is >source*',
  ]),
  def('way-read', 'Read it', 'Find', 'Its exact words and where they are, who stands behind it, and its point as far as that lets it stand.', sig(['source'], ['finding', 'quote', 'doubt']), [
    { wait: 'Read {source} through once.' },
    'Copy the passage of {source} that holds its main point, with where it is >quote',
    'Name who stands behind {source}: its maker and whoever paid >who is behind it',
    'Say where {source} got what {quote} says >its basis',
    'Say what gives pause in {who is behind it} and {its basis}, or that nothing does >doubt',
    'Say the main point of {quote} in one line, as far as {doubt} lets it stand >finding',
  ]),
  def('way-ask', 'Ask someone', 'Find', 'What they did or saw, not what they think they would do.', sig(['source', 'question'], ['finding', 'quote']), [
    'Turn {question} into a request to {source} for the last time it happened to them >the ask',
    { wait: 'Ask {source}: {the ask}. Keep their words.' },
    'Copy what {source} said that bears on {question}, word for word >quote',
    'Say what {quote} shows they did or saw about {question}, leaving out what they suppose >finding',
  ]),
  def('way-count', 'Count it', 'Find', 'The rule and the sample fixed before looking, and an “unclear” column kept.', sig(['question'], ['finding', 'data']), [
    'Say what counts as a yes for {question}, so that two people would count alike >criterion',
    'Fix the sample before seeing any of it: where the examples for {criterion} come from and how many >the sample',
    { wait: 'Count {the sample} by {criterion}: yes, no, unclear.' },
    'Write the tally of {the sample}: yes, no, unclear >data',
    'Say in one line what {data} shows about {question}, as far as the unclear ones allow >finding',
  ]),
  def('way-try', 'Try it small', 'Find', 'The guess that would sink everything, checked the cheapest way I can.', sig(['hypothesis'], ['finding', 'experiment result']), [
    'Name the one of {hypothesis} that would sink the rest if it were wrong >the riskiest guess',
    'Say what would be seen if {the riskiest guess} were wrong >what would refute it',
    'Name the smallest, quickest check that could show {what would refute it} >next step',
    { wait: 'Run the check: {next step}.' },
    'Write what happened in {next step}, in plain numbers or words >experiment result',
    { decide: 'Decide what the check showed: {experiment result} against {what would refute it} >the outcome', options: ['The guess stands', 'The guess is refuted', 'The check could not tell'] },
    'Say what changes for {the riskiest guess}, given {the outcome} and {experiment result} >finding',
  ]),
  def('way-together', 'Put findings together', 'Find', 'Side by side: what still stands, where it disagrees, what’s open, and what it shows together.', sig(['finding', 'doubt'], ['finding', 'counterpoint', 'question · open']), [
    'List the ones of {finding} that still stand once {doubt} is applied >the findings that stand*',
    'List where {the findings that stand} disagree, each disagreement as it is, or say that they agree >counterpoint*',
    'List the questions that {the findings that stand} and {counterpoint} leave open >question · open*',
    'Say in one or two sentences what {the findings that stand} show together, leaving {question · open} open >finding',
  ]),

  // ───────── Argue ─────────
  def('way-plain', 'Say it plainly', 'Argue', 'One sentence a friend would get, where it stops, and how sure I am.', sig(['finding', 'claim · reconciled', 'hypothesis', 'doubt · early'], ['claim', 'question · crux']), [
    'Say what {finding} and {claim · reconciled} show, in one sentence a friend would follow >the plain sentence',
    'Say where {the plain sentence} stops holding, with {doubt · early} in mind >its limits',
    'Say what would have to be seen to give up {the plain sentence}, beyond {its limits} >question · crux',
    { decide: 'Decide how the first guess, {hypothesis}, fared against {the plain sentence} >how the guess fared', options: ['It held', 'It held in part', 'It was wrong'] },
    { decide: 'Decide how sure {the plain sentence} is, given {its limits} and {how the guess fared} >how sure', options: ['A hunch', 'Leaning', 'Pretty sure', 'Near certain'] },
    'Write the claim: {the plain sentence} with {its limits} and {how sure} >claim',
  ]),
  def('way-fit', 'Make them fit', 'Argue', 'Results that disagree: how both could hold, a ruling, and what they say together.', sig(['finding', 'counterpoint'], ['claim · reconciled', 'counterpoint', 'question · open']), [
    'State the two sides of {counterpoint}, each in its own sentence, or say that {finding} agree >the two sides',
    'Say under what difference both of {the two sides} could be true: other people, places, times or setups. Or say that none shows >how both could hold',
    { decide: 'Decide what to do with {the two sides}, given {how both could hold} >the ruling', options: ['Both hold, under that difference', 'One side gives way', 'It cannot be told yet', 'There was none'] },
    'Name the side of {the two sides} that {the ruling} sets aside and why, or say that it sets neither aside >counterpoint',
    'List what would have to be found out to settle {the two sides}, or say that {the ruling} settles it >question · open*',
    'State what {finding} say together, in line with {the ruling} and {how both could hold} >claim · reconciled',
  ]),
  def('way-back', 'Back it up', 'Argue', 'What backs it, whether I’d see it even if I were wrong, and how strong that leaves it.', sig(['claim', 'finding'], ['evidence', 'doubt']), [
    'List the ones of {finding} that bear on {claim} >the candidates*',
    'Strike from {the candidates} the ones that would be seen even if {claim} were wrong, or say that none would >what tells*',
    'Name where each of {what tells} comes from >their origins',
    'Say which of {their origins} are the same place, or that none are >doubt',
    { decide: 'Decide how strong the backing for {claim} is, from {what tells} and {doubt} >how strong', options: ['Strong', 'Middling', 'Thin', 'None'] },
    'List the backing that stands from {what tells}, each origin once, headed by {how strong} >evidence*',
  ]),
  def('way-other-side', 'Argue the other side', 'Argue', 'Their case put so well they’d nod, a verdict, and the claim restated to say it.', sig(['claim'], ['claim · revised', 'counterpoint']), [
    'Say what would be true instead if {claim} were wrong >the rival',
    'Make the best case for {the rival}, as someone who holds it would >counterpoint',
    'Say what in {counterpoint} {claim} cannot answer, or that it answers all of it >what stands against it',
    { decide: 'Decide what {what stands against it} does to {claim} >the verdict', options: ['It holds', 'It needs narrowing', 'It falls'] },
    'Restate {claim} to say that: {the verdict} >claim · revised',
  ]),
  def('way-weak', 'Find the weak spots', 'Argue', 'Months from now it went wrong: what happened, what it rests on, and the early signs.', sig(['claim'], ['assumption · load-bearing', 'doubt', 'next step']), [
    'Suppose it is months on and {claim} turned out wrong. Tell the story of what happened >doubt',
    'List what {doubt} shows was taken for granted in {claim} >assumption*',
    'Keep the ones of {assumption} that alone would sink {claim} if false, or say that none would >what it rests on*',
    'Name the smallest check that could be made now on each of {what it rests on} >next step*',
    'Write each of {what it rests on} with the early sign, taken from {next step}, that it is failing >assumption · load-bearing*',
  ]),
  def('way-write', 'Write it up', 'Argue', 'What I’d say, what backs it, the other side, and what’s still open.', sig(['claim', 'finding', 'quote', 'counterpoint', 'question · open', 'question · crux'], ['piece']), [
    'Order the material for a reader: {claim}, its backing in {finding} and {quote}, the other side in {counterpoint}, and what is open in {question · open} and {question · crux} >outline*',
    { wait: 'Write it up from {outline}.' },
    'Give the piece written from {outline} by its link or its title >piece',
  ]),

  // ───────── Decide ─────────
  def('way-options', 'Open up the options', 'Decide', 'What I’m really after, then every way to go, including none.', sig(['question'], ['option', 'criterion']), [
    'Say what the choice in {question} is meant to get >the want',
    'Say why {the want} matters >the reason behind it',
    'Say why {the reason behind it} matters, down to what is wanted for its own sake >criterion',
    'List every way to get {criterion}, however unlikely >the first options*',
    'Extend {the first options} with doing nothing, doing two at once, and a way someone else took >option*',
  ]),
  def('way-try-on', 'Try it on', 'Decide', 'One option pictured as an ordinary week, its shakiest part found out, and the week pictured again.', sig(['option'], ['finding']), [
    'Describe an ordinary week with {option} chosen >the week pictured',
    'Name the part of {the week pictured} that is a guess >the uncertain part',
    'Name the smallest way to find out {the uncertain part}: a trial, or someone who has chosen it >next step',
    { wait: 'Find out: {next step}.' },
    'Write what was found about {the uncertain part} >what was found',
    'Describe {the week pictured} again with {what was found} known >finding',
  ]),
  def('way-choose', 'Choose', 'Decide', 'The option that loses least, what would reverse it, its first act, and the call.', sig(['option', 'criterion', 'finding', 'counterpoint', 'doubt'], ['decision', 'question · crux', 'next step']), [
    'Name the one of {option} that loses least on {criterion}, going by {finding} and {counterpoint} >the leading option',
    'Say what would make {the leading option} the wrong pick, from {counterpoint} and {doubt} >question · crux',
    'Name the first act {the leading option} requires >next step',
    { decide: 'Decide whether to commit to {the leading option}, given {question · crux} and {next step} >the commitment', options: ['Commit', 'Commit, watching for what would reverse it', 'Not yet'] },
    'Write the decision: {the leading option}, the reason it beats the rest in {counterpoint}, and {the commitment} >decision',
  ]),

  // ───────── Make ─────────
  def('way-shape', 'Shape it', 'Make', 'Who it’s for, what “done enough” means, what to borrow, my limits, and the big parts.', sig(['aim'], ['outline', 'audience', 'criterion · done', 'criterion · limit']), [
    'Name who {aim} is for >audience',
    'Say the one or two things {aim} must do for {audience} to be done enough >criterion · done',
    'List two or three existing things that do {criterion · done} for {audience} >example*',
    'Say what each of {example} has that is worth borrowing >what to borrow',
    'Set the limit for {aim}: the time it gets, and what will and will not be used >criterion · limit',
    'Lay out the big parts in order, three to five, from {what to borrow}, to meet {criterion · done} within {criterion · limit} >outline*',
  ]),
  def('way-rough', 'Get a rough one out', 'Make', 'The roughest whole version, start to finish, in a time I can manage.', sig(['outline', 'audience', 'criterion · limit'], ['draft']), [
    'Name, part by part through {outline}, the least that would stand in for it for {audience} >the stand-ins*',
    'Cut {the stand-ins} to what fits today within {criterion · limit}, keeping it whole from start to finish >next step',
    { wait: 'Make the rough version: {next step}. Gaps and stand-ins are fine.' },
    'Describe the draft as it stands, part by part against {next step}, with where it is >draft',
  ]),
  def('way-fresh', 'Look at it fresh', 'Make', 'What’s working first, then where it falls short, small things apart from big.', sig(['draft', 'criterion · done', 'doubt · early'], ['counterpoint · big', 'strength', 'counterpoint · small']), [
    { wait: 'Leave {draft} for a night.' },
    'List what is working in {draft}, before fixing anything >strength*',
    'List every place {draft} falls short of {criterion · done}, leaving {strength} alone >the shortfalls*',
    'Add to {the shortfalls} each of {doubt · early} that came true, or say that none did >all the shortfalls*',
    'Pick out the ones of {all the shortfalls} fixable without touching the whole, or say that none is >counterpoint · small*',
    'List the rest of {all the shortfalls}, apart from {counterpoint · small}: the ones that change the whole, worst first. Or say that none does >counterpoint · big*',
  ]),
  def('way-better', 'Make it better', 'Make', 'One problem: a few ways to deal with it, what each costs, one chosen and made.', sig(['draft', 'counterpoint', 'strength'], ['draft', 'counterpoint · small']), [
    'List two or three ways to deal with {counterpoint} in {draft} >the ways*',
    'Say what each of {the ways} would cost of {strength} >what each costs',
    'Name the one of {the ways} to take, going by {what each costs} >the way chosen',
    { wait: 'Make the change: {the way chosen}.' },
    'List what {the way chosen} left over or broke, or say that it left nothing >counterpoint · small*',
    'Describe the draft as it now stands after {the way chosen}, with where it is >draft',
  ]),
  def('way-sketch', 'Sketch to figure it out', 'Make', 'Several tiny, fast versions side by side, then one that takes the best of them.', sig(['question'], ['finding', 'drawing']), [
    { wait: 'Make three to six tiny, fast sketches of {question}: boxes, arrows, stick figures, a hummed line. A minute or two each, no erasing.' },
    'Name the best bit of each sketch of {question} >the best bits*',
    { wait: 'Make one more sketch that joins {the best bits}.' },
    'Describe the sketch that joins {the best bits}, with where it is >drawing',
    'Say what {drawing} shows that {question} did not >finding',
  ]),
  def('way-done', 'Call it done', 'Make', 'Judged against what “done enough” means, and compared to nothing, not to perfect.', sig(['draft', 'criterion · done', 'counterpoint · small'], ['piece', 'next step']), [
    'Check {draft} against {criterion · done}, point by point: what it meets and what it misses >counterpoint',
    { decide: 'Decide whether {draft} is done enough, compared with not having made it, given {counterpoint} >the call', routes: ['part-share-as-is', 'part-last-fix'] },
    { slot: 'the call' },
    'List what waits for next time, from {counterpoint} and {counterpoint · small} >next step*',
    { wait: 'Share {draft} or put it to use.' },
    'Give the piece by its link or its title, as shared >piece',
  ]),

  // ───────── Notice ─────────
  def('way-change', 'What I’d change', 'Notice', 'How I went about it: what to keep doing, and what to do differently.', sig([], ['doubt · method', 'strength · method']), [
    'Recount how the work went, in the order it happened >the account',
    'Mark the points in {the account} where it went better or worse than expected >the turning points*',
    'Say what caused each of {the turning points} >the causes',
    'Name what to keep doing, from what {the causes} show went well, or say that nothing went well >strength · method',
    'List what to do differently, from what {the causes} show went badly, or say that nothing went badly >doubt · method*',
  ]),

  // ───────── Review (decision 8: a suite of strategies, offered where what came back meets what it was for) ─────────
  // Each gives what it all comes to, the work still open (each its own goal), and what to keep and change in the way
  // of working (each proposed as a change to the way, kept only when accepted).
  def('review-expected', 'Expected against got', 'Review', 'What was expected, set beside what came back: what held, what missed, and why.', sig(['aim', 'hypothesis', 'finding'], ['claim', 'next step', 'strength · method', 'doubt · method']), [
    'Set {hypothesis} beside {finding}, point by point: what held, what missed, and what came that was not expected >the gaps*',
    'Say what caused each of {the gaps} that missed or was not expected >the causes*',
    'State what {finding} comes to for {aim}, against {hypothesis} >claim',
    'List what is still open for {aim}, from {the gaps}, each as a piece of work to do, or say that nothing is >next step*',
    'Name what to keep doing in how the work is done, from what {the causes} show went well, or say that nothing should be kept >strength · method',
    'List what to do differently in how the work is done, from what {the causes} show went badly, or say that nothing should change >doubt · method*',
  ]),
  def('review-after', 'After-action review', 'Review', 'What was meant to happen, what did, why they differ, and what to do about it.', sig(['aim', 'finding'], ['claim', 'next step', 'strength · method', 'doubt · method']), [
    'Say what was meant to happen in getting to {aim} >the plan',
    'Recount what actually happened, in order, from {finding} >the account',
    'List where {the account} differs from {the plan} >the differences*',
    'Say why each of {the differences} happened >the causes*',
    'State what {finding} comes to for {aim}, given {the differences} >claim',
    'List what is still open for {aim}, from {the differences}, each as a piece of work to do, or say that nothing is >next step*',
    'Name what to keep doing in how the work is done, from what {the causes} show worked, or say that nothing should be kept >strength · method',
    'List what to do differently in how the work is done, from what {the causes} show did not work, or say that nothing should change >doubt · method*',
  ]),
  def('review-whys', 'Five whys', 'Review', 'The one place it fell furthest short, asked why until the answer is something that can be changed.', sig(['aim', 'finding'], ['claim', 'next step', 'strength · method', 'doubt · method']), [
    'Pick out the one place in {finding} that fell furthest short of {aim} >the worst miss',
    'Ask why {the worst miss} happened, then why that happened, up to five times or until the answer is something that can be changed >the whys*',
    'Name the last of {the whys}: the cause that can be changed >the root',
    'State what {finding} comes to for {aim}, with {the worst miss} named >claim',
    'List what is still open for {aim}, from what would deal with {the root}, each as a piece of work to do, or say that nothing is >next step*',
    'Name what to keep doing in how the work is done, from what went well in {finding}, or say that nothing should be kept >strength · method',
    'List what to do differently in how the work is done, so that {the root} does not come again, or say that nothing should change >doubt · method*',
  ]),
  def('review-plus-delta', 'Plus and delta', 'Review', 'Quick: what worked, and what would change it next time.', sig(['aim', 'finding'], ['claim', 'next step', 'strength · method', 'doubt · method']), [
    'List what worked in getting {finding} >the pluses*',
    'List what would change it next time >the deltas*',
    'State what {finding} comes to for {aim} >claim',
    'List what is still open for {aim}, after {finding}, each as a piece of work to do, or say that nothing is >next step*',
    'Name what to keep doing in how the work is done, from {the pluses}, or say that nothing should be kept >strength · method',
    'List what to do differently in how the work is done, from {the deltas}, or say that nothing should change >doubt · method*',
  ]),
  def('review-keep-stop-start', 'Keep, stop, start', 'Review', 'What helped and goes on, what got in the way and stops, what was missing and starts.', sig(['aim', 'finding'], ['claim', 'next step', 'strength · method', 'doubt · method']), [
    'List what helped in getting {finding} and should go on >the keeps*',
    'List what got in the way and should stop >the stops*',
    'List what was missing and should start >the starts*',
    'State what {finding} comes to for {aim} >claim',
    'List what is still open for {aim}, from {the starts}, each as a piece of work to do, or say that nothing is >next step*',
    'Name what to keep doing in how the work is done, from {the keeps}, or say that nothing should be kept >strength · method',
    'List what to do differently in how the work is done, from {the stops} and {the starts}, or say that nothing should change >doubt · method*',
  ]),
  def('review-cold', 'Look at it cold', 'Review', 'Left for a night, then read as someone new to it: what is unclear, unsupported or missing.', sig(['aim', 'finding'], ['claim', 'next step', 'strength · method', 'doubt · method']), [
    { wait: 'Leave {finding} for a night.' },
    'Read {finding} through as someone new to {aim}, and mark what is unclear, unsupported or missing >the marks*',
    'State what {finding} comes to for {aim}, leaving out what {the marks} put in doubt >claim',
    'List what is still open for {aim}, from {the marks}, each as a piece of work to do, or say that nothing is >next step*',
    'Name what to keep doing in how the work is done, from what read well in {finding}, or say that nothing should be kept >strength · method',
    'List what to do differently in how the work is done, from {the marks}, or say that nothing should change >doubt · method*',
  ]),
  def('review-ask', 'Ask someone to look', 'Review', 'Shown to someone who knows the field, and their words kept before deciding what they mean.', sig(['aim', 'finding'], ['claim', 'next step', 'strength · method', 'doubt · method']), [
    'Turn {finding} into a short account for someone who knows about {aim} >the account',
    { wait: 'Share {the account} with someone who knows the field. Keep their words.' },
    'Copy what they said about {the account}, word for word >their words',
    'State what {finding} comes to for {aim}, given {their words} >claim',
    'List what is still open for {aim}, from {their words}, each as a piece of work to do, or say that nothing is >next step*',
    'Name what to keep doing in how the work is done, from what {their words} say works, or say that nothing should be kept >strength · method',
    'List what to do differently in how the work is done, from what {their words} say does not, or say that nothing should change >doubt · method*',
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
        if ('decide' in l) {
          const options = l.routes ? l.routes.map((r) => names.get(r) ?? '') : (l.options ?? []);
          return { ...(items([l.decide])[0] as Record<string, unknown>), expects: 'decide', options, ...(l.routes && { routes: [...l.routes] }) };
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
