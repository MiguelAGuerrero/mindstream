# Goals: review of the implementation as built

**Date:** 2026-12-01. **Commit reviewed:** `83d153f` (working tree clean before and after; this file is the only change).
**Subject:** `src/goals/`, `src/engine/`, the Goals calls in `src/runbook/store/runbookStore.js`, and Home's rows. The strategy catalogue was not reviewed.

Three labels are used throughout. **Seen**: I ran the app at 390 by 844 with touch and saw it. **Read**: I read it in code and did not see it on screen. **Not checked**: neither.
For each capability: **wired** (reachable on screen in Goals), **unwired** (in code, no screen uses it), or **doc only**.

Screenshots and scripts are in `/tmp/claude-0/-home-user-mindstream/0d68bc73-811a-5778-a091-dd8f0dc64aa5/scratchpad/review/` (named below by file name only; all sit in that folder).

---

## 1. Verdict in five lines

1. **Recursive breakdown and offloading context: partly.** Breakdown by a list really recurses on screen (seen "Look into it" inside "Look into it", seven crumbs deep; an accidental run reached seven nested levels of "Fix a part"), the place survives reload, and what sub-pursuits find does arrive in the parent's later steps. But three of the seven shipped "for each" lists do not split when typed in Goals (Make's big problems, Decide's options, Find's sources all run as one item), nearly half the screens that ask something give the person nowhere to write, a half-typed answer is lost on leaving, and inside a sub-pursuit the screen shows a path of names and nothing about why the piece exists, how many siblings remain, or what was already answered.
2. **Producing work over time: weakly.** Answers do turn into further steps where the list splits, and a finished goal shows up to five or six kept lines. But a goal with a realistic two-level breakdown finished with **"Nothing was kept"** (seen, Find, six leaf questions), because outputs are read from a run record that stops recording at 64,000 characters. Versions of the thing made are not visible anywhere, no history or progress is shown, and nothing a goal produces can start or feed another goal.
3. **Composability: strong in the engine, absent in Goals.** Routines call routines, call themselves, loop, carry values, and declare what they take and give; 30 shipped routines use this. In Goals a person can choose one of three fixed skeletons and nothing else. Choosing a way of working for a place (`fit.js`), reusing earlier outputs (`earlier.js`) and nesting goals are unwired or doc only.
4. **Iteration: one loop inside Make, none across goals.** "For each big problem: fix a part" carries the latest draft from fix to fix at the first level (seen). At the second level the draft is not passed down (seen, and confirmed in the engine). "Is this still what you want? It can be a goal of its own" and "What would you do differently next time?" record a line and change nothing. The only way to change the method is the technical Routines editor, behind "Look underneath".
5. **Overall:** the engine and the library content are ahead of the Goals screen. The screen is a thin, clean stepper over them. Most of what the two criteria ask for exists one layer down and is not surfaced, and two defects (lists that do not split; outputs lost at the end) undercut the part that is surfaced.

---

## 2. What I ran

**Commands**

