# Goals: the strategy catalogue

**Date:** 2026-12-01. **Status:** proposals. Nothing here is decided or built unless it is marked *shipped*.
**Asked by Miguel:** an exhaustive catalogue of the strategies the library should offer: not only for getting unstuck, but for exploring, answering a question, research, organising, weighing decisions, re-strategising, reorienting and refining. It was to be found by running personas through each kind of work and capturing the nuances so they generalise across pursuits, at the points in a routine where a person gives input. Every operation states what it takes and what it gives.
**Supersedes** the narrower first pass, `reports/goals-strategy-library-scenarios.md`. That report's type map (§1, the dead ends) still stands.

## How this was made

Four groups of modes were each worked through by a separate agent, with 5 to 7 personas per mode from different walks of life. Each agent wrote one appendix, which holds the full personas, every strategy's prompts, the lateral links, and its own doubts:

| Appendix | Modes | Personas |
|---|---|---|
| [A](A-explore-and-orient.md) | Exploring, framing, orientation and reorientation, sensing | 7 people, each run through all four modes |
| [B](B-inquire-and-learn.md) | Answering a question, research, experimenting, sensemaking, learning a skill | 30 (6 per mode) |
| [C](C-decide-and-organize.md) | Weighing decisions, prioritising, organising, constraints and resources, coordinating with others | 29 |
| [D](D-execute-and-adapt.md) | Executing, getting unstuck, refinement, re-strategising, reviewing, finishing and waiting | 7 people, each run through all six modes |

This file merges the four. It removes duplicates, renames clashes, and organises everything by **moment**: a point in any routine where a certain kind of input is expected.

**How much to trust it.**
- *Verified in the code:* the shipped routines' signatures, the vocabulary, that any qualifier may follow any type (`typedName` in `src/goals/vocabulary.js`), and that no shipped routine uses the qualifier `shared`.
- *Not verified:* the methods the strategies are named after. Most come from the agents' general knowledge (marked [K] in the appendices). Only the parts backed by the four research reports in `reports/goals-starters-research-*.md` have any sourcing, and those reports rest on search summaries. The personas and prompts are constructed and untested.

---

## 1. The abstraction

Across about 70 personas, the same structure kept appearing. It has three layers.

**Layer 1: moments.** Any pursuit passes through a small set of moments. Fifteen cover everything the agents found:

| # | Moment | The person's state | The modes it serves |
|---|---|---|---|
| 1 | Setting out | The aim is vague, names a means, has no "done", or isn't only theirs | framing |
| 2 | Seeing the ground | Doesn't know what it takes, what they have, or who's involved | organising, constraints |
| 3 | Opening up | Too few ideas or options; doesn't know what's possible | exploring |
| 4 | Finding out | A question to answer, a claim to check, something to see or count | answering, research |
| 5 | Testing | A guess to try, in one sitting or over weeks; rival guesses | experimenting |
| 6 | Making sense | A pile, a log, rivals, a tangle, disagreement; "so what?" | sensemaking |
| 7 | Weighing and choosing | Options on the table; torn, unsure, or facing something hard to undo | weighing decisions |
| 8 | Ordering | Too much at once; what first; what depends on what; what to drop | prioritising, organising |
| 9 | Doing | A step to take, or none in sight; too big; not started; stopping for now | executing |
| 10 | Getting better | A skill gap or a draft to improve | learning, refinement |
| 11 | Something came back | A result, a surprise, a setback, silence | reviewing, re-strategising |
| 12 | Feeling and doubting | A feeling, avoidance, a doubt, lost interest | sensing, unstuck |
| 13 | Other people | Needs someone's view, yes, help or agreement, or is waiting on them | coordinating |
| 14 | Reorienting | Back after time away, mid-way, drifting, sunk cost, the method or the split isn't working, the goal or the decision is in question | reorientation, re-strategising |
| 15 | Ending | Done enough, putting it out, handing over, putting it down, reviewing | finishing, reviewing |

**Layer 2: the typed thing in hand picks the strategy.** At a moment, what the person holds is a value of some type, such as a `question`, a single `option`, a pile of `finding`s, a `feeling`, an `experiment result` or a `next step · waiting`. The strategies that take that type are the ones that fit. This is the fit rule Goals already has (`src/goals/fit.js`). Inside a moment, the type sorts the options without any branching. Two examples:

