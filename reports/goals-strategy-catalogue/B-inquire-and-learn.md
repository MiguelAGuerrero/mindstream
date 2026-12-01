# Goals strategy catalogue, section B: Inquire and learn

**Date:** 2026-12-01. **Status:** proposals. Nothing here is decided or built.
**Modes:** Answering a question, Research, Experimenting and testing, Sensemaking and synthesis, Learning and practising a skill.
**Grounding:** `reports/goals-starters-research-inquiry.md` (cited as *inquiry report*), `reports/goals-starters-research-argument.md` (*argument report*), with `reports/goals-starters-research-refining.md` (*refining report*) for deliberate practice and the after-action review, and `reports/goals-strategy-library-scenarios.md` (*scenarios report*) for operation names. Where a method is marked *general knowledge*, it was not checked in this session or in any repo report, and should be checked before it goes into a "Grounded in" line.

**Conventions.** Signatures use only types from `src/goals/vocabulary.js`, with qualifiers from its list, plus the four proposed in §7 (`hypothesis · self`, `criterion · required`, `next step · waiting` from the scenarios report, and `baseline`, new here). "Inside" in a table means a value a strategy gives and reads itself, so it is not part of its signature. Step numbers for shipped skeletons are as shipped in `src/engine/libraryContent.ts`:
- *Find something out* (`goal-find`): 1 aim · 2 Find the real question · 3 Guess first · 4 `doubt · early` · 5 `question · sub` · 6 for each: Look into it · 7 Make them fit · 8 Say it plainly · 9 `question · revised` · 10 `question · chase` · 11 `question · kept` · 12 for each chase: Look into it · 13 Write it up · 14 What would you change?
- *Decide something* (`goal-decide`): 1 aim · 2 question · 3 Open up the options · 4 rank criteria · 5 for each: Try it on · 6 `counterpoint` · 7 `option · one-way` · 8 Find the weak spots · 9 Choose · 10 `question · crux` · 11 What would you change?
- *Make something* (`goal-make`): 1 aim · 2 Shape it · 3 `doubt · early` · 4 Get a rough one out · 5 Look at it fresh · 6 for each big counterpoint: Fix a part · 7 `aim · revised` · 8 Call it done · 9 What would you change?
- *Look into it* (`goal-look`): 1 `question · sub` · 2 for each: itself · 3 Find and read · 4 Put findings together.

---

## Modes covered

- **Answering a question.** One question of fact, how-to, why, whether or how much, answered well enough to go on. Ends in a `claim` with how sure, and, for how-to and whether questions, a `next step`; what is left unanswered becomes `question · kept`.
- **Research.** Many sources (documents, people, your own observation) put to one question over days or weeks, with a running sense of what is known and what is not. Ends in a `claim` (or `finding`s, when the research serves a piece), `counterpoint`s kept on purpose, and `question · kept`; often a `piece`.
- **Experimenting and testing.** A guess put to a test you set up, from a one-sitting try to a month-long self-experiment or a prototype in front of a person. Ends in an `experiment result` read against what you expected, giving a `finding`, a `hypothesis · revised` for the next try, or a `claim`.
- **Sensemaking and synthesis.** Turning a pile of findings, quotes, logs or results into what they say together: themes, patterns, the explanation that survives, and what it means for the aim. Ends in a `claim` (or `claim · reconciled`), `counterpoint`s kept, `question · open`, and a `next step` or `aim · revised` for the parent.
- **Learning and practising a skill.** Getting better at something you do: naming the bar, finding where you are, practising at the gap, getting feedback, reviewing, and judging readiness for a test. Ends in an `experiment result` (the latest level) set against `criterion · done` or `criterion · required`, a `claim` about readiness with how sure, and `strength · method` / `doubt · method` about how you practise.

---

## Personas

Each mode runs six people from different walks of life. Every table follows one person; **Feeds** names the step that reads the output. After each mode, *How they differ* says what changed between people at the same point.

### A. Answering a question

The parent is a one-question goal: *Look into it* run as its own goal, ending in **Settle on an answer** (new), or the same pair inside *Find something out* step 6.

**A1. Dana, renovating a terraced house (home).** "Can I take out the wall between the kitchen and the dining room?" (a whether question)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Before looking | "I think it's a stud wall, and the joists upstairs run the other way." | finding, hypothesis | **Check what you know** · question → finding, hypothesis, question · sub | `question · sub` → Look into it step 2; `hypothesis` → Settle on an answer |
| Smaller question | "Which way do the joists run? I can lift a floorboard." | question · sub | **Go and look** · question → finding, quote, question · open | `finding` → Put findings together (Look into it step 4) |
| What else could be true | "It might be carrying the bathroom above." | hypothesis | **Guess first** (shipped) · question → hypothesis, question · crux | `question · crux` ("a beam or a post inside it") → Settle on an answer step 2 |
| Is it enough? | "Leaning yes. But it's a wall in my house." | claim (leaning) | **Settle on an answer** · question, finding, hypothesis → claim, next step, question · kept | `next step` ("get an engineer to look") → **Ask someone** (shipped); `claim` → parent *Decide something* step 6 |

**A2. Sam, recreational runner with sore shins (physical).** "Is it OK to keep running on shin splints?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Before looking | "Everyone at the club says 'run through it if it's mild'." | quote | **Trace it back** · quote → source, finding, doubt | `source` → Read it; `doubt` ("a shoe shop's blog") → Put findings together |
| Where to look | "My physio; the health service page." | source | **Where to look** (shipped) → **Read it**, **Ask someone** | `finding` → Settle on an answer |
| The person | "She said pain under 3 out of 10 that's gone the next morning is fine." | finding | **Ask someone** (shipped) · source, question → finding | Settle on an answer step 1 |
| Is it enough? | "Pretty sure. It's my leg, so I'd want near certain." | claim | **Settle on an answer** | `next step` ("easy runs, check the next morning"); `question · kept` ("could it be a stress fracture?") → back to the physio |

**A3. Priya, first year as a freelancer (money).** "How much of each invoice should I put aside for tax?" (a how-much question)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| What number | "A percentage of every invoice." | question | **Work it out roughly** · question → claim, assumption · load-bearing | inside |
| The pieces | "Income for the year, less costs, times the rates." | question · sub (inside) | (step 2) | step 3 |
| Each guess | "About 40k in, 5k costs, 20% tax plus insurance." | (words, with a low and a high) | (step 3) | step 4 |
| What it comes to | "25 to 30%, leaning." | claim | (step 4) | Settle on an answer |
| Which guess matters most | "Whether I go over the higher band." | assumption · load-bearing | (step 5) | → Look into it as a question, or the parent's *Choose* |
| What to do | "Move 30% of each invoice to a separate account." | next step | **Settle on an answer** | the goal's own output |

**A4. Marco, father of a three-year-old (family).** "Why does she melt down at dinner every night?" (a why question)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Say what happens | "About six, starts when the plate arrives." | finding | **What would explain it?** · finding, counterpoint → hypothesis, question | inside |
| Explanations | "Tired, hungry for too long, new food, the TV going off." | hypothesis (four) | (step 3) | Which guess is it? or Go and look |
| See for yourself | "Write down for a week what happened just before." | question | **Count it** (over days; shipped, signature edit) · question, criterion → data, finding | `data` → Spot what repeats |
| What repeats | "Worst on nursery days." | finding, hypothesis | **Spot what repeats** · data → finding, hypothesis, doubt | `hypothesis` → Settle on an answer |
| The answer | "Mostly tiredness on nursery days (leaning)." | claim, next step | **Settle on an answer** | `next step` ("earlier dinner on nursery days") is itself a test → **Plan a fair test** |

**A5. Lena, hobby programmer (technical).** "How do I get my Raspberry Pi to run my script when it starts?" (a how-to question)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Before looking | "Cron has @reboot, or there's systemd." | finding | **Check what you know** | `question · sub` ("which is simpler?") → Look into it |
| Where | "The official docs, a forum thread." | source | **Find and read** (shipped) | `finding`, `doubt` |
| They disagree | "Forum says rc.local; docs say that's old." | finding, doubt | **Put findings together** (shipped) | `question · open` → Try it small |
| Do it | "Try @reboot on a test script." | hypothesis | **Try it small** (shipped) · hypothesis → experiment result, finding | `finding` → Settle on an answer |
| The answer | "@reboot with full paths. Near certain: it worked." | claim, next step | **Settle on an answer** | `next step` ("add it for the real script") |

