# Goals: what five personas found, and slice 6 reshaped

2026-12-01. Five personas walked Goals as built (slice 5, `master` at `3d88188`), over the screens recorded from the real
implementation (`goals-sim/screens-*.md`); each report is in `goals-sim/persona-*.md`. The simulations read the
screens and the routines' source; none drove the app in a browser. Claims checked against the code are marked
**checked**; the rest are the personas' judgement.

| Persona | Goal | Kind | Where they'd give up |
|---|---|---|---|
| Maya, 34, hobby songwriter, 20-minute evenings on the sofa | A two-minute birthday song | Make | The second "Fix a part" (screens 30 to 33): the same four questions about a fix, again |
| Dev, 27, junior developer, likes to tweak | A fitness website, then a newsletter | Make, twice | Finishes (about 55 screens); the detours to change the method cost him most |
| Priya, 21, student, two-week deadline | A research document on fitness advice on YouTube | Find | Works around it: about 150 to 250 screens; citations kept outside the app |
| Tom, 41, accountant, commuting, interrupted | Whether to retrain as a nurse | Decide | Screen 9: his four options became one |
| Rosa, 58, retired teacher, new to apps | A balcony vegetable garden | Make (60% sure) | Screen 13: she has to leave the app for months, and nothing waits for her |

## What works

- **The questions themselves.** Every persona singled out prompts that changed how they thought: "Rough is the point"; "Which part are you least sure about?"; "compare it to nothing, not to perfect"; "an ordinary week"; "imagine it went wrong, then the smallest check you could do now"; "find out ___ so that ___"; "follow it back"; "could both be true for different people?". The grounding in practice shows.
- **Their own words come back** when they matter ("verse 2. always verse 2."; Tom's fear; Priya's day-one guess at screen 75).
- **"Starts from / Ends with"** reads, for Dev, like a signature, and for Priya, like her literature-review template. Maya and Rosa mostly ignore it; nobody finds it confusing.
- **One step at a time, place kept** across days and devices; Home's row brings them back; the wizard is short and pleasant.
- **Recursion is visible to those who look** (Dev: splitting a fix, breadcrumbs like a call stack) and invisible to those who don't, which is the intent.

## What breaks (ranked by how many personas it stopped, and how hard)

