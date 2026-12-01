# Goals strategy catalogue, section C: Decide and organize

**Date:** 2026-12-01. **Status:** proposals for Miguel. Nothing here is decided or built.
**Grounding:** `reports/goals-starters-research-argument.md` §6 and §7 (the decide parts; cited below as *argument report*), `docs/goals-starter-library.md` §5.3 and §6 "Decide" (*starter library*), `reports/goals-strategy-library-scenarios.md` (*scenarios report*; its operation names are reused where they fit), the shipped routines in `src/engine/libraryContent.ts` and the vocabulary in `src/goals/vocabulary.js`. The argument report covers weighing decisions only. Nothing in the repo researches prioritizing, organizing, working within constraints or coordinating with people, so those strategies rest on **general knowledge**, marked as such, and should be checked the same way the starter library's methods were.

**Shorthand.** *Decide something* (`goal-decide`, shipped) is cited by its steps as they ship:
1 aim · 2 question · 3 Open up the options · 4 put criterion in order · 5 for each option: Try it on · 6 counterpoint · 7 option · one-way · 8 for each: Find the weak spots · 9 Choose · 10 question · crux · 11 What would you change?

*Plan it out* (proposed below, S34) is the parent for most organizing personas:
1 Take stock · 2 Map what it takes (or Sort the pile) · 3 for each choice inside it: Decide something · 4 Pick what matters most · 5 Put it in order · 6 for each part: a sub-goal · 7 Find the next step · 8 What would you change?

Strategy numbers (S1 to S34) refer to the catalogue in §3.

---

## Modes covered

- **Weighing decisions:** turning a choice into a decision a person can stand behind. Ends in a `decision` (with its reason), a `next step`, and a `question · crux` (what would bring them back to it).
- **Prioritizing:** choosing what matters most, what goes first and what is let go. Ends in a short ordered list of the same type it started with, a `next step · later` list set aside on purpose (never silently dropped), and sometimes a `decision` to say no.
- **Organizing:** giving a pile or a big aim a shape: groups, parts, an order, and a first step. Ends in `aim · sub` (parts in any order), `aim · then` (parts that wait on the one before) and one `next step`.
- **Working within constraints and resources:** knowing what you have and what bounds you, and replanning when that changes. Ends in `criterion · limit`, `strength` (what you have to work with), `option`s that fit, and, when a limit moves, `aim · revised` or parts set aside.
- **Coordinating with others:** getting someone's input, agreement or help, and not being left waiting forever. Ends in a `finding` (what they said), a `decision · shared` (what was agreed), a `next step`, or a `next step · waiting` that has its own endings.

---

## Personas

Columns: **Where** (the moment the routine asks), **They say**, **As a type**, **Strategy** (takes → gives), **Feeds** (the step of the parent that reads what comes back).

### Mode 1: Weighing decisions

**W1. Illustrator offered a licensing deal that wants all rights to a character (creative).** Parent: Decide something.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Step 2 | "Should I sign or not?" | question (yes/no) | S1 Open up the options · question → option, criterion | Step 4 ranks the criterion; step 5 tries each option on |
| S1 step 3 | "If I couldn't sign or refuse… I'd counter-offer: license it, keep the rights." | option | (inside S1) | Step 5 |
| Step 4 | "Money matters, but owning my work matters more. Why? It's my pension." | criterion | S2 Name what matters · question → criterion, criterion · limit | Step 9 (Choose reads criterion first) |
| Step 7 | "Selling the rights is forever." | option · one-way | S7 Shrink the stakes · option · one-way → option, criterion · limit, criterion · done, next step | Its new `option` (a two-year license) goes back to step 9; `criterion · limit` to step 9 |
| Step 10 | "If they won't negotiate at all, that tells me how they'd treat me." | question · crux | S12 Check the decision, later | A later goal |

**W2. Man in his sixties choosing between knee surgery and another round of physio (health).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 5 | "What's it really like after the operation?" | option | S4 How do these usually go? · option → finding, hypothesis, source, question | Step 9 reads `finding`; `question` goes to Look into it |
| S4 step 2 | "Most people my age walk better by six months, but some take a year." | finding | (inside S4) | Step 9 |
| Step 5 | "I want one more scan before I choose." | question · open | S5 Enough to decide? · option, question · open → question · chase, question · kept, next step | Only `question · chase` is looked into; `question · kept` is named in Choose's reason |
| Step 7 | "Surgery can't be undone; physio can." | option · one-way | S7 Shrink the stakes → option ("three more months of physio, then decide") | Step 9 |
| Step 9 | "Physio first, surgery if I'm still limping on stairs." | decision, question · crux | S11 Choose (shipped) | Step 10 |

**W3. Software engineer with a job offer in another city, partner settled where they are (career and family).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 9 | "I keep going back and forth." | option (two) | S8 Flip a coin · option → feeling, criterion | Step 9 again, with the new `criterion` |
| S8 step 3 | "It came up 'stay' and I felt let down." | feeling | (inside S8) | S8 step 4 reads it |
| S8 step 4 | "I want to be stretched at work. That wasn't on my list." | criterion | — | Step 4 (re-rank) |
| Step 2 | "It's not only my call." | question | S26 Whose call is it? · question → source · shared, source, aim · revised, question | `source · shared` → S29 Find common ground; result back to step 9 |
| Step 9 | "I'd tell a friend in my place to ask for remote first." | finding | S9 Step back · option, feeling → finding, criterion, doubt | Step 9 |

**W4. Two siblings deciding whether Mum moves in with one of them or into a care home (relationships).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 2 | "We have to decide together, and Mum has a say." | question | S26 Whose call is it? | `source · shared` (sister, Mum) → S29 |
| S29 | "I want her safe; my sister wants her not to feel parked. Both of us want her to stay near her friends." | criterion · shared | S29 Find common ground · option, criterion, source · shared → criterion · shared, option, decision · shared, next step, question · open | Step 9 reads `criterion · shared` as criterion |
| S29 step 3 | "What about her own flat with daily carers?" | option | (inside S29) | Step 5 |
| Step 9 | "Carers at home for six months, then we look again." | decision · shared | S33 Write down what was agreed · finding → decision · shared, next step, question · open, criterion | The goal's output |

**W5. Developer choosing a database for a side project (technical).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 7 | "None of these are hard to undo at this size." | option · one-way (empty) | — | Step 8 passes straight through; step 9 |
| Step 9 | "Good enough is fine; pick the one I know." | decision | S11 Choose | Step 10 |
| Step 5 | "I can't tell which handles sync better." | question · open | S5 Enough to decide? → `question · chase` (empty: "it wouldn't change my choice") | Step 9 without looking further |
| Step 11 | "I spent an hour on a choice I could undo in a day." | doubt · method | What would you change? (shipped) | Their copy of Decide something gains "Could you undo it in a day? Then pick and go" before step 3 |

