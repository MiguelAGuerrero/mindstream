# The general routine: one recursive unit, seen through lenses

**Status:** proposal, rewritten 2026-12-05. Follows `docs/convergence-proposal.md` (Revision 83). Built up in conversation with Miguel from the Gatorade jug report, three research passes and a source check (§8), a fresh review with persona runs (§10), and two tap-through mocks.

**Decided by Miguel, in order:**
1. This is the general routine he is after, with a prediction step: inquiry needs reflection that keeps the person engaged with the method, and that engagement is how they decide what to keep.
2. The prediction is asked every pass, pre-filled from the last (and not pre-filled when something has come back since; mock v2).
3. It must read as a **procedure that leads, not a toolbox the person steers**: decisions are held off and embedded as steps that produce work, worked in order when the procedure reaches them; judgment comes at points of integration.
4. A goal is **a chain of operations from input to output; any operation can produce work, which is a call to a strategy (a routine) that runs the same routine one level down** and returns its output as evidence. Structurally it is inquiry (aim, means, hypothesis, experiment, evaluation, refinement), and computationally map, fold and reduce. If a step produces nothing, there is nothing to fold or break down.
5. **Lenses:** the structure stays the same at every level (the recursive invariant); a lens only sets the language, and different lenses can be borrowed at any point to make the work legible.

6. After five worked examples (guitar practice, a job offer, a party, flat sourdough, a dreaded letter), 2026-12-05:
   - **Labels:** the slots read **Aim · How · I expect · Doing · Came back · So · Then** under every lens ("Next" would clash with a stop's "Next I will…"); a lens changes the prompt wording inside a slot, never the label.
   - **The means is the run's outline:** How names it, Doing shows its steps; a person edits them in place (this goal's copy, Revision 71); keeping is offered when a goal ends and right after a change that worked; How offers the person's own ways first, then the library's, by the unit's kind.
   - **Where it lives:** built first on Goals' page, as an outline component rendered through the view layer, then moved into pads when the shared document surface lands.
   - **Goals already started** keep running as they are; an old skeleton is just a means, so one can later reopen as a unit with nothing lost. D15 is fixed first.
   - **Three rules added** (rules 10 to 12 below).

7. Building it, 2026-12-05 (after mock v3):
   - **On the engine:** How is a routine and Doing is its run. A list step is an In any order block (map) or a For each with carry (fold), a stop is a wait, Open it up is a part goal (`partOf`). Goals adds only what the engine lacks: I expect, So, the lens and leftovers.
   - **This round is slices 1 and 2:** the unit as pure domain, then Goals' page rendering a new goal as the unit, with Doing as the run's outline. Miguel tries it before list items, the partial So and Then are built.
   - **A new goal's How is today's skeletons** (Make, Find out, Decide), shown as the outline and editable in place, with the person's kept ways offered first.
   - Mock v3 settled the outline's look (§9 question 1): the step being worked is open, done steps and finished parts fold to one line each, and Came back is a count with Show all.

8. Review at integration points, 2026-12-05 (Miguel: "I wouldn't want this to be form-driven … every instruction encodes a methodology … iteration and review are just natural strategies by which the user can ensure that they're progressing towards their outcome and produce more work or identify gaps"):
   - **Instructions, not questions.** I expect and So are asked for as instructions ("State what this will show, before it starts"; "State what it all comes to, against what was expected"), per lens. "What I'd change" is not a question either: it is what a review gives.
   - **Review is a suite of strategies, not one routine.** Each is a routine of instructions with clear inputs and outputs, under the library's Review heading (ids `review-…`): Expected against got, After-action review, Five whys, Plus and delta, Keep, stop, start, Look at it cold (a wait), Ask someone to look (a wait). Each takes what a unit has (`aim`, `finding` from Came back, and `hypothesis` from I expect, which Expected against got needs) and gives four things: **what it all comes to** (`claim`, which becomes So when So is empty), **the work still open** (`next step`, each one a goal of its own, part of this one), **what to keep** (`strength · method`) and **what to change** in how the work is done (`doubt · method`, each proposed as a change to the way: a step chosen, then what changes, kept only on Keep, with Undo).
   - **Offered where they are needed.** A unit offers review once something has come back. The person's own reviewing routines come first, then the library's. A review runs as a part of the goal, so it can be left halfway and ended like any part. The work it leaves open comes back into Came back when it is done, where it can be reviewed again: the same unit at every depth.
   - **Library authorship** (Miguel: "I add them, telling it first"): routines are added to the shipped library by this session, and the ThinkPad session is told first.

