# Goals strategy catalogue, section A: explore and orient

**Date:** 2026-12-01. **Status:** proposals for Miguel. Nothing here is decided or built.
**Basis:** the brief; `docs/goals-design.md` §1 to §5 and §14; `docs/goals-starter-library.md` §2 to §7; `src/goals/vocabulary.js`; the shipped skeletons in `src/engine/libraryContent.ts`; `reports/goals-strategy-library-scenarios.md` (its operation names are reused here); `reports/goals-starters-research-inquiry.md` and `reports/goals-starters-research-refining.md`. Where a method is named and neither report covers it, the basis is **general knowledge** and says so. I checked no new sources in this session and cite no studies beyond the ones those reports already give.

How to read it: *types* come only from the vocabulary, written `type · qualifier`. "→ X" after a step means the step gives X. "(none or more)" marks a list that can be empty, which is how an "if" is written. Cast of personas, used across all four modes so the differences show:

| Persona | Walk of life | Standing aim |
|---|---|---|
| **Ana**, 34, illustrator | creative | "Something bigger than commissions" |
| **Dev**, 52, warehouse supervisor | physical / health | "Get healthier; the doctor says my blood sugar is high" |
| **Priya**, 29, accountant | career / money | "Work out whether to stay in accounting" |
| **Tom**, 41, father | relationships / family | "Stop the rows with my 15-year-old about his phone" |
| **Kenji**, 38, electrician | technical / building | "Run the shed off solar" |
| **Rosa**, 63, retired nurse | learning | "Speak Portuguese with my grandchildren" |
| **Sam**, 45, parent on a busy street | home / civic | "Make our street safe for the kids" |

---

## Modes covered

- **Exploring.** For when you don't yet know what is possible or what you want: wander, collect, generate many, taste a few. It ends in a short list kept on purpose (`option · kept`), a sharper `aim · revised`, or questions to chase (`question · chase`), never in a choice; choosing is Decide's.
- **Framing (finding the real problem).** For when the aim as stated may be the wrong one: a means dressed as an end, a symptom, a solution in the question, someone else's problem, no picture of "done". It ends in `aim · revised` or `question · revised` (none or one), a stated purpose (`criterion · purpose`, proposed), what done looks like (`criterion · done`, `criterion · limit`), and who else holds a bar (`criterion · required`).
- **Orientation and reorientation.** For when you return after time away, reach the middle, drift, keep going only because you started, or face too many open threads. It ends in one named `next step · this`, and where needed an `aim · revised`, a `doubt · method` for the routine, or an `aim · chase` (a side goal to start on its own).
- **Sensing / noticing.** For feelings, hunches, energy, pull and push, surprise, and what another person might feel. It ends by turning the sensation into something the rest of the library can take: a `criterion` (what you care about), a `hypothesis` (a hunch about the world), a `question` (to find out or to ask someone), a `next step`, or an `aim · revised`. A feeling is never the end of the line, and never a verdict.

---

## Personas

### Exploring

**Ana** (creative) explores through images and collecting. Parent: *Make something* (`goal-make`), before its first step can be answered.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| goal-make step 1 can't be answered yet | "Something bigger than commissions. A book? I don't know." | aim | **Look around** (aim → source, picture, finding, question · open) | Sort the pile |
| Look around, step 2 | "I saved fourteen picture books and two zines." | picture | **Sort the pile** (finding, source, picture, option, question → drawing, finding, question · open, option · kept) | Pick what to take further |
| Sort the pile, step 5 | "The pile I keep looking at is maps." | option · kept | **Twist it** (option → option, option · kept) | Pick what to take further |
| Twist it, step 4 | "A wordless map of my grandmother's village." | option · kept | **Pick what to take further** (option, finding, feeling → finding, option · kept, counterpoint, aim · revised, question) | `aim · revised` becomes the aim of goal-make step 1; `question` goes to goal-find |

**Dev** (health) explores by doing, and distrusts lists. Parent: *Decide something*, but he has no options yet.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| goal-decide step 3 (way-options) stalls | "I don't know what I'd even stick with." | aim | **Many before one** (aim → option, option · kept, question) | Taste a few |
| Many before one, step 1 | "Walking, cycling to work, swimming, a cooking class, the darts league." | option | **Taste a few** (option → next step, finding, feeling, option · kept); calls way-try-on | goal-decide step 5 (try-on) is already done for the kept ones |
| Taste a few, step 3 | "Swimming bored me stiff. The walking group was a laugh." | feeling | **What pulls you, what pushes you** (option → option · kept, feeling, criterion, question) | `criterion` "has to be with people" goes to goal-decide step 4 (order the criteria) |

**Priya** (career) explores through people. Parent: *Find something out* ("what else could I do?").

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| goal-find step 1 | "I've no idea what's out there for someone like me." | aim | **Find people who do it** (aim → source, question, finding); calls way-ask | Sort the pile, then goal-find step 5 (smaller questions) |
| After three coffees | "Two of them said the money is in operations, not the craft." | finding | **Follow a thread** (finding → finding, question · chase, source, criterion · limit) | goal-find's `question · chase` step, which runs goal-look |
| Sort the pile | "I keep thinking about the woman in climate finance." | option · kept | **Taste a few** (option → … option · kept) | A later *Decide something* (option) |

**Kenji** (technical) explores fast through specs and converges early; ten silly ideas feel like waste to him. Parent: *Make something*.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| way-shape can't make an outline | "Everyone online does this differently." | aim | **Look around** (aim → source, picture, finding, question · open) | Sort the pile |
| Sort the pile, step 2 | "Three piles: all-in-one kits, DIY lithium, lead-acid." | drawing | **Sort the pile** | Pick what to take further |
| Pick, step 3 | "What about the old car batteries in the garage?" | option | **Twist it** (option → option) | goal-decide (way-options) |
| Twist it | "Is a second-hand battery even safe indoors?" | question · chase | goal-look (shipped) | goal-find step 12 |

**Rosa** (learning) explores by pleasure: she keeps what she enjoys. Parent: *Decide something* ("how will I learn?").

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| goal-decide step 3 | "An app, a class, a tutor, Brazilian soap operas." | option | **Many before one** | Taste a few |
| Taste a few, step 3 | "I laughed all through the soap opera, and dreaded the app." | feeling | **How does this sit?** (option → feeling, criterion) | goal-decide step 4 (criteria: "something I'd do anyway") |
| See it from other sides | "What would the grandchildren want me to be able to say?" | question | **See it from other sides** (aim → question, counterpoint, option) | way-question in a goal-find |