- `npm test` before touching anything: **103 files, 1,658 tests, all passed.** No failures to note.
- `npx vite --port 5210 --strictPort` in the background; stopped at the end (confirmed the port is closed).
- `E2E_URL=http://localhost:5210 E2E_ONLY=goal npm run test:e2e`: the **3 goal flows passed** (start and walk away, wizard left halfway, remove and Undo). The other e2e flows were not run.
- Playwright (Chromium, 390 by 844, `hasTouch`, `isMobile`, `deviceScaleFactor: 1`), taps by coordinates, one persistent browser profile per scenario so that closing and reopening the browser is a real leave-and-come-back. 129 screenshots taken.
- One engine probe (`probe.ts`, bundled with the repo's esbuild, importing `src/engine` and `src/goals/goalView.js`) to check one screen finding at engine level with correct list input.

**Flows driven through the real wizard**

| Profile | Goal | What was done |
|---|---|---|
| p1 | Make: "A one-page site for my pottery classes" | Wizard with "done enough" and limits. Two big problems typed on two lines. Split the fix into two smaller fixes; stopped inside the second level. Closed the browser, reopened, checked Home and Goals' list, typed half an answer and reloaded, opened The whole plan and the ⋯ menu, went on through both smaller fixes. Pressed Back once from the step after the loop. (A script mistake then answered "list the smaller fixes" with text every time and recursed seven levels before unwinding; that run is used only as evidence for depth and for the record limit, and is marked where used.) |
| p2 | Make: "A two-minute welcome song…" then "A birthday song for Dad" | A clean run to Done with links in the draft and the piece. Reloaded the done goal. Started a second Make goal choosing "Start from how I did…". Opened Focus and Routines while it was open. Used Look underneath, edited the routine (added a step, saved), returned to both goals. |
| p3 | Find: "Whether popular YouTube fitness advice for beginners is sound" | Three smaller questions, each split into two (six leaf questions, one source each). Stopped at the second level, closed the browser, reopened from Home's row, ran to Done. 235 screens. |
| p4 | Decide: "Whether to move the studio…" | Four options on four lines, two "hard to undo". Stopped near the end, set aside from Home's row, opened it from Goals' list, Take it up again, ran to Done. |

After the runs I read the stored data out of IndexedDB (`dump-*.json`) to check what was kept against what the screen showed.

---

## 3. Criterion 1: recursive breakdown and offloading context

### 1.1 Breakdown by a list recurses, when the list is asked in the same routine that loops over it (wired, seen)

- **Experience.** In Find, "What do you need to look into? List the smaller questions" has the hint "One per line". Three lines became three rounds of "Look into it". Inside each, "Could one look answer it? If not, list the smaller questions" split again. The path read: Goals › "How much protein do beginners need?" › Look into it › "…(b) by age" › Look into it › Find and read › "Source 18: a review paper" › Read it.
- **Evidence.** `find-part1-013.png` (the hint), `find-resumed.png` (seven crumbs). Routines: `src/engine/libraryContent.ts:84-85` and `119-125` (`goal-look` calls itself). In Make, the second level works the same way (`libraryContent.ts:111-118`; `make-deep-stop.png`). The engine's depth limit is 64 frames (`src/engine/run.ts:32`); the accidental run reached seven nested "Fix a part" levels before I stopped feeding it.
- **Why it matters.** This is the core of criterion 1 and it is real: the person is given one leaf at a time and the routine holds the stack.

### 1.2 Three of the seven shipped lists do not split in Goals (wired, defective, seen)

- **Experience.** In Make I typed two big problems on two lines. The app ran **one** fix for "The page does not say who the classes are for Booking is confusing", both lines joined, as the crumb and as the step's words. In Decide, four options on four lines gave one round: "Picture choosing "Stay where I am Rent the unit on Mill Street Share a space with Ana Teach from home". What would an ordinary week look like?" In Find, the three "where to look" questions gave one source and one "Read it" round. Those fields show no "One per line" hint.
- **Evidence.** `decide-008.png`, `make-deep-stop.png` (first crumb), `make4-019.png`. Cause, read: Goals splits a typed answer into items only when the engine marks the field as a list (`src/goals/GoalsPage.vue:108-109`), and the engine marks it only when the **nearest named routine containing the asking step** has a for each over that name (`src/engine/run.ts:1792-1796`, used at `src/engine/runView.ts:183-186`). "The big problems" is asked in "Look at it fresh" (`libraryContent.ts:269`) and looped over in "Make something" (`:73`); "the option" is asked in "Open up the options" (`:234-236`) and looped in "Decide something" (`:101`); "the source" is asked in "Where to look" (`:149-151`) and looped in "Find and read" (`:146`). The lists that do split are asked and looped in the same routine: `question · sub` (`:84-85`, `:121-122`), `counterpoint · sub` (`:114-115`), `question · chase` (`:89-91`), `option · one-way` (`:103-104`). The test that runs Make end to end passes `items` itself, so it does not see this (`src/goals/starters.test.js:85`).
- **Why it matters.** The first breakdown of a Make goal and the central comparison of a Decide goal do not break anything down. The person holds the two problems, or the four options, in their head while answering one prompt about all of them, which is the opposite of what the criterion asks. A person can get a real breakdown in Make only by reaching the second level ("list the smaller fixes"), which does split.

### 1.3 Nearly half the prompts have nowhere to write (wired as built, seen)

- **Experience.** Steps such as "Write down every question you have about…", "Pick the three that matter most, and say why those", "Copy their exact words on that point, with where you found them", "Where did you stop, and what would you do next? Write it down so it's easy to pick up" show the words and a Next button and no field.
- **Evidence.** `make-012.png`. Read: Goals shows a field only for a step that gives a named value (`src/goals/goalView.js:55-56`, `src/goals/GoalsPage.vue:193-203`); a step with no `>name` in the library has none. Counted in the library: of 125 plain steps in the 30 routines, 78 give a value and 47 do not (`libraryContent.ts:64-296`). In the Find run, of 184 screens that asked something, 85 had no field (the logs `find-part1.log`, `find-part2.log`, `find-part3.log`).
- **Why it matters.** The routine asks the person to write things down and then does not hold them. The exact quote, the list of questions, the reason for a choice and the "where I stopped" note are all context the criterion wants offloaded; today they live on paper or in the person's head. The engine and Focus have a per-step artifact (`giveArtifact`, `src/runbook/store/runbookStore.js:738`); Goals does not use it.

### 1.4 What the person sees inside a sub-pursuit: the path, and little else (wired, seen)

- **Experience.** At any depth the screen has: a path of names (routine names, and the item of each list in quotes), the goal's aim as the heading, the step's words with earlier answers filled in, "Starts from / Ends with" as phrases, one field, Back and Next. It does not show: which item of how many ("2 of 3"), the siblings, what the parent is waiting for from this piece, the reason the piece exists (the parent's question or the problem's description beyond its name), or any earlier answer not quoted in this step's words. "The whole plan" lists only the top routine's nine or so rows, with no mark for where the run is, at every depth.
- **Evidence.** `find-resumed.png`, `make-deep-stop.png`, `make-plan-while-deep.png`. Read: path built at `src/goals/goalView.js:46-54`; plan is the top routine's rows only (`goalView.js:94-107`, `GoalsPage.vue:83, 212-219`). The engine has a full outline with position (`seeItAll`, `planView` in `src/engine/runView.ts`; Focus shows "2 / 31" and the outline, `focus-while-goal-open.png`), which Goals does not use.
- **Why it matters.** "Where am I" is answered by the path. "Why does this piece exist and what does it owe its parent" is answered only by "Ends with: what you found, your doubt", a phrase, and "how much is left" is not answered. At seven crumbs the path wraps to five lines and is the only orientation.

### 1.5 What is remembered across steps and levels (wired, seen, with gaps)

- **Works.** Values flow down into called routines and back up. In Find, the findings of all nine looks arrived together in "Make them fit", "Say it plainly" and "Write it up", quoted in the step's words; the wizard's "done enough" and limits were offered as the starting text when "Shape it" asked for them (`GoalsPage.vue:85-92`; `make-003`/log line 3 "two evenings"). The step words show answers, not names (`src/goals/phrases.js:130-139`).
- **Gap: a wall of text.** What arrives in the parent is one run-on quotation ("What you found 12…, What you found 1… and What you found 9…, What you found 19…") with no mark of which sub-question each came from (log `find-part3.log`, screens 8, 14, 22). The record underneath keeps the trail of every value (`src/engine/record.ts:87-103`); the screen does not use it.
- **Gap: a second question under the same name overwrites the first.** "Shape it" asks for "your outline" twice (one sentence, then the big parts) and "your early worries" twice; the second field opens holding the first answer, and typing replaces it (stored values after the Make run held one outline, the second; `dump-make-mid.json`). "Where to look" asks three different questions that all give "the source"; each opens holding the previous answer (`find-part1.log` screens 20 to 22). Read: `libraryContent.ts:252, 255`; `256` and `:70`; `149-151`. The first answer survives only in the run record, which no screen shows.
- **Gap: the draft is not passed to the second level.** In a smaller fix of a fix, the step reads "Make the change you chose… on a copy of **the latest draft**" with an empty field, in both rounds, although the app holds the draft; at the first level it reads "on a copy of "Rough take: https://…"" with the field filled. Seen (`make2` log screens 5 and 14 against 20; `make4` screen 25) and confirmed in the engine with correct list input (`probe.ts`: at depth 6 `visibleValue(draft)` is undefined in round 1 and round 2; at depth 4 it is the latest). Cause not traced; the engine's carry test covers one level (`src/engine/signatures.test.ts:263-290`, `starters.test.js:111` gives no smaller fixes).

### 1.6 Leaving midway and coming back (wired, seen, one loss)

- **Works.** After closing the browser at the second level, Home listed the goal as "At: What should fixing "Show dates as a calendar" leave you with?", Goals' list showed the same line, and opening it restored the exact step and path (`home-after-restart.png`, `goals-list-1.png`, `make-resumed-deep.png`, `find-home-midway.png`). Set aside from Home's row with Undo, the "set aside" page, and Take it up again all worked and returned to the same step (`decide-home.png`, `decide-aside-page.png`). Read: `src/goals/store/goalsStore.js:163-169`, `src/goals/goalModel.js:102-114`, `GoalsPage.vue:94-103`.
- **Loss.** Text typed into the field and not confirmed with Next is gone after a reload (typed "Half-typed thought…", reloaded, field empty). Read: the answer is written only inside `goOn` (`GoalsPage.vue:104-117`); nothing saves the field as it changes.
- **Back loses a whole round.** From "Is this still what you want to make?" I pressed Back. It landed on the for each's row "Fix a part" with only **Begin**: no Back, no way forward. Begin started the fix again with every field empty, so the round's answers had to be given again (`make-back-from-top.png`; rerun log screens 0 to 2). The answers stay in the record but are not offered.
- **Why it matters.** Resuming is the strongest part of the offloading story. The two losses are exactly the "leave halfway" cases CLAUDE.md's rule is about, applied to content rather than to rows.

### 1.7 A sub-pursuit of a different kind from its parent (unwired; doc only for goals)

- **Experience.** None on screen. A Make goal cannot hold a "Decide something" or a "Find something out". The nearest thing is that "Make it better" contains two steps shaped like a small decision ("two or three ways… choose one, and say why", `libraryContent.ts:273-274`).
- **Evidence.** Read: a goal record has no parent or child field (`src/goals/goalModel.js:26-32`); the wizard offers three fixed kinds (`src/goals/starters.js:7-11`, `GoalsPage.vue:272`). The engine would allow a call to "Decide something" inside "Make something" (any named routine can be called; the Routines editor can add one), so this is **unwired** at the routine level. Nested goals whose output feeds the parent are **doc only** (roadmap Revision 66, `docs/PRODUCT_ASSESSMENT_AND_ROADMAP.md:50`).

---

## 4. Criterion 2: producing work over time

### 2.1 Answers become further steps (wired where the list splits; see 1.2)

- **Experience.** In Find, three typed questions produced three sub-pursuits, each of two more: about 190 of the run's 235 screens came from two answers. In Decide, the two options named as hard to undo each got a "Find the weak spots" round. In Make and in Decide's main loop the list did not split (1.2), so the answer produced one round whatever was typed.
- **Evidence.** `find-part1.log`, `decide.log`; `libraryContent.ts:85, 91, 104, 115, 122`.
- **Why it matters.** This is the mechanism by which the routine produces its own further work, and it works for four lists of seven.

### 2.2 What a finished goal leaves behind (wired, seen; defective at scale)

- **Experience, small goal.** The Decide goal finished with "What it gave you": the decision, the next step, what would change my mind, what I'd do differently, what worked. The clean Make goal showed the finished piece with its link as a tappable address, the next step, what I'd do instead, and the two method lines. The lines carry no label saying which is which, no date, and no link back to where they came from. Goals' list shows "5 kept" (`decide-done.png`, `make4-done.png`, `goals-list-two.png`).
- **Experience, realistic breakdown.** The Find goal with six leaf questions finished with **"What it gave you: Nothing was kept."** I had given the claim, the write-up with its link, the questions left open, the new question and both method lines; the stored run still held all of them as live values (`find-done.png`; `dump-find-end.json`: `outputs: []`, live `piece: ["Write-up: https://example.com/fitness-writeup"]`). The same happened in the accidental deep Make run.
- **Cause (read, then confirmed in the stored data).** `finishGoal` copies outputs from the run's **record**, not from its values (`src/goals/store/goalsStore.js:144-156`). The record stops accepting values once its JSON passes 64,000 characters and from then on only notes that it was cut (`src/engine/record.ts:19, 108-111`). Each recorded value carries the whole path it was given at (`record.ts:87-103`), so a value at the second level costs about 1,250 characters (measured: 384 at depth 1, 573 at 2, 920 at 4, 1,257 at 6). The Find record held 56 values, 63,797 characters, `cut: ["values"]`, and its last entry was `claim · reconciled`; everything after it, including every output, was never recorded.
- **Also read.** Only the last value of each name is kept as an output (`goalsStore.js:150`): the two "next step" lines from weighing each hard-to-undo option were dropped in favour of the last one. Only the names in the skeleton's `gives` are kept (`goalsStore.js:146`), so findings, drafts, options, criteria and doubts are in no output.
- **Why it matters.** The more a person uses the breakdown, the more likely the goal ends holding nothing. That inverts criterion 2 at exactly the point the two criteria meet.

### 2.3 The record of everything given (kept; unwired)

- **Experience.** None. No screen in Goals shows earlier answers, per step, per level or per sitting.
- **Evidence.** The run record holds every value given with its path and time, and a snapshot of the routines at the end (`src/engine/record.ts:1-12`; 29 values in `dump-make-mid.json`). `src/goals/earlier.js` reads values across runs by type, newest first, with where each came from; nothing imports it except its test (checked by search). `recordOutput` is a store action no component calls (`goalsStore.js:131-134`, `src/goals/lifecycle.js:18`).
- **Why it matters.** The work is kept as data and not represented as work. A person cannot look back at what they found for a sub-question without it happening to be quoted in the current step.

### 2.4 Versions of the thing being made (kept underneath; not visible)

- **Experience.** Each fix asks for a link to the new draft "on a copy… so the old one is still there". While working, the step shows only the latest. At Done, only the final piece is shown; the rough take and the versions between are not listed anywhere.
- **Evidence.** `make4-done.png`; record held four `draft` entries in the p1 run (`dump-make-end.json`); live values keep only the latest by design of the carry (`src/engine/README.md`, "Declared signatures… carried values"). `goalModel.js:41-44` says "a new version is a new output", but outputs are written only at finish.
- **Why it matters.** "Production over time" for a made thing is its sequence of versions. The sequence exists in the record and is not shown.

### 2.5 One goal's output starting or feeding another (doc only in Goals; engine support unwired)

- **Experience.** "If you'd now make something else, write it down: it can be a goal of its own" keeps a line in the outputs. No control starts a goal from it. A second goal of the same kind asked "Have you done something like this before?" and "Start from how I did…" reused the same routine; none of the first goal's answers, outputs or "what I'd do differently" appeared in the second (`wizard-from-Making.png`, `make5` log: every field empty except where the wizard was answered).
- **Evidence.** `libraryContent.ts:74, 88`; `GoalsPage.vue:48-49, 287-293`; `goalsStore.js:75-91`. `earlier.js` (offer earlier outputs by type) unwired; wizard 4 and slice 7 "Reuse" are doc only (`docs/goals-design.md:233-235`).

### 2.6 The routine changing from use (not from inside Goals; possible in Routines)

- **Experience.** In Goals nothing changes the method: "What would you change?" records two lines. Through ⋯ › Look underneath, the Routines editor opens "Make something" in its own notation (`{aim}`, "runs a routine · with {draft}", "carries {draft}"). I added a step there and saved; the open goal's plan showed it at once (goals of one kind share one routine, so the next goal's plan would too; read, `GoalsPage.vue:59-66`). The **done** goal's plan also showed the new step, which it never ran (`look-underneath-open.png`, `routine-edit-added.png`, `goal-plan-after-edit.png`).
- **Evidence.** `GoalsPage.vue:226` (the link); one routine per kind, found by name (`src/runbook/store/runbookStore.js:538-556`); wizard 2 "Change how this goes" and the checkpoints are doc only (`docs/goals-design.md:234, 262-275`). The wizard's last screen says "You can change how it goes as you work" (`GoalsPage.vue:302`), which Goals itself does not offer.
- **Why it matters.** Iteration on the method is the owner's second stated aim. It is possible, but only by leaving Goals for the screen the design says a person should never need.