**A6. Jo, songwriter (creative).** "What key is this song in?" (a fact you can check yourself)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Before looking | "It ends on G and sounds major." | hypothesis | **Check what you know** | Try it small |
| Check | "Play a G major scale over it." | hypothesis | **Try it small** (shipped) | `experiment result` ("F clashes, F sharp fits") |
| The answer | "G major (pretty sure)." | claim, next step | **Settle on an answer** | `next step` ("capo 2 to sing it in A") → parent *Make something* |

*How they differ.* The **kind of question picks the ending**: a how-to ends in a `next step` that was tried (Lena, Jo); a whether ends in a `claim` with how sure and a `question · crux` (Dana, Sam); a why ends in `hypothesis`es and often turns into an experiment (Marco); a how-much ends in a `claim` with its `assumption · load-bearing` (Priya). The **stakes set the bar for "sure enough"**: Sam and Dana want an expert source because being wrong costs a body or a house; Jo can settle by playing. **Where the fastest answer lives** differs: in your own head (Check what you know), in a person (Sam), in a try (Jo, Lena), or in a week of watching (Marco). None of these needs a different skeleton; they need different strategies at the same few junctures, and the *Settle on an answer* step that asks "sure enough for what you'll do with it?".

### B. Research

The parent is *Find something out*, or a research goal inside *Make something* or *Decide something*.

**B1. Aisha, residents' group (civic).** "Is the Elm Road crossing dangerous enough for the council to act?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Before starting | "The council acts on recorded casualties plus a residents' survey." | criterion · required | **Decide what's enough** · aim, question → criterion · done, criterion · limit, question | `criterion · done` → Take stock step 3; `criterion · limit` → goal-find step 10 |
| A claim going round | "Neighbours say 'three accidents last year'." | quote | **Trace it back** · quote → source, finding, doubt | `source` (police collision data) → Read it; `finding` ("two recorded") → Make them fit (step 7) |
| Nothing written | "Nobody counts near-misses." | question | **Count it** (with a rule: "a car doesn't stop for someone waiting at the kerb") | `data` → Spot what repeats |
| Three weeks in | "Records, a tally, 30 stories. I've lost the thread." | finding, question · open | **Take stock** · question, finding, question · open, criterion · done → claim, question · chase, question · kept, doubt | `question · chase` → goal-find step 12; `question · kept` → Write it up |
| End | — | claim | **Say it plainly** → **Write it up** (shipped) | `piece`: the letter to the council |

**B2. Tom, thinking of a coding bootcamp (career/money).** "Do bootcamps actually get people like me jobs?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Before starting | "Enough to decide whether to spend £8k. Three independent sources on people like me." | criterion · done | **Decide what's enough** | Take stock |
| A claim | "Their site: '94% hired within six months'." | quote | **Trace it back** | `finding` ("only counts graduates who were job-hunting"); `doubt` ("published by the bootcamp") |
| People | "Former students on LinkedIn." | source | **Ask someone** (shipped; past events, not opinions) | `finding` → Make them fit |
| Disagreement | "Report says 94%, people I asked say about half." | finding, counterpoint | **Make them fit** (shipped) | `claim · reconciled` ("high for people who already had a degree") → Say it plainly |
| End | — | claim | **Settle on an answer** | parent *Decide something* step 5 (what an option is like) |

