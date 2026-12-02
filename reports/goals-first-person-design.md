# Goals in the first person: a design

**Date:** 2026-12-02. **For:** Miguel. **Status: proposed.** Nothing here is decided except the quoted decision (roadmap Revision 74). No code was changed.

**The decision this designs for (Miguel):** "the prompts need to be worded from the first person. The app isn't guiding you in the sense that it's supposed to prescribe how to think, but it's supposed to nudge the reader in terms of themselves on how what their intuition is telling them. So think of it, I want to make towards this end, and I believe, and then the app can surface routines or strategies that resolve the routine's input at that moment, if that makes sense. Make it approachable."

---

## Summary (read this on a phone)

**The recommendation.**

1. Every step becomes the start of a sentence in the person's own voice, and the box finishes it: "I want to end up with…", "It's for…", "I'd change my mind if…". No step asks a question and no step says "you".
2. Hints stop being instructions. A hint is a permission ("Empty if it's still this") or a second, gentler start ("I'd be wrong if…"). The app's own voice is kept for buttons and navigation only, and it never says "I".
3. Under every box there is one quiet line in the person's voice, **I'm not sure yet**. It takes the place of "Work this out as its own goal". Tapping it opens **Right now…**, which is "What's in the way right now?" asked at that step.
4. That sheet lists, first, the ways of working that give what this step needs (chosen by the existing fit rule), each under a line the person would say ("I don't even know what I'm asking"); then the three general answers. Whatever is chosen runs as a small goal that is part of the step, and what it gives comes back into the step's box, to keep or change. This reuses what Revision 70 built, so nothing new can be started without an ending.
5. Start a goal drops from six screens to two: "I want to end up with…" and "Right now…". "Done enough" and "how much time" are asked where they are used; the plan is behind a tap.
6. A person's existing copies of the routines keep their old words unless they accept a one-time offer to reword the steps they have not changed.

**Three before and after examples.**

| Now | Proposed | The box |
|---|---|---|
| What do you want to end up with? Say it in a sentence. | **I want to end up with…** | No label. One answer. |
| Imagine "a song for my sister" is finished and it didn't work out. What went wrong? One per line. *Put in the part you're least sure about.* | **It's later. "A song for my sister" is finished and it didn't work out, because…** *Including the part I'm least sure about.* | "One per line" |
| What would you have to see to change your mind? *And how sure are you now: a hunch, leaning, pretty sure, near certain?* | **I'd change my mind if I saw…** *Right now it's a hunch, I'm leaning, pretty sure, or near certain.* | No label. One answer. |

**What I rejected.** Strategies always on show as chips under the box (clutter, and it reads as the app telling you what to do). The app offering help when the box has been empty for a while (it presumes you are stuck, it moves the screen under your thumb, and an empty box is often a real answer).

---

## Contents

1. What I read, and what the research does and does not support
2. The voice
3. Before and after
4. Surfacing strategies at a step
5. "What's in the way right now?" in this voice
6. Approachability: the first screen
7. What it costs
8. Open questions for Miguel

---

## 1. What I read, and what the research supports

**Read:** `CLAUDE.md`, the rules digest, roadmap Revisions 62 to 74, `src/engine/libraryContent.ts` (all 30 routines), `src/goals/` (`phrases.js`, `vocabulary.js`, `fit.js`, `earlier.js`, `starters.js`, `goalView.js`, `goalModel.js`, `change.js`, `GoalsPage.vue`), the tests and `e2e/leave-halfway.cjs` for wording they assert, the strategy catalogue and the parts of appendix D with the prompts for "What's in the way?", the four research reports, the persona simulation and the implementation review.

**Not done:** I did not run the app. The current screens are described from `GoalsPage.vue` and `goalView.js`. Two small scripts over the library (kept outside the repo) gave the counts in §4.

### 1.1 What the research reports say about first-person wording

Very little, and I want that to be plain.

- **Nothing in the four reports compares a first-person prompt with a second-person one**, studies sentence completion as an interface, or mentions self-distancing research. The reports also say of themselves that they rest on search summaries.
- **Sentence frames turn up four times as an established device**, each for one specific job:
  - Booth, Colomb and Williams' fill-in sentence, "I am studying ___ because I want to find out ___ in order to help my reader understand ___" (inquiry report §1). The shipped hint "I want to find out ___ so that ___" comes from it. The persona simulation lists it among the prompts that "changed how they thought" (simulated people, not users).
  - Graff and Birkenstein's *They Say / I Say* templates for voicing a skeptic (argument report §3).
  - The Strategyzer test card's "we are right if…" (inquiry report §7).
  - Implementation intentions, "when X, I will do Y" (refining report §3.2, with a meta-analysis reported from search summaries). This is evidence for one first-person plan format, not for first-person prompts in general.
- **Two things in the reports point the other way, toward distance**, for steps where a person judges their own work or choice: WRAP's "attain distance before deciding" (argument report §6) and "come back to it like a stranger" (making report §4).

### 1.2 From general knowledge (not in the repo, not checked here)

- Research on self-distancing (Kross and Ayduk; Grossmann and Kross on "Solomon's paradox") reports that people reason more wisely about their own problems from a step back. That is a caution against putting *every* step inside the person's immediate point of view.
- Motivational interviewing holds that people are moved more by reasons they hear themselves say than by reasons put to them. That supports the decision.
- Sentence-completion exercises are common in coaching and therapy. That is support, and it is also where the "worksheet" smell comes from.
- Interface writing convention: "my" where the person is speaking, "your" where the product is speaking, and never both for the same thing.

### 1.3 What I take from it

First person is the **grammar** of a step, not its **point of view**. A step that needs distance keeps it inside the sentence: "It's months from now and…", "Coming back to it like a stranger…", "To a friend about to do this, I'd say…". Three shipped steps already work this way and keep their device.

### 1.4 How the current prompts landed (persona simulation, implementation review)

- The content of the questions was the strongest thing in Goals ("Rough is the point", "compare it to nothing, not to perfect", "an ordinary week"). **Every rewrite below keeps that content word for word where it can.**
- Labels leaked inner names ("Starts from: your aim" inside a fix). A stem that reads the earlier answer back in its own sentence removes the need for those labels.
- The review found the wizard's "Have you done something like this before?" promising a difference that was not there. §6 moves it out of the first run.
- I found one more thing while reading: the wizard's "done enough" and "how much time" answers are read only by Make something (in Shape it and Get a rough one out). In Find something out and Decide something no step reads them.

---

## 2. The voice (proposed rules)

### 2.1 Two voices, kept apart by where they sit

| Where | Whose voice | Looks like |
|---|---|---|
| Inside the step card: the words to finish, the hint, earlier answers read back, "I'm not sure yet" | **The person's.** "I", "my". Never "you". | "It's done enough when…" |
| Everything else: Back, Next, Start, Set aside, Remove, Undo, the path, counts, notices, the ⋯ menu, the plan's structure | **The app's.** Plain verbs and nouns, **no pronoun at all** where one can be avoided. Never "I". Never a question. | "Set aside", "The whole plan", "Written so far" |

