# Goals: the strategy catalogue

**Date:** 2026-12-01, reshaped the same day after Revision 67. **Status:** proposals. Nothing here is decided or built unless it is marked *shipped* or quoted as Miguel's decision.
**Asked by Miguel:**
- an exhaustive catalogue of strategies for every kind of thinking work, found by running personas through each kind;
- every strategy's inputs and outputs stated;
- every output feeding back into its parent (Revision 66);
- the whole framed as production (Revision 67).

**Supersedes** the narrower first pass, `reports/goals-strategy-library-scenarios.md`. That report's type map (§1, the dead ends) still stands.

## How this was made, and how much to trust it

Four groups of modes were each worked through by a separate agent, with 5 to 7 personas per mode from different walks of life (about 70 people in all). Each agent wrote one appendix, which holds the personas, every strategy's prompts, the lateral links and its own doubts:

| Appendix | Modes |
|---|---|
| [A](A-explore-and-orient.md) | Exploring, framing, orientation and reorientation, sensing |
| [B](B-inquire-and-learn.md) | Answering a question, research, experimenting, sensemaking, learning a skill |
| [C](C-decide-and-organize.md) | Weighing decisions, prioritising, organising, constraints and resources, coordinating with others |
| [D](D-execute-and-adapt.md) | Executing, getting unstuck, refinement, re-strategising, reviewing, finishing and waiting |

The appendices were written before Revision 67. Where an appendix proposes a separate kind of goal (Plan it out, Get good at something, Answer a question), this file overrides it: those pursuits are productions under the one loop (§1).

- **Verified in the code:**
  - the shipped routines' signatures;
  - the vocabulary;
  - that any qualifier may follow any type (`typedName`, `src/goals/vocabulary.js`);
  - that no shipped routine uses the qualifier `shared`;
  - that every output in §4 has a return mode. A script checked all 132 strategies against the table in §3.
- **Not verified:** the methods the strategies are named after. Most come from the agents' general knowledge (marked [K] in the appendices). The four research reports in `reports/goals-starters-research-*.md` give some sourcing, but they rest on search summaries. The personas and prompts are constructed and untested.

---

## 1. The frame: every goal is a production

Miguel (Revision 67, and this session): learning a skill, organising a move or an event, and the like are productions under Make something. In trying to create the output, a person meets gaps in skill, knowledge, capability or feeling, and learns by closing them. Finding something out and deciding something stay as starts, because they too produce an artifact the parent uses: knowledge is "a requisite of understanding, of knowing what to do next and whether something is the right fit and whether you need to re-strategize or plan around", and a decision is likewise a product. "The general abstraction of production goes into goal achievement, which is the production either of a feeling, a physical object, or something else." The routine supplies the structure, and the structure supplies "obvious slots for the user to define for themselves how they want to go about doing something". The routine's job is "recursively break[ing] down your pursuits, offloading context and focusing on one thing at a time, with the invariance of each thing you're focusing on ultimately being relevant to what you want to do."

What follows from that:

- **One shape for every goal:** produce something, look at it against what you want, close the gaps, produce the next version.
- **Three kinds of product, one loop.** Make something produces a thing, a performance or a plan. Find something out produces knowledge. Decide something produces a decision. A goal's product can also be a feeling, such as "at peace with the decision".
- **A gap is a sub-production.** Its product (a better part, a finding, a decision, a resource, a named feeling) returns to the parent and changes what the parent makes next.
- **Every focus is relevant by construction.** You only ever work on a gap that this production's last look found. Every sub-goal exists because the parent needs its product.

## 2. The loop and its slots

### 2.1 The loop, in each of the three shapes

The three shipped skeletons already follow one loop. The table names each slot and what fills it in each shape.

| Slot of the loop | Make something | Find something out | Decide something |
|---|---|---|---|
| **1. What you're producing**, and what "done enough" means | aim → piece; Shape it | question → claim, piece; Find the real question | question → decision; "What are you really deciding?" |
| **2. The ground**: what it takes, what you have, whose it is | (not yet a step) | (not yet a step) | (not yet a step) |
| **3. A first version**: the roughest whole attempt now | Get a rough one out (for a skill: try the whole thing once, as you are) | Guess first (your answer before you look) | Open up the options; *proposed:* "If you had to choose today, which?" |
| **4. Look at it** against "done": which gaps? | Look at it fresh | Make them fit, Say it plainly | How each option does on what matters; which are hard to undo |
| **5. Work each gap**, a sub-production, by kind (§2.2) | For each big problem: Fix a part | For each smaller question: Look into it | For each option: Try it on; for each one-way option: Find the weak spots |
| **6. The next version**, with what came back | the carried draft | claims revised with the findings | Choose |
| **7. Reorient** if the look says the aim, method or decision is wrong | Is this still what you want to make? | Is it still the right question? | What would make you come back and change it? |
| **8. Done enough, and after** | Call it done; What would you change? | Write it up; What would you change? | Choose's next step; What would you change? |