**B3. Ruth, parent of a child just diagnosed with ADHD (health/family).** "What helps an eight-year-old with ADHD at school?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Too many questions | "Medication? Diet? Classroom changes? Is it for life?" | question | **Find the real question** (shipped) | `question` ("what helps at school that we can start this term") → Guess first |
| Before looking | "Routine and movement breaks help; diet doesn't." | hypothesis | **Guess first** (shipped) | Weigh the explanations (later) |
| Reading | "Forums, a review paper, a paediatrician's leaflet." | source | **Find and read** (shipped) | `finding`, `doubt` |
| Weeks later | "I've read twenty things and I'm overwhelmed." | finding, question · open (and a feeling, for the *feel and doubt* section's strategy) | **Take stock** | `claim`s with how sure; `question · chase` ("what the school can actually offer") |
| A person | "The school's special needs coordinator." | source | **Ask someone** | `finding` → Put findings together |
| End | — | claim | **So what?** · claim, aim → next step, aim · revised, question · revised | `next step` ("meeting with the class teacher") |

**B4. Inês, novelist (creative).** "What was daily life like in a Lisbon tram depot in 1925?" (research serving a piece)

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Before starting | "Enough for three scenes to feel right. Two weekends." | criterion · done, criterion · limit | **Decide what's enough** | Take stock |
| Where | "A photo archive, a driver's memoir, the tram museum." | source | **Where to look** (shipped) | Read it |
| Reading | "'We ate salt cod from tins at the depot window.'" | quote | **Read it** (shipped) | Sort into piles |
| Sixty notes | "No shape to any of it." | finding, quote | **Sort into piles** · finding, quote → finding, counterpoint, question · open | `finding`s (themes) → parent *Make something*, Get a rough one out (signature edit, §Lateral links) |
| Enough? | "I have the smells and the shifts, not the food." | question · open | **Take stock** | `question · kept` ("I'll invent the food, and say so in the author's note") |

**B5. Grace, family historian (home/family).** "Was great-grandfather born in 1881 or 1883?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Two records | "Census says 1881; gravestone says 1883." | finding, counterpoint | **Make them fit** (shipped) | `question · open` → Look into it |
| A third agrees | "An online tree says 1881 too." | quote | **Trace it back** | `doubt` ("the tree copied the census: not independent") |
| The original | "The parish baptism register." | source | **Where to look** → **Read it** | `finding` ("baptised March 1882") |
| Weigh | "Census ages were rounded; the stone was cut by his children years later." | hypothesis, finding | **Weigh the explanations** · hypothesis, finding, evidence → claim, doubt, question · crux | `claim` ("born late 1881, leaning") → Say it plainly |
| End | — | claim | **Write it up** (shipped) | `piece`: the note on the family tree |

**B6. Kenji, developer in a small team (technical).** "Is Postgres fast enough for our event log, or do we need something else?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| A claim | "A blog says Postgres falls over past ten million rows." | quote | **Trace it back** | `doubt` ("2014, old version, written by a competitor") |
| Before starting | "Enough if inserts stay quick at three times our load." | criterion · done | **Decide what's enough** | Settle on an answer |
| Nothing fits | "No published test matches our load." | question | crosses into Experimenting: **Plan a fair test** | `experiment result` → Learn from a try |
| End | — | claim | **Settle on an answer** | parent *Decide something* step 9 (Choose) |

*How they differ.* **What the research is for** sets what "enough" is and what it ends in: a case for someone else (Aisha, a `piece` and a `criterion · required` they set), a decision (Tom, Kenji: a `claim` handed to *Choose*), a piece of making (Inês: themed `finding`s, no claim at all), or a fact for its own sake (Grace). **Where the knowledge is** differs: records and counts (Aisha), people (Tom), papers and professionals (Ruth), archives (Inês, Grace), or nowhere yet, so you test it (Kenji). **Secondhand claims** came up in five of six: every one had a number or a phrase "everyone says", so *Trace it back* is not niche. **Losing the thread** (Aisha, Ruth, Inês) happens only in long research, which is why *Take stock* is a separate strategy from *Put findings together*.

### C. Experimenting and testing

The parent is usually *Find something out* (a guess to check) or *Make something* (a fix to test), or a why-question from mode A.

**C1. Nadia, gets migraines (health).** "Does cutting aged cheese reduce my migraines?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Guess | "Aged cheese sets them off." | hypothesis | **Guess first** (shipped) | Plan a fair test |
| Set it up | "Change: no aged cheese. Watch: migraine days. Normal: about four a month." | hypothesis | **Plan a fair test** · hypothesis → criterion, data · baseline, question · crux, next step · waiting | `criterion` → Count it; `data · baseline` → Learn from a try |
| Wrong if | "Three or more in the month means it isn't the cheese." | question · crux | (step 4) | Learn from a try step 1 |
| Meanwhile | "Four weeks." | next step · waiting | (the goal rests; see Doubts) | Home |
| The log | "Each migraine, and what I ate the day before." | data | **Count it** (over days) | Learn from a try |
| Result | "Two migraines, one after red wine." | experiment result | **Learn from a try** · experiment result, data, hypothesis, question · crux → finding, doubt, hypothesis · revised, next step | `hypothesis · revised` ("wine") → Plan a fair test again; `doubt` ("one month; could be chance") → Settle a doubt |

**C2. Olu, home baker (home).** "Why won't my sourdough rise?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Explanations | "Weak starter, cold kitchen, old flour." | hypothesis (three) | **What would explain it?** · finding, counterpoint → hypothesis, question | Which guess is it? |
| Tell them apart | "Two loaves from one dough: one in the oven with the light on." | hypothesis | **Which guess is it?** · hypothesis, finding → hypothesis, experiment result, claim | calls Try it small |
| Result | "The warm one rose." | experiment result | **Try it small** (shipped) | crosses off "only the starter" and "old flour" |
| End | "It's the cold kitchen (pretty sure)." | claim | (step 7) | parent *Make something*: Fix a part |

**C3. Bea, sells mugs online (money).** "Would lifestyle photos sell better than white-background ones?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Set it up | "I can't split traffic; I'll swap photos for two weeks each." | hypothesis | **Plan a fair test** | `criterion` ("favourites per hundred views"), `data · baseline` (last fortnight) |
| Cheaper first | "Mock up three photos on the kitchen table." | hypothesis | **Make a stand-in** · question, hypothesis → draft, next step | `draft` → Watch someone try it |
| Show people | "Five friends pick which listing they'd buy from." | draft | **Watch someone try it** · draft, question → experiment result, quote, strength, counterpoint | `experiment result` → Learn from a try |
| Read it | "Favourites up a bit, but it's December." | experiment result | **Learn from a try** | `doubt` ("Christmas") → Settle a doubt |

**C4. Arjun, building a meal-planning app (technical).** "Will people get through my sign-up screens?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Stand-in | "Paper screens. I'll play the computer." | draft | **Make a stand-in** | Watch someone try it |
| Watch | "Three of five skipped the diet screen, then went looking for it." | experiment result, quote | **Watch someone try it** | `counterpoint` → parent *Make something* step 6 (Fix a part); `strength` → Fix a part |
| Read it | "Skipping is fine; getting back to it isn't." | finding | **Learn from a try** | `next step` |

**C5. Mia and her partner (relationships).** "Would keeping phones out of the bedroom mean we talk more?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Set it up together | "We each say, before, what would count." | hypothesis, question · crux | **Plan a fair test** (its "who else is in this?" step) | Learn from a try |
| What to watch | "How close we felt, one word each, each night." | criterion | (a feeling used as the measure) | Count it |
| Meanwhile | "Two weeks." | next step · waiting | rest | Home |
| Result | "Talked more the first week; slipped in the second." | experiment result | **Learn from a try** | `doubt` ("it was new") → Settle a doubt |
| The doubt | "Is it just novelty?" | doubt | **Settle a doubt** (proposed earlier) · doubt → finding, experiment result, doubt · kept, question | `doubt · kept` → Say it plainly |

**C6. Walter, retired gardener (home).** "Do tomatoes do better against the south wall or in the bed?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Set it up | "Same variety, three plants each place, same watering." | hypothesis | **Plan a fair test** | `criterion` ("weight picked each Sunday") |
| Meanwhile | "Till August." | next step · waiting | rest | Home |
| Result | "Wall gave more, earlier; one bed plant got blight." | experiment result | **Learn from a try** | `doubt` ("blight") ; `hypothesis · revised` |
| Next year | "All by the wall, one in the bed as a check." | next step | (step 5) | next season's goal |

*How they differ.* **How long the try takes** splits the mode in two: one sitting (Olu, Jo in A6, Lena) uses *Try it small*; days to months (Nadia, Mia, Walter, Bea) needs the plan, the log and the reading split apart, with a wait between. **What is measured** ranges from a count (Nadia, Bea) to a feeling in a word (Mia): the strategy must accept a word as a measure, as long as it is written the same way each time. **Who else is in it**: Mia's partner has to agree the pass mark in advance, or the result will be argued afterwards (the argument report's adversarial collaboration, §5). **Whether you can repeat it**: Olu can bake again tomorrow, Walter gets one season a year, so his `doubt` is kept rather than settled. **Testing a thing on people** (Bea, Arjun) is a different move from testing a cause (Nadia, Olu): it needs a stand-in and someone to watch.

### D. Sensemaking and synthesis

The parent is wherever findings pile up: *Find something out* step 7, *Look into it* step 4, or a Decide goal's step 6.

**D1. Femi, starting a dog-walking business (career/money).** Eight interviews with neighbours.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Forty notes | "Quotes, things they did, things they said they'd pay." | finding, quote | **Sort into piles** · finding, quote → finding, counterpoint, question · open | `finding` → So what? |
| Piles named | "They need lunchtime walks." "They're nervous handing over keys." "Price wasn't raised." | finding | (step 3) | So what? |
| Fits nowhere | "One wants cat visits." | counterpoint | (step 4, kept) | later *Open up the options* |
| What it means | "Trust matters more than price." | claim | **So what?** · claim, aim → next step, aim · revised, question · revised | `next step` ("offer a meet-and-greet first") → parent *Make something* |