Why the app keeps a voice at all: buttons like Set aside and Undo are things done to the app, not thoughts. If they said "I" too, the person could not tell their own sentence from a control. And if the app ever said "I" ("I'll keep this for you"), "I" would mean two people on one screen.

### 2.2 The three shapes a step can take

1. **A stem** (the default for one answer). The start of a sentence, ending in "…". The box finishes it. *"I'd come back and change it if…"*
2. **A heading** (the default for a list). A first-person noun phrase with no "…"; each line in the box is one item. *"What I'm taking for granted"*. A list may use a stem instead when every line is naturally the same sentence: *"I could…"*, *"Next time I'd…"*.
3. **A wait.** What I am doing or waiting for, away from the app, in the present tense. *"I'm leaving it for a night, to come back to it like a stranger."*

### 2.3 Rules for rewording

1. **A sentence to finish, not a question.** No question mark in a shipped step. No "you" or "your", except inside quotation marks where the person is speaking to someone else ("Tell me about the last time you…").
2. **Short.** At most about eight of the app's words before the person's begin (an earlier answer read back does not count). Contractions. If I would not say it out loud to myself, it is wrong.
3. **The stem carries no opinion.** No "should", "must" or "best" in a stem. The method's advice, where it is worth keeping, goes in the hint.
4. **A stem must be finishable truthfully by anyone**, including someone whose answer is "nothing", "no" or the opposite. Where "nothing" is a real answer, the hint says "Empty if…".
5. **Match the verb to how sure the thing is.** A guess is "My guess is…" or "I expect…". "I believe…" is kept for the one place a person states what they now hold true, after looking (Say it plainly). An option is "I could…", never "I will…".
6. **Never name a feeling the person has not typed.** Risks are events, not emotions: "it didn't work out, because…", not "I'm afraid that…". "Does it still worry you?" becomes the earlier answer read back, with no feeling attached.
7. **Do not force an "I" into every line.** "What happened, in plain numbers or words…" is already the person's voice. A page where every line starts with "I" reads like a pledge.
8. **Distance stays inside the sentence** where the step is about judging (§1.3).
9. **One thing per step still holds** (Revision 64). Rewording does not merge or split steps. Where a current hint smuggles a second question, the rewrite marks it; splitting it is separate work.

### 2.4 The parts of a step

| Part | Rule | Example |
|---|---|---|
| **Earlier answers read back** | In the stem, in quotation marks, as now. A list is named in the stem and shown as a list under it (Revision 64), with a first-person label. | *"A song for my sister" is for…* · label over a list: "My options" |
| **Phrases for a value not given yet** | "your" becomes "my", "you" becomes "I" (`phrases.js`): "my question", "what I found", "my early worries". | *I'd stop believing "my claim" if…* |
| **Hint** (at most one line) | A permission, a second stem, or a list of things to look at. Never an instruction. | "Empty if one sitting will do." · "I'd be wrong if…" · "Who made it and who paid for it; where they got it." |
| **Box label** | None for one answer (the stem is its label, and its accessible name). "One per line" for a list. | |
| **Placeholder** | Usually none: an empty box under a stem explains itself. Where the *shape* of an answer is unclear, a placeholder shows a shape, never a candidate answer for this goal. | "two evenings" under "I'll give it…" |
| **A way of working's one-line description** | What I'd have afterwards, or what I do, in the first person. No imperative. Its **name** stays as it is (see §8, question 6). | Guess first: "What I expect before I look, and what would change my mind." |
| **Primary button** | The app's voice, unchanged: Next, Finish, Start. | |
| **A button that states the person's position** | First person. | "I'm not sure yet" · "I'm back" (ends a wait; replaces "It's happened") |
| **Record of what was written** | The stem as a small line, the answer under it. Read top to bottom it is the person's own account. | *I want to end up with* / A song for my sister |

### 2.5 The failure modes, and what guards against each

| Failure | What it sounds like | The guard |
|---|---|---|
| **Stilted** | "I am of the view that the audience is…" | Rule 2: eight words, contractions, the say-it-aloud test. Rule 7: no forced "I". |
| **Childish** | "My big dream is…", "I feel happy when…" | Adult plain verbs (want, expect, could, found, need). No exclamation marks. No stem about feelings unless the step is about one. |
| **A therapy worksheet** | A column of blanks; "I am capable of…" | One stem in view at a time, or a short form. No affirmations: a stem never says anything about the person's worth or ability. No underscores. |
| **Leading** | "The best option is…", "I'm worried that…" | Rules 3, 4 and 5: no opinion in the stem, an honest empty, the verb matched to certainty. |
| **Presumptuous about feelings** | "Does it still worry you?", "I'm scared that…" | Rule 6. |
| **Putting words in my mouth** | A long stem that is really the app's advice: "I should start with the riskiest part because…" | Rule 3 and the eight-word limit. And the person can always reword any step (Change how this goes › Say it differently), which stays. |
| **A form** | "Audience:" | A stem is a spoken sentence, never a field name with a colon. |

A check that can be automated (for `src/goals/starters.test.js`, beside the existing "speaks plainly" test): no shipped step, hint or description contains "you" or "your" outside quotation marks; no step ends in "?"; every one-answer step ends in "…".

---

## 3. Before and after

The current words are copied from `src/engine/libraryContent.ts` and `GoalsPage.vue`. `{aim}` and the like mark where an earlier answer is read back; on screen the person sees their own words in quotation marks. Hints are in *italics*.

### 3.1 Start a goal (every screen)

