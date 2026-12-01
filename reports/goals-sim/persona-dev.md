# Persona: Dev, and two goals of the same kind

Simulated against Goals slice 5 (`master` at `3d88188`): the wizard as built (`src/goals/GoalsPage.vue`), the 47 recorded screens of "Make something" (`screens-make.md`), and Routines' editor (`src/workflows/components/RoutineEditor.vue`, `src/runbook/routineViews.js`). Where I say what the engine does, I checked the code; where I could only infer it, I say so.

## Persona

**Dev**, 27, junior web developer. Structured, likes tools he can tweak, knows functions, parameters and recursion, and reads a screen the way he reads code: what goes in, what comes out, where the values come from. He works on a side project in the evenings at his desk and in short bursts on his phone.

- **Goal 1:** "A small fitness website for beginners who train at home."
- **Goal 2, after goal 1:** "A monthly newsletter for the same audience." This tests whether what he learned and changed carries over.

What he wants from the app is a method he can trust and reshape, and a place that remembers where he is between evenings.

## The walk

### Goal 1: the wizard

- **Aim:** "A small fitness website for beginners who train at home." **Kind:** Making something. **Done enough:** "Works on a phone; has a 4-week beginner plan people can follow without equipment." **Time or effort:** "Six weekends, free hosting, no backend." There is no "Have you done this before?" question, because this is his first goal.
- **Plan preview:** ten plain lines, among them "Shape it", "Get a rough one out", "Look at it fresh", "For each of the big problems: Fix a part", "Call it done" and "What would you change?".
- Dev likes it. It reads like a `main()` that calls named helpers. "For each of the big problems: Fix a part" is a map he recognises.
- The preview does not show that Fix a part can call itself. He finds that out later.
- The preview says "You can change how it goes as you work." He notes that and taps Start.

### Goal 1: the screens

- **Screen 1** is filled in and skipped. Good.
- **2 (Shape it, Begin).** The "Starts from: your aim / Ends with: your outline, what 'done enough' means, your limits, your early worries" header reads as a function signature, and he likes it at once. This is the app's best idea for him: he knows what this block owes the rest before he starts.
- **3.** "Say what it is and who it's for…" He types "A free, mobile-first site with a 4-week no-equipment plan for adults new to training at home." It ends with *your outline*.
- **4.** He types "Darebee (free plans, but overwhelming); NHS Couch to 5K (one clear progression); Fitness Blender (video thumbnails per workout)" as one line. The label "The source" is singular, and nothing says "one per line".
- **5.** "Set some limits." It is pre-filled with his wizard answer, so he taps Next. Fine, if redundant.
- **6.** "With *the source* in mind, what are the three to five big parts?" He writes "Landing page / 4-week plan page / single workout page with timer / exercise library / about" on one line, with slashes.
  - He notices this step also **ends with "your outline"**, the same name as screen 3. To him that is a reassigned variable: did his one-sentence description just get overwritten?
  - Nothing on screen says which one later steps will use. On screen 12 he sees "*your outline*" and can't tell which.
- **7.** "Least sure about?" He types "The workout timer on mobile Safari." It ends with *your early worries*.
- **8.** Pre-filled. Next.
- **9.** "Imagine it's finished and it didn't work out." He types "Nobody finishes week 1; it looks like every other fitness site." This *also* ends with *your early worries*, again a second write to the same name.
  - He also wonders why the pre-mortem sits *outside* Shape it, after "done enough", when it would shape what "done enough" means.
  - This is his first "I'd reorder that" moment.
- **10 (Get a rough one out).** It starts from *your outline, your limits*. Clear.
- **11.** "How long will you give this first go…? Pick a time you could manage today." **There is no field.** He wants to type "Saturday 10–14" and can't.
  - He reads it as a function that returns nothing: his time box is not kept, so screen 13 can't hold him to it.
- **12.** "What's the roughest whole version…?" **No field either.** This is where he would have written the walking-skeleton plan ("five static HTML pages, placeholder copy, no timer").
  - For a developer this is the most useful question on the route, and its answer is thrown away.
- **13.** "Go make it… Add a link when you're back." The real work: a whole Saturday. He comes back on Sunday on his phone; Home shows "At: Go make it…". The app held his place.
  - He pastes the GitHub Pages link. Good.