9. The general routine is a routine, 2026-12-05 (Miguel: "So this still seems like a checklist template. Where's the procedurization of this?"; then "Yes, as drafted"). Supersedes the slot fields of decisions 7 and 8:
   - **`goal-investigate` ("Work it out") in the library**, taking `aim` and giving `claim` (with what the way made, and what to keep and change in how the work is done). Its steps are instructions like every other routine's: state what working on the aim will come to before starting (`hypothesis`); decide how to go about it (each option a routine: Make it, Find it out, Decide it, each ending on what it found, `finding`); run it; decide how to review what came back against what was expected (each option one of the review strategies); run it; decide whether any of the work still open has to be worked out first (Work out what is still open, or Settle it on what came back); then decide what next (Send it up, Rewrite the aim, Go about it another way).
   - **Recursion is a call.** Work out what is still open goes through each piece of work and runs `goal-investigate` on it, in the same run; Rewrite the aim and Go about it another way run it again on the new aim or the same one. The engine's depth limit bounds it.
   - **The seven slots are a view.** Aim is the title; I expect, How, Doing, Came back, So and Then are labels the page lays over the routine's steps, in the lens's words. Goals keeps only the lens. The page has no boxes or buttons of the unit's own: it walks the routine with the step card, as it walks any routine.
   - **Every new goal is worked by it.** What is in the way right now (Start a goal) answers its "how to go about it" decision, so that is not asked twice. Goals started before keep their skeleton.
   - **Judgement calls, for Miguel to overrule:** "done enough" is asked by the way that uses it (Shape it), not by the general routine; the guess is the first step, before the way is chosen (a decision's routine runs on the row right after it); the person's own ways are reached through Change how this goes, not yet as options of the decision.

10. The slot fields and buttons built after decision 7 (I expect and So boxes, the review offer and its parts, Then's buttons, list items worked by Got it / Away / Open it up) are withdrawn. The review strategies stay, as the options of the general routine's review step.

11. A base level that is sufficient on its own, 2026-12-05 (Miguel: "the baseline routine offers a general abstraction for how to recursively break down problems to the point where it can produce work, meaningful work that always is structurally relevant to its parental problem … the option to work at the abstraction that feels comfortable … is necessary"; and "every step of the generalized routine, if it can't recursively break down without abstracting, without drilling down, there's a problem"). Supersedes decision 9's routes as required parts.
   - **No decisions (Revision 99, Miguel).** Splitting is a step that picks out what is too big; empty, the recursive call over it has nothing to do and the routine goes on.
   - **An investigation that improves itself (Revision 98, Miguel).** Hypothesis, plan, carried out, results, evaluation, then the routine applied to its own result while anything falls short of done; empty is done. The plan is the split's parts.
   - **Questions (Revision 97, Miguel).** Raising the questions is a step of the routine, after what done means: each is worked out as a goal of its own and what they come to feeds the guess; none raised, it is skipped like a call over nothing. Any list may be empty and stand for none.
   - **The test.** Every step of `goal-investigate` can be answered as it stands. Its practice is a breakdown to drill into when wanted (a way offered on the step), never a required part. The routine is enough on its own to break any aim down recursively.
   - **One output per step; a breakdown culminates in it.** Every breakdown of a step, a way drilled into or a call of the routine on smaller aims, ends by giving that step's output. Inside it, values may be of any kind; its last step integrates them into the parent's output (map, then reduce). A for each is always followed by a step that reads what it collected.
   - **The steps.** (1) What done means: `criterion · done`, as points that can be checked (its own step, since later steps read it). (2) The guess: `hypothesis`, point by point. (3) How big: can it be done directly, in one sitting? **Do it** (one step giving `finding`; Make it, Find it out and Decide it are breakdowns of it) or **Split it** (the parts, each an aim that stands on its own and says what it gives the parent; a part added for each point of done no part covers; each part started as a goal of its own, worked by the same routine; then put together into `finding`). (4) Look back: the gaps, `claim`, `next step`, `doubt · method`, one output each, with the review strategies as breakdowns of the step each serves. (5) Whether what is still open matters now (map and reduce again). (6) What next: send it up, rewrite the aim, or go about it another way, passing on `doubt · method`.
   - **Start a goal asks only for the aim.** What is in the way right now is no longer asked: the kind of work comes up only when the person drills into Do it.
   - **Parts are goals of their own** (`partOf` the parent's split step), each listed on Home with its parent named; the parent waits on N parts. The split step ends when every part has ended, or by Put together now (parts still open stay open as goals of their own) or Set aside the rest. A part set aside or removed gives nothing: put together goes on without it and the look-back lists what done still lacks. Setting the parent aside sets its open parts aside in the same write, with one Undo (D15).
   - **Order of work:** a pilot first (steps 1 to 3 with Do it and Split it, a plain look-back, Then as before, the map-and-reduce check in `starters.test`), tried on the phone; then the review strategies and other breakdowns reworked to end on one output.

Everything else is proposed. Sections 3 to 7 of the earlier version (kinds of stuck, verdict chips, a menu of changes) are replaced by this one; their findings are kept in §9 and §10.

## 1. The problem it solves

A goal today runs a fixed skeleton (`goal-make` and the ways it calls, `src/engine/libraryContent.ts`). Played through with a real goal ("decorate my Gatorade jug"), it showed:

- **Recursion is declared up front, not met.** `goal-look` and `goal-fix` ask "the smaller ones first, *empty if none*". A person has to predict sub-problems before meeting them.
- **Hidden conditionals.** "Empty if…" quietly decides whether a loop runs, so a sequence reads as a form with settings.
- **Values connect by name from a research vocabulary** (`finding`, `quote`, `counterpoint`, `criterion · done`). What a maker makes (a look, a list of materials) has no routine that gives it, so "I'm not sure yet" offers poorly fitting ways. A non-answer ("Somewhere on etsy") was quoted downstream as if it were an answer.
- **Ways lean on each other's outputs** (`way-rough` needs three values from `way-shape`), so they are not independent parts.
- **Integration exists for Find and Decide** (`way-together`, `way-fit`, `way-choose`) **but not for Make**; reorientation and re-strategy happen only at the end of a skeleton or on a separate screen.
- **Depth is hidden.** A call replaces the screen, so "how did I get here?" has no answer.

## 2. The unit

Everything is one unit, the same at every depth:

```
investigate(aim, input):
 1 AIM        What must this give, and how will I know it's enough?        goal · done-when
 2 MEANS      How I'll go about it: a strategy, which is a routine          (mine or the library's)
 3 GUESS      What I expect it to give                                     hypothesis
 4 RUN        The means, step by step                                      experiment
              a step that produces a list → each item is investigate(item)     map (recursion)
              or, if the means says so, each item worked in turn on one thing  fold
              a step that produces nothing → nothing to map; go on
              stops happen here, each with "next I will…"
 5 EVIDENCE   What came back, item by item, beside the guess
 6 WEIGH      All of it, against the aim and the guess → one line            reduce · evaluation
 7 REFINE     leftovers → back to 4 for them                                refinement
              the aim was off → rewrite 1 (the old one kept)
              the means didn't serve → swap 2
              otherwise → return the line
goal = investigate → investigate → …   each one's line is the next one's input
```

**The recursive invariant.** Every unit has these seven slots in this order. Every piece of work a unit produces is a unit of the same type. Every unit returns one line, which its parent receives as evidence. A framing, lens or screen may change the words; it may never change this.

## 3. Rules

1. **No menus.** A judgment is either a step's content ("what would I need to know?" → a list) or happens at WEIGH and REFINE, the only places the person decides anything, and always shown.
2. **Recursion only where work appears.** A list item opens a unit; a step that produces nothing opens nothing (Soar: no impasse, no substate).
3. **A small unit shrinks to *guess → result*.** All seven slots appear only when its run produces work.
4. **Map or fold is set by the means, not chosen at run time.** "Read each source" maps; "apply each fix to the draft" folds.
5. **WEIGH always runs, over nothing if need be,** so nothing is skipped silently. The only loop is leftovers back to RUN, and it is shown.
6. **A unit exists only for its parent.** It opens knowing what it is for; if the parent's step is answered another way, reframed or set aside, the unit is set aside with it in the same write, one Undo for the tree (the lifecycle rule; roadmap D15).
7. **Stops keep context.** Every stop leaves "next I will… (when, where)"; Home shows one row per goal, with the deepest open unit, its path and the resume line, unchanged on return.
8. **The path is always visible;** past about three levels the app suggests weighing up rather than going deeper (an inference, not a measured limit).
9. **Expectations are rewritten when evidence arrives,** not carried over (mock v2).
10. **So can run on what is back.** Units still out stay as leftovers; a goal is not blocked waiting on other people (the party).
11. **An item is listed with its guess on one line** ("Does it slow onboarding? — yes"), which keeps an expectation per mapped item without a separate box.
12. **A unit asks only for the slots its work uses.** No How when there is nothing to choose, no list when nothing is produced (the dreaded letter: aim, I expect, doing, so).

## 4. Means are the person's

A means is a routine. The library supplies defaults; a person keeps, changes or writes their own ("my Find out" can be just "look on Etsy"). REFINE can swap a means mid-goal; the look back at the end offers to keep what was changed. The fixed parts are the seven slots and the rules; the means are personal.

## 5. Lenses

A lens is a vocabulary laid over the seven slots: a view of the unit in words (Revision 79: a routine knows nothing of presentation; views are defined elsewhere).

| Slot | Investigation | Workshop | Dialogue | Expedition | Kata |
|---|---|---|---|---|---|
| Aim | question · what would settle it | brief · what "good" means | what I'm asking | destination | target condition |
| Means | method | approach | line of reasoning | route | plan for the next experiment |
| Guess | hypothesis | intent | my position | expected arrival | I expect… |
| Run | experiment → sub-inquiries | studies, sketches → sub-pieces | reasons, objections → sub-questions | scouting, detours → sub-legs | experiments → obstacles |
| Evidence | findings | what the work shows | what each settled | field notes | what happened |
| Weigh | conclusion | crit | synthesis | reckoning | what I learned |
| Refine | revise hypothesis or question | revise, or rethink the brief | follow-up, reframe | re-route | next target |

Proposed defaults: each unit starts in the lens that suits its work (make → Workshop, find → Investigation, decide → Dialogue, learn → Kata); the person can switch any unit's lens with a tap; only words change; the slots keep their order and position, so the shape is recognisable through any lens. A contract lens (precondition, call, postcondition, retry) suits the Routines editor's technical view, not Goals.

## 6. The essay through it

```
investigate("Does remote work make teams worse?")                         lens: Investigation
 AIM     1,500 words my class can't easily dismiss · by Friday
 MEANS   my essay method: gather → shape → draft → review
 GUESS   "Worse for new people, fine for experienced teams"
 RUN
  ├ investigate("What would I need to know?")                              → 4 unknowns (map)
  │   ├ investigate("Does it slow onboarding?")  guess yes · look ⏸ → "two studies, slower ramp-up"
  │   ├ … three more, some just guess → result
  │   WEIGH → "worse for onboarding; neutral on output; unclear on trust"   LEFTOVER: trust
  │   REFINE → trust back into RUN → "trust drops without in-person time"
  ├ investigate("Shape it")     claims → support and objection each → WEIGH → thesis + gaps
  ├ investigate("Draft it")     lens: Workshop · write ⏸ → "rough draft; trust section hardest"
  └ investigate("Review it")    FOLD each problem over the draft → WEIGH against AIM
 EVIDENCE   the four lines that came back
 WEIGH      against the guess: sharper. "Remote work costs new people and trust, not output"
 REFINE     nothing left over → done
```

The jug has the same shape: "What will it look like?" produces a find-out (Etsy ⏸) whose WEIGH gives the look; "What do I need?" produces the paint question, whose experiment (the cap ⏸) comes back as evidence for vinyl.

## 7. Where it meets what exists

- **Engine:** `for each` is map; `for each` with `carry` is fold (`goal-fix` already folds a draft through fixes); `wait` is a stop; a call is a means. Missing: WEIGH as a required, visible step after every map; leftovers flowing back to RUN; a unit's seven slots as fields.
- **Library:** most `way-*` routines become default means almost unchanged. `way-together`, `way-fit`, `way-choose` and `way-plain` are reducers (WEIGH strategies). `way-guess` folds into GUESS, `way-fresh` into the evidence of a draft, `way-done` into WEIGH against the aim. `goal-fix` and `goal-look` dissolve: the unit does their recursion. See §10 for the full fit.
- **Goals today:** `partOf` (a step worked as a goal of its own) is the mechanism a sub-unit already has; Change how this goes (`src/goals/change.js`) becomes REFINE's swap of a means.
- **ThinkPad:** drill and resolve is the same descend-and-return in a pad (`docs/convergence-proposal.md`).

## 8. Grounding

Three research passes (2026-12-04; write-ups kept with the session, to be committed as reports with the final draft). The fields converge on the same loop:

How the slots are grounded: AIM is TOTE's test and Toyota Kata's target; MEANS is the method of hierarchical task networks, kept apart from the task; GUESS is PDSA's prediction, Peirce's abduction, Popper's tentative theory; RUN is TOTE's operate and the experiment, a sub-unit is Soar's sub-goal; EVIDENCE is induction and Schön's back-talk; WEIGH is PDSA's study and the After Action Review, with Toulmin and Minto (the parent's answer is the "so what" of its evidence); REFINE is Popper's P1 → P2, Lakatos' progress or patching, Schön's reframing.

- **Cognitive science and AI:** TOTE (Miller, Galanter & Pribram 1960); Newell & Simon's means-ends analysis; Soar's impasse-driven subgoaling (four impasse types: tie, conflict, constraint failure, no change; a substate ends when its impasse is resolved, or when a higher level makes it irrelevant; only its results survive, and chunking learns only from a resolution); Pólya (solve a simpler or related problem; look back); Schoenfeld (control and self-monitoring; "what am I doing, why, does it help?" is a paraphrase); ACT-R's dropped goal stack and Cowan's working-memory limit (show the path, limit depth); Altmann & Trafton (resume from cues set on leaving); hierarchical task networks (task apart from method).
- **Inquiry and reflective practice:** Dewey's pattern of inquiry (five phases in the SEP's reading); Peirce's abduction, deduction, induction; Popper's P1 → tentative theory → error elimination → P2; Lakatos (progress or patching); Schön (reframing, the situation's back-talk); IBIS (question-rooted trees); Minto and Toulmin (a parent's answer as the "so what" of its children, with what would overturn it).
- **Practice:** PDSA (Deming: plan with a prediction, then study by comparing; reported failure mode: cycles run without prediction or iteration) and Toyota Kata (current card: what are we trying to achieve, where are we now, what's in our way, what's our next experiment and what do we expect, when can we see what we learned); the After Action Review (commonly given as expected, happened, why, what next; not checked against Army doctrine); Lean Startup (scheduled pivot or persevere); Cynefin (a sub-problem may need a different kind of loop); Masicampo & Baumeister 2011 (a specific plan for when and where to resume quiets an unfinished goal) and Gollwitzer & Sheeran 2006 (if-then plans raise follow-through).

**Evidence quality (source check, 2026-12-04):** read on the page and confirmed: Soar's impasses and substate removal (Soar manual); ACT-R's goal stack dropped (Altmann & Trafton 2002 on Anderson & Douglass 2001); resumption cues set before leaving, and changed cues hurting recovery (Trafton et al. 2003; Hodgetts & Jones 2006); Peirce, Popper and Lakatos (SEP); Schön's back-talk and surprise; Deming's PDSA prediction. Confirmed only from summaries: TOTE, Pólya, Cowan, Gollwitzer & Sheeran (d = .65), Masicampo & Baumeister, Leroy, Taylor et al. 2014, Sio & Ormerod. Unverified: Schoenfeld's exact questions and his share of failed attempts (not cited here), the After Action Review's four questions as doctrine, Ohlsson 1992. PubMed Central served a captcha and was not read.

## 9. Open questions

1. How the outline component looks on Goals' page, settled by mock v3 (the essay and the party).
2. The depth nudge: about three levels is an inference; the worked examples reached three naturally and stayed readable.

## 10. Fresh review (2026-12-04)

A reviewer with no part in the design read the proposal, the library and the lifecycle rule, and played five personas through it (a maker at the gym, a student, a job decision, a guitar learner, someone low on energy who abandons halfway). Summary:

- **Right shape.** Meeting a sub-problem when stuck fixes what the jug lacked. The stop, the resume line and the visible path did real work in every run.
- **Adopted (Miguel):** (1) EXPECT every pass, pre-filled; compare and decide merged into one row of verdicts, with "closer" added; (2) what is in the way split into work (opens a card) and moves on the problem (beside the pivots), with Practise, Wait, Do it and Something else added; (3) a whole tree is set aside together with one Undo, and Home shows one row per goal (today's code already breaks this: roadmap defect D15); (4) a card's own kind is its work, so a sub-card opens only for a different question; (5) the card's fields are explicit.
- **Library fit.** Most `way-*` routines become default strategies nearly unchanged (`way-sketch` for no ideas, `goal-decide` for Choose once its "Empty if none" is a choice). The reflection routines merge into the fixed phases, keeping their best wording: `way-guess` into EXPECT ("I'd change my mind if…"), `way-fresh` into COMPARE for a draft, `way-done` into END ("compared to nothing, not to perfect"). `goal-fix` and `goal-look` dissolve into the loop; `way-shape` dissolves into DONE WHEN, a Find out card and Break it down; `goal-make` becomes suggested top-level steps. No default strategy exists yet for a simpler problem, Break it down, Wait, Practise, or changing DONE WHEN.
- **Still open:** the card header is six to eight lines at 390 px.