**D2. Hannah, keeping a symptom diary (health).** Six weeks of meals and bloating.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The diary | "Six weeks, every meal, a score." | data | **Spot what repeats** · data, experiment result → finding, hypothesis, doubt | `hypothesis` → What would explain it? |
| Repeats | "Bad after lunches at work." | finding | (step 2) | |
| Exception | "Not on Fridays, though." | finding | (step 4: when it didn't happen) | |
| Explanations | "Canteen bread; work stress; Fridays I work at home." | hypothesis | **What would explain it?** | Weigh the explanations |
| Weigh | "Same bread at home: fine." | hypothesis, finding | **Weigh the explanations** | `claim` ("stress, leaning"); `question · crux` → **Plan a fair test** |

**D3. Leo, after the same argument again (relationships).** "Why do we keep fighting about the same thing?"

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The last five | "Each one, what it was about, what time." | finding | **Draw the connections** · finding, claim → drawing, finding, question · open | inside |
| Arrows | "Late home → I go quiet → she asks what's wrong → I snap." | drawing | (step 2) | step 3 |
| Loop | "My going quiet is what starts it." | finding | (step 5) | So what? |
| Unsure | "Is it tiredness, or something bigger?" | question · open | (step 4) | Look into it, or kept |
| What it means | "Talk on the drive home, not at ten at night." | next step | **So what?** | parent; possibly *Prepare a conversation* (another section) |

**D4. Rosa, residents' association (civic).** A survey of 120 neighbours on the park: a dog area or a play area.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The numbers | "Split almost exactly in half." | finding, counterpoint | **Make them fit** (shipped) | `claim · reconciled` ("both, if fenced and split by time of day"), or keep both |
| 200 comments | — | quote | **Sort into piles** | `counterpoint` ("older people mention safety at dusk, not dogs") |
| Keep both | "It's genuinely split. Say so." | counterpoint | Make them fit step 5 | **Write it up** (shipped) |

**D5. Kai, musician (creative).** Ten listeners on a demo.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| Feedback | "Three love the bridge, four say it drags." | finding, counterpoint | **Make them fit** (shipped) | `claim · reconciled` ("drags for casual listeners, not for players") |
| What everyone said | "Everyone mentions the hook." | finding | **Sort into piles** | So what? |
| Against the aim | "Who's it for? Casual listeners." | claim, aim | **So what?** | `next step` ("cut the bridge to eight bars") → parent *Make something* step 6 (Fix a part) |

**D6. Sven, runs a web service (technical).** Intermittent errors.

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The log | "Errors on the hour and half hour, some hours." | data | **Spot what repeats** | `hypothesis` |
| Explanations | "Backup job; certificate renewal; the load balancer's health check." | hypothesis | **What would explain it?** | Weigh |
| Weigh | "Backups only run weekdays; errors on weekends too." | hypothesis, finding | **Weigh the explanations** | `claim` ("health check timeout, leaning"); `question · crux` |
| How it connects | "Balancer, app pool, scheduled jobs." | drawing | **Draw the connections** | `question · open` |
| Test | — | hypothesis | → **Which guess is it?** (mode C) | `claim` |

*How they differ.* **The shape of the material picks the strategy**: many loose qualitative notes (Femi, Rosa's comments) → piles; a log in time order (Hannah, Sven) → what repeats; rival explanations already named (Hannah, Sven, Grace in B5) → weigh; a process with causes and loops (Leo, Sven) → draw it; sources that disagree (Rosa, Kai) → make them fit. **Whether disagreement is the answer**: for Rosa it is (a split neighbourhood is the finding); for Kai it is a sign of two audiences. **Whether the person is part of what they are making sense of** (Leo): claims about another person's reasons stay at "a hunch" unless asked, so the strategy's sureness step matters most there. **What it ends in** is almost always a `next step` for the parent, reached through *So what?*; sensemaking that stops at a `finding` leaves the parent with nothing to do.

### E. Learning and practising a skill

The parent is usually *Make something* (where the "piece" is a performance) or a goal whose aim is a skill; see Doubts on whether this needs its own skeleton.

**E1. Yuki, learning Japanese for a language exam (learning).**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The bar | "Pass the exam: 300 kanji, about 1500 words, listening." | criterion · required | **Name what good looks like** · aim → criterion · done, criterion, source | `criterion` (the parts) → Practise it |
| Where am I | "Do a past paper." | hypothesis · self | **Can I do it?** (proposed earlier) · aim → experiment result · baseline, counterpoint · big, strength | `counterpoint · big` → Practise it |
| Forgetting | "Kanji I learned last week are gone." | question (each kanji as a prompt) | **Test yourself** · question, counterpoint · small, strength → experiment result, counterpoint · small, strength, next step | `counterpoint · small` carried to the next round |
| Ready? | "The exam is in December." | criterion · required, experiment result | **Am I ready?** · criterion · required, experiment result → claim, counterpoint, next step | `next step` → Practise it on listening |

**E2. Ade, adult learning front crawl (physical).**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The bar | "A coach's video: long glide, breathing both sides." | source, criterion | **Name what good looks like** | Get feedback |
| Where am I | "25 metres, gasping, 32 strokes." | experiment result · baseline | **Can I do it?** | Practise it |
| Can't see myself | "No idea what my legs do." | experiment result | **Get feedback** · draft, experiment result, criterion → strength, counterpoint · big, counterpoint · small | `counterpoint · big` ("head lifts to breathe") → Practise it |
| Practise | "Breathing drill holding a float." | counterpoint · big | **Practise it** (proposed earlier), with **Make it smaller** | `experiment result` |
| Stuck | "Still 28 strokes after a month." | experiment result | **Change the practice** · experiment result, counterpoint → hypothesis, next step, doubt · method | `doubt · method` → What would you change? |

**E3. Clara, learning to draw faces (creative).**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The bar | "Artists I love draw loose and quick." | source | **Name what good looks like** | Copy then vary |
| Copy | "Copy one of Sargent's charcoal heads." | source | **Copy then vary** · source → draft, finding, strength | `finding` ("I put eyes too high") → Practise it |
| Practise | "Twenty quick heads, eyes halfway down." | counterpoint · big | **Practise it** | `strength` |
| Others' eyes | "Post three to a drawing group." | draft | **Get feedback** | `counterpoint · small` |

**E4. Ravi, preparing for coding interviews (career/technical).**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The bar | "Solve a medium problem in 40 minutes, talking it through." | criterion · required | **Name what good looks like** | Am I ready? |
| Where am I | "Solved one, but in 70 minutes, silent." | experiment result · baseline | **Can I do it?** | `counterpoint · big` ("graphs"; "talking while thinking") |
| Practise | "Graph problems, one pattern a session." | counterpoint · big | **Practise it**, **Make it smaller** | `experiment result` |
| Recall | "Which pattern fits which problem." | question | **Test yourself** | `counterpoint · small` |
| Ready? | "A mock with a friend." | experiment result | **Am I ready?** | `claim` ("leaning"); `next step` |

**E5. Pat, wanting to be a calmer parent (family; a soft skill).**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The bar | "Not shouting when he won't put his shoes on." | criterion · done | **Name what good looks like** (a situation, not a score) | Practise it |
| Where am I | "Most mornings I shout." | experiment result · baseline | **Can I do it?** (watch one morning, don't change anything) | Practise it |
| Practise | "Pause, crouch down, one sentence." | counterpoint · big | **Practise it** (each round is a real morning, not a session) | `experiment result` |
| Feedback | "Ask my partner what they saw this week." | experiment result | **Get feedback** (through Ask someone) | `strength`, `counterpoint · small` |

**E6. Joe, learning to drive (civic).**

| Where | They say | As a type | Strategy (takes → gives) | Feeds |
|---|---|---|---|---|
| The bar | "The test's marking sheet." | criterion · required | **Name what good looks like** (copy it exactly) | Am I ready? |
| Ready? | "A mock test with my instructor, on a route I don't know." | experiment result | **Am I ready?** | `counterpoint` ("roundabouts"); `claim` ("not yet, leaning") |
| Practise | "Roundabouts, three a lesson." | counterpoint · big | **Practise it** | Am I ready? again |

*How they differ.* **Who sets the bar**: an exam or examiner (Yuki, Ravi, Joe: `criterion · required`, copied exactly, readiness matters) or the person (Clara, Pat: `criterion · done`, which they can move). **What kind of skill**: recall (Yuki's kanji, Ravi's patterns) is helped most by testing yourself; a body skill (Ade, Joe) by feedback from outside, because you cannot see yourself; a taste skill (Clara) by copying models; a life skill (Pat) by rounds that are real situations, where the feedback comes from someone affected. **Whether there's a date**: Yuki, Ravi and Joe have one, so *Am I ready?* is the juncture; Pat never will. **Plateaus** came up for the body skill (Ade); the scenarios report's *Practise it* has no step for it.

---

## Strategy catalogue

Status: `shipped:<id>`, `proposed-earlier` (scenarios report or starter library, not shipped), or `new`. Basis: *inquiry*, *argument*, *refining*, *scenarios* for repo reports; *general knowledge* otherwise (not verified in this session). Shipped rows are listed where they are the strategy a mode uses; their steps are as shipped.

| Name | Mode | Cue (what the person says) | Takes | Gives | Steps | Calls | Basis | Status |
|---|---|---|---|---|---|---|---|---|
| **Check what you know** | Answering | "I sort of know this already." "Before I google it…" | question | finding, hypothesis, question · sub | 1) Before you look anything up: what do you already know about {question}? 2) Where did you learn each bit, and how sure are you? Write the shaky ones as guesses. 3) What's the part you don't know? List it, or leave it empty if you know enough. 4) Have you answered something like this before? What did you do then? | — | Pólya's "What is the unknown? What are the data? Do you know a related problem?" (inquiry §2); know-want-learn charts (general knowledge) | new |
| **Work it out roughly** | Answering | "How much / how many / will it fit?" | question | claim, assumption · load-bearing | 1) What number would answer {question}, and in what units? 2) What smaller numbers make it up: what times what? 3) For each: your best guess, plus too low and too high. 4) Put them together. What does it come to, and how sure are you? 5) Which guess would change the answer most if it were off? | — | Fermi estimation (general knowledge); Pólya decomposition (inquiry §2) | new |
| **Settle on an answer** | Answering | "Is that the answer?" "Is this enough to go on?" | question, finding, hypothesis | claim, next step, question · kept | 1) In one sentence, what's your answer to {question}? 2) How sure: a hunch, leaning, pretty sure, near certain? Is that sure enough for what you'll do with it? 3) Did it come from two places that don't copy each other? List what you'd still check, or leave it empty. 4) For each: Look into it. 5) What will you do with the answer? (empty if it was just to know) 6) What's still unanswered that you'll live with? | goal-look | Corroboration and lateral reading (inquiry §5); the 70% rule and reversible choices (argument §6); good-enough stopping, Simon's satisficing (general knowledge) | new |
| **Look into it** | Answering, Research | "I need to find this out." | question | finding, counterpoint, question · open | as shipped | goal-look, way-find-read, way-together | inquiry §2, §8 | shipped:goal-look |
| **Find the real question** | Answering, Research | "I don't even know what to ask." | aim | question | as shipped | — | QFT; Booth et al. (inquiry §1) | shipped:way-question |
| **Guess first** | Answering, Research, Experimenting | "I think it's probably…" | question | hypothesis, question · crux | as shipped | — | preregistration; strong inference (inquiry §3) | shipped:way-guess |
| **Break it down** | Research | "It's too big to look up in one go." | question | question · sub | 1) What exactly are you trying to find out, and what do you know already? 2) Could one look or one person answer it? Then don't split it. 3) What smaller questions come first? 4) Do any overlap? Is anything missing? 5) Have you answered something like it before? | — | Pólya; issue trees (inquiry §2). Shipped only as a step inside Look into it | proposed-earlier |
| **Decide what's enough** | Research | "This could go on forever." | aim, question | criterion · done, criterion · limit, question | 1) Who will use what you find, and for what? 2) What would you need in hand to stop: a number, three sources that agree, an answer you'd bet on? 3) How much time and effort will you give it, in words? 4) What's out of bounds: places, years, kinds of source you won't chase? 5) Say {question} again, inside those bounds. | — | Topic → question → significance (inquiry §1); scoping (inquiry §1); saturation in qualitative research (general knowledge) | new |
| **Where to look** | Research | "Where would I even find that?" | question | source | as shipped | — | inquiry §4 | shipped:way-where |
| **Read it** | Research | "I've found an article." | source | finding, doubt (proposed: also source) | as shipped | — | lateral reading, SIFT (inquiry §5) | shipped:way-read |
| **Ask someone** | Research, Answering | "She'd know." | source, question | finding (proposed: also quote, source) | as shipped | — | The Mom Test (inquiry §4) | shipped:way-ask |
| **Trace it back** | Research, Answering | "Everyone says…" "I read that 80%…" | quote | source, finding, doubt | 1) The exact words you heard or read, and where. 2) Who said it before them? Follow it back, a step at a time, until you reach whoever first saw, counted or measured it. 3) Does the original say the same thing, or did it change on the way? 4) Who made the original, and what did they stand to gain? 5) Is there better coverage of the same thing? | way-read | SIFT's "trace claims, quotes and media to the original" and "find better coverage"; lateral reading (inquiry §5) | new |
| **Go and look** | Research, Answering | "Nobody's written about this; I'd have to see it." | question | finding, quote, question · open | 1) Where and when could you see {question} happening for yourself? 2) Before you go: what do you expect to see? 3) Watch, and write what happens as it happens, without explaining it. Exact words people say go in as quotes. 4) What happened that you didn't expect? 5) What do you want to know now that you didn't before? | — | "Could you look for yourself?" (inquiry §4); describe before interpreting in field notes (general knowledge) | new |
| **Count it** | Research, Experimenting | "How often does it actually happen?" | question (proposed: also criterion) | data, finding | as shipped; variant "over days": step 5 becomes "Each time it happens, add a line. Come back when you've got the number you decided on." | — | codebooks, sampling bias (inquiry §6) | shipped:way-count |
| **Take stock** | Research | "I've been at this for weeks and lost the thread." | question, finding, question · open, criterion · done | claim, question · chase, question · kept, doubt | 1) What do you now know about {question} that you didn't at the start? One line each, with how sure. 2) What do you still not know? 3) Does what you have meet what you said would be enough? 4) Of what you don't know, which would change your answer if you found out? Those you chase. 5) The rest: leave open, and say so. 6) Which of your sources are you least sure of? | — | Evidence and agreement ratings (IPCC, argument §1); ACH's "what if this evidence is wrong" (inquiry §8); value of information (general knowledge) | new |
| **Put findings together** | Sensemaking | "I've got a few answers; what do they say?" | finding, doubt (proposed: also data, experiment result) | finding, counterpoint, question · open | as shipped | — | synthesis matrix; diagnosticity (inquiry §8) | shipped:way-together |
| **Make them fit** | Sensemaking | "These two say opposite things." | finding, counterpoint, hypothesis | claim · reconciled, counterpoint, question · open | as shipped | — | Pluye's four ways; moderators (argument §5) | shipped:way-fit |
| **Say it plainly** | Sensemaking, Research | "So what's the answer?" | finding, claim · reconciled, hypothesis, doubt · early (proposed: also evidence) | claim, question · crux | as shipped | — | Toulmin; calibrated confidence (argument §1) | shipped:way-plain |
| **Sort into piles** | Sensemaking | "I've got forty notes and no shape." | finding, quote | finding, counterpoint, question · open | 1) Put each thing on its own: one note per finding or quote. 2) Put ones that seem to belong together in piles. Don't name the piles yet. 3) Name each pile with a sentence that says something ("people walk dogs before work"), not a topic ("timing"). 4) What fits nowhere? Keep it. 5) Is the biggest pile the most important, or just the most common? 6) What would you ask now? | — | Affinity diagrams (Kawakita's KJ method) and thematic analysis (Braun and Clarke) (general knowledge); organise by theme, not by source (inquiry §8) | new |
| **Spot what repeats** | Sensemaking, Experimenting | "I've kept a log; is there a pattern?" | data, experiment result | finding, hypothesis, doubt | 1) Lay out what you recorded, in order. 2) What happens again and again? 3) What tends to come just before it? 4) When didn't it happen, though you'd have expected it to? 5) How many times is that, really? Could it be chance, or how you wrote it down? | — | "Analyse positive exceptions" (Wedell-Wedellsborg, inquiry §1); observer drift (inquiry §6) | new |
| **What would explain it?** | Sensemaking, Answering | "Why does this keep happening?" "That's odd." | finding, counterpoint | hypothesis, question | 1) Say what happened, plainly, without the why yet. 2) What did you expect instead? 3) List every explanation you can think of, dull ones too: chance, how it was measured, something else that changed. 4) For the one you like best: and why would that be? Ask "why" once or twice more. 5) For each explanation: what else would you see if it were true, that you haven't checked? | — | Rival hypotheses (Platt, inquiry §3); surprise as the cue to reflect (Schön, refining §2); five whys and abduction (general knowledge; step 3 guards against five whys' single chain) | new |
| **Weigh the explanations** | Sensemaking | "It could be any of these three." | hypothesis, finding, evidence | claim, doubt, question · crux | 1) Put the explanations still standing side by side. 2) For each finding: which explanations does it fit, and which does it go against? 3) Set aside the findings that fit all of them: they can't help you choose. 4) Which explanation has the least against it? Say it, with how sure. 5) If your strongest finding were wrong, would that change? 6) What would you watch for that would tell you you're wrong? | — | Analysis of Competing Hypotheses, diagnosticity, sensitivity check (inquiry §8; argument §2) | new |
| **Draw the connections** | Sensemaking | "It's all tangled up; what leads to what?" | finding, claim | drawing, finding, question · open | 1) Write each thing you know as a short label. 2) Draw arrows: what leads to what? Label each arrow, and add a link to the drawing. 3) Where do the arrows go round in a circle? 4) Which arrow are you least sure of? 5) What does the picture show you that the list didn't? | way-sketch (optional) | Concept maps (Novak) and causal loop diagrams (general knowledge) | new |
| **So what?** | Sensemaking | "OK, I know this now. What does it mean for me?" | claim, aim | next step, aim · revised, question · revised | 1) Here's what you set out to do, and what you now say is true. 2) What does it change about {aim}? 3) What will you do differently because of it? 4) Does it change what you're after? Write the new aim, or leave it empty. 5) Does it change what you should ask next? Write it, or leave it empty. | — | "What? So what? Now what?" (Rolfe and colleagues; general knowledge); "in order to help my reader understand" (inquiry §1); double-loop learning (starter library, Still the right goal?) | new |
| **Try it small** | Experimenting | "I could just try it." | hypothesis | experiment result, finding | as shipped | — | riskiest assumption; test card (inquiry §7) | shipped:way-try |
| **Plan a fair test** | Experimenting | "I want to know if it's really the X." (over days or weeks) | hypothesis | criterion, data · baseline, question · crux, next step · waiting | 1) What one thing will you change? Everything else stays as it is. 2) What will you watch, and how will you write it down the same way each time? A word for a feeling is fine. 3) What's normal now? Write what you know, or note it for a while first. 4) Before you start: what result would mean you were wrong? 5) Who else is in this, and have they agreed to steps 2 and 4? 6) How long will you run it, in words? | — | Pass mark set in advance (test card, inquiry §7); preregistration (inquiry §3); agreeing the test in advance (adversarial collaboration, argument §5); baseline-then-change single-person trials (general knowledge) | new |
| **Learn from a try** | Experimenting, Learning | "I tried it. Now what?" | experiment result, data, hypothesis, question · crux | finding, doubt, hypothesis · revised, next step | 1) Here's what you expected, and what would have meant you were wrong. What actually happened? 2) Is the difference bigger than it usually varies? Could it be chance? 3) Did anything else change at the same time? 4) What does it change about what you believed? 5) Is there a next try? What would you test? | — | After-action review (refining §2.1); learning card (inquiry §7); read back the expectation (refining §2.8) | proposed-earlier |
| **Which guess is it?** | Experimenting | "It could be the flour, the heat or the starter." | hypothesis, finding | hypothesis, experiment result, claim | 1) The guesses still standing. 2) What test would come out differently depending on which is right? Pick the one that would cross off the most. 3) Before you run it: which result crosses off which guess? 4) Try it small with it. 5) Cross off the ones it ruled out. 6) Still more than one, and worth another round? List one round, or leave it empty. 7) For each: Which guess is it? (carrying what's left). 8) Say what's left, with how sure. | way-try, itself | Strong inference (Platt, inquiry §3, §7); ACH (inquiry §8); halving the search when debugging (general knowledge) | new |
| **Make a stand-in** | Experimenting | "I don't want to build the whole thing to find out." | question, hypothesis | draft, next step | 1) What do you need to learn from it? One question. 2) What's the least you could make that answers it: paper, a fake, a mock-up, one sample? Leave out everything else. 3) Make it, rough on purpose, and add a link or photo. 4) Who or what will you try it on, and when, in words? | — | Riskiest assumption test (inquiry §7); prototypes as questions, paper prototypes (Houde and Hill; general knowledge) | new |
| **Watch someone try it** | Experimenting | "Will people actually get it?" | draft, question | experiment result, quote, strength, counterpoint | 1) What will you ask them to do? Say it without hinting how. 2) Before: where do you expect them to get stuck? 3) Watch. Don't help or explain. Note where they pause, go wrong, or say something. 4) Afterwards, ask what they did and why, not whether they liked it. 5) Where did it work for them? 6) Where did it let them down? | — | Past behaviour over opinions (The Mom Test, inquiry §4); usability testing with think-aloud (general knowledge) | new |
| **Settle a doubt** | Experimenting | "But what if it was just chance?" | doubt | finding, experiment result, doubt · kept, question | 1) What would show it's right or wrong? 2) What's the cheapest way to check? 3) Check it (Try it small or Ask someone), or keep it and say so. | way-try, way-ask | scenarios §4 | proposed-earlier |
| **Name what good looks like** | Learning | "I want to get good at this, but what's good?" | aim | criterion · done, criterion, source | 1) Who does this well that you could watch, read or listen to? 2) Watch one closely. What exactly do they do that you can't yet? One line each. 3) Which of those matter most for what you want it for? 4) How would you know you'd got there: something you could do on a given day that someone could see? 5) Is that bar yours, or set by someone else? If theirs, copy it exactly. | — | Deliberate practice needs a well-defined goal (Ericsson et al., refining §2.8); breaking a skill into parts (general knowledge) | new |
| **Can I do it?** | Learning, Experimenting | "Where am I, really?" "Could I even do this?" | aim | experiment result · baseline, counterpoint · big, strength | 1) Guess how you'd do now. 2) The smallest real test: do it, once, without preparing. 3) Where did it fall short? 4) What went better than you expected? | way-guess, way-try | scenarios §4; expected against actual (refining §2.8) | proposed-earlier (gives changed: `hypothesis · self` stays inside) |
| **Practise it** | Learning | "I know what's weak; now to fix it." | aim, counterpoint · big, criterion · done | experiment result, strength, counterpoint · small | 1) For each gap, in order, carrying your latest result: 2) What's the one thing this round is for? 3) Make it just hard enough that you fail some of the time. 4) Do the round, then check: what happened, against what you expected? 5) What improved, what's left? | Make it smaller, Learn from a try, itself | Deliberate practice (refining §2.8); scenarios §4 | proposed-earlier |
| **Make it smaller** | Learning | "It's too big for one go." | counterpoint · big (also next step, question) | the same type, smaller | as in scenarios §4 | itself | scenarios §4 | proposed-earlier |
| **Test yourself** | Learning | "I've read it three times and still can't remember it." | question, counterpoint · small, strength | experiment result, counterpoint · small, strength, next step | 1) Without looking, answer or do each one, starting with last time's misses. 2) Now check. How many did you get? 3) Which came easily? (see these later) 4) Which did you miss or get slowly? (see these sooner) 5) When will you test yourself again, in words? | — | Retrieval practice and spacing (Roediger and Karpicke; Leitner boxes; general knowledge). The prompts are the person's own: the app writes no cards | new |
| **Get feedback** | Learning | "I can't tell what I'm doing wrong." | draft, experiment result, criterion | strength, counterpoint · big, counterpoint · small | 1) What exactly do you want feedback on? One thing. 2) Who could watch you, or can you record yourself and watch it back? 3) Before you look or ask: what do you think you'll find? 4) What's working? 5) What one thing would make the biggest difference? 6) Anything smaller? | way-ask | Immediate informative feedback (refining §2.8); what works first (Lerman, starter library Look at it fresh) | new |
| **Copy then vary** | Learning | "I don't know how they do it." | source | draft, finding, strength | 1) Pick one example you admire: a drawing, a few bars, a paragraph, a move. 2) Copy it as exactly as you can. Add a link. 3) Put yours next to theirs. Where's the difference? 4) Do it again, changing one thing on purpose. 5) What did you learn that you'd keep? | — | Worked examples (Sweller); copying masters, transcribing solos (general knowledge) | new |
| **Am I ready?** | Learning | "The test is in December. Will I pass?" | criterion · required, experiment result | claim, counterpoint, next step | 1) Here's the bar. What exactly will be asked, and how is it judged? 2) Do one full try under the real conditions: same time, no notes, someone watching if it'll be watched. 3) Against the bar, where did you pass, where not? 4) Would you pass today? A hunch, leaning, pretty sure, near certain. 5) What one thing would most raise your chance? | — | Practising under test conditions (general knowledge); sureness scale (argument §1) | new |
| **Change the practice** | Learning | "I've been stuck at the same level for weeks." | experiment result, counterpoint | hypothesis, next step, doubt · method | 1) Here are your last few results. Has it stopped, or just slowed? 2) What do you do every time that's become easy? 3) Is it the practice, or something else: sleep, time, wanting to? 4) What would be just too hard right now? Try a little of that. 5) What would you change about how you practise? | — | Practice at the edge of ability (refining §2.8); the "OK plateau" and varied practice (general knowledge) | new |
| **What would you change?** | all | "Next time I'd…" | — | strength · method, doubt · method | as shipped | — | after-action review (refining §2.1) | shipped:way-change |

