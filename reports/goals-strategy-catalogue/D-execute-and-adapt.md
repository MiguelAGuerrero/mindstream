# Goals strategy catalogue, section D: execute and adapt

**Date:** 2026-12-01. **Status:** proposals. Nothing here is decided or built.
**Basis:** the brief; `docs/goals-design.md` §1 to §8 and §14; `docs/goals-starter-library.md` §2 to §7; `src/goals/vocabulary.js`; the shipped skeletons as written in `src/engine/libraryContent.ts`; `reports/goals-strategy-library-scenarios.md` (called **the scenarios report** below); `reports/goals-starters-research-making.md` (**the making report**); `reports/goals-starters-research-refining.md` (**the refining report**). Those two research reports were themselves built from search summaries, not primary texts, and say so. Where a basis below says **[K]**, it is my general knowledge, not checked in this session and not in a repo report.

**Conventions.** Types and qualifiers are written *type · qualifier*. Every qualifier used is either in `QUALIFIERS` today, or one of the three the scenarios report proposed (*criterion · required*, *hypothesis · self*, *next step · waiting*), and §7 lists exactly which. Skeleton step numbers are the shipped ones:

- **Make something** (`goal-make`): 1 aim · 2 Shape it · 3 *doubt · early* · 4 Get a rough one out · 5 Look at it fresh · 6 for each *counterpoint · big*: Fix a part · 7 *aim · revised* · 8 Call it done · 9 What would you change?
- **Find something out** (`goal-find`): 1 aim · 2 Find the real question · 3 Guess first · 4 *doubt · early* · 5 *question · sub* · 6 for each: Look into it · 7 Make them fit · 8 Say it plainly · 9 *question · revised* · 10 *question · chase* · 11 *question · kept* · 12 for each chase: Look into it · 13 Write it up · 14 What would you change?
- **Decide something** (`goal-decide`): 1 aim · 2 *question* · 3 Open up the options · 4 rank *criterion* · 5 for each *option*: Try it on · 6 *counterpoint* · 7 *option · one-way* · 8 for each: Find the weak spots · 9 Choose · 10 *question · crux* · 11 What would you change?

"Feeds" names the step that reads an output. For a top-level goal, the parent is Home: what a top-level goal hands up is shown on Home's row, which is where the lifecycle rule says it must be endable.

---

## 1. Modes covered

- **Executing / next steps.** Turning an aim or a plan into one concrete thing you can do now, sizing it, doing it, and saying what happened. Ends in a *next step · this* that was done and a *finding* about how it went (and the next *next step*).
- **Getting unstuck.** Naming what is in the way and turning it into something one of the other strategies can take. Covers five kinds of stuck: don't know the next step, too big, fear or avoidance, blocked by others, lost interest. Ends in a doable *next step · this*, a sharper *question*, a decision to wait or to set the goal aside, or a smaller *aim · revised*.
- **Refinement.** Iterating a draft or a plan: describe, critique, fix one thing, keep versions, stop when it is good enough. Ends in a better *draft* (or *outline* for a plan) and the leftovers named as *counterpoint · small*.
- **Re-strategizing.** Noticing the way you are going at it is not working, and changing the way (the routine) rather than trying harder at the same one. Single loop (swap a method) and double loop (question the aim or the split). Ends in *decision · method* (a swap the wizard applies), *aim · revised* or *question · revised*.
- **Reviewing and reflecting.** Looking back after a piece, a stretch or a setback: what was meant, what happened, why, what changes. This is the self-correcting part of Revision 62. Ends in *strength · method* and *doubt · method* that change a routine's steps, and *finding*s offered to later goals.
- **Finishing, shipping and waiting.** Calling it done, putting it out, handing it over, waiting on the world, setting it down on purpose, and recovering from a setback. Ends in a *piece* (or a *decision*), a named *next step · waiting* with what brings it back, or a goal set aside with what it gave.

---

## 2. Personas

The same cast walks through the modes, so the differences between modes show as well as the differences between people:

| Persona | Walk of life | Aim |
|---|---|---|
| **Potter** | creative | "Have a stall of mugs at the spring market." |
| **Swimmer** (52) | physical / health | "Swim a kilometre without stopping, safely, after my heart scare." |
| **Freelancer** | career / money | "Get my first three bookkeeping clients and leave my job." |
| **Son** | relationships / family | "Throw Dad a 70th that my brother and I both host." |
| **Builder** | technical / building | "A small app for the allotment society's plot waiting list." |
| **Learner** | learning | "Pass the pharmacology exam on the retake." |
| **Neighbour** | home / civic | "Get the council to put a crossing outside the school." |

### 2.1 Executing / next steps

**Potter** (Make something)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| After Shape it gives the outline | "Thirty mugs, two glazes, a table and a sign." | *outline*, *criterion · limit* | **What comes first?** (*next step* list → *next step · this*, *next step · waiting*, *next step · kept*) | *next step · this* to Do it; *next step · waiting* (kiln slot at the studio) to Wait well |
| Before throwing | "Thirty is a lot before March." | *next step*, *criterion · limit* | **Fit it to what you have** (*next step*, *criterion · limit* → *next step · this*, *next step · kept*) | "Twenty in one glaze" back to Get a rough one out (Make 4) |
| Throwing day | "Saturday morning at the studio, clay is wedged." | *next step · this* | **Pin it down** (→ *next step · this* with when, where, first move) | Do it and say how it went |
| Back from the studio | "Twelve thrown, four collapsed, handles are hard." | *finding*, *next step* | **Do it and say how it went** (→ *finding*, *next step*, *feeling*) | *finding* to Look at it fresh (Make 5); *next step* is what Home shows |

**Swimmer** (Make something, used for a skill)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Map what it takes | "I need my cardiologist's OK first, and a pool I can get to." | *criterion · required*, *question* | **Map what it takes** (*aim* → *criterion · required*, *criterion · limit*, *option*, *question*, *next step*) | *criterion · required* sits before everything in What comes first |
| First practice | "I can do two lengths, then I'm gasping." | *experiment result* | **Practise it** (*aim*, *counterpoint · big*, *criterion · done* → *experiment result*, *strength*, *counterpoint · small*) | The round's *experiment result* is carried into the next round |
| Planning a week | "Tuesday and Friday, before work." | *next step · this* | **Pin it down** | Do it and say how it went, twice |

**Freelancer** (Decide, then Make)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| After deciding to go freelance | "Now what? Website, insurance, clients, notice?" | *decision* | **Map what it takes** (takes *decision* as the aim) | Its *option* (which software) becomes a Decide sub-goal; its *next step* list to What comes first |
| The list | "Fourteen things and I'm still employed." | *next step* (many) | **What comes first?** | *next step · this*: "Ask my two old contacts if they'd refer me"; insurance kept for later |
| End of an evening | "I'll pick up the email to Sara tomorrow." | *next step · this* | **Leave a note for later** (→ *finding*, *next step · this*, *question · open*) | Home's row shows "Next: finish the email to Sara" |

**Builder** (Make something)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Aim just set | "I don't know where to start, the society has a spreadsheet." | *aim* (no step yet) | **Find the next step** (*aim* → *next step · this*, *question*, *criterion · expected*) | "Copy the spreadsheet and list its columns" to Do it |
| Sizing | "Login, list, notifications, admin page..." | *next step* (too big) | **Make it smaller** (*next step* → *next step · sub*, *next step · this*) | Smallest whole version: one page listing the queue (Get a rough one out, Make 4) |
| After a session | "List shows, sorting is wrong." | *finding*, *next step* | **Do it and say how it went** | *finding* to Look at it fresh |

**Neighbour** (Make something: a case to the council)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Aim just set | "Who even decides crossings?" | *question* | **Map what it takes** | *question* to Look into it; *criterion · required* ("a traffic survey first") |
| A next step | "Count cars at school drop-off." | *next step · this* | **Pin it down** ("Monday 8:15 to 8:45, from the bench by the gate") | Do it, then Count it (shipped) gives the *data* |
| After counting | "212 cars in 30 minutes, three near misses." | *data*, *finding* | **Do it and say how it went** | *finding* to the letter's draft (Make 4) |