### 2.7 Progress and history (not shown)

- **Experience.** No count of steps, no "round 2 of 3", no dates, no time spent, no list of sittings. Goals' list has Open, Set aside and Done with one line each.
- **Evidence.** `GoalsPage.vue:242-255`; the goal record keeps `createdAt`, `doneAt`, `setAsideAt` and shows none (`goalModel.js:31, 59, 73`); the run keeps `sittings` (`src/engine/README.md`), unused here.

---

## 5. Composability and iteration: what can and cannot be done today

| | In the engine and library (read; tests pass) | In Goals, on screen (seen) |
|---|---|---|
| Nest a routine in a routine | Yes: calls, with inputs bound by name (`libraryContent.ts:69-76`) | Yes, as shipped; the person cannot add or choose one |
| A routine calling itself | Yes (`goal-fix`, `goal-look`) | Yes, driven by the person's list (1.1) |
| For each over a list, carrying a value | Yes (`signatures.test.ts`, `foreach.test.ts`) | Four of seven lists split (1.2); carry works at one level, not two (1.5) |
| Typed takes and gives; "does this routine fit this place" | Yes (`sig`; `src/goals/fit.js`) | Shown as "Starts from / Ends with" phrases; `fit.js` unwired |
| Swap the way a part is done | Engine has open places (`slot`); no shipped routine uses one (searched `libraryContent.ts` for `slot:`: none) | No |
| Use the other shipped routines (Ask someone, Count it, Try it small, Back it up, Argue the other side, Sketch to figure it out) | In the library | Not called by any skeleton, so never met in a goal; reachable only by building in Routines |
| Combine goals (a decision inside a making goal; a goal feeding a goal) | A skeleton could be called from another routine | No (1.7, 2.5) |
| Reuse a method | One routine per kind, shared by all goals of that kind | "Start from how I did…" (it is the same routine either way unless the person has made a second one in Routines) |
| Reuse results | `earlier.js` | No |
| Go round again on the thing | The fix loop; "the questions you'll chase" second pass in Find | Yes for Make at one level; Find's second pass works |
| Go round again on the aim | — | A line is recorded; nothing starts |
| Go round again on the method | Any edit; a mid-run edit reaches the run | Only in the Routines editor, in notation |
| Run a finished goal again | Start is a new run of the same routine | Only by starting a new goal and retyping the aim |