- **14.** "Where did you stop, and what would you do next? Write it down so it's easy to pick up." **No field.** The step tells him to write something down and gives him nowhere to write it.
  - Of all the screens, this is the one that most undermines "the app holds the context". He opens ThinkPad in another tab instead.
- **15 (Look at it fresh).** He likes the signature: draft, done enough, worries in; working, big, small out.
- **16.** "Put it away, overnight if you can." He has already slept on it (he came back Sunday). For a website, "fresh eyes" means *open it on a phone*, not wait a night.
  - He wants to replace this step. That is Detour 1.
- **17.** "What's working?" He types "Plan page structure; no-signup flow."
- **18.** "Check it against *done enough* and your worries." This one is good, because it quotes his own words back.
  - He types "Timer janky on iPhone; plan page is a wall of text on mobile; no clear 'start here'; typos in exercise names."
- **19.** "Which are about the whole thing?" The field is "The big problems", with **no "one per line"**. Yet this is the list the next part goes through one by one; the plan said "For each of the big problems".
  - He types "the timer, and the wall-of-text plan page, and no start-here" in one sentence. Because of the plan preview he suspects it should be a list and retypes it on three lines.
  - A person without his background would get one Fix a part for one giant problem.
- **20.** Small things: "typos".
- **21 (Fix a part, Begin).** The breadcrumb reads "the timer is janky on iPhone". "Starts from: this problem, the latest draft…". Clear: a function called with an argument.
- **22–23** both say **"Starts from: your aim"**, but the words say "fixing *the timer*".
  - Dev understands why: the parameter inside Fix a part is named `aim` and was bound to the problem. To anyone else it reads as wrong: the aim is the website.
  - The binding leaks through the plain-words layer.
- **23.** "Is fixing it one sitting's work? If not, list the smaller fixes." This is the recursion, and it is the strongest screen on the route. He lists "replace setInterval with requestAnimationFrame / wake-lock so screen stays on / test on Safari".
  - The breadcrumb then deepens ("the timer › Fix a part › wake-lock › Fix a part"). He sees the call stack, and enjoys it.
  - It is also **where he gets lost**. With three smaller fixes, each of which may split again, nothing shows how many remain at each level or where he will come back up. He sees one frame at a time with no stack depth and no "2 of 3".
- **24–28 (Make it better)** repeat for each smaller fix: options, choose, change on a copy, check.
  - At three nested fixes, that is three runs of "two or three ways you could deal with…" for one-line code changes.
  - Rewording "wake-lock so the screen stays on" into two or three options feels like ceremony. For small fixes he wants to go straight to "do it".
  - **25** "Starts from: what cuts against it" is the same label leak (`counterpoint` bound to the problem).
  - **27** "on a copy of *the latest draft*": for code he would use a branch, not a copy. The wording is generic but he maps it. Fine.
  - **28** "Did it break anything in *what's working*?" He loves this: a regression check against his own earlier answer.
  - He wants a fixed "Open it on a phone" step here in every fix. That is Detour 2.
- **29 / 38.** "Does the latest draft now leave you with *what this should leave you with*?" No field, no branch. If the answer is no, Next still moves on.
  - To Dev it is an `if` with no body. He expected "No → fix it again".
- **30–38** go the same way for the second and third big problems. By now he has seen the Begin screens (21, 24, 30, 33) many times. Each is one tap, but they add up on a phone.
- **39.** "Is this still what you want to make?…it can be a goal of its own." He types "A tiny timer PWA as its own thing." **Nothing offers to start that goal.** He has to remember to do it himself.
- **40–42 (Call it done).** 41 and 42 are yes/no questions with no field, which is fine for reflection.
- **43.** "Of *the small things*, *the small things* and *the small things*, which would anyone else notice?" His small things came from screens 20, 28 and 37, three separate notes, and they are run together into one sentence. In the recording they even show as the same item three times.
  - He reads the screen and can't tell which note is which.
- **44.** He pastes the live URL. Good ending.
- **45–47 (What would you change?).**
  - 46: "Starting with the rough whole version; the 'did it break what's working' check."
  - 47: "Skip the overnight wait; always test on a real phone; don't brainstorm options for one-line fixes; let me write my time box and where I stopped."
  - Then **Finish, and nothing happens with 47.** It is kept as an output. Nothing asks "change the method now?", and goal 2 won't show it. This is the slice-6 gap, felt at the exact moment it matters.