**W6. Student choosing between two degree courses (learning).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 5 | "What would a normal Tuesday on each look like?" | option | S3 Try it on (shipped) · option → finding | Step 6 |
| Step 6 | "Physics loses on 'I'd enjoy the people'; design loses on 'jobs after'." | counterpoint | — | Step 9 |
| Step 9 | "What if I did design with a maths minor?" | option | S10 Combine them · option, counterpoint → option, strength, assumption, counterpoint | Step 9 |
| Step 8 | "Say it's three years on and I hated it. Why? I picked it for my friends." | doubt, assumption · load-bearing | S6 Find the weak spots (shipped) | Step 9 |

**How the weighing personas differ.** The illustrator and the student argue from values (criteria first); the man with the knee argues from base rates and needs the outside view; the engineer cannot see his own criterion until a feeling shows it; the siblings must decide *with* someone, so the criteria are shared before options are scored; the developer needs to go *faster*, not slower. Same skeleton, different strategies at steps 4, 5 and 9.

### Mode 2: Prioritizing

**P1. Self-taught programmer with fourteen tutorials bookmarked (learning).** Parent: Plan it out, or a "What's in the way?" step.

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Plan it out step 4 | "Fourteen courses, I've finished none." | next step (many) | S13 Pick what matters most · next step, criterion → next step, next step · later | Step 5 orders what is left; `next step · later` goes into the goal's output |
| S13 step 2 | "If I could only do three: the one that ends in a working app." | next step | (inside S13) | — |
| S13 step 4 | "The other eleven can wait, and I'll say so." | next step · later | — | Plan it out's output (kept, with Undo) |
| Step 4, again | "Which one makes the rest easier?" | next step | S14 What makes the rest easier? · next step, aim → next step, finding | Step 7 |

**P2. Couple renovating an old house with thirty jobs and a fixed budget (home).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 4 | "Thirty jobs, money for maybe ten." | aim · sub (many) | S13 Pick what matters most, with `criterion · limit` | Step 5 |
| S14 | "Nothing inside matters until the roof stops leaking." | next step, finding | S14 What makes the rest easier? | Step 5: the roof goes first |
| S13 step 3 | "If we never re-tile the bathroom, nothing happens. If we never fix the wiring, it's dangerous." | criterion | (inside S13) | — |
| Leftovers | "The garden is next year." | aim · later | — | Output; a later goal can start from it |

**P3. Novelist with a half-finished draft and three shiny new ideas (creative).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| What's in the way? | "I keep starting new books." | aim (several) | S13 Pick what matters most | Parent: one `aim` goes on, the rest become `aim · later` |
| S15 | "Drop two ideas? I'd rather park them." | next step · later | S15 Let it go · next step · later → decision, criterion, source, next step, question · crux | The goal's output; `question · crux` ("if the draft is done by spring") says what brings them back |
| S15 step 1 | "Saying no to them is saying yes to finishing." | criterion | — | Make something's `criterion · done` for the draft |

**P4. Café owner asked for catering, events, a newsletter and a second site (career and money).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| What's in the way? | "Everyone wants something and I'm drowning." | option (many) | S13 Pick what matters most, with criterion "what keeps the café open" | Parent |
| S15 | "No to the second site this year. My landlord asked about it." | decision, source | S15 Let it go | `source` → S27 Prepare a conversation |
| S27 | "I'll say: not this year, and ask again in spring." | next step | S27 Prepare a conversation | Parent's next step |

**P5. Parent of three asked to chair the school parents' committee (family and civic).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Decide something step 2 | "Should I say yes?" | question | S1 Open up the options → "chair it", "help with one event", "say no" | Step 5 |
| Step 9 | "One event, not the chair." | decision | S11 Choose | — |
| After | "How do I say no without letting them down?" | next step | S15 Let it go, step 4; calls S27 | The words they'll use |

**P6. Someone back at work after burnout, with a long list of shoulds (health).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 4 | "Everything is important." | next step (many) | S13 Pick what matters most with criterion "what I have energy for" | Step 5 |
| S13 step 3 | "If I never answer those old emails, nothing much happens." | next step · later | — | Output |
| Take stock | "Mornings are fine; after three I'm done." | criterion · limit | S22 Take stock · aim → criterion · limit, strength, source, question | S13's criterion |

**How the prioritizing personas differ.** The criterion is what changes: finishing (programmer, novelist), safety and money (renovators), survival of the business (café), goodwill (parent), energy (burnout). The order rule differs too: the renovators order by *dependency* (roof first), the programmer by *leverage*, the burnout persona by *energy*. And saying no differs by whether someone is waiting for the answer: the novelist tells no one, the café owner and the parent must tell someone, so Let it go calls Prepare a conversation only for them.

### Mode 3: Organizing

**O1. Family moving house across the country (home).** Parent: Plan it out.

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 2 | "Boxes, school, the cat, the van, the deposit, change of address…" | next step (a pile) | S16 Sort the pile · next step → aim · sub, next step · later | Steps 4 and 5 |
| S16 step 2 | "That's four groups: the new place, the old place, the kids, paperwork." | aim · sub | — | Step 5 |
| Step 5 | "We can't book the van until we have the keys date." | aim · then | S19 Put it in order · aim · sub → aim · then, aim · sub, question, next step | Step 6 runs `aim · then` in order, `aim · sub` in any order |
| Step 7 | "Ring the school this week." | next step | S21 Find the next step | The goal's next step on Home |

**O2. Neighbour organizing a street party (civic).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 2 | "I don't know what it entails." | aim | S17 Map what it takes · aim → criterion · required, question, aim · sub, criterion · limit, next step | Steps 3 to 5 |
| S17 | "The council needs six weeks' notice for a road closure." | criterion · required | — | Step 5 (the permit is first) |
| Step 5 | "Permit before flyers; food and music any order." | aim · then, aim · sub | S19 Put it in order | Step 6 |
| Step 6 | "I can't do the music myself." | next step | S31 Ask for a hand · next step → source, criterion · done, next step, next step · waiting | Its sub-goal's output |

**O3. Someone building a garden shed for the first time (technical, physical).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 2 | "Picture it done: roof on, door that shuts, tools inside." | criterion · done | S18 Work back from done · aim, criterion · done → aim · then, criterion · done, next step | Step 5 |
| S18 step 3 | "Before walls: a level base. Before the base: clear the ground and buy slabs." | aim · then | — | Step 6, in order |
| Step 6 | "Building the frame is too big for a Saturday." | aim · then | S20 Make it smaller | The smaller parts, in order |
| Step 3 | "Kit or build from timber?" | question | Decide something | Step 4 |