Plainly: composition is something the shipped content does, not something the person does. Iteration exists as one built-in loop per skeleton.

---

## 6. The biggest gaps, ranked

1. **Finished goals lose their outputs once the breakdown is used.** (2.2) Smallest change: in `finishGoal`, read each output from the run's current values at the top level (they are all there) and fall back to the record; `src/goals/store/goalsStore.js` only, plus a test in `goalsStore.test.js` with a record marked `cut`. Separately, shrinking the per-value trail or raising the limit in `src/engine/record.ts` would keep the record whole, which 2.3 and 2.4 depend on.
2. **Top-level lists do not split.** (1.2) Smallest change: treat a field as a list when any for each in the run's routines reads that name, not only one in the routine that asks. Either in `readByEach` (`src/engine/run.ts`, with a failing test first, as the engine README requires) or, without touching the engine, in `goalStep` (`src/goals/goalView.js`) by checking the routines above the current level, so `keepAnswer` (`src/goals/GoalsPage.vue`) sends items. Add a screen-level test that types two lines for "the big problems" and expects two rounds; `e2e/leave-halfway.cjs` or `goalView.test.js`.
3. **Nearly half the prompts hold nothing.** (1.3) Smallest change: show a notes field on every step that gives no value and keep it with the step (the store already has `giveArtifact`); `src/goals/GoalsPage.vue`, `src/goals/goalView.js`. The fuller fix is giving those steps a typed output in `src/engine/libraryContent.ts`, which changes the routines' signatures and their tests.
4. **Nothing a person gave can be looked at again.** (2.3, 2.4, 1.4) Smallest change: a "What you've given so far" section on the goal page, read from the run record grouped by its trail (sub-question, then step), and the same list on the Done page with drafts in order; `src/goals/goalView.js` (a new pure selector over `readRecord`), `src/goals/GoalsPage.vue`. Depends on gap 1's record fix for long goals.
5. **Typed text is lost on leaving, and Back discards a round.** (1.6) Smallest change: save the field as it changes (call `keepAnswer` on input, debounced, or on route leave and `visibilitychange`); `src/goals/GoalsPage.vue`. For Back: when a step is re-entered, start its field from the record's last entry for that step and path; `src/goals/goalView.js`.
6. **No orientation beyond the path.** (1.4) Smallest change: add "2 of 3" to each list crumb and mark the current row in The whole plan; the frames already hold the round (`each`) and the engine has `seeItAll`; `src/goals/goalView.js`, `src/goals/GoalsPage.vue`.
7. **The second answer under one name replaces the first.** (1.5) Smallest change: content only: give the second question its own qualifier or word it as "add to" and make the field a list; `src/engine/libraryContent.ts` (`way-shape`, `way-where`, `way-guess`, `way-options`), with `starters.test.js`.
8. **The draft does not reach the second level.** (1.5) Needs tracing in the engine first: a failing test in `src/engine/signatures.test.ts` for a carried value through a routine that calls itself inside its own for each; then `src/engine/run.ts`.
9. **"A goal of its own" and "what you'd do differently" start nothing.** (2.5, 2.6) Smallest change for the first: on the Done page, a "Start a goal from this" button beside the `aim · revised` and `question · revised` outputs that opens the wizard with the aim filled; `src/goals/GoalsPage.vue`. It is a new thing a person can start only in the sense that the wizard already is; no new lifecycle entry. For the second: show the last goal's `doubt · method` line on the wizard's plan screen for the same kind; `GoalsPage.vue`.
10. **No sub-goal of another kind.** (1.7) The largest. The smallest honest step is at the routine level, not the goal level: let a step in Goals be answered by "work this out as a decision / as a question", which calls the Decide or Find skeleton in place and hands back its `decision` or `claim`. This touches `src/goals/GoalsPage.vue`, `goalView.js`, the store (`runbookStore.js` has `callInto`), `src/goals/lifecycle.js`, and a new flow in `e2e/leave-halfway.cjs`.