**Sam** (civic) explores through other people's eyes, because the street is not only his. Parent: *Make something* (a proposal for the council).

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| goal-make step 1 | "Speed bumps. That's all I can think of." | option | **Twist it** (option → option, option · kept) | Pick what to take further |
| — | "A kid would say: I just want to play out." | question | **See it from other sides** | way-question |
| Look around | "Two towns closed streets for play once a week." | source | **Look around** → **Pick what to take further** | `aim · revised` "A play street on Saturdays" is goal-make's aim |

**How they differ:** what each person explores *with*. Ana collects images (`picture`), Dev tries things (`experiment result`, `feeling`), Priya asks people (`source` as person), Kenji reads specs and sorts fast (`source`, `drawing`), Rosa follows enjoyment (`feeling`), Sam takes other viewpoints (`question`). All end at the same place: a short `option · kept` list and an `aim · revised`.

### Framing

**Tom** (family): the aim is a means dressed as an end.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| goal-make step 1 | "Get Leo off his phone." | aim | **Why do you want this?** (aim → criterion · purpose, option, aim · revised) | the goal's own aim |
| Why, step 2 | "Because I miss talking to him." | criterion · purpose | (same) | Check the drift, later |
| Why, step 4 | "One proper conversation a week with Leo." | aim · revised | **What's in your hands?** (aim → next step, question, assumption, aim · revised) | goal-make's aim; `next step` "my phone off at dinner" |
| Hands, step 2 | "Whether he talks to me is his choice." | question | **Guess what they feel** (sensing) | Prepare a conversation (proposed earlier) |

**Dev** (health): a number becomes a life, and an outside bar appears.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Start a goal, Q3 | "Lose fifteen kilos." | aim | **Picture it done** (aim → criterion · done, criterion · limit, aim · revised, question) | way-shape / Take stock later |
| Picture it done, step 1 | "Walk up to the depot without stopping. Play with my grandson." | criterion · done | (same) | way-done, Take stock |
| — | "The doctor wants my numbers back in range by spring." | criterion · required | **Whose is it?** (aim → source, criterion · required, counterpoint, criterion · shared, question) | Map what it takes (proposed earlier) |
| Whose, step 4 | "My wife cooks; we both want to eat the same thing." | criterion · shared | (same) | goal-decide step 4 (criteria for meals) |

**Sam** (civic): the solution is inside the question.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| goal-find step 1 | "How do I get speed bumps installed?" | question | **Say it another way** (question → question, finding, question · revised) | goal-find re-runs on the revised question |
| Say it another way, step 4 | "What are the bumps for? Kids crossing to school safely." | question · revised | (same) | goal-find step 5 (smaller questions) |
| — | "The council decides, and wants a petition and traffic counts." | criterion · required | **Whose is it?** | way-count (data), Map what it takes |

**Priya** (career): a yes/no question that hides the real one.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| goal-decide step 2 | "Should I quit?" | aim | **Find the real question** (shipped: way-question; aim → question) | goal-decide step 3 |
| way-question, step 4 | "I want to find out what would make work feel worth it, so that I stop wondering every Sunday." | question | **Why do you want this?** | `criterion · purpose` "to be learning again" → way-choose as a criterion |

**Kenji** (technical): a symptom, not a problem.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| goal-make, way-fresh | "The inverter keeps tripping." | counterpoint · big | **Look under it** (counterpoint → finding, hypothesis, question · crux) | goal-fix, or way-guess → way-try |
| Look under it, step 2 | "It never trips on cloudy days." | finding | (same) | step 3 |
| Look under it, step 4 | "Peak sun plus the kettle on the shed circuit." | hypothesis | **Try it small** (shipped) | Learn from a try (proposed earlier) |

**Ana** (creative): no picture of "done enough".

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| way-shape | "Finish the book." | aim | **Picture it done** | way-done reads `criterion · done` |
| Picture it done, step 3 | "Thirty-two pages, twenty printed copies, sold at one fair." | criterion · done | (same) | way-done, Take stock |
| Picture it done, step 4 | "Not looking for a publisher this time." | criterion · limit | (same) | way-rough, Zoom out |

**How they differ:** what the frame was wrong *about*. Tom's aim was a means (Why do you want this?), Dev's was a number standing in for a life and he had a bar set by someone else (Picture it done, Whose is it?), Sam's question held its own answer (Say it another way), Priya's was a yes/no hiding a how (Find the real question), Kenji's was a symptom (Look under it), Ana's had no edge (Picture it done). The giveaway is the *type* of the starting value: an `aim` that names an action, a `question` that names a solution, a `counterpoint` that keeps coming back.

### Orientation and reorientation

**Rosa** (learning) is back after three weeks away (her sister was in hospital).

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Opening the goal from Home | "I've forgotten where I was." | next step (her old note) | **Pick it back up** (aim, next step, question · open → finding, aim · revised, next step · this, question · kept) | the run continues at its step |
| Pick it back up, step 1 | "The trip moved to July; I've lost the verb endings." | finding | (same) | step 3 |
| Pick it back up, step 3 | "Redo lesson 6 before anything new." | next step · this | — | Home's row |

**Ana** (creative) is at the midpoint of the book.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| After the first goal-fix round | "Ten spreads left and two-thirds of my time gone." | counterpoint | **Take stock** (aim, criterion · done, criterion · limit → strength, question · open, counterpoint, criterion · done, next step) | remaining goal-fix rounds |
| Take stock, step 4 | "Twelve spreads is still a book." | criterion · done | (same) | way-done |
| Take stock, step 1 | "The colour palette is right; keep it." | strength | (same) | goal-fix takes `strength` |

**Kenji** (technical) has drifted into a side project.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Two weekends in | "I built a monitoring dashboard. The panels still aren't up." | aim | **Check the drift** (aim, criterion · purpose → aim · revised, strength, aim · chase, next step) | the goal's next step |
| Check the drift, step 3 | "The dashboard is its own project." | aim · chase | Start a goal (wizard 1) | a goal of its own, listed on Home |
| Check the drift, step 4 | "Mount the panels Saturday." | next step | — | goal-make continues |

**Priya** (career) keeps doing something only because she started.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Halfway through a qualification | "I'm only doing the CFA because I paid for it." | doubt · method | **Start again from here** (aim, strength, finding → doubt · method, strength · method, aim · revised, next step) | What would you change? (shipped) / wizard 2 |
| Start again, step 4 | "What I want is a job in climate finance; the CFA is one route of several." | aim · revised | (same) | goal-decide (options for routes) |

**Sam** (civic) has too many open threads.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Home shows five open things | "Petition, traffic count, email the councillor, talk to the school, the neighbours' group." | next step | **Choose what's next** (next step, question · open → next step, next step · this, next step · kept) | the goal's next step |
| Choose, step 1 | "The traffic count makes the petition and the email easier." | next step · this | Count it (shipped) | Whose is it?'s `criterion · required` |

