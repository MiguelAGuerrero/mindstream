# Goals: an independent review of the recursive routine and how it is applied

**Date:** 2026-11-30. **Reviewed:** `docs/goals-design.md` (second draft), `docs/goals-starter-library.md` (newer where they differ), roadmap Revision 47, rules digest §2, CLAUDE.md's lifecycle rule. **Nothing edited, nothing committed.**

**How the engine claims were checked.** I read `src/engine/README.md` and the relevant parts of `src/engine/run.ts` (`callIO`/`ioOf`, `inputsFor`, `handBack`/`handBackLevel`, `collectRound`, `heldBy`, the slot branch of Step in) and ran three throwaway vitest probes against `src/engine/run.ts` from the scratchpad (the repo has no `node_modules`, so `npx` fetched vitest 5.1.2; the engine is pure TypeScript, so the version should not matter). What I verified, and what I took on trust, is marked in §0.

---

## 0. Engine facts that decide whether the skeleton works

| Claim | Status | What I found |
|---|---|---|
| For each passes straight through an empty list (the base case) | **Verified** (`foreach.test.ts:250`) | Holds. |
| A routine may call itself; `MAX_DEPTH = 64` | **Verified** (`run.ts:32`, `ioOf` cuts the cycle) | Each goal level costs about two frames (the call, the For each block; a slot call is a third), so roughly 20 to 30 goal levels. Depth is not the risk; length is. |
| `▤ {name}` runs whatever routine the value holds | **Verified** (`run.ts:2882`, `keptlists.test.ts:357`) | If the value holds **words**, the row is a plain step with no Step in. If **nothing** gave the name, Next passes over it as a plain step (probe 3). A skipped or unfilled open place silently produces nothing. |
| "▤ its way, if it has one; otherwise Reach a goal on it" (skeleton step 5) | **Not expressible** | A list item holding words is just words (verified). There is no "otherwise". That default is a branch, which the engine does not do (Revision 29). |
| A routine's signature is read from its words (`callIO`) | **Verified, with a consequence the docs miss** | `callIO` sees only plain steps and named calls. A slot is a step whose text is `{name}`: it adds that name to **asks** and contributes **nothing** to **gives**. So everything a routine gives through its open places is invisible to its signature. |
| A call hands back what it gives | **Verified, and it breaks the skeleton** | `handBackLevel` hands back only names in `callIO(...).gives`. **Probe 1:** a routine whose `{piece}` comes from a `▤` slot, called from a parent: after the call, `{piece}` is not visible at the parent. `callIO` reported `{"asks":["piece"],"gives":["way"]}`. *Reach a goal* as written gives its parent **outline, doubt, question · sub, question · revised, doubt · method, strength** (plain-step outputs), and **not piece or question · open** (slot outputs). The thing the design says every call must return is exactly what does not return. |
| A called routine reads its inputs by name | **Verified, with a consequence** | With no binding, `inputsFor` copies the caller's value of the **same name**; a slot call binds nothing. **Probe 2:** a For each over `{subs}` with item `sub` calling a routine that reads `{question}`: round 1 showed "Answer MAIN" (the parent's question), not "Answer S1". Named `question`, the item shadows correctly ("Answer S1"). With the skeleton's `{question · sub}` / `{outline}` items, every child sees the **parent's** question or aim, not its own piece. |
| Slot outputs count as asks | **Verified (follows from `ioOf`)** | Because `{question · open}` and `{piece}` are given only by slots, *Reach a goal* **asks** for them. A child therefore gets a copy of whatever `{question · open}` is visible at its caller and iterates it at its own step 9. |
| Siblings see each other's results | **Verified false in the case that matters** | **Probe 3:** round 2 of a For each calling a routine that reads and gives `{draft}` did not see round 1's draft. After the loop the parent had both ("D1 and D2"). So map works, but a later piece cannot build on an earlier one by name (the song's recording cannot see the lyrics draft). |
| An edit mid-run reaches calls entered after it | Not verified (the docs mark it inferred) | |
| Editing a routine from a running run pauses it (P-101) | Not verified | Taken from the docs. |
| Repeat from here clears the repeating part's values; kept lists grow during the loop | Not verified | Taken from the docs (`placeValues.test.ts:112` exists). |

**Net:** with today's engine, the skeleton's recursion does not carry outputs up, gives each child the wrong input, and leaks parent values down. All three come from one gap: the signature is inferred from words, and open places have no signature. §C's first recommendation fixes it.

---

## A. Simulations

Each runs the skeleton *Reach a goal* with its defaults. ✗ marks a problem; the tag says which kind.

### A1. Write and record a short song

| Step | What the person does | Problems |
|---|---|---|
| 1 What are you making… | "A two-minute song about Dad's workshop, for his 70th." → `{outline}` | ✗ *type forced*: this is an aim, typed as an outline's first line because the vocabulary has no `aim`, though the skeleton "takes aim". |
| 2 ▤ shape it (Shape it) | Its step 1 asks again "What are you making, and who's it for?" Then references (two songs), limits (two weeks, phone and guitar), parts (lyrics, chords and melody, arrangement, recording), least sure (my singing), done (Dad recognises the workshop; under three minutes; no clipping). | ✗ *duplicate prompt*, back to back with step 1. Otherwise a good fit. |
| 3 Premortem | "Recorded it the night before, voice cracked, never sent it." → `{doubt}` | ✗ *produces nothing achievable*: no later step reads `{doubt}`. The best insight of the run (start recording early) goes nowhere. |
| 4 Pieces | Shape it already gave the parts as `{outline}`. Step 4 asks again, giving "`{question · sub}` or `{outline}` items". | ✗ *person would not know what to type*: retype the parts, or reuse the outline? ✗ *forced*: a For each iterates **one** named list; it cannot be "either". Song parts are not questions. |
| 5 For each piece | Lyrics: no starter writes words; Get a rough one out is closest. Melody: Sketch to figure it out (a hummed line, link to a voice memo). Recording: Get a rough one out. | ✗ *missing*: the critique loop (Look at it fresh → Make it better) is never placed. ✗ *engine*: each child sees the parent's whole outline as its input, not its part (probe 2). ✗ *engine*: the recording piece cannot see the lyrics and melody drafts (probe 3). ✗ *too deep if chosen*: picking *Reach a goal* for "lyrics" runs eleven more steps, a second premortem included. |
| 6 ▤ put it together (Make them fit) | "Lay the results side by side. On each point: agree, partly agree, disagree?" | ✗ *prompt does not fit*: a song's parts do not agree or disagree; they get assembled and listened to. Nothing in the library assembles parts into a whole. |
| 7–8 Still the right goal? | "Maybe a spoken piece over guitar." | Fine as a question. If revised, a whole new goal opens one level **deeper**, and the parts already made are not carried in. |
| 9 Open questions | Making gives few questions; it gives counterpoints ("the bridge drags"). | ✗ *integration fails*: counterpoints are given at 6 and read by nothing after. |
| 10 ▤ finish (Call it done) | "Play it for someone. Add the link." → `{piece}` with a link | Good. But ✗ *engine*: no `{draft}` reaches this level from the children (probe 1), so "does it do those things?" has nothing to look at. |
| 11 What would you change? | "Start recording in week one." | Good. "Change the step it's about" needs in-place editing (not built; today it pauses the run). |

**Lifecycle.** The recording session is a real-world wait, but no step is a wait, so the goal sits on Home as "at: Get a rough one out" for a week, looking unfinished rather than resting. A sub-goal set aside gives "an empty output". The parent's Call it done then cannot tell that the recording part is missing.

**Screen count.** 11 + 6 (Shape it) + 4 parts × (11 + their slots) + 5 + 5 + 4: about 100 to 140 one-step screens for a two-minute song, if each part is a goal.

### A2. Decide whether to switch careers into nursing

| Step | What the person does | Problems |
|---|---|---|
| 1 | "Decide by March whether to retrain as a nurse, so I stop circling it." | ✗ *prompt does not fit*: "making or finding out". Deciding is neither, and it is a third of what people bring. |
| 2 ▤ shape it | The default is Shape it or Find the real question; there is no Decide default. Find the real question works: "I want to find out whether I'd be happier, and still solvent, as a nurse so that I can apply or drop it." | ✗ *missing*: Open up the options is never offered, so "stay but change jobs" and "part-time care work first" never become options. The skeleton's own rule ("for making / for finding out") is a branch the engine cannot run. |
| 3 Premortem | "Two years and my savings in, I hate the shifts and the bodily care." | Excellent, and ✗ unread again. It should have become the first piece: try a shift. |
| 4 Pieces | Day-to-day reality; money (two to three years of training, lost income); entry requirements; can my current job be fixed instead? | The last is an option dressed as a question; the types push it there. |
| 5 Day-to-day | The right way is: find a nurse, then ask them. That is Where to look, then Ask someone: two starters, and a slot holds one. | ✗ *composition*: there is no "find out" starter that chains them. Picking *Reach a goal* instead means eleven steps and another premortem for "what's the job like". ✗ *engine*: Ask someone reads `{question}` and gets the parent's main question (probe 2). ✗ *lifecycle*: waiting weeks for a reply or a shadow shift is not a wait. ✗ *missing*: Guess first and Try it small (a volunteer shift, a care-assistant course) are the most diagnostic moves here and are never reached; nothing in the skeleton produces a `{hypothesis}`. |
| 5 Money | Count it, more or less (arithmetic) → `{data}` | Acceptable. |
| 6 Make them fit | "The nurses I spoke to love it" against "the burnout figures" | **Works.** This is the discipline the starter fits. |
| 7 Still the right goal? | "Maybe the question is: what do I want from work that I'm not getting?" | Good, and the most valuable step for this goal. |
| 10 ▤ finish (Call it done) | It "takes draft, criterion · done". There is no draft; the output is a decision. | ✗ *prompt does not fit*. The person has to know to swap in Choose, whose step 3 ("If no, run Find the weak spots first") is again an unrunnable branch. ✗ *type forced*: the skeleton "gives piece". |
| — Feelings | Nothing asks how the person feels about it; `impression` appears only as a side output. | ✗ *missing*: Miguel named "a feeling" as a kind of pursuit. For a life decision it is primary evidence. |

**Context held in the head:** which options exist (never written down), what each nurse said against which worry, and what the March deadline means for the remaining pieces.

### A3. A small vegetable garden plan for a balcony

| Step | What the person does | Problems |
|---|---|---|
| 1–2 | "A plan for herbs and salad on my east-facing 1 × 3 m balcony, so I eat something I grew." Limits: €80, two hours a week, sow by April, railing load. Done: a one-page plan with a list, a layout sketch and dates. | Good fit; Shape it's limits are exactly right here. |
| 3 Premortem | "Everything bolted or scorched, or never got enough sun; it all died while I was away in July." | ✗ unread. It should have produced two pieces: measure the sun, and plan watering for the holiday. |
| 4 Pieces | What to grow; containers and layout; soil and watering; sowing calendar. | ✗ *missing piece*: measuring the sun (an observation over a day: "look for yourself") is not prompted, because the premortem doubt is not consumed. ✗ *order*: layout and calendar depend on the plant choice, and siblings cannot see each other's results (probe 3). |
| 5 What to grow | Needs Open up the options, then Choose: again two starters for one slot. | ✗ *composition*, as in A2. If only Open up the options is chosen, no choice is ever made and nothing notices. |
| 5 Layout | Sketch to figure it out → `{drawing}`, a photo of a paper sketch with a link | Good fit. |
| 6 Make them fit | It takes finding, claim and counterpoint; the siblings gave decision, drawing and data. | ✗ *integration fails to surface a real conflict*: "tomatoes need six to eight hours; the balcony gets four" and "three 20 l troughs weigh about 60 kg" never meet, because Make them fit reads neither `{decision}` nor `{criterion · limit}`. |
| 10 Call it done | "Print it, pin it up. Add the link." `{next step}`: buy compost on Saturday. | ✗ *lifecycle and rule 7*: the plan is done, so the goal ends, and the next steps sit only in the record. Nothing lists them and nothing ends them. |

**Depth:** the right depth here is one level with four short parts. The skeleton offers either a plain step with no output (words in the slot) or a full eleven-step goal per part. There is nothing in between.

### Patterns across the three

1. **Outputs dangle.** Step 3's doubts, step 6's counterpoints, step 9's results and Shape it's `{doubt}` are read by nothing later. The library's own rule ("each step gives something") is met, but "something is done with it" is not.
2. **The skeleton is shaped for finding out.** Make them fit, `question · sub`, step 9's open questions and step 7's `question · revised` are research-shaped. Making (A1) and deciding (A2) fight it at 4, 6 and 10.
3. **One slot, one starter.** Real leaves are chains (find a source, then read or ask; list options, then choose). The leaf choices are a one-step starter or a full recursive goal.
4. **Real-world time is invisible.** Shadowing a nurse, recording, watching the sun, waiting for a reply: none is a wait.
5. **Engine:** outputs do not go up, inputs go to the wrong child, open questions leak down (§0).

---

## B. Structure

**Is eleven steps too long for a phone, one step at a time?** At the top, eleven is tolerable once. At every level it is not: recursion multiplies it, and the top-level-only steps (premortem, still right, what would you change) repeat for "write the chorus". By the second level people will tap through 3, 7, 8, 9 and 11 without answering. The skeleton should be long at the top and four or five steps below.

**What gets skipped, and what happens then.**
- Step 3 (premortem): skipped, nothing changes, because nothing read it anyway. That shows the step is disconnected, not that it is unneeded.
- Steps 7 and 8: skipped, they pass straight through. Fine.
- Step 9: skipped, but the children's open questions have already ascended (rule 2, below).
- Step 11: the most-skipped and the one the whole thesis ("reflection is applied to the routine") rests on. Skipped, the method never improves, and nothing notices.
- Any ▤ left unfilled: Next passes over it and it gives nothing (probe 3), so the step after it asks for values that never came, or shows blanks.

**Are the open places the right ones?** Shape (2), each piece (5), put together (6) and finish (10) are the right *places*. Their defaults are wrong for making and deciding, and the rule choosing between defaults is a branch. Two places are missing:
- "what this piece should give back" (the expectation checkpoint A wants to read back, which nothing records);
- a revise place between integration and finish, for making.

**Is the type vocabulary right-sized?** About 24 types plus about 13 qualifiers. That is right-sized for *reading* (a step shows its type) and heavy for *choosing* on a phone. Specific faults:
- `aim` is used as an input across the docs and is not a type.
- `piece` is the only top-level output, which forces deciding goals into it.
- Free-word qualifiers (`question · opened`, `question · still open`) will silently break name matching; qualifiers must come from the list.
- `impression` will not be read as "how I feel".
- `picture` has no starter, which is fine.
- `data` vs `experiment result` is a real distinction, kept.

**Checkpoints: nagging or weak?**
- **A** fires after every sibling at every level. With four parts and two levels that is up to 20 one-line offers, so it will fade or be turned off. It is also weak: it promises to "show what you expected", but no step records an expectation per piece.
- **C (I'm stuck)** is the strongest design in the package.
- **D** is good.
- None of them acts on the two signals that should actually reshape a strategy: a **limit blown** (time, budget) and a **sub-goal set aside**. The first could at least be offered at A by reading back `{criterion · limit}`.

**Conflicts with decided constraints or identity rules.**
- **Rule 2 (nothing ascends unresolved):** `{question · open}` flows up from every child and is iterated again by the parent (and, through the slot leak, by later children). Open questions are allowed in an output only as a *decided* "kept open", which the routine never asks for.
- **Rule 3 (the parent receives the result only):** by `callIO`, a child hands up its outline, doubts, sub-questions, strengths and method doubts, and not its piece. That is the inverse of rule 3.
- **Revision 29 (decisions do not branch):** "default: Shape it for making, Find the real question for finding out", "▤ its way, if it has one; otherwise Reach a goal" and Choose step 3 are all branches. Either the tool silently picks (UI instrumentation, which Miguel rejected for integration) or they do not happen.
- **Rule 4 (one level in view):** still open in the design. "Focus one step at a time" argues for one step with a breadcrumb and an "owes the goal above: piece" line, not the tree as the main view.
- **No AI generation, outputs as words and a link, a fixed vocabulary, the skeleton the person's own:** respected throughout.

---

## C. Recommendations, ranked by impact

### Fix in the tool / engine

**1. Give routines a declared signature, and make calls honour it.** *(Critical; blocks everything.)*
- *Problem:* probes 1 to 3. The skeleton returns no piece to its parent, hands up its working values instead, gives each child the parent's question, and leaks `{question · open}` down. Every simulation hit it at steps 5, 6 and 10.
- *Change:* a routine keeps `takes` and `gives` as fields (shown as "takes aim · gives piece, question · open"). `handBackLevel` hands back exactly the declared gives (falling back to `callIO` when none are declared). `inputsFor` copies in only the declared takes. A slot row declares what it owes ("▤ finish · gives piece"), and `callIO` counts that, so the editor and fit can see slot outputs.
- *Cost/risk:* engine change in `run.ts`, test-first, with the ported tests passing unchanged. The signature can drift from the words, so the editor should flag a declared give that no step or slot produces.

**2. Bind a slot's input to the For each item.**
- *Problem:* probe 2. "▤ its way" inside "for each piece" runs a routine with nothing bound, so it reads the parent's same-named value.
- *Change:* a slot row may carry bindings like a call (`▤ {way} with {piece} as aim`). Fit (§6 of the design) proposes the binding when the item's type differs from what the chosen routine takes.
- *Cost/risk:* moderate engine work (slots currently call with nothing bound by design). **Interim, no engine change:** name every For each item in the skeleton `aim`, and have every starter that can fill a piece's place take `aim` (see 4).

**3. Let a piece's routine be attached by default, as data.**
- *Problem:* "otherwise Reach a goal" cannot run, and a piece left as words is skipped with no output.
- *Change:* when the person lists pieces at step 4, the editor/run view attaches the skeleton's leaf routine (see 5) to each new item (P-108 lets list items hold routines), shown as "Do a part ▾" to change. A piece kept as plain words is marked "no way chosen: it'll be a plain step".
- *Cost/risk:* tool UI only. It is a default the person sees and changes, not a hidden branch.

**4. Lint "given, never read".**
- *Problem:* the premortem doubts, integration counterpoints and step 9 results all dangle (§A, pattern 1).
- *Change:* the routine editor marks a value nothing later reads: "{doubt} isn't used after this step". Advisory, like fit.
- *Cost/risk:* a pure function on `callIO` plus declared signatures; cheap. Risk of noise for values meant only for the record; allow "kept for the record" as an answer.

**5. Show the siblings' results at integration, and let a later piece read earlier ones.**
- *Problem:* probe 3 (the recording cannot see the lyrics draft); A3's tomato-and-sun conflict needs everything side by side.
- *Change:* at the integration step, show every value the For each collected, grouped by piece, with the limits and the done criteria read back. Engine: either make a round see what earlier rounds handed back, or declare the pieces "in order" so they do.
- *Cost/risk:* sibling visibility changes For each semantics; test carefully against the P-107 and P-108 tests.

**6. Waits as first-class resting states for real-world steps.** Ask someone, Try it small, recording and observation get a "Wait for: …" step, listed on Home as resting with "It's happened" and Set aside. This follows the pattern of Look at it fresh. *Cost:* the starters' words plus the existing wait support; lifecycle declarations.

### Fix in the routine / starters

**7. Three skeletons, not one with branching defaults.**
- *Problem:* A1's Make them fit on a song; A2's Call it done with no draft; the "for making / for finding out" default rule cannot run.
- *Change:* ship **Make something** (gives piece), **Find something out** (gives finding and piece) and **Decide something** (gives decision). Same shape; the defaults in the places differ. Starting a goal asks one thing: "Are you making something, finding something out, or deciding?" That is choosing which routine to start, so no branch is needed.
- *Cost/risk:* three routines to keep aligned. They are the person's to merge anyway.

**8. A long top and a short recursion.**
- *Problem:* about 100 to 140 screens for a song; the second premortem for "write the chorus".
- *Change:* the full skeleton runs once, at the top. Each piece runs **Do a part** by default:
  > **Do a part** · takes aim · gives draft or finding, question · open
  > 1. What should this part hand back, in one line? → `{criterion · done}` *(read back at checkpoint A)*
  > 2. Could you do it in one sitting? If not, what are its parts? → `{aim · part}` *(none: just do it)*
  > 3. For each part: ▤ its way *(default: Do a part)*
  > 4. ▤ do it *(Get a rough one out, Find it out, or Choose)*
  > 5. Anything you couldn't settle? For each one: settle it here, hand it up, or put it in the piece as a limit. → `{question · open}` *(only what you hand up)*

  The premortem, "Still the right goal?" and "What would you change?" stay at the top. A part becomes a full goal only if the person picks *Make something* for it.
- *Cost/risk:* "Still the right goal?" is lost at sub-levels. Checkpoint C covers the stuck case.

**9. Make the premortem steer the pieces.**
- *Problem:* A2's "try a shift" and A3's "measure the sun" never became pieces.
- *Change:* step 4 becomes "**What are the few smaller pieces? Look at what could go wrong (step 3): which worry needs its own piece? Put the riskiest first.** If one person could do it in one go, don't split it." → `{aim · part}`. Step 3 can then be read and its doubts consumed.
- *Cost/risk:* none; it makes "riskiest first" (Try it small's grounding) structural.

**10. Integration that checks fit, not just agreement.**
- *Problem:* A1 (agree/disagree is meaningless for song parts); A3 (the conflict is with a limit).
- *Change:* the default for ▤ put it together in *Make something* becomes **Put the parts together**:
  > 1. Put the parts side by side, as one rough whole. Add the link. → `{draft}`
  > 2. Does any part break another, or break one of your limits? → `{counterpoint · big}`
  > 3. What's working that you'd hate to lose? → `{strength}`

  Then add a revise step before finish: "**For each big problem: ▤ fix it** *(default: Make it better)*". In *Decide something*, integration reads options against criteria.

  Make them fit stays the default for *Find something out*.
- *Cost/risk:* one more starter. The revise loop is one pass (a For each over problems), not a Repeat, which avoids Repeat clearing values.

**11. Open questions settle or ascend on purpose (rule 2).** This is step 5 of *Do a part* above, and the same wording replaces skeleton step 9: "**Which of these can you still take on within your limits? Take those on now; put the rest in the piece as what's still open.**" It splits the list into `{question · next}` (iterated) and `{question · open}` (kept for the piece), so taking one on no longer deletes it from the record. Integration runs *after* step 9, not before, so its results are integrated.

**12. Vocabulary fixes.**
- Add **aim**.
- Let a goal give **decision** or **finding**, not only piece.
- Qualifiers only from the list.
- Rename or gloss `impression` as **feeling** ("how it sits with you"), and in *Decide something* add: "**Picture yourself a year into each option. How does it feel?**" → `{feeling}`.
- *Cost:* a product change to the fixed list (Miguel's call).

**13. Checkpoint A: read back, and less often.** A shows the piece's step-1 line ("what this part should hand back") next to what came back, and the limits so far. It fires by default only between top-level pieces. Add one app-offered checkpoint on **setting aside a sub-goal**: "What would you need first?" → `{question · open}` handed up. The parent then sees the gap instead of an empty output.

**14. Next steps outlive the goal (rule 7).** Call it done ends with "**What's the very next thing, and when?**" → `{next step}`, offered as "Start a goal from this" or kept in the piece. A next step is not listed on Home unless it becomes a goal with its own endings.

---

## D. What I could not judge without building or trying it

- Whether people will answer a typed step or skip it on a phone, and how many steps they tolerate per level. My "about 100 to 140 screens" is arithmetic, not observed.
- How the tree and the "takes · gives" lines read at 390 px wide at depth 3 or more, and whether types read as helpful labels or as jargon.
- Whether checkpoint A's fade threshold, or A at all, is welcome. The research found no study.
- Whether an edit mid-run reaches calls entered after it (inferred in the docs; not tested). It matters for checkpoint A's "for the pieces not yet started".
- How a step that gives a name merges with the same name a call or For each already handed back (replace or append). I read `putShare` but did not probe it.
- Whether rewording a list item that holds a routine drops the routine (`keptlists.test.ts:395` suggests giving the value as words does). That would break recommendation 3.
- Whether the starters' plain-language prompts produce good thinking in practice. The grounding is from search summaries only, per the library's own caveat.
- Whether three skeletons cover what people bring. Many goals mix making and deciding (A3 is both), and I only simulated three.
