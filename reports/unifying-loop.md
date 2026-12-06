# Is there one loop under Mindstream's tools?

**Date:** 2026-12-06. **Asked by Miguel:** after the document surface refactor and Log, is there a unifying thread, one user loop that engages every tool's job without separate tools, and where is the same thing reframed?
**Method:** read the rules digest, roadmap Revisions 79 to 95, the views, general routine and convergence proposals, the capture-templates decisions table, `reports/convergence-comparables.md` and `reports/Mindstream comparable apps research.md`, and the code named below. No web browsing in this session; outside evidence is cited from those two reports. Labels: **[read]** checked in code or docs; **[inferred]** my reading. Nothing here is decided.

## 1. The answer first

Yes, there is one loop, and it is already written down: it is `goal-investigate` (Revisions 86 and 89) with ThinkPad's free order allowed. Every tool takes **an aim**, answers it **as it stands or breaks it into parts worked by the same loop** (map), **puts what came back together** (reduce), **states where it landed** (an answer, a decision, a next action or a sharper question) and **keeps that as a record**. ThinkPad is that loop when the working is writing and the order is free; Focus is it when the work is done step by step, including away from the screen; Goals is it with the method written out; Log is the kept records; Home is the list of loops not yet landed. The tools differ in three real ways only: **the view** (a page of text or one step at a time), **whether the order is free or fixed**, and **whether a step happens in the world** (a wait). Everything else in the redundancy map below is the same operation built two or three times, under different words, often in different stores.

## 2. The loop, stated as a routine

**Takes:** an aim, in one line (a question, a thing to make, a choice to make, a thought to get clear on).

1. **Say what done means.** Takes the aim; gives what would count as done, as points that can be checked. (Goals: `criterion · done` [read]. ThinkPad: the pad's opening question; Focus: a routine's gap line [read]. Each is the same thing, asked differently [inferred].)
2. **Guess.** Takes the aim and what done means; gives what you expect, point by point. (Only Goals asks it [read].)
3. **Decide how big.** Takes the aim; gives one of: *do it as it stands* or *break it down*.
   - *As it stands:* write or do it; gives what came of it.
   - *Break it down:* gives the parts, each an aim of its own that says what it gives back; each part is worked by **this same routine** (recursion); a part that happens away from the app is a stop that waits until you bring back what you found.
4. **Put it together.** Takes what came back from every part; gives one finding, with the parts kept under it as evidence.
5. **Look back.** Takes the guess and the finding; gives the gaps, and what is still open, each as an aim that stands on its own (worked by step 3 again, or left).
6. **Land it.** Takes the finding; gives one line of one kind: Answered, Decided, Next action, or Sharper question. A later landing replaces it; the earlier is kept.
7. **Keep it.** Takes the landing and what each step gave; gives one entry in the log of the routine that was used.

**Gives:** the landing, to whatever asked (a parent aim, a step in another routine, or the person).

Every step is answerable as it stands (Revision 88). Free writing is step 3 "as it stands" with no routine: the page itself.

## 3. Redundancy map