**Dev** (health): a sub-goal ballooning inside its parent.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Inside the sub-goal "learn five meals" | "I've signed up for a French cooking course." | aim | **Zoom out** (aim, criterion · expected → criterion · expected, criterion · done, criterion · limit, aim · chase, next step) | the parent goal "get healthier" |
| Zoom out, step 2 | "Five weeknight dinners, under thirty minutes, low sugar." | criterion · done | (same) | way-done for the sub-goal |

**Tom** (family) is waiting on someone else.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| After asking the school counsellor | "Nothing to do until she calls back." | next step · waiting | **Wait well** (proposed earlier) | `next step` meanwhile ("ask Leo about his game"), and what brings it back |

**How they differ:** what knocked them off. Time away (Rosa), the middle (Ana), enthusiasm (Kenji), sunk cost (Priya), too many threads (Sam), a part outgrowing its place (Dev), waiting (Tom). The app can see two of these itself (time since last touched; a sub-goal returning), and the person names the rest.

### Sensing / noticing

**Dev** (health) notices dread, and does not know what it is about.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| A step he keeps skipping | "I still haven't booked the blood test." | next step | **Look at what you're avoiding** (next step → feeling, question, next step, aim · revised) | the goal's next step |
| Avoiding, step 1 | "Scared of the number." | feeling | **Name the feeling** (proposed earlier; feeling → doubt, question, criterion, aim · revised) | `question` "what happens if it's high?" → Ask someone (the nurse) |
| Over a few weeks | "Walk group: good. Gym alone: awful." | data | **Keep a few notes as you go** (aim → data, strength, finding) | `strength` "with people" → way-choose's criteria |

**Tom** (family) senses what someone else might feel.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| After a row | "He said: 'you're on yours all the time.'" | quote | **Guess what they feel** (aim → quote, hypothesis, feeling, question) | Prepare a conversation (proposed earlier) |
| Guess, step 2 | "Maybe it feels unfair to him. Or lonely." | hypothesis | (same) | step 5 turns them into questions |
| Guess, step 5 | "Ask him what dinner is like for him." | question | Ask someone (shipped) | `finding`, back to the parent's aim |

**Priya** (career) senses which option sits right.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Before way-choose | "Stay, climate finance, or retrain as a developer." | option | **How does this sit?** (option → feeling, criterion) | way-choose |
| How does this sit, step 3 | "Relief at climate finance. Heavy at retraining." | feeling | (same) | step 4 |
| Step 4 | "I want to build on what I know, not start from zero." | criterion | — | goal-decide step 4 (criteria, in order) |

**Kenji** (technical) has a hunch.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| During the wiring | "Something about the cable run feels wrong." | feeling | **Turn a hunch into a guess** (feeling → hypothesis, finding, question, question · crux, next step) | Try it small (shipped) |
| Hunch, step 1 | "Too much voltage drop over twenty metres." | hypothesis | (same) | way-try |
| Hunch, step 4 | "If both ends read the same under load, I'm wrong." | question · crux | (same) | Learn from a try (proposed earlier) |

**Ana** (creative) is surprised by a result.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| After the fair | "The kids loved the map pages, not the story." | finding | **What surprised you?** (finding, hypothesis → feeling, hypothesis, question · chase, question · kept) | goal-make step 7 ("still what you want to make?") |
| Surprised, step 4 | "Is the book really an atlas?" | question · chase | goal-look | `aim · revised` at goal-make step 7 |

**Sam** (civic) notices where his energy goes.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Choosing what's next | "I love talking to neighbours. I keep not filling in the council form." | option | **What pulls you, what pushes you** (option → option · kept, feeling, criterion, question) | Choose what's next |
| Pull/push, step 4 | "Is it the form, or the meeting it leads to?" | question | Look at what you're avoiding | the goal's next step |
| — | "The one evening the road was shut for the fair, kids were everywhere." | finding | **When does it go right?** (counterpoint → finding, strength, hypothesis, next step) | `hypothesis` → Try it small (a one-off play street) |

**Rosa** (learning) notices when it works.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Discouraged | "I understand more when I'm cooking with the radio on." | finding | **When does it go right?** | `strength` → What would you change? (kept in the routine) |

**How they differ:** what the sensation is *about*. Dev's is about himself (dread), Tom's about another person, Priya's about an option, Kenji's about the world (a technical intuition, which is a claim to test), Ana's about a result against an expectation, Sam's and Rosa's about energy and what goes well. Each "about" has its own taker: `criterion`, `question` for a person, `hypothesis`, `question · chase`, `strength`.

---

## Strategy catalogue

Status: `shipped:<id>`, `proposed-earlier` (in `reports/goals-strategy-library-scenarios.md` or `docs/goals-starter-library.md`, not shipped), or `new`. Ids for new ones are suggestions.