New: 23. Proposed earlier and refined here: 6. Shipped and used as they are: 12.

---

## Junctures

Points in any routine where this section's input is, or could be, expected.

| Juncture | Cue | Typed input expected | Strategies that plug in | Seen in |
|---|---|---|---|---|
| A question has just been asked, nothing looked up yet | "I think I know…" "Let me google it" | question | Check what you know, Guess first, Find the real question | A1, A5, A6, B3 |
| The answer is a number | "How much / how many / how long?" | question | Work it out roughly, Count it | A3, B1 |
| Why does this happen? | "Why does she…" "That's odd" | finding, counterpoint | What would explain it?, then Go and look or Which guess is it? | A4, C2, D2, D6 |
| Before research starts | "This could go on forever" | aim, question | Decide what's enough, Break it down | B1, B2, B4, B6 |
| A claim heard secondhand | "Everyone says" "a study showed" | quote | Trace it back | A2, B1, B2, B5, B6 |
| No one has written it down | "I'd have to see for myself" | question | Go and look, Count it | A1, A4, B1 |
| A person is the source | "She'd know" | source, question | Ask someone | A2, B2, B3, E5 |
| Weeks into research, thread lost | "I've read twenty things" | finding, question · open | Take stock | B1, B3, B4 |
| Something found; is it enough to act on? | "Is that the answer?" | question, finding, hypothesis | Settle on an answer | A1 to A6, B2, B6 |
| A guess you could test in one sitting | "I could just try it" | hypothesis | Try it small | A5, A6, C2 |
| A guess that needs days or weeks | "I'd have to try it for a month" | hypothesis | Plan a fair test, then Count it (over days), then Learn from a try | C1, C3, C5, C6, B6 |
| Several rival guesses alive | "It could be any of these" | hypothesis (several) | Which guess is it? (to test), Weigh the explanations (with what you have) | C2, D2, D6, B5 |
| A result just came back | "It worked, sort of" | experiment result, data | Learn from a try, Spot what repeats | C1, C3, C5, C6 |
| A made thing needs to meet people | "Will they get it?" | draft | Make a stand-in, Watch someone try it, Get feedback | C3, C4, E3 |
| A doubt about a result | "Was it just chance?" | doubt | Settle a doubt | C1, C3, C5 |
| A pile with no shape | "Forty notes" | finding, quote (many) | Sort into piles, Draw the connections | B4, D1, D3, D4, D5 |
| A log or tally in time order | "Six weeks of diary" | data | Spot what repeats | A4, D2, D6 |
| Sources disagree | "These say opposite things" | finding, counterpoint | Make them fit, Weigh the explanations | A5, B2, B5, D4, D5 |
| Known, but not what it means | "OK, so what do I do?" | claim, aim | So what? | B3, D1, D3, D5 |
| Starting a skill | "I want to get good at this" | aim | Name what good looks like, Can I do it? | E1 to E6 |
| A gap is named | "My breathing is the weak part" | counterpoint · big | Practise it, Make it smaller, Copy then vary | E2, E3, E4, E5, E6 |
| Can't remember | "Gone by next week" | question | Test yourself | E1, E4 |
| Can't see your own mistakes | "No idea what my legs do" | draft, experiment result | Get feedback | E2, E3, E5 |
| Improvement has stopped | "Same level for a month" | experiment result | Change the practice | E2 |
| A test date ahead | "Will I pass?" | criterion · required, experiment result | Am I ready? | E1, E4, E6 |
| Waiting for a test to run its course | "Four weeks" "till August" | next step · waiting | (Wait well, scenarios report; a resting goal) | C1, C5, C6 |
| A goal or round ends | "Next time I'd…" | — | What would you change?, Change the practice | all |