1. **Questions with nowhere to answer** (all five). Steps that ask but give no value have no box: 7 in Make, 38 in Find, 2 in Decide (**checked** against the recording). "Write it down" (Make 14), "copy their exact words, with where you found them" (Find 27: Priya's citations are lost), "cross off the rest", "put it in order" (Decide 3: Tom's ranking is never kept). What a person thinks there is thrown away.
2. **Several things, one box** (Maya, Tom, Dev, Priya). Only a list the routine goes through says "one per line"; every other box takes one answer, even "two or three things" or "list every way you could go". Tom's four options became one option (**checked**: Decide's option field is a plain field); Maya's line breaks silently decide how many fixes she gets.
3. **No way to wait for real life** (Maya, Tom, Rosa). "Put it away overnight", "shadow a nurse", "check the sun for a week", "come back in March": the only control is Next. Set aside hides the goal from Home exactly when a reminder is needed.
4. **Too many screens, too much repetition** (Maya, Priya, Rosa). Make 47, Find 124 to 250, Decide 36 (**checked**). About three screens in five keep nothing (Begin screens and boxless questions). Each fix asks four questions about itself; each source seven; each option three. The wizard's "done enough" and "time" are asked again (Make 5, 8), worries twice (7, 9), the outline twice (3, 6).
5. **Changing the method is a technical detour** (Dev; the others would never try). Look underneath opens the top routine, not the one the step is in, has no way back to the goal, and shows braces and typed names. Nothing says whether a change reaches this goal or only the next. "What would you do differently?" (the last step) is kept and never used.
6. **Little context on return** (Tom, Rosa, Maya). The step, but not why, not what they are waiting on, not how far along; typed text is lost on Back or a reload (**checked**: an answer is saved only on Next).
7. **Labels leak the routine's inner names** (Dev, Priya). Inside a fix, "Starts from: your aim" (the problem being fixed is passed in as the routine's `aim`); inside a sub-question, "your question" points at the main question (**checked**: goalView phrases the callee's own names, not what the call passes).
8. **The kinds don't fit everyday goals, and can't be changed** (Rosa, Maya). A garden is making, finding out and deciding; Make has no step for finding out (Rosa's "what grows in morning sun?" is asked at 7 and next used at 18, after planting). The words assume a writer or programmer: draft, link, stand-ins, on a copy, the source, send/post/print/hang. A tune is a voice memo.
9. **The plan is the method, not their plan** (Priya, Tom): it shows "For each of the big problems: Fix a part", not their three problems and how many are left.
10. **Earlier work doesn't carry over** (Dev): his audience, sources and lessons don't reach goal 2; "Start from how I did…" and "Start the usual way" give the same routine (**checked**).

## What they wanted to change in the method (the input to slice 6)

| Change | Who | Where |
|---|---|---|
| Skip a step from now on (the overnight wait; "who pays for it" for peer-reviewed papers; the fix's meta-questions) | Maya, Priya, Dev | Make 16, 22–25; Find 21 |
| Add a step every time ("check it on a phone", "practise it", "note the citation", "talk it over with Sarah") | Dev, Maya, Priya, Tom | Make 25; Find 27; Decide 11 |
| Do the hardest part first; reorder | Maya, Dev | Make 10, 19 |
| Wait, or come back later, with a reminder | Maya, Tom, Rosa | Make 13, 16; Decide 11, 27 |
| Do this part a different way (part by part; words apart from tune; papers apart from videos) | Maya, Priya | Make 10; Find 21 |
| Change the kind of goal, or add a finding-out part to a making goal | Rosa | wizard; Make 7 |

Dev's detours (Look underneath → Edit → Save → back) never lost his place; one change reached the goal he was in (a step added inside the fix, entered again later), the rest only the next goal, and nothing said which.

## Slice 6, reshaped

The plan was "Change how this goes" (wizard 2) and checkpoints A and C. The simulation says two things first: a goal must hold up before it can be changed (findings 1 to 4, 6, 7 broke every walk), and the changes people want are few and concrete (the table above). So slice 6 becomes two:

**6a. Make a goal hold up** (the routines and the screen; no new concept)
- Every question has a box. Steps that ask give a value; steps that only instruct say so, and are fewer.
- A box that takes several things says "one per line" and keeps them as several (a step can be marked as giving a list).
- Waiting is real: a step that needs time or the world is a wait ("Put it away until tomorrow", "Shadow a nurse"), shown as "Waiting for…" with "It's happened", listed on Home as "Waiting: …" (not hidden), never blocking.
- Fewer screens: the wizard's answers are used, not asked again; duplicate questions merged; a fix asks one question about itself, not four; reading a source asks what matters for that kind of source.
- Typed text kept as you type; on return, a line on where you were and why ("Last time: …").
- Labels say what was passed in ("this problem", "this question"), not the routine's inner names.
- Words for everyday goals: the phrasebook and the starters' wording pass (draft → "your first go", link optional, no "on a copy").

**6b. Change how this goes** (wizard 2, from any step and from the last step's "What would you do differently?")
- The changes people asked for, as choices: *Skip this from now on*, *Ask something extra here, every time*, *Do this before / after*, *Wait here first*, *Do this part a different way*. Each says plainly whether it reaches this goal ("from the next time this comes up") or only the next.
- The change is made on the routine the step is in (not the top one), with a preview and Undo; "Look underneath" opens that routine too, with a way back.
- "What would you do differently?" leads into it; checkpoint A ("a piece came back") and C ("I'm stuck") follow the same wizard.

**Later:** changing a goal's kind, or a finding-out part inside a making goal (Rosa); the plan showing the person's own pieces and how many are left (Priya, Tom); earlier answers offered to a new goal (Dev); a voice memo or photo as an answer (Maya; outputs are words and a link by decision).

## After slice 6 (Revision 60)

Re-recorded the same way, with the same answers (`goals-sim/screens-*-after-slice6.md`):

| Goal | Screens before → after | Screens that keep nothing | Waits |
|---|---|---|---|
| Make something | 47 → 26 (24 in the app: the wizard's two answers are used) | 17 → 0 | 2 |
| Find something out | 124 → 51 | 73 → 0 | 1 |
| Decide something | 36 → 27 | 10 → 0 | 3 |

Addressed: findings 1 to 7 (6a), and the first five rows of the change table (6b: skip, ask extra, say differently, split, earlier, later, wait first). Not yet: "do this part a different way", checkpoints A and C, findings 8 to 10.
