# Routines as procedures: a draft rewrite

Draft for Miguel. **Built since (2026-12-05):** the starters, and the library as rewritten in `src/engine/libraryContent.ts` (roadmap Revision 79); where the two differ, the code is what ships. As drafted, nothing here was built. It proposes new steps for the 30 library routines (`src/engine/libraryContent.ts`) and the 5 starters (`src/runbook/starters.js`), following Revision 79 and the model of Doubt in `SHIPPED_MOVES`.

## What changed in general

- Every asked step is now an instruction naming one operation on what it takes. No sentence stems, no "I", no question marks.
- Every hint that held the method is now a step or part of a step's words. No hints remain in this draft.
- No step says "Empty if…". A step that may find nothing says so in its answer ("…, or say that none do"). Where what happens next depends on a judgement, a decision step comes first and follows Miguel's rule for decisions (below). No row is switched on or off.
- Each routine ends on its product. Work done away from writing is a wait. Six routines gain a wait that was hidden inside a written step (Read it, Ask someone, Count it, Make it better, Sketch, Call it done).
- In the tables, a name in backticks is an engine name (a signature name or one the code already uses). Plain words in Takes are the labels of earlier steps. "(list)" marks a list.
- Three things the code does not have yet, which this draft assumes:
  1. A decision row in the library notation (`Line` has none; `steps.js` and `routineMeta.js` already carry `expects` and `options`).
  2. Takes declared on the step, as `steps.js` allows. Today the library reads a name only when the words spell it in braces (`routineSteps`), and the new words mostly do not.
  3. A branch: a decision whose options each lead to a routine or a step, all giving the same named output. The engine's only branch today is a For each over an empty list (`run.ts`: "an empty list is 'no'"). It can already call a routine with inputs; what it lacks is choosing which to call from a decision's value.
- A label apart from the typed name. The labels asked for ("The rival") are not in Goals' vocabulary. The draft assumes each step keeps a typed engine name and carries the label beside it, as `gives` does in `steps.js`.

### The rule for decisions (Miguel, 2026-12-04; revised in this draft the same day)

"we can support decisions insofar as those decisions meaningfully map to routines that depend on that decision as input." And: "An option shouldn't lead to nothing … all subproblems must eventually produce an artifact which resolves up to the parent for further resolution."

So, in order of preference:

1. **Pass the decision on.** One step or routine takes the decision as an input and gives the output. Nothing branches. Used where every outcome is the same kind of work on different material.
2. **Branch.** Each option leads to a routine, or to a single step where that is all the work there is. Every branch gives the same named output, which the parent goes on with. Written in the tables as a `branch` row.
3. **Never:** an option that leads to nothing, or a row switched on or off.

Eight routines had rows marked "only on" an option in the first draft: Make something, Find something out, Decide something, Fix a part, Look into it, Make them fit, Look at it fresh, Call it done. All eight are revised below. The revision adds six small routines, each the work of one branch: Look again, Check the one-way options, Fix it in parts, Look in parts, Fix the big problems, Make the last fix. Their ids are proposals.

Checks in `src/goals/starters.test.js` that would need changing:

- "speaks in the first person: no “you” outside quotation marks, no question, and a one-answer step is a sentence to finish". The rule that a one-answer step ends in "…" goes. The rule that a wait starts with "I’m " goes. The rules against "you", a closing question mark and "one per line" can stay; the draft passes them.
- "every name is from the vocabulary of types". It stays only if labels are kept apart from typed names. Either way the new inner steps need more names than `QUALIFIERS` has.
- "every routine says what it takes and gives, and nothing it gives goes unread". `unread` must count a declared take, not only a name in braces.
- "each fix starts from the latest draft, and the goal gets back the finished piece and nothing of the making". Its `drive` helper answers `counterpoint · sub` and `aim · revised` with an empty list and answers every other step with free words. It must choose an option at a decision and follow the branch it leads to.
- "speaks plainly: no word of the machinery in any step" needs no change. The draft's words were written to pass it.

Outside that file, `src/goals/goalView.test.js` and `src/goals/phrases.test.js` quote current hints ("Empty if one sitting will do.") and would change too.

---

## Start a goal

### 1. Make something (`goal-make`)

Takes nothing → gives `piece` (the finished thing), with `aim`, `next step`, `aim · revised`, `doubt · method`, `strength · method` beside it.

Wrong now: ends on a by-product (What I’d change). "What I’d rather make now" is optional ("Empty if…"). The early-worry step reads only the aim, so it could be answered before Shape it.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Name the thing to end up with | nothing | The aim (`aim`) |
| 2 | call | Shape it (`way-shape`) | `aim` | `audience`, `outline`, `criterion · done`, `criterion · limit` |
| 3 | step | Suppose it is finished and it failed. List the reasons, part by part | The aim, `outline` | The early worries (`doubt · early`, list) |
| 4 | call | Get a rough one out (`way-rough`) | `outline`, `audience`, `criterion · limit` | `draft` |
| 5 | call | Look at it fresh (`way-fresh`) | `draft`, `criterion · done`, `doubt · early` | `strength`, `counterpoint · small`, `counterpoint · big` |
| 6 | decision | Decide whether any big problem has to be fixed before it can be called done. Options: Some must / None must | `counterpoint · big`, `criterion · done` | Whether to fix the whole |
| 7 | branch | Some must: call Fix the big problems (`way-fix-big`). None must: step, "State the draft to go on with, as it stands" | Whether to fix the whole, `counterpoint · big`, `draft`, `strength` | `draft` |
| 8 | decision | Decide whether the draft is still the thing aimed at. Options: It is / The aim has moved | side by side: The aim \| `draft` | Whether the aim stands |
| 9 | step | State the aim the draft serves, in line with that | The aim, `draft`, Whether the aim stands | The aim now (`aim · revised`) |
| 10 | call | What I’d change (`way-change`) | nothing | `strength · method`, `doubt · method` |
| 11 | call | Call it done (`way-done`) | `draft`, `criterion · done`, `counterpoint · small` | `next step`, `piece` |

**Fix the big problems (`way-fix-big`, new):** takes `counterpoint · big`, `draft`, `strength` → gives `draft`. One row: each of `counterpoint · big`, carrying `draft`: call Fix a part (`goal-fix`) with `aim` = this problem.

Why this models the move: a rough whole, then the biggest problems one at a time, is iterative design. Row 3 is a premortem (Klein) run on the outline, where it can still change the plan.

Rows 6 and 7 are a branch: both options give `draft`. Rows 8 and 9 pass the decision on: the aim is always stated, the same aim when it stands. Goals offers "Start a goal from this" on any `aim · revised` (`STARTS_A_GOAL` in `src/goals/goalModel.js`); it would have to offer it only when row 8 was "The aim has moved".

Fits a ThinkPad thread: no (calls, a For each, waits inside the calls).

### 2. Find something out (`goal-find`)

