# Pursuits: design and a walkthrough

**Status:** proposed design, 2026-11-30. Nothing here is built. The direction is roadmap Revision 47; the points Miguel decided are quoted there. Anything below not quoted there is a proposal and is marked so in §9.

## Contents

1. What Pursuits is
2. What it is not
3. The model: pursuits, the Pursue routine, open places
4. Fit: when a routine can fill an open place
5. Integration and the four verdicts
6. Outputs and the track record
7. Refining the routine during the work
8. What the engine has, and what it needs
9. Decided, proposed, open
10. Lifecycle (the `CLAUDE.md` questions)
11. Slices
12. Walkthrough: a fitness website

---

## 1. What Pursuits is

A tool for producing something you want (a site, an essay, an answer, a decision) by breaking it into smaller pursuits, each of which feeds its result back to the one above, until the first one produces the thing.

It is Mindstream's opinionated tool. The other tools stay neutral; this one takes a stance on how to work:

- **Everything is inputs and outputs.** Every pursuit says what it takes in and what it owes the pursuit above it. At every step you can see both.
- **Every pursuit ends in an output** that feeds back up, and the first pursuit's output is the thing you set out to make.
- **Integration can make more work.** When results come back, you check them against what was owed, and that check can add pursuits, change how you work, or send a sharper question up.
- **The method improves while you use it.** The routines you plug in are edited in the middle of the work, so later pursuits, in this run and others, use the better version.
- **There is a record.** Every output, and every change to the method, is kept with the run that produced it.

It teaches computational thinking (functions, parameters, recursion, map and reduce, interfaces) without using those words. The structure is the lesson.

It works on the same routines as Routines and runs them on the same engine as Focus. Focus is a stepper: one step in view. Pursuits shows the structure: the tree of pursuits, what flows between them, and where you are in it.

## 2. What it is not

- Not a media store. An output is words and a link (Revision 47: "I wouldn't want to start supporting multimedia formats").
- Not a generator. The app shows structure, fit and history; you do the thinking. It never proposes a sub-pursuit, a verdict or a conflict.
- Not a second library. Routines live in Routines; Pursuits reads and edits them there.
- Not a replacement for ThinkPad or Focus. A step that needs room to think is sent to ThinkPad; a routine can still be run plainly in Focus.

## 3. The model

### 3.1 A pursuit

A pursuit is anything that feeds back into the one above it: "an investigation, an artifact, a result, a feeling, or anything that circles or feeds back into the parental context" (Miguel). It has:

| Part | What it is | Example |
|---|---|---|
| Aim | What you set out to do, in your words | "A fitness website" |
| Kind | What sort of thing it gives back, in your words | an artifact, a question, a decision |
| Outcome | What it owes the pursuit above it | "A site where a beginner at home picks a plan and tracks it" |
| Takes | The values it uses from above | `{audience}` |
| Way | The routine that does it, or "break it down further" | Sketch, build, check |
| Pursuits | Its smaller pursuits, if broken down | Homepage, Plans, Tracker |
| Output | What it gave back: words and a link, with the run and date | "Homepage v1, staging.example.com" |
| Verdicts | Each integration round and what it decided | gap: added "Plan picker" |

### 3.2 The Pursue routine

The process is itself a routine, "concrete enough to not necessarily be expressed in terms of computational thinking, but … abstract enough where the user can take it and tailor it" (Miguel). Steps 1, 2 and 5 are its fixed shape; steps 3 and 4 are open places.

**Pursue** (asks `{aim}`, gives `{result}`)

1. **Frame.** What does `{aim}` owe the pursuit above it, and what kind of thing is it? → `{outcome}`
2. **Break down.** What smaller pursuits get you there? → `{pursuits}`, a list. Each item can carry its own way. An empty list means "this is small enough to just do".
3. **For each `{pursuit}`:** if it carries a way, `▤ {way}` (**open place: how you do this kind of thing**); else **Pursue** it, one level down. Collects `{results}`. *(map)*
4. `▤ {integrate}` (**open place: how you combine**): the siblings' results side by side; conflicts caught here; one `{result}`. *(reduce)*
5. **Verdict.** Done, gap, re-strategize or redefine (§5).