Two proposals follow from the table:
- **Slot 2 (the ground)** is missing from all three skeletons. The certification and the move both stalled there, so *Map what it takes* belongs as an early step, or as the first thing a "What's in the way?" answer leads to.
- **Decide something has no first version.** A provisional pick, made early and tested, would give it the same rough-then-improve rhythm as the other two.

### 2.2 The kinds of gap

Slot 4 names the gaps; slot 5 works each one as a sub-production. Each gap kind has an artifact it produces, and that artifact returns to the parent:

| Gap | The person says | Its product | It returns to the parent as | Worked by (§4) |
|---|---|---|---|---|
| **Skill** | "I can't do this part yet." | A better attempt (`draft`, `experiment result`) | State: the carried attempt. Work: what's still weak (`counterpoint · small`) | 4.8: Practise it, Test yourself, Get feedback, Copy then vary |
| **A part of the piece** | "This part is wrong." | A better draft | State: the carried draft | 4.8: Fix a part, Make it better, Try it two ways |
| **Knowledge** | "I don't know how, what or why." | `finding`, `claim` | State: what the parent now knows. Work: what's still open | 4.9, 4.10 |
| **Uncertainty** | "I'm not sure it'll work." | `experiment result`, `finding` | State | 4.11 |
| **A choice** | "I have to pick." | `decision` | State: the decision. Work: its next step | 4.12, or Decide something as a sub-goal |
| **Capability and order** | "I don't have it, can't afford it, or don't know what comes first." | `next step`, `aim · sub`, `criterion · limit`, `source` | Work: the parts and steps. State: the limits | 4.13 |
| **A feeling** | "I'm scared, stuck, or I've gone off it." | Whichever gap it turns into, a rule to keep, or a smaller aim | Work: the gap it named. State: `criterion`, `aim · revised` | 4.14 |
| **Other people** | "I need their yes or their help." | `decision · shared`, `finding` | State | 4.15 |
| **The aim, the method or a decision itself** | "Is this still what I want? Is this way working?" | `aim · revised`, `doubt · method`, `decision · revised` | State, or a method change | 4.6 |