| Concept | Where it lives today | What is the same | What genuinely differs | Essential or framing |
|---|---|---|---|---|
| **Breaking down** | ThinkPad: drill a span into a thread (`drillIntoSpan`, `callFromStep`, `src/thinkpad/lifecycle.js`). Focus: Decompose / Step in / a routine called into a step (engine breakdown and call rows, `src/runbook/lifecycle.js`). Goals: Split it, parts as separate goal records (`startParts`, `partOf`, `src/goals/split.js`), and ways run as parts (`kind: "way"`). A step's `how` breakdown (Revision 88, `src/handoff/steps.js`). Focus asking ThinkPad to "think" a step (`WANTS.THINK`, `useFocusHandoff.js`). [read] | Take one piece, work it one level down, return one output to the place that asked. All three show one level at a time. | Where the part is stored: pad threads, engine levels, or goal records. ThinkPad threads can be worked in any order. | **Framing.** Five mechanisms for one operation, in three stores. The engine already supports calls and self-calls (P-113 [read in proposal]); Goals itself uses two (the routine running itself in one run, Revision 86, then parts as goals, Revision 89). |
| **Folding back (reduce)** | ThinkPad: Resolve a thread onto its passage; Synthesize (pick paragraphs, write the idea, evidence under it, `composeSynthesis`). Focus: a level done; a takeaway folded into the parent (`ContextStack.vue`). Goals: Put together into `finding`; the look back's `claim` read as "So" (`src/goals/unit.js` `SLOT_BY`). Review strategies all give `claim`. [read] | Several results in, one result out, at the parent. | Synthesis keeps its evidence under the idea (Revision 81); a thread's Resolve replaces the passage. | **Framing,** except the evidence choice, which is worth keeping as an option of the one reduce step. |
| **Landing** | ThinkPad: a pad's answer, Answered or Decided only (`src/thinkpad/domain/answer.js` `ANSWER_KINDS`). Goals: "what next" (Send it up, Rewrite the aim, Go about it another way) and Done. Focus: Done, End. [read] | Says where the work came to rest. | ThinkPad's has no finality (Revision 95); a goal's Done is final. | **Framing, with a gap:** identity §1 promises three endings (answer, decision, next small thing) and decision 9 a fourth (sharper question); a pad can state only two. [read] |
| **Routines under four names** | Moves (`SHIPPED_MOVES`, `SHIPPED_ROUTINES` in `src/thinkpad/domain/tagShortcuts.js`, kept by ThinkPad); starters (`src/runbook/starters.js`); the library (`src/engine/libraryContent.ts`); ways and review strategies (`way-*`, `review-*`, offered by `src/goals/ways.js`); a goal's own copy (`ownedBy`). [read] | Each is a list of steps with takes and gives, ending on one output (Revisions 79, 88). | ThinkPad's moves are kept in ThinkPad, not the runbook; only writing-only routines run in a pad (`src/runbook/callable.js`). | **Framing.** The real line is "writing only, or not", already computed by `callable.js`. |
| **Two runtimes, three step cards** | Engine runs (`src/engine/run.ts`, 4,286 lines) walked by Focus's `RunCard.vue` and by Goals' own card inside `GoalsPage.vue` (1,019 lines; imports no Focus component). ThinkPad's routine threads run on `src/views/pipe.js` over the thread's text, importing nothing from the engine. [read] | One step open, passed steps above, later ones readable but locked; one output per step. | The pipe has no waits or decisions with routes; the engine has no "blank only what depended on this" rule as the pipe does (Revision 79) [inferred: not checked in `run.ts`]. | **Framing.** The pipe is a subset of a run. |
| **What each step gave** | Engine values and the ended run's record (`record.ts`); Log entries derived from them (`logOf`, `src/runbook/log.js`); Goals' `notes` (a copy of each step's words with its question, `noteStep`) and `outputs` (`recordOutput`); ThinkPad thread text and the pad's `answers` history. [read] | The answers given, each with the question it answered. | Log skips any routine marked `ownedBy` (`logList`, line 93), so **a goal's runs never reach Log**; ThinkPad routine threads are not runs, so **they never reach Log either**. Goals' notes copy what the engine holds, though Revision 84 says "read from the engine, never copied". [read] | **Framing,** and it causes the gaps: Log, the place "where results are kept", sees only Focus runs of library routines. |
| **Unfinished lists** | Home's Pick up (four stores' `openLoops`, `DashboardPage.vue`); Focus's rail and queue; Goals' page (open, then set aside, then done, `goalsView`); ThinkPad's pad list; Routines' drafts; Log's list; the shelf. [read] | Things started and not ended, each opening where it was left. | Home lists only what is open; the tool pages also list what is set aside and done. | **Framing.** Each tool page is Home filtered by kind. |
| **Waiting and setting aside** | Engine waits and Focus's pause note; requests between tools (`askFrom`, handoff); Goals' "I'm waiting on something"; ThinkPad's Set aside; the shelf. [read] | Paused until something comes back. | Waiting is on something outside; set aside is by choice. | **Essential distinction, duplicated mechanics.** Two states, built five ways. |
| **The same routine through different words** | Goals' lenses (Investigation, Workshop, Dialogue, Expedition, Kata) change only the words under the seven labels (`src/goals/unit.js`). Revision 79: "every tool is a routine given a visual". [read] | One structure. | Only words and layout. | This is Miguel's own model already built inside one tool: **a lens is to a goal what a tool is to the loop** [inferred]. |