Takes nothing → gives `piece` (the write-up), with `aim`, `claim`, `question · open`, `question · revised`, `doubt · method`, `strength · method` beside it.

Wrong now: ends on a by-product. "The question I’d ask now" is optional. The second round of looking comes after Say it plainly, so what it finds never reaches the claim. The skeleton splits the question and Look into it splits it again. The year-on worry does not read the guess.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Name what is to be found out | nothing | The aim (`aim`) |
| 2 | call | Find the real question (`way-question`) | `aim` | `question` |
| 3 | call | Guess first (`way-guess`) | `question` | `question · crux`, `hypothesis` |
| 4 | step | Suppose a year has passed and the guess was wrong. Say what was missed | `question`, `hypothesis` | The early worry (`doubt · early`) |
| 5 | call | Look into it (`goal-look`) | `question` | `finding`, `quote`, `counterpoint`, `question · open` |
| 6 | call | Make them fit (`way-fit`) | `finding`, `counterpoint` | `counterpoint`, `question · open`, `claim · reconciled` |
| 7 | decision | Decide whether any open question must be answered before a claim can be made. Options: None must / Some must | `question · open`, `claim · reconciled` | Whether to look again |
| 8 | branch | Some must: call Look again (`way-look-again`). None must: step, "State what the findings say together, as it stands" | Whether to look again, `question · open`, `finding`, `counterpoint`, `claim · reconciled` | `claim · reconciled` |
| 9 | call | Say it plainly (`way-plain`) | `finding`, `claim · reconciled`, `hypothesis`, `doubt · early` | `question · crux`, `claim` |
| 10 | decision | Decide whether the claim answers the question as first asked. Options: It does / It answers a different question | side by side: `question` \| `claim` | Whether the question stands |
| 11 | step | State the question the claim answers, in line with that | `question`, `claim`, Whether the question stands | The question now (`question · revised`) |
| 12 | call | What I’d change (`way-change`) | nothing | `strength · method`, `doubt · method` |
| 13 | call | Write it up (`way-write`) | `claim`, `finding`, `quote`, `counterpoint`, `question · open`, `question · crux` | `piece` |

**Look again (`way-look-again`, new):** takes `question · open`, `finding`, `counterpoint` → gives `claim · reconciled`, with `finding`, `quote`, `counterpoint`, `question · open`.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | List the open questions to answer now, most needed first | `question · open` | The questions to chase (`question · chase`, list) |
| 2 | each | Each of `question · chase`: call Look into it (`goal-look`) with `question` = this question | `question · chase` | `finding`, `quote`, `counterpoint`, `question · open` |
| 3 | call | Make them fit (`way-fit`) | `finding`, `counterpoint` | `counterpoint`, `question · open`, `claim · reconciled` |

Rows 7 and 8 are a branch: both options give `claim · reconciled`. Rows 10 and 11 pass the decision on: the question is always stated, the same question when it stands. As with `aim · revised`, Goals would offer "Start a goal from this" only when row 10 was "It answers a different question".

Why this models the move: question, conjecture, evidence, reconciliation, claim, write-up is the ordinary research cycle (Booth, The Craft of Research). The guess comes before the looking so that the looking can prove it wrong. The old step 5 (split the question) is gone because row 5 does it.

Thirteen rows. `cleanSteps` caps a list sent to another tool at 12 (`MAX_STEPS`); the current routine has 13.

Fits a ThinkPad thread: no.

### 3. Decide something (`goal-decide`)

Takes nothing → gives `decision`, with `aim`, `next step`, `question · crux`, `doubt · method`, `strength · method` beside it.

Wrong now: ends on a by-product. "The ones I couldn’t easily undo" is optional. "Where each one loses" keeps its method in the hint. The step after Choose ("I’d come back and change it if…") follows the product.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Name the choice to be made | nothing | The aim (`aim`) |
| 2 | step | Restate the choice as the question it has to answer | The aim | The question (`question`) |
| 3 | call | Open up the options (`way-options`) | `question` | `criterion`, `option` |
| 4 | each | Each of `option`: call Try it on (`way-try-on`) with `option` = this option | `option` | `finding` |
| 5 | step | Say where every option loses on what matters most | side by side: `option` with its `finding` \| `criterion` | Where each loses (`counterpoint`, list) |
| 6 | decision | Decide whether any option would be hard to undo. Options: None would / Some would | `option`, `finding` | Whether to slow down |
| 7 | branch | Some would: call Check the one-way options (`way-one-way`). None would: step, "Say how each option could be undone if it proved wrong" | Whether to slow down, `option`, `finding` | What undoing would take (`doubt`, list) |
| 8 | call | What I’d change (`way-change`) | nothing | `strength · method`, `doubt · method` |
| 9 | call | Choose (`way-choose`) | `option`, `criterion`, `finding`, `counterpoint`, `doubt` | `question · crux`, `next step`, `decision` |

**Check the one-way options (`way-one-way`, new):** takes `option`, `finding` → gives `doubt` (list), with `assumption · load-bearing`, `next step`.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | List the options that could not easily be undone | `option`, `finding` | The one-way options (`option · one-way`, list) |
| 2 | each | Each of `option · one-way`: call Find the weak spots (`way-weak`) with `claim` = this option | `option · one-way` | `assumption · load-bearing`, `next step`, `doubt` |

Rows 6 and 7 are a branch: both options give `doubt`, what stands against choosing each option. On "None would" it holds how each could be undone, which is the reason no slower check was needed. Choose no longer takes `assumption · load-bearing` as a separate input, since only one branch gives it; it reaches Choose inside `doubt`.

Why this models the move: objectives before options (Keeney, value-focused thinking), each option tried on, a comparison on the top criterion, and extra care only for what cannot be undone (the one-way and two-way door rule). The comparison in row 5 is a decision matrix cut down to one column, which is why it is side by side.

The old step 9 (what would change the decision) has moved into Choose, where it comes before the commitment. `goal-decide` still gives `question · crux`, now through that call.

Fits a ThinkPad thread: no.

## Inside a goal

### 4. Fix a part (`goal-fix`)

Takes `aim` (the problem, bound by the caller), `draft`, `strength` → gives `draft` (the draft with the problem fixed), with `counterpoint · small`.

Wrong now: its one asked step is optional ("Empty if one sitting will do"). The empty list is doing the work of a decision.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | decision | Decide whether this can be fixed in one sitting. Options: One sitting / Split it first | `aim`, `draft` | Whether to split |
| 2 | branch | One sitting: call Make it better (`way-better`) with `counterpoint` = `aim`. Split it first: call Fix it in parts (`way-fix-parts`) | Whether to split, `aim`, `draft`, `strength` | `counterpoint · small`, `draft` |