**Goal 1 in numbers:** about 55 screens with three small fixes, over three weekends. He finished. The method was right for a website at the top level (rough whole, look fresh, fix the big things). It was too heavy at the leaves (one-line fixes), and it never used his outline's parts.

### The detours (Look underneath, then Routines' editor)

What the trip is, concretely, from a goal step:

1. Tap ⋯, then **Look underneath**. Routines opens on **"Make something"**, his own copy, with ten rows. The header reads "Takes nothing · gives {aim}, {piece}, {next step}, {aim · revised}, {doubt · method}, {strength · method}".
   - Dev can read this. He also notes that this is exactly the jargon the Goals screens had hidden, and that the screens had called these "your aim" and "what you'd do differently".
2. The step he wants to change is almost never in "Make something" itself. It sits inside "Look at it fresh" or "Make it better".
   - In the editor those are **call rows only** (`routineViews.js`: "A routine it calls is its call's row only: its own rows are edited in it").
   - Their ⋯ menu has "Its {aim}…", Repeat from here, Move and Remove. **There is no "Open".**
3. So: tap **← Routines**. The list now holds his copied routines: Make something, Shape it, Get a rough one out, Look at it fresh, Fix a part, Make it better, Call it done, What would you change?. He finds the right one and opens it.
4. Tap **Edit**. Tap ⋯ on the row, then Remove, or Reword, or "Add a step" (which appends at the end) followed by "Move up" × n. Tap **Save**.
5. Getting back: there is no "Back to your goal". The browser Back button (twice, or three times) returns to `/goals?goal=…` with his place intact, because the run holds the step.
   - The footer offers **Resume**, which sends him to **Focus**, a different view of the same run. On a phone he has to know to use system Back or the nav, then open the goal again.

**Does the change reach the goal he is in?** The engine reads a routine fresh each time it is entered (roadmap: "an edit mid-run applies to calls entered after it", inferred and not yet confirmed by a test). So:
- a change to a part he has **already left**, or is **inside now**, is for next time;
- a change to a part still **ahead**, or to one entered again (Fix a part, Make it better), lands in this goal.

He can't see which case he is in before he goes. Editing the very call he is inside, for example removing screen 16 while on screen 16, is not something I could confirm is safe.

## Strengths

1. **"Starts from / Ends with" makes the inputs and outputs legible** (2, 10, 15, 21, 24, 40). For Dev it is a readable signature in plain words. It is the single best thing for "inputs/outputs awareness without jargon".
2. **The recursion shows and is useful** (23, then the breadcrumbs 21 → 24 → nested "› Fix a part"). Splitting a problem until it is one sitting's work is the right move for a website, and the breadcrumb is a readable call stack.
3. **His own words come back** (18, 26, 27, 28, 41). "Did it break anything in *Plan page structure; no-signup flow*?" is concrete and specific: a regression check from his own earlier answer.
4. **The place is held across days and devices** (13 → Home "At: Go make it…"). Look underneath and browser Back don't lose his step.
5. **The top-level shape suits a website**: a rough whole first (12–13, a walking skeleton), a fresh look, then the big problems first (19 vs 20). He would have done it in this order on a good day.
6. **His copy is his.** Goal 2's plan preview says "This is your own way of doing it, with whatever you've changed", and it is true (`startGoalRun` finds his "Make something" by name).

## Weaknesses and limits (ranked)

1. **Steps that ask for something and keep nothing** (11, 12, 14; also 29, 38, 41, 42).
   - 14 ("Write it down so it's easy to pick up") with no field contradicts "the app holds context".
   - 11 and 12 lose the time box and the skeleton plan, the two answers that make 13 achievable.
2. **Changing the method means leaving Goals for a technical editor, two levels deep** (every detour below).
   - Look underneath lands on the top routine. The step he wants is inside a called routine he can't open from there.
   - The editor speaks in braces and types ("{counterpoint · small}", "Gives a value…", "Carry from round to round…").
   - The way back is browser Back or Focus. §14 says Goals should never need this editor; today it is the only way.