**How they differ.** The Potter and the Builder plan by trimming (scope), the Swimmer by a gate someone else holds (*criterion · required*) and then rounds of practice; the Freelancer by triage of a long list; the Neighbour by calendar slots tied to the world (drop-off time). The Builder starts from nothing ("where do I start?"); the Freelancer starts from too much. The Swimmer's steps repeat and carry a result; everyone else's steps are one-offs. Only the Freelancer naturally stops mid-step and needs the note for later; the Potter's steps are whole sessions at a place.

### 2.2 Getting unstuck

**Freelancer** (fear and avoidance)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| What's in the way? | "I keep not sending the emails." | *feeling* | **Name the feeling** (*feeling* → *doubt*, *question*, *criterion*, *aim · revised*, *feeling · this*) | Gives *doubt*: "they'll think I'm begging" |
| The doubt | "They'll say no and it'll be awkward." | *doubt* | **Settle a doubt** (*doubt* → *finding*, *experiment result*, *doubt · kept*, *question*) | Check: ask one friendly contact first (Ask someone) |
| The step itself | "The email has to be perfect." | *next step*, *feeling* | **Lower the bar** (*next step*, *feeling* → *next step · small*, *next step · this*) | "Three lines, no attachment, send to Sara" back to Do it |

**Son** (blocked by others)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| What's in the way? | "My brother hasn't answered in two weeks." | *next step · waiting* | **Wait well** (*next step · waiting* → *next step · this*, *criterion*, *next step*) | Meanwhile: "Ask Mum which weekend suits her" |
| Same | "Can I just do it without him?" | *next step · waiting* | **Go around it** (*next step · waiting* → *option*, *source*, *next step · this*) | *option*: "host it myself and invite him as co-host" goes to Decide something |
| Before calling him | "Last time we talked it was about money and it blew up." | *question*, *feeling* | **Prepare a conversation** (*aim*, *question*, *feeling* → *criterion*, *criterion · shared*, *next step · this*, *question · crux*) | Opening line to Ask someone; *criterion · shared* ("Dad has a good day") to the party plan |

**Learner** (lost interest, then avoidance)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| What's in the way? | "I've gone off nursing a bit since I failed." | *feeling* | **Name the feeling** → *feeling · this* (it's about wanting it at all) | For each *feeling · this*: Remember why |
| Remember why | "I wanted ward work since my gran was in hospital. That's still true; pharmacology is the bit I hate." | *aim*, *feeling* | **Remember why** (*aim*, *feeling* → *criterion*, *aim · revised*, *strength*, *next step · small*) | *aim · revised*: none (aim stands); *next step · small*: "one drug class, flashcards, on the bus" |
| Studying | "I read the chapter and nothing goes in." | *question* (the stuck bit) | **Come at it another way** (*question* → *next step · this*, *question · sub*) | "Have I learned a list like this before?" → *next step · this*: test myself first, then read (to Do it) |