**Fix it in parts (`way-fix-parts`, new):** takes `aim`, `draft`, `strength` → gives `draft`, with `counterpoint · small`.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | List the smaller fixes it splits into, in the order to make them | `aim`, `draft` | The smaller fixes (`counterpoint · sub`, list) |
| 2 | each | Each of `counterpoint · sub`, carrying `draft`: call Fix a part (`goal-fix`) with `aim` = this fix | `counterpoint · sub`, `draft`, `strength` | `counterpoint · small`, `draft` |

Why this models the move: divide a problem until each part can be solved, then solve it (Polya: "solve a part of the problem"). The transformation is in the leaves. The routine itself is structure.

Both options give `draft`, the draft with the problem fixed. Judgement: today the whole problem is worked once more by Make it better after its parts are fixed. In this form the parts are the fix, so that last pass is gone. If it is wanted, it is a last row of Fix it in parts.

Fits a ThinkPad thread: no.

### 5. Look into it (`goal-look`)

Takes `question` → gives `finding` (what the looking showed together), with `quote`, `counterpoint`, `question · open`.

Wrong now: the same optional split as Fix a part.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | decision | Decide whether one look will answer it. Options: One look / Split it first | `question` | Whether to split |
| 2 | branch | One look: call Find and read (`way-find-read`). Split it first: call Look in parts (`way-look-parts`) | Whether to split, `question` | `quote`, `doubt`, `finding` (list) |
| 3 | call | Put findings together (`way-together`) | `finding`, `doubt` | `counterpoint`, `question · open`, `finding` |

**Look in parts (`way-look-parts`, new):** takes `question` → gives `finding` (list), with `quote`, `doubt`.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | List the smaller questions whose answers add up to its answer | `question` | The smaller questions (`question · sub`, list) |
| 2 | each | Each of `question · sub`: call Look into it (`goal-look`) with `question` = this question | `question · sub` | `quote`, `doubt`, `finding` |

Why this models the move: an issue tree. A question is split until one look answers each leaf, and the answers are joined on the way back up.

Both options give `finding`. Judgement: today a split question is also looked up whole after its parts. In this form the parts are the looking, and row 3 joins them. For a leaf's `doubt` to reach the join through a split, Look into it would also give `doubt`, which it does not today.

Fits a ThinkPad thread: no.

## Ask

### 6. Find the real question (`way-question`)

Takes `aim` → gives `question`.

Wrong now: two steps, and the second keeps its whole method in the hint ("so that…", a how or a why, small enough for this week).

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | List every question the aim raises, answering none | `aim` | The questions (`question · sub`, list) |
| 2 | step | Name the one whose answer the aim most depends on | `aim`, The questions | The key question |
| 3 | step | Rewrite it so that a yes or a no cannot answer it | The key question | The open form |
| 4 | step | Say what its answer will be used for | `aim`, The open form | The use |
| 5 | step | Narrow it to what can be started on this week, keeping that use | The open form, The use | The question (`question`) |

Why this models the move: produce many questions, improve one, then pick and bound it. This is the Question Formulation Technique (Rothstein and Santana) with Booth's "I want to find out X so that Y" as steps 4 and 5.

Fits a ThinkPad thread: yes.

### 7. Guess first (`way-guess`)

Takes `question` → gives `hypothesis` (the guess and its rivals in a form that can be tested), with `question · crux`.

Wrong now: a two-field form. The rivals and the sureness sit in hints. It ends on the by-product (what would change the guess).

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Say the answer expected, before looking anything up | `question` | The guess |
| 2 | step | List what else could be true instead | `question`, The guess | The rivals (list) |
| 3 | step | Say what would be seen if the guess were right and not if a rival were | side by side: The guess \| The rivals | What would tell them apart (`question · crux`) |
| 4 | decision | Decide how sure the guess is. Options: A hunch / Leaning / Pretty sure / Near certain | The guess, The rivals, What would tell them apart | How sure |
| 5 | step | Write the guess and every rival as claims that sign could separate, the guess first with how sure it is | The guess, The rivals, What would tell them apart, How sure | The guesses (`hypothesis`, list) |

Why this models the move: several working explanations held at once (Chamberlin), told apart by evidence that fits one and not the others (the diagnostic test in Heuer's analysis of competing hypotheses). The options in step 4 are `SURENESS` in `src/goals/vocabulary.js`.

Fits a ThinkPad thread: no (its product sits beside the question, not in its place).

## Find

### 8. Find and read (`way-find-read`)

Takes `question` → gives `finding` (one per source), with `quote`, `doubt`.

Already a procedure; it has no asked steps. Unchanged.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | call | Where to look (`way-where`) | `question` | `source` |
| 2 | each | Each of `source`: call Read it (`way-read`) with `source` = this source | `source` | `quote`, `doubt`, `finding` |

Why this models the move: it is two calls in order. Judgement: it earns its place only as a name Goals can offer ("I need to read up on it"). It has no move of its own.

Fits a ThinkPad thread: no.

### 9. Where to look (`way-where`)

Takes `question` → gives `source` (a list of places to look, in order).

Wrong now: one field. The method (first-hand, the original, an overview, reachable this week) is in the hint and the "for" line.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Say what kind of thing would settle it: a record, a measurement, a person’s account | `question` | What would settle it |
| 2 | step | List who or what holds that, first-hand before second-hand | `question`, What would settle it | The candidates (list) |
| 3 | step | Keep the ones reachable this week, in the order to try them. If none is, name the nearest thing that is | The candidates | Where to look (`source`, list) |

Why this models the move: decide what evidence would count, then prefer primary sources to secondary ones, then cut to what is feasible. Step 3 always leaves at least one source, so the For each in Find and read never runs on nothing.

Fits a ThinkPad thread: no (its product is a list of places).

### 10. Read it (`way-read`)

Takes `source` → gives `finding` (its main point, as far as it can be trusted), with `quote`, `doubt`.

Wrong now: a three-field form. The doubt is optional ("Empty if nothing") and its method is a checklist in the hint. The reading itself is not in the routine. It ends on the doubt, a by-product.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | wait | Read `source` through once | `source` | nothing |
| 2 | step | Copy the passage that holds its main point, with where it is | `source` | The exact words (`quote`) |
| 3 | step | Name who stands behind the source: its maker and whoever paid | `source` | Who is behind it |
| 4 | step | Say where the source got what those words say | The exact words | Its basis |
| 5 | step | Say what in that gives pause, or that nothing does | Who is behind it, Its basis | The doubt (`doubt`) |
| 6 | step | Say its main point in one line, as far as the doubt lets it stand | The exact words, The doubt | The finding (`finding`) |

Why this models the move: locate the point in the author's own words (Adler, How to Read a Book), investigate the source and trace the claim (the middle of Caulfield's SIFT), then state the point with the reservation attached. The old hint also asked whether anyone independent agrees. That is a second look, not part of reading one source, and it lives in Back it up.

`doubt` now always has words in it ("nothing gives pause" when that is so). Put findings together reads it.

Fits a ThinkPad thread: no (a wait).

### 11. Ask someone (`way-ask`)