## 4. One user loop on a phone (390 by 844, touch)

**Home.** One box at the top, "What are you working out?", with a thumb-reach +. Under it, **Pick up**: every aim not landed, at any depth, each row showing its parent above it in small text ("Part of: decorate the jug"), its next step, and ✕ (Set aside, with Undo). Under that, three tiles: **Landed** (recent answers and decisions), **Logs**, **Ways** (today's Routines). No Focus, ThinkPad or Goals tiles.

**Starting.** Type the aim, tap Start. The aim page opens.

**The aim page.** The aim is the title line. Below it is a page you write on (the shared document surface: today's ThinkPad Writing). The bar has three controls: **Step by step**, **Land it**, and ⋯. With no way chosen, this *is* a pad; nothing else is asked.

- **Step by step** opens a sheet of ways (the general routine first, then the person's own, then the library, one search box: today's `callableRoutines` list widened to every routine). Choosing one puts a step card above the page: one step open, its box, Next. Each answer is written into the page as a heading and the words under it (as `src/views/routineText.js` already writes a routine as text [read]), so the page and the steps are one text seen two ways. Tapping "Page" hides the card; the answers stay as paragraphs you can edit and drill.
- **Breaking down.** Select a line, or tap "Break it down" on the open step. A sheet offers: *Write it out here* (a thread today), *With a way…*, *Do it away from here* (a stop: "What will you bring back?"). Each opens the same aim page one level down, with a one-line strip naming the parent (identity rule 4). Back returns to the parent at the line.
- **A stop.** Listed on Home as "Go look on Etsy · waiting since today". Tapping it opens one box, "What did you find?", and Bring back. The words land in the part's output and the part lands.
- **Folding back.** A landed part shows its line in place of the line it came from, ▸ opens the working. "Put it together" offers Synthesize's circles on the page's paragraphs.
- **Land it.** A sheet, "Where did this land?", with four choices (Answered, Decided, Next action, Sharper question) and one line. A landed part sends its line up to its parent; a landed top aim shows the line as a band at the top of the page and its Home tile (today's `PadAnswer.vue`). Next action offers "Do it now", which opens the same page in Step by step with one action step and Done.
- **Kept.** On landing, an entry is added to the log of the way used (each part's answers as named lines). A journal is a way whose last step is always Land as Logged; Log's page is unchanged.

**What becomes a view or step of the loop:** ThinkPad becomes the page (every aim's default view) and the reduce step. Focus becomes Step by step plus action steps and stops. Goals becomes the general routine, the first way offered, with its lenses. Pick up, Goals' list and Focus's rail become one list.

**What stays separate, because its job differs:** **Ways** (Routines: editing a method is work on the loop, not in it), **Log** (reading across many landings of one way), **Home** (the index). The handoff message stays only as the boundary to anything outside the app; inside, a call is a part, not a request [inferred].

## 5. Conflicts with settled rules

Changed by the unified loop (digest sections cited):

1. **Identity §1 and rule 1, "a suite of independent tools… one workspace".** Becomes "one loop, several views". This is the statement Revision 83 raised and left open.
2. **Tool contract §3.2 and §6 "No shared data model between tools… do not re-propose a shared tree without new evidence."** The loop needs an aim's parts and records in one place. **The evidence:** the rule already holds only between ThinkPad and the runbook: Focus, Routines, Goals and Log all sit on one engine (Revision 43; Log "owns no data", Revision 94). The cost of the remaining split is measured above: two runtimes, five breakdown mechanisms, and a Log that cannot see goals or pad routines. I argue this rule is wrong as stated for *runs* and right for *documents*: one engine for every routine run, while a pad's text stays ThinkPad's.
3. **§3 "ThinkPad does not grow a step-by-step view; the runner does not grow a document" and capture decision 19.** Already strained: ThinkPad's pipe unfolds one step at a time with later steps locked (Revision 79, `PipeSteps.vue`) [read]. The loop restates it as: an aim has two views, page and step by step; a screen shows one.
4. **§4 the message between tools, decision 20 (routing slip).** Inside the app, mostly unused; a part replaces a request. Kept for the shelf and anything outside.
5. **§7 vocabulary.** Pad, thread, drill, context, focus, break down, goal, part, resolve collapse to aim, part, break down, land. Revision 95's "a resolution has no finality" fits "land" (a later landing replaces).
6. **Revision 95's two answer kinds** widen to four.

Kept: identity rules 0 and 2 to 7 (rule 7's next action becomes a landing kind); one screen at a time and no pins; mobile-first; the lifecycle rule, simpler (an aim ends by Land, Set aside or Remove; a stop by Bring back or Stop waiting); every step a procedure with one output (Revisions 79, 88, 89). Revision 83's "a goal is a line in a pad" is answered by making the aim, not ThinkPad, the medium.

## 6. Risks, and what comparable products show

From `reports/convergence-comparables.md` (its sources; it marks page-read versus search-summary claims, which I have not rechecked):

- **One medium with independent generators has strong precedent** (Obsidian's Templater writes plain text and lets go; Tana supertags make an ordinary line a typed object). **Returning a part's output to its parent for the person to judge was not found** in Obsidian, Logseq, Tana, Org-mode or Gingko: parents get a count (`[2/3]`) or an automatic done. So the loop's integration point has no proven pattern to copy.
- **Scatter and lost parents.** Logseq's main task complaint is open items spread across pages; Obsidian Tasks users asked for three years for sub-tasks shown under their parent (discussion #60). Pick up must name each part's parent.
- **Depth.** Issue-tree guides warn trees grow very large. Keep one level in view and make "rewrite the aim" an easy exit.
- **Phone cost.** Logseq and Tana degrade on phones exactly where structure and queries live.

From `reports/Mindstream comparable apps research.md`: **structure arriving too early** (formal rationale schemes failed on capture overhead) and **fixed sequences coerce** (Matuschak's critique of his own medium).

The same risk inside Mindstream: the jug felt like a form (Revision 83), the unit "a checklist template" (Revision 86). **If every aim opened on the general routine, free writing would be lost;** the default must be the page. Also [inferred]: Focus's quick "one thing now" must stay one tap; the migration touches about 14,000 lines of ThinkPad and a test-held engine while the surface refactor is in flight.

## 7. Options

**A. Name the loop; close the gaps; change no screens.** Write the loop (§2) into the digest as the model, with one sheet per tool saying which steps it shows (Revision 79 suggested this). Let Log read goals' runs (drop the `ownedBy` skip, grouped by the routine copied from) and add Next action and Sharper question to a pad's landing. *Cost:* days. *Unblocks:* one vocabulary; Log as the record of all routine work.

**B. One runtime, views per tool (recommended).** Every routine run, including a routine in a ThinkPad thread, is an engine run; one step card component serves Focus, Goals and ThinkPad; breaking down is one mechanism (a part: an engine call, listed as a row naming its parent). The tools keep their pages for now, but are visibly views of one loop. *Cost:* weeks, test-first, after the surface refactor lands. *Unblocks:* Log of everything; "Step by step" on any pad and "Page" on any run; Goals' notes copy removed; option C becomes a navigation change.
**Smallest first slice:** a writing-only routine run in a ThinkPad thread starts an engine run owned by the pad; `PipeSteps.vue` reads and writes that run instead of the thread text; Resolve ends the run. *Exit test:* run Decide on a passage, resolve; its entry appears in Log. *Leave halfway:* start Decide, walk away: one Pick up row (ThinkPad's), Set aside from Home ends the run too; delete the pad: the run ends and nothing is left waiting.

**C. One aim page.** §4 in full: Home's box, the aim page, tools retired as tiles. *Cost:* months; rewrites navigation, Home, and the settled rules in §5. Best done after B, when it is mostly routing.

**Decisions that are Miguel's:**
1. Is the loop in §2 the identity statement, replacing "a suite of independent tools"?
2. "No shared data model": does it stand, or become "one engine for every run; documents stay each tool's own" (§5.2)?
3. Decision 19 and "the runner does not grow a document": restate as "two views of one aim, one per screen"?
4. One breaking-down mechanism: engine parts, or goal records?
5. What a new aim opens on: the page (recommended) or the general routine?
6. Landing kinds: keep Answered and Decided, or add Next action and Sharper question?
7. Vocabulary: aim, part, land, or keep each tool's words?
8. Which option, and whether A's two gap fixes go first regardless.