- *Making sense:* loose notes (`finding`, `quote`) → Sort the pile. A log (`data`) → Spot what repeats. Rival explanations (`hypothesis`, several) → Weigh the explanations. Disagreeing sources (`finding` plus `counterpoint`) → Make them fit.
- *Doing:* nothing named yet (`aim`) → Find the next step. A step too big (`next step`) → Make it smaller. A step plus dread (`next step`, `feeling`) → Lower the bar.

**Layer 3: a few axes explain how personas differ.** The same handful of differences recurred in every group. Each one is a choice the person makes once at a moment; the routine then remembers it (see §4). The variety comes from the person's own inputs, and there is no new machinery.

| Axis | One end | Other end | Where it shows up |
|---|---|---|---|
| **What you work with** | Documents, images, specs | People, your own eyes, tries, counts | Exploring (Look around against Find people who do it), research (Find and read against Ask someone, Go and look, Count it), getting better (Copy then vary against Get feedback) |
| **Time scale** | One sitting | Over days or weeks | Try it small against Plan a fair test; Do it against Practise it; Look at it now against Wait well |
| **Alone or with others** | You judge | Someone else sees it or shares the call | Look at it fresh against Get feedback; Choose against Find common ground; Prepare a conversation |
| **Head or gut** | Grid, criteria, evidence | Felt sense, pull and push | Choose against How does this sit?; Name what matters against What pulls you |
| **Who sets the bar** | You (`criterion · done`) | Someone else (`criterion · required`) | Am I ready? fits only the second; Go around it can't route around a required bar |
| **Undoable or not** | Easy to undo: go fast | Hard to undo (`option · one-way`): slow down | Decide something step 7; Shrink the stakes; Find the weak spots |
| **About the thing or about you** | A doubt or feeling about the work | About yourself (`hypothesis · self`) or another person | Settle a doubt, Name the feeling, Guess what they feel |
| **Where you start** | From nothing (`aim`) | From one idea (`option`), a pile, or the end (`criterion · done`) | Many before one against Twist it against Sort the pile against Work back from done |

Two further patterns cut across moments:

- **Every moment has an entry, a body and an ending.** Exploring has Pick what to take further, research has Settle on an answer, and waiting has Wait well's "if nothing comes". Every group found the open-ended modes (exploring, research, waiting, practising) need a stated ending so the routine can close, and that ending is always the person's call against a criterion they set at the start (Decide what's enough, Picture it done, Follow a thread's limit).
- **Moments chain by type.** The output of one is the input of the next: a decision → Map what it takes → Put it in order → Find the next step → Do it and say how it went → Learn from a try. §3 lists those links.

---

## 2. The catalogue, by moment

Each strategy appears once, with what it takes and gives. *Status:* **shipped** (the routine exists, by its library id), **earlier** (proposed in the first-pass report or the starter library, refined here), or **new**. *From:* the appendix that holds its full prompts.

### 1. Setting out

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| What's in the way? | aim → question, option, feeling, doubt, hypothesis · self, next step, next step · waiting | "I'm stuck before I start." The router: each list goes to the strategy that takes it | earlier | D, A |
| Find the real question | aim → question | "I don't even know what I'm asking." | shipped `way-question` | A, B |
| Why do you want this? | aim → criterion · purpose, option, aim · revised | "I need X" (a means, not a result) | new | A |
| Picture it done | aim → criterion · done, criterion · limit, question, aim · revised | "I'll know it when I see it." | new | A |
| Decide what's enough | aim, question → criterion · done, criterion · limit, question | "This could go on forever." (research) | new | B |
| Say it another way | question → question, finding, question · revised | "How do I get [a solution]?" | new | A |
| Name what matters | question → criterion, criterion · limit, criterion · shared | "What am I weighing it on?" | new | C |
| Name what good looks like | aim → criterion · done, criterion, source | "I want to get good at this, but what's good?" | new | B |