Takes `source` (the person), `question` → gives `finding`, with `quote`.

Wrong now: the method (ask about something that happened, not "Would you…") is in the hint. The asking itself is not in the routine. It ends on the quote, a by-product.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Turn the question into a request for the last time it happened to them | `question`, `source` | The ask |
| 2 | wait | Ask `source`: The ask. Keep their words | The ask | nothing |
| 3 | step | Copy what they said that bears on the question, word for word | `question` | Their words (`quote`) |
| 4 | step | Say what those words show they did or saw, leaving out what they suppose | Their words, `question` | The finding (`finding`) |

Why this models the move: ask for past behaviour, not opinion or prediction. This is the critical incident technique (Flanagan), and the rule in Fitzpatrick's The Mom Test.

No caller in the library. Goals offers it by its cue.

Fits a ThinkPad thread: no (two inputs, a wait).

### 12. Count it (`way-count`)

Takes `question` → gives `finding`, with `data`.

Wrong now: the sample plan is in a hint. The counting is not in the routine. Otherwise it is close to a procedure.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Say what counts as a yes, so that two people would count alike | `question` | The rule (`criterion`) |
| 2 | step | Fix the sample before seeing any of it: where the examples come from and how many | `question`, The rule | The sample |
| 3 | wait | Count The sample by The rule: yes, no, unclear | The rule, The sample | nothing |
| 4 | step | Write the tally: yes, no, unclear | The rule | The tally (`data`) |
| 5 | step | Say in one line what the tally shows about the question, as far as the unclear ones allow | `question`, The tally | The finding (`finding`) |

Why this models the move: define the measure and the sample before looking, then count, then read the count. That is operationalisation and a fixed sampling plan, the core of content analysis. Step 4 only records work done outside. See the conflicts at the end.

No caller in the library.

Fits a ThinkPad thread: no (a wait).

### 13. Try it small (`way-try`)

Takes `hypothesis` → gives `finding`, with `experiment result`.

Wrong now: the prediction ("I’d be wrong if…") is in a hint, so it can be skipped, and then the result cannot refute anything. "Whether it was what I expected" is a hint too.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Name the guess that would sink the rest if it were wrong | `hypothesis` | The riskiest guess |
| 2 | step | Say what would be seen if it were wrong | The riskiest guess | What would refute it |
| 3 | step | Name the smallest, quickest check that could show that | The riskiest guess, What would refute it | The check (`next step`) |
| 4 | wait | Run the check: `next step` | The check | nothing |
| 5 | step | Write what happened, in plain numbers or words | The check | What happened (`experiment result`) |
| 6 | decision | Decide what the check showed. Options: The guess stands / The guess is refuted / The check could not tell | side by side: What would refute it \| What happened | The outcome |
| 7 | step | Say what changes, given the outcome | The riskiest guess, What happened, The outcome | The finding (`finding`) |

Why this models the move: a conjecture, a stated refuter, the cheapest test, then a ruling against the refuter stated beforehand (Popper; in product work, the riskiest-assumption test). Step 6 is side by side because the ruling is a comparison of two texts.

No caller in the library.

Fits a ThinkPad thread: no (a wait).

### 14. Put findings together (`way-together`)

Takes `finding` (several), `doubt` → gives `finding` (what they show together), with `counterpoint`, `question · open`.

Wrong now: ends on a by-product (what is still unanswered). The method of the middle step is in its hint.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | List the findings that still stand once the doubts are applied | side by side: `finding` \| `doubt` | The findings that stand (list) |
| 2 | step | List where the standing findings disagree, each disagreement as it is, or say that they agree | The findings that stand | The disagreements (`counterpoint`, list) |
| 3 | step | List the questions these findings leave open | The findings that stand, The disagreements | What is still open (`question · open`, list) |
| 4 | step | Say in one or two sentences what the standing findings show together, leaving the open questions open | The findings that stand, What is still open | What they show (`finding`) |

Why this models the move: weigh each source, compare across sources, then state only what survives. This is triangulation. The old hint's second test (leave aside what would look the same whichever answer is true) needs the rival answers, which this routine is not given. It is kept in Back it up.

`counterpoint` may now read "they agree". Make them fit handles that with its ruling "There was none".

Fits a ThinkPad thread: no (two inputs).

## Argue

### 15. Say it plainly (`way-plain`)

Takes `finding`, `claim · reconciled`, `hypothesis`, `doubt · early` → gives `claim`, with `question · crux`.

Wrong now: a two-field routine. The limits and the sureness are in a hint. Two of its four inputs appear only in a hint. It ends on the by-product.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Say what these show in one sentence a friend would follow | `finding`, `claim · reconciled` | The plain sentence |
| 2 | step | Say where it stops holding | The plain sentence, `doubt · early` | Its limits |
| 3 | step | Say what would have to be seen to give it up | The plain sentence, Its limits | What would change it (`question · crux`) |
| 4 | decision | Decide how the first guess fared. Options: It held / It held in part / It was wrong | side by side: `hypothesis` \| The plain sentence | How the guess fared |
| 5 | decision | Decide how sure it is. Options: A hunch / Leaning / Pretty sure / Near certain | The plain sentence, Its limits, How the guess fared | How sure |
| 6 | step | Write the claim with its limit and how sure it is | The plain sentence, Its limits, How sure | The claim (`claim`) |

Why this models the move: Toulmin's layout. A claim (1), its rebuttal conditions (2, 3), its qualifier (5), then the claim stated with both. Step 4 is my addition, so that the guess is an input with a job: a guess that failed is a reason to be less sure. Judgement: if that link seems weak, drop step 4 and drop `hypothesis` from what it takes.

Fits a ThinkPad thread: no (four inputs).

### 16. Make them fit (`way-fit`)

Takes `finding`, `counterpoint` → gives `claim · reconciled`, with `counterpoint`, `question · open`.

Wrong now: three outcomes (reconcile, look further, set one side aside) are written as three fields, one marked "Empty if they can’t" and one starting "If I can’t tell". That is a decision written as a form. It ends on a by-product.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | State the two sides of the disagreement, each in its own sentence, or say that the findings agree | `counterpoint`, `finding` | The two sides |
| 2 | step | Say under what difference both could be true: other people, places, times or setups. Or say that none shows | side by side: one side \| the other | How both could hold |
| 3 | decision | Decide what to do with the disagreement. Options: Both hold, under that difference / One side gives way / It cannot be told yet / There was none | The two sides, How both could hold | The ruling |
| 4 | step | Name the side the ruling sets aside and why, or say that it sets neither aside | The two sides, The ruling | The side set aside (`counterpoint`) |
| 5 | step | List what would have to be found out to settle it, or say that the ruling settles it | The two sides, The ruling | What would settle it (`question · open`, list) |
| 6 | step | State what the findings say together, in line with the ruling | `finding`, The ruling, How both could hold | The reconciled claim (`claim · reconciled`) |