| Name | Mode | Cue (what the person says) | Takes | Gives | Steps (the prompts) | Calls | Basis | Status |
|---|---|---|---|---|---|---|---|---|
| **Look around** (`way-look-around`) | Exploring | "I don't know what's possible." "Show me what's out there." | aim | source, picture, finding, question · open | 1. Where have you seen anything a bit like this: people, places, works, shops, videos? List them all. → source 2. Go and look at a few. Save the ones that catch you, with a link or photo. → picture 3. For each, what caught you, in a line? Don't judge it yet. → finding 4. What did you see that you didn't expect? → question · open 5. Where would you least expect to find it? Look there too. → source | way-where (optional) | General knowledge (gathering references before making; breadth before depth). Inquiry report §4 (primary before secondary) for step 5's spirit only | new |
| **Many before one** (`way-many`) | Exploring | "There must be other ways." "I can only think of one." | aim | option, option · kept, question | 1. Write down every way this could go, silly ones too. Aim for ten; don't judge any. → option 2. Now five more, unlike the first ten. → option 3. Mark the ones you keep thinking about, even if they seem impractical. → option · kept 4. For each you marked: what would you need to know to take it seriously? → question | — | Brainstorming's "defer judgement, go for quantity" (Osborn; general knowledge); QFT produce many then choose (inquiry report §1) | new |
| **See it from other sides** (`way-sides`) | Exploring | "I'm only seeing it my way." "It isn't only mine." | aim | question, counterpoint, option | 1. How would someone completely new to this see it? What would they ask? → question 2. Someone who has done it for twenty years? → question 3. Someone who thinks it's a bad idea: what would they say? → counterpoint 4. Someone it affects who isn't you: what would they want? → question 5. You, five years on, looking back: what would you wish you'd tried? → option | — | Perspective-taking; de Bono's Six Thinking Hats (general knowledge) | new |
| **Taste a few** (`way-taste`) | Exploring | "I won't know until I try." "They all sound fine on paper." | option | next step, finding, feeling, option · kept | 1. For each of your options, what's the smallest real taste: a class, a visit, an afternoon, a talk? → next step 2. For each: Try it on. → finding 3. How did each feel while you were doing it, not afterwards? → feeling 4. Which would you happily do again? → option · kept | way-try-on | Designing Your Life's prototype experiences and conversations (Burnett and Evans); Ibarra's test-and-learn in *Working Identity* (both general knowledge) | new |
| **Twist it** (`way-twist`) | Exploring | "That's the only idea I have." "It feels ordinary." | option | option, option · kept | 1. What if it were much smaller, or much bigger? → option 2. What if you mixed it with something you already love? → option 3. What if it were for someone else entirely? → option 4. What if you did the opposite, or left out the part everyone includes? → option 5. Which of these wouldn't you have thought of an hour ago? → option · kept | — | SCAMPER checklist (Eberle, after Osborn; general knowledge) | new |
| **Follow a thread** (`way-thread`) | Exploring | "I keep coming back to this one bit." | finding | finding, question · chase, source, criterion · limit | 1. Of what you've come across, which bit do you keep coming back to? → finding 2. What would you want to know about it next? → question · chase 3. Where did it come from: who made it, what did they draw on? → source 4. How far will you follow it before you look up again? → criterion · limit | — | Following a claim upstream (inquiry report §5 and point 2); curiosity-led browsing (general knowledge) | new |
| **Find people who do it** (`way-people`) | Exploring | "I don't know what it's really like." | aim | source, question, finding | 1. Who is doing something like this now, or did recently? → source 2. Which of them could you actually reach: a friend of a friend, a group, a forum? → source 3. What would you ask about what their days are really like, not their advice? → question 4. For each one you reach: Ask someone. → finding 5. What did more than one of them say? → finding | way-ask | Informational interviews and "prototype conversations" (general knowledge); "ask a person for past specifics, not opinions" (inquiry report, point 6) | new |
| **Sort the pile** (`way-sort`) | Exploring | "I've got loads and can't see the shape of it." | finding, source, picture, option, question | drawing, finding, question · open, option · kept | 1. Put everything you've gathered in one place, one thing per line or card. 2. Move the ones that belong together into piles, and name each pile in a few words. Sketch or photo it. → drawing 3. Which pile is biggest? Which has only one thing? → finding 4. Which pile did you expect and not find? → question · open 5. Which pile pulls at you most? → option · kept | — | Affinity diagram (Kawakita's KJ method; general knowledge); organise by theme, not by source (inquiry report §8) | new |
| **Pick what to take further** (`way-take-further`) | Exploring (its ending) | "I've looked enough." "I have to stop wandering." | option, finding, feeling | finding, option · kept, counterpoint, aim · revised, question | 1. Looking back over all of it: what came up more than once? → finding 2. What do you still think about when you're not working on it? → option · kept 3. What did you expect to like and didn't? Let it go, and say why. → counterpoint 4. Pick up to three to take further, and say why those. → option · kept 5. Has this changed what you're after? Write it again if so. → aim · revised (none or one) 6. For each of the three: what's the first thing you'd want to know? → question | — | Diverge then converge (Design Council's Double Diamond; general knowledge); prioritise three and say why (QFT, inquiry report §1) | new |
| **Find the real question** | Framing | "I don't even know what I'm asking." | aim | question | As shipped (write every question → turn open/closed → pick three → "I want to find out ___ so that ___" → is it the right size?) | — | QFT; Booth et al. (inquiry report §1) | shipped:way-question |
| **Why do you want this?** (`way-why`) | Framing | "I need X." (an action or thing, not a result) | aim | criterion · purpose, option, aim · revised | 1. Why do you want this? → criterion · purpose 2. And why does that matter to you? Keep asking until the answer stops changing. → criterion · purpose 3. What other ways are there to get that, besides this one? List even odd ones. → option 4. Which is closer to what you're after? Write the aim again if it changed. → aim · revised (none or one) | — | Five whys (Ohno, Toyota; general knowledge); laddering up and "question the objective" (inquiry report §1) | new |
| **Picture it done** (`way-picture-done`) | Framing | "I'll know it when I see it." "When does this end?" | aim | criterion · done, criterion · limit, aim · revised, question | 1. Imagine it's done and went well. What's different on an ordinary day? → criterion · done 2. How would you know, if nobody told you? → criterion · done 3. What would be good enough, if you couldn't have perfect? → criterion · done 4. What is not part of this, even though it's nearby? → criterion · limit 5. What don't you know yet that you'd need to get there? → question 6. Has picturing it changed what you're after? → aim · revised (none or one) | — | Solution-focused "miracle question" (de Shazer; general knowledge); "what did we mean to do" of the after-action review (refining report §2.1). For making goals, way-shape already asks this | new |
| **Look under it** (`way-under`) | Framing | "It keeps happening." "We fixed it and it came back." | counterpoint | finding, hypothesis, question · crux | 1. What happens, exactly? Describe the last time as if to someone who wasn't there. → finding 2. When doesn't it happen, or happen less? → finding 3. What's different then? → hypothesis 4. Why does it happen? And why that? Go down until you reach something you could change. → hypothesis 5. Which of these, if you're wrong about it, would change what you do? → question · crux | way-guess (optional) | Five whys (general knowledge); "analyze positive exceptions" (Wedell-Wedellsborg, inquiry report §1); describe before you judge (starter library §2) | new |
| **Say it another way** (`way-reword`) | Framing | "How do I get [a solution]?" "Everyone says the problem is X." | question | question, finding, question · revised | 1. Say it as "How might I…". → question 2. Make it bigger: what is it part of? → question 3. Make it smaller: what's one piece you could start on? → question 4. If your question names a solution, say what the solution is for. → question 5. Turn it round: how could you make it worse? What does that show? → finding 6. Which version would you rather work on? → question · revised (none or one) | — | "How might we" scoping and laddering, and keeping the solution out of the question (inquiry report §1); reverse brainstorming (general knowledge) | new |
| **Whose is it?** (`way-whose`) | Framing | "It's not only up to me." "I need their yes." | aim | source, criterion · required, counterpoint, criterion · shared, question | 1. Who else does this touch? List them. → source 2. Who has to say yes, and what will they need to see? → criterion · required 3. Who might say this isn't a problem at all, and why? → counterpoint 4. What do you and they both want? → criterion · shared 5. What do you need to ask them? → question | — | Stakeholder mapping (general knowledge) | new |
| **What's in your hands?** (`way-hands`) | Framing | "I can't make them change." "It depends on so much." | aim | next step, question, assumption, aim · revised | 1. Which parts of this depend only on you? → next step 2. Which depend on someone else's choice? → question (to ask them) 3. Which depend on no one: luck, timing, the weather? → assumption 4. Say the aim again, as the part that's yours. → aim · revised (none or one) | — | Circle of influence (Covey); the Stoic dichotomy of control (both general knowledge) | new |
| **What's in the way?** | Framing | "I'm stuck before I start." | aim | question, option, feeling, doubt, hypothesis · self, counterpoint · big, next step · waiting | As in the scenarios report §4: list everything, unsorted → for each, which is it closest to (plain phrases) → for each list, run the routine that takes that type | the takers below, by For each | Walking scenarios (scenarios report §3) | proposed-earlier |
| **Map what it takes** | Framing (lateral) | "I don't know what it entails." | aim | criterion · required, next step, option, question, criterion · limit | As in the scenarios report §4 | — | Scenarios report | proposed-earlier |
| **Pick it back up** (`way-back-in`) | Orientation | "Where was I?" (returning after time away) | aim, next step, question · open | finding, aim · revised, next step · this, question · kept | (Shows the aim, the last thing done, and the note left when stopping.) 1. What's changed since you were last here, in you or around you? → finding 2. Does the aim still matter as much? Write it again if not. → aim · revised (none or one) 3. Is the next step you left still the right one? Which is it now? → next step · this 4. Of the questions you left open, which can you let go of, on purpose? → question · kept | — | Ready-to-resume note (Leroy and Glomb); people tend to resume unfinished work (Ovsiankina, via Ghibellini and Meier); next action (GTD) (refining report §3.1, §3.3) | new |
| **Take stock** (`way-stock`) | Orientation | "Halfway. How am I doing?" | aim, criterion · done, criterion · limit | strength, question · open, counterpoint, criterion · done, next step | (Shows what has been made or found so far.) 1. What's done that you'd keep, whatever happens? → strength 2. What's left between here and done enough? → question · open 3. How much of your time or effort is used? Is the rest enough for what's left? → counterpoint 4. What could you drop and still be done enough? → criterion · done 5. What's the next thing? → next step | — | Interim after-action review at breakpoints; Gersick's midpoint; show progress first (refining report §2.1, §3.4, §4) | new |
| **Still the right goal?** | Orientation | "Is this even what I want any more?" | aim, finding, counterpoint | feeling, question · revised | As in the starter library §6 (Notice). Partly inlined already as skeleton steps (goal-make step 7, goal-find step 9) | — | Double-loop learning (refining report §2.4) | proposed-earlier |
| **Check the drift** (`way-drift`) | Orientation | "I've been busy, but not on the thing." | aim, criterion · purpose | aim · revised, strength, aim · chase, next step | 1. Say what you're after without looking. Now look: is it the same? → aim · revised (none or one) 2. Of the last few things you did, which moved it on? → strength 3. Which pulled you somewhere else? If that's a goal of its own, name it. → aim · chase (none or more) 4. What's one thing that moves the aim on now? → next step | — | Single versus double loop (refining report §2.4); scope creep (general knowledge) | new |
| **Zoom out** (`way-zoom`) | Orientation | "This part is eating everything." (inside a sub-goal) | aim, criterion · expected | criterion · expected, criterion · done, criterion · limit, aim · chase, next step | 1. What is this part for, in the bigger goal? → criterion · expected 2. What's the least the bigger goal needs from it? → criterion · done 3. How much is it worth giving, next to the rest? → criterion · limit 4. Has some of it become a goal of its own? → aim · chase (none or more) 5. What's the next thing, for the smallest version? → next step | — | Means and ends; Simon's "satisficing" (general knowledge) | new |
| **Choose what's next** (`way-next`) | Orientation | "There's too much open; where do I start?" | next step, question · open | next step, next step · this, next step · kept | (Shows everything still open in this goal.) 1. Which of these would make others easier, or unnecessary? → next step 2. Which could you do with the time and energy you have now? → next step 3. Pick one. → next step · this 4. Which will you leave for now, on purpose? → next step · kept | — | GTD's choosing by context, time, energy, priority; Keller's "one thing" leverage question (both general knowledge); end on a next action (refining report §7) | new |
| **Find the next step** | Orientation | "I don't know what to do next." (nothing in view) | aim | next step, question | As in the scenarios report §4 | — | Scenarios report; GTD next action (refining report §3.1) | proposed-earlier |
| **Start again from here** (`way-afresh`) | Orientation | "I'm only doing this because I started." | aim, strength, finding | doubt · method, strength · method, aim · revised, next step | 1. If you were starting this today, knowing what you know, would you do it the way you are? What would differ? → doubt · method 2. What would you keep exactly as it is? → strength · method 3. What are you still doing only because you already began? → doubt · method 4. Would you still choose this aim at all? Write it again if not. → aim · revised (none or one) 5. What's the first thing you'd do on the fresh plan? → next step | What would you change? (for the method edits) | Drucker's "if we weren't already doing this, would we start it?"; sunk cost (both general knowledge) | new |
| **Wait well** | Orientation | "I'm waiting on someone." | next step · waiting | next step, criterion | As in the scenarios report §4 | Find the next step | Scenarios report | proposed-earlier |
| **Name the feeling** | Sensing | "Something feels off." "I'm scared / overwhelmed / fed up." | feeling | doubt, question, criterion, aim · revised | As in the scenarios report §4. Suggested change: add, after "What is it about?", "Is it about you, about the thing, about someone else, or about a result?", so that its outputs route to the takers below | — | Scenarios report; Gibbs' "feelings" stage (refining report §2.7) | proposed-earlier |
| **How does this sit?** (`way-sit`) | Sensing | "On paper it's right, but…" | option | feeling, criterion | 1. Imagine you've chosen it and told someone. What do you feel first? One word. → feeling 2. Lighter or heavier than the others? → feeling 3. If a coin chose the other one, would you be relieved or let down? → feeling 4. What is the feeling about? What does it say you care about? → criterion | — | Gendlin's Focusing ("felt sense"); the coin-toss trick (both general knowledge) | new |
| **What pulls you, what pushes you** (`way-pull`) | Sensing | "I keep coming back to that one." "I keep putting this off." | option | option · kept, feeling, criterion, question | 1. Which of these do you keep coming back to without meaning to? → option · kept 2. Which do you keep skipping past? → feeling 3. For each pull: what about it? → criterion 4. For each push: is it the thing itself, or only the first step of it? → question | — | Engagement and energy in Designing Your Life; approach and avoidance (both general knowledge) | new |
| **Keep a few notes as you go** (`way-notes`) | Sensing | "I can't tell yet what I like." "I don't know when it goes well." | aim | data, strength, finding | 1. Each time you work on this, write a line: what you did, and whether it gave or took energy. Words, not scores. → data 2. With a handful written: when was it best? → strength 3. When was it worst, and what was going on? → finding 4. What do the notes show that you'd have missed? → finding | — | Good Time Journal (Designing Your Life; general knowledge); keep it short, length costs more than frequency (refining report §5.3) | new |
| **Turn a hunch into a guess** (`way-hunch`) | Sensing | "Something tells me…" "I can't say why, but…" | feeling | hypothesis, finding, question, question · crux, next step | 1. Say the hunch in one sentence, as if it were true. → hypothesis 2. What have you noticed that makes you think so? → finding 3. If it's right, what else would you expect to see? → question 4. What would tell you it's wrong? → question · crux 5. What's the cheapest way to look? → next step | Try it small (by the parent, on the hypothesis) | Intuition as recognised patterns (Klein, *Sources of Power*; general knowledge); write the expectation first, keep rivals (inquiry report §3) | new |
| **Look at what you're avoiding** (`way-avoid`) | Sensing | "I keep not doing it." | next step | feeling, question, next step, aim · revised | 1. When you think of starting it, what happens in you? → feeling 2. Is it unclear what to do? Write what you'd need to know. → question (none or more) 3. Is it too big for one go? Write just the first few minutes of it. → next step (none or one) 4. Is it unpleasant? Say which part. → feeling 5. Do you actually want it? If not, say what you want instead. → aim · revised (none or one) | Name the feeling, Make it smaller (proposed-earlier), via the parent | Procrastination as mood repair (Pychyl, Sirois; general knowledge); implementation intentions (refining report §3.2) | new |
| **What surprised you?** (`way-surprise`) | Sensing | "I didn't expect that." | finding, hypothesis | feeling, hypothesis, question · chase, question · kept | (Shows what you expected, if you wrote it down.) 1. What surprised you, even a little? → feeling 2. What had you expected instead? → hypothesis 3. What could explain the gap? More than one. → hypothesis 4. Which of these is worth chasing now? → question · chase 5. Which will you note and leave? → question · kept | — | Schön: reflection-in-action starts from surprise (refining report §2.6); rival explanations (inquiry report §3) | new |
| **When does it go right?** (`way-bright`) | Sensing | "It's always bad." "Nothing works." | counterpoint | finding, strength, hypothesis, next step | 1. Think of a time it went better, even a bit. What was happening? → finding 2. What were you doing differently? → strength 3. What else was different? → hypothesis 4. What would it take to have more of that this week? → next step | — | Positive exceptions (Wedell-Wedellsborg, inquiry report §1); "bright spots" (Heath and Heath, *Switch*) and exception questions (de Shazer) (general knowledge) | new |
| **Guess what they feel** (`way-their-side`) | Sensing | "I don't get why they react like that." | aim | quote, hypothesis, feeling, question | 1. What did they say or do, exactly? Their words, not your reading. → quote 2. What might they have been feeling? More than one guess. → hypothesis 3. What might they need that they aren't getting? → hypothesis 4. And you, in that moment: what did you feel and need? → feeling 5. What could you ask, to find out instead of assuming? → question | Ask someone (via the parent) | Nonviolent Communication's observation, feeling, need, request (Rosenberg; general knowledge) | new |
| **What would you change?** | Orientation (at the end) | "Done. What would I do differently?" | — | strength · method, doubt · method | As shipped | — | After-action review (refining report §2.1) | shipped:way-change |