### 2. Seeing the ground

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Map what it takes | aim or decision → criterion · required, criterion · limit, aim · sub, option, question, next step | "I don't know what it entails." | earlier | C, D, A |
| What you have to work with | aim → criterion · limit, strength, source, question | "What have I got?" (C called it *Take stock*; renamed to avoid a clash) | new | C |
| Start from what you have | aim, strength, source → option, aim · revised, source | "I can't afford to do it properly." | new | C |
| Whose call is it? | aim or question → source · shared, source, criterion · required, criterion · shared, aim · revised, question | "It's not only up to me." (merges A's *Whose is it?*) | new | C, A |
| What's in your hands? | aim → next step, question, assumption, aim · revised | "I can't make them change." | new | A |
| Check what you know | question → finding, hypothesis, question · sub | "I sort of know this already." | new | B |
| Work back from done | aim, criterion · done → aim · then, criterion · done, next step | "I know the end, not the path." | new | C |
| How do these usually go? | option → finding, hypothesis, source, question | "It'll be different for me." (the outside view) | new | C |

### 3. Opening up (exploring)

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Look around | aim → source, picture, finding, question · open | "I don't know what's possible." | new | A |
| Find people who do it | aim → source, question, finding | "I don't know what it's really like." | new | A |
| Many before one | aim → option, option · kept, question | "I can only think of one way." | new | A |
| Open up the options | question → option, criterion | "Should I or shouldn't I?" | shipped `way-options` | C |
| See it from other sides | aim → question, counterpoint, option | "I'm only seeing it my way." | new | A |
| Twist it | option → option, option · kept | "That's the only idea I have." | new | A |
| Combine them | option, counterpoint → option, strength, assumption, counterpoint | "I want both." | new | C |
| Find one that's done | question or aim → source, strength, next step · this | "I've never done this." | new | D |
| Taste a few | option → next step, finding, feeling, option · kept | "I won't know until I try." | new | A |
| Follow a thread | finding → finding, question · chase, source, criterion · limit | "I keep coming back to this bit." | new | A |
| Pick what to take further | option, finding, feeling → finding, option · kept, counterpoint, aim · revised, question | "I've looked enough." (exploring's ending) | new | A |

### 4. Finding out (answering, research)

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Guess first | question → hypothesis, question · crux | "I think it's probably…" | shipped `way-guess` | B |
| Look into it | question → finding, counterpoint, question · open | "I need to find this out." | shipped `goal-look` | B |
| Break it down | question → question · sub | "Too big to look up in one go." | earlier (today only a step inside Look into it) | B |
| Where to look | question → source | "Where would I even find that?" | shipped `way-where` | B |
| Find and read | question → finding, doubt | (a chain of the two around it) | shipped `way-find-read` | — |
| Read it | source → finding, doubt (*also source*, proposed) | "I've found an article." | shipped `way-read` | B |
| Ask someone | source, question → finding (*also quote, source*, proposed) | "She'd know." | shipped `way-ask` | B, C |
| Go and look | question → finding, quote, question · open | "Nobody's written about this." | new | B |
| Count it | question (*also criterion*, proposed) → data, finding | "How often does it actually happen?" (variant: over days) | shipped `way-count` | B |
| Trace it back | quote → source, finding, doubt | "Everyone says…" (5 of 6 research personas) | new | B |
| Work it out roughly | question → claim, assumption · load-bearing | "How much? How many? Will it fit?" | new | B |
| Settle on an answer | question, finding, hypothesis → claim, next step, question · kept | "Is that the answer? Is it enough to go on?" | new | B |

### 5. Testing (experimenting)

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Try it small | hypothesis → experiment result, finding | "I could just try it." | shipped `way-try` | B, D |
| Plan a fair test | hypothesis → criterion, data · baseline, question · crux, next step · waiting | "I'd have to try it for a month." | new | B |
| Which guess is it? | hypothesis, finding → hypothesis, experiment result, claim | "It could be the flour, the heat or the starter." | new | B |
| Make a stand-in | question, hypothesis → draft, next step | "I don't want to build it all to find out." | new | B |
| Watch someone try it | draft, question → experiment result, quote, strength, counterpoint | "Will people actually get it?" | new | B |
| Turn a hunch into a guess | feeling → hypothesis, finding, question, question · crux, next step | "Something tells me…" | new | A |
| Can I do it? | aim → experiment result · baseline, counterpoint · big, strength | "Where am I, really?" | earlier | B |
| Keep a few notes as you go | aim → data, strength, finding | "I can't tell yet what I like." (doubtful: spans days and edges toward a habit log) | new | A |

### 6. Making sense

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Put findings together | finding, doubt (*also data, experiment result*, proposed) → finding, counterpoint, question · open | "What do they say together?" | shipped `way-together` | B |
| Make them fit | finding, counterpoint, hypothesis → claim · reconciled, counterpoint, question · open | "These say opposite things." | shipped `way-fit` | B |
| Sort the pile | a pile of any one type (finding, quote, source, picture, option, next step) → finding, drawing, question · open, option · kept / aim · sub | "Forty notes and no shape." (A, B and C each proposed it) | new | A, B, C |
| Spot what repeats | data, experiment result → finding, hypothesis, doubt | "I kept a log; is there a pattern?" | new | B |
| What would explain it? | finding, counterpoint → hypothesis, question | "Why does this keep happening?" | new | B |
| Look under it | counterpoint → finding, hypothesis, question · crux | "We fixed it and it came back." | new | A |
| When does it go right? | counterpoint → finding, strength, hypothesis, next step | "Nothing works." | new | A |
| Weigh the explanations | hypothesis, finding, evidence → claim, doubt, question · crux | "It could be any of these three." | new | B |
| Draw the connections | finding, claim → drawing, finding, question · open | "What leads to what?" | new | B |
| Say it plainly | finding, claim · reconciled, hypothesis, doubt · early (*also evidence*, proposed) → claim, question · crux | "So what's the answer?" | shipped `way-plain` | B |
| Back it up | claim, finding → evidence, doubt | "What supports this?" | shipped `way-back` | C |
| Argue the other side | claim → counterpoint, claim · revised | "What would they say?" | shipped `way-other-side` | C |
| So what? | claim, aim → next step, aim · revised, question · revised | "OK, I know this. What does it mean for me?" | new | B |
| Write it up | claim, finding, counterpoint, question · kept, question · crux (*also evidence, quote, drawing, doubt · kept*, proposed) → piece | "Put it on paper." | shipped `way-write` | B |

### 7. Weighing and choosing

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Try it on | option → finding | "What would it actually be like?" | shipped `way-try-on` | C |
| How does this sit? | option → feeling, criterion | "On paper it's right, but…" (C's *Flip a coin* merged in as a step) | new | A, C |
| What pulls you, what pushes you | option → option · kept, feeling, criterion, question | "I keep coming back to that one." | new | A |
| Step back | option, feeling → finding, criterion, doubt | "I can't think straight about this." | new | C |
| Enough to decide? | option, question · open → question · chase, question · kept, next step | "I need to know more first." | new | C |
| Find the weak spots | claim (*also outline*, proposed) → doubt, assumption · load-bearing, next step | "It can't go wrong." | shipped `way-weak` | C, D |
| Shrink the stakes | option · one-way → option, criterion · limit, criterion · done, next step | "There's no going back." | new | C |
| Choose | option, criterion, finding, counterpoint, doubt, assumption · load-bearing (*also claim*, proposed) → decision, next step | "Time to decide." | shipped `way-choose` | C |
| Find common ground | option, criterion, source · shared → criterion · shared, option, decision · shared, question · open | "We want different things." | new | C |

### 8. Ordering

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Pick what matters most | next step or aim · sub (many), criterion → next step, next step · later | "Everything is important." | new | C |
| What makes the rest easier? | next step, aim → next step, finding | "Everything's stuck." (the bottleneck) | new | C |
| Put it in order | aim · sub → aim · then, aim · sub, question, next step | "This needs that first." | new | C |
| Choose what's next | next step, question · open → next step · this, next step · waiting, next step · later | "Fourteen things; which now?" (D's *What comes first?* merged in) | new | A, D |
| Fit it to what you have | next step or outline, criterion · limit → next step · this, next step · later | "That won't fit before March." | new | D |
| Get round a limit | criterion · limit → assumption, question, option, next step | "I can't, because…" | new | C |
| Let it go | next step · later → decision, criterion, source, next step, question · crux | "I should say no." | new | C |
| Walk it through | outline → doubt, doubt · early, next step, next step · waiting, question | "Here's the plan." | new | D |

### 9. Doing

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Find the next step | aim → next step · this, question, criterion · expected | "Where do I start?" | earlier | D, A, C |
| Make it smaller | a too-big next step (also question, counterpoint, aim · sub) → smaller ones of the same type | "It's too big." | earlier | D, C, B |
| Lower the bar | next step, feeling → next step · small, next step · this | "It has to be perfect." | new | D |
| Pin it down | next step · this → next step · this (with when, where and the first minute) | "I'll do it sometime this week." | new | D |
| Do it and say how it went | next step · this, criterion · expected → finding, next step, feeling | "I'm back." | new | D |
| Come at it another way | question or counterpoint · this → next step · this, question · sub | "I keep hitting the same wall." | new | D |
| Leave a note for later | next step · this → finding, next step · this, question · open | "I have to stop." (checkpoint D as a routine) | earlier | D |

### 10. Getting better

*A skill:*

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Practise it | aim, counterpoint · big, criterion · done → experiment result, strength, counterpoint · small (loops, carrying the latest result) | "I know what's weak; now to fix it." | earlier | B, D |
| Test yourself | question, counterpoint · small, strength → experiment result, counterpoint · small, strength, next step | "I can't remember it." | new | B |
| Get feedback | draft or experiment result, source, criterion → strength, finding, counterpoint · big, counterpoint · small, question · open | "I can't judge this myself." (D's *Show it to someone* merged in) | new | B, D |
| Copy then vary | source → draft, finding, strength | "I don't know how they do it." | new | B |
| Change the practice | experiment result, counterpoint → hypothesis, next step, doubt · method | "Stuck at the same level for weeks." | new | B |
| Am I ready? | criterion · required, experiment result → claim, counterpoint, next step | "The test is in December." | new | B |

*A piece of work:*

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Shape it | aim → outline, criterion · done, criterion · limit, doubt · early | "Who's it for?" | shipped `way-shape` | — |
| Get a rough one out | outline, criterion · limit (*also finding, drawing*, proposed) → draft | "Start to finish, roughly." | shipped `way-rough` | — |
| Sketch to figure it out | question → drawing, finding | "I can't see it yet." | shipped `way-sketch` | — |
| Look at it fresh | draft, criterion · done, doubt · early → strength, counterpoint · big, counterpoint · small | "Is it any good?" | shipped `way-fresh` | D |
| Outline what's there | draft → outline, counterpoint · big | "It feels muddled." | new | D |
| Fix a part | aim, draft, criterion · done, strength → draft, counterpoint · small | (one big problem) | shipped `goal-fix` | D |
| Make it better | draft, counterpoint, strength → draft, counterpoint · small | "Fix the biggest thing." | shipped `way-better` | D |
| Try it two ways | draft, counterpoint · this → draft, strength, decision | "I don't know which way it should go." | new | D |
| Revise a piece | piece, counterpoint, question · open → piece · revised | "Version 2." | earlier (designed in `goals-design.md` §13.4) | D |

### 11. Something came back

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Learn from a try | experiment result, data, hypothesis, question · crux → finding, doubt, hypothesis · revised, doubt · method, next step | "I tried it. Now what?" | earlier | B, D |
| What surprised you? | finding, hypothesis → feeling, hypothesis, question · chase, question · kept | "I didn't expect that." | new | A |
| Learn from a setback | experiment result or finding, feeling → finding, strength, doubt · method, next step · small | "It went wrong." | new | D |
| Is this way working? | criterion · expected, finding or experiment result, criterion · limit → strength · method, doubt · method, next step | "Nothing's coming back." (checkpoint A as a routine) | earlier | D |

### 12. Feeling and doubting

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Name the feeling | feeling → doubt, question, criterion, aim · revised, feeling · this | "I'm scared / fed up / I keep putting it off." The entry for sensing. A's step "about you, the thing, someone else, or a result?" routes it onward | earlier | D, A |
| Settle a doubt | doubt → finding, experiment result, doubt · kept, question, hypothesis · self | "What if I'm wrong?" "Am I any good?" | earlier | D, B |
| Look at what you're avoiding | next step → feeling, question, next step, aim · revised | "I keep not doing it." | new | A |
| Remember why | aim, feeling → criterion, aim · revised, strength, next step · small | "I've gone off it." | new | D |
| Guess what they feel | aim → quote, hypothesis, feeling, question | "I don't get why they react like that." | new | A |

*Also in this moment, listed under their main moment:* Turn a hunch into a guess (5), How does this sit? (7), Lower the bar (9).

### 13. Other people

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Prepare a conversation | aim, feeling, question → criterion, criterion · shared, criterion · limit, next step · this, option, question · crux | "How do I bring it up?" | earlier | C, D |
| Make your case | claim, source → evidence, counterpoint, option, next step | "I need them to say yes." | new | C |
| Ask for a hand | next step → source, criterion · done, next step, next step · waiting | "I can't do this part alone." | new | C |
| Write down what was agreed | finding → decision · shared, next step, question · open, criterion | "We sort of agreed." | new | C |
| Wait well | next step · waiting → next step · this, criterion, next step | "Still no answer." Its last step, "if nothing comes, what then?", gives every wait an ending that does not depend on the other person | earlier | D, C, A |
| Go around it | next step · waiting → option, source, next step · this | "Can I do it without them?" | new | D |

*Also here:* Whose call is it? (2), Ask someone (4), Find common ground (7).

### 14. Reorienting and re-strategising

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Pick it back up | aim, next step, question · open → finding, aim · revised, next step · this, question · kept | "Where was I?" | new | A |
| Take stock | aim, criterion · done, criterion · limit → strength, question · open, counterpoint, criterion · done, next step | "Halfway. How am I doing?" | new | A |
| Take stock of what you know | question, finding, question · open, criterion · done → claim, question · chase, question · kept, doubt | "Twenty things read and I've lost the thread." (research) | new | B |
| Check the drift | aim, criterion · purpose → aim · revised, strength, aim · chase, next step | "Busy, but not on the thing." | new | A |
| Zoom out | aim, criterion · expected → criterion · expected, criterion · done, criterion · limit, aim · chase, next step | "This part is eating everything." | new | A |
| Start again from here | aim, strength, finding → doubt · method, strength · method, aim · revised, next step | "Only doing this because I started." | new | A |
| Do it another way | doubt · method → option · method, decision · method, criterion · expected | "This approach isn't working." | new | D |
| Split it differently | aim, question · sub, finding → question · sub, counterpoint, doubt · method | "The pieces don't add up." | new | D |
| Rework the plan | criterion · limit, aim · sub → aim · sub, aim · later, aim · revised, source, next step | "That's changed." | new | C |
| Still the right goal? | aim, finding, counterpoint → aim · revised | "Is this even what I want?" | earlier (shipped only as one step inside each skeleton) | D, A |
| Check the decision | decision, question · crux → decision · revised, finding, next step | "I keep second-guessing it." | earlier | C, D |

### 15. Ending

| Strategy | Takes → Gives | Cue | Status | From |
|---|---|---|---|---|
| Call it done | draft, criterion · done, counterpoint · small → piece, next step | "Is it ready?" (one step proposed: "better, or just different?") | shipped `way-done` | D |
| Put it out | piece → source, next step · this, question, next step · waiting | "It's ready; now what?" | new | D |
| Hand it over | piece or draft, source → finding, question · open, next step | "Someone else is taking this on." | new | D |
| Put it down well | aim, strength → strength, question · kept, criterion, finding | "Not this year." | new | D |
| What would you change? | the run → strength · method, doubt · method (*also finding, question · open, feeling*, proposed) | "Done. What would I do differently?" | shipped `way-change` | D, A, B |
| Make it a way of working | the run → a routine | "I'll do this again." | earlier (designed, wizard 4) | D |

**Counts:** 132 strategies, each listed once. 27 are shipped routines (every shipped routine except the three starting skeletons), 18 were proposed earlier and refined here, and 87 are new. The appendices give their own counts before merging.

---

## 3. How the strategies link sideways

A strategy's output is the input of strategies in other moments. These chains turned up across several pursuits; each arrow is a type in hand:

- **From not knowing to doing:** aim → *Map what it takes* → option → *Decide something* → decision → *Map what it takes* (again, on the chosen path) → aim · sub → *Put it in order* → aim · then → *Find the next step* → next step · this → *Do it and say how it went*.
- **From a feeling to a test:** feeling → *Name the feeling* → doubt → *Settle a doubt* → hypothesis · self → *Try it small* → experiment result → *Learn from a try* → next step.
- **From a claim heard to a claim made:** quote → *Trace it back* → source → *Read it* → finding → *Put findings together* → *Say it plainly* → claim → *So what?* → next step or aim · revised.
- **From a guess to an answer:** hypothesis (several) → *Which guess is it?* → experiment result → *Learn from a try* → *Weigh the explanations* → claim.
- **From practice to the gate:** aim → *Name what good looks like* → *Can I do it?* → experiment result · baseline, counterpoint · big → *Practise it* (for each gap) → *Am I ready?* → claim, next step.
- **From a draft to the world:** draft → *Look at it fresh* or *Get feedback* → counterpoint · big → *Fix a part* → *Call it done* → piece → *Put it out* → next step · waiting → *Wait well* → *Revise a piece*.
- **From a stall to a new method:** finding (nothing came back) → *Is this way working?* → doubt · method → *Do it another way* → decision · method. The routine is then changed through wizard 2: this is the self-correcting loop.

**The dead ends the first pass found are now closed.** Each is taken by at least one strategy here:

| Type | Was taken by | Now also taken by |
|---|---|---|
| experiment result, data | nothing | Learn from a try, Spot what repeats, Put findings together (signature edit), Change the practice, Am I ready? |
| evidence | nothing | Weigh the explanations; Say it plainly and Write it up (signature edits) |
| decision | nothing | Map what it takes, Check the decision |
| next step | nothing | Make it smaller, Pick what matters most, Choose what's next, Fit it, Lower the bar, Pin it down, Do it, Ask for a hand, Look at what you're avoiding |
| piece | nothing | Put it out, Hand it over, Revise a piece |
| feeling | nothing | Name the feeling, Turn a hunch into a guess, Lower the bar, Remember why, Step back, Learn from a setback, Pick what to take further |
| drawing, quote, picture | nothing | Write it up and Get a rough one out (signature edits), Trace it back, Sort the pile |

---

## 4. How a routine corrects itself

This refines Revision 62. "The inputs given to it change its structure for the same routine from then on, given the same inputs."

- **Same input = the same type, with its qualifier, at the same step.** A and D both found that the type alone is too coarse: dread and boredom are both `feeling`, and "don't know next" and "too big" both arrive at What's in the way?. With the qualifier (and Name the feeling as the single entry for feelings), the routine can learn something like "for this person, a feeling at this step is lost interest → Remember why". Matching by words would need judgement the app doesn't have.
- **First time:** the person picks a strategy from the ones that take the type. The pick is remembered for that step of that routine and offered first next time.
- **When it recurs:** the same type at the same step in a second goal using this routine → the app offers to make that strategy a fixed step there, with Undo.
- **When a step is always skipped**, such as an optional feeling question, the app offers to remove it.
- **Deliberately:** *What would you change?*, *Is this way working?* and *Do it another way* make changes on purpose, through wizard 2.

The routine then gets shorter for pursuits a person repeats, and stays open for ones it hasn't seen.

---

## 5. What the merged catalogue raises for decision

All four groups hit the first three of these independently.

1. **Fixed kinds of goal, or routines.** Each group found pursuits that fit none of Make, Find out or Decide:
   - organising: a move, an event (C proposes *Plan it out*);
   - learning a skill (B proposes *Get good at something*);
   - answering one question: *Find something out* is 14 steps, so B proposes *Look into it* plus *Settle on an answer*;
   - an achievement like the certification (first pass: *Reach something*).

   This supports Miguel's earlier point that the starts "should just be routines". The recommendation is that the three kinds stop being fixed: a goal runs any starting routine, and the library ships a handful marked as starts. It reopens Revision 51's "three skeletons", so it is Miguel's call.
2. **Resting goals.** Waiting on others, self-experiments over weeks, spaced practice, a draft left in the drawer, a piece out in the world: a goal can be neither running nor finished. Under `CLAUDE.md` each must be declared in `src/goals/lifecycle.js`, listed on Home with an ending control ("Look now", "It came through", "Set aside"), found after a reload, and given a leave-halfway flow. Time stays words: nothing wakes a resting goal; the person brings it back (Revision 47).
3. **An action step in Goals.** Do it and say how it went, Pin it down and Practise it assume a step whose answer is "I did it" plus words. If a next step in Goals stays words only, these collapse into "write what happened".
4. **Strategies that work on any type.** Sort the pile, Make it smaller and Pick what matters most apply to a pile of any type. Signatures match by name, so either each type gets its own copy, or the engine gets a "same type in, same type out" signature it doesn't have today. C proposes copies for `next step` and `aim · sub` only, for now.
5. **The vocabulary.** No group needed a new type. Proposed qualifiers, consolidated:

   | Qualifier | Meaning | Proposed by | Note |
   |---|---|---|---|
   | required | A bar someone else sets: exam, permit, doctor's OK | first pass; B, C, D | All agree |
   | waiting | A step that waits on someone, something or time | first pass; B, C, D | All agree; it is what puts a goal at rest |
   | self | A guess about your own ability (`hypothesis · self`) | first pass; A, D | B found it unnecessary in its modes |
   | purpose | What it's really for (`criterion · purpose`), which outlives revisions of the aim | A | Read by five strategies |
   | later | Set aside on purpose, to come back to | C | **Conflict:** D uses the existing `kept` for this. Recommend `later`, so that `kept` keeps its meaning of "kept open, and stated in the output" |
   | then | A part that waits on the one before (`aim · then`), as against `sub` (any order) | C | Answers the first pass's open question about order among sub-goals |
   | baseline | Where you started (`experiment result · baseline`), so a carried latest result doesn't overwrite it | B | Needed by every learner and self-experiment |

   It also uses existing qualifiers on new types: `next step · this / sub / small`, `option · method`, `decision · method / shared / revised`, `criterion · shared`, `source · shared`, `aim · chase / sub / later`, `piece · revised`, `feeling · this`, `doubt · kept`, `hypothesis · revised`. Each needs a phrasebook line.
6. **Signature edits to shipped routines:**
   - *Read it* also gives source.
   - *Ask someone* also gives quote and source.
   - *Count it* also takes criterion.
   - *Put findings together* also takes data and experiment result.
   - *Say it plainly* also takes evidence.
   - *Write it up* also takes evidence, quote, drawing and doubt · kept.
   - *Choose* also takes claim.
   - *Get a rough one out* also takes finding and drawing.
   - *Find the weak spots* also takes outline.
   - *Call it done* and *What would you change?* gain the steps noted above.
7. **"The app never proposes."** These strategies name generic angles as prompts: *Twist it* ("smaller, bigger, the opposite"), *See it from other sides* ("a beginner, an expert, a critic"), *Come at it another way* ("work backwards? a simpler version?") and *How does this sit?* (the coin). The agents read these as questions, not content, like the shipped "imagine it didn't work out". Each is the nearest its group came to the line.
8. **Sensitive ground.**
   - *Guess what they feel*, *Remember why* and *Name the feeling* sit close to coaching. They name and record; they never interpret.
   - *Plan a fair test* on your own body (stopping a medicine, say) could cause harm. B asks whether a step should say "Is this safe to change without asking someone qualified?"
9. **A side goal is not a sub-goal.** *Check the drift* and *Zoom out* give `aim · chase`: a goal of its own, noticed in passing. It doesn't feed the parent, so it sits awkwardly with the invariant. It needs a place on Home ("an idea for a goal", with Start and Let go).
10. **Basis.** Most named methods come from general knowledge, unchecked this session. Examples: five whys, SCAMPER, the Six Thinking Hats, Designing Your Life, Focusing, Nonviolent Communication, effectuation, *Getting to Yes*, theory of constraints, the Eisenhower matrix, *Getting Things Done*, backcasting, Fermi estimation, retrieval practice and spacing, and worked examples. Before any of them ship with a "grounded in" line, a research pass should check the attributions and whether each holds up.

---

## 6. If the library grows in waves

A suggestion, not a plan. The first wave closes the worst dead ends and covers the moments every group hit. It needs no decision on resting goals or action steps.

1. **First wave (8 routines):** Find the next step, Make it smaller (for `next step`), Name the feeling, Settle a doubt, Learn from a try, Map what it takes, Check the decision, Take stock. It also includes signature edits 6 for the shipped routines.
2. **Second wave (once kinds become routines):** the starting routines Plan it out, Get good at something and Answer a question, with what they call: Put it in order, Pick what matters most, Choose what's next, Name what good looks like, Can I do it?, Practise it, Am I ready?, Settle on an answer.
3. **Third wave (once resting goals have a lifecycle):** Wait well, Go around it, Plan a fair test, Put it out, Put it down well, Leave a note for later.
4. **The rest**, by evidence from use: whichever moments people reach for and find nothing.