**Skills are learned here.** In the certification goal, "cueing form" is a skill gap found by running a session; it is closed by practising just that part, and the better cueing returns to the next session you run. The record of closed skill gaps is what was learned. (Inferred from Miguel's framing, not tested.)

### 2.3 Slots are where the person defines how

Every loop slot and every gap kind is a slot in the sense Miguel describes. The routine fixes what each slot must take in and give back. The person chooses, or writes, how to fill it. The strategies in §4 are the library's fillers for each slot; the person's own routines can fill it too, if they take and give the same types (the existing fit rule, `src/goals/fit.js`). What they choose is remembered (§6).

---

## 3. The return rule: every output feeds the parent

Miguel (this session): each strategy must produce an output that feeds back into its parent. That can be by producing more work; by changing state so the routine streamlines processing the new input; or by changing the routine so the input is accounted for and turns into work.

**The rule:** every output of every strategy returns to its parent in exactly one of three ways:

| Return | What the parent does with it | Types (with the qualifiers that make the difference) |
|---|---|---|
| **Work** | Goes through it: each item is a sub-production (a For each), or a step to take. An empty list means nothing to do, and the parent moves on. | question (plain, `open`, `sub`, `chase`, `this`), counterpoint (plain, `big`, `this`), option (plain, `one-way`), hypothesis (plain, `self`), doubt (plain), source (plain, `shared`), quote, next step (plain, `this`, `small`, `sub`), aim · sub, aim · then, **feeling** |
| **State** | Replaces or updates a value it holds, and carries on. Later steps read the new value, and steps the new state makes unnecessary pass straight through. | aim · revised, aim · later, every criterion, every decision, draft, piece, outline, claim, finding, evidence, strength, experiment result, data, drawing, picture, assumption, question · kept / revised / crux, doubt · kept / early, option · kept, next step · later / kept / waiting, counterpoint · small, hypothesis · revised |
| **Method** | Changes the routine: a step added, swapped, reworded or dropped, through wizard 2 ("Change how this goes"), with Undo. | doubt · method, strength · method, option · method, decision · method, a routine (Make it a way of working) |

Rules that came out of checking all 132 strategies against this table:

1. **A feeling is a gap.** Nine strategies hand back a plain `feeling`. It returns as work, and the parent works it with *Name the feeling*. That turns it into another gap (a question, a doubt, a guess about yourself), a rule to keep (`criterion`), or a smaller aim (`aim · revised`).
2. **No side goals.** *Check the drift* and *Zoom out* used to give `aim · chase`, a separate goal that fed nothing back. They now give `aim · sub` (it is part of this production: work) or `aim · later` (not now: state, recorded in this goal's output, and offered as a goal of its own when this one ends).
3. **"Kept on purpose" is state.** A question left open, a doubt lived with, or an option set aside is stated in the product (the write-up's "still open" section, the decision's caveats). The parent reads it there.
4. **A method change applies to this goal's own instance of the method.** *Decided by Miguel, roadmap Revision 71:* "method changes apply to the runtime. The templates stay the same, but the particular instantiation of that method belongs to the user, and any created routines in the process of that execution also remains to the user." The template is not changed. A change the person wants again reaches a later goal by starting it from how they did this one, or by making the run a way of working.
5. **A state change carries forward.** *Default taken; Miguel to confirm.* When a sub-goal changes the parent's state (a firmer "done", a revised aim, a changed decision), the parent carries on from where it is with the new value. The next look (slot 4) judges against it. Steps already done are not rerun, but the parent offers to revisit any done step that read the changed value. A revised aim from below updates the parent's aim in place, rather than becoming a separate goal (today's shipped behaviour, `aim · revised` "can be a goal of its own"). The person can still choose "make it a goal of its own", which gives `aim · later` under rule 2.
6. **Make it a way of working** is the one strategy whose only output is a method change. It returns to the library, not to one parent. It runs at the end of a goal, so its "parent" is every later goal that uses the routine.

---

## 4. The catalogue, by slot

Each strategy fills one slot of the loop (§2) or works one kind of gap (§2). **Gives back** sorts every output by how it returns to the parent (§3): **work** the parent goes through, **state** the parent updates and carries on with, or a **method** change. *Status:* **shipped** (by library id), **earlier** (proposed before, refined), or **new**. *From:* the appendix with its full prompts.

### 4.1 Loop: What you are producing

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| What's in the way? | aim | **Work:** question, option, feeling, doubt, hypothesis · self, next step · **State:** next step · waiting | "I'm stuck before I start." The router: each list goes to the strategy that takes it | earlier | D, A |
| Find the real question | aim | **Work:** question | "I don't even know what I'm asking." | shipped `way-question` | A, B |
| Why do you want this? | aim | **Work:** option · **State:** criterion · purpose, aim · revised | "I need X" (a means, not a result) | new | A |
| Picture it done | aim | **Work:** question · **State:** criterion · done, criterion · limit, aim · revised | "I'll know it when I see it." | new | A |
| Decide what's enough | aim, question | **Work:** question · **State:** criterion · done, criterion · limit | "This could go on forever." (research) | new | B |
| Say it another way | question | **Work:** question · **State:** finding, question · revised | "How do I get [a solution]?" | new | A |
| Name what matters | question | **State:** criterion, criterion · limit, criterion · shared | "What am I weighing it on?" | new | C |
| Name what good looks like | aim | **Work:** source · **State:** criterion · done, criterion | "I want to get good at this, but what's good?" | new | B |

### 4.2 Loop: The ground

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Map what it takes | aim or decision | **Work:** aim · sub, option, question, next step · **State:** criterion · required, criterion · limit | "I don't know what it entails." | earlier | C, D, A |
| What you have to work with | aim | **Work:** source, question · **State:** criterion · limit, strength | "What have I got?" (C called it *Take stock*; renamed to avoid a clash) | new | C |
| Start from what you have | aim, strength, source | **Work:** option, source · **State:** aim · revised | "I can't afford to do it properly." | new | C |
| Whose call is it? | aim or question | **Work:** source · shared, source, question · **State:** criterion · required, criterion · shared, aim · revised | "It's not only up to me." (merges A's *Whose is it?*) | new | C, A |
| What's in your hands? | aim | **Work:** next step, question · **State:** assumption, aim · revised | "I can't make them change." | new | A |
| Check what you know | question | **Work:** hypothesis, question · sub · **State:** finding | "I sort of know this already." | new | B |
| Work back from done | aim, criterion · done | **Work:** aim · then, next step · **State:** criterion · done | "I know the end, not the path." | new | C |
| How do these usually go? | option | **Work:** hypothesis, source, question · **State:** finding | "It'll be different for me." (the outside view) | new | C |

### 4.3 Loop: A first version: opening up

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Look around | aim | **Work:** source, question · open · **State:** picture, finding | "I don't know what's possible." | new | A |
| Find people who do it | aim | **Work:** source, question · **State:** finding | "I don't know what it's really like." | new | A |
| Many before one | aim | **Work:** option, question · **State:** option · kept | "I can only think of one way." | new | A |
| Open up the options | question | **Work:** option · **State:** criterion | "Should I or shouldn't I?" | shipped `way-options` | C |
| See it from other sides | aim | **Work:** question, counterpoint, option | "I'm only seeing it my way." | new | A |
| Twist it | option | **Work:** option · **State:** option · kept | "That's the only idea I have." | new | A |
| Combine them | option, counterpoint | **Work:** option, counterpoint · **State:** strength, assumption | "I want both." | new | C |
| Find one that's done | question or aim | **Work:** source, next step · this · **State:** strength | "I've never done this." | new | D |
| Taste a few | option | **Work:** next step, feeling · **State:** finding, option · kept | "I won't know until I try." | new | A |
| Follow a thread | finding | **Work:** question · chase, source · **State:** finding, criterion · limit | "I keep coming back to this bit." | new | A |
| Pick what to take further | option, finding, feeling | **Work:** counterpoint, question · **State:** finding, option · kept, aim · revised | "I've looked enough." (exploring's ending) | new | A |

### 4.4 Loop: Doing the next step

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Find the next step | aim | **Work:** next step · this, question · **State:** criterion · expected | "Where do I start?" | earlier | D, A, C |
| Make it smaller | a too-big next step (also question, counterpoint, aim · sub) | **Work:** smaller ones of the same type | "It's too big." | earlier | D, C, B |
| Lower the bar | next step, feeling | **Work:** next step · small, next step · this | "It has to be perfect." | new | D |
| Pin it down | next step · this | **Work:** next step · this | "I'll do it sometime this week." | new | D |
| Do it and say how it went | next step · this, criterion · expected | **Work:** next step, feeling · **State:** finding | "I'm back." | new | D |
| Come at it another way | question or counterpoint · this | **Work:** next step · this, question · sub | "I keep hitting the same wall." | new | D |
| Leave a note for later | next step · this | **Work:** next step · this, question · open · **State:** finding | "I have to stop." (checkpoint D as a routine) | earlier | D |

### 4.5 Loop: Looking at what came back

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Learn from a try | experiment result, data, hypothesis, question · crux | **Work:** doubt, next step · **State:** finding, hypothesis · revised · **Method:** doubt · method | "I tried it. Now what?" | earlier | B, D |
| What surprised you? | finding, hypothesis | **Work:** feeling, hypothesis, question · chase · **State:** question · kept | "I didn't expect that." | new | A |
| Learn from a setback | experiment result or finding, feeling | **Work:** next step · small · **State:** finding, strength · **Method:** doubt · method | "It went wrong." | new | D |
| Is this way working? | criterion · expected, finding or experiment result, criterion · limit | **Work:** next step · **Method:** strength · method, doubt · method | "Nothing's coming back." (checkpoint A as a routine) | earlier | D |

### 4.6 Loop: Reorienting

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Pick it back up | aim, next step, question · open | **Work:** next step · this · **State:** finding, aim · revised, question · kept | "Where was I?" | new | A |
| Take stock | aim, criterion · done, criterion · limit | **Work:** question · open, counterpoint, next step · **State:** strength, criterion · done | "Halfway. How am I doing?" | new | A |
| Take stock of what you know | question, finding, question · open, criterion · done | **Work:** question · chase, doubt · **State:** claim, question · kept | "Twenty things read and I've lost the thread." (research) | new | B |
| Check the drift | aim, criterion · purpose | **Work:** aim · sub, next step · **State:** aim · revised, strength, aim · later | "Busy, but not on the thing." | new | A |
| Zoom out | aim, criterion · expected | **Work:** aim · sub, next step · **State:** criterion · expected, criterion · done, criterion · limit, aim · later | "This part is eating everything." | new | A |
| Start again from here | aim, strength, finding | **Work:** next step · **State:** aim · revised · **Method:** doubt · method, strength · method | "Only doing this because I started." | new | A |
| Do it another way | doubt · method | **State:** criterion · expected · **Method:** option · method, decision · method | "This approach isn't working." | new | D |
| Split it differently | aim, question · sub, finding | **Work:** question · sub, counterpoint · **Method:** doubt · method | "The pieces don't add up." | new | D |
| Rework the plan | criterion · limit, aim · sub | **Work:** aim · sub, source, next step · **State:** aim · later, aim · revised | "That's changed." | new | C |
| Still the right goal? | aim, finding, counterpoint | **State:** aim · revised | "Is this even what I want?" | earlier (shipped only as one step inside each skeleton) | D, A |
| Check the decision | decision, question · crux | **Work:** next step · **State:** decision · revised, finding | "I keep second-guessing it." | earlier | C, D |

### 4.7 Loop: Done enough, and after

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Call it done | draft, criterion · done, counterpoint · small | **Work:** next step · **State:** piece | "Is it ready?" (one step proposed: "better, or just different?") | shipped `way-done` | D |
| Put it out | piece | **Work:** source, next step · this, question · **State:** next step · waiting | "It's ready; now what?" | new | D |
| Hand it over | piece or draft, source | **Work:** question · open, next step · **State:** finding | "Someone else is taking this on." | new | D |
| Put it down well | aim, strength | **State:** strength, question · kept, criterion, finding | "Not this year." | new | D |
| What would you change? | the run | **Work:** question · open, feeling · **State:** finding · **Method:** strength · method, doubt · method | "Done. What would I do differently?" | shipped `way-change` | D, A, B |
| Make it a way of working | the run | **Method:** a routine | "I'll do this again." | earlier (designed, wizard 4) | D |

### 4.8 Gap: Skill, or a part of the piece

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Practise it | aim, counterpoint · big, criterion · done | **State:** experiment result, strength, counterpoint · small | "I know what's weak; now to fix it." | earlier | B, D |
| Test yourself | question, counterpoint · small, strength | **Work:** next step · **State:** experiment result, counterpoint · small, strength | "I can't remember it." | new | B |
| Get feedback | draft or experiment result, source, criterion | **Work:** counterpoint · big, question · open · **State:** strength, finding, counterpoint · small | "I can't judge this myself." (D's *Show it to someone* merged in) | new | B, D |
| Copy then vary | source | **State:** draft, finding, strength | "I don't know how they do it." | new | B |
| Change the practice | experiment result, counterpoint | **Work:** hypothesis, next step · **Method:** doubt · method | "Stuck at the same level for weeks." | new | B |
| Am I ready? | criterion · required, experiment result | **Work:** counterpoint, next step · **State:** claim | "The test is in December." | new | B |
| Shape it | aim | **State:** outline, criterion · done, criterion · limit, doubt · early | "Who's it for?" | shipped `way-shape` | — |
| Get a rough one out | outline, criterion · limit (*also finding, drawing*, proposed) | **State:** draft | "Start to finish, roughly." | shipped `way-rough` | — |
| Sketch to figure it out | question | **State:** drawing, finding | "I can't see it yet." | shipped `way-sketch` | — |
| Look at it fresh | draft, criterion · done, doubt · early | **Work:** counterpoint · big · **State:** strength, counterpoint · small | "Is it any good?" | shipped `way-fresh` | D |
| Outline what's there | draft | **Work:** counterpoint · big · **State:** outline | "It feels muddled." | new | D |
| Fix a part | aim, draft, criterion · done, strength | **State:** draft, counterpoint · small | (one big problem) | shipped `goal-fix` | D |
| Make it better | draft, counterpoint, strength | **State:** draft, counterpoint · small | "Fix the biggest thing." | shipped `way-better` | D |
| Try it two ways | draft, counterpoint · this | **State:** draft, strength, decision | "I don't know which way it should go." | new | D |
| Revise a piece | piece, counterpoint, question · open | **State:** piece · revised | "Version 2." | earlier (designed in `goals-design.md` §13.4) | D |

### 4.9 Gap: Knowledge: finding out

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Guess first | question | **Work:** hypothesis · **State:** question · crux | "I think it's probably…" | shipped `way-guess` | B |
| Look into it | question | **Work:** counterpoint, question · open · **State:** finding | "I need to find this out." | shipped `goal-look` | B |
| Break it down | question | **Work:** question · sub | "Too big to look up in one go." | earlier (today only a step inside Look into it) | B |
| Where to look | question | **Work:** source | "Where would I even find that?" | shipped `way-where` | B |
| Find and read | question | **Work:** doubt · **State:** finding | (a chain of the two around it) | shipped `way-find-read` | — |
| Read it | source | **Work:** doubt, source · **State:** finding | "I've found an article." | shipped `way-read` | B |
| Ask someone | source, question | **Work:** quote, source · **State:** finding | "She'd know." | shipped `way-ask` | B, C |
| Go and look | question | **Work:** quote, question · open · **State:** finding | "Nobody's written about this." | new | B |
| Count it | question (*also criterion*, proposed) | **State:** data, finding | "How often does it actually happen?" (variant: over days) | shipped `way-count` | B |
| Trace it back | quote | **Work:** source, doubt · **State:** finding | "Everyone says…" (5 of 6 research personas) | new | B |
| Work it out roughly | question | **State:** claim, assumption · load-bearing | "How much? How many? Will it fit?" | new | B |
| Settle on an answer | question, finding, hypothesis | **Work:** next step · **State:** claim, question · kept | "Is that the answer? Is it enough to go on?" | new | B |

### 4.10 Gap: Knowledge: making sense

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Put findings together | finding, doubt (*also data, experiment result*, proposed) | **Work:** counterpoint, question · open · **State:** finding | "What do they say together?" | shipped `way-together` | B |
| Make them fit | finding, counterpoint, hypothesis | **Work:** counterpoint, question · open · **State:** claim · reconciled | "These say opposite things." | shipped `way-fit` | B |
| Sort the pile | a pile of any one type (finding, quote, source, picture, option, next step) | **Work:** question · open, aim · sub · **State:** finding, drawing, option · kept | "Forty notes and no shape." (A, B and C each proposed it) | new | A, B, C |
| Spot what repeats | data, experiment result | **Work:** hypothesis, doubt · **State:** finding | "I kept a log; is there a pattern?" | new | B |
| What would explain it? | finding, counterpoint | **Work:** hypothesis, question | "Why does this keep happening?" | new | B |
| Look under it | counterpoint | **Work:** hypothesis · **State:** finding, question · crux | "We fixed it and it came back." | new | A |
| When does it go right? | counterpoint | **Work:** hypothesis, next step · **State:** finding, strength | "Nothing works." | new | A |
| Weigh the explanations | hypothesis, finding, evidence | **Work:** doubt · **State:** claim, question · crux | "It could be any of these three." | new | B |
| Draw the connections | finding, claim | **Work:** question · open · **State:** drawing, finding | "What leads to what?" | new | B |
| Say it plainly | finding, claim · reconciled, hypothesis, doubt · early (*also evidence*, proposed) | **State:** claim, question · crux | "So what's the answer?" | shipped `way-plain` | B |
| Back it up | claim, finding | **Work:** doubt · **State:** evidence | "What supports this?" | shipped `way-back` | C |
| Argue the other side | claim | **Work:** counterpoint · **State:** claim · revised | "What would they say?" | shipped `way-other-side` | C |
| So what? | claim, aim | **Work:** next step · **State:** aim · revised, question · revised | "OK, I know this. What does it mean for me?" | new | B |
| Write it up | claim, finding, counterpoint, question · kept, question · crux (*also evidence, quote, drawing, doubt · kept*, proposed) | **State:** piece | "Put it on paper." | shipped `way-write` | B |

### 4.11 Gap: Uncertainty: testing

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Try it small | hypothesis | **State:** experiment result, finding | "I could just try it." | shipped `way-try` | B, D |
| Plan a fair test | hypothesis | **State:** criterion, data · baseline, question · crux, next step · waiting | "I'd have to try it for a month." | new | B |
| Which guess is it? | hypothesis, finding | **Work:** hypothesis · **State:** experiment result, claim | "It could be the flour, the heat or the starter." | new | B |
| Make a stand-in | question, hypothesis | **Work:** next step · **State:** draft | "I don't want to build it all to find out." | new | B |
| Watch someone try it | draft, question | **Work:** quote, counterpoint · **State:** experiment result, strength | "Will people actually get it?" | new | B |
| Turn a hunch into a guess | feeling | **Work:** hypothesis, question, next step · **State:** finding, question · crux | "Something tells me…" | new | A |
| Can I do it? | aim | **Work:** counterpoint · big · **State:** experiment result · baseline, strength | "Where am I, really?" | earlier | B |
| Keep a few notes as you go | aim | **State:** data, strength, finding | "I can't tell yet what I like." (doubtful: spans days and edges toward a habit log) | new | A |

### 4.12 Gap: A choice

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Try it on | option | **State:** finding | "What would it actually be like?" | shipped `way-try-on` | C |
| How does this sit? | option | **Work:** feeling · **State:** criterion | "On paper it's right, but…" (C's *Flip a coin* merged in as a step) | new | A, C |
| What pulls you, what pushes you | option | **Work:** feeling, question · **State:** option · kept, criterion | "I keep coming back to that one." | new | A |
| Step back | option, feeling | **Work:** doubt · **State:** finding, criterion | "I can't think straight about this." | new | C |
| Enough to decide? | option, question · open | **Work:** question · chase, next step · **State:** question · kept | "I need to know more first." | new | C |
| Find the weak spots | claim (*also outline*, proposed) | **Work:** doubt, next step · **State:** assumption · load-bearing | "It can't go wrong." | shipped `way-weak` | C, D |
| Shrink the stakes | option · one-way | **Work:** option, next step · **State:** criterion · limit, criterion · done | "There's no going back." | new | C |
| Choose | option, criterion, finding, counterpoint, doubt, assumption · load-bearing (*also claim*, proposed) | **Work:** next step · **State:** decision | "Time to decide." | shipped `way-choose` | C |
| Find common ground | option, criterion, source · shared | **Work:** option, question · open · **State:** criterion · shared, decision · shared | "We want different things." | new | C |

### 4.13 Gap: Capability and order

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Pick what matters most | next step or aim · sub (many), criterion | **Work:** next step · **State:** next step · later | "Everything is important." | new | C |
| What makes the rest easier? | next step, aim | **Work:** next step · **State:** finding | "Everything's stuck." (the bottleneck) | new | C |
| Put it in order | aim · sub | **Work:** aim · then, aim · sub, question, next step | "This needs that first." | new | C |
| Choose what's next | next step, question · open | **Work:** next step · this · **State:** next step · waiting, next step · later | "Fourteen things; which now?" (D's *What comes first?* merged in) | new | A, D |
| Fit it to what you have | next step or outline, criterion · limit | **Work:** next step · this · **State:** next step · later | "That won't fit before March." | new | D |
| Get round a limit | criterion · limit | **Work:** question, option, next step · **State:** assumption | "I can't, because…" | new | C |
| Let it go | next step · later | **Work:** source, next step · **State:** decision, criterion, question · crux | "I should say no." | new | C |
| Walk it through | outline | **Work:** doubt, next step, question · **State:** doubt · early, next step · waiting | "Here's the plan." | new | D |

### 4.14 Gap: A feeling

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Name the feeling | feeling | **Work:** doubt, question · **State:** criterion, aim · revised, feeling · this | "I'm scared / fed up / I keep putting it off." The entry for sensing. A's step "about you, the thing, someone else, or a result?" routes it onward | earlier | D, A |
| Settle a doubt | doubt | **Work:** question, hypothesis · self · **State:** finding, experiment result, doubt · kept | "What if I'm wrong?" "Am I any good?" | earlier | D, B |
| Look at what you're avoiding | next step | **Work:** feeling, question, next step · **State:** aim · revised | "I keep not doing it." | new | A |
| Remember why | aim, feeling | **Work:** next step · small · **State:** criterion, aim · revised, strength | "I've gone off it." | new | D |
| Guess what they feel | aim | **Work:** quote, hypothesis, feeling, question | "I don't get why they react like that." | new | A |

### 4.15 Gap: Other people

| Strategy | Takes | Gives back: work · state · method | Cue | Status | From |
|---|---|---|---|---|---|
| Prepare a conversation | aim, feeling, question | **Work:** next step · this, option · **State:** criterion, criterion · shared, criterion · limit, question · crux | "How do I bring it up?" | earlier | C, D |
| Make your case | claim, source | **Work:** counterpoint, option, next step · **State:** evidence | "I need them to say yes." | new | C |
| Ask for a hand | next step | **Work:** source, next step · **State:** criterion · done, next step · waiting | "I can't do this part alone." | new | C |
| Write down what was agreed | finding | **Work:** next step, question · open · **State:** decision · shared, criterion | "We sort of agreed." | new | C |
| Wait well | next step · waiting | **Work:** next step · this, next step · **State:** criterion | "Still no answer." Its last step, "if nothing comes, what then?", gives every wait an ending that does not depend on the other person | earlier | D, C, A |
| Go around it | next step · waiting | **Work:** option, source, next step · this | "Can I do it without them?" | new | D |

---

## 5. How the strategies link sideways

A strategy's output is the input of strategies in other slots. These chains turned up across several pursuits; each arrow is a type in hand:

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

## 6. How a routine corrects itself

This refines Revision 66. "The inputs given to it change its structure for the same routine from then on, given the same inputs."

- **Same input = the same type, with its qualifier, at the same step.** A and D both found that the type alone is too coarse: dread and boredom are both `feeling`, and "don't know next" and "too big" both arrive at What's in the way?. With the qualifier (and Name the feeling as the single entry for feelings), the routine can learn something like "for this person, a feeling at this step is lost interest → Remember why". Matching by words would need judgement the app doesn't have.
- **First time:** the person picks a strategy from the ones that take the type. The pick is remembered for that step of that routine and offered first next time.
- **When it recurs:** the same type at the same step in a second goal using this routine → the app offers to make that strategy a fixed step there, with Undo.
- **When a step is always skipped**, such as an optional feeling question, the app offers to remove it.
- **Deliberately:** *What would you change?*, *Is this way working?* and *Do it another way* make changes on purpose, through wizard 2.

The routine then gets shorter for pursuits a person repeats, and stays open for ones it hasn't seen.

Together with §3 rules 4 and 5, this is how the routine streamlines: a state change makes steps it answers pass straight through, and a method change makes recurring input part of the routine.

---

## 7. What is still open

Settled this session, in Miguel's words: goals nest and every sub-goal's output feeds its parent (Revision 66); every goal is a production, and skills are learned through the making (Revision 67); Find something out and Decide something stay as starts, as productions of knowledge and of a decision (this session).

Decided since (Revision 71): §3 rule 4, a method change applies to the goal's own instance and the template stays the same. Default still to confirm: §3 rule 5 (state changes carry forward, and a revised aim updates the parent in place).

Open:

1. **Slot 2 and Decide's first version** (§2.1): add *Map what it takes* early to the skeletons, and give Decide something a provisional pick?
2. **Resting goals.** Waiting on others, self-experiments over weeks, spaced practice, a draft left in the drawer, a piece out in the world: under `CLAUDE.md` each needs to be declared in `src/goals/lifecycle.js`, listed on Home with an ending control, found after a reload, and given a leave-halfway flow. Time stays words; the person brings a resting goal back (Revision 47).
3. **An action step in Goals.** A `next step` returned as work is only worked if the parent does it. Is a next step words, or something ticked off as in Focus? *Do it and say how it went*, *Pin it down* and *Practise it* depend on the answer.
4. **Strategies that work on any type.** Sort the pile, Make it smaller and Pick what matters most apply to a pile of any type, but signatures match by name. Either each type gets a copy, or the engine gets a "same type in, same type out" signature.
5. **Qualifiers.** No group needed a new type. Proposed:

   | Qualifier | Meaning | Note |
   |---|---|---|
   | required | A bar someone else sets: exam, permit, doctor's OK | All groups agree |
   | waiting | Waits on someone, something or time | What puts a goal at rest |
   | self | A guess about your own ability | One group found it unnecessary |
   | purpose | What it's really for; it outlives revisions of the aim | Read by five strategies |
   | later | Set aside on purpose, to come back to | Recommended over reusing `kept`, which keeps "kept open, and stated in the product" |
   | then | A part that waits on the one before (as against `sub`, any order) | Order among sub-goals |
   | baseline | Where you started, so a carried latest result doesn't overwrite it | Every learner and self-experiment |

   It also uses existing qualifiers on new types (`next step · this / sub / small`, `option · method`, `decision · method / shared / revised`, `criterion · shared`, `source · shared`, `aim · sub / later`, `piece · revised`, `feeling · this`, `doubt · kept`, `hypothesis · revised`). Each needs a phrasebook line.
6. **Signature edits to shipped routines:**
   - *Read it* also gives `source`.
   - *Ask someone* also gives `quote` and `source`.
   - *Count it* also takes `criterion`.
   - *Put findings together* also takes `data` and `experiment result`.
   - *Say it plainly* also takes `evidence`.
   - *Write it up* also takes `evidence`, `quote`, `drawing` and `doubt · kept`.
   - *Choose* also takes `claim`.
   - *Get a rough one out* also takes `finding` and `drawing`.
   - *Find the weak spots* also takes `outline`.
   - *Call it done* and *What would you change?* gain the steps noted in the appendices.
7. **"The app never proposes."** These strategies name generic angles as questions: *Twist it*, *See it from other sides*, *Come at it another way*, and the coin in *How does this sit?*. Each is the nearest its group came to the line.
8. **Sensitive ground.**
   - *Guess what they feel*, *Remember why* and *Name the feeling* are close to coaching.
   - *Plan a fair test* on your own body could cause harm. Should a step ask whether it's safe to change without asking someone qualified?
9. **Basis.** Most named methods come from general knowledge and were not checked this session. Examples: five whys, SCAMPER, the Six Thinking Hats, Designing Your Life, Focusing, Nonviolent Communication, effectuation, *Getting to Yes*, theory of constraints, the Eisenhower matrix, *Getting Things Done*, backcasting, Fermi estimation, retrieval practice and spacing. They need a research pass before any of them ships with a "grounded in" line.

## 8. If the library grows in waves

A suggestion, not a plan, ordered by the loop.

1. **First wave: close the loop for every shape (no open decisions needed).**
   - *Map what it takes*, as slot 2.
   - *Name the feeling*, since a feeling is a gap and needs its worker.
   - *Settle a doubt* and *Learn from a try*, which give uncertainty a worker and a reader for its results.
   - *Make it smaller* (for `next step`) and *Find the next step*, for a capability gap with nothing in view.
   - *Check the decision*, so a decision can be reopened.
   - *Take stock*, for the look mid-way.

   The wave also includes the signature edits in §7.6, and a revised aim from below updating the parent in place (§3 rule 5, once confirmed).
2. **Second wave: skills and parts.** *Practise it*, *Test yourself*, *Get feedback*, *Copy then vary* and *Try it two ways*. These are the fillers that make "learn the skill by making the thing" work. The wording of *Get a rough one out* also changes, so it fits a performance or a plan.
3. **Third wave (once resting goals have a lifecycle):** *Wait well*, *Go around it*, *Plan a fair test*, *Put it out*, *Put it down well*, *Leave a note for later*.
4. **The rest**, by evidence from use: whichever slots people reach for and find nothing in.