---

## 7. Defects noticed in passing

- **A done goal's plan shows the routine as it is now, not as it ran.** After I added a step in Routines, the finished goal's "The whole plan" listed it (`GoalsPage.vue:83`; the record's routine snapshot is unused). Seen.
- **"Each of the option".** The Decide plan reads "For each of the option: Try it on" and "How does each of the option do…" (`wizard-plan-Deciding.png`; `src/goals/phrases.js:27`, the singular phrase is used where a plural is meant). Already noted in Revision 66; still present.
- **"Starts from: your aim" inside a fix**, where the aim is the problem being fixed, and "Starts from: your claim" in "Find the weak spots" where the thing is an option (`make-deep-stop.png`, `decide.log` screen 14). The phrase comes from the called routine's input name, not from what was passed.
- **The done page keeps the last crumb** ("› What would you change?") above the aim (`decide-done.png`), and the "Done." notice covers the Goals back button until it times out.
- **The goal's run is live in Focus and Routines.** With a goal open, `/focus` shows its run as "Make something 2 / 31" in the engine's notation with Next, Step in and End, and Routines lists "Make something · on the queue · Resume" (`focus-while-goal-open.png`, `routines-list.png`). Advancing or ending it there was not tested; ending it there would leave the goal open with an ended run, which Goals shows as the Done page with outputs never copied (`GoalsPage.vue:164` shows it for `view.ended`, but `finishGoal` runs only from `goOn`, `:117`). Read, not seen.
- **One blank screen.** During the long Find run the goal page once rendered with no goal content for a moment after Next (the script read an empty page, and the next read was normal). Seen once in about 400 steps; not reproduced, cause not looked for.
- **Console.** No errors in any flow. A repeated warning, "Invalid keyframe value for property transform: translate(0px, 0px) scale(NaN)", appears when the ⋯ menu or the wizard dialog opens.
- **Starting the wizard with the same kind twice** adds the "Have you done something like this before?" screen even though both choices lead to the same routine unless a second one exists (2.5). Harmless, but the question promises a difference there is not.

## 8. Not checked

- **The other 28 e2e flows and `npm run build`.** Only the three goal flows were run; the brief was Goals.
- **Advancing or ending a goal's run from Focus**, and what Goals then shows (described from code in section 7).
- **Remove and Restore beyond the e2e flow**, and the lifecycle contract test beyond its passing in `npm test`.
- **Why the carried draft is missing at the second level.** Confirmed as behaviour in the engine; the cause in `run.ts` was not traced.
- **Whether Focus, unlike Goals, splits the top-level lists.** The engine marks the field the same way for both, so probably not, but Focus's own input handling was not read.
- **The Routines editor in depth** (types, signatures, carry controls). I used it for one edit to see whether a change reaches a goal.
- **Dark theme, the installed app, other viewport sizes, a real phone.** Chromium emulation at 390 by 844 only.
- **Very long real text.** Answers were short plausible lines; the 64,000-character limit will be reached sooner with real paragraphs.
- **The strategy catalogue**, by instruction.