29 new (9 exploring, 6 framing, 6 orientation, 8 sensing), and 8 proposed-earlier or shipped routines reused. Every new routine has 4 to 6 steps.

---

## Junctures

Points in *any* routine where these modes' input is expected or could be.

| Juncture | Cue | Typed input expected | Strategies that plug in | Seen in (personas) |
|---|---|---|---|---|
| **The aim can't be written yet** (a skeleton's step 1) | "I don't know what I want." "Something bigger." | aim (vague) | Look around, Many before one, Find people who do it, See it from other sides | Ana, Priya, Kenji |
| **The aim names an action or a thing, not a result** | "Get X." "Lose N kilos." "Buy Y." | aim | Why do you want this?, Picture it done | Tom, Dev |
| **The question holds its own answer** | "How do I get [solution]?" | question | Say it another way, Find the real question | Sam, Priya |
| **No picture of "done enough"** (Start a goal Q3 left blank; way-shape) | "I'll know it when I see it." | aim | Picture it done | Dev, Ana |
| **Other people hold a bar or a part** | "I need their yes." "I can't make them." | aim | Whose is it?, What's in your hands?, Guess what they feel | Sam, Dev, Tom |
| **The same problem keeps returning** (a `counterpoint` given twice) | "It keeps happening." | counterpoint · big, counterpoint | Look under it, When does it go right? | Kenji, Sam, Rosa |
| **Too few options** (way-options gives one) | "Speed bumps is all I can think of." | option (one) | Twist it, Many before one, See it from other sides | Sam, Kenji |
| **Options look equal on paper** (before way-choose) | "They all sound fine." | option | Taste a few, How does this sit?, What pulls you | Dev, Rosa, Priya |
| **A pile with no shape** (after any gathering) | "I've got loads." | finding, source, picture, option | Sort the pile → Pick what to take further | Ana, Kenji, Priya |
| **Exploring has to stop** (limit reached, or tired of wandering) | "Enough looking." | option, finding, feeling | Pick what to take further | Ana, Kenji, Sam |
| **A thread pulls** (mid-reading or mid-gathering) | "I keep coming back to this bit." | finding | Follow a thread | Priya |
| **A result came back unexpected** (after way-try, way-read, a sub-goal) | "I didn't expect that." | finding, experiment result, hypothesis | What surprised you?, Still the right goal? | Ana |
| **A sensation with no words** (any step) | "Something feels off." "I'm dreading it." | feeling | Name the feeling (entry), Turn a hunch into a guess, How does this sit? | Dev, Kenji, Priya |
| **A step keeps being skipped** (the same next step on Home across visits) | "I keep not doing it." | next step | Look at what you're avoiding, Make it smaller (p-e) | Dev, Sam |
| **Don't know yet what suits me** | "I can't tell what I like." | aim | Keep a few notes as you go, Taste a few | Dev |
| **Returning after time away** (goal untouched for a while; opening it from Home) | "Where was I?" | aim, next step, question · open | Pick it back up | Rosa |
| **The middle** (after the first sub-goal returns, or after integration; checkpoint A or B) | "Halfway; how am I doing?" | aim, criterion · done, criterion · limit | Take stock, Still the right goal? | Ana |
| **Busy but off the aim** | "I built a dashboard instead." | aim, criterion · purpose | Check the drift | Kenji |
| **Going on only because started** | "I paid for it." | aim, strength, finding | Start again from here | Priya |
| **A part outgrows its place** (inside a sub-goal) | "This part is eating everything." | aim, criterion · expected | Zoom out | Dev |
| **Too many open threads** | "Where do I start?" | next step, question · open | Choose what's next | Sam |
| **Nothing in view to do** | "What now?" | aim | Find the next step (p-e) | — (scenarios report) |
| **Waiting on the outside** | "Nothing until they reply." | next step · waiting | Wait well (p-e) | Tom |