---

## Lateral links

What takes each output next. *(edit)* marks a shipped routine whose signature would need to take the type; these close the dead ends the scenarios report §1 found.

| Output type | Strategies that take it next |
|---|---|
| question | Look into it, Check what you know, Guess first, Work it out roughly, Go and look, Count it, Decide what's enough, Settle on an answer, Test yourself, Where to look, Open up the options |
| question · sub | Look into it (for each); Work it out roughly reads its own |
| question · open | Take stock, goal-find step 10 (chase or keep) |
| question · chase | Look into it (goal-find step 12) |
| question · kept | Write it up |
| question · crux | Learn from a try (what would have meant wrong), Check the decision (scenarios report), Write it up |
| question · revised | the parent, as a goal of its own (as shipped) |
| hypothesis | Settle on an answer, Try it small, Plan a fair test, Which guess is it?, Weigh the explanations, Make them fit, Say it plainly, Learn from a try, Make a stand-in |
| hypothesis · revised | Plan a fair test, Try it small (the next try) |
| doubt | Settle a doubt, Put findings together, Say it plainly (as `doubt · early`, edit to take plain doubt) |
| doubt · kept | Say it plainly *(edit)*, Write it up *(edit)* |
| doubt · method | What would you change? |
| source | Read it, Ask someone, Copy then vary, Trace it back (via Read it) |
| finding | Put findings together, Make them fit, Say it plainly, Settle on an answer, Take stock, Sort into piles, What would explain it?, Weigh the explanations, Draw the connections, Choose; Get a rough one out *(edit, for research that serves a piece)* |
| quote | Trace it back, Sort into piles, Write it up *(edit)* |
| experiment result | Learn from a try, Spot what repeats, Am I ready?, Change the practice, Get feedback, Put findings together *(edit)* |
| experiment result · baseline, data · baseline | Learn from a try, Practise it, Change the practice (read back as "where you started") |
| data | Spot what repeats, Learn from a try, Put findings together *(edit)* |
| claim | So what?, Back it up, Argue the other side, Find the weak spots, Write it up, Draw the connections, Choose *(edit: a research goal hands a claim to a Decide goal)* |
| claim · reconciled | Say it plainly |
| evidence | Weigh the explanations; Say it plainly, Write it up *(edit)* |
| counterpoint | What would explain it?, Make them fit, Change the practice, Fix a part, Make it better, Write it up |
| counterpoint · big | Practise it, Make it smaller, Fix a part (as shipped in Make something) |
| counterpoint · small | Test yourself (next round's first items), Practise it, Call it done |
| assumption · load-bearing | Choose, Settle a doubt (as a doubt), Look into it (as a question) |
| criterion | Count it *(edit)*, Get feedback, Practise it, Choose |
| criterion · done | Take stock, Settle on an answer, Practise it, Call it done |
| criterion · required | Am I ready?, Practise it (as its bar) |
| criterion · limit | goal-find step 10 (chase within your limits), Get a rough one out |
| draft | Watch someone try it, Get feedback, Look at it fresh |
| drawing | Draw the connections (reads its own); Write it up *(edit)*, Get a rough one out *(edit)* |
| strength | Practise it (what to keep), Fix a part, Test yourself (next round, seen later) |
| next step | the parent; Make it smaller; Plan a fair test (when the next step is itself a test, A4) |
| next step · waiting | Wait well (scenarios report); the goal's resting state |
| aim · revised | the parent, as a goal of its own |

---

## Variants

Where people differed, whether it is a choice inside one routine or a different routine at the same juncture, and what selects it.

| Where they differ | Variant or different routine | What selects it |
|---|---|---|
| **Kind of question** (fact, how-to, why, whether, how much) | Different routines at the "question asked" juncture: why → What would explain it?; how much → Work it out roughly; how-to → Try it small before Settle on an answer; fact and whether → Look into it | The person picks at "Which is closest?", the way "What's in the way?" picks by type (scenarios §3). No new qualifier: all are `question`, and the choice is remembered per step (Revision 62) |
| **Stakes: how sure is sure enough** (Sam, Dana vs Jo) | A choice inside Settle on an answer: step 3's list of what you'd still check is empty or not | Step 2's answer ("sure enough for what you'll do?"); a list of none or more, no branch |
| **Where the knowledge is** (documents, people, your own eyes, a count) | Different routines under Look into it's "find and read" place: Find and read, Ask someone, Go and look, Count it | The `source` Where to look gives (a person → Ask someone); or the person swaps the way at that place (wizard 2) |
| **What research is for** (a decision, a piece, a case for others, for itself) | A choice inside Decide what's enough (what "enough" is), and a different ending: Settle on an answer (for yourself, for a decision), Write it up (a piece) | `criterion · done`'s words, and whether the parent takes `claim` or `piece` |
| **One sitting or over weeks** | Different routines: Try it small vs Plan a fair test + Count it (over days) + Learn from a try | "Can you see the result in one sitting?" as a list of none or one at the juncture; or by the person's pick, remembered |
| **Hard measure or a feeling** (Nadia vs Mia) | Inside Plan a fair test step 2 ("a word for a feeling is fine") | The person's answer; no separate routine |
| **Someone else in the test** (Mia) | Inside Plan a fair test, step 5 | A list of none or more people; empty passes through |
| **Testing a cause vs testing a thing on people** (Olu vs Arjun) | Different routines: Which guess is it? vs Make a stand-in + Watch someone try it | The input: several `hypothesis` vs a `draft` or a question about people |
| **The shape of the material** (loose notes, a log, rivals, a process, a conflict) | Different routines at "putting it together": Sort into piles, Spot what repeats, Weigh the explanations, Draw the connections, Make them fit | The type: `quote`/many `finding` → piles; `data` → repeats; several `hypothesis` → weigh; `finding` + `counterpoint` → make them fit. Fit (`goals-design` §6) already ranks by type |
| **Who sets the bar** (exam vs self) | A choice inside Name what good looks like (step 5), then a different ending: Am I ready? only for `criterion · required` | Whether `criterion · required` exists; Am I ready? fits only where it does |
| **Kind of skill** (recall, body, taste, life) | Different routines at "a gap is named": Test yourself (recall), Get feedback (body), Copy then vary (taste), Practise it with real situations as rounds (life) | The person's pick; the scenarios report's "remember the pairing" makes it the first offer next time |
| **What a round is** (a session vs a real morning, Pat) | Inside Practise it: the round's words, not its structure | None needed; the step reads "the next time it comes up" as well as "a session" |

---

## Vocabulary needs

No new types. Every candidate was covered by an existing type:
- a pattern or theme → `finding`; an estimate → `claim` with how sure; an explanation → `hypothesis`; an observation → `finding` or `data`; feedback → `strength` and `counterpoint`; a recall prompt → `question`; a component of a skill → `criterion`; a signpost → `question · crux` (as the argument report suggested); a prototype → `draft`; a "skill" → `aim`.

Qualifiers:

1. **`baseline`** (new), on `experiment result` and `data`: where you started, before you changed anything. *Why:* Learn from a try, Practise it, Change the practice and Am I ready? all read the latest result against where you started. With one type, the round's carried `experiment result` replaces the earlier one (a carry keeps the last round's value), so the start is lost. Self-experiments (C1, C3) and every learner (E2, E4, E5) needed it. *Alternative:* `early` already exists, but in `doubt · early` it means "find out early", a different sense, and reusing it would make the phrasebook say two things for one word.
2. **`criterion · required`** (scenarios report; supported). A bar someone else sets and you meet rather than choose: an exam, a council's rule, a test sheet. *Why here:* Am I ready? fits only where one exists, and Name what good looks like asks you to copy it exactly. `criterion · done` is yours to lower; this one isn't. Seen in B1, E1, E4, E6.
3. **`next step · waiting`** (scenarios report; supported). A self-experiment, a garden trial or spaced review waits on time passing. *Why:* Plan a fair test gives it, and a goal holding one must rest visibly (see Doubts).
4. **`hypothesis · self`** (scenarios report): *not needed* by this section. Can I do it? can keep it as a value it reads itself; what it hands up is `experiment result · baseline`, which is more useful to a later step than the guess.
5. **Existing qualifiers used in new places**, no change to the list: `hypothesis · revised`, `doubt · kept`, `question · chase` and `question · kept` given by strategies other than the skeleton.