3. **47's answer goes nowhere.** "What would you do differently next time?" is asked at the end and stored. Nothing asks to apply it, and goal 2 doesn't show it. The method improves only if Dev remembers to make the detour himself.
4. **The list the loop goes through isn't marked as a list** (19, "The big problems", with no "one per line"), and neither is 4 or 6.
   - The For each is the heart of the method. A person who writes their problems in a sentence gets one giant Fix a part.
   - 6's parts are never gone through at all: for a website, "for each page/part, rough it then fix it" is the natural structure, and the outline is just text.
5. **Parameter names leak through the plain words** (22, 23, 31, 32: "Starts from: your aim" while fixing a problem; 25, 34: "what cuts against it").
   - Dev decodes it. Anyone else is told the wrong thing.
6. **Two writes to one name with no sign of which wins** (3 and 6 both give *your outline*; 7 and 9 both give *your early worries*).
   - 12 quotes "*your outline*" ambiguously, and 43 runs three separate "small things" notes into one sentence (shown as the same item three times in the recording).
7. **Yes/no checks with no consequence** (29, 38: "Does it now leave you with…?"). A "no" leads nowhere. It is an `if` without a body, and the honest answer has no path.
8. **Nested fixes lose the person's bearings** (23 → recursive Fix a part). The breadcrumb shows the current frame but not "2 of 3 here, then back to *the timer*". On a phone, deep crumbs truncate.
9. **The weight at the leaves** (24–28 for every one-line fix): five screens plus a Begin screen to change a CSS rule. Nothing lets small fixes take a shorter path.
10. **Repetition with the wizard** (5, 8 pre-filled again; the aim restated at 3). It is cheap, but with nine Begin screens in a 47-screen route, on a phone, it adds up.
11. **39 points at a new goal and doesn't offer to start it.**
12. **Goal 2 can't have its own variant.** There is one "Make something" per person, so website-only changes land in the newsletter (see below), and "Start from how I did…" and "Start the usual way" lead to the same routine.

## Moments he'd change the method

**1. Replace "Put it away overnight" with "Open it on a phone, like a first-time visitor" (screen 16).**
- **Where:** Look at it fresh, step 1.
- **What he'd want asked, on the step:** "Change this step? *Say it differently* / *Skip it from now on*", then a preview, then "Why?" ("I test on a device instead").
- **Today:**
  1. ⋯, Look underneath ("Make something").
  2. ← Routines, then "Look at it fresh", then Edit.
  3. ⋯ on "Put {draft} away…", then Reword. He types "Open {draft} on your phone as if you'd never seen it."
  4. Save, then Back ×3.
- **Effect:** none in goal 1. He is already on 16, and Look at it fresh is entered once. It takes effect only in goal 2. The detour cost about 10 taps and a jargon screen for a change he can't use now. In goal 1 he just taps Next.

**2. Add "Check it on a real phone" to every fix (after 27).**
- **Where:** Make it better.
- **What he'd want asked:** "Ask something extra here, every time?" with the step's words, then "Does later work use the answer? Yes, it's *something still wrong*."
- **Today:**
  1. Routines, then "Make it better", then Edit.
  2. "Add a step" (it goes at the end), then ⋯ Move up once, so it sits before "Did it deal with…".
  3. ⋯, "Gives a value…", then the type chips. He chooses `counterpoint · small` so leftovers flow to the small things, which only someone who reads braces could choose.
  4. Save, Back.
- **Effect:** **this one does land in goal 1.** He does it while on the first problem; the second and third big problems (30 onward) and every nested fix enter Make it better again and show his step. This is the "method improves while you work" promise working, and it delights him, but it took a developer to do it.

**3. Move the pre-mortem (9) into Shape it, before "done enough" (8).**
- **Today:** it lives in "Make something" while "done enough" lives in "Shape it". Moving a step *between* routines isn't a move. It is Remove in one routine and Add plus Gives a value in the other, two editors and two Saves.
- **Effect:** next goal only. He gives up and just reorders 9 above "Shape it" in "Make something".

**4. Let small fixes skip the options brainstorm (24–26).**
- **What he'd want:** "Only ask for options when it's a big problem", which is a condition.
- **Today:** the editor has no conditional step, so he can only remove 25–26 for everything, or keep them for everything. He keeps them and resents them.

**5. Give 11, 12 and 14 a field.**
- **Today:** ⋯ on the row, then "Gives a value…", then a type chip. He picks "Other words…" and names them `time box`, `skeleton plan` and `where I stopped`. It works, but "where I stopped" is read by nothing, so the editor's head shows "Given, never read: {where I stopped}".
- **What he'd want:** these to just have fields, and 14's note shown when he comes back to the goal.