---

## Lateral links

What takes each output next (yours, other modes', or shipped).

| Output type | Strategies that take it next |
|---|---|
| aim · revised | The aim of a fresh *Make / Find / Decide something*; Picture it done; Why do you want this?; way-shape; way-question |
| aim · chase (proposed pairing) | Start a goal (wizard 1), as a goal of its own; Find the next step |
| criterion · purpose (proposed) | Check the drift; Zoom out (as what the part serves); Start again from here; Still the right goal?; way-options (other ways to get it); way-choose (as a criterion) |
| criterion · done | way-done; goal-fix; way-fresh; Take stock; Zoom out |
| criterion · limit | way-rough; Take stock; Zoom out; Follow a thread (how far) |
| criterion · required (proposed-earlier) | Map what it takes; Prepare a conversation (p-e); way-choose; Take stock |
| criterion · shared | Prepare a conversation (p-e); way-options; way-choose |
| criterion (from sensing) | goal-decide step 4 (order the criteria); way-choose; way-options |
| criterion · expected | goal-fix's first step (it already gives one); Zoom out; checkpoint A's read-back |
| option | Taste a few; Twist it; How does this sit?; What pulls you; way-try-on; way-choose; Sort the pile |
| option · kept | Pick what to take further; goal-decide (as its options); Taste a few |
| source | way-read; way-ask; Find people who do it; Sort the pile |
| picture | Sort the pile (closes a dead end in the scenarios report §1) |
| drawing | Pick what to take further (read back); way-rough (if extended, scenarios report §5) |
| finding | way-together; Follow a thread; What surprised you?; way-plain; Pick what to take further |
| question | way-question; way-guess; goal-look; Say it another way; way-ask (when it is for a person) |
| question · chase | goal-look (goal-find's chase step already does this) |
| question · open | way-question; goal-look; Choose what's next; Pick it back up; checkpoint C |
| question · kept | way-write (its kept section); Home shows it nowhere (see Doubts) |
| question · crux | Check the decision (p-e); way-write; Try it small (as the test's bar); Learn from a try (p-e) |
| question · revised | goal-find re-runs on it; a fresh *Find something out* |
| hypothesis | way-try; way-guess's later steps; What surprised you? (reads the expectation); Settle a doubt (p-e) |
| feeling | Name the feeling; How does this sit?; Turn a hunch into a guess; Look at what you're avoiding; Pick what to take further |
| counterpoint | goal-fix; way-better; Look under it; When does it go right?; way-fit |
| strength, strength · method | goal-fix (takes strength); way-better; way-change; Start again from here |
| next step | Make it smaller (p-e); Look at what you're avoiding; Choose what's next; Wait well (p-e) |
| next step · this | Home's row (the very next thing); Pick it back up next time |
| next step · kept | Choose what's next, next visit (see Doubts on its ending) |
| doubt · method | way-change; wizard 2 ("Change how this goes") |
| data | Keep a few notes reads its own; way-together if extended to take data (scenarios report §5) |
| quote | Prepare a conversation (p-e); way-write |
| assumption | way-weak; way-choose (as `assumption · load-bearing` when it holds weight) |
| experiment result | What surprised you?; Learn from a try (p-e) |

---

## Variants

Where the personas differed, whether it is a variant or a distinct routine, and what selects it. Selection always follows the type rule (Revision 62's proposed reading: the same type at the same step), so the first time the person chooses, and later the routine remembers.

1. **How you gather (Exploring).** Ana by images, Priya by people, Kenji by specs, Dev by trying, Sam by viewpoints. *Variant: different routines for one juncture.* Look around, Find people who do it, Taste a few and See it from other sides fill one open place, "▤ how you look around · takes aim · gives source, finding". The person's first pick is remembered for that routine. Many before one is the fallback when nothing is to hand. Note that Taste a few takes `option`, not `aim`, so it comes after Many before one, not in its place.
2. **From nothing, or from one idea.** Many before one (takes aim) against Twist it (takes option). *Selected by type*: an `aim` with no options goes to Many before one; a single `option` goes to Twist it.
3. **What the frame is wrong about.** *Distinct routines, selected by the type of the starting value*: an `aim` that names an action goes to Why do you want this?; an `aim` with no edge to Picture it done; a `question` with a solution inside to Say it another way; a recurring `counterpoint` to Look under it. What's in the way? can route among them by its plain-phrase sort.
4. **Other people.** Whose is it? (someone must say yes: gives `criterion · required`) against What's in your hands? (you can't make them: gives `assumption` and `aim · revised`). *Distinct routines; the person's answer selects*: "I need their yes" or "I can't make them". Guess what they feel follows either when the other person's feelings are the blocker.
5. **Cause or resource.** Kenji wants a mechanism (Look under it); Rosa and Sam need to see what already works (When does it go right?). *Variant inside one juncture.* Look under it keeps step 2 (exceptions) so it never misses the bright spot. Choose When does it go right? when the problem is in people or habits rather than a machine, or when the person is discouraged. The input that selects it is the person's choice at What's in the way? ("it keeps going wrong" vs "nothing works").
6. **What knocked you off (Orientation).** Time away (Pick it back up), the middle (Take stock), drift (Check the drift), sunk cost (Start again from here), a part outgrowing its place (Zoom out), too many threads (Choose what's next), nothing in view (Find the next step), waiting (Wait well). *Distinct routines.* The app can select two by state: Pick it back up when a goal is opened after a gap, Zoom out when the goal is a sub-goal. The person names the rest from a short plain-phrase list at checkpoint C ("I'm stuck") or A.
7. **Many next steps, or none.** Choose what's next (a list of `next step`) against Find the next step (an `aim` only). *Selected by type*, and an empty list passes straight through, so both can sit in sequence: Choose what's next first, Find the next step after it if nothing was chosen.
8. **What a sensation is about (Sensing).** About yourself goes to Name the feeling; about the world (a hunch) to Turn a hunch into a guess; about an option to How does this sit?; about another person to Guess what they feel; about a result to What surprised you?. *Distinct routines; Name the feeling is the entry.* Its added step ("about you, the thing, someone else, or a result?") gives typed lists that the parent's For each steps route.
9. **One option imagined, or a set lived with.** How does this sit? (one option at a time, now) against What pulls you, what pushes you (a set, from experience). Keep a few notes is for when there is no experience yet. *Variants for the "equal on paper" juncture, selected by whether the person has done the things*: not yet → Taste a few or Keep a few notes; yes → What pulls you; can only imagine → How does this sit?.
10. **Hunch or question.** Turn a hunch into a guess and Guess first (shipped) do the same thing from different starting types (`feeling` against `question`). *Variant, not duplicate.* An alternative is to let Guess first take a `feeling` too. I kept them apart because the hunch routine's step 2 ("what have you noticed?") is what makes a hunch testable, and Guess first has no such step.

---

## Vocabulary needs

No new types. One new qualifier, one new pairing of an existing qualifier, and several existing pairings the phrasebook needs.

1. **New qualifier `purpose` → `criterion · purpose`**: "what this is really for". *Why:* Why do you want this? makes it, and five later strategies read it (Check the drift, Zoom out, Start again from here, Still the right goal?, way-options as "other ways to get it"). Without it, it mixes into plain `criterion` with the criteria an option is judged by, and Check the drift could not ask for it by type. The alternatives fall short. `criterion · expected` already means "what a piece should leave you with" (goal-fix's first step), a narrower thing. `aim · revised` replaces the aim, but a purpose stands under the aim and outlives revisions. Phrasebook: "What it's really for" / "what it's for".
2. **New pairing `aim · chase`** (`chase` exists): "a side aim worth its own goal, noticed in passing". *Why:* Check the drift and Zoom out need to give an aim *in addition to* the current one. `aim · revised` means *instead of* it (goal-make step 7 already uses it that way, with "it can be a goal of its own"). The meaning matches `question · chase`: something worth going after. If Miguel prefers fewer pairings, `aim · revised` with "none or more" could serve, but then "replace" and "also" are not told apart.
3. **Existing qualifiers, new pairings to add to the phrasebook:** `option · kept` (a short list kept on purpose), `next step · this` (the one chosen now), `next step · kept` (left on purpose), `criterion · shared` (what both sides want), `question · kept` (now given by orientation and sensing too, not only goal-find).
4. **Proposed earlier, used here:** `criterion · required` (Whose is it?), `next step · waiting` (Wait well), `hypothesis · self` (What's in the way?). I support all three.
5. **Considered and not needed:**
   - `hypothesis · other`, for a guess about another person's feeling. Guess what they feel turns its guesses into `question`s within the same routine, so the type never has to travel.
   - Qualifiers on `feeling` (pull and push, dread and relief). Every sensing routine turns the feeling into another type within a step or two, and a qualified feeling would push the person to classify a feeling before naming it.
   - `data · log`. Plain `data` is enough.
6. **Dead ends closed by this section:** `feeling` gets five takers, `picture` gets a giver and a taker (Look around, Sort the pile), `data` gets a reader (Keep a few notes, within itself), `assumption` gets a new giver (What's in your hands?), and `question · crux` a new giver (Look under it, Turn a hunch into a guess).

---

## Doubts

1. **Keep a few notes runs over days.** Its first step is "each time you work on this", which spans sessions. The engine has no "come back after a few more" step, and the routine edges toward a habit tracker, which the rules exclude. Mitigations: words not scores, no count of days, and the person decides when "a handful" is enough. It also needs lifecycle answers: Home lists the goal as "noting", with an ending ("Enough notes" / Set aside). If that can't be made clean, drop it, and let Taste a few plus What pulls you cover the juncture.
2. **A spun-off `aim · chase` is not a sub-goal.** The invariant says every sub-goal's output feeds its parent. A side aim from Check the drift is read by the parent only to hand it to Start a goal, and the new goal feeds nothing above it. Does "handed to Start a goal" count as read? Lifecycle also applies: where is a not-yet-started chase listed, and how is it let go (CLAUDE.md rule 1)? Proposed answer: Home lists it as "an idea for a goal", with Start and Let go (Undo).
3. **Exploring against "short" and "every output read".** Look around, Many before one and Sort the pile produce many items, and some go unread by design (that is what wandering is). I made Pick what to take further the reader of all of them, and Follow a thread asks a limit, so exploring has an ending. But "how much is enough" is still the person's call, with no criterion from the app. Is that acceptable as Exploring's ending?
4. **"Never proposes content".** Twist it ("smaller, bigger, for someone else, the opposite") and See it from other sides ("a beginner, an expert, a critic") name generic angles. I read these as prompts, not content, like the shipped "Imagine it didn't work out". They are the nearest of these routines to suggesting, though.
5. **How does this sit? could read as "go with your gut".** It gives a `criterion`, never a `decision`, so the feeling becomes one thing that way-choose weighs. The wording of step 4 has to keep that clear.
6. **Guess what they feel** touches relationships closely. It guesses at another person's feelings, which can be presumptuous, so it ends in a question to ask rather than a conclusion. It is not therapy and should not read like it. Miguel may want it left out of the starter set.
7. **Overlap with checkpoints.** Pick it back up, Take stock and Choose what's next overlap checkpoints D, A and C. The refining report warns that prompts which always appear fatigue (§5). Proposed: the checkpoints stay app-offered and fading, and these routines are what a checkpoint *opens* when the person taps. Pick it back up should read checkpoint D's note, and should not fire on every return.
8. **Zoom out needs the parent's aim.** With matching by type, a sub-goal's `aim` and its parent's `aim` collide. I used `criterion · expected` (which goal-fix already gives at its first step) as the parent's stake in the part. For a sub-goal made otherwise, the engine may need to pass the parent's aim in. To confirm with the engine.
9. **Branching.** Look at what you're avoiding is a fan of none-or-more lists (unclear, too big, unpleasant, unwanted). That is within the no-branching rule, but the person answers four questions where one applies. Each is skippable, as the wizard rules say.
10. **Self-correction is coarse for feelings.** Under "same type at the same step", dread and excitement are both `feeling` and would get the same remembered routine. Making Name the feeling the single taker, with its "about what?" step routing onwards, keeps the remembering useful.
11. **Overlap with ThinkPad's Doubt and Reframe moves**, as the scenarios report §8.6 notes. Why do you want this?, Say it another way and Still the right goal? are close to Reframe. That alignment question is still open.
12. **Basis.** The two research reports cover inquiry and refining only. Five whys, SCAMPER, Six Hats, Designing Your Life, Focusing, Nonviolent Communication, circle of influence, satisficing, Drucker's question, bright spots and the KJ method are from general knowledge and were not checked in this session. The prompts are mine and untested.