Why this models the move: when results conflict, look first for the condition that separates them (a moderator, in research synthesis), and only then choose between them or leave it open. Step 2 is the routine's one true comparison, so it is the one step shown side by side. It is the same shape as Doubt: a case, a ruling from a fixed set, a restatement. The ruling is passed on: steps 4 to 6 each take it and are always written, so nothing branches.

Breaks: takes loses `hypothesis`. No step has a use for it; today it appears only in a hint. Caller: `goal-find` (calls it with no bindings, so nothing to change there). `ways.js` matches on takes, so it would be offered slightly more often.

Fits a ThinkPad thread: no (two inputs).

### 17. Back it up (`way-back`)

Takes `claim`, `finding` → gives `evidence` (the backing that stands), with `doubt`.

Wrong now: both tests (would it be seen anyway; do several pieces share one origin) are in hints. It ends on the by-product.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | List the findings that bear on the claim | side by side: `claim` \| `finding` | The candidates (list) |
| 2 | step | Strike the ones that would be seen even if the claim were wrong, or say that none would | `claim`, The candidates | What tells (list) |
| 3 | step | Name where each remaining one comes from | What tells | Their origins |
| 4 | step | Say which of them share an origin, or that none do | Their origins | The doubt (`doubt`) |
| 5 | decision | Decide how strong the backing is. Options: Strong / Middling / Thin / None | `claim`, What tells, The doubt | How strong |
| 6 | step | List the backing that stands, each origin once, headed by how strong it is | What tells, The doubt, How strong | The backing (`evidence`, list) |

Why this models the move: Toulmin's grounds, filtered by diagnosticity (Heuer: evidence that fits every answer supports none) and by independence of sources. Step 1 is a match of two lists, so it is side by side.

No caller in the library.

Fits a ThinkPad thread: no (two inputs).

### 18. Argue the other side (`way-other-side`)

Takes `claim` → gives `claim · revised`, with `counterpoint`.

Wrong now: the revised claim is optional ("Empty if it holds"). The standard for the case ("so well they’d nod") and the points of agreement are in hints.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Say what would be true instead if the claim were wrong | `claim` | The rival |
| 2 | step | Make the best case for the rival, as someone who holds it would | `claim`, The rival | The case against (`counterpoint`) |
| 3 | step | Say what in that case the claim cannot answer, or that it answers all of it | `claim`, The case against | What stands against it |
| 4 | decision | Decide what that does to the claim. Options: It holds / It needs narrowing / It falls | `claim`, What stands against it | The verdict |
| 5 | step | Restate the claim to say that | `claim`, What stands against it, The verdict | The claim, restated (`claim · revised`) |

Why this models the move: steelmanning by Rapoport's rules as Dennett gives them. State the other side so its holders would agree, grant what is right in it, and only then answer.

These are Doubt's steps 2 to 6, word for word but for the last. Judgement: keep one definition. See the recommendations at the end.

`claim · revised` is now always written (the same claim when it holds).

No caller in the library.

Fits a ThinkPad thread: yes.

### 19. Find the weak spots (`way-weak`)

Takes `claim` → gives `assumption · load-bearing` (each weak spot with its warning sign), with `doubt`, `next step`.

Wrong now: the assumptions step reads nothing, so it could be answered first. The early sign is a second answer hidden in a hint. It ends on the checks, which `goal-decide` never reads from here (Choose gives its own `next step`).

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Suppose it is months on and this turned out wrong. Tell the story of what happened | `claim` | The failure story (`doubt`) |
| 2 | step | List what the story shows was taken for granted | `claim`, The failure story | What is assumed (list) |
| 3 | step | Keep the ones that alone would sink it if false, or say that none would | `claim`, What is assumed | What it rests on (list) |
| 4 | step | Name the smallest check that could be made now on every one of them | What it rests on | The checks (`next step`, list) |
| 5 | step | Write each one with the early sign, taken from its check, that it is failing | What it rests on, The checks | The weak spots (`assumption · load-bearing`, list) |

Why this models the move: a premortem (Klein) to get the story, a key assumptions check (Heuer and Pherson) to find what the story rests on, then indicators to watch. Judgement: the tie between steps 4 and 5 (the sign comes from the check) is mine. Without it, 5 could be answered before 4.

Fits a ThinkPad thread: no (its product belongs beside the claim, not in its place).

### 20. Write it up (`way-write`)

Takes `claim`, `finding`, `quote`, `counterpoint`, `question · open`, `question · crux` → gives `piece`.

Wrong now: there is no written transformation. The wait's words hold the whole method (the order of the write-up). The one written step records a link.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Order the material for a reader: the claim, its backing, the other side, what is open | side by side: `claim` \| `finding` and `quote` \| `counterpoint` \| `question · open` and `question · crux` | The outline (`outline`, list) |
| 2 | wait | Write it up from The outline | The outline | nothing |
| 3 | step | Give the piece by its link or its title | The outline | The piece (`piece`) |

Why this models the move: the order is Toulmin's (claim, grounds, rebuttal, qualifier). Honest reading: this is one arranging step, a wait, and a record. Step 3 transforms nothing. Judgement: inside ThinkPad the write-up is the document, so this routine has no use there. In Goals it should stay, because `goal-find` needs a `piece` to end on.

Fits a ThinkPad thread: no (six inputs, a wait).

## Decide

### 21. Open up the options (`way-options`)

Takes `question` → gives `option` (a widened list), with `criterion`.

Wrong now: both steps keep their method in hints (why, and why once more; doing nothing, doing both, what someone else did).

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Say what this choice is meant to get | `question` | The want |
| 2 | step | Say why that matters | The want | The reason behind it |
| 3 | step | Say why that reason matters, down to what is wanted for its own sake | The reason behind it | What matters most (`criterion`) |
| 4 | step | List every way to get that, however unlikely | What matters most | The first options (list) |
| 5 | step | Extend the list with doing nothing, doing two at once, and a way someone else took | The first options | The options (`option`, list) |

Why this models the move: ladder up from the stated want to the end it serves, then generate options from that end, not from the question as first put (Keeney, value-focused thinking). Step 5 widens a narrow frame (Heath and Heath, Decisive).

Fits a ThinkPad thread: no (its product is a list beside the question, and the caller needs `criterion` too).

### 22. Try it on (`way-try-on`)

Takes `option` → gives `finding` (the week with this option, corrected by what was found out).

Wrong now: it gives `finding` twice, and the second answer does not read the first. The alternative method is in a hint.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Describe an ordinary week with this option chosen | `option` | The week pictured |
| 2 | step | Name the part of that week that is a guess | The week pictured | The uncertain part |
| 3 | step | Name the smallest way to find that out: a trial, or someone who has chosen it | The uncertain part | How to find out (`next step`) |
| 4 | wait | Find out: `next step` | How to find out | nothing |
| 5 | step | Write what was found | How to find out | What was found |
| 6 | step | Describe the week again with that known | The week pictured, What was found | The week, corrected (`finding`) |

