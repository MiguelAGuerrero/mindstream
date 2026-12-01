# Goals: design and a worked example

**Status:** proposed design, 2026-11-30, second draft. Nothing is built. The direction is roadmap Revision 51 (Miguel's decisions are quoted there). §10 separates what is decided from what is proposed here.

**What changed from the first draft** (`pursuits-design.md`, replaced by this file):
- *Conventional words.* "Pursuit" was a working term. The unit is now a **goal**, a goal inside another is a **sub-goal**, and what a goal produces is its **output**. The tool is called **Goals** on screen (proposed).
- *No verdicts in the interface.* The first draft gave integration four verdict buttons (done, gap, re-strategize, redefine). Miguel: integration's outcomes "should be part of the routine … a natural consequence of the routine itself and shouldn't be designed for through the UI or instrumented over the routine". They are now steps that give typed outputs (a counterpoint, a doubt, an open question), and the routine's own structure turns those into more work.
- *A vocabulary of types.* Values are named from a fixed set of creative types (question, claim, counterpoint, doubt, source, finding, picture, experiment result…), grouped in families like ThinkPad's moves, so a person chooses rather than names.
- *A smaller example:* a research document on the state of fitness advice on YouTube.

**Fourth pass (after the review, agreed by Miguel):** three skeletons, a short recursion, every output read, and the engine work first (§9, §12). **Third pass (same day):** the starter routines, the skeleton (*Reach a goal*) and the checkpoints are in `docs/goals-starter-library.md`, grounded in the research in `reports/goals-starters-research-*.md`. Where that file and this one differ (§3's types, §5's skeleton, §8's refinement), that file is newer; §9 there lists the changes.

## Contents

1. What Goals is
2. What it is not
3. The vocabulary of types
4. Goals, routines and their signatures
5. How a routine produces its own further work
6. Fit
7. Outputs and the record
8. Refining a routine during the work
9. What the engine has, and what it needs
10. Decided, proposed, open
11. Lifecycle
12. Slices
13. Worked example: a research document on fitness advice on YouTube
14. Guided, not technical: wizards over the routine

---

## 1. What Goals is

A tool for producing something you want by breaking it into smaller goals. Each goal takes some things in and gives one or more things out, and its outputs feed the goal above it, until the first goal gives what you set out to make.

It is Mindstream's opinionated tool (the others stay neutral):

- **Every operation is inputs and outputs**, and the inputs and outputs have types from one shared vocabulary. At every step you can see what goes in and what comes out.
- **Every goal ends in an output** that feeds the goal above it; the first goal's output is the thing you want.
- **The routine produces its own further work.** Integrating results gives counterpoints, doubts and open questions as outputs, and the routine's next steps take those as inputs.
- **The method improves while you use it.** Routines are edited in the middle of the work; later goals, in this run and others, use the better version.
- **There is a record** of every output and every change to the method, with the run that produced it.

It teaches computational thinking (functions with typed parameters, recursion, map and reduce, interfaces) without using those words.

It works on the same routines as Routines and runs them on the same engine as Focus. Focus is a stepper (one step in view); Goals shows the structure: the tree of goals, what flows between them, and where you are.

## 2. What it is not

- Not a media store. An output is words and a link, typed. A *picture* or a *drawing* is a description and a link to where it lives.
- Not a generator. It never proposes a sub-goal, a counterpoint or a conclusion. You do the thinking.
- Not a second library. Routines live in Routines.
- Not a replacement for ThinkPad or Focus. A step that needs room to think goes to ThinkPad.

## 3. The vocabulary of types

Naming is hard; choosing is easy. Every value a step gives is one of these types, so a step's output is chosen, not named. Grouped in families, the way ThinkPad groups its moves (Sharpen, Examine, Expand, Converge). Proposed set:

| Family | Type | What it is |
|---|---|---|
| **Ask** | question | Something you want to know |
| | doubt | A reason something might be wrong |
| | hypothesis | What you expect to be true, before checking |
| **Find** | source | Where something can be found out (a video, a paper, a person) |
| | finding | What a source or an observation showed |
| | quote | Exact words from a source |
| | experiment result | What a test you ran showed |
| | data | Observations collected in a structured way (a table, a tally) |
| **Argue** | claim | Something you state is true |
| | evidence | What supports a claim |
| | counterpoint | What cuts against a claim |
| | assumption | Something taken as true without checking |
| **Decide** | criterion | What a choice or a judgement is measured against |
| | option | One possible choice |
| | decision | What was chosen, and why |
| **Make** | outline | The shape of a piece before it is written |
| | draft | A piece in progress |
| | picture | An image, described, with a link |
| | drawing | A sketch or diagram, described, with a link |
| | piece | The finished thing: a document, a site, a song |
| **Notice** | impression | How something felt or struck you |
| | next step | Something to do |

Rules (proposed):

- **A value's name is its type.** A step gives `{question}`, `{finding}`, `{counterpoint}`. Every value is already a list in the engine, so several questions are one `{question}` value with several items. Where one routine needs two of the same type apart, it adds a word after the type: `{question · open}`, `{claim · revised}`. The type comes first, always from the list.
- **The engine needs no change for this.** It matches values by name already, so a name that is a type makes type matching free (§6).
- **The list is fixed at first**, with "other" allowed as a last resort (its own word, marked as outside the vocabulary). Adding a type to the list is a product change, recorded like any other.

**A known conflict.** Mindstream's message rule (§4 of the rules digest) says ThinkPad's words, "doubt, claim, question and the tags", never go on the wire between tools. This vocabulary reuses some of those words. Proposed reading: the types belong to routines and to Goals; a value sent to another tool goes as its text, without its type, so the rule still holds on the wire. To confirm.

## 4. Goals, routines and their signatures

### 4.1 A goal

| Part | What it is | Example |
|---|---|---|
| Aim | What you set out to do, in your words | "A research document on the state of fitness advice on YouTube" |
| Gives | The type(s) it owes the goal above it | piece |
| Takes | The typed values it uses from above | question |
| Method | The routine that does it | *Research a topic* |
| Sub-goals | The smaller goals its method opens | one per question |
| Outputs | What it gave: typed words and a link, with run and date | piece: "Fitness advice on YouTube, v1 · docs link" |

A goal *is* a call of its method: the goal tree on screen is the run's levels, named by what each was called with (the engine's `runPath` already names them that way).

### 4.2 Routines as typed operations

A routine's signature is read from its words (`callIO`): what it takes and what it gives. With typed names, a signature reads like a function's, without the word "function":

> **Answer a question** · takes question · gives finding, counterpoint, question · open

Routines compose by type. A routine that gives findings can feed one that takes findings. Recursion is a routine whose steps include itself: *Answer a question* breaks its question into smaller questions and answers each with *Answer a question*. The base case is an empty list: a question that needs no breaking down gives no smaller questions, and For each passes straight through.

### 4.3 Open places

Some steps leave the method open: "▤ how you read a source". The engine has these (`▤ {name}`, P-108): the step runs whatever routine the value holds, and asks for one when the run reaches it. Filling it is choosing a routine from Routines whose signature fits (§6). This is the abstract-method idea: the shape is fixed, the implementation is yours, from your own routines or the library's.

## 5. How a routine produces its own further work

No verdict buttons. Integration is ordinary steps that give typed outputs, and the routine's later steps take those outputs as inputs. Three patterns do all of it:

1. **Integration gives the problems as values.** "Where do the findings disagree?" gives `{counterpoint}`. "What could make this wrong?" gives `{doubt}`. "What is still unanswered?" gives `{question · open}`. These are outputs like any other, recorded, and passed on.
2. **Further work is a For each over those values.** "For each `{question · open}`: Answer a question." If integration found nothing open, the list is empty and the step passes straight through: that is how the routine decides, without a branch. If it found three, three sub-goals open. Re-strategizing is the same: "For each `{doubt}` about the method: change the method step it concerns" (§8).
3. **What is left over is part of the output.** A research document has a section for open questions and limits. Whatever is still open when you stop goes there, as typed values. The routine always ends with an output; it never has to be "complete" to end. (A sharper question is a legitimate result in Mindstream.)

Redefining the goal follows the same pattern: "Is the main question still the right one?" gives `{question · revised}`, a list of none or one. "For each `{question · revised}`: Research a topic" re-runs the method on the better question, one level down, and its piece becomes this goal's piece. A list of zero or one is how an "if" is written here.

This is why the loop needs no special interface: the work a routine makes is data it gives, and the routine's own structure consumes it.

## 6. Fit

A routine fits a place when every type it takes is available there and it gives every type the steps after it read. With names that are types, this is name matching, which the engine already does (`nameKey`, `callIO`). Proposed:

- When choosing a routine for a place, the ones that fit come first with their signatures; one that does not fit can still be chosen, and the line says what it lacks ("takes data, none here").
- Advisory, never a refusal.
- An earlier output is offered wherever a step takes its type (§7).

## 7. Outputs and the record

An output is **a type, words and an optional link, with the date and the run and goal that gave it**. It is a snapshot: what it was when recorded. Values given in earlier runs are offered wherever a routine takes the same type, newest first, with where each came from (proposed): "finding: Most top beginner videos match the WHO guidance on weekly activity · from Fitness advice on YouTube, run 1". That is how a lesson resurfaces where it is relevant: by interface, not by topic.

Iteration is a run that takes an earlier output as its input: *Revise a piece* takes piece and counterpoint and gives piece. Over time the record shows two chains: the piece (v1 → v2) and the method (each routine's versions, each change with its reason and the goal it came from).

## 8. Refining a routine during the work

"Reflection is applied to the routine itself" (Miguel). Two ways it happens, both inside the work:

- **By hand: Change this step**, on the step you are on, edits the routine it belongs to without leaving the run (proposed; editing from a running run pauses it today, P-101). Goals entered after the edit use the new version, in this run too (inferred from the engine; to confirm with a test).
- **By the routine:** a method can end with "What would you do differently next time?" giving `{doubt}` about the method, and "For each `{doubt}`: change the step it concerns". Refinement is then part of the routine's own process, like the rest of §5.

Each change keeps its reason and the run and goal it came from. **Make it a routine** at the end lifts a run's concrete words into typed inputs ("fitness advice on YouTube" → `{question}`), so the run becomes a method used elsewhere.

## 9. What the engine has, and what it needs

**Has (checked in the code):**

| Need | Engine |
|---|---|
| A routine that calls itself | calls; `MAX_DEPTH = 64` (`run.ts:32`); levels named by what they were called with (`runPath`) |
| Base case, and "if" | For each passes straight through an empty list (`foreach.test.ts:250`) |
| Map and reduce | For each collects one result per item |
| Open places | `▤ {name}`, and list items holding routines (P-108) |
| The record | every value given, with its path, and a snapshot of the routines, on an ended run (`record.ts`) |

**Does not work as this design needs (found by the review, `reports/goals-design-review.md`; checked against `ioOf`):** a routine's signature is inferred from its words. Every plain step's output is handed back to the caller; an open place adds its name to what the routine asks and nothing to what it gives, so what an open place produces never reaches the goal above. An open place is stepped into with nothing bound, so its routine reads the caller's value of the same name. A For each round cannot see what the round before it gave.

**Needs, in the engine** (slice 1, §12): declared signatures, bindings on an open place, a carried value, and a test that a mid-run edit reaches later calls. Details in `goals-starter-library.md` §5.4.

**Needs, outside the engine:** the type vocabulary and the editor offering it; fit, a pure function on `callIO`; values across runs, a read over records by type; editing a step without pausing the run; outputs with links, which build on what slice 5 of the runbook merge landed (Revision 47: a step keeps words or a link as its artifact, `giveArtifact`; a reply's words become the asking step's value, `takeReply`; a step can ask ThinkPad or Routines and wait on several requests).

## 10. Decided, proposed, open

**Decided by Miguel (Revision 51):** a tool on the shared routines; opinionated; relevance by interface; reflection applied to the routine; outputs by reference, not media; every call produces an output; the process is a routine with open places; its own structured view, not Focus; conventional words instead of "pursuit"; integration's outcomes are produced by the routine, not by the interface; a fixed vocabulary of creative types in families, like ThinkPad's moves.

**Also decided (Revision 51, later):** starter routines for the types, general across disciplines, any of which the person can replace with their own at the output level; the skeleton (Pursue / Research a topic, and how it recurses) is the person's to change, and a changed one is never reset to the shipped one; the aim is concrete thinking, always producing something achievable, the context held by the app, one step at a time.

**Also decided (after the review):** three skeletons (Make something, Find something out, Decide something), long at the top with a short recursion; every output read by a later step; open questions settled, chased or kept open on purpose; independent pieces by For each, dependent ones in order; declared signatures, opt-in, that calls honour; bindings on open places; *strength* and *aim* as types; sureness from a short list; grounding on search summaries accepted for a first version.

**Proposed here:** "goal", "sub-goal", "output", and the name "Goals"; the type list in §3; a value's name is its type; "other" as a last resort; types do not travel between tools; the three patterns in §5; the fit rule; values offered across runs by type; Change this step without pausing; Make it a routine; the slices in §12.

**Open:**

1. The words: goal / sub-goal / output, and "Goals" as the tool's name?
2. The type list: *impression* renamed *feeling* (default taken, Revision 53). Anything else missing or wrong?
3. Types on the wire: do types stay inside Goals and routines (proposed), or does the message between tools carry them?
4. Does this tool replace slice 8 (the creative-pursuit template)? Default taken: yes (Revision 53).
5. A goal's first run: the fitness website (the stated pilot) or the YouTube research document (this example)?
6. The screen: one step in view with the tree as a cue ("one level in view", identity rule 4), or the tree as the main view? "Focus one step at a time" suggests the first.

## 11. Lifecycle

| Thing | How it ends, by which control | Found again after a reload | Listed where, ended from there? |
|---|---|---|---|
| A goal (top) | **Done**: its method's last step, output recorded; **Set aside** (kept, with Undo); **Remove** (with Undo, never hard-deleted) | Goals page, newest first | Home's Pick up: "Goal: fitness advice on YouTube · at: Read a source". Set aside from the row; Done and Remove where it opens |
| A sub-goal | Its method's last step (gives its output); **Set aside**, which gives the goal above an empty output, so the routine carries on | Inside its goal | Through its goal |
| An open place waiting for a routine | Choosing one; or setting the goal aside | The goal opens at it | Through its goal |
| An in-place edit of a routine | One action with Undo; no draft left open | n/a | n/a |
| A request to ThinkPad from a step | `answer`, or `decline`; the goal set aside or removed cancels it (`cancelOrphans`) | ThinkPad's thread; the step shows "waiting on ThinkPad" | Home's "Waiting on …" row with Stop waiting |

Dependencies: a routine in an open place removed → the place reads "(removed)" and asks for another; outputs keep their snapshot. A goal removed → its requests cancelled; its outputs stay in run records and are no longer offered. A run ended from Focus while a goal is in it → the goal shows that level ended with no output.

Each slice adds flows to `e2e/leave-halfway.cjs`: start a goal and walk away; walk away at an open place; walk away in the middle of a For each over open questions; remove a routine a goal uses.

## 12. Slices

Revised after the review: the engine comes first, because no skeleton can run without it. Each slice leaves the app working and has an exit test with both halves.

### Slice 1: the engine carries a goal's inputs and outputs (built)

**Why first.** Without it, a call hands its caller its working values instead of its output, and an open place gives its routine the wrong input (§9). Everything after builds on it.

**What it does**, in `src/engine/` only, test first, with the ported tests unchanged (the engine's README rule):

1. **Declared signatures, opt-in.** A routine may hold `sig: { takes: [names], gives: [names] }`, kept as part of its record (additive: routines without one, and backups without it, read as today; no `DATA_VERSION` change). When present, `callIO` returns it, so `handBackLevel` hands back only the declared outputs and `inputsFor` copies in only the declared inputs. A Plan edit `signature` sets or clears it (one Undo); `renameValue` renames inside it; `copy` keeps it.
2. **Bindings on an open place.** A `▤` step may carry `with`, read by `bindingsOf` and set by the `bind` edit, and Step in on it passes them as a call does (today: "as a call with nothing bound", `run.ts:2882`).
3. **A carried value in a For each.** A block may name values it carries (`carry: [names]`, a Plan edit). Each round starts with what the last round left for those names, and the loop hands back the last round's value for them instead of the collected list. Other names behave as today.
4. **A test for the inference** that an edit to a routine mid-run reaches a call entered after it.

**Tests written first** (each fails before the change): the review's three probes as tests (a slot's output reaches the caller only when declared; a For each item bound into a slot is the child's input; round 2 sees round 1's carried draft); a declared signature keeps working values out of the caller; an undeclared routine behaves exactly as now; each new edit's Undo restores the data exactly; a backup round-trips `sig`, slot `with` and `carry`; the fuzz tests (`run.fuzz`, `calls.fuzz`, `executions.fuzz`) still pass. `npm run typecheck:engine`.

**Exit test.** Do: `npm test`, `npm run typecheck:engine`, `npm run test:e2e` and `npm run build` pass, and a short skeleton built by hand in a test (Make something with Fix a part) carries a draft through two fixes and hands back only `piece`. Back out: Undo of each new edit restores the routine exactly; a run stopped inside a carrying loop, saved and read back, carries on with the carried value.

**Built** (branch `claude/busy-edison-mrb7n2`): all four, in `src/engine/run.ts`, with 21 tests in `src/engine/signatures.test.ts` written first. One more rule came out of the tests: a routine with a declared signature reads nothing from below that it does not take (before, a called routine's steps could read the caller's values directly, not only the inputs copied in). Checked: `npm test` (1,579 tests, the fuzz tests included, the ported tests unchanged), `npm run typecheck:engine`, `npm run build`, and `npm run test:e2e` (all 27 flows). No screen changed.

**Not in this slice:** any screen; the type list; the Goals tool; shipping the skeletons. No store action is added (the edits go through the existing `editRoutine`), so no `lifecycle.js` change.

### Later slices

2. **Goals' domain, no screen** (`src/goals/`): the type vocabulary; `fits(place, routine)`; values across runs by type; the goal record (create, output, set aside, remove) as pure reducers; `lifecycle.js`. **Built** (Revision 53): `vocabulary.js`, `fit.js`, `earlier.js`, `goalModel.js`, `lifecycle.js`, 27 tests.
3. **The routine editor learns types and signatures**: choosing a type when a step gives a value; declaring takes and gives; flagging a value given and never read. **Built** (Revision 54), with Carry from round to round on a For each.
4. **The starters ship**, with the phrasebook (§14.4): the three skeletons, their short recursions and the starters (`goals-starter-library.md`) in the engine's shipped library, copied into your own on first use. **Built** (Revision 58): the phrasebook (`src/goals/phrases.js`), 30 routines in the engine's library, and the content checks.
5. **The Goals page**, with wizard 1, Start a goal (§14.2), in plain words throughout: one step in view, with what it takes and owes and where you are; the tree a tap away; outputs with links; Home's row; checkpoint D (stopping for now); a resting wait on Home. **Built** (Revision 59).
6. **Refining during the work**: wizard 2, Change how this goes (§14.2), the facade over editing, making its edits without pausing the run; checkpoints A and C; reasons kept with changes. **Reshaped and built** (Revision 62, after the persona simulation): 6a, a goal holds up (every question has a box, lists, waits, fewer screens, typed text kept, labels); 6b, Change how this goes with skip, ask extra, say differently, split, earlier, later, wait first. Not yet: a different way of working for a part, checkpoints A and C.
7. **Reuse**: earlier outputs offered by type; wizard 4, Make it a way of working.

---

## 14. Guided, not technical: wizards over the routine

Miguel (Revision 57): "In this specific application, the lens we should have is more guided and structural thinking, and the technical aspects of developing the routine shouldn't be forefront. And in fact, we should have a wizard of sorts to help create a facade over the editing experience itself."

So Goals has no routine editor. Everything a person does to the method underneath, they do by answering a short wizard; the wizard makes the engine edits. Routines' editor (slice 3) stays where it is, as the place to inspect or build a routine by hand, and is never needed to use Goals.

### 14.1 Two layers

| Underneath (kept, never shown in Goals) | What the person sees |
|---|---|
| Typed values (`question · open`), signatures, open places, For each, carries | Plain phrases from a phrasebook (14.4): "open questions", "starts from what you're making, ends with the finished piece" |
| A Plan edit (`addStep`, `breakDown`, `signature`…) | An answer to a wizard question, a preview of the step as it will read, and Undo |
| A routine for an open place, chosen by fit | "How do you want to do this?" with the ways that suit it first, each in a line |
| `{name}` in a step's words | The value itself, filled in ("Look into **Is fitness advice sound?**"), or "your question" before there is one; when writing, a tap on "+ your question" |

### 14.2 The wizards (proposed)

Each is a stepper: one question per screen, "2 of 4", every question skippable, Back and Cancel always there, leaving halfway changes nothing (CLAUDE.md; refining report §7).

**1. Start a goal** (creates the goal, its routine and its run)
1. What do you want to end up with? → the aim
2. Which is closest? *Making something · Finding something out · Deciding something* → which skeleton
3. How will you know it's done enough? → `criterion · done`
4. How much time or effort will you give it? → `criterion · limit`
5. Have you done something like this before? *Start from how I did "Fitness advice on YouTube" · Start fresh* → the routine: the person's own copy of a skeleton, or one they already have
6. Here's the plan, in plain words (each step, and what it starts from and ends with). *Looks right · Change something* (→ wizard 2)

**2. Change how this goes** (the facade over editing; from any step, and from every checkpoint)
1. What do you want to change?
   - *Ask something extra here, every time* → `addStep` after this step; "Does later work use the answer?" → *Yes, it's…* (a type, in plain words) → `gives`
   - *Say this step differently* → `reword`
   - *Split it into smaller steps* → `breakDown`
   - *Skip it from now on* → `remove`
   - *Do this part a different way* → another routine in its open place, the ones that suit it first; or *Describe my own way in a few steps* → a new routine whose signature is set from the place, so it always fits
   - *Do it once for each of several things* → `addEach` over a list the wizard asks for
   - *Move it earlier or later* → `move`
2. Here's how it will read (the step, or the few steps around it, after the change). *Keep · Back*
3. Why? (one line, optional) → kept with the change and the goal it came from (§8)
4. Done: "Changed. Every goal that uses this way gets it from now on." with Undo

**3. Checkpoints** (A, C, D, E in `goals-starter-library.md` §7) are short wizards whose answers lead into wizard 2 where they change the method ("Anything you'd do differently on the next one?" → *Yes* → wizard 2, step 1).

**4. Make it a way of working** (at the end of a goal; §8's Make it a routine)
1. Which of these would be different next time? (the goal's own words, as ticks: "beginners at home", "fitness website")
2. What would you call them in general? (a type chosen in plain words: "who it's for" → `aim`)
3. What would you call this way of working? → a routine with those as what it starts from

What a wizard never asks: a name in braces, "takes", "gives", "signature", "routine", "slot", "for each", "carry". Signatures are set by the wizards (a new way is made to fit its place); carries are set by the skeletons (each fix starts from the latest draft).

### 14.3 What this changes

- **Slice 5** (the Goals page) includes wizard 1 and the one-step view in plain words. **Slice 6** is wizard 2 and the checkpoints. **Slice 7** includes wizard 4. Slice 4 (the starters ship) is unchanged.
- **The phrasebook** (14.4) comes first, in slice 4, because the starters' steps and every wizard read through it.
- **Routines' editor is unchanged** by this: it is the technical view, and Goals never sends a person there (an "Open in Routines" link may sit at the very end of a menu; open question).

### 14.4 The phrasebook (proposed; to review)

A table in `src/goals/phrases.js`, with tests: for each type and each qualifier, a plain phrase in the forms the screens need ("your …", "the …", plural, and the line shown when choosing). Examples:

| Name underneath | Choosing it | In a sentence | Plural |
|---|---|---|---|
| `question` | "A question you want answered" | "your question" | "your questions" |
| `question · open` | "Something still unanswered" | "the open question" | "the open questions" |
| `question · sub` | "A smaller question" | "the smaller question" | "the smaller questions" |
| `finding` | "Something you found out" | "what you found" | "what you found" |
| `counterpoint` | "Something that cuts against it" | "the counterpoint" | "the counterpoints" |
| `criterion · done` | "What 'done enough' means" | "what 'done enough' means" | — |
| `criterion · limit` | "How much time or effort" | "your limits" | — |
| `doubt · method` | "Something you'd do differently" | "what you'd do differently" | — |
| `draft` | "A version in progress" | "the latest draft" | "the drafts" |
| `piece` | "The finished thing" | "the finished piece" | — |
| `strength` | "Something that's working" | "what's working" | "what's working" |

---

## 13. Worked example: a research document on fitness advice on YouTube

A simulation of one person's run, written as it would go. The routines are what that person might have in Routines; the findings are **made-up placeholders** to show the flow, not claims about YouTube.

### 13.1 The routines

Each is a short list of steps; types in braces.

**Research a topic** · takes question · gives piece

1. What do you want to know? → `{question}`
2. What do you expect to find? → `{hypothesis}`
3. Break the question into smaller ones. → `{question · sub}`
4. For each `{question · sub}`: **Answer a question** → collects `{finding}`, `{counterpoint}`, `{question · open}`
5. Check each hypothesis against the findings: **Weigh** → `{claim}`, `{counterpoint}`, `{doubt}`
6. Is the main question still the right one? → `{question · revised}` (none, or one)
7. For each `{question · revised}`: **Research a topic** → `{piece}`
8. For each `{question · open}` you can still take on: **Answer a question** → more `{finding}`
9. **Write it up** → `{piece}`: claims with the findings behind them, counterpoints, what is still open
10. What would you do differently next time? → `{doubt · method}`

**Answer a question** · takes question · gives finding, counterpoint, question · open

1. Can it be broken down? → `{question · sub}` (none if not)
2. For each `{question · sub}`: **Answer a question** *(itself)*
3. Where would the answer be? → `{source}`
4. For each `{source}`: ▤ **how you read a source** *(open place)*
5. What do the findings say together? → `{finding}`
6. Where do they disagree? → `{counterpoint}`
7. What is still unanswered? → `{question · open}`

**Read a video** · takes source · gives finding, quote, doubt — one way to fill "how you read a source"
1. Who made it, and what do they sell? 2. The main advice, in one line → `{finding}` 3. Their exact words on it → `{quote}` 4. Does it cite anything? 5. What makes you doubt it? → `{doubt}`

**Read a paper** · takes source · gives finding, quote — another way to fill it

**Sample and tally** · takes question, criterion · gives data, experiment result — for questions about "how common is…"

**Weigh** · takes hypothesis, finding · gives claim, counterpoint, doubt

**Write it up** · takes claim, finding, counterpoint, question · open · gives piece

### 13.2 The run

**Top goal.** You start a goal: "A research document on the state of fitness advice on YouTube", gives *piece*, method *Research a topic*.

> question: Is popular fitness advice on YouTube sound, and where does it go wrong?
> hypothesis: Most popular advice on training is sound; advice on supplements and fat loss is worse.
> hypothesis: Sponsorships shape what gets recommended.
> question · sub:
> 1. What does popular fitness advice on YouTube actually say?
> 2. How does it compare with established guidelines?
> 3. What are the creators paid to promote?

The screen's tree now has three sub-goals, each labelled with its question, and each showing *takes question · gives finding, counterpoint, question · open*.

**Sub-goal 1: what does popular advice say?** *Answer a question* runs.

- Broken down? You give none.
- Where would the answer be? *source*: "Top results for three searches: beginner workout, lose belly fat, best supplements".
- That source is a set of videos, so you swap the method for this question: instead of reading each, *Sample and tally* (criterion: "main claim of each of the first ten results"). The open place's fitting routines were listed first; *Sample and tally* fit because the question and a criterion were both available.

> data: 30 videos, each with its main claim *(placeholder)*
> finding: Training videos mostly recommend full-body routines two or three times a week. *(placeholder)*
> finding: Fat-loss videos often promise spot reduction. *(placeholder)*
> question · open: Do my results match what a logged-out viewer sees?

**Sub-goal 2: how does it compare with guidelines?** It breaks down:

> question · sub: 2a. Strength training advice? 2b. Fat-loss advice? 2c. Supplement advice?

Each is *Answer a question* again, one level down; the path reads **Fitness advice on YouTube › question: How does it compare… › question: Fat-loss advice?** Here the sources are papers and guidelines, so the open place is filled with *Read a paper*.

> 2a finding: Matches the guidelines you read. *(placeholder)*
> 2b finding: Spot reduction is not supported by the studies you found. *(placeholder)*
> 2c finding: Most supplements recommended have weak evidence; a few have strong evidence. *(placeholder)*

Back at sub-goal 2, step 6, "Where do they disagree?":

> counterpoint: Sub-goal 1 suggested training advice is sound, but the most-viewed fat-loss videos contradict the guidance.

That is a conflict between siblings, caught by a step of the routine, as a value.

**Sub-goal 3: what are creators paid to promote?** You read four videos with *Read a video*. Its first step, "Who made it, and what do they sell?", keeps turning up sponsors, and you notice *Read a paper* has no such step. **Change this step** on *Read a paper*: you add "Who funded it?" with the reason "sponsorship matters for papers too". From here on, every paper read in this goal asks it; so will any later goal that reads papers.

> finding: Three of the four videos are sponsored by supplement brands. *(placeholder)*
> doubt: Four videos is not enough to say anything general.
> question · open: How common is sponsorship across the 30 sampled?

**Back at the top: Weigh** (step 5) takes the hypotheses and every finding:

> claim: Training advice in popular videos broadly matches the guidelines. *(evidence: 1, 2a)*
> claim: Fat-loss advice, not supplements, is where popular videos go most wrong. *(evidence: 2b, the counterpoint)*
> counterpoint: Supplement advice is mixed, not uniformly bad (2c).
> doubt: The sample came from one person's searches.

**Step 6, still the right question?** The weighing shows the interesting part is the gap between training and fat-loss advice, so:

> question · revised: Why is fat-loss advice on YouTube worse than training advice?

That is a list of one, so step 7 runs *Research a topic* on it, one level down, as its own sub-goal with its own hypotheses, sub-questions and output. (Had you left it empty, step 7 would have passed straight through.) Say its output is a short piece: "Fat-loss videos get more views when they promise faster results; the guidelines cannot compete on that." *(placeholder)*

**Step 8, open questions.** Two are open: logged-out results, and how common sponsorship is. You take on the second (*Sample and tally* over the 30 videos you already have) and leave the first:

> data: Sponsorship disclosed in 11 of 30. *(placeholder)*

**Step 9, Write it up**, takes everything typed so far and gives the piece:

> piece: "Fitness advice on YouTube: sound on training, weak on fat loss" · link to the document · v1
> The document's last section lists what is still open: *Do logged-out results differ?* and the doubt about the sample.

**Step 10, what would you do differently?**

> doubt · method: I should have sampled logged-out from the start.

You turn it into a change: *Sample and tally* gets a first step, "Search logged out, in a private window". Its reason records this goal and run.

### 13.3 What the record holds

- **Outputs:** the data (both tallies), each finding, the counterpoints, the claims, the revised question's piece, and the piece v1, each typed, with its goal and run.
- **The method:** *Read a paper* v2 (who funded it), *Sample and tally* v2 (search logged out), each with its reason.
- **What made more work, and how:** a counterpoint between siblings (step 6 of *Answer a question*), a revised question (step 6 of *Research a topic*, a list of one), two open questions (one taken on, one left in the piece). No button decided any of it.

### 13.4 Where it goes next

- **Iterating:** a later goal, "Revise the YouTube document", with *Revise a piece* (takes piece, counterpoint, question · open) is offered piece v1 and the open question about logged-out results.
- **Elsewhere:** a goal "Is nutrition advice on TikTok any better?" uses *Research a topic* as it is. Its *Sample and tally* already searches logged out, and its *Read a paper* already asks who funded it. Its Weigh step is offered "claim: training advice matches guidelines" as an earlier claim, because the step takes claims.

### 13.5 Walking away

You stop halfway through sub-goal 2b and close the app. After a reload, Home's Pick up shows "Goal: fitness advice on YouTube · at: Fat-loss advice? · Read a paper", with Set aside. Opening it puts you back on the step with the tree, the values and the outputs as they were. If you had stopped at the open place before choosing a way to read a source, it opens there, asking.