**6. Go through the outline's parts (6) one by one.**
- **Today:** Gives a value on 6 (the outline as a list), then "Wait, repeat, …", For each over {outline}, "Each one is called…", steps inside, and a Carry of {draft}.
- He could. He doesn't, because it is twenty minutes in a technical editor on his phone, with nothing to try it on until the next goal.

**What the detours cost overall:**
- He never lost his place, because the run held it.
- He did lose his flow: one detour costs him the rest of an evening's session.
- Most of his changes couldn't reach goal 1, and nothing told him which ones would.

## What carries over and what should

**Goal 2 ("A monthly newsletter for the same audience"):**
- **Wizard:** the new question appears: "Have you done something like this before?" with "Start from how I did 'A small fitness website…'" and "Start the usual way". **Both give the same routine** (his "Make something", found by name), so the choice is decorative. The preview says "your own way of doing it, with whatever you've changed".
- **Carries over:**
  - his reworded 16;
  - the phone check in every fix;
  - the fields on 11, 12 and 14;
  - the pre-mortem moved up.
  For a newsletter, "open it on your phone" still fits, since he'll read the email on a phone. Lucky.
- **Carries over badly:**
  - Any website-only wording he added ("deploy to Pages", "test on Safari") now appears in the newsletter.
  - He could Copy… the routine in Routines ("Make a website"), but **no goal can start from a copy**: the wizard picks by the skeleton's name or an earlier goal.
  - Variants per kind of thing aren't reachable.
  - If goal 1 were still open, his goal-2 edits would change goal 1's remaining steps too, since it is the same routine.
- **Doesn't carry, and should:**
  - **The audience.** Screen 3 asks "who it's for" from blank, though goal 1's 3 says "adults new to training at home". (`earlier.js` can already find earlier values by type; the steps don't offer them, only done and limits.)
  - **His sources** (4): Darebee and Couch to 5K are just as relevant to the newsletter.
  - **His own 46–47 lessons.** "Don't brainstorm options for one-line fixes" is shown nowhere at the start of goal 2 or at 24.
  - **Goal 1's outputs as inputs.** The newsletter should link to the site; "the finished piece" from goal 1 isn't offered.
  - **The "do instead" from 39** (timer PWA) is not remembered as a goal to start.

## Suggestions

1. **Give every step that asks for something a field, and show what it gave on return.** This covers 11, 12, 14, and optional notes on 29, 38, 41 and 42. Show 14's "where I stopped" at the top of the goal when he comes back.
2. **Build "Change this step" on the step (slice 6), and wire 47 into it.** At Finish, show each line of "what you'd do differently" with "Change the step it's about?". Do the same at checkpoint E, so lessons become edits while they are fresh.
3. **Until slice 6:**
   - Make Look underneath open the routine **the current step belongs to** (Look at it fresh, not Make something).
   - Give call rows an **Open** item.
   - Put a "← Back to your goal" link in the editor when it was opened from Goals.
4. **Say whether a change lands now.** After Save, the goal says "Changed: you'll see this at the next fix" or "From your next goal". The engine knows whether the routine will be entered again.
5. **Mark every list a For each goes over as a list** (19, and 4 and 6 if a step reads them as several), with "one per line" and a count preview: "3 big problems: you'll fix each in turn".
6. **Phrase a bound parameter by what was passed in, not the parameter's name.** 22 and 23 would read "Starts from: this problem"; 25 "the big problem". This is a phrasebook fix, done by binding.
7. **Show the stack when nesting:** "Fixing *wake-lock* (1 of 3 smaller fixes of *the timer*, 1 of 3 big problems)". Truncate from the left on a phone.
8. **Give "no" a path** on 29 and 38: "Not yet: fix it again / note it and move on".
9. **Offer earlier answers by type** on 3 and 4 in a goal of the same kind ("Use 'adults new to training at home' from your website goal?"), and goal 1's finished piece where a later goal could take it.
10. **Let a goal start from a named variant** ("Make a website" vs "Make something"), or ask on the first website-only edit: "Every goal of this kind, or just this one?"
11. **Let 39 start a new goal**, pre-filled with its answer.
