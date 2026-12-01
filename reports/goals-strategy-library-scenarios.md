# Goals: what the strategy library is missing, found by running pursuits through it

**Date:** 2026-12-01. **Status:** findings and proposals. Nothing here is decided or built unless it says so.
**Asked by Miguel:** run several pursuits through the library, see what people would ask at each point, and check how far the library connects one strategy to the next, so that it becomes a rich set of strategies a person can take and tune. Every operation is stated with what it takes in and what it gives back.
**Basis:** roadmap Revision 66 (goals nest, and each sub-goal's output feeds its parent; routines correct themselves from their answers). The 30 shipped routines and their declared signatures, read from `src/engine/libraryContent.ts`. The type vocabulary in `src/goals/vocabulary.js`.

## How to read the operations

Each operation is written like this:

> **Name** · takes *what it needs* → gives *what it hands back*

The words in italics are types from the vocabulary: *question*, *doubt*, *finding*, *next step* and so on. A word after a dot is a qualifier: *question · open* means an open question. **Exists** means the routine ships today with that signature. **Proposed** means it is new in this report.

The shape every scenario uses (Revision 66):

1. A goal has an *aim*.
2. **What's in the way?** (proposed) · takes *aim* → gives a list of things in the way, each written as a type the vocabulary already has. "I don't know what it costs" is a *question*. "I can't pick" is a *question* whose answers are *options*. "Something feels off" is a *feeling*.
3. Each thing in the way becomes a sub-goal. The routine it runs is the one that takes that type.
4. Each sub-goal's output comes back to the goal that asked. The parent's next step reads it.

So the "router" needs no new mechanism. The type of the thing in the way picks the routine, the same way fit already works (`src/goals/fit.js`).

---

## 1. What the shipped library connects today

For each type: how many shipped routines give it, and how many take it in. A type that is given and never taken is a dead end. The strategy produces it, and nothing in the library can carry the work on from there.

| Type | Given by | Taken by | Reading |
|---|---|---|---|
| question | 5 | 8 | Well connected |
| finding | 8 | 6 | Well connected |
| claim | 3 | 5 | Well connected |
| counterpoint | 5 | 5 | Well connected |
| doubt | 6 | 4 | Doubts are made more than they are dealt with. No routine exists to settle one |
| criterion | 2 | 4 | Fine |
| option | 1 | 2 | Thin: only *Open up the options* makes them |
| hypothesis | 1 | 3 | Thin: only *Guess first* makes them |
| draft, outline, source, strength, assumption | 1 to 2 | 1 to 3 | Single paths |
| **experiment result** | 1 (*Try it small*) | **0** | Dead end: you try something, and nothing reads what happened |
| **data** | 1 (*Count it*) | **0** | Dead end |
| **evidence** | 1 (*Back it up*) | **0** | Dead end: *Write it up* does not take it |
| **decision** | 1 (*Choose*) | **0** | Dead end: a choice never turns into the work it implies |
| **next step** | 3 | **0** | Dead end: the product's central promise, and nothing acts on it, splits it or checks it |
| **piece** | 2 | **0** | Dead end: *Revise a piece* is designed (`goals-design.md` §13.4) but not shipped |
| **drawing** | 1 (*Sketch to figure it out*) | **0** | Dead end |
| **feeling** | **0** | **0** | In the vocabulary, used by nothing |
| quote, picture | 0 | 0 | In the vocabulary, used by nothing |
| aim | 0 among the strategies | 2 | Only the goal's first step sets it; nothing revises it from a feeling or a doubt |

**What this means.** The library is strong on investigating (question → finding → claim → write-up) and on making (outline → draft → fixes → piece). It is weak at exactly the places where a pursuit gets stuck: acting on a next step, learning from a try, dealing with a feeling or a doubt, and turning a decision into work. Those are the lateral links between strategies, and most of them are missing.

---

## 2. Scenarios

Each table follows one pursuit. **Where** is the point in the routine. **They say** is what a person would plausibly answer there, in their words. **As a type** is how that answer is written. **Operation** is what takes it, with its signature. **Back to the parent** is what comes back up and which step of the parent reads it.

### 2.1 A personal trainer certification (an achievement with a gate set by someone else)

Aim: *Get certified as a personal trainer.*

| Where | They say | As a type | Operation | Back to the parent |
|---|---|---|---|---|
| What's in the way? | "I don't know what it entails." | question | **Map what it takes** (proposed) · takes *aim* → gives *criterion · required*, *next step*, *option*, *question*, *criterion · limit* | Requirements become gates. Choices inside it become a Decide sub-goal. Unknowns become Look into it sub-goals |
| Map what it takes | "Which certification is worth it?" | question (answered by options) | **Decide something** (exists) · takes *aim* → gives *decision*, *next step*, *question · crux* | The *decision* goes to the parent, where **Map what it takes** runs again on the chosen certification: a *decision* now has a taker |
| What's in the way? | "I don't know if I'm able to pass." | hypothesis · self | **Can I do it?** (proposed) · takes *aim* → gives *hypothesis · self*, *experiment result*, *counterpoint* (the gap). It calls *Guess first* and *Try it small* | An *experiment result* (a first practice test) and the gaps it shows |
| The gaps | "Anatomy and program design are weak." | counterpoint · big | **Practise it** (proposed) · takes *aim*, *counterpoint*, *criterion · done* → gives *experiment result* (latest score), *strength*, *counterpoint · small*. It loops, carrying the score from round to round, the way *Fix a part* carries the draft | A score that meets *criterion · done* (a passing practice score) |
| What's in the way? | "I have a bad feeling about the cost." | feeling | **Name the feeling** (proposed) · takes *feeling* → gives *doubt*, *question*, *criterion*, *aim · revised* (each a list of none or more) | Here it gives *criterion · limit* ("no more than X") back to the Decide sub-goal |
| Gates | "I need a CPR course first." | criterion · required | **Find the next step** (proposed) · takes *aim* → gives *next step* (doable in ten minutes) or *question* (what you'd need to know first) | *next step*: "Look up a CPR course this week" |
| After booking | "Now I just wait for the exam." | next step · waiting | **Wait well** (proposed) · takes *next step · waiting* → gives *next step* (what to do meanwhile), *criterion* (what brings it back) | The goal rests until the date. This is a lifecycle state and needs a CLAUDE.md answer |

**New here:** Map what it takes, Can I do it?, Practise it, Name the feeling, Find the next step, Wait well. **Used as shipped:** Decide something, Guess first, Try it small.

### 2.2 Writing and releasing a first song (making, with self-doubt)

Aim: *Write and release a song.*

| Where | They say | As a type | Operation | Back to the parent |
|---|---|---|---|---|
| What's in the way? | "I don't know where to start." | next step (unknown) | **Find the next step** (proposed) | "Hum ten seconds of a melody into my phone" |
| Get a rough one out | "It sounds amateur." | feeling | **Name the feeling** (proposed) → *counterpoint* ("the chorus repeats the verse") and *doubt* ("am I any good?") | The *counterpoint* goes to *Look at it fresh* (exists); the *doubt* goes on |
| The doubt | "Am I any good at this?" | doubt | **Settle a doubt** (proposed) · takes *doubt* → gives *finding*, *experiment result*, *doubt · kept* (kept on purpose as a stated caveat), *question* | Usually *doubt · kept* ("I'm a beginner; it's a first song"), or a test: **Ask someone** (exists) · takes *source*, *question* → gives *finding* |
| Look at it fresh | "The lyrics are flat." | counterpoint · big | **Fix a part** (exists) · takes *aim*, *draft*, *criterion · done*, *strength* → gives *draft*, *counterpoint · small* | The latest *draft* |
| Call it done | "Where do I put it out?" | question | **Look into it** (exists) · takes *question* → gives *finding*, *counterpoint*, *question · open* | *finding*: the places to release it. Then **Decide something** |
| After release | "People said the bridge drags." | finding about the *piece* | **Revise a piece** (designed, not shipped) · takes *piece*, *counterpoint*, *question · open* → gives *piece* | Version 2, a new goal that takes the first one's output |

**New here:** Settle a doubt, and Revise a piece gets shipped. Name the feeling and Find the next step again.

### 2.3 Changing careers into UX design (a decision that becomes a skill)

Aim: *Work as a UX designer within a year.*

| Where | They say | As a type | Operation | Back to the parent |
|---|---|---|---|---|
| What's in the way? | "I don't know if I'd even like the job." | hypothesis · self | **Try it on** (exists) · takes *option* → gives *finding*; then **Try it small** (exists) · takes *hypothesis* → gives *experiment result*, *finding* (a weekend redesign of one screen) | *experiment result*, which nothing takes today |
| The try | "It was fun, but slower than I thought." | experiment result | **Learn from a try** (proposed) · takes *experiment result*, *hypothesis* → gives *finding*, *doubt*, *next step* | This closes the dead end: a try feeds what comes next |
| What's in the way? | "Bootcamp, degree or teach myself?" | question → options | **Decide something** (exists) | *decision* → **Map what it takes** (proposed) on the chosen path |
| What's in the way? | "I need a portfolio." | aim (a sub-goal that makes something) | **Make something** (exists, as a sub-goal; it needs to take *aim* rather than ask for it, Revision 66) | *piece* (the portfolio) |
| What's in the way? | "My partner is worried about money." | question needing another person | **Prepare a conversation** (proposed) · takes *aim*, *feeling*, *question* → gives *criterion* (what you need from it), *next step* (how you'll open), *question · crux* | Afterwards, **Ask someone** gives the *finding* (what was agreed), which may revise *criterion · limit* |
| Months in | "I keep second-guessing whether to quit." | doubt about a *decision* | **Check the decision** (proposed) · takes *decision*, *question · crux* → gives *decision* (kept or revised), *next step* | Uses the *question · crux* that Decide something already gives and nothing reads today |

**New here:** Learn from a try, Prepare a conversation, Check the decision.

### 2.4 Conversational Spanish in six months (a skill and a habit)

Aim: *Hold a 20-minute conversation in Spanish.*

| Where | They say | As a type | Operation | Back to the parent |
|---|---|---|---|---|
| Shape it / Map what it takes | "What does 'conversational' even mean?" | question → criterion | **Find the real question** (exists) · takes *aim* → gives *question*; then the answer becomes *criterion · done* | A testable bar: "20 minutes with a tutor, no English" |
| What's in the way? | "Where am I now?" | hypothesis · self | **Can I do it?** (proposed): a ten-minute call as the test | *experiment result* (baseline) |
| Practise | "Listening is the weak part." | counterpoint · big | **Practise it** (proposed), with *Make it smaller* inside it when a gap is too big for a session | *experiment result* (the latest call), *strength* |
| Mid-way | "I keep skipping practice." | feeling | **Name the feeling** (proposed) → *aim · revised* (a smaller daily aim) or *next step* | Feeds back into Practise it's round size. This is the routine correcting itself |
| What's in the way? | "Daily practice is too big to start." | next step (too big) | **Make it smaller** (proposed) · takes a *next step*, *question* or *counterpoint* that is too big → gives a list of smaller ones of the same type | Smaller *next step*s. Today, splitting exists only inside *Fix a part* and *Look into it* |

**Note:** Mindstream records time quietly and has no streaks (Revision 47). Practise it counts rounds and scores; it does not nag or count days in a row.

### 2.5 A first half-marathon after a knee injury (body, risk and an outside expert)

Aim: *Run a half-marathon in the spring without re-injuring my knee.*

| Where | They say | As a type | Operation | Back to the parent |
|---|---|---|---|---|
| What's in the way? | "I'm scared my knee will go again." | feeling | **Name the feeling** (proposed) → *question* ("what load can it take?"), *criterion* ("no pain above 3 out of 10") | The *criterion* becomes the Practise it bar |
| The question | "What can my knee take?" | question needing an expert | **Ask someone** (exists) · takes *source*, *question* → gives *finding* (the physio's limits) | *criterion · limit* |
| Training | "Week 3 hurt." | experiment result | **Learn from a try** (proposed) → *finding*, *next step* (lighter week) | Adjusts the next Practise it round |
| Race choice | "Which race?" | option | **Choose** (exists) · takes *option*, *criterion*, *finding*, *counterpoint*, *doubt*, *assumption* → gives *decision*, *next step* | *decision*, with a date |
| Before the date | "Registration closes in two weeks." | next step · waiting (a deadline) | **Wait well** (proposed) | A rest with a date. It must stay words, never a countdown (Revision 47) |

### 2.6 Selling prints online (several kinds of goal at once)

Aim: *Sell my first ten prints.*

| Where | They say | As a type | Operation | Back to the parent |
|---|---|---|---|---|
| What's in the way? | "I don't know what it entails: printing, shop, shipping, tax." | question | **Map what it takes** (proposed) | 4 sub-goals: 2 *option* (printer, shop), 1 *question* (tax), 1 *aim* (make the shop page) |
| Pricing | "Would anyone pay $40?" | hypothesis | **Try it small** (exists) → **Learn from a try** (proposed) | *finding* about price |
| Demand | "How many people even buy prints like these?" | question | **Count it** (exists) · takes *question* → gives *data*, *finding* | *data*, which no routine reads today. **Put findings together** (exists) should take *data* and *experiment result* too |
| Shop page | — | aim | **Make something** (exists, as a sub-goal) | *piece* |
| What's in the way? | "I hate selling myself." | feeling | **Name the feeling** (proposed) → *criterion* ("let the work speak; no hard sell") | A *criterion* the shop page is judged by |

### 2.7 A hard conversation about a parent's care (people and feelings, no artifact)

Aim: *Agree with my sibling on how we'll care for Mum.*

| Where | They say | As a type | Operation | Back to the parent |
|---|---|---|---|---|
| What's in the way? | "I'm angry they never help." | feeling | **Name the feeling** (proposed) → *criterion* (what fairness looks like), *question* | The *criterion* is carried into the conversation |
| What's in the way? | "What are the options, really?" | question → options | **Open up the options** (exists) · takes *question* → gives *option*, *criterion* | *option* |
| Before talking | "How do I bring it up?" | question needing another person | **Prepare a conversation** (proposed) | *next step* (the opening), *question · crux* |
| After talking | "We agreed on two of three things." | finding | **Put findings together** (exists) · takes *finding*, *doubt* → gives *finding*, *counterpoint*, *question · open* | *question · open* (the third thing) |
| The output | — | decision | **Check the decision** (proposed), later | *decision* kept or revised |

This pursuit has no *piece* at all. The goal's output is a *decision* and *next step*s. That is a reason the top goal's output type must be free, not fixed by kind.

### 2.8 Why do I sleep badly? (investigating yourself)

Aim: *Find out why I wake up at 4am.*

| Where | They say | As a type | Operation | Back to the parent |
|---|---|---|---|---|
| Guess first | "Probably caffeine, or stress." | hypothesis | **Guess first** (exists) · takes *question* → gives *hypothesis*, *question · crux* | Two *hypothesis* items |
| For each hypothesis | "Cut coffee after noon for a week." | hypothesis | **Try it small** (exists) | *experiment result* |
| Results | "Some nights better, not all." | experiment result, data | **Learn from a try** (proposed), and **Put findings together** taking *data* (a change) | *finding*, *doubt* |
| What's in the way? | "I don't trust my own log." | doubt | **Settle a doubt** (proposed) → *doubt · kept*, or a better test | A stated caveat on the finding |
| Say it plainly | — | claim | **Say it plainly** (exists) | *claim* ("caffeine explains about half") |

### 2.9 Moving to another city (many dependencies, a lot of waiting)

Aim: *Live in Lisbon by September.*

| Where | They say | As a type | Operation | Back to the parent |
|---|---|---|---|---|
| What's in the way? | "Visa, job, flat, the cat." | aim, several | **Map what it takes** (proposed) | Sub-goals in order: visa before flat (this, then that), and the cat alongside the others (any order) |
| Visa | "Waiting on the consulate." | next step · waiting | **Wait well** (proposed) | *next step* meanwhile ("shortlist neighbourhoods") |
| What's in the way? | "I'm overwhelmed." | feeling | **Name the feeling** (proposed) → **Find the next step** (proposed) | One ten-minute *next step* |
| Flat | "Which of these three?" | option | **Choose** (exists) | *decision* |
| Afterwards | "I'd do the visa first next time." | doubt · method | **What would you change?** (exists) | Changes *Map what it takes* for the next move. This is the routine correcting itself |

---

## 3. The obstacles, generalised

The same few answers to "What's in the way?" came up across all nine pursuits. Each one is already a type, or a type with a qualifier, so a person chooses it rather than names it.

| They say (in some form) | As a type | Operation that takes it | Seen in |
|---|---|---|---|
| "I don't know what it entails." | question (about scope) | **Map what it takes** (proposed) | 2.1, 2.6, 2.9 |
| "I don't know [a fact]." | question | **Look into it** (exists) | all |
| "I can't choose." | question → option | **Decide something** (exists), **Choose** (exists) | 2.1, 2.3, 2.5, 2.9 |
| "I don't know what to do next." / "Where do I start?" | next step (unknown) | **Find the next step** (proposed) | 2.1, 2.2, 2.9 |
| "It's too big." | next step / question / counterpoint (too big) | **Make it smaller** (proposed) | 2.4, 2.9 |
| "I have a bad feeling." / "I'm scared." / "I'm overwhelmed." / "I keep putting it off." | feeling | **Name the feeling** (proposed) | 2.1, 2.2, 2.4, 2.5, 2.6, 2.7, 2.9 |
| "Am I any good?" / "What if I'm wrong?" | doubt | **Settle a doubt** (proposed) | 2.2, 2.8 |
| "I don't know if I can." | hypothesis · self | **Can I do it?** (proposed) | 2.1, 2.3, 2.4 |
| "I'm not good enough yet." | counterpoint (a gap in skill) | **Practise it** (proposed) | 2.1, 2.4, 2.5 |
| "I tried it; now what?" | experiment result, data | **Learn from a try** (proposed) | 2.3, 2.5, 2.6, 2.8 |
| "I need someone else's yes." | question (for a person) | **Prepare a conversation** (proposed), then **Ask someone** (exists) | 2.3, 2.7 |
| "I'm waiting on something." | next step · waiting | **Wait well** (proposed), plus a resting state for the goal | 2.1, 2.5, 2.9 |
| "I keep second-guessing it." | decision, question · crux | **Check the decision** (proposed) | 2.3, 2.7 |

**The most frequent obstacle has no routine at all: the *feeling* (7 of 9 pursuits).** It is also the one most likely to stop someone, and it is the gateway to the others: named, a feeling turns into a doubt, a question, a requirement or a smaller aim.

---

## 4. Proposed operations, with inputs and outputs

All proposed. They follow the shipped routines' rules: short, every output read by a later step, no branching (a list of none or more stands in for "if"), and never suggesting the answer.

| Operation | Takes | Gives | Steps, in short | Calls |
|---|---|---|---|---|
| **What's in the way?** | *aim* | each thing in the way as a list of its type: *question*, *option*, *feeling*, *doubt*, *hypothesis · self*, *counterpoint · big*, *next step · waiting* | List everything, unsorted → for each, which is it closest to (chosen from plain phrases) → for each list, run the routine that takes that type | The routines below, through For each |
| **Find the next step** | *aim* | *next step*, or *question* | What could you do in ten minutes? → If nothing: what would you need to know first? | — |
| **Make it smaller** | *next step*, *question* or *counterpoint* that is too big | a list of the same type, smaller | Could you do it in one sitting? → If not, the smaller pieces, in order → each one a sitting? | Itself |
| **Map what it takes** | *aim* | *criterion · required*, *next step*, *option*, *question*, *criterion · limit* | What must be true before you're there, and who decides? → What will it cost in money and time? → Which choices are inside it? → What don't you know? → What can you do first? | — |
| **Name the feeling** | *feeling* | *doubt*, *question*, *criterion*, *aim · revised* (each none or more) | Say the feeling in a word → What is it about? → Is it about the thing or about you? → What would make it smaller: something to find out, a rule to keep, a smaller aim? | — |
| **Settle a doubt** | *doubt* | *finding*, *experiment result*, *doubt · kept*, *question* | What would show it's right or wrong? → What's the cheapest way to check? → Or keep it, and say so | Try it small, Ask someone |
| **Can I do it?** | *aim* | *hypothesis · self*, *experiment result*, *counterpoint* | Guess how you'd do now → the smallest real test → where it fell short | Guess first, Try it small |
| **Practise it** | *aim* (the skill), *counterpoint* (the gaps), *criterion · done* | *experiment result* (latest), *strength*, *counterpoint · small* | For each gap, in order, carrying the latest result: one session aimed at it → test again → what improved, what's left | Make it smaller, Learn from a try, itself |
| **Learn from a try** | *experiment result*, *hypothesis* | *finding*, *doubt*, *next step* | What did you expect? → What happened? → What does that change? → What's the next try, if any? | — |
| **Prepare a conversation** | *aim*, *feeling*, *question* | *criterion*, *next step*, *question · crux* | What do you need from it? → What might they need? → How will you open? → What would make you stop and rethink? | Name the feeling |
| **Check the decision** | *decision*, *question · crux* | *decision*, *next step* | Has what would make you come back happened? → If so, run Choose again with what's new → if not, keep it and name the next step | Choose |
| **Revise a piece** (designed in `goals-design.md` §13.4) | *piece*, *counterpoint*, *question · open* | *piece* | The next version, from what you learned | Fix a part |
| **Wait well** | *next step · waiting* | *next step*, *criterion* | What are you waiting on, and until when? → What can you do meanwhile? → What brings this back? | Find the next step |

## 5. Changes to shipped routines, to close the dead ends

| Dead end | Change | Kind |
|---|---|---|
| *experiment result*, *data* | **Put findings together** also takes *experiment result* and *data*; **Learn from a try** takes *experiment result* | Edit an existing routine's signature, plus a new routine |
| *evidence* | **Write it up** and **Say it plainly** also take *evidence* | Edit a signature |
| *decision* | **Map what it takes** and **Check the decision** take it | New routines |
| *next step* | **Make it smaller** and **Wait well** take it. In a nested goal, a *next step* given to the parent is the parent's to do: its "Do it" is an action step (which Focus already supports) | New routines, plus what an action step is in Goals (to decide) |
| *piece* | Ship **Revise a piece** | New routine, already designed |
| *drawing* | **Get a rough one out** also takes *drawing* | Edit a signature |
| *feeling* | **Name the feeling** | New routine |
| *question · crux* (given by Decide something and Guess first, read only by Write it up) | **Check the decision** takes it | New routine |
| *quote*, *picture* | No routine needs them yet. Keep them, or drop them until one does | To decide |

## 6. Vocabulary

No new types are needed. Three new qualifiers are:

- ***criterion · required***: a bar someone else sets (an exam, a visa rule), met rather than chosen.
- ***hypothesis · self***: a guess about your own ability.
- ***next step · waiting***: a step that waits on someone or something outside you.

*doubt · kept* reuses the existing qualifier *kept*.

## 7. How the library corrects itself (Revision 66's "same inputs")

The scenarios suggest a concrete reading of "the inputs given to it change its structure for the same routine from then on, given the same inputs". It is proposed, and it is Miguel's to confirm.

- **The same input means the same type at the same step.** Matching by words would need judgement the app doesn't have (no AI in this horizon), while matching by type is how the rest of Goals already works.
- **First time:** at "What's in the way?", a *feeling* is answered with *Name the feeling*. That pairing is remembered for this routine and offered first next time.
- **When it recurs:** if the same type turns up at the same step in two goals that use this routine, the app offers to make its routine a fixed step there ("You've named a feeling here twice. Make it part of how this goes?"), with Undo. Example: if every achievement starts with "I don't know what it entails", *Map what it takes* becomes the routine's first step, and later goals skip asking.
- **When something is swapped:** if the person clears a type with a different routine, or writes their own, theirs becomes the first offer for that type in this routine.
- **When it ends:** *What would you change?* (exists) still does the deliberate changes (2.9).

That way the routine gets shorter for the pursuits a person repeats, and stays open for ones it hasn't seen.

## 8. What this does not settle

1. **The words.** "What's in the way?", and the names of the new operations.
2. **Whether a change from §7 is offered (with Undo) or applied silently.** "Offered" fits the existing rule that every change is shown before it is applied.
3. **What a *next step* means inside Goals:** words to keep, or an action step that is ticked off, as in Focus.
4. **A resting state for a waiting goal** (Wait well), and its lifecycle answers under `CLAUDE.md`.
5. **Order among sub-goals.** "Visa before flat" (2.9) needs "this, then that" between sibling sub-goals. Today the skeletons have For each (any order) and sequences of steps, but not an order the person sets among the things in the way.
6. **ThinkPad's moves.** *Name the feeling* and *Settle a doubt* overlap ThinkPad's Doubt move. The alignment question is already open (`goals-starter-library.md` §8).
7. **The research basis.** These operations come from walking through scenarios, not from studies. The starter library's research reports (`reports/goals-starters-research-*.md`) should be checked for support for, or against, *Name the feeling*, *Practise it* and *Wait well* before they ship.