| # | Now | Proposed | The box |
|---|---|---|---|
| Title | Start a goal · "1 of 6" | Start a goal · "1 of 2" | |
| 1 | **What do you want to end up with?** Box label: "In a sentence" | **I want to end up with…** | No label, no placeholder. Cursor ready. Next. |
| 2 | **What's in the way right now?** · *I don't know enough yet* — Finding something out: what it takes, what's true, what's possible · *I have to choose* — Deciding something: options to weigh, one to pick · *I know what I want; I need to make it happen* — Making something: a thing, a plan, a skill, an event | **Right now…** · *I don't know enough yet* — First I'll find out. · *I have to choose* — First I'll decide. · *I need to make it happen* — I'll start with a rough version. | Three choices. Choosing one selects it; **Start** is the button (the last screen does not move on by itself, so a mis-tap starts nothing). |
| 3 | **How will you know it's done enough?** Label: "One or two things it has to do (you can skip this)" | *Leaves the wizard.* Asked in Shape it, where it is used: **It's done enough when…** *One or two things it has to do.* | |
| 4 | **How much time or effort will you give it?** Label: "For example: two evenings (you can skip this)" | *Leaves the wizard.* Asked in Shape it: **I'll give it…** *And what I'll use, and won't.* | Placeholder: "two evenings" |
| 5 | **Have you done something like this before?** · Start from how I did "…" · Start the usual way | Shown only when an earlier goal of that kind exists, as now. **I'll go about it…** · *the way I did "…"* · *the usual way* | Two or more choices. |
| 6 | **Here's how it will go.** (the plan) · "You can change how it goes as you work." / "This is your own way of doing it, with whatever you've changed." | *Leaves the wizard.* The plan is already on the goal's page behind **The whole plan**. | |
| Buttons | Cancel · Back · Next · Skip · Start | Unchanged (the app's voice). | |

### 3.2 Make something, top level

| # | Now | Proposed | The box |
|---|---|---|---|
| 1 | What do you want to end up with? Say it in a sentence. | **I want to end up with…** | (Given by Start a goal.) |
| 2 | **Shape it** — Who it's for, what you're borrowing from, the big parts, your limits, and what "done enough" means. | **Shape it** — Who it's for, what I'm borrowing from, the big parts, my limits, and what "done enough" means. | |
| 3 | Imagine {aim} is finished and it didn't work out. What went wrong? One per line. *Put in the part you're least sure about.* | **It's later. {aim} is finished and it didn't work out, because…** *Including the part I'm least sure about.* | "One per line" |
| 4 | **Get a rough one out** — The roughest whole version, start to finish, in a time you can manage. | **Get a rough one out** — The roughest whole version, start to finish, in a time I can manage. | |
| 5 | **Look at it fresh** — What's working first, then where it falls short, big things apart from small. | Unchanged (it has no "you"). | |
| 6 | For each of the big problems: Fix a part | Unchanged (the plan's structure is the app's voice). | |
| 7 | Is this still what you want to make? If not, what would you make instead? *Leave it empty if it is. Something else can be a goal of its own.* | **What I'd rather make now is…** *Empty if it's still {aim}. Something else can be a goal of its own.* | No label. May be empty. |
| 8 | **Call it done** — Judged against what you said "done enough" means, and compared to nothing, not to perfect. | **Call it done** — Judged against what I said "done enough" means, and compared to nothing, not to perfect. | |
| 9 | **What would you change?** — How you went about it: what to keep doing, and what to do differently. | **What I'd change** — How I went about it: what to keep doing, and what to do differently. | |

### 3.3 Shape it (whole)

| # | Now | Proposed | The box |
|---|---|---|---|
| 1 (form) | Who is {aim} for? | **{aim} is for…** | No label. |
| 2 (form) | What are two or three things you've seen, heard or used that have something you want? One per line. *Say what it is about each.* | **Things I've seen, heard or used that have something I want** *Two or three, with what it is about each.* | "One per line" |
| 3 | With {example} in mind, what are the three to five big parts, in order? One per line. *It's a guess you can change.* | **With {example} in mind, the big parts are, in order…** *Three to five. It's a guess I can change.* (The examples show as a list under it, labelled "My examples".) | "One per line" |
| 4 | How much time or effort will you give it? *And what you'll use, and won't.* | **I'll give it…** *And what I'll use, and won't.* | Placeholder: "two evenings" |
| 5 | How will you know it's done enough? *One or two things it has to do.* | **It's done enough when…** *One or two things it has to do.* | No label. |

### 3.4 Find something out, top level

| # | Now | Proposed | The box |
|---|---|---|---|
| 1 | What do you want to find out? Say it in a sentence. | **I want to find out…** | (Given by Start a goal.) |
| 2 | **Find the real question** — Many questions first, then the one worth answering. | Unchanged. | |
| 3 | **Guess first** — Say what you expect before you look, and what would change your mind. | **Guess first** — What I expect before I look, and what would change my mind. | |
| 4 | Imagine your answer to {question} turns out wrong a year from now. Why? | **It's a year from now and my answer to {question} turned out wrong, because…** | No label. |
| 5 | What smaller questions do you need to look into? One per line. *Or just your question itself, if one look will do.* | **To answer it, I need to look into…** *Or just the question itself, if one look will do.* | "One per line" |
| 6 | For each of the smaller questions: Look into it | Unchanged. | |
| 7 | **Make them fit** — Results that disagree: reconcile them, look further, or keep both and say so. | Unchanged. | |
| 8 | **Say it plainly** — One sentence a friend would get, how sure you are, and where it stops. | **Say it plainly** — One sentence a friend would get, how sure I am, and where it stops. | |
| 9 | Is {question} still the right question? If not, what would you ask instead? *Leave it empty if it is. Another question can be a goal of its own.* | **The question I'd ask now is…** *Empty if it's still {question}. Another question can be a goal of its own.* | No label. May be empty. |
| 10 | Which of {question · open} will you chase now? One per line. *Within your limits. The rest stay open in the write-up.* | **Of {question · open}, the ones I'll chase now** *Within my limits. The rest stay open in the write-up.* (The open questions show as a list.) | "One per line" |
| 11 | For each of the questions you'll chase: Look into it | For each of the questions to chase: Look into it | |
| 12 | **Write it up** — What you'd say, what backs it, the other side, and what's still open. | **Write it up** — What I'd say, what backs it, the other side, and what's still open. | |
| 13 | **What would you change?** | **What I'd change** (as in 3.2) | |

### 3.5 Decide something, top level

| # | Now | Proposed | The box |
|---|---|---|---|
| 1 | What do you need to decide? Say it in a sentence. | **I need to decide…** | (Given by Start a goal.) |
| 2 | What are you really deciding about {aim}? *And why does it matter to you?* | **What I'm really deciding is…** *And why it matters to me.* | No label. |
| 3 | **Open up the options** — What you're really after, then every way to go, including none. | **Open up the options** — What I'm really after, then every way to go, including none. | |
| 4 | For each of the option: Try it on (as built; the singular is a known slip, Revision 66) | For each of my options: Try it on | |
| 5 | Where does each of {option} really lose, on what matters most? One per line. *One option and its weak spot per line.* | **Where each one loses, on what matters most to me** *One option and its weak spot per line.* (Options shown as a list, "My options".) | "One per line" |
| 6 | Which of {option} would be hard to undo? One per line, or leave it empty. | **The ones I couldn't easily undo** *Empty if none.* | "One per line" |
| 7 | For each of the options that are hard to undo: Find the weak spots | Unchanged. | |
| 8 | **Choose** — What matters first, then your call, its reason, and the next thing to do. | **Choose** — What matters first, then my call, its reason, and the next thing to do. | |
| 9 | What would make you come back and change {decision}? | **I'd come back and change {decision} if…** | No label. |
| 10 | **What would you change?** | **What I'd change** | |

### 3.6 Fix a part (whole)

Description, unchanged: "One problem fixed; a big one split into smaller fixes first."

| # | Now | Proposed | The box |
|---|---|---|---|
| 1 | Is fixing {aim} more than one sitting's work? If so, what are the smaller fixes? One per line. *Leave it empty if one sitting will do.* | **To fix {aim}, the smaller fixes I'd make first** *Empty if one sitting will do.* (Here {aim} reads as the problem itself: "the intro drags".) | "One per line". May be empty. |
| 2 | For each of the smaller fixes: Fix a part | Unchanged. | |
| 3 | **Make it better** — One problem: a few ways to deal with it, one chosen and made. | Unchanged. | |

### 3.7 Twelve hard cases

Chosen because the plain rule ("turn the question into a stem") does not settle them.

| # | Why it is hard | Now | Proposed | The box |
|---|---|---|---|---|
| 1 | **The step already holds a first-person frame, with two blanks.** (Find the real question, step 2) | Which of {question · sub} matters most? *Turn it into a how or a why if you can, and finish it: "I want to find out ___ so that ___." If you couldn't start on it this week, make it smaller.* | **I want to find out…** *…so that… A how or a why if it can be; small enough to start on this week.* (The questions show as a list, "My questions".) | No label. |
| 2 | **A list whose first line is different from the rest; a hint that is a second question.** (Guess first, a form) | Before you look anything up, what do you expect to find about {question}? *Add anything else that could be true instead, one per line.* · What would you have to see to change your mind? *And how sure are you now: a hunch, leaning, pretty sure, near certain?* | **Before I look anything up, my guess about {question} is…** *Then anything else that could be true instead, one per line.* · **I'd change my mind if I saw…** *Right now it's a hunch, I'm leaning, pretty sure, or near certain.* (How sure is a second answer in a hint: a candidate for its own box under Revision 64. Not changed here.) | "One per line" · no label |
| 3 | **The words are someone else's; and "What makes you doubt it?" presumes a doubt.** (Read it, a form) | What's the main point of {source}, in one line? · Their exact words on that point? *With where they are: a page, a time, a link.* · What makes you doubt it? *Who made it, and who paid for it? Where did they get it? Does anyone independent say the same, or the opposite?* | **The main point of {source}, in one line…** · **In their exact words…** *And where: a page, a time, a link.* · **What gives me pause about it is…** *Who made it and who paid for it; where they got it; whether anyone independent says the same, or the opposite. Empty if nothing.* | No labels. |
| 4 | **"You" belongs in it: the person is speaking to someone else.** (Ask someone) | What did {source} actually do or see, about {question}? *Ask about something that happened: "Tell me about the last time you…", not "Would you…?"* | **What {source} actually did or saw, about {question}…** *From something that happened ("Tell me about the last time you…"), not "Would you…?"* | No label. |
| 5 | **A wait in the middle, and a hint that is a second stem.** (Try it small) | What's the smallest, quickest way to check {hypothesis · this}? *Say first what result would mean you were wrong.* · (wait) Run it: {next step}. · What happened, in plain numbers or words? · What does {experiment result} change? *Was it what you expected?* | **The smallest, quickest way I could check {hypothesis · this} is…** *I'd be wrong if…* · (wait) **I'm away checking: {next step}.** Button: I'm back · **What happened, in plain numbers or words…** · **Knowing that, what changes is…** *Whether it was what I expected.* | No labels. |
| 6 | **Distance is the method.** (Look at it fresh) | (wait) A night away from {draft}, so you come back to it like a stranger. · Without fixing anything, what's working? One per line. *What would you hate to lose?* · Where does it fall short as a whole, against {criterion · done}? One per line. *What it's for, the order, something missing, and your early worries: {doubt · early}.* · And what small things would you change? One per line. | (wait) **I'm leaving {draft} for a night, to come back to it like a stranger.** · **What's working, before I fix anything** *What I'd hate to lose.* · **Where it falls short as a whole, against {criterion · done}** *What it's for, the order, something missing, and my early worries: {doubt · early}.* · **Small things I'd change** | "One per line" on each list |
| 7 | **An instruction, an action away from the app, and an answer, all in one step.** (Make it better, step 2) | Pick one of {option} and make the change. Where is the new version, or what changed? *Keep {strength}. A link or a few words.* | **I picked one and made the change. The new version is…** *Keeping {strength}. A link or a few words.* (Really a wait followed by a box. Not split here.) | No label. |
| 8 | **The hint tells the person what to weigh, in what order: the closest the library comes to prescribing.** (Choose) | Which of {option} comes out ahead, and in one line, why? *Weigh {criterion} first, then {finding}, {counterpoint}, {doubt}, and what it all rests on, {assumption · load-bearing}.* · What's the very next thing you'll do about it? | **I'm going with… because…** *In front of me: what matters to me first ({criterion}), then {finding}, {counterpoint}, {doubt}, and what it all rests on, {assumption · load-bearing}.* · **The very next thing I'll do about it is…** | No labels. |
| 9 | **The point of view is the other side's.** (Argue the other side) | What's the case against {claim}, in the words its people would use? *So well they'd nod. No digs.* · Does what you'd say need to shrink to survive {counterpoint}? Rewrite it. *Leave it empty if it holds. Where do you agree with them?* | **The case against {claim}, as its people would put it…** *So well they'd nod. No digs.* · **Having heard that, what I'd say now is…** *Empty if it holds. And where I agree with them.* | No labels. |
| 10 | **"I believe", and a hint that names a feeling.** (Say it plainly) | From {finding} and {claim · reconciled}, what's the one thing you'd now say is true? *Say where it stops holding, and how sure you are: a hunch, leaning, pretty sure, near certain.* · What would you need to see to stop believing it? *Was your guess, {hypothesis}, right? Does {doubt · early} still worry you?* | **I believe…** *From {finding} and {claim · reconciled}. Where it stops holding, and how sure I am: a hunch, leaning, pretty sure, near certain.* · **I'd stop believing it if I saw…** *My guess was {hypothesis}. My early worry was {doubt · early}.* | No labels. |
| 11 | **Imagined hindsight, then a list every line of which finishes the same sentence.** (Find the weak spots) | Jump ahead: it's months from now and {claim} turned out wrong. What happened? *Write the story.* · What are you taking for granted? One per line. · Which of {assumption} would sink the whole thing if it were false? One per line. · What's the smallest check you could do now on {assumption · load-bearing}? One per line. *And what early sign would tell you it's going wrong?* | **It's months from now and {claim} turned out wrong. What happened was…** *The story of it.* · **I'm taking for granted that…** · **The ones that would sink the whole thing if false** · **The smallest checks I could do now on {assumption · load-bearing}** *And the early sign that would tell me it's going wrong.* | No label · "One per line" on the three lists |
| 12 | **A long wait that is all instruction.** (Write it up) | (wait) Write it up: {claim} first, with what backs it ({finding}) and the exact words you kept ({quote}); then the other side, {counterpoint}; then what's still open, {question · open}, and what would change your mind, {question · crux}. · Where is it? *A link, or a few words.* | (wait) **I'm writing it up: {claim} first, with what backs it ({finding}) and the exact words I kept ({quote}); then the other side, {counterpoint}; then what's still open, {question · open}, and what would change my mind, {question · crux}.** · **It's at…** *A link, or a few words.* | No label. |

Shorter ones, for the pattern:

| Now | Proposed |
|---|---|
| What questions do you have about {aim}? One per line. *Don't answer or judge any of them yet.* | **About {aim}, I wonder…** *No answers or judging yet.* |
| Where could you find out {question} this week? One per line. *Who knows it first-hand, where the original is, a good overview.* | **This week I could find out from…** *(hint unchanged)* |
| Picture choosing {option}. What would an ordinary week look like? | **If I chose {option}, an ordinary week would look like…** |
| What are all the ways you could go? One per line. *Include doing nothing, doing both, and what someone you know did.* | **I could…** *Including doing nothing, doing both, and what someone I know did.* |
| Count them by {criterion}. What did you get? *Keep a column for "unclear".* | **Counting by {criterion}, I got…** *With a column for "unclear".* |
| (wait) Your first go: {next step}. Rough is the point: leave gaps, use stand-ins. | (wait) **I'm on my first go: {next step}. Rough is the point: gaps and stand-ins are fine.** |
| What would you do differently next time? One per line. | **Next time I'd…** |

### 3.8 The rest of the Goals screen

| Where | Now | Proposed |
|---|---|---|
| Goals list, under the title | Something you want, worked toward one guided step at a time. | Removed when there are goals. With none, see §6. |
| Step card, a wait | "Waiting for: …" and "Do it outside the app, then come back. It stays on Home (waiting since …)." | The wait's own sentence, then "On Home since …". Button: **I'm back**. |
| Step card | "Starts from … / Ends with …" | Removed from the card. The stem reads the earlier answer back, and the box is what it ends with. (It stays in Routines, under Look underneath.) |
| Step card | Using what you said. Who it's for: "…" | As I said: "…" |
| Step card | Last time (yesterday) you wrote: "…" | Yesterday I wrote: "…" |
| Form box label | Your answer | No label. |
| Under a box | Work this out as its own goal | **I'm not sure yet** (§4) |
| Below the card | The whole plan · What you've written | The whole plan · Written so far |
| The plan | You are here | Here |
| Done page | What it gave you · What you wrote along the way · You said you'd do differently | What came of it · Written along the way · Next time I'd… |
| Change how this goes | What do you want to change? · How should it say it? ("In your words") · What should it ask, every time? | Unchanged for now. It is a tool for changing the method, in the app's voice, and it is where a person rewords any stem that grates. Its answer kinds ("Something you found out") become "Something I found out". |

---

## 4. Surfacing strategies at a step

### 4.1 What the fit rule finds today (checked by script)

`src/goals/fit.js` says a routine fits a place when the place has everything the routine takes, and the routine gives everything the place needs. For a step, the "place" is: it **needs** the one thing the step's box gives (its type, such as *question* or *option*), and it **has** whatever earlier steps have given.

I ran that rule over the 30 shipped routines, for each of their 75 steps that take an answer:

- **31 of 75** steps need something that no other shipped routine gives under exactly that name. Most of those names carry a qualifier ("the smaller questions", "my early worries").
- Letting a routine that gives the plain type stand in for a qualified need (a routine that gives *question* can serve a step that needs *the smaller questions*), and requiring what it takes to be on hand: **16 of 75** steps have at least one fitting way.
- Several of those 16 fits are true by type and odd in sense (Find and read offered for an early worry).

**So fit is necessary and not enough.** With today's library the rule alone would show nothing at four steps in five, and now and then something strange. Two things make it usable:

1. **A general answer that always fits.** Any step can be worked out as a goal of its own (Revision 70). That is the floor, and it is already built.
2. **A cue for each way of working:** the line a person would say when that way is what they need. The catalogue has one for every strategy, and they are already in the first person ("I can only think of one way.", "Where would I even find that?"). The cue is what is shown; fit decides which cues are shown.

The catalogue's first wave (§8 there) is what fills the empty steps. The design below works with 30 routines and gets better with each one added.

### 4.2 Three alternatives

| | A. Always on show | B. The app notices | **C. On a tap (recommended)** |
|---|---|---|---|
| **When** | Chips under every box: "Guess first · Ask someone · …" | When the box has stayed empty a while, or on Next with nothing typed | One quiet line under the box, always there: **I'm not sure yet**. Its contents appear on tap. |
| **Run** | In place: the way's steps are put into this goal's method at that point | Either | As a small goal that is part of the step (Revision 70's mechanism) |
| **For** | Most discoverable. One path, no second page. | No extra element until needed. | The person asks; the app never volunteers. It replaces a link that is already there, so the screen gets no busier. The whole lifecycle exists and is tested. |
| **Against** | A second thing in view on every step (Revision 56). Names like "Guess first" under the box read as instructions. Running in place edits the method, which today is shared by every goal of that kind (Revision 71 is not built), and it creates a new thing to end: "leave this, I'll answer it myself". | It presumes the person is stuck. It changes the screen under the thumb. Empty is a real answer on many steps ("Empty if it's still this"). It is the nearest thing to a timer the product would have. | One more tap than a chip. Less discoverable. The work happens on another page, and adds a row to Home while it is open. |

**Recommendation: C.** It is the only one in which the app offers nothing until asked, which is the decision's second point. Running in place (from A) is worth returning to once each goal has its own copy of its method (Revision 71); the sheet would not change, only what Start does.

### 4.3 How C works

**When it appears.** Under the box of every step that takes an answer, in the place "Work this out as its own goal" has now: **I'm not sure yet**, as a quiet text link. Not on a wait. In a form, once, under the last box (§4.5).

**What it shows.** A bottom sheet. At the top, the step's own stem in small type, so the person knows what this is about. Then **Right now…** and:

1. **Up to three ways that fit this step**, each as two lines: the cue, in the person's voice; under it, smaller, the way's name and one-line description. If nothing fits, this part is absent, not empty.
2. **The three general answers**, as in Start a goal: I don't know enough yet · I have to choose · I need to make it happen.
3. **Something else** (later slices, §5): It's too big · I'm waiting on something.

No types, no "takes" or "gives", no counts.

**How the fitting ways are chosen** (the fit rule, tied to the step):

- *Needs:* the name the step's box gives.
- *Has:* the names that have a value at this point in the goal.
- *Candidates:* the person's own named routines and the shipped ones, leaving out the routine the step is in and the ones on the path above it.
- *Fits:* it gives the need by its exact name, or by its plain type when the need has a qualifier (never the reverse: a way that gives "what I'd do differently" is not an answer to a step that needs a doubt); and everything it takes is on hand, by type.
- *Order:* `fit.js`'s own (fits first, then fewest things lacking), then the library's order. At most three. Later: the way picked at this step last time comes first (catalogue §6).

**How one is chosen and run.** Tapping a row turns the sheet into a one-screen confirmation: for a way, its name, its description, "Starts from: …" (the person's own words it will use) and **Start**; for a general answer, a stem ("I want to find out…", "I need to decide…", "I want to end up with…") with a box already holding what the step needs in plain words ("who 'A fitness certification' is for"), to edit, and **Start**. **Back** returns to the list; closing the sheet makes nothing.

Start makes a small goal that is part of this step, exactly as "Work this out as its own goal" does today: it has its own page ("Part of ‹goal›: ‹the stem›"), its own row on Home with Set aside, and the step lists it ("Being worked out").

**How the result returns.** When the part is done, what it gave **of the kind the step needs** is in the step's box, to keep or change, and its done page has "Back to ‹goal›" (built in Revision 70 for the three kinds; extended here to ways). The step is never blocked: it can be answered by hand at any time, whether the part is finished, set aside or removed.

**The lifecycle rule, answered.**

- *How does it end?* The sheet: Close, or Back. The part: Done, Set aside (with Undo), Remove.
- *Found after a reload?* On the step ("Being worked out") and on Home.
- *Listed, and endable from there?* Home lists it as an open goal with Set aside (the existing row).
- *What does it ask of another tool?* Nothing.
- *What if what it depends on is deleted?* A removed parent leaves the part a goal of its own; a removed part is no longer listed at the step (both as today).
- *No new store action:* it is `startGoal` with two more arguments, so `src/goals/lifecycle.js` is unchanged.

### 4.4 Exactly what needs wiring

| Piece | State today | To do |
|---|---|---|
| `fitOf(data, place, routineId)` in `fit.js` | Built, tested, unwired. It takes a place as `{ has, needs }`. | Use as is. |
| Building the place for a step | `placeAt` builds one for a row of a routine (what the routine statically has there). | A new pure function, say `waysAt(data, lib, runId)`: `needs` from the step's field (`goalStep(...).field.name`), `has` from the names with a value at the run's place. |
| Candidates | `routinesFor` searches the person's routines only. | Also the shipped ones not yet copied (matched by name, as `copyFromLibrary` does); leave out the routines on the path. |
| Qualifier rule | Fit matches names exactly. | The one relaxation in §4.3 ("plain type may serve a qualified need"), with tests. |
| A cue per way | None. | A `cue` line on each library routine: 30 lines of content, drawn from the catalogue's Cue column. |
| Starting a way as a part | `startGoal` takes a kind (make, find, decide) and `createGoal` refuses any other. | `startGoal({ way, partOf, given })`; a goal whose kind is "a way"; its page shows the way's name where the kind is shown now. |
| Giving the way what it takes | `startGoalRun` gives the aim at the first step. | Give each thing the way takes the same way. **To check before building:** whether the engine accepts, at the first step of a top-level run, a value for a name that step does not itself give. If not, this is the one place the engine needs a small addition, with tests. |
| What a finished part hands back | `gaveOf` picks by kind (a decision; a claim; a piece). | Also by the need: `partOf.need` (new, additive) names what the step needs, and the part hands back its output of that type; a list as lines. |
| The screen | "Work this out as its own goal" buttons, one per box. | The link and the sheet in `GoalsPage.vue`. |
| `earlier.js` (earlier outputs by type) | Built, tested, unwired. | A last, optional slice: at the foot of the sheet, "I've written this before", up to three of the person's own earlier answers of this kind, tapped into the box. Matching is by kind and not by topic, so I would limit it to kinds that carry over between goals (who it's for, my limits, what I'd do differently). |

### 4.5 The phone screen (390 wide)

**A single step.**

```
← Goals  › Decide something
A fitness certification                      title
Deciding something                           small, muted

┌────────────────────────────────────────┐
│ What I'm really deciding is…           │  the stem, the largest text in the card
│ And why it matters to me.              │  hint, small, muted
│ ┌────────────────────────────────────┐ │
│ │ ▏                                  │ │  the box: no label, cursor ready
│ └────────────────────────────────────┘ │
│ I'm not sure yet                       │  quiet text link, left
│                                        │
│ Back                           [Next]  │  one filled button
└────────────────────────────────────────┘
The whole plan ⌄                       ⋯     the rest behind ⋯
```

**After tapping "I'm not sure yet"** (a sheet from the bottom; the card stays visible above it):

```
┌────────────────────────────────────────┐
│ What I'm really deciding is…           │  the stem again, small, muted
│ Right now…                             │
│                                        │
│ I don't even know what I'm asking      │  a way that fits: its cue, in my voice
│   Find the real question · many        │  its name and description, smaller
│   questions first, then the one        │
│   worth answering                      │
│ ────────────────────────────────────── │
│ I don't know enough yet                │  the three general answers
│ I have to choose                       │
│ I need to make it happen               │
│ Something else ⌄                       │  It's too big · I'm waiting on something
│                                 Close  │
└────────────────────────────────────────┘
```

**After tapping the first row** (the same sheet, one screen):

```
┌────────────────────────────────────────┐
│ Find the real question                 │
│ Many questions first, then the one     │
│ worth answering.                       │
│ Starts from: “A fitness certification” │  my own words it will use
│                                        │
│ Back                          [Start]  │
└────────────────────────────────────────┘
```

**Back on the step, while the part is open, and after it is done:**

```
│ ┌────────────────────────────────────┐ │
│ │ Which certification is worth       │ │  what the part gave, in the box,
│ │ the money                          │ │  to keep or change
│ └────────────────────────────────────┘ │
│ Find the real question                 │  the part, listed under the box
│   Gave: Which certification is worth…  │  ("Being worked out" while open)
│ I'm not sure yet                       │
```

**A form** (Shape it's first screen).

```
┌────────────────────────────────────────┐
│ Shape it: who it's for, what I'm       │  what this way is for, small, first screen only
│ borrowing from, the big parts…         │
│                                        │
│ “A fitness certification” is for…      │  first stem
│ ┌────────────────────────────────────┐ │
│ │ ▏                                  │ │
│ └────────────────────────────────────┘ │
│                                        │
│ Things I've seen, heard or used that   │  second, a heading (a list)
│ have something I want                  │
│ Two or three, with what it is about    │  hint
│ each.                                  │
│ ┌────────────────────────────────────┐ │
│ │ One per line                       │ │  the only label on the screen
│ └────────────────────────────────────┘ │
│ I'm not sure yet                       │  once, under the last box
│                                        │
│ Back                           [Next]  │
└────────────────────────────────────────┘
```

In a form, the sheet opens on one extra screen, **About…**, listing the form's stems with the unanswered ones first; tapping one continues as above. With one box unanswered, that screen is skipped. A part started from a form belongs to that one box, as today.

Today a form shows "Work this out as its own goal" under every box, so a two-box form has two secondary buttons. One link is quieter and costs one tap.

---

## 5. "What's in the way right now?" in this voice

**The words.** The question is the one place Goals asks the person something outright. In this voice it becomes a stem the answers finish: **Right now…** · *I don't know enough yet* · *I have to choose* · *I need to make it happen*. Each answer keeps a second, smaller line, in the first person, saying what choosing it does: "First I'll find out." "First I'll decide." "I'll start with a rough version." These replace the current second lines ("Finding something out: what it takes, what's true, what's possible"), which name the app's kinds.

Whether the heading should stay as Miguel's own question is his call (§8, question 2). The answers are already in the first person (Revision 73) and stay, with the third one shortened.

**Should the three answers grow?** The catalogue names nine kinds of gap (§2.2 there). My recommendation:

- **At Start a goal: no. Three.** A goal that has not begun has met none of the other gaps yet: there is no part that is too big, nothing to wait for, no attempt to feel bad about. Three choices on the second screen is what keeps the start light.
- **Inside a goal: yes, behind "Something else", and only an answer with something behind it.** An answer that leads nowhere is the lapse the lifecycle rule exists to stop.

| The person says | Kind of gap | What it leads to | Ready? |
|---|---|---|---|
| I don't know enough yet | Knowledge | Find something out, as a part | Built (Revision 70) |
| I have to choose | A choice | Decide something, as a part | Built |
| I need to make it happen | A part of the piece; capability | Make something, as a part | Built |
| It's too big | Capability and order | Split this step into smaller ones (Change how this goes › Split it), with Undo | Built as a change; needs the entry here |
| I'm waiting on something | Other people; time | A wait put before this step (Change how this goes › Wait for something first); "I'm back" ends it | Built as a change; needs the entry here |
| I'm not sure it'll work | Uncertainty | Try it small | Shipped, but it takes a guess; shown only when the fit rule finds one on hand |
| I can't do this part yet | Skill | Practise it | Not shipped. Not shown until it is. |
| I need someone's yes, or their help | Other people | Prepare a conversation, Ask for a hand | Not shipped. Not shown. |
| It's how I feel about it | A feeling | Name the feeling | Not shipped. Not shown; and see §8, question 4. |
| I'm not sure this is still what I want | The aim itself | The goal's own "What I'd rather make now is…" step | A step exists; no entry from here yet. |

Two cautions on "It's too big" and "I'm waiting on something": they change the goal's method, and until Revision 71 is built a change reaches every goal of that kind. They belong in a later slice, after that.

**How the same question works inside a goal.** It is the sheet in §4. One question at every level, which is what Revision 73 wanted from "Work this out as its own goal" opening the same wizard. The difference from Start a goal is only that, at a step, the ways that fit that step come first. A part started from the sheet does not ask "Right now…" again on the way in (the answer was just given); its own steps have their own "I'm not sure yet".

**Remembering the answer** (Revision 66, "self-correcting"): not designed here beyond the ordering rule in §4.3 (the way picked at this step last time comes first). The catalogue's §6 covers the rest.

---

## 6. Approachability: the first screen

The case: someone opens Goals cold with "I want to get a fitness certification".

**Today,** before the first real step: the Goals list (a title, a button, a sentence of explanation, "No goals yet"), then six screens in a dialog: the aim; what's in the way, with three two-line choices; done enough; time; (with history) done this before; then a plan of nine to thirteen rows to read. Two of those screens ask for answers that only one of the three kinds of goal ever uses (§1.4).

**Proposed.**

1. **With no goals yet, the page itself is the first stem.** No dialog and no explanation: the title "Goals", then **I want to end up with…** and a box, cursor ready, and Next. (A flow opens on its material, Revision 56.) Nothing is started by typing; what is typed is kept on the device (Revision 72) and cleared by clearing the box. With goals already there, the list shows, and **Start a goal** opens the same two screens as a dialog, as now.
2. **Second screen: Right now…** with the three answers, and Start. Cancel and Back as now.
3. **The goal opens on its first real step,** already in a way of working. For "I don't know enough yet" that is Find the real question: **About "a fitness certification", I wonder…** *No answers or judging yet.* with a list box.

That is two screens and about twenty-five words of the app's before the person is working, against six screens.

**The order,** and why: what I want first (it is the only thing a person certainly has); then where I am (three choices, no typing); then the work. "Done enough" and "how much I'll give it" come inside the work, when a rough version makes them answerable. The persona simulation found people answering them twice.

**Hidden until asked for:**

| Hidden | Where it is |
|---|---|
| The whole plan | Behind "The whole plan" on the goal's page (built) |
| "Starts from / Ends with" | Routines, under Look underneath |
| The names of the three kinds | Shown once, small, under the goal's title; not in the choices |
| Ways of working that fit | Behind "I'm not sure yet" |
| Change how this goes, Look underneath, Set aside, Remove | Behind ⋯ (built) |
| "I'll go about it… the way I did …" | Only when an earlier goal of that kind exists (built) |

**One stem for the aim.** I recommend "I want to end up with…" over the shorter "I want…". The shorter one invites "to get a fitness certification", which then reads badly as the goal's title and when it is read back ("'to get a fitness certification' is for…"). "End up with" draws out a thing ("a fitness certification"), which fits "every goal is a production" (Revision 67). It is Miguel's call (§8, question 1).

---

## 7. What it costs

### 7.1 Files

| File | Change | Size |
|---|---|---|
| `src/engine/libraryContent.ts` | Reword 75 answer steps, 7 waits, 52 hints, the one-line descriptions of the 15 routines (of 30) that say "you", and one name ("What would you change?" to "What I'd change"). Add a `cue` line per routine (slice 5). No change to the notation, to any value's name, or to the engine. | Content only; the largest single piece of work |
| `src/goals/phrases.js` | "your" to "my" and "you" to "I" in about 30 phrases ("my question", "what I found"). `chipLabel` also strips "my", so Routines' chips read as before. | Small |
| `src/goals/starters.js` | The third answer shortened; the second lines reworded. | Small |
| `src/goals/change.js` | The answer kinds ("Something I found out"). | Small |
| `src/goals/GoalsPage.vue` | The wizard (two screens; the first-run page); the step card (no label on a one-answer box, no "Starts from / Ends with", the wait line, "I'm back", "As I said"); the labels in §3.8; then the link and the sheet. | Medium, then large for the sheet |
| `src/goals/fit.js`, `goalModel.js`, `store/goalsStore.js`, `src/runbook/store/runbookStore.js` | §4.4. | Medium |
| `src/goals/lifecycle.js` | None expected: no new store action through slice 5. The reword offer (slice 3) adds one action to the runbook store, classified under `other` with Undo (it leaves nothing open). | |
| `.claude/skills/product/references/mindstream-rules.md`, the roadmap | The voice rules, once decided. | Small |

### 7.2 Tests and flows that assert on wording today

| Where | What it asserts | Breaks when |
|---|---|---|
| `src/goals/goalView.test.js` | The shipped words of Make something's first step, Shape it's description, "Who is "a two-minute song" for?", the field label "Who it's for", the examples step and its hint, Fix a part's first step, and five rows of the plan including "What would you change?" | The library is reworded |
| `src/goals/change.test.js` | "Who is "a song" for?", "Who is your aim for?", the start of the examples step | The library and the phrasebook are reworded |
| `src/goals/phrases.test.js` | "your question", "your questions", "what you found", "your limits", "what you'd do differently" | The phrasebook is reworded |
| `src/goals/starters.test.js` | The three kinds' names; the "speaks plainly" list of banned words; that each in-the-way answer starts with "I" | Holds. The new voice check (§2.5) is added here. |
| `src/goals/goalModel.test.js`, `fit.test.js`, `earlier.test.js` | Their own made-up words, not the library's | Hold |
| `src/engine/boundary.test.ts` | Reads the library; I did not find it asserting on step wording | To confirm when building |
| `e2e/leave-halfway.cjs` | Home's row `At: Who is "A song for my sister" for` (line 380); `Waiting for: Your first go` (409); the button "It's happened" (398, 411, 515, 537, 601); "Using what you said" (403); "How will you know it's done enough?" (472); the aim box's label "In a sentence" (468 to 469, 544, 572, 580, 642, 1173); "one per line" (534, 598); "Work this out as its own goal" (570, 579); the kinds' names tapped in the wizard (471, 552, 582, and the `startGoal` helper at 1169); "What's in the way right now?" (1176); "The whole plan", "What you've written" (521 to 525) | The wizard, the waits, the labels and the link change |

A note for whoever builds: the header of `libraryContent.ts` refers to a `library.test.ts` that checks the house style. I did not find that file in `src/engine/`.

### 7.3 The migration question

**What happens today.** The first goal of a kind copies that kind's routine, and every way of working it calls, into the person's own routines. Every later goal of that kind runs that same copy (`startGoalRun` finds it by name). An app update "replaces the library whole without reaching into a copy" (`libraryContent.ts`).

**So, after rewording the library:**

- Someone new sees the new words everywhere.
- **Anyone who has already started a goal of a kind, Miguel included, would see no change in that kind.** Their copies keep the old questions. Any way of working copied later would arrive in the new voice, so one goal could mix both.
- What a person has already answered is untouched either way: no value's name changes, and each recorded answer keeps the words it was asked with (a record is a snapshot).

**Options.**

| | What | For | Against |
|---|---|---|---|
| a | Leave copies alone | Simplest; honours "the instance is the person's" (Revision 71) to the letter | The one user never sees the feature; mixed voices |
| b | Reword unchanged steps silently | He sees it at once | The app reaches into the person's routines without asking, against the library's own rule |
| **c (recommended)** | **Offer once.** On opening Goals after the update, one line with a button: "Steps are now worded as my own sentences" · **Use the new wording**. It rewords only the steps whose words still match the old shipped words exactly; a step the person reworded, added, split or moved is left alone. One Undo. | Asked, reversible, and it cannot overwrite the person's own wording | Needs the old shipped words kept as a table (old words to new words, per routine) so "unchanged" can be told; one new store action |

When Revision 71 is built (each goal gets its own copy of its method), new goals take the new words from the template with no offer, and this question shrinks to goals already open.

### 7.4 Slices

Each leaves the app working. Each exit test has two halves.

**Slice 1: Start a goal in two screens, in the first person.** `GoalsPage.vue`, `starters.js`. The stem for the aim, "Right now…", Start on the second screen; "done enough" and "time" leave the wizard (Shape it still asks them); the plan screen leaves; the first-run page.
- *Do the thing:* at 390 by 844, from an empty Goals page, type "a fitness certification", Next, tap "I don't know enough yet", Start. The goal opens on its first step with the box ready. Home lists it with Set aside.
- *Start it and back out:* type an aim, Next, tap an answer, then Cancel: no goal, no row on Home, and the aim is still in the box on return. With goals present: Start a goal, type, tap outside, Cancel: nothing made.

**Slice 2: the library and the phrasebook in the first person.** `libraryContent.ts`, `phrases.js`, `change.js`, the step card, "I'm back"; the tests in §7.2 updated; the voice check added.
- *Do the thing:* a Make something goal run to Done at phone size. Every card is a stem, a heading or a wait; no card says "you"; "Written so far" reads as the person's own account.
- *Start it and back out:* go on to the first wait and leave. Home lists the goal as waiting, in the wait's own words, with Set aside. Return, "I'm back", and it goes on. Type half an answer, leave, return: it is still there.

**Slice 3: the offer for existing copies.**
- *Do the thing:* with routines copied before the update and one step reworded by hand, accept the offer. Unchanged steps read in the new voice; the reworded step keeps the person's words; an open goal's next step shows the new words.
- *Start it and back out:* accept, then Undo: every step reads as before. Ignore the offer and start a goal: it works in the old words, and the offer is still there.

**Slice 4: "I'm not sure yet" with the three general answers.** The link and the sheet take the place of "Work this out as its own goal"; one link per form.
- *Do the thing:* at a step, I'm not sure yet, I have to choose, Start; finish the part; the parent step's box holds the decision; "Back to ‹goal›" returns.
- *Start it and back out:* open the sheet and close it: nothing made. Choose an answer, then Back, then Close: nothing made. Start a part and walk away: Home lists parent and part, each with Set aside. Remove the part: the step no longer lists it and can be answered by hand.

**Slice 5: the ways that fit.** `waysAt`, the cue lines, a way run as a part with what it takes given to it, what it gives handed back by the step's need.
- *Do the thing:* at Decide something's "What I'm really deciding is…", the sheet shows "I don't even know what I'm asking"; Start; the part opens already holding the aim; finished, its question is in the parent's box.
- *Start it and back out:* open a fitting way's confirmation and go Back: nothing made. Start it and leave on its first step: Home lists it with Set aside; set it aside from Home; the parent step shows it as set aside and still takes an answer by hand.

**Slice 6 (after Revision 71): "It's too big" and "I'm waiting on something" in the sheet; then earlier answers.** Each uses a change that exists, with its Undo.
- *Do the thing:* I'm waiting on something, type what; the step becomes a wait; Home shows it as waiting; "I'm back" returns to the step.
- *Start it and back out:* open it and cancel: no change. Make it, then Undo: the step is as it was.

Slices 1 and 2 are the decision's first and fourth points. Slice 4 is its third at the general level, and slice 5 at the specific one.

---

## 8. Open questions for Miguel

Only the ones that are his: naming, tone, and what changes the product.

1. **The first stem.** "I want to end up with…" (recommended: it draws out a thing, which makes a good title and reads back well), "I want…" (shortest, closest to how he said it), or "I want to make…".
2. **His question, or a stem?** Keep "What's in the way right now?" as the one place the app asks a question, or make it "Right now…" finished by the three answers (recommended, for one consistent shape; "what's in the way" stays as the name of the idea).
3. **Where "I believe…" goes.** Recommended: only where a person states what they now hold true, after looking (Say it plainly). A guess stays "My guess is…", so that "I believe" keeps its weight. The alternative is to use it for guesses too.
4. **Feelings.** Should "It's how I feel about it" ever be an answer in Goals? The catalogue found a feeling to be the commonest obstacle and also flags it as close to coaching. Recommended: not until there is a way of working behind it, and then as his explicit decision, not as part of this work.
5. **Two screens to start.** Dropping "done enough", "how much time" and the plan from Start a goal changes how every goal begins. Recommended: yes; they are asked where they are used, and the plan is one tap away.
6. **Names of the ways of working.** "Shape it", "Guess first" and the rest are commands in form. Recommended: keep them as names (they are what a person picks, and renaming all thirty complicates the copies people already have); put the first person in the cue and the description; rename only "What would you change?", which is a question to "you".
7. **A strategy runs on its own page, with its own row on Home.** That is what makes it endable today. The cost is that a goal with three things being worked out shows as four rows. Recommended: accept it now; revisit running in place when each goal has its own copy of its method (Revision 71).
8. **Existing copies.** Offer the new wording once, for unchanged steps only, with Undo (recommended); or leave a person's copies exactly as they are, which under Revision 71 is the strict reading of "the instance belongs to the user".
9. **"I'm back".** As the one button that ends any wait, in place of "It's happened". Recommended; a small thing, but it is on Home and in five test flows.