Why this models the move: mental simulation of an option (Klein), then a small real test of the weakest part of the picture ("ooching" in Heath and Heath), then the picture redrawn.

Fits a ThinkPad thread: no (a wait).

### 23. Choose (`way-choose`)

Takes `option`, `criterion`, `finding`, `counterpoint`, `doubt` → gives `decision`, with `question · crux`, `next step`.

Wrong now: the choice, its reason and the weighing are one field, with every input listed in the hint. It ends on the next step, a by-product. What would reverse the decision is asked by the caller afterwards.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Name the option that loses least on what matters most | side by side: `option` with its `finding` \| `counterpoint` \| `criterion` | The leading option |
| 2 | step | Say what would make it the wrong pick | The leading option, `counterpoint`, `doubt` | What would reverse it (`question · crux`) |
| 3 | step | Name the first act it requires | The leading option | The first act (`next step`) |
| 4 | decision | Decide whether to commit to it. Options: Commit / Commit, watching for what would reverse it / Not yet | The leading option, What would reverse it, The first act | The commitment |
| 5 | step | Write the decision: the option and the reason it beats the rest | The leading option, `counterpoint`, The commitment | The decision (`decision`) |

Why this models the move: a decision matrix read by its most important row (a lexicographic rule), a tripwire set before committing (Heath and Heath), and the first act named as a test that the choice can be acted on. Step 1 is side by side because picking a leader is a comparison across options.

Breaks: gives gains `question · crux`. Caller: `goal-decide`, which drops its own step for it and still gives the name. It also stops taking `assumption · load-bearing`: an input present on one path only is optional by another name. `doubt` is now always given by the caller's branch (what stands against each option, or how each could be undone).

Fits a ThinkPad thread: no (six inputs).

## Make

### 24. Shape it (`way-shape`)

Takes `aim` → gives `outline`, with `audience`, `criterion · done`, `criterion · limit`.

Wrong now: a form followed by three fields. The limit and the done-test read nothing. It ends on the done-test, where its product is the outline.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Name who it is for | `aim` | Who it is for (`audience`) |
| 2 | step | Say the one or two things it must do for them to be done enough | `aim`, Who it is for | Done enough (`criterion · done`) |
| 3 | step | List two or three existing things that do that for such people | Who it is for, Done enough | The examples (`example`, list) |
| 4 | step | Say what each example has that is worth borrowing | The examples, Done enough | What to borrow |
| 5 | step | Set the limit: the time it gets, and what will and will not be used | `aim` | The limit (`criterion · limit`) |
| 6 | step | Lay out its big parts in order, three to five, from what is borrowed and within the limit | What to borrow, Done enough, The limit | The outline (`outline`, list) |

Why this models the move: a design brief (audience, success test, precedents, constraints) and then a first structure drawn from the precedents. Step 5 fails the first test: it could be answered at any point. It is a supplied input, a constraint the person brings, placed just before the one step that uses it.

Fits a ThinkPad thread: no (the caller needs four of its names).

### 25. Get a rough one out (`way-rough`)

Takes `outline`, `audience`, `criterion · limit` → gives `draft`.

Wrong now: the plan step's method (whole, rough, within the limit) is split between its words and its hint. The last step is a record with a hint.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Name, part by part, the least that would stand in for it | `outline`, `audience` | The stand-ins (list) |
| 2 | step | Cut the stand-ins to what fits today within the limit, keeping it whole from start to finish | The stand-ins, `criterion · limit` | The rough plan (`next step`) |
| 3 | wait | Make the rough version: `next step`. Gaps and stand-ins are fine | The rough plan | nothing |
| 4 | step | Describe the draft as it stands, part by part against the plan, with where it is | The rough plan | The draft (`draft`) |