**Builder** (don't know how)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| What's in the way? | "I've never done logins." | *question* | **Find one that's done** (*question* → *source*, *strength*, *next step · this*) | *source*: another club's open-source app; *next step · this*: "copy how they do magic links" |
| Same | "Do I even need logins?" | *question* | **Come at it another way** (simpler version first) | *question · sub*: "could the secretary just edit it?" to Look into it |

**Neighbour** (too big; blocked by an institution)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| What's in the way? | "Changing council policy is huge." | *next step* (too big) | **Make it smaller** | *next step · this*: "Find out which councillor covers our ward" |
| After writing in | "They said it's 'under review'." | *next step · waiting* | **Wait well** | *criterion* for bringing it back: "the next transport committee agenda"; meanwhile, get the parents' signatures |
| Same | "Is there another way in?" | *next step · waiting*, *criterion · required* | **Go around it** | *source*: the school's head and the local paper |

**Potter** (don't know the next step)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| What's in the way? | "I've got mugs but no idea what's next." | *aim* | **Find the next step** | *question*: "what does the market need from stallholders?" to Look into it |

**How they differ.** The same "I'm stuck" is a *feeling* for the Freelancer and the Learner, a *next step · waiting* for the Son and the Neighbour, a *question* for the Builder, and an *aim* with nothing after it for the Potter. Fear needs the bar lowered (same task, rougher standard); size needs splitting (same standard, smaller task); these look alike in words ("I can't start") and are told apart only by asking whether it's the size or the feeling. Waiting splits two ways: the Son can go around (host it himself), the Neighbour mostly cannot (a council decision is *criterion · required*), so Go around it gives the Neighbour only *source*s (people with pull), not an alternative route. Lost interest (Learner) needs the aim re-examined before any step; the Freelancer's avoidance does not, and asking "do you still want this?" would insult her.

### 2.3 Refinement

**Potter**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Look at it fresh | "The blue glaze runs on the handles." | *counterpoint · big* | **Try it two ways** (*draft*, *counterpoint · this* → *draft*, *strength*, *decision*) | Inside Fix a part (Make 6), in place of Make it better: three test tiles, pick one |
| After the tiles | "Thinner coat, wax the foot: keep that." | *decision* | Fix a part (shipped) | *draft* carried to the next fix |

**Freelancer** (a one-page rate card)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The card is drafted | "It feels muddled." | *draft* | **Outline what's there** (*draft* → *outline*, *counterpoint · big*) | *counterpoint · big*: "prices before what they get" to Fix a part |
| Before sending it | "I don't know how a small business reads this." | *draft*, *source* | **Show it to someone** (*draft*, *source* → *strength*, *finding*, *counterpoint*, *question · open*) | *counterpoint* to Make it better; *strength* to what a fix must keep (Fix a part takes *strength*) |

**Son** (the party plan)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| A plan exists | "Lunch at the club, then the garden, then speeches." | *outline* | **Walk it through** (*outline* → *doubt*, *next step*, *question*, *next step · waiting*, *doubt · early*) | *doubt*: "how does Dad get from the club to the garden?" to Make it better on the plan |

**Builder**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Look at it fresh | "Works, but nobody on the committee could use it." | *counterpoint · big* | **Show it to someone** (the secretary) | *finding*: "she looked for a search box first" to Fix a part |
| Fixing | "I keep tidying the code instead." | *counterpoint · small* | Make it better step 6 ("leave the small stuff") and **Call it done**'s proposed "better or just different?" | *counterpoint · small* to the next-version list |

**Learner** (study notes)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Notes v1 | "Forty pages; I can't revise from this." | *draft* | **Outline what's there** | *counterpoint · big*: "no drug grouped with its side effects" |

**Neighbour** (the letter to the council)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Letter drafted | "Is it too angry?" | *draft*, *doubt* | **Show it to someone** (a parent who's a teacher) → then Look at it fresh | *strength*: "the count of near misses is what lands" |
| After sending, a reply | "They want the survey in their format." | *piece*, *counterpoint* | **Revise a piece** (*piece*, *counterpoint*, *question · open* → *piece · revised*) | Version 2 of the case |

**How they differ.** The Potter refines by making several and comparing (material talks back); the Freelancer and the Learner by re-seeing structure (a reverse outline), the Son by walking through time, the Builder and the Neighbour by watching or asking someone else. The plan (Son) is refined without a draft at all: its "draft" is an *outline*, so the refinement strategies must accept *outline* as well as *draft*. The Builder's failure mode is overworking the small stuff; the Neighbour's is over-correcting from one reader's opinion (Gaiman's line: trust the problem, not the fix).

### 2.4 Re-strategizing

**Swimmer**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Week four | "Same two lengths. I'm not getting better, I just get tired." | *experiment result* (several), *criterion · expected* | **Is this way working?** (*criterion · expected*, *finding*, *criterion · limit* → *strength · method*, *doubt · method*, *next step*) | *doubt · method*: "I swim until I'm exhausted every time" |
| Same | "What else could I do?" | *doubt · method* | **Do it another way** (*doubt · method* → *option · method*, *decision · method*, *criterion · expected*) | *decision · method*: intervals (one length, rest, repeat) for the remaining rounds of Practise it |

**Learner**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| After a practice paper | "I re-read everything and still got 48%." | *experiment result*, *hypothesis* ("re-reading works for me") | **Learn from a try** (*experiment result*, *hypothesis* → *finding*, *hypothesis · revised*, *doubt · method*, *next step*) | *doubt · method* to Do it another way: self-testing instead of re-reading |

**Freelancer**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Twenty cold emails, no replies | "Maybe the whole approach is wrong." | *experiment result*, *doubt · method* | **Is this way working?** then **Split it differently** (*aim*, *question · sub*, *finding* → *question · sub*, *counterpoint*, *doubt · method*) | New split: by "who already trusts me" (referrals, old colleagues) instead of by "who needs a bookkeeper" |

**Neighbour**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Petition stalled at 80 | "Maybe a crossing isn't even the right ask." | *aim*, *finding* | **Still the right goal?** (*aim*, *finding*, *counterpoint* → *aim · revised*) | *aim · revised*: "a 20 mph zone at school times"; a goal of its own (Make 7) |

**Son**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| A month after choosing the club | "My brother now says he'll pay half if it's at his place." | *decision*, *question · crux* | **Check the decision** (*decision*, *question · crux* → *decision · revised*, *next step*) | The crux ("if he offers to share") has happened: Choose again (Decide 9) |

**How they differ.** The Swimmer's signal is a plateau over many rounds (slow, needs the read-back of earlier results); the Learner's is a single test against an expectation she wrote down; the Freelancer's is silence (no data comes back, which is itself the finding). The Swimmer and the Learner swap a method and keep the aim (single loop); the Freelancer keeps the aim and changes how it is split; the Neighbour changes the aim (double loop); the Son re-opens a decision because the world changed, not because the method failed. The Learner had a hypothesis written down; the Swimmer did not, and has to be asked what she expected after the fact, which is weaker.

### 2.5 Reviewing and reflecting

**Potter** (after the market)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| End of goal | "Sold 14 of 20; the speckled ones went first; the sign was too small." | *finding*, *strength*, *counterpoint* | **What would you change?** (shipped; edited) (→ *strength · method*, *doubt · method*, *finding*, *question · open*) | *doubt · method*: "test glazes before the batch, not after" changes Shape it's limits step; *finding* offered to the next market goal |

**Swimmer** (a month in, no piece)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Mid-goal | "Up to eight lengths; intervals worked; mornings worked better than evenings." | *experiment result*, *strength · method* | **Is this way working?** (mid-way, used as a review) | *strength · method* kept as a step of Practise it: "plan the round as intervals" |

**Builder** (after launch)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| End of goal | "I built admin features nobody used." | *doubt · method* | What would you change? | Changes Shape it for his next build: "watch someone use the old way before listing parts" |
| Lifting the method | "I'll do another club's app the same way." | (the run) | **Make it a way of working** (the run → a routine with typed inputs) | A routine "Small app for a club" whose first step takes *aim* |

**Son** (after the party)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| End | "Dad cried at the speeches. My brother and I didn't fight. I did too much alone." | *strength*, *feeling*, *doubt · method* | What would you change? (with the optional feeling question) | *doubt · method*: "split the jobs at the start" into Prepare a conversation's steps |

**Learner** (failed the retake by two marks)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Result in | "I failed again." | *experiment result*, *feeling* | **Learn from a setback** (*experiment result*, *feeling* → *finding*, *strength*, *doubt · method*, *next step · small*) | *strength*: "self-testing got me from 48 to 58"; *next step · small*: "ask the tutor which sections I lost marks on" |

**How they differ.** The Potter and the Builder review a finished thing against what they set out to do; the Swimmer reviews a stretch with no piece, and the review is about method only; the Son's review is mostly about people and feelings, and the feeling question (Gibbs) is the one he'd answer first; the Learner's review follows a failure, so it must start with what went right (Ellis and Davidi; Amabile's setbacks weighing more than progress) or it is skipped. The Builder wants to lift the whole run into a routine; the others only want to change one step.

### 2.6 Finishing, shipping and waiting

**Potter**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Two days before | "Three still have pinholes. Do I hold them back?" | *draft*, *criterion · done*, *counterpoint · small* | **Call it done** (shipped) | *piece*: the 17 good mugs; *next step*: "pinholes: fire hotter next batch" |
| Market day | "Where do I put the table, what do I say?" | *piece* | **Put it out** (*piece* → *source*, *next step · this*, *question*, *next step · waiting*) | *question*: "which glaze do people pick up?" to What would you change? |

**Builder**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Moving away | "The secretary will run it now." | *piece*, *source* | **Hand it over** (*piece*, *source* → *finding*, *question · open*, *next step*) | Home shows the goal handed over; *question · open* ("who renews the domain?") goes to the secretary |

**Neighbour**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Submitted | "Nothing to do until the committee meets in spring." | *next step · waiting* | **Wait well** | Goal rests; Home: "Waiting: transport committee (spring). Back when the agenda is out." |
| Spring, refused | "They said no budget this year." | *finding*, *feeling* | **Learn from a setback** | *strength*: "200 signatures, the head's support"; *next step · small* |
| Deciding to stop | "I'll leave it until next year's budget." | *aim*, *strength* | **Put it down well** (*aim*, *strength* → *question · kept*, *criterion*, *finding*) | Goal set aside, with Undo; *criterion* (what brings it back) on Home |

**Learner**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Exam sat | "Results in six weeks." | *next step · waiting* | **Wait well** (waiting on the world) | Meanwhile: *next step · this* "rest; one shift swap" |

**Freelancer**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Rate card | "Is it ready?" | *draft*, *criterion · done* | Call it done | *piece* |
| First client signed | "Am I done? Three clients was the aim." | *aim*, *finding* | **Still the right goal?** at the finish | *aim · revised* ("handing in notice") as a goal of its own |

**Son**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The day after | "It's over." | *decision*, *next step* | **What would you change?** then the goal ends | Home row gone; leftovers ("thank-you notes") as *next step* |

**How they differ.** "Done" is a threshold the Potter sets (Call it done), an event for the Son (the party happened), a handover for the Builder, a decision by someone else for the Learner and the Neighbour (they wait, then learn the result). The Potter and the Freelancer ship to strangers and want something back (*question* about how it lands); the Builder ships to one person who carries on. The Neighbour ends without the aim met, on purpose, and needs the ending to keep the work (set aside, not deleted).

---

## 3. Strategy catalogue

Steps are prompts in plain words, ≤7, each giving the value after the arrow. `{x}` reads a value back. "For each" over a list of none or one is how a choice is written. Status: `shipped:<id>`, `proposed-earlier` (the scenarios report, the starter library or `goals-design.md`), or `new`.

| Name | Mode | Cue (what the person says) | Takes | Gives | Steps | Calls | Basis | Status |
|---|---|---|---|---|---|---|---|---|
| **Find the next step** | Executing; Unstuck (don't know next) | "Where do I start?" / "What now?" | *aim* | *next step · this*, *question*, *criterion · expected* | 1. Read back {aim}. What could you do on it in one sitting, even a small thing? → *next step* 2. Which of those could you start with what you have right now? → *next step · this* 3. If none, what would you need to know or have first? → *question* 4. When it's done, what will you have in your hand: a page, a message sent, a booking? → *criterion · expected* | — | GTD next action; ready-to-resume plan (refining report §3.1, §3.3) | proposed-earlier (improved: "one sitting" not "ten minutes", and a visible result to check against) |
| **Make it smaller** | Executing; Unstuck (too big) | "It's too big." / "I don't know how to start that." | *next step* | *next step · sub*, *next step · this* | 1. Could you do {next step} in one sitting? If so, leave the next answer empty. 2. What are the smaller pieces, in order? → *next step · sub* 3. For each: Make it smaller. 4. Which one first? → *next step · this* | itself | Pólya's "solve a smaller problem" [K]; the split step already in Fix a part and Look into it | proposed-earlier (narrowed: takes only *next step*, since Fix a part splits counterpoints and Look into it splits questions already) |
| **Fit it to what you have** | Executing | "That won't fit before March." | *next step* or *outline*, *criterion · limit* | *next step · this*, *next step · kept* | 1. Read back {criterion · limit}. How much of it will this take, roughly, in words? 2. If it doesn't fit, what version of it would? → *next step · this* 3. What could you leave out that nobody would miss? → *next step · kept* 4. What has to stay for it to still count? → *next step · this* | — | Shape Up's appetite and scope hammering (making report §1, §6) | new |
| **What comes first?** | Executing | "Fourteen things and I don't know which." | *next step* (a list) | *next step · this*, *next step · waiting*, *next step · kept* | 1. Which of these need another one done first? Say which. 2. Which are waiting on someone or something else? → *next step · waiting* 3. Which one, once done, would make others easier or unneeded? 4. Pick the one or two you'll do now. → *next step · this* 5. Name the rest for later. → *next step · kept* | Wait well (for each *next step · waiting*) | Ordering by dependency [K]; GTD (one next action per project) | new |
| **Pin it down** | Executing | "I'll do it sometime this week." | *next step · this* | *next step · this* | 1. When will you do {next step · this}? Say it in words: "Tuesday after work". 2. Where, and what do you need to hand? 3. What's the very first thing you'll do in the first minute? → *next step · this* 4. What usually gets in the way at that moment, and what will you do then instead? → *next step · this* | — | Implementation intentions (refining report §3.2) | new |
| **Do it and say how it went** | Executing | "OK, doing it." / "I'm back." | *next step · this*, *criterion · expected* | *finding*, *next step*, *feeling* | 1. Go and do {next step · this}. Come back when it's done or you've stopped. 2. What happened, plainly? → *finding* 3. Did you end up with {criterion · expected}? 4. Where did you stop, and what comes next? → *next step* 5. How did it go, in a word? (skip if you like) → *feeling* | — | Hemingway's stopping point (making report §2); Kolb's cycle ends in a try (refining report §2.5) | new |
| **Leave a note for later** | Executing; Finishing (stopping for now) | "I have to stop." | *next step · this* | *finding*, *next step · this*, *question · open* | 1. Where did you get to? (filled in with the step and the last thing given) → *finding* 2. What's the very next thing you'll do when you're back? → *next step · this* 3. Anything in your head you'd lose overnight? → *question · open* | — | Ready-to-resume note (Leroy and Glomb), a plan quiets an unfinished goal (Masicampo and Baumeister) (refining report §3.3) | proposed-earlier (checkpoint D, here as a routine a person can also call) |
| **Map what it takes** | Executing | "I don't know what it entails." | *aim* or *decision* | *criterion · required*, *criterion · limit*, *option*, *question*, *next step* | 1. What must be true before you're there, and who decides it? → *criterion · required* 2. What will it cost in money, time and things? → *criterion · limit* 3. What choices are inside it? → *option* 4. What don't you know yet? → *question* 5. What could you do first? → *next step* | — | Scenarios report §2.1, §2.9; requirements first [K] | proposed-earlier (improved: "who decides", and takes *decision* so a choice turns into work) |
| **Practise it** | Executing (skills) | "I'm not good enough at it yet." | *aim*, *counterpoint · big*, *criterion · done* | *experiment result*, *strength*, *counterpoint · small* | 1. Read back the last round. Which gap will this round go at? → *counterpoint · this* 2. What will you do, just past what you can do now? 3. Do it. What happened? → *experiment result* 4. What got better? → *strength* 5. What's left? → *counterpoint · small* | Learn from a try; run in a For each carrying *experiment result* | Deliberate practice: a clear target and feedback each round (refining report §2.8) | proposed-earlier |
| **Try it small** | Executing; Unstuck (doubt) | "Would anyone pay $40?" / "Can I even do this?" | *hypothesis* (or *hypothesis · self*) | *experiment result*, *finding* | as shipped | — | Testing the riskiest guess cheaply | shipped:way-try (also stands in for the earlier "Can I do it?", see §6) |
| **What's in the way?** | Unstuck (the router) | "I'm stuck." | *aim* | *question*, *option*, *feeling*, *doubt*, *hypothesis · self*, *next step*, *next step · waiting* | 1. Read back {aim}. List everything in the way, unsorted. 2. For each, which is it closest to? *I don't know something* (*question*) · *I can't choose* (*option*) · *it's too big* (*next step*) · *I don't know what to do next* (nothing: the *aim* goes to Find the next step) · *I feel something about it* (*feeling*) · *I'm waiting on someone or something* (*next step · waiting*) · *I'm not sure I can* (*hypothesis · self*) · *something might be wrong* (*doubt*) 3. For each list: the way that takes it. | Find the next step, Make it smaller, Name the feeling, Settle a doubt, Wait well, Try it small, Look into it, Decide something | Scenarios report §3, extended with the five kinds of stuck | proposed-earlier (improved: "don't know next" and "too big" separated by type; "gone off it" goes through Name the feeling) |
| **Name the feeling** | Unstuck (fear, avoidance, lost interest) | "I keep putting it off." / "I'm scared." / "I've gone off it." | *feeling* | *doubt*, *question*, *criterion*, *aim · revised*, *feeling · this* | 1. Say the feeling in a word or two. 2. What exactly is it about? Point to the moment it comes up. 3. Is it about the thing, about you, or about someone else? 4. What would make it smaller: something to find out (→ *question*), a rule to keep (→ *criterion*), a worry to check (→ *doubt*), a smaller aim (→ *aim · revised*)? Each a list, empty is fine. 5. Is it that you don't want this any more? (none or one) → *feeling · this* 6. For each *feeling · this*: Remember why. | Remember why | Naming a feeling to work with it (affect labelling [K]); Gibbs asks about feelings (refining report §2.7) | proposed-earlier (improved: step 5 splits off lost interest without a branch) |
| **Lower the bar** | Unstuck (fear, perfectionism) | "It has to be perfect." / "It'll be rubbish." | *next step*, *feeling* | *next step · small*, *next step · this* | 1. What's the version of {next step} you could do badly in a short sitting? → *next step · small* 2. Who will see this first go? Could it be nobody? 3. What would you tell a friend about to do it? 4. What's the first move? → *next step · this* | — | Rough first drafts (Lamott), freewriting (Elbow), quantity before quality (*Art & Fear*) (making report §2) | new |
| **Settle a doubt** | Unstuck (doubt) | "What if I'm wrong?" / "Am I any good?" | *doubt* | *finding*, *experiment result*, *doubt · kept*, *question*, *hypothesis · self* | 1. Read back {doubt}. What would show it's right or wrong? 2. Is it about the work, or about you? If you, say it as a guess about yourself. → *hypothesis · self* 3. What's the cheapest way to check: look, ask or try? → *question* 4. For each *hypothesis · self*: Try it small. 5. Or keep it, and say how you'll live with it. → *doubt · kept* | Try it small, Ask someone, Look into it | Scenarios report §2.2; "would you see this if you were wrong?" (diagnosticity, starter library) | proposed-earlier (improved: self-doubt goes to a test, absorbing "Can I do it?") |
| **Come at it another way** | Unstuck (stuck on the hard bit) | "Nothing goes in." / "I keep hitting the same wall." | *question* or *counterpoint · this* | *next step · this*, *question · sub* | 1. Say plainly what you're after here and what you already have. 2. Have you got past something like this before? How? 3. Is there a simpler version you could do first? → *question · sub* 4. What if you started from where you want to end up and worked back? 5. Could you sketch it? (none or one → Sketch to figure it out) 6. Which will you try now? → *next step · this* | Sketch to figure it out | Pólya, *How to Solve It*: related problem, simpler problem, work backwards, draw a figure [K]; Schön's surprise (refining report §2.6) | new |
| **Find one that's done** | Unstuck (don't know how) | "I've never done this." | *question* or *aim* | *source*, *strength*, *next step · this* | 1. Who has done or made something like this? → *source* 2. Look at one. What exactly did they do that you'd want? → *strength* 3. What would be different in your case? 4. What one move can you take from it now? → *next step · this* | Where to look, Read it | References with a note on what you want from each (making report §1, Shape it step 2); worked examples [K] | new (possibly a variant of Find and read; see §8) |
| **Prepare a conversation** | Unstuck (blocked by others) | "I need my brother on board." / "I need someone's yes." | *aim*, *question*, *feeling* | *criterion*, *criterion · shared*, *next step · this*, *question · crux* | 1. What do you need from this conversation? → *criterion* 2. What might they need, or be worried about? → *criterion* 3. What do you both want? → *criterion · shared* 4. How will you open, in your own words? → *next step · this* 5. What would make you stop and think again? → *question · crux* | Name the feeling (if a *feeling* is in hand); then Ask someone | Interests over positions (Fisher and Ury, *Getting to Yes*) [K]; scenarios report §2.3, §2.7 | proposed-earlier |
| **Go around it** | Unstuck (blocked); Finishing (waiting) | "Can I do it without them?" | *next step · waiting* | *option*, *source*, *next step · this* | 1. What exactly are you waiting on, and from whom? 2. Is there another way to the same place that doesn't need it? → *option* 3. Is there someone else who could say yes, or help it along? → *source* 4. What could you do now as if it had already come through? → *next step · this* | Decide something (for *option*), Prepare a conversation (for *source*) | [K] | new |
| **Remember why** | Unstuck (lost interest) | "I've gone off it." | *aim*, *feeling* | *criterion*, *aim · revised*, *strength*, *next step · small* | 1. Read back {aim} and when you set it. Why did you want it then? → *criterion* 2. Is that still true? 3. What part of it do you still want? (none or one) → *aim · revised* 4. Whatever you decide, what have you got from it so far? → *strength* 5. What's the smallest step that would bring some of the want back? (none is fine) → *next step · small* | — | Still the right goal? (starter library §6; double-loop learning, refining report §2.4) | new |
| **Look at it fresh** | Refinement | "Is it any good?" | *draft*, *criterion · done*, *doubt · early* | *strength*, *counterpoint · big*, *counterpoint · small* | as shipped | — | Critical Response Process, describe before judging (making report §4) | shipped:way-fresh |
| **Make it better** | Refinement | "Fix the biggest thing." | *draft*, *counterpoint*, *strength* | *draft*, *counterpoint · small* | as shipped | — | Big before small; revise on a copy (making report §5) | shipped:way-better |
| **Fix a part** | Refinement | (one big problem) | *aim*, *draft*, *criterion · done*, *strength* | *draft*, *counterpoint · small* | as shipped | itself, Make it better | — | shipped:goal-fix |
| **Outline what's there** | Refinement | "It feels muddled." | *draft* | *outline*, *counterpoint · big* | 1. Go through it and write one line for each part: what it does, not what it says. → *outline* 2. Read just those lines. Is the order right? 3. What's missing, or there twice? → *counterpoint · big* 4. Which part doesn't serve what it's for? → *counterpoint · big* | — | Reverse outline; higher-order concerns before lower (making report §5) | new |
| **Try it two ways** | Refinement | "I don't know which way it should go." | *draft*, *counterpoint · this* | *draft*, *strength*, *decision* | 1. Read back {counterpoint · this}. Make two or three quick versions of just this part, side by side. No polishing. → *draft* 2. Put them next to each other. What has each got? → *strength* 3. Which will you go with, or which bits from each? Say why. → *decision* 4. Make that, on a copy. → *draft* | — | Parallel prototyping (Dow et al.), thumbnails (making report §3) | new |
| **Show it to someone** | Refinement | "I can't judge this myself." | *draft*, *source* | *strength*, *finding*, *counterpoint*, *question · open* | 1. What do you want to know from them? Write your questions before you show it. 2. Ask first what stood out or stayed with them. → *strength* 3. Ask your questions. Write what they say, not your reply. → *finding* 4. If they say what's wrong, write the spot, not their fix. → *counterpoint* 5. What will you leave open? → *question · open* | — | Lerman's Critical Response Process; "trust the problem, not the fix" (making report §4) | new |
| **Walk it through** | Refinement (plans) | "Here's the plan." | *outline* (or *next step*, a list) | *doubt*, *doubt · early*, *next step*, *next step · waiting*, *question* | 1. Picture doing it, start to finish. Say each step as it happens. 2. Where did you hesitate or skip over something? → *doubt* 3. What do you need there that you don't have yet? → *next step* or *question* 4. Which step depends on someone else? → *next step · waiting* 5. Which is the first place it would go wrong, if anything did? → *doubt · early* | — | Mental rehearsal [K]; complements the premortem in Find the weak spots (refining report §2.9) | new |
| **Call it done** | Refinement; Finishing | "Is it ready?" | *draft*, *criterion · done*, *counterpoint · small* | *piece*, *next step* | as shipped, plus one proposed step before the last: "Did the last change make it better, or just different?" | — | Judge against the intention; overworking (making report §6) | shipped:way-done (one step proposed) |
| **Revise a piece** | Refinement; Finishing | "Version 2." / "They want it in their format." | *piece*, *counterpoint*, *question · open* | *piece · revised* | 1. Read back what came back since it went out. Which of it would you act on? → *counterpoint · big* 2. What's working that version 2 must keep? → *strength* 3. For each *counterpoint · big*: Fix a part (carrying the draft) 4. Call it done. | Fix a part, Call it done | `goals-design.md` §7, §13.4 | proposed-earlier |
| **Is this way working?** | Re-strategizing; Reviewing (mid-way) | "I'm not getting better." / "Nothing's coming back." | *criterion · expected*, *finding* (or *experiment result*), *criterion · limit* | *strength · method*, *doubt · method*, *next step* | 1. Here's what you expected this to give, and what it gave so far. Is it getting you closer? *yes · slower than you'd like · no* 2. How much of your limits has it used? 3. What's working that you'd keep anyway? → *strength · method* 4. What isn't? → *doubt · method* 5. For each *doubt · method*: Do it another way. 6. What's next? → *next step* | Do it another way | Interim after-action review at breakpoints; review successes too (refining report §2.1, §6A) | proposed-earlier (checkpoint A), here also as a routine a person can call |
| **Learn from a try** | Re-strategizing; Reviewing | "I tried it; now what?" | *experiment result*, *hypothesis* | *finding*, *hypothesis · revised*, *doubt · method*, *next step* | 1. Here's what you expected, and what happened. What's the difference, plainly? → *finding* 2. Why might that be? Give more than one reason. → *hypothesis · revised* 3. Is that about the thing, or about how you went at it? → *doubt · method* (the second kind) 4. What's the next try, if any? → *next step* | — | Kolb's cycle; Schön's surprise; deliberate practice's expected-against-actual (refining report §2.5, §2.6, §2.8) | proposed-earlier |
| **Do it another way** | Re-strategizing | "This approach isn't working." | *doubt · method* | *option · method*, *decision · method*, *criterion · expected* | 1. Read back {doubt · method}. What about the way you're doing it isn't working? 2. What other ways could you go at the same thing? Your own ways that fit here are listed. → *option · method* 3. What would switching cost you? 4. Which will you try, and what would tell you it's better? → *decision · method*, *criterion · expected* 5. For the rest of this goal, or from now on? | (applies the swap through wizard 2, "Do this part a different way") | Single-loop learning (Argyris, refining report §2.4); persevere or pivot [K] | new |
| **Split it differently** | Re-strategizing | "The pieces don't add up." | *aim*, *question · sub* (or *counterpoint · sub*), *finding* | *question · sub*, *counterpoint*, *doubt · method* | 1. Here's how you split it, and what came back from each. Did the pieces add up, or leave a gap? → *counterpoint* 2. How else could you split it? 3. Write the new pieces. → *question · sub* 4. What carries over from the old ones? 5. What would you change about how you split things next time? → *doubt · method* | — | Checkpoint B's "would you split it differently?"; double-loop learning (refining report §2.4, §6B) | new |
| **Still the right goal?** | Re-strategizing; Finishing | "Maybe this isn't even the right ask." | *aim* (or *question*), *finding*, *counterpoint* | *aim · revised* (or *question · revised*) | 1. What surprised you so far? → *feeling* 2. Say what you're after again, in your words, now. Has it drifted? 3. Why did you want this in the first place? Does what you've found change that? 4. Is there a nearby aim that's more doable or more useful? → *aim · revised* (none or one) 5. If you switch, what carries over? | — | Double-loop learning; the aim moves while you make (Dorst and Cross) (refining §2.4, making §7) | proposed-earlier (starter library §6 Notice; shipped only as one step in each skeleton) |
| **Check the decision** | Re-strategizing | "I keep second-guessing it." / "Something's changed." | *decision*, *question · crux* | *decision · revised*, *next step* | 1. Here's what you chose, and what you said would bring you back. Has any of it happened? → *finding* 2. If so, what's new? (none or more) → *option* 3. For each new *option*: Choose again. → *decision · revised* 4. If not, say you're keeping it and why. → *decision · revised* 5. What's next? → *next step* | Choose | Naming what would make you revisit (starter library, Choose) | proposed-earlier |
| **What would you change?** | Reviewing | "It's over." / "Done." | — (the run) | *strength · method*, *doubt · method*, *finding*, *question · open*, *feeling* | Shipped steps, with three proposed: 0. Read back what you meant to do, what came out, and the stuck notes. 1. What worked that you'd forget to do next time? → *strength · method* 2. What would you do differently? → *doubt · method*; for each: change the step it's about 3. What do you know now about this kind of thing that you didn't? → *finding* (proposed) 4. What's still puzzling you? → *question · open* (proposed) 5. How did it feel? (skip if you like) → *feeling* (proposed) | (wizard 2) | After-action review; Kerth's four questions; Gibbs' feelings (refining report §2) | shipped:way-change (three steps proposed) |
| **Learn from a setback** | Reviewing; Finishing (recovery) | "It went wrong." / "I failed." | *experiment result* or *finding*, *feeling* | *finding*, *strength*, *doubt · method*, *next step · small* | 1. What happened, plainly, as you'd tell a friend? → *finding* 2. What went right, even so? → *strength* 3. What did you expect instead? 4. What was in your hands, and what wasn't? → *doubt · method* (in your hands) 5. What's the smallest step back in? (none is fine) → *next step · small* | — | Reviewing successes and failures (Ellis and Davidi), setbacks weigh more than progress (Amabile and Kramer) (refining report §2.1, §3.4) | new |
| **Make it a way of working** | Reviewing | "I'll do this again for another club." | — (the run) | a routine (no value) | 1. Which of these words would be different next time? 2. What would you call them in general? (a type, in plain words) 3. What would you call this way of working? | — | `goals-design.md` §14.2 wizard 4 | proposed-earlier |
| **Put it out** | Finishing | "It's ready; now what?" | *piece* | *source*, *next step · this*, *question*, *next step · waiting* | 1. Who is it for, and where will they come across it? → *source* 2. What's the smallest real way to put it in front of them? → *next step · this* 3. What do you want to learn from how it lands? → *question* 4. Put it out. Add the link. 5. When will you look for what came back, in words? → *next step · waiting* | Wait well | Shipping, "put it where it goes" (making report §6) | new |
| **Hand it over** | Finishing | "Someone else is taking this on." | *piece* or *draft*, *source* | *finding*, *question · open*, *next step* | 1. Who's taking it on? 2. Where does it stand, in a few lines? → *finding* 3. What will they need that's only in your head? → *finding* 4. What's still open? → *question · open* 5. What's the first thing they'll do? → *next step* | — | Ready-to-resume note, for someone else (refining report §3.3); handover notes [K] | new |
| **Wait well** | Finishing; Unstuck (blocked) | "I'm waiting on the council." / "I'll come back to it fresh." | *next step · waiting* | *next step · this*, *criterion*, *next step* | 1. What are you waiting on, from whom (or from yourself, coming back fresh), and until when, in words? 2. What can you do meanwhile that doesn't need it? (none is fine) → *next step · this* 3. What will bring this back: an answer, a date, a sign? → *criterion* 4. If nothing comes, what will you do, and when? → *next step* 5. Anything to set down now so you can stop thinking about it? | Find the next step (if step 2 is empty and the person wants something) | A plan quiets an unfinished goal (Masicampo and Baumeister); incubation and the drawer (Wallas, King) (refining §3.3, making §7) | proposed-earlier (improved: waiting on yourself as well as others; "if nothing comes" names the follow-up) |
| **Put it down well** | Finishing | "I'll leave it." / "Not this year." | *aim*, *strength* | *strength*, *question · kept*, *criterion*, *finding* | 1. What did you get from it, even unfinished? → *strength* 2. What would you need to pick it up again? → *question · kept* 3. What would bring you back to it, if anything? → *criterion* 4. Anything another goal could use? → *finding* 5. Set it aside. (Undo is there.) | — | Valéry: works are abandoned, not finished (making report §6); a plan quiets an unfinished goal (refining §3.3) | new |

**Counts.** 41 rows: 6 reused as shipped (two with proposed extra steps), 16 proposed earlier (most improved here), 19 new. Most of the new ones sit where the shipped library has no taker today: *next step* (5 of them), *feeling* (Remember why, Lower the bar, Learn from a setback), *outline* as a plan (Walk it through), *piece* after release (Put it out, Hand it over), and method changes (Do it another way, Split it differently).

---

## 4. Junctures

| Juncture | Cue | Typed input expected | Strategies that plug in | Seen in |
|---|---|---|---|---|
| Aim set, nothing done yet | "Where do I start?" | *aim* | Find the next step, Map what it takes, Find one that's done | Builder, Potter, Neighbour |
| A choice just made | "OK, I'm going freelance. Now what?" | *decision* | Map what it takes, Check the decision (later) | Freelancer, Son |
| A plan exists, not yet tested | "Here's the plan." | *outline* | Walk it through, Find the weak spots (shipped; should also take *outline*), Fit it to what you have | Son, Potter |
| The list is too long to act on | "Fourteen things." | *next step* (many) | What comes first?, Fit it to what you have | Freelancer, Potter |
| A step is too big for a sitting | "It's too big." | *next step* | Make it smaller | Builder, Neighbour |
| It won't fit the limits | "Not before March." | *next step* or *outline*, *criterion · limit* | Fit it to what you have, Is this way working? | Potter, Swimmer |
| A step named but not started (days pass) | "I keep not doing it." | *feeling*, *next step* | Name the feeling, Lower the bar, Pin it down | Freelancer, Learner |
| About to do it | "I'll do it this week." | *next step · this* | Pin it down, then Do it and say how it went | Potter, Swimmer, Neighbour |
| Back from doing it | "I'm back." / "Done that." | *finding*, *next step* | Do it and say how it went (its own end), then Look at it fresh or Learn from a try | all |
| Leaving mid-way | "I have to stop." | *next step · this* | Leave a note for later (checkpoint D) | Freelancer |
| A try came back different from expected | "That's not what I thought." | *experiment result*, *hypothesis* | Learn from a try, Is this way working? | Learner, Swimmer |
| Repeated rounds plateau | "Same again." | *experiment result* (several), *criterion · expected* | Is this way working?, Do it another way | Swimmer |
| Nothing comes back at all | "No replies." | *experiment result* (empty), *doubt · method* | Is this way working?, Split it differently | Freelancer |
| A feeling surfaces | "I'm scared / angry / bored." | *feeling* | Name the feeling (then Remember why, Lower the bar, Prepare a conversation) | Freelancer, Learner, Son |
| A doubt keeps nagging | "What if I'm wrong?" / "Am I any good?" | *doubt*, *hypothesis · self* | Settle a doubt, Try it small | Freelancer |
| The hard bit won't give | "Nothing goes in." | *question*, *counterpoint · this* | Come at it another way, Sketch to figure it out (shipped), Find one that's done | Learner, Builder |
| Need someone else's yes or help | "I need my brother on board." | *question*, *source* | Prepare a conversation, then Ask someone (shipped) | Son, Freelancer |
| Waiting on someone or something | "They haven't answered." / "Results in six weeks." | *next step · waiting* | Wait well, Go around it | Son, Neighbour, Learner, Potter |
| A gate someone else sets | "I need the doctor's OK." | *criterion · required* | Map what it takes, Wait well (Go around it gives only *source*s here) | Swimmer, Neighbour |
| Gone off it | "I don't care any more." | *feeling · this*, *aim* | Remember why, Still the right goal?, Put it down well | Learner, Neighbour |
| A draft exists, before improving | "Is it any good?" | *draft* | Look at it fresh (shipped), Outline what's there, Show it to someone | Freelancer, Learner, Builder |
| One big problem, unclear fix | "I don't know which way it should go." | *counterpoint · this*, *draft* | Try it two ways, Make it better (shipped), inside Fix a part | Potter |
| Fixes stop helping | "I keep tidying." | *counterpoint · small* | Call it done (with the proposed step), Make it better step 6 | Builder |
| A piece came back to the parent | "That bit's done." | *criterion · expected*, the piece's outputs | Is this way working? (checkpoint A) | Swimmer, Potter |
| After putting it together | "Now I've seen it all." | *finding*, *question · sub* | Still the right goal?, Split it differently | Freelancer, Neighbour |
| Something the decision hinged on changed | "He now offers to pay half." | *decision*, *question · crux* | Check the decision | Son |
| Done enough? | "Is it ready?" | *draft*, *criterion · done*, *counterpoint · small* | Call it done (shipped) | Potter, Freelancer |
| Ready to go out | "Now what?" | *piece* | Put it out, Hand it over | Potter, Builder |
| Response arrives after release | "They said..." | *piece*, *counterpoint*, *question · open* | Show it to someone (if asked for), Revise a piece | Neighbour |
| Someone else takes it on | "She'll run it now." | *piece*, *source* | Hand it over | Builder |
| A setback or failure | "It went wrong." | *experiment result* or *finding*, *feeling* | Learn from a setback, then Find the next step or Put it down well | Learner, Neighbour |
| Stopping without finishing | "I'll leave it." | *aim*, *strength* | Put it down well | Neighbour |
| The end of a goal | "It's over." | (the run) | What would you change? (shipped), Make it a way of working | Potter, Builder, Son |

---

## 5. Lateral links

| Output type | Strategies that take it next |
|---|---|
| *aim* | Find the next step, Map what it takes, What's in the way?, Remember why, Still the right goal?, Put it down well; shipped: Find the real question, Shape it |
| *aim · revised* | a new goal of its own (Make something, Find something out, Decide something), as the shipped skeletons already do |
| *decision* | Map what it takes, Check the decision |
| *decision · revised* | handed up to the parent (Decide something's output); Map what it takes if it changes the work |
| *decision · method* | wizard 2 ("Do this part a different way"): swaps the routine at that place; its *criterion · expected* is read back at the next checkpoint A |
| *option* | Decide something, Choose (shipped); from Go around it and Check the decision |
| *option · method* | Do it another way's own choice step |
| *next step* | Make it smaller, What comes first?, Fit it to what you have, Lower the bar |
| *next step · sub* | Make it smaller (itself) |
| *next step · this* | Pin it down, Do it and say how it went, Leave a note for later |
| *next step · small* | Pin it down, Do it and say how it went |
| *next step · kept* | the output's "for later" list (as Call it done's leftovers); a later Find the next step on the same goal reads it back |
| *next step · waiting* | Wait well, Go around it |
| *criterion · expected* | Do it and say how it went, Is this way working?; shipped Fix a part's last step |
| *criterion · required* | What comes first? (it goes first), Wait well, Go around it |
| *criterion · limit* | Fit it to what you have, Is this way working?; shipped Get a rough one out |
| *criterion* / *criterion · shared* | Choose (shipped); Prepare a conversation's opening; Wait well's "what brings it back" shows on Home |
| *feeling* | Name the feeling, Lower the bar, Learn from a setback, Prepare a conversation, Remember why |
| *feeling · this* | Remember why |
| *doubt* | Settle a doubt; shipped Choose, Say it plainly |
| *doubt · early* | shipped Look at it fresh |
| *doubt · kept* | the output's limits section (as *question · kept* is for Write it up) |
| *hypothesis · self* | Try it small (shipped) |
| *hypothesis* / *hypothesis · revised* | Try it small, Learn from a try |
| *experiment result* | Learn from a try, Is this way working?, Learn from a setback, Practise it (carried); proposed: Put findings together also takes it (scenarios report §5) |
| *finding* | Is this way working?, Still the right goal?, Split it differently, Hand it over; shipped Put findings together, Look at it fresh, Choose |
| *strength* | shipped Make it better, Fix a part; Put it down well, Revise a piece |
| *strength · method* | kept as a step of the routine (wizard 2); read back at the next What would you change? |
| *doubt · method* | Do it another way; shipped What would you change? ("change the step it's about") |
| *counterpoint · big* | shipped Fix a part; Practise it (a skill gap) |
| *counterpoint · this* | Try it two ways, Come at it another way, Practise it |
| *counterpoint · small* | shipped Call it done |
| *counterpoint* | shipped Make it better, Make them fit; Revise a piece |
| *outline* | Walk it through, Fit it to what you have; shipped Get a rough one out |
| *draft* | Outline what's there, Show it to someone, Try it two ways; shipped Look at it fresh, Make it better, Call it done |
| *piece* | Put it out, Hand it over, Revise a piece |
| *piece · revised* | Put it out, Hand it over (as a *piece*) |
| *source* | Prepare a conversation, then Ask someone (shipped); Show it to someone; Read it (shipped) |
| *question* | shipped Look into it, Guess first, Open up the options; Come at it another way |
| *question · sub* | shipped Look into it (For each) |
| *question · open* | Revise a piece; shipped skeletons' chase / keep steps |
| *question · kept* | the output's open section; Home's set-aside row ("what you'd need to pick it up") |
| *question · crux* | Check the decision; Prepare a conversation gives it for later |

---

## 6. Variants

| Where personas differ | Variant or separate routine | What selects it |
|---|---|---|
| "I can't start": too big (Builder, Neighbour) vs too scared (Freelancer) | **Separate routines** at the same juncture: Make it smaller (same standard, smaller task) and Lower the bar (same task, rougher standard) | The input: *next step* alone → Make it smaller; *next step* with a *feeling* → Lower the bar. What's in the way? asks "too big" or "a feeling about it" |
| "I don't know what to do next" vs "it's too big" | **Separate routines**: Find the next step takes *aim*; Make it smaller takes *next step* | Whether a step exists yet. What's in the way? hands the *aim* on when nothing is named |
| Plan first (Potter, Neighbour) vs start now (Builder) | **Variant by routine choice**: Pin it down before Do it, or Do it directly | The person; for the shipped skeletons, nothing changes (Pin it down is an extra step added by wizard 2, "Ask something extra here, every time") |
| Cutting scope (Potter) vs splitting (Builder) vs ordering (Freelancer) | **Separate routines**: Fit it to what you have, Make it smaller, What comes first? | Inputs: *criterion · limit* present → Fit it; one *next step* → Make it smaller; a list → What comes first? |
| One-off steps vs repeated rounds (Swimmer, Learner) | **Separate routine**: Practise it, run in a For each with *experiment result* carried | *counterpoint · big* that is a skill gap with a *criterion · done* that is a performance bar. Same juncture as Fix a part; the person picks |
| Waiting on others (Son, Neighbour) vs on yourself (Potter letting a glaze test sit; Look at it fresh's drawer) | **Variant inside Wait well** (step 1 asks "from whom, or from yourself") | The person's answer; no different output |
| Wait vs go around (Son can, Neighbour mostly cannot) | **Separate routines**, both offered for *next step · waiting* | *criterion · required* present → Go around it gives only *source*s (people with pull); absent → it can give *option*s |
| Avoidance (Freelancer) vs lost interest (Learner) | **Variant inside Name the feeling** (step 5, a list of none or one), leading to Remember why | The person's answer to "is it that you don't want this any more?" |
| Self-doubt (Freelancer: "am I any good?") vs doubt about the work | **Variant inside Settle a doubt** (step 2 rewrites it as *hypothesis · self*), then Try it small | The person's answer. This absorbs the scenarios report's "Can I do it?", which was Guess first plus Try it small under a new name |
| Refine alone vs with someone | **Separate routines**: Look at it fresh vs Show it to someone | A *source* (a person) in hand |
| Refine an artifact vs a plan | **Separate routines**: Look at it fresh (*draft*) vs Walk it through (*outline*) | The type in hand |
| Fix by one change (Builder) vs by several versions (Potter) | **Variant by routine choice at Fix a part's "make the change" place**: Make it better or Try it two ways | The person (wizard 2, "Do this part a different way"); a feel or layout problem tends to the second |
| Swap the method (Swimmer, Learner) vs re-split (Freelancer) vs change the aim (Neighbour) vs re-open a choice (Son) | **Separate routines**: Do it another way (single loop), Split it differently, Still the right goal? (double loop), Check the decision | The type: *doubt · method* → Do it another way; the pieces don't add up (*question · sub* with a gap) → Split it differently; *aim* questioned → Still the right goal?; *question · crux* met → Check the decision |
| Signal from one test (Learner) vs a plateau (Swimmer) vs silence (Freelancer) | **One routine**, Is this way working?, reading back different things | What is in hand: a *hypothesis* (Learn from a try first), several *experiment result*s, or none (the finding is "nothing came back") |
| Review a finished thing vs a stretch vs a failure | **Separate routines**: What would you change? (end), Is this way working? (mid-way), Learn from a setback (after a failure) | When it runs: end of goal; a piece came back; a result that is a setback. Learn from a setback asks what went right *first*; What would you change? asks it first too, but after a failure people skip a review that opens on "what would you change?" |
| Change one step (most) vs lift the whole run (Builder) | **Separate routines**: What would you change? vs Make it a way of working | The person, at the end |
| Ending: to strangers (Potter) vs to a successor (Builder) vs to nobody (Neighbour) | **Separate routines**: Put it out, Hand it over, Put it down well | Whether there is an audience, a named *source* taking it on, or neither |
| How much feeling language a person uses (Son, Learner high; Builder low) | **Not a variant.** The feeling questions are optional steps in every routine that has them | Skipping. Revision 62's self-correction would drop a feeling step a person always skips (see §8) |

---

## 7. Vocabulary needs

**No new types.** Every strategy here is written in the 24 existing types.

**Adopt the three qualifiers the scenarios report proposed** (they are not in `QUALIFIERS` today):

1. ***next step · waiting***: a step that waits on someone or something outside you (or on you coming back fresh). Taken by Wait well and Go around it; given by What comes first?, Walk it through and Put it out. Without it, a wait is indistinguishable from a step you haven't done, and Home cannot show "waiting on the council" differently from "not started", which the lifecycle rule needs.
2. ***criterion · required***: a bar someone else sets and you meet rather than choose (an exam, a doctor's OK, a council rule). It changes what Go around it can give (no alternative route, only *source*s) and puts the step first in What comes first?. *criterion · limit* is the person's own; this one is not.
3. ***hypothesis · self***: a guess about your own ability. It lets Settle a doubt send self-doubt to a test (Try it small) instead of to more looking, and it replaces the proposed "Can I do it?" routine.

**Existing qualifiers on types they have not been used with** (no change to the list; the code already allows any qualifier on any type, `typedName`). Each needs a phrasebook line (`goals-design.md` §14.4):

| Name | Phrase when choosing | Why |
|---|---|---|
| *next step · this* | "What you'll do now" | Separates the one picked from the list it came from, as *question · this* does in the skeletons' loops |
| *next step · sub* | "A smaller step" | Make it smaller's recursion, matching *question · sub* |
| *next step · small* | "A version you could do badly" | Lower the bar and Remember why: smaller in standard, not only in size |
| *next step · kept* | "Left for later, on purpose" | Matches *question · kept*: named and kept, not forgotten; it is what keeps a cut list from being lost |
| *option · method* | "Another way of doing this part" | Do it another way: the options are routines, not choices in the work |
| *decision · method* | "The way you'll try instead" | What wizard 2 applies; keeps method choices apart from the work's *decision* in the record |
| *decision · revised* | "The choice, kept or changed" | Check the decision |
| *criterion · shared* | "What you both want" | Prepare a conversation; `shared` is already in the list |
| *feeling · this* | "It's about wanting it at all" | Name the feeling's none-or-one step that leads to Remember why |
| *doubt · kept* | "A worry you'll live with, and say so" | Settle a doubt (the scenarios report already proposed it) |
| *hypothesis · revised* | "What you now expect" | Learn from a try |
| *piece · revised* | "The next version" | Revise a piece |
| *counterpoint · this* | "This problem" | Already used in goal-make's loop; reused by Try it two ways, Practise it, Come at it another way |

**Types that gain their first taker here:** *next step* (Make it smaller, What comes first?, Fit it, Lower the bar, Pin it down, Do it), *feeling* (Name the feeling, Lower the bar, Remember why, Learn from a setback), *decision* (Map what it takes, Check the decision), *piece* (Put it out, Hand it over, Revise a piece). That closes four of the dead ends in the scenarios report §1.

**One signature change to a shipped routine:** Find the weak spots (`way-weak`) should take *outline* as well as *claim*, so a plan can be premortemed. And Call it done and What would you change? gain the proposed steps in §3.

---

## 8. Doubts

1. **An action step in Goals is not decided** (scenarios report §8.3). Do it and say how it went, Pin it down and Practise it assume a step whose answer is "I did it" plus words. If Goals keeps *next step* as words only, these routines collapse into "write down what happened", and *next step · this* is still never acted on inside the app.
2. **Resting states need lifecycle answers before they ship.** Wait well, Put it out's "when will you look for what came back", Look at it fresh's drawer and Put it down well all leave a goal neither running nor finished. Each must be declared in `src/goals/lifecycle.js` with its endings, shown on Home with an ending control ("Look now", "Set aside", "It came through"), found after a reload, and given an `e2e/leave-halfway.cjs` flow. "Until when, in words" must stay words: never a reminder, countdown or date-triggered alarm (Revision 47). That means nothing wakes a waiting goal; the person brings it back from Home.
3. **Routing by type is coarser than the person.** Fear and lost interest are both *feeling*; "don't know next" and "too big" share the step. I split them by type where I could (an *aim* goes to Find the next step, a *next step* to Make it smaller) and by a none-or-one step where I could not (Name the feeling step 5). Revision 62's proposed "same input = same type at the same step" would then learn "a *feeling* at What's in the way? goes to Name the feeling", which is right, but it could not learn "for me, a feeling here is always boredom", which is the useful lesson for the Learner. Flag for Miguel: the self-correction reading may need the qualifier as part of "same input" (*feeling · this* vs *feeling*).
4. **Is this way working? overlaps checkpoint A.** As an app-offered checkpoint it fades; as a routine a person calls, it does not. Putting it inside every skeleton would be the "instrumented over the routine" pattern Miguel rejected and the refining report warns about (§5, prompts that never fade). I list it as a routine only so a person can call it from "I'm stuck" or add it with wizard 2.
5. **Come at it another way lists heuristics as questions** ("work backwards?", "a simpler version?"). They ask about the person's own approach and propose no content, but the line between "asks" and "suggests a method" is thin. If Miguel reads it as suggesting, cut it to steps 1, 2 and 6.
6. **Remember why and Name the feeling are close to coaching.** They stay plain and never interpret. The person names, the app records. Without AI the app cannot tell a passing mood from a real change of heart, and it should not try. A person who answers "I don't want this any more" goes to Remember why, which ends in Put it down well (with Undo) or a smaller aim, never in a deletion.
7. **Lower the bar must not lower *criterion · done*.** It lowers the bar for a first go, not for done. If it wrote to *criterion · done*, Call it done would later pass a rough piece. It gives *next step · small* and leaves the criterion alone; a test should check that it never gives a *criterion*.
8. **Go around it vs *criterion · required*.** Where the gate is required (an exam, the council), there is no way around, only people who can help. I kept one routine whose answers differ, rather than two routines. Without branching, its step 2 just comes back empty in that case, which is honest but may feel like a dead question. Wording to test.
9. **Find one that's done overlaps Find and read and Shape it step 2.** It may be better as a variant of Find and read ("one that's done" as the *source*) than a routine of its own.
10. **Hand it over is between people, not tools.** It is not the handoff store's request (`src/handoff/`): nothing in another tool waits on it. If it ever sends the goal to another person's Mindstream, it becomes a request and must use `accept` / `answer` / `decline`. Today Mindstream is one user, so the "handover" is a set-aside goal with a note.
11. **Make it a way of working gives no typed value.** It changes the library, so it breaks "every output is read by a later step". Like What would you change?'s edits, it is an action on routines, not a value; that seems acceptable but should be said.
12. **Status of Still the right goal?** The starter library maps it as a routine; the shipped library has it only as one step inside each skeleton. I count it as proposed-earlier.
13. **Basis.** Pólya, implementation-intention wording beyond the report, Fisher and Ury, affect labelling, mental rehearsal, "persevere or pivot" and handover notes are **[K]**: from general knowledge, not checked here and not in the repo's reports. Everything else cites the making or refining report, which themselves rest on search summaries rather than primary texts.
14. **Counts.** 41 rows (19 new) is above the brief's 15 to 30, spread over six modes. If the library should grow more slowly, the first five to ship (each closes a dead end and turned up for three or more personas) are: Find the next step, Make it smaller, Name the feeling, Wait well and Learn from a try. All five were proposed earlier and are improved here. Next would be What comes first?, Learn from a setback, Show it to someone and Put it down well.