### 3.3 Open places

An open place is a step whose routine is a value. The engine has it already (`▤ {name}`, P-108): the step runs whatever routine the value holds and, when nothing gave it one, asks for one when the run reaches it. A list's items can each hold a routine too, which is how each sub-pursuit carries its own way.

Filling an open place is choosing a routine: one you wrote, one from the library, or a new one written on the spot. "Re-strategize" is filling it differently.

## 4. Fit

"Relevance is determined by interface" (Miguel). A routine's interface is read from its words already (`callIO`): the names it asks for and the names it gives.

**Proposed rule:** a routine fits an open place when

- it asks for nothing the place cannot give it (each name it asks is available there, by the same name, or joined with "as", which the engine's bindings already support), and
- it gives at least what the place needs (the names the steps after it read).

What the screen shows:

- When choosing a routine for a place, the routines that fit come first, each with its "takes … gives …" line. A routine that does not fit can still be chosen; the line says what it lacks ("needs `{audience}`, not given here"), and the run asks for that value when it gets there.
- A name is matched by its words (`nameKey`). Two routines can use one name for different things ("analysis"); the offer names where a value came from ("audience, from Pursue · fitness website") so you can tell them apart. No type system beyond that.

This is advisory, never a refusal: the person decides. It is the one place the tool does more than show, and it only compares names.

## 5. Integration and the four verdicts

Without integration able to make more work, "there's actually no way to ensure that the integration step will produce anything" (Miguel). After step 4, the verdict changes the state:

| Verdict | What it changes | Then |
|---|---|---|
| **Done** | The output is recorded and handed up | The level ends; the one above carries on |
| **Gap** | Pursuits are added to `{pursuits}` | Step 3 goes through the new ones; step 4 runs again with all results, old and new |
| **Re-strategize** | A way is changed: a different routine in an open place, or the routine itself edited (§7) | The pursuits it affects run again; others keep their results |
| **Redefine** | The outcome is wrong or cannot be reached as framed | The level ends with a **sharper question** instead of an output, handed up; the level above integrates it like any result and gives its own verdict |

A sharper question is a legitimate result in Mindstream (a level ends "in a call or a sharper question"). Redefine goes up one level at a time; each level above decides whether to absorb it or pass it on (proposed).

**Spinning.** Each round must change something: a pursuit added, a way changed, or the outcome redefined. A round that changes nothing is marked "nothing changed this round" (proposed: marked, not refused; sometimes another plain round is the honest step).

**Conflict.** When siblings' results disagree, integration shows them side by side. Deciding what conflicts, and what to do about it, is the person's. A conflict is usually resolved by a decision (the result), or turns into a gap (a pursuit to settle it) or a redefine.

## 6. Outputs and the track record

An output is **words and a link, with the date and the run and level that gave it**. It is a snapshot: what it was when recorded. The app cannot see behind a link; if the site behind it changes, the output still says what it was (the same reading as ThinkPad's connections, Revision 21).

A pursuit can give several outputs, one per name its routine gives (proposed). Iteration is a run that takes an earlier output as its input: "Refine the homepage" asks `{homepage}`, and the pursuit offers "Homepage v1". Over time the record reads as two chains side by side:

- the artifact: v1 (run 1) → v2 (run 2) → v3
- the method: Sketch, build, check v1 → v2 ("added: what equipment do they have?", during run 2)

Values given in earlier runs are offered wherever a routine asks for the same name, newest first, with where each came from (proposed). That is how a lesson resurfaces where it is relevant: by interface, not by topic.

## 7. Refining the routine during the work

"Reflection is applied to the routine itself" (Miguel): not a reflection step, but editing the routine so that later executions show the learning.

- **Change this step**, on the step you are on, edits the routine it belongs to without leaving the pursuit. Today editing from a running run pauses it (P-101); in Pursuits the edit is one action and the run carries on (proposed).
- Because runs read routines as they are now, a pursuit entered after the edit uses the new version, in this run too. The learning shows within the same pursuit (inferred from the engine; to confirm with a test).
- Each change keeps a line saying why, and the run and step it was made from (proposed; this tool is opinionated, so the Revision 8 rule that notes belong to the run does not bind it).
- **Make it a routine** at the end of a pursuit: its concrete words can be lifted into named inputs ("beginners who train at home" → `{audience}`), so the run becomes a method used elsewhere (proposed).

## 8. What the engine has, and what it needs

**Has (checked in the code):**

| Need | Engine |
|---|---|
| A routine that calls itself | calls, `MAX_DEPTH = 64` (`run.ts:32`); levels named by what they were called with (`runPath`) |
| Inputs and outputs from words | `callIO`; bindings `with {x}`, `{y} as x`, asked when it runs |
| Base case | For each passes straight through an empty list (`foreach.test.ts:250`) |
| Map and reduce | For each collects one result per item |
| Open places | `▤ {name}`, list items holding routines (P-108) |
| The record | every value given, with its path, and a snapshot of the routines, on an ended run (`record.ts`) |

**Needs:**

1. **Integrate again.** A gap verdict has to send the run back through For each for the new pursuits and keep the results already collected. Today Repeat from here clears what the repeating part gave (`placeValues.test.ts:112`), and a run's list can grow only while For each is still going through it (`keptlists.test.ts:93`). An engine change, test first, ported tests unchanged.
2. **A verdict that branches.** Revision 29's default is that a decision does not branch. Pursuits overrides it for its own verdict step, which is the tool's, not a general routine construct.
3. **Fit.** A pure function on `callIO`: does this routine fit this place, and what does it lack.
4. **Values across runs.** A read over ended runs' records: the latest values for a name, with where they came from.
5. **Edit without pausing.** One store action that applies a Plan edit and leaves the run where it stood.

## 9. Decided, proposed, open

**Decided by Miguel (Revision 47):** it is a tool on the shared routines; opinionated; relevance by interface; reflection applied to the routine; outputs kept by reference, not media; every call produces an output and integration can make more work; the process is a routine with open places; its own structured view, not Focus; first tried on a fitness website.

**Proposed here:** the Pursue routine's five steps; the fit rule; the four verdicts and their effects; Redefine one level at a time; spinning marked, not refused; several outputs per pursuit; values offered across runs by name; the reason kept with a routine change; Make it a routine; the slices in §11.

**Open:**

1. Kinds of pursuit: free words with suggestions (proposed), or a fixed list?
2. The library for open places: the same Routines library filtered by fit (proposed), or routines marked as ways and integrations?
3. The tool's name on screen. "Pursuits" is a placeholder.
4. Does this tool replace slice 8 (the creative-pursuit template)?
5. Is the Pursue routine fixed, or can a person copy and change its shape too?

## 10. Lifecycle

The `CLAUDE.md` questions, answered for the new things.

| Thing | How it ends, and by which control | Found again after a reload | Listed where, ended from there? |
|---|---|---|---|
| A pursuit (the top one) | **Done** when its verdict is done (output recorded); **Set aside** (kept, can be taken up again, with Undo); **Remove** (with Undo, never hard-deleted) | Pursuits page, newest first | Home's Pick up: "Pursuing: fitness website · at Homepage". Set aside from the row (with Undo); Done and Remove where it opens |
| A sub-pursuit | Its verdict (done, or redefine, which ends it with a sharper question); **Set aside**, which hands up "set aside" and the level above integrates that | Inside its pursuit | Not listed on its own; its pursuit's row stands for it |
| An integration round | A verdict; leaving halfway keeps the round open at step 4 | The pursuit opens at it | Through its pursuit |
| An open place waiting for a routine | Choosing one, or setting the pursuit aside | The pursuit opens at it | Through its pursuit |
| An in-place edit of a routine | One action with Undo; no draft is left open | n/a | n/a |
| A request to ThinkPad from a step | `answer` from ThinkPad, or `decline`; the pursuit set aside or removed cancels it (`cancelOrphans`) | ThinkPad's thread, and the step shows "waiting on ThinkPad" | Home's "Waiting on …" row with Stop waiting |

**Dependencies:**
- A routine in an open place is removed: the place reads "(removed)" (the engine does this already) and asks for another; recorded outputs keep their snapshot.
- A pursuit is removed: requests it made are cancelled; outputs offered to other runs stay in those runs' records (snapshots), and are no longer offered for new ones.
- A run is ended from Focus while a pursuit is in it: the pursuit shows the level as ended with no output and asks for a verdict.

Prefer Set aside over Remove everywhere. Each slice adds its flows to `e2e/leave-halfway.cjs`: start a pursuit and walk away; walk away at an open place; walk away mid-integration; remove a routine a pursuit uses.

## 11. Slices

Each leaves the app working, has an exit test with both halves, and declares its actions in `src/pursuits/lifecycle.js`.

1. **Pure domain, no screen.** The pursuit model (create, output, verdict, set aside, remove) as pure reducers; `fits(place, routine)` on `callIO`; values across runs from records. Tests only.
2. **Integrate again in the engine.** A failing test first: a For each given new items after it finished goes through them, and what it collected stays. The fuzz tests keep passing.
3. **The Pursue routine and a plain Pursuits page.** The tree of a pursuit with each pursuit's takes and gives, outputs recorded as words and a link, the four verdicts. Home row. Exit test: run "A fitness website" two levels deep, record an output, reload, find it; then start one and back out at an open place, and set it aside from Home.
4. **Fit when choosing a routine.** Fitting routines first, what a non-fitting one lacks.
5. **Change this step, in place**, with its reason and Undo; the version chain on the pursuit.
6. **Earlier outputs offered by name**, and **Make it a routine**.

Slice 1 is useful without a screen and settles the fit rule against real routines; it can start before the open questions are answered.

---

## 12. Walkthrough: a fitness website

Written as it would go, with what the screen shows. Where today's engine cannot do a step yet, the note says which need in §8.

### Start

You tap **New pursuit** and type "A fitness website". Pursue starts with `{aim}` = "A fitness website".

**Frame.** The step asks what this owes and what kind of thing it is. Nothing above it, so it owes you:

> `{outcome}`: A site where a beginner training at home can pick a plan and keep track of it.
> kind: an artifact

The screen's top line now reads: **A fitness website** · takes nothing · gives `{result}`: an artifact.

**Break down.**

> `{pursuits}`:
> 1. Who exactly is it for? (a question) · way: *Ask three people*
> 2. What plans should it offer? (a question) · way: break down further
> 3. Homepage (an artifact) · way: *Sketch, build, check*
> 4. Progress tracker (an artifact) · way: *Sketch, build, check*

The tree shows four rows under the top, each with its way. *Ask three people* and *Sketch, build, check* are routines you already had in Routines; when you chose them, they were listed first because they fit: *Ask three people* takes `{question}` and gives `{answer}`; the place gives `{pursuit}` as `question` and needs a result.

### Pursuit 1: who is it for (a question, by research)

*Ask three people* runs. Its steps: who to ask, the question in one sentence, their answers, what they agree on.

> `{answer}`: Beginners at home with no equipment and about twenty minutes a day.

**Output recorded:** "Audience: beginners at home, no equipment, 20 minutes" · link to your notes · run 1. The row turns to done, and from here on the tree shows `{audience}` available to everything below the top.

You add a step to *Ask three people* while you are here: "What would make them stop using it?" (§7). The routine is now version 2, with the line "added during A fitness website, pursuit 1: the answers kept missing why people quit".

### Pursuit 2: what plans (a question that produces questions)

It has no way of its own, so Pursue runs one level down. The path reads **A fitness website › pursuit: What plans should it offer?**

**Frame:** owes the top "which plans, and how long each is". **Break down:**

> 2a. What do existing apps offer? (research) · way: *Compare three*
> 2b. What can I write and keep up? (exploration) · way: *Try it for a week*

Both run. Their results:

> 2a: Most beginner programmes run twelve weeks, three sessions a week.
> 2b: I can write and test four weeks of sessions, not twelve.

**Integrate.** The two results sit side by side. They conflict: the research says twelve weeks, what you can make says four. You decide:

> `{result}`: A four-week starter plan, repeated with a step up in difficulty each time.
> kind: a decision

**Verdict: done.** The output goes up to the top: "Plans: four-week starter, repeated with progression".

### Pursuit 3: homepage (an artifact), and a re-strategize

*Sketch, build, check* runs with `{audience}` and the plans decision in view (its values row shows both, and where each came from). Its steps: sketch it on paper, build it, check it against the outcome.

You skip "sketch it on paper"; you never do it. Rather than skip it again, you tap **Change this step** and rewrite it: "Find a page you like and copy its layout". Reason: "I never sketch; copying a layout gets me started faster". *Sketch, build, check* is now version 2.

> Output: "Homepage v1" · staging.example.com · run 1

### Pursuit 4: progress tracker, and a redefine

*Sketch, build, check* runs again, and it opens with "Find a page you like and copy its layout": the change you just made shows up in the next pursuit that uses the routine. This is the learning carried forward within the same pursuit.

Building it, you find that keeping track needs somewhere to keep it: accounts, a database, sign-in. That is far more than the outcome assumed.

**Verdict: redefine.** The pursuit ends with a sharper question instead of an output:

> Does the site need accounts, or can progress live in the browser?

It goes up to the top level, which integrates it with the other results.

### The top integrates: a decision, a gap, then done

**Round 1.** The results side by side:

> 1. Audience: beginners at home, no equipment, 20 minutes
> 2. Plans: four-week starter, repeated with progression
> 3. Homepage v1 (link)
> 4. A sharper question: accounts, or the browser?

You answer the question as part of integration: progress lives in the browser, no accounts. That redefines pursuit 4's outcome ("a tracker that keeps progress in this browser"), and you check the whole against the outcome. Something is missing: nothing helps a beginner choose where to start.

**Verdict: gap.** Two changes:

> 4. Progress tracker: outcome redefined, runs again
> 5. Plan picker (an artifact), added · way: *Sketch, build, check*

*(Needs §8.1, integrate again: going back through For each for the changed and added pursuits while keeping results 1 to 3.)*

**Round 2.** Pursuits 4 and 5 run (both open with the copied-layout step). Their outputs come back. Integrate:

> `{result}`: Fitness site v1: homepage, four-week plan, plan picker, tracker in the browser · fitness.example.com
> kind: an artifact

**Verdict: done.** The top pursuit's output is the thing you set out to make. Round 2 changed things, so it is not marked as spinning.

### What the record holds afterwards

- **The artifact chain:** Homepage v1 → Fitness site v1, each with its run and date.
- **The method chain:** *Ask three people* v2 (asks why people quit), *Sketch, build, check* v2 (copy a layout first), each change with its reason and the pursuit it came from.
- **The verdicts:** one conflict decided (twelve weeks vs four), one redefine (accounts), one gap (plan picker).

### Make it a routine

At the end you tap **Make it a routine** on the top pursuit. The tool shows the concrete words that could become inputs: "beginners at home, no equipment, 20 minutes" → `{audience}`; "fitness website" → `{thing}`. You keep both. The result is a routine, *Make {thing} for {audience}*, whose open places are still open.

### Later, elsewhere

Months later you start "A newsletter about home training". Its Frame step asks `{audience}`, and the tool offers the earlier one: "Audience: beginners at home, no equipment, 20 minutes · from A fitness website, run 1". You take it and change "20 minutes" to "short reads". *Sketch, build, check* v2 is offered for the first issue, because it fits. The method carried over by its interface, without anyone saying "function".

### Walking away halfway

You stop in the middle of pursuit 2b and close the app. After a reload:

- Home's Pick up shows "Pursuing: A fitness website · at: What can I write and keep up?", with **Set aside** on the row.
- Opening it puts you back on that step, with the tree, the values and the outputs as they were.
- Had you left it waiting at an open place (no routine chosen yet), it opens at the place, asking.
- Setting it aside from Home keeps everything and removes the row; Undo brings the row back; Pursuits lists it under "Set aside", where it can be taken up again.