Why this models the move: breadth before depth. A thin version of every part first (a walking skeleton; Lamott's first draft), so the whole can be judged early.

Fits a ThinkPad thread: no (three inputs, a wait).

### 26. Look at it fresh (`way-fresh`)

Takes `draft`, `criterion · done`, `doubt · early` → gives `counterpoint · big` (the problems with the whole, worst first), with `strength`, `counterpoint · small`.

Wrong now: ends on the small things, where the caller's next move runs on the big ones. The method of the big-problems step is in its hint. Big and small are asked separately with nothing sorting one from the other.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | wait | Leave `draft` for a night | `draft` | nothing |
| 2 | step | List what is working, before fixing anything | `draft` | What works (`strength`, list) |
| 3 | step | List every place it falls short of done enough, leaving what works alone | side by side: `draft` \| `criterion · done`; What works | The shortfalls (list) |
| 4 | step | Add each early worry that came true, or say that none did | The shortfalls, `doubt · early` | The shortfalls, complete (list) |
| 5 | step | Pick out the ones fixable without touching the whole, or say that none is | The shortfalls, complete | The small things (`counterpoint · small`, list) |
| 6 | step | List the rest, the ones that change the whole, worst first: its purpose, its order, something missing. Or say that none does | The shortfalls, complete, The small things | The big problems (`counterpoint · big`, list) |

Why this models the move: distance first, then what works before what does not (Lerman's Critical Response Process), then triage into higher-order and lower-order concerns, the usual rule in revising. Step 3 is side by side because it is a check of one text against another.

The decision is gone from this routine: nothing in it depended on one. Its last step always gives the big problems, saying so when there are none. Whether to fix them is decided by the caller (`goal-make`, rows 6 and 7), where a branch depends on it.

Fits a ThinkPad thread: no (three inputs, a wait).

### 27. Make it better (`way-better`)

Takes `draft`, `counterpoint` (the problem), `strength` → gives `draft` (the new version), with `counterpoint · small`.

Wrong now: "I picked one and made the change" hides a choice and work done outside inside one written step. The leftover step is optional and comes last.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | List two or three ways to deal with the problem | `counterpoint`, `draft` | The ways (list) |
| 2 | step | Say what each way would cost of what works | side by side: The ways \| `strength` | What each costs |
| 3 | step | Name the way to take | The ways, What each costs | The way chosen |
| 4 | wait | Make the change: The way chosen | The way chosen | nothing |
| 5 | step | List what the change left over or broke, or say that it left nothing | The way chosen, What each costs | What is left (`counterpoint · small`, list) |
| 6 | step | Describe the draft as it now stands, with where it is | The way chosen, What is left | The draft (`draft`) |

Why this models the move: alternatives, a choice by cost, the change, then a look back (Polya's last phase). Step 3 is written, not a decision, because its options are the person's own list and not a fixed set. See the conflicts at the end.

Fits a ThinkPad thread: no (three inputs, a wait).

### 28. Sketch to figure it out (`way-sketch`)

Takes `question` → gives `finding`, with `drawing`.

Wrong now: the second step hides more drawing inside a written step. Otherwise it is a procedure.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | wait | Make three to six tiny, fast sketches of `question`: boxes, arrows, stick figures, a hummed line. A minute or two each, no erasing | `question` | nothing |
| 2 | step | Name the best bit of each sketch | `question` | The best bits (list) |
| 3 | wait | Make one more sketch that joins The best bits | The best bits | nothing |
| 4 | step | Describe the joined sketch, with where it is | The best bits | The sketch (`drawing`) |
| 5 | step | Say what the sketch shows that the question did not | `question`, The sketch | The finding (`finding`) |

Why this models the move: many cheap variants, then a synthesis of their best parts (thumbnailing; the Crazy 8s and solution sketch of a design sprint), then the insight stated in words.

No caller in the library.

Fits a ThinkPad thread: no (waits).

### 29. Call it done (`way-done`)

Takes `draft`, `criterion · done`, `counterpoint · small` → gives `piece`, with `next step`.

Wrong now: the judgement the routine is named for is never made. It is a hint under a list of deferrals. "I’ve shared it" hides work done outside.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Check the draft against done enough, point by point | side by side: `draft` \| `criterion · done` | What it meets and misses |
| 2 | decision | Decide whether it is done enough, compared with not having made it. Options: Done enough / Not yet: one fix first | What it meets and misses | The call |
| 3 | branch | Done enough: step, "State the draft to share, as it stands". Not yet: call Make the last fix (`way-last-fix`) | The call, `draft`, What it meets and misses | `draft` |
| 4 | step | List what waits for next time, from the misses and the small things | What it meets and misses, `counterpoint · small`, The call | For next time (`next step`, list) |
| 5 | wait | Share it or put it to use | `draft` | nothing |
| 6 | step | Give the piece by its link or its title, as shared | `draft` | The piece (`piece`) |

**Make the last fix (`way-last-fix`, new):** takes `draft`, what it meets and misses → gives `draft`.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Name the one fix that would make it done enough | What it meets and misses | The last fix |
| 2 | wait | Make that fix | The last fix, `draft` | nothing |
| 3 | step | Give the draft with the fix made, by its link or its title | The last fix | `draft` |

Why this models the move: a stopping rule. The work is judged against a threshold set beforehand and against the alternative of nothing, not against the best imaginable version (Simon's satisficing; a definition of done). Rows 2 and 3 are a branch: both options give `draft`, the draft to share.

Fits a ThinkPad thread: no (three inputs, a wait).

## Notice

### 30. What I’d change (`way-change`)

Takes nothing → gives `doubt · method` (what to do differently), with `strength · method`.

Wrong now: two fields that read nothing. It is a form.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | Recount how the work went, in the order it happened | nothing | The account |
| 2 | step | Mark the points where it went better or worse than expected | The account | The turning points (list) |
| 3 | step | Say what caused each turning point | The turning points | The causes |
| 4 | step | Name what to keep doing, from the causes of what went well, or say that nothing went well | The causes | What to keep (`strength · method`) |
| 5 | step | List what to do differently, from the causes of what went badly, or say that nothing went badly | The causes | What to change (`doubt · method`, list) |

Why this models the move: an after-action review. What happened, where it departed from what was expected, why, then sustain and improve. Honest reading: steps 4 and 5 are two readings of one input and either could come first. The routine has two products.

Fits a ThinkPad thread: no (it takes nothing; it could run as an insert).

---

## The starters

These five are in `src/runbook/starters.js`. They have a label and a gap line and no id. They have no signature. Each is given the situation its gap line describes. Their words are already instructions. Their trouble is structure.

### 31. Clarify the problem (starter, no id)

Takes a vague task → gives the smallest first move.

Wrong now: steps 2 to 5 (why now, done, constraints, unknowns) each read only the problem and could be answered in any order. That is a form. Its last step is a decision with no options, which rule 8 does not allow.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | State the problem in one sentence | given | The problem |
| 2 | step | Say what is lost if it stays unsolved | The problem | Why it matters now |
| 3 | step | Describe what would be seen when it is solved | The problem, Why it matters now | Done |
| 4 | step | List what stands between now and done | side by side: The problem \| Done | The gap (list) |
| 5 | step | Sort the gap into limits to work within and things not yet known | The gap | Limits and unknowns |
| 6 | step | Name the unknown that blocks the most, or say that nothing is unknown | Limits and unknowns | The blocking unknown |
| 7 | step | Turn it into a question one move could answer | The blocking unknown, Done | The focused question |
| 8 | step | Name the smallest move that would answer it | The focused question | The first move |

Why this models the move: problem definition as the distance between a present state and a goal state, then work on the largest difference (means-ends analysis, Newell and Simon; Polya's "understand the problem"). Its last three steps overlap Find the real question.

Fits a ThinkPad thread: no (its product is a move to make, which belongs beside the passage). If it ended on step 7 it would fit.

### 32. Research and synthesize (starter, no id)

Takes a topic and the decision it serves → gives recommended next actions.

Wrong now: step 1 is two operations. "Gather sources" is work done outside written as a step. Several steps join three outputs with "and". It covers the same ground as `goal-find`.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | State the question to answer | given | The question |
| 2 | step | Name the decision its answer will change | The question | The decision it serves |
| 3 | step | List what is already assumed about the answer | The question | The assumptions (list) |
| 4 | wait | Gather sources on The question from at least two sides | The question | nothing |
| 5 | step | Write each source’s main claim with how well it backs it | The question | The claims (list) |
| 6 | step | Group the claims by what they say | The claims | The themes |
| 7 | step | List where the themes contradict each other or the assumptions, or say that they do not | The themes, The assumptions | The contradictions |
| 8 | step | Say what the themes show, with each contradiction left standing | The themes, The contradictions | The synthesis |
| 9 | step | Say what the synthesis means for the decision | The synthesis, The decision it serves | The recommendation |

Why this models the move: a small literature review (question, sources, extraction, thematic grouping, synthesis). Honest reading: it is `goal-find` flattened, without the guess being tested or the sources being weighed one by one. Judgement: drop it in favour of `goal-find`. See the end.

Fits a ThinkPad thread: no (a wait).

### 33. Disambiguate options (starter, no id)

Takes a set of plausible paths → gives one option to trial, with its fallback.

Wrong now: options and criteria are independent lists (a form). The last step is a decision with no options and two operations ("select… and define a fallback").

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | List what a good option must do, most important first | given | The criteria (list) |
| 2 | step | List every option that could do that, without judging any | given, The criteria | The options (list) |
| 3 | step | Score every option against every criterion, quickly | side by side: The options \| The criteria | The scores |
| 4 | step | Name the two that score best on what matters most | The scores | The two contenders |
| 5 | step | Say how each contender fares if its worst case happens | The two contenders | The worst cases |
| 6 | step | Say what new fact would reverse their order | side by side: one contender \| the other, with The worst cases | What would flip it |
| 7 | decision | Decide which to trial. Options: The first contender / The second contender / Neither yet | The two contenders, The worst cases, What would flip it | The pick |
| 8 | step | Write the trial: the option to try, and the other as the fallback | The two contenders, The pick | The trial |

Why this models the move: a decision matrix (Pugh), a worst-case test, and a sensitivity check on the ranking. Steps 3 and 6 need their inputs seen together. It overlaps Open up the options and Choose.

Fits a ThinkPad thread: yes (judgement: the trial can stand where the dilemma was written).

### 34. Make a decision (starter, no id)

Takes a decision ready to be made → gives the decision.

Wrong now: the decision is step 4 of 7 and three by-products follow it. The decision step has no options. Step 2 and step 7 each join two operations.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | State the decision to be made | given | The decision to make |
| 2 | step | List the options, with what happens if nothing is done | The decision to make | The options (list) |
| 3 | step | Write the strongest argument for every option | The options | The cases |
| 4 | step | Say where each case is weakest beside the others | side by side: The cases | Where each loses |
| 5 | step | Name the option whose case survives best | The cases, Where each loses | The leading option |
| 6 | step | Name the condition that would reverse it, and when to look | The leading option, Where each loses | What would reverse it |
| 7 | step | Name the first act it requires | The leading option | The first act |
| 8 | decision | Decide whether to commit. Options: Commit / Not yet | The leading option, What would reverse it, The first act | The commitment |
| 9 | step | Write the decision: the option, why it beat the rest, its first act, what would reverse it | The leading option, Where each loses, The first act, What would reverse it, The commitment | The decision |

Why this models the move: argue each option at its strongest, compare, set a reversal condition, commit. It is the same move as Choose with the options step in front. Judgement: merge it with `way-choose`. See the end.

Fits a ThinkPad thread: yes.

### 35. Plan execution (starter, no id)

Takes a decision already made → gives the first step that can be done.

Wrong now: "Define the first executable step" is a decision with no options, placed fifth of seven. Steps 1 and 4 and 6 each join two operations.

| # | Kind | Words | Takes | Gives |
|---|---|---|---|---|
| 1 | step | State the outcome to reach, with its date | given | The target |
| 2 | step | Break the target into milestones, each a thing that can be shown | The target | The milestones (list) |
| 3 | step | Order the milestones so each comes after what it needs | The milestones | The sequence (list) |
| 4 | step | Name what could stop each milestone | The sequence | The risks |
| 5 | step | Say what would be done about each risk | The risks | The answers to them |
| 6 | step | Say what would show, at each milestone, that it is on track | The sequence | The signals |
| 7 | step | Say what would mean stopping to plan again | The risks, The signals | The triggers |
| 8 | step | Name the first step of the first milestone that can be done today | The sequence, The answers to them | The first step |

Why this models the move: a work breakdown, ordered by dependency, with a risk register. Honest reading: it has two products, the plan (steps 2 to 7 together) and the first step. A pipe has one. Step 8 does not read 6 or 7, so those two are by-products that happen to come first.

Fits a ThinkPad thread: no (the plan is spread over six answers; the last answer alone cannot stand for the passage).

---

## Recommendations and conflicts

### Merge or drop (my judgement)

- **Argue the other side (`way-other-side`) and Doubt.** Same five steps. Keep one definition. Doubt becomes "say its one claim" followed by a call to `way-other-side`, or `way-other-side` is dropped from the library and Goals offers Doubt. A call inside a ThinkPad pipe is not built, so the second is nearer.
- **Make a decision (starter) into Choose (`way-choose`).** Same move. The starter adds only the listing of options, which Open up the options does better.
- **Research and synthesize (starter): drop.** `goal-find` is the same procedure with the parts this one lacks.
- **Disambiguate options (starter): keep or fold into `goal-decide`.** It is the one place with a full scoring table. If views are built, it is the natural first use of a table view.
- **Find and read (`way-find-read`): keep, as a name only.** It has no steps of its own.
- **Write it up (`way-write`): keep in Goals, never offer in ThinkPad.** It has one transformation.
- **What I’d change (`way-change`): take it out of the three skeletons and offer it when a goal ends.** See conflict 2. This would remove `doubt · method` and `strength · method` from the three skeleton signatures, so it is a break and is not in the tables above.

### Where the rules conflict

1. **Rule 6 (one product, last) against signatures that give several names.** Goals reads results by name, so a routine can give up to seven. A pipe has one result. I put the name the routine is called for last and left the others as steps on the way. In Find the weak spots, What I’d change and Plan execution, two outputs do not depend on each other and the order between them is a choice.
2. **Rule 6 against rule 2, for the retrospective.** What I’d change is a look back, so it belongs after the product. Rule 6 puts the product last. In the three skeletons I moved it to just before the final call, which obeys rule 6 and is less true to how a retrospective works.
3. **Resolved by the rule for decisions (see the top).** The first draft gated single rows on an option. Each is now either a decision passed on (Make them fit; the aim and the question in the two skeletons) or a branch whose options all give the same named output (Make something, Find something out, Decide something, Fix a part, Look into it, Call it done). Look at it fresh lost its decision. What the engine needs is a branch from a decision's value to a routine or a step. It does not need to skip rows.
4. **Rule 3 against Goals' use of `aim · revised` and `question · revised`.** Both are now always written, the same words when they stand. Goals offers "Start a goal from this" on any value of those names, so it would have to read the decision before them and offer it only when the aim or the question moved. `claim · revised` has no such use.
5. **Rule 8 (written, or chosen from a fixed set) against picking from the person's own list.** Naming the key question, the leading option, the way to take, the questions to chase: each is a choice, and its options were written a step earlier, so they are not fixed. I made them written steps. A decision whose options come from an earlier list would fit better and is not in `steps.js`.
6. **Rule 1 (each step gives something different) against the step after a wait.** A wait gives nothing, so the next step must put the outside work into words (the tally, what happened, where the draft is). That step records and does not transform. Where I could, it reads an earlier answer (the draft described against the plan). In Write it up, Count it and Call it done it stays a record.
7. **Rule 4 (layout only where the operation needs it) against routines with many inputs.** Choose reads six names and Write it up six. Their first step is a comparison or an arrangement, so side by side is justified, but six panes do not fit a phone. Either the callers hand over less, or these steps need a view of their own (a table).
8. **The first per-step test against supplied constraints.** The limit in Shape it and the criteria in Disambiguate options come from the person, not from an earlier step. They can be answered at any time. I kept each as a supplied input placed just before the step that uses it, as rule 7 allows.
9. **The labels asked for against "every name is from the vocabulary of types".** Stated at the top. It conflicts with the current check, not between the owner's rules.
10. **"A wait is not a written step" against Revision 79's test for a pipe.** Six routines gain a wait that was hidden in a written step. That is more honest, and it means those routines no longer "produce text at every step", so ThinkPad cannot take them. Four of the 35 fit a thread: `way-question`, `way-other-side`, Make a decision, and Disambiguate options (the last by judgement).