**O4. Nurse preparing for a specialist exam (learning).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 2 | "What does the exam actually cover?" | aim | S17 Map what it takes | Step 4 |
| S17 | "Five topics, a pass mark of 70%." | criterion · required | — | Plan's parts; `criterion · done` for the practice rounds |
| Step 5 | "Pharmacology is the one the others lean on." | aim · then | S19 Put it in order (step 3: what would teach you the most early) | Step 6 |
| Step 6 | "Each topic is its own goal." | aim · sub | for each: a sub-goal (Practise it, scenarios report) | Each gives back a `finding` (where they are) |

**O5. Musician picking and ordering an album from forty demos (creative).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 2 | "Forty songs, maybe ten make it." | draft (many) | S16 Sort the pile (groups by mood) then S13 Pick what matters most | Make something's outline |
| S13 | "These ten belong together; the rest are for later." | draft, draft · later | — | Make something's `outline` step |
| Ordering | "The order is the album." | outline | Not S19: here order is *made*, not forced by dependency. Shipped Shape it / Sketch to figure it out | Make something |

**O6. Someone sorting their finances after a divorce, a box of papers (career and money).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 2 | "Bank letters, tax, pension, the mortgage, the solicitor." | next step (a pile) | S16 Sort the pile | Step 4 |
| Step 4 | "Some of these have deadlines and fines." | criterion · required | S13 Pick what matters most with that criterion | Step 5 |
| Step 3 | "Keep the house or sell it?" | question | Decide something | Step 4 |
| Feeling | "I can't face the box." | feeling | Name the feeling (scenarios report; other section) then S21 Find the next step | "Open the bank letters only, today" |

**How the organizing personas differ.** Some start from a **pile** (mover, divorce papers, demos) and sort bottom-up; some start from an **aim** they cannot see into (street party, exam) and map top-down; one starts from the **end state** (shed) and works back. Order comes from three different places: a rule someone else sets (council notice, exam), physical dependency (base before walls), or taste (album order), and only the first two belong to Put it in order. The musician's pile is drafts, not next steps, so organizing is type-generic.

### Mode 4: Working within constraints and resources

**R1. Potter starting to sell with £500 and a shared kiln (money, tools).** Parent: Plan it out.

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 1 | "£500, two evenings a week, kiln slots on Sundays." | criterion · limit | S22 Take stock · aim → criterion · limit, strength, source, question | Steps 4 and 5; Choose's criterion |
| S22 step 4 | "I can throw mugs well; my friend does photos." | strength, source | — | S23 |
| S23 | "With what I have: a stall at the Saturday market, mugs only." | option | S23 Start from what you have · aim, strength, source → option, aim · revised, source | Decide something step 3 |
| A limit | "A website costs too much." | criterion · limit | S24 Get round a limit · criterion · limit → assumption, question, option, next step | "A free shop page for now" |

**R2. Person with chronic fatigue growing vegetables (energy, health).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 1 | "On a good day, an hour outside. Some weeks, nothing." | criterion · limit | S22 Take stock (energy as its own step) | Step 5 orders by what can wait a bad week |
| Mid-way | "I'm in a flare; the seedlings need planting out." | criterion · limit (new), finding | S25 Rework the plan · criterion · limit, aim · sub → aim · sub, aim · later, aim · revised, source, next step | The plan's remaining parts |
| S25 step 3 | "Raised beds can wait a year; pots this spring." | aim · later, option | — | Output |
| S25 step 5 | "My neighbour offered to help." | source | S31 Ask for a hand | Next step |

**R3. Single parent training as a nurse; childcare falls through (time, people).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Step 1 | "Study time is after bedtime and Saturday mornings." | criterion · limit | S22 Take stock | The plan |
| Checkpoint A | "My mum can't do Wednesdays any more." | criterion · limit (new) | S25 Rework the plan | Remaining parts of the term plan |
| S25 step 2 | "The Wednesday placement leans on that." | counterpoint | — | S25 step 3 |
| S25 step 5 | "The placement office needs to know." | source | S27 Prepare a conversation | `next step` |

**R4. Teenager making a short film with only a phone (skills, tools).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Shape it (Make something) | "No lights, no mic, no crew." | criterion · limit | S24 Get round a limit | Shape it's outline |
| S24 step 3 | "Shoot at golden hour; record sound in a wardrobe." | option | — | Make something's Shape it |
| S24 step 4 | "With half of this I'd make it one room, one actor." | option | — | Same |
| S23 | "I've got my gran's house and my brother, who's funny." | strength, source | S23 Start from what you have → aim · revised ("a comedy set at Gran's") | Make something's aim |