Signature edits to shipped routines (not vocabulary, but needed for the links above): Read it also gives `source`; Ask someone also gives `quote`, `source`; Count it also takes `criterion`; Put findings together also takes `data`, `experiment result`; Say it plainly also takes `evidence`, `doubt`; Write it up also takes `evidence`, `quote`, `drawing`, `doubt · kept`; Choose also takes `claim`; Get a rough one out also takes `finding`, `drawing`.

---

## Doubts

1. **Learning has no skeleton.** Revision 51 decided three kinds of goal (Make, Find out, Decide). A skill goal ("swim front crawl", "pass the exam") does not end in a `piece`, a `claim` or a `decision`; it ends in a level reached. Forcing it into *Make something* makes the "draft" a performance, which reads oddly. Either a fourth skeleton (*Get good at something* · takes — · gives aim, experiment result, claim, next step, strength · method, doubt · method: Name what good looks like → Can I do it? → for each big gap: Practise it, carrying the latest result → Am I ready? (fits only with `criterion · required`) → What would you change?) or a way to start a goal from *Practise it*. This conflicts with a settled decision, so it is Miguel's call.
2. **A single question has no short goal.** *Find something out* is 14 steps; *Look into it* is "Inside a goal". Answering a question as a goal (all of mode A) wants *Look into it* plus *Settle on an answer*, about 6 steps, which fits the "short routines" rule better. Whether that is a fourth skeleton or *Look into it* made startable is open.
3. **Waiting.** Plan a fair test, Count it (over days), Test yourself's "when again" and Walter's season all need a goal that rests for days or months. Time is words, so no reminders; but under CLAUDE.md's lifecycle rule a resting goal must be listed on Home with an ending ("Look now", "Set aside"). The scenarios report raised this for *Wait well*; this section makes it much more common. Not settled.
4. **Spaced review without a schedule.** Real spaced repetition depends on intervals. Here they are words ("next time you sit down", "after a few days"), and the app never nags. That may make *Test yourself* much weaker than the method it is named after. Worth testing before shipping.
5. **The app never writes content.** *Test yourself* needs the person's own prompts; *Get feedback* and *Watch someone try it* depend on another person; *Name what good looks like* asks the person to find their own model. None proposes an answer, but a reviewer should check the wording of "Which explanation has the least against it?" (Weigh) and "Is the biggest pile the most important?" (Sort into piles) does not lead.
6. **Health and safety questions.** Sam (A2), Ruth (B3), Nadia (C1) and Hannah (D2) are health pursuits. The strategies ask; they never advise. But *Plan a fair test* on your own body (stopping a medicine, say) could cause harm. Should a step ask "Is this safe to change without asking someone qualified?" Asking is within "the app guides", but it is close to the line.
7. **`experiment result` or `data` for a self-experiment's log.** The inquiry report says a tally is `data`, and a test you set up gives an `experiment result`. A month's migraine log is both: data collected under a test with a pass mark set in advance. Proposed: the log is `data`; *Learn from a try* takes `data` too and gives the reading. Confirm.
8. **Feeling as a measure.** Mia's "how close we felt" is a `feeling` used as `data`. This section treats it as `data` written in words; nothing here takes `feeling` itself. The section that owns feelings may want *Spot what repeats* to take `feeling` as well.
9. **Overlap with shipped inline steps.** *So what?* gives `aim · revised` and `question · revised`, which the skeletons already ask for ("Is this still…?"). Used inside a skeleton it would ask twice. Proposed: use it only in sub-goals and in goals that end in a `claim` with no piece; or let it replace the skeleton's inline step when chosen.
10. **Signatures that give a lot.** *Take stock* gives four types and *Plan a fair test* four. Each is read, but that is near the limit of what a phone screen can show as "ends with…".
11. **Internal values.** Several strategies give a value only their own later step reads (Work it out roughly's `question · sub`, Watch someone try it's expectation). I have left these out of signatures, as the brief's "every output is read by a later step" allows; the tests in `src/goals/starters.test.js` would need to agree.
12. **Recursion in *Which guess is it?*** relies on carrying a shrinking list of `hypothesis` between rounds and on a list of none or one to go round again. The shipped `carry` exists for `draft`; whether a carry can shrink a list (crossing off) has not been checked against the engine.
13. **Basis.** Ten strategies rest partly on general knowledge not checked in this session or the repo reports: Fermi estimation, satisficing, know-want-learn charts, field notes, affinity diagrams and thematic analysis, concept maps, "What? So what? Now what?", prototypes as questions, usability testing, retrieval practice and spacing, worked examples and copying masters, the "OK plateau". Names and attributions should be checked before any "Grounded in" line quotes them.