**R5. Band recording an EP when the drummer moves away (other people's availability).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Mid-way | "Our drummer's gone in a month." | criterion · limit (new) | S25 Rework the plan | Remaining songs |
| S25 step 3 | "Record drums for all five first, overdub the rest later." | aim · then | → S19 Put it in order | Plan step 6 |
| S25 step 4 | "Or make it three songs, not five." | aim · revised | — | The goal's aim |
| S24 | "Could we record drums remotely?" | option | S24 Get round a limit | Decide something step 3 |

**R6. Community garden losing its council grant (civic, money).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Rework | "Half the money from April." | criterion · limit | S25 Rework the plan | The year's plan |
| S7 | "We could charge plot fees, but people may leave." | option · one-way | S7 Shrink the stakes → "a small voluntary fee for one season" | Decide something step 9 |
| S7 | "What could we afford to lose? The paid coordinator's hours, not the beds." | criterion · limit | S7 step 2 | Choose |
| S26 | "The committee has to agree." | source · shared | S26 Whose call, S29 Find common ground | Decide something step 9 |

**How the constraint personas differ.** Money and tools are counted (potter, film-maker); energy and time are *uneven* and must be described as patterns in words ("good days", "after bedtime"), never as hours on a clock; other people's availability is the one constraint that comes with a person to talk to (band, nurse, garden). Some treat a limit as a wall to plan within (nurse), others as a prompt to make something different (film-maker, potter). And a constraint that *changes* mid-way (fatigue, childcare, drummer, grant) needs its own strategy, because the plan was made under the old one.

### Mode 5: Coordinating with others

**C1. Siblings agreeing who does what for their father after a fall (family).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Start | "We all live in different towns." | question | S26 Whose call is it? → source · shared (both siblings), source (Dad, to hear from) | S29, S28 |
| Before talking | "I'm angry I always end up doing it." | feeling | S27 Prepare a conversation · aim, feeling, question → criterion, criterion · limit, hypothesis, next step, option, question · crux | The opening line; the minimum I need |
| After the call | "Brother takes Mondays, sister the paperwork, I do the doctor." | finding | S33 Write down what was agreed → decision · shared, next step, question · open | The goal's output; `question · open` (money) becomes the next goal |
| A month on | "My brother has missed three Mondays." | decision · shared, question · crux | S12 Check the decision | Back to S27 |

**C2. Analyst asking her manager for a four-day week (career).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Whose call | "It's my manager's call, really." | aim · revised | S26 → a new goal: "Get a yes to a four-day week" | That goal |
| That goal | "What does she care about? Coverage on Fridays." | evidence, counterpoint | S30 Make your case · claim, source → evidence, counterpoint, option, next step | S27 |
| S30 step 4 | "A three-month trial is easier to say yes to." | option | — | The ask |
| Asked | "She said she'd check with HR." | next step · waiting | S32 Wait well · next step · waiting → next step, criterion, option | The goal rests; Home shows what it's waiting on |

**C3. Open-source maintainer needing a reviewer for a large change (technical).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| What's in the way? | "I can't merge my own change." | next step | S31 Ask for a hand · next step → source, criterion · done, next step, next step · waiting | The parent's next step |
| S31 step 3 | "A review of the storage part only, not style." | criterion · done | — | Makes the ask small enough to accept |
| Waiting | "Nobody's answered in a week." | next step · waiting | S32 Wait well, step 4: what will you do if nobody answers | `option`: ask on the forum, or split the change |
| Hand-off | "I'm stepping back from the docs; Ana takes them." | next step | S31 Ask for a hand (handing over: they own it) | The goal's output: `decision · shared` |

**C4. Neighbours sharing the cost of a broken fence (home).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Before | "They'll say it's my fence." | hypothesis | S27 Prepare a conversation, step 2 | The opening |
| Together | "We both want the dog kept in and no row." | criterion · shared | S29 Find common ground | Options |
| S29 step 4 | "Whatever the deeds say about the boundary." | criterion · shared (a fair rule) | — | S29 step 5 |
| After | "Half each, I'll get quotes." | decision · shared, next step | S33 Write down what was agreed | Output |

**C5. Songwriter co-writing with a friend who is slow to reply (creative).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Waiting | "I sent the verse a fortnight ago." | next step · waiting | S32 Wait well | Meanwhile: work on the bridge alone |
| S32 step 4 | "If nothing by the end of the month, I'll finish it myself and ask if they mind." | option | — | Ends the wait either way |
| Credits | "We never said how we'd split it." | question | S29 Find common ground, then S33 | `decision · shared` |
| Doubt | "Maybe they've gone off it." | doubt | Settle a doubt (scenarios report) → Ask someone | `finding` |

**C6. Woman trying to get a referral from her GP for persistent pain (health).**

| Where | They say | As a type | Strategy | Feeds |
|---|---|---|---|---|
| Before the appointment | "Last time I forgot half of it." | question | S27 Prepare a conversation (what you need from it, what happened plainly, how you'll open) | The appointment |
| S27 step 1 | "At minimum: a referral or a reason why not." | criterion · limit | — | S33 |
| In the room | "What would you do if you were me?" | question, source | Ask someone (shipped) | `finding` |
| After | "Referral sent; letter in six to eight weeks." | next step · waiting | S33 then S32 Wait well | The goal rests with "what brings it back": the letter, or no letter by summer |

**How the coordinating personas differ.** The key variable is **whose call it is**: mine (I just want input: Ask someone), ours (siblings, neighbours, co-writer: Find common ground), or theirs (manager, GP, reviewer: Make your case or Ask for a hand). The second is **whether feelings are in the way** (siblings, fence: Prepare a conversation leads with the feeling; the maintainer needs none). The third is **what happens after**: an agreement to write down, or a wait that must have its own endings.

---

## Strategy catalogue

Status: `shipped:<id>`, `proposed-earlier` (scenarios report), or `new`. Basis: *argument report*, *starter library*, *scenarios report*, or *general knowledge* (not checked in this session; names given so they can be checked).

| # | Name | Mode | Cue (what the person says) | Takes | Gives | Steps | Calls | Basis | Status |
|---|---|---|---|---|---|---|---|---|---|
| S1 | Open up the options | Weighing | "Should I or shouldn't I?" / "There's only one way" | question | option, criterion | 1. What are you really after? Why does that matter? Ask why once more. 2. List every way you could go, including doing nothing and doing both. 3. If none of those were allowed, what would you do? 4. Has anyone faced something like this? What did they do? | — | Argument report §6 (WRAP "widen your options"; Nutt on whether-or-not framings; Keeney value-focused thinking) | shipped:way-options |
| S2 | Name what matters | Weighing | "I don't know what I'm weighing it on" / "I'll know it when I see it" | question | criterion, criterion · limit, criterion · shared | 1. What would a good outcome give you? List the things. 2. For each, why does it matter? Keep asking until you reach something you want for its own sake. 3. Which can no option go without? 4. Put the rest in order, most important first, before you look at any option. 5. Whose wants count here besides yours? What do they need? | — | Argument report §6 (criteria before options; ends vs means, Keeney; PrOACT objectives) | new (splits out step 1 of S1 and step 4 of Decide something, so it can run before options exist and be swapped) |
| S3 | Try it on | Weighing | "What would it actually be like?" | option | finding | 1. Picture choosing it. What would an ordinary week look like? 2. What would you need to know or try to be sure? Find it out, or try it small. 3. Who has chosen it? What would they tell you? | — | Starter library §5.5 | shipped:way-try-on |
| S4 | How do these usually go? | Weighing | "Will it work out for me?" / "Am I being optimistic?" | option | finding, hypothesis, source, question | 1. Who else has done something like this? Think of a group of people, not one story. 2. How does it usually go for them: how often well, how long it takes, what it costs? 3. Where could you check that? 4. What's different about you that might change it, and why do you think so? 5. What would you still need to find out? | Look into it (for each question) | Argument report §6 (outside view, Kahneman & Lovallo; Tetlock) | new |
| S5 | Enough to decide? | Weighing | "I need to know more first" / "I'll wait until I'm sure" | option, question · open | question · chase, question · kept, next step | 1. What don't you know yet? 2. For each: if you knew the answer, would it change which you'd choose? 3. Of those that would, which can you find out soon, without much cost? 4. The rest: you'll decide without them. Say which, so it's on record. 5. What's the first thing you'll do to find out? | Look into it (for each question · chase) | Argument report §6 (the 70% rule, Bezos 2017); value of information from decision analysis (general knowledge) | new |
| S6 | Find the weak spots | Weighing | "This is the one" / "It can't go wrong" | claim (an option or decision, bound as claim) | doubt, assumption · load-bearing, next step | 1. Jump ahead: it turned out wrong. What happened? Write the story. 2. What are you taking for granted? 3. Which would sink it if false? 4. Which could actually turn out false? 5. For each: what early sign would tell you, and the smallest check now? | — | Argument report §4 (premortem, Klein; Assumption-Based Planning, Dewar) | shipped:way-weak |
| S7 | Shrink the stakes | Weighing, Constraints | "Once I do this there's no going back" | option · one-way | option, criterion · limit, criterion · done, next step | 1. What makes it hard to undo: money, a contract, a bridge burned? 2. What could you lose, at worst, and be fine: how much money, time, face? 3. Is there a smaller version you could try first: renting, a trial, part-time, one season? 4. What would you need to see in that trial to go all the way? 5. What's the first thing you'd do to set it up? | — | Argument report §6 (one-way and two-way doors, Bezos 2015); affordable loss from effectuation, Sarasvathy (general knowledge) | new |
| S8 | Flip a coin | Weighing | "I keep going back and forth" | option | feeling, criterion | 1. Give each of the two a side of a coin. 2. Before you flip: which side are you hoping for? 3. Flip it, or picture it landing. Relieved or let down? 4. What does that feeling care about that your list doesn't have yet? The coin doesn't decide; it shows you. | — | General knowledge (a common folk technique; no source checked) | new |
| S9 | Step back | Weighing | "I can't think straight about this" / "Everyone has an opinion" | option, feeling | finding, criterion, doubt | 1. If a friend brought you this exact choice, what would you tell them? 2. How will each option feel ten minutes after, ten months after, ten years after? 3. Is any of this about how it looks to others, rather than what you want? 4. What matters that you'd lost sight of? | — | Argument report §6 (WRAP "attain distance"); 10/10/10, Suzy Welch (general knowledge) | new |
| S10 | Combine them | Weighing | "I want both" / "Each has something the other lacks" | option, counterpoint | option, strength, assumption, counterpoint | 1. Take the two you're torn between. What does each get right that the other doesn't? 2. What does each one take for granted about how things work? 3. Could a new option keep the best of both? Describe it, or leave this empty. 4. What would it cost that neither one did? | — | Argument report §5 (integrative thinking, Roger Martin) | new |
| S11 | Choose | Weighing | "Time to decide" | option, criterion, finding, counterpoint, doubt, assumption · load-bearing | decision, next step | 1. With what matters most first and what you found beside you, which comes out ahead? 2. Weigh what cuts against it, your doubts, and what it rests on. Still ahead? 3. Your call, and the one-line reason. 4. The very next thing you'll do about it. | — | Argument report §6 | shipped:way-choose |
| S12 | Check the decision | Weighing | "I keep second-guessing it" / "Something's changed" | decision, question · crux | decision · revised, finding, next step | 1. Has the thing that would bring you back to it happened? 2. Is it new, or did you know it when you chose? Judge the choice by what you knew then. 3. Choosing fresh today, with what you now know, would you choose the same? If not, what instead? (Leave it empty to keep it.) 4. For a new choice: run Choose with what's new. 5. The next thing you'll do. | Choose (for each decision · revised) | Argument report §6 (decision quality vs outcome quality, Duke; "prepare to be wrong", WRAP) | proposed-earlier (reworded; gives `decision · revised` so keeping it is the empty list) |
| S13 | Pick what matters most | Prioritizing | "Everything is important" / "The list is too long" | next step (a copy for aim · sub; see Doubts), criterion | next step, next step · later | 1. Put everything on one list. Don't sort yet. 2. If you could only do three, which? 3. For the rest, one by one: what happens if you never do it? 4. Which can wait? Set them aside, and say so. 5. Of what's left, which first? Put them in order. | — | Eisenhower's important-vs-urgent split and the Pareto principle (general knowledge); "what happens if you never do it" is the importance test | new |
| S14 | What makes the rest easier? | Prioritizing | "I don't know where to start" / "Everything's stuck" | next step, aim | next step, finding | 1. Which one, done, would make others easier or unnecessary? 2. What is everything else waiting on? 3. Is there one you've been avoiding that sits under the rest? 4. Then that goes first. What is its first move? | Make it smaller (if it's too big) | Theory of constraints, Goldratt: find the bottleneck (general knowledge) | new |
| S15 | Let it go | Prioritizing, Coordinating | "I should say no but…" / "I can't do it all" | next step · later | decision, criterion, source, next step, question · crux | 1. What are you saying yes to by saying no to this? 2. Who's expecting it, and what will it cost them? 3. Drop it, or set it aside for later? Say which. 4. Who needs to hear, and what will you say in a line? 5. What would make you pick it up again? | Prepare a conversation (for each source) | Opportunity cost (general knowledge); "the positive no", William Ury (general knowledge) | new |
| S16 | Sort the pile | Organizing | "There's so much, I can't see it" | next step (a pile; copies per type) | aim · sub, next step · later | 1. Get everything out of your head onto one list. 2. Which ones go together? Make groups and name each in a few words. 3. Anything that fits nowhere? Set it aside. 4. Is any group really two? Is any group really part of another? 5. Which group would you look at first? | — | Affinity diagram / KJ method; "collect everything first" from Getting Things Done, David Allen (general knowledge) | new |
| S17 | Map what it takes | Organizing | "I don't know what it entails" | aim (or decision bound as aim) | criterion · required, criterion · limit, aim · sub, question, next step | 1. What must be true before you're there, and who decides that? 2. What will it cost, in money and in time, in your own words? 3. What are the big parts? 4. Which choices are inside it? 5. What don't you know yet? 6. What could you do first? | — | Scenarios report §4; work breakdown (general knowledge) | proposed-earlier (gives `aim · sub` for parts and puts choices under `question`, so Decide something can take each) |
| S18 | Work back from done | Organizing | "I know where I want to end up, not how to get there" | aim, criterion · done | aim · then, criterion · done, next step | 1. Picture it done. What's true then? 2. What has to be true just before that? 3. And before that? Keep going back until you reach something you could start soon. 4. Read it forwards. Anything missing between two steps? 5. What's the first one? | — | Backcasting and backward planning; Pólya's "work backwards" (general knowledge) | new |
| S19 | Put it in order | Organizing | "What do I do first?" / "This needs that" | aim · sub | aim · then, aim · sub, question, next step | 1. For each part: does it need something another part makes or decides first? Those go in a chain. 2. The ones that need nothing from the others can go in any order. 3. In the chain: which order would show soonest if it won't work? 4. Where are you unsure what depends on what? 5. What's the first thing nothing is waiting on? | — | Precedence and the critical path (general knowledge); riskiest first, starter library *Try it small* | new |
| S20 | Make it smaller | Organizing | "It's too big to start" | next step (copies for question, counterpoint, aim · sub) | next step | 1. Could you do it in one sitting? 2. If not, what are the smaller pieces, in order? 3. Is each one a sitting? Split again where not. | Itself | Scenarios report §4; Pólya "solve a smaller problem" (starter library) | proposed-earlier |
| S21 | Find the next step | Organizing | "Where do I start?" / "I've planned enough" | aim | next step, question | 1. What could you do about this in ten minutes? 2. If nothing: what would you need to know first? 3. Say the step so you'd know when it's done. | — | Scenarios report §4; the "next action" from Getting Things Done (general knowledge) | proposed-earlier |
| S22 | Take stock | Constraints | "What am I working with?" / at the start of any plan | aim | criterion · limit, strength, source, question | 1. How much money can honestly go to this? 2. How much time, in your own words: evenings, a weekend a month? 3. When do you have the energy for it, and when don't you? 4. What do you already have: skills, tools, things, places? 5. Who could you ask? 6. What's missing that you'd need? | — | "Bird in hand" from effectuation, Sarasvathy (general knowledge) | new |
| S23 | Start from what you have | Constraints | "I can't afford to do it properly" / "Where do I even begin?" | aim, strength, source | option, aim · revised, source | 1. With only what you have now, what could you do soon? List a few. 2. Which of those gets you partway to what you want? 3. Does one suggest a better aim than the one you started with? Say it, or leave it empty. 4. Who could join in and bring something you don't have? | — | Effectuation: bird in hand and "crazy quilt" partnerships, Sarasvathy (general knowledge) | new |
| S24 | Get round a limit | Constraints | "I can't, because…" / "We don't have the money/tools/people" | criterion · limit | assumption, question, option, next step | 1. Who set this limit: you, someone else, or the world? 2. Is it really fixed? What would it take to move it? 3. Could you borrow, share, swap, buy used, or do less of it? 4. What would you make with half? 5. Which will you try first? | Look into it (for each question) | Constraints as a creative prompt (general knowledge); testing an assumption by stating its opposite, SAST (argument report §4) | new |
| S25 | Rework the plan | Constraints | "That's changed" / "I can't do X any more" / a limit passed | criterion · limit, aim · sub | aim · sub, aim · later, aim · revised, source, next step | 1. What changed, and is it for now or for good? 2. Which parts of the plan lean on it? 3. For each of those: shrink it, move it later, swap it, or drop it? 4. Does the aim itself still fit? Say a new one, or leave it empty. 5. Who needs to know? 6. What's the next step now? | Prepare a conversation (for each source) | Assumption-Based Planning signposts (argument report §4); effectuation's "lemonade" (general knowledge) | new |
| S26 | Whose call is it? | Coordinating, Weighing | "It's not only up to me" | question | source · shared, source, aim · revised, question | 1. Who will live with how this turns out? 2. Of them, who decides it with you? 3. Is it someone else's call in the end? Then your goal is to get their yes. Say it, or leave it empty. 4. For the rest: what do you want to hear from each before you choose? | Find common ground (for source · shared); Ask someone (for each source) | Decision roles such as RACI or DACI (general knowledge) | new |
| S27 | Prepare a conversation | Coordinating | "How do I bring it up?" / "I'm dreading it" | aim, feeling, question | criterion, criterion · limit, hypothesis, finding, next step, option, question · crux | 1. What do you need from it, at best and at minimum? 2. What might they need, and what might they be worried about? 3. What happened, said plainly, without blame? 4. How will you open, in one or two sentences? 5. If you can't agree, what will you do instead? 6. What would make you stop and rethink? | Name the feeling (scenarios report) when the feeling is strong | Interests not positions, and the fallback (BATNA), from *Getting to Yes*, Fisher and Ury; *Difficult Conversations*, Stone, Patton and Heen; Rosenberg's observation, feeling, need, request (all general knowledge) | proposed-earlier (adds the minimum, their side, the plain account, and the fallback) |
| S28 | Ask someone | Coordinating | "I need their view" | source, question | finding | (as shipped) Ask about something that actually happened; what did they do or see; anyone else to talk to? | — | Starter library §6 (asking about past events) | shipped:way-ask |
| S29 | Find common ground | Coordinating, Weighing | "We want different things" / "We have to agree" | option, criterion, source · shared | criterion · shared, option, decision · shared, question · open | 1. Under what each of you is asking for, what does each of you need? 2. Where do you already agree? 3. Together, list ways that meet what you both need, before anyone picks. 4. If you're stuck, what fair rule or outside standard would you both accept? 5. What did you agree? 6. What's still not agreed? | Write down what was agreed | Principled negotiation, Fisher and Ury (general knowledge); double crux (argument report §1) | new |
| S30 | Make your case | Coordinating | "I need them to say yes" | claim, source | evidence, counterpoint, option, next step | 1. What exactly are you asking them to agree to, in a line? 2. What do they care about? Say why it's good in those terms. 3. What will they object to? Put it the way they would. 4. What would make it easy to say yes: a trial, a smaller first ask? 5. How and when will you ask, in words? | Argue the other side; Back it up | Rapoport's rules (argument report §3); "would you see this even if you were wrong?" (argument report §2) | new |
| S31 | Ask for a hand | Coordinating | "I can't do this part alone" / "Someone else should own this" | next step | source, criterion · done, next step, next step · waiting | 1. Do you need a hand with it, or for someone to take it on? 2. Who could? Think of more than one. 3. What would done look like, so they could check it themselves? 4. What will you say, so it's easy for them to say no? 5. Once you've asked: what are you waiting on? | Wait well (for each next step · waiting) | Delegation with a clear outcome (general knowledge) | new |
| S32 | Wait well | Coordinating, Constraints | "I'm waiting on them" | next step · waiting | next step, criterion, option | 1. What are you waiting on, and from whom? 2. What would bring this back: their answer, a letter, a date in words? 3. What can you do meanwhile? 4. If nothing comes, what will you do instead: ask again, ask someone else, or go on without it? | Find the next step | Scenarios report §4 | proposed-earlier (adds step 4, so every wait has an ending that does not depend on the other person) |
| S33 | Write down what was agreed | Coordinating | "We talked" / "We sort of agreed" | finding | decision · shared, next step, question · open, criterion | 1. What did you each agree to, in plain words? 2. Who does what next? 3. What didn't you agree on, or not get to? 4. Did anything change what you need? 5. Does anyone else need to see this? | — | Meeting actions and the after-action review (starter library *What would you change?*; general knowledge) | new |
| S34 | Plan it out (a skeleton) | Organizing | "I've got a lot to sort out" / an achievement with many parts (a move, an event, an exam) | aim | aim · then, aim · sub, aim · later, next step, criterion · limit | 1. Take stock. 2. Map what it takes (or Sort the pile, if you start from a pile). 3. For each choice inside it: Decide something. 4. Pick what matters most. 5. Put it in order. 6. For each part, in order where it's a chain: a sub-goal, each handing back what it settled. 7. Find the next step. (Then What would you change?) | S22, S17 or S16, Decide something, S13, S19, S21, What would you change? | Composed of the above | new (a fourth skeleton beside Make, Find out, Decide) |

Count: 34 strategies; 6 shipped, 6 proposed-earlier, 22 new.

---

## Junctures

| Juncture | Cue | Typed input expected | Strategies that plug in | Seen in (personas) |
|---|---|---|---|---|
| A yes-or-no choice | "Should I…?" | question | Open up the options; Name what matters | W1, P5 |
| Before the options are looked at | "What am I weighing it on?" | question → criterion | Name what matters; Whose call is it? | W1, W4, W6 |
| Torn between two | "I keep going back and forth" | option (two) | Flip a coin; Step back; Combine them | W3, W6 |
| Waiting for certainty | "I need to know more first" | option, question · open | Enough to decide?; How do these usually go?; Try it on; Look into it | W2, W5 |
| Optimism about one's own case | "It'll be different for me" | option, hypothesis | How do these usually go?; Find the weak spots | W2 |
| Before committing to something hard to undo | "There's no going back" | option · one-way | Find the weak spots; Shrink the stakes | W1, W2, R6 |
| Going too slowly on something easy to undo | "I've spent ages on this" | option · one-way (empty) | none: Choose directly; What would you change? fixes the routine | W5 |
| Others are affected | "It's not only up to me" | question | Whose call is it?; Find common ground; Make your case; Ask someone | W3, W4, C1, C2 |
| A decision just made | "OK, I'll do it" | decision | Map what it takes; Find the next step; Plan it out | W2, R1 |
| A decision questioned later | "I keep second-guessing" / the crux happened | decision, question · crux | Check the decision | W1, C1 |
| The list is too long to act on | "Everything is important" | next step or aim · sub (many), criterion | Pick what matters most; What makes the rest easier? | P1, P2, P6, O4 |
| Nothing moves until something else does | "I don't know where to start" | next step, aim | What makes the rest easier?; Find the next step | P1, P2 |
| Something has to go / asked to take on more | "I should say no" | next step · later, option | Let it go; Prepare a conversation | P3, P4, P5 |
| A pile with no shape | "There's so much" | next step (pile), draft (pile) | Sort the pile; Pick what matters most | O1, O5, O6 |
| An aim too big to see into | "I don't know what it entails" | aim | Map what it takes; Work back from done | O2, O4 |
| The end is clear, the path is not | "I know what done looks like" | aim, criterion · done | Work back from done | O3 |
| Parts known, order not | "This needs that first" | aim · sub | Put it in order | O1, O2, O4, R5 |
| A part too big for one sitting | "It's too big to start" | next step, aim · sub | Make it smaller | O3 |
| The start of any plan | "What have I got to work with?" | aim | Take stock; Start from what you have | R1, R2, R3, P6 |
| A limit blocks the way | "I can't because…" | criterion · limit | Get round a limit; Shrink the stakes; Start from what you have | R1, R4, R5 |
| A constraint changed mid-way (checkpoint A opens by itself when a limit is passed, starter library §7) | "That's changed" | criterion · limit (new), aim · sub | Rework the plan | R2, R3, R5, R6 |
| A piece came back (checkpoint A step 4, "do the pieces left still make sense?") | "Do I still need all these?" | aim · sub (the rest) | Pick what matters most; Put it in order; Let it go | O4, R5 |
| Before talking to someone | "How do I bring it up?" / "I'm dreading it" | aim, feeling, question | Prepare a conversation; Make your case | C1, C2, C4, C6 |
| Needing someone else's help | "I can't do this alone" | next step | Ask for a hand | O2, C3, R2 |
| Waiting on someone | "Still no answer" | next step · waiting | Wait well | C2, C3, C5, C6 |
| A conversation happened | "We talked" | finding | Write down what was agreed | W4, C1, C4, C6 |
| The end of a goal, with leftovers | "The rest is for another time" | next step · later, aim · later, counterpoint · small | Let it go; Call it done (shipped) | P3, R2 |

---

## Lateral links

| Output type | Strategies that take it next |
|---|---|
| question (a choice) | Open up the options; Name what matters; Whose call is it?; Decide something (as a sub-goal) |
| question (an unknown) | Look into it (shipped); How do these usually go? (its question) |
| question · open | Enough to decide?; Look into it; Find common ground's leftovers become a new goal |
| question · chase | Look into it (shipped) |
| question · kept | Choose (named in the reason); Write it up (shipped) |
| question · crux | Check the decision; Let it go (when to pick it up again) |
| criterion | Choose; Pick what matters most; Combine them; Find common ground |
| criterion · limit | Choose; Get round a limit; Rework the plan; Pick what matters most; Shape it / Get a rough one out (shipped) |
| criterion · shared | Find common ground; Choose (as criterion) |
| criterion · required | Put it in order (a required step is a chain link); Pick what matters most (it can't be set aside) |
| criterion · done | Ask for a hand; Fix a part, Look at it fresh, Call it done (shipped); Shrink the stakes' trial |
| option | Try it on; How do these usually go?; Flip a coin; Step back; Combine them; Choose; Find common ground |
| option · one-way | Find the weak spots; Shrink the stakes |
| decision | Map what it takes; Find the next step; Check the decision; Plan it out (as its aim) |
| decision · shared | Check the decision (needs a copy that takes `decision · shared`, see Doubts); the goal's output |
| decision · revised | Choose (run again); Map what it takes |
| finding | Choose; Step back's answer feeds Choose; Write down what was agreed; Put findings together (shipped) |
| hypothesis | Try it small (shipped); Prepare a conversation (their side, checked in the talk) |
| feeling | Step back; Name the feeling (scenarios report); Prepare a conversation |
| strength | Start from what you have; Make it better (shipped) |
| source | Ask someone (shipped); Prepare a conversation; Make your case; Ask for a hand |
| source · shared | Find common ground |
| assumption, assumption · load-bearing | Choose; Find the weak spots; Get round a limit (is it fixed?) |
| counterpoint | Choose; Combine them; Make your case (step 3 answers it) |
| evidence | Make your case reads it internally; nothing outside takes it (an existing dead end, scenarios report §1) |
| doubt | Choose; Settle a doubt (scenarios report) |
| next step | Make it smaller; Pick what matters most; What makes the rest easier?; Ask for a hand; Sort the pile (as a pile); the parent's own next step |
| next step · later / aim · later | Let it go; the goal's output (kept, with Undo); a later goal can start from one |
| next step · waiting | Wait well |
| aim · sub | Put it in order; Pick what matters most; Make it smaller; a sub-goal for each |
| aim · then | A sub-goal for each, in order, carrying what the last one settled |
| aim · revised | A goal of its own (as shipped: Goals offers to start it) |

---

## Variants

| Where personas differ | Variant or separate? | What selects it |
|---|---|---|
| Fast for reversible choices, slow for one-way ones (W5 vs W1, W2) | Inside one routine: Decide something step 7 already gives `option · one-way` as none or more | The list being empty. Some people (W5) want a step before options: "Could you undo it in a day? Then pick and go." That is a self-correction by What would you change?, not a new routine |
| Choose by grid vs by feeling (W6 vs W3) | Different routines at the same juncture (Choose; Flip a coin; Step back) | The person's pick at "Do this part a different way" (wizard 2), then remembered for this step and type (Revision 62's same-type-same-step reading) |
| Values-led vs base-rate-led (W1 vs W2) | Different routines at Decide something step 5 (Try it on vs How do these usually go?) | Same: the person's choice of way. Both take `option` and give `finding`, so they swap cleanly |
| Alone vs together vs someone else's call (W3, W4, C2) | Separate routines, selected by data | Whose call is it?'s outputs: `source · shared` non-empty runs Find common ground; `aim · revised` non-empty becomes a new goal that uses Make your case; `source` runs Ask someone. No branch: three lists |
| Prioritize by importance, leverage, energy or dependency (P1, P2, P6) | Inside one routine for importance and energy (Pick what matters most), selected by the `criterion` passed in; a separate routine for leverage (What makes the rest easier?); dependency is Put it in order | The criterion value; the cue "I don't know where to start" selects leverage |
| Saying no to no one vs to someone (P3 vs P4, P5) | Inside Let it go | Its step 2 gives `source` (none or more); for each, Prepare a conversation |
| Bottom-up from a pile vs top-down from an aim vs backwards from done (O1, O2, O3) | Separate routines at Plan it out step 2 | What you start from, by type: a pile of `next step` → Sort the pile; an `aim` → Map what it takes; an `aim` with `criterion · done` → Work back from done. Fit (`src/goals/fit.js`) can rank them |
| Order forced (permit, base) vs order made (album) (O2, O3 vs O5) | Different routines: Put it in order is only for the first | The type: `aim · sub` vs `draft`/`outline`. Album order is making, so it goes to Shape it or Sketch to figure it out |
| A limit as a wall vs as a prompt (R3 vs R4) | Different routines at the same juncture: Rework the plan / plan within it vs Get round a limit / Start from what you have | The person's choice; also whether the limit is new (Rework the plan) or there from the start |
| Counted resources vs uneven ones (R1 vs R2, R3) | Inside Take stock: energy and time get their own steps worded as patterns | None needed: every step is asked; a step left empty passes through |
| A hand vs a hand-off (O2 vs C3) | Inside Ask for a hand, its step 1 | The answer is words, not a branch; `criterion · done` is asked either way, and only matters more for a hand-off |
| Feelings in the way vs none (C1, C4 vs C3) | Inside Prepare a conversation, which can call Name the feeling | The `feeling` input being empty or not |

---

## Vocabulary needs

No new types. Four qualifiers, two of them proposed earlier; the rest reuse existing qualifiers on types they have not been paired with yet.

1. **`later` (new).** `next step · later`, `aim · later`, `draft · later`: set aside on purpose, not dropped. Prioritizing and saying no need a place for what is not done now, and CLAUDE.md prefers "set aside, with Undo" to deleting. Existing qualifiers do not fit: `kept` means "kept open on purpose and stated in the output" (question · kept, doubt · kept), `small` means a minor problem, `open` means unanswered. If Miguel prefers no new qualifier, `kept` is the nearest, at the cost of meaning two things.
2. **`then` (new).** `aim · then`: a part that waits on the one before, run in order and carrying what the last settled; plain `aim · sub` stays "any order". The scenarios report left "order among sub-goals" open (§8.5), and the starter library already teaches the difference ("does this piece need what the last one made?"). A qualifier lets the person *say* which is which by choosing, and lets the skeleton run two For each loops (one carried, one not) instead of a branch. Alternative: one list, with the wizard setting a carry; that hides the distinction the person just made.
3. **`waiting` (proposed-earlier, scenarios report).** `next step · waiting`. Confirmed by four coordinating personas; it is what puts a goal at rest, so it needs a lifecycle answer (see Doubts).
4. **`required` (proposed-earlier).** `criterion · required`: a bar someone else sets (council notice, an exam's pass mark), met rather than chosen. Distinct from `criterion · limit` (a bound you set or live with), because Pick what matters most must never let it be set aside, and Put it in order treats it as a chain link.
5. **Existing qualifiers on new pairs:** `aim · sub` (parts of a plan), `aim · later`, `criterion · shared` and `source · shared` (decided with others; `shared` exists but nothing uses it yet), `decision · shared` (agreed with others), `decision · revised` (Check the decision; the empty list means "keep it").

---

## Doubts

1. **Type-generic strategies.** Pick what matters most, Sort the pile and Make it smaller apply to a pile of any type (next steps, parts, drafts, questions). Signatures are by name, so each type needs its own copy, or the engine needs a "same type in, same type out" signature it does not have. The shipped library already prioritizes in type-specific places (Make it better's big/small, Find something out's chase/kept, Decide something's ranked criteria). Proposal: ship copies for `next step` and `aim · sub` only.
2. **Not a to-do list.** Pick what matters most over `next step` items, and Plan it out, edge toward a task list. Kept inside the rule by: the output feeds the parent and is not ticked off; only the one `next step` reaches Home; set-aside items live in the goal's output, not as rows. Miguel should check this reading.
3. **Waiting and the lifecycle rule.** Wait well and Ask for a hand put a goal at rest on someone outside the app. Under CLAUDE.md that rest must be listed on Home, found after a reload, and ended by tap: "It's happened", "Ask again", "Go on without it", or "Set aside". Wait well step 4 makes sure an ending exists that does not depend on the other person. "Until when" is always words; no date countdown (Revision 47).
4. **One user, other people.** Find common ground and Write down what was agreed describe joint work, but only one person uses the app and nothing is sent between people (the message rule). These strategies are preparation and record, run by one side. Find common ground's step 3 ("together") may read as if the app runs the meeting; reword to "before, or with them".
5. **Stretched meanings.** `source` stands for "a person who has a say", and `strength` for "a resource you have" (a kiln slot, a skill). Both are close to their meanings in `MEANINGS` but not exact. `criterion · limit` stands for must-haves in Name what matters. If these confuse in testing, `strength`'s line could widen to "what is working, or what you have to work with".
6. **Whose call is it? gives `aim · revised`** when the decision is someone else's. That follows the shipped pattern (a different aim becomes its own goal) but may surprise someone who thought they were still deciding.
7. **Decide something passes an option to Find the weak spots as `claim`** (shipped). Shrink the stakes takes `option · one-way` directly; in the loop it binds `option · this`. Check the decision takes `decision`, so `decision · shared` needs a binding or a copy.
8. **Flip a coin and "the app never proposes".** The person flips; the app does not. If a tap-to-flip were added, it would be the app choosing, so it should stay a prompt.
9. **The basis is thin outside weighing.** The argument report grounds S1 to S12 and parts of S24, S25, S29, S30. Prioritizing, organizing, constraints and coordinating rest on general knowledge (effectuation, Getting to Yes, theory of constraints, Eisenhower, Getting Things Done, backcasting), named so they can be checked. No figures or studies are cited for them.
10. **Plan it out is a fourth skeleton.** Revision 51 settled three. Achievement goals (move, event, exam) fit none well: Make something wants a draft, Decide something a choice. Miguel may prefer Plan it out as a starter called from "What's in the way?" rather than a skeleton.
