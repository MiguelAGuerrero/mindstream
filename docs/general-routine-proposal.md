# The general routine: one loop for working any problem, at any depth

**Status:** proposal, 2026-12-04. Follows `docs/convergence-proposal.md` (Revision 80). Built up in conversation with Miguel from the Gatorade jug report; grounded in three research passes (§8). **Decided by Miguel:** this is the general routine he is after; the prediction step stays, because inquiry needs a reflection step that keeps the person engaged with the method. Everything else here is proposed.

## 1. The problem it solves

A goal today runs a fixed skeleton (`goal-make` and the ways it calls, `src/engine/libraryContent.ts`). Played through with a real goal ("decorate my Gatorade jug"), it showed:

- **Recursion is declared up front, not met.** `goal-look` and `goal-fix` ask "the smaller ones first, *empty if none*". A person has to predict sub-problems before meeting them.
- **Hidden conditionals.** "Empty if…" quietly decides whether a loop runs, so a sequence reads as a form with settings.
- **Values connect by name from a research vocabulary** (`finding`, `quote`, `counterpoint`, `criterion · done`). What a maker makes (a look, a list of materials) has no routine that gives it, so "I'm not sure yet" offers poorly fitting ways. A non-answer ("Somewhere on etsy") was quoted downstream as if it were an answer.
- **Ways lean on each other's outputs** (`way-rough` needs three values from `way-shape`), so they are not independent parts.
- **Integration exists for Find and Decide** (`way-together`, `way-fit`, `way-choose`) **but not for Make**; reorientation and re-strategy happen only at the end of a skeleton or on a separate screen.
- **Depth is hidden.** A call replaces the screen, so "how did I get here?" has no answer.

## 2. The idea in one paragraph

There is one general routine, the same at every level: orient, say what is in the way, expect, work, compare, decide. What is in the way, by its kind, opens a sub-problem that runs the same routine one level down and returns one line. Each pass produces a line that either moves the problem toward done or prompts a pivot. The routine is fixed; *how* a person finds out, chooses or tries is their own strategy, which they shape by using it and can keep.

## 3. The routine

Every level is a card. Its header always says where the person is:

```
Goal › What will it look like? › What styles do I like?      the path (about 3 deep at most)
FOR:        unblocks "What will it look like?"
DONE WHEN:  I can name 2–3 things I like
WORKING ON: I don't know → Find out · pass 2
```

The loop at a card:

```
1 ORIENT      What am I answering, what is it for, what counts as done?  (asked once, editable)
2 IN THE WAY  nothing → answer it
              I don't know         → Find out
              I can't choose       → Choose
              I haven't tried it   → Try it            (may stop: done away from the app)
              It's too big         → Break it down
              I have no ideas      → A simpler or related problem
              It's the wrong question → Reframe
              (each opens the same card one level down, FOR this step)
3 EXPECT      "I expect…"                                    one line, every pass
4 WORK        the person's strategy for that kind → one line
5 COMPARE     What happened, against what I expected? Settled / new question / didn't help
6 DECIDE      the control check: what am I doing, why, does it help?
              settled      → return the line up; the parent reviews it (in the spirit of an After Action Review: what I expected, what I got, why, so…)
              new question → work it one level down, or replace this question
              didn't help  → go again, or pivot: reframe · change strategy · change "done" · set aside
              after a few passes with nothing new, the app asks: progress, or patching?
END           at the top, DONE WHEN is met → the final line lands in the pad; look back; keep the method if wanted
```

Rules:

1. **One question, one box, one line out.** A card's output is the line its last DECIDE returns.
2. **A child exists only to unblock its parent's step.** It opens knowing what it is for and what counts as done. If the parent's step is answered another way, reframed or set aside, the child is no longer needed and is closed with it (the lifecycle rule in `CLAUDE.md`).
3. **No conditionals in a routine.** The sequence never branches on an empty box. Choosing what is in the way is a diagnosis made by the person at a step, not a branch written in advance.
4. **A step stays open until it is answered.** Several passes, and several sub-problems, can sit under one step in order. That is how iteration shows.
5. **Values pass by position.** A card sees its parent's question and every line above it in the outline. Type names (picture, decision) are labels on lines, not wiring.
6. **Every stop leaves a resume line**: "Next I will… (when, where)". A stopped card is *incubating*, listed on Home under its path, and on return shows the goal, the path, the last line and the note, unchanged.
7. **The path is always visible.** Past about three levels, the app suggests going up or reframing rather than going deeper. (Three is an inference: Cowan's limit concerns items held in attention, not how deeply goals nest.)

## 4. What is fixed and what is the person's

- **Fixed (the method):** the loop, the kinds of stuck, the card header, EXPECT and COMPARE, the control check, the pivots, the resume line.
- **The person's (strategies):** what *Find out*, *Choose*, *Try it* and the rest actually do for them. "My Find out" can be four steps (guess, where, look, what I saw) or one ("look on Etsy"). The shipped library becomes the default strategies.
- **How strategies are shaped:** by use. A skipped or changed step in a pass is noted; after a pattern, the app offers "keep this as how I find things out" (Revision 76's keep-as-a-way, applied per kind). They can also be written out ahead.
- **Why the reflection is fixed:** EXPECT, COMPARE and the control check keep the person engaged with the method. That engagement is how they decide what is working, what to keep, and whether to keep it in the app or in their own head (Miguel).

## 5. A routine is a script; a goal is a session

A routine is turns of the loop written down ahead (the old Make skeleton: look → need → rough → good enough). A goal in progress is the loop run turn by turn. Keeping a way of working is saving part of a session as a script. Both run on the same card.

## 6. The jug through it

```
Decorate my Gatorade jug                      DONE WHEN: it's mine and survives the gym
1. What will it look like?                     IN THE WAY: I don't know → Find out
   └ What styles do I like?                    FOR: step 1 · DONE WHEN: 2–3 things I like
       EXPECT  Etsy will have a few I like
       WORK    (my Find out: just look on Etsy) ⏸ stop · resume: "after the gym, browse 'custom gallon jug'"
       COMPARE more than I expected; settled
       → "neon drips, name decals, matte"
   COMPARE (back at 1) three things, not a look → IN THE WAY: I can't choose → Choose
       → "matte black, neon green drip, my name"   settled ✔
2. What do I need?                             IN THE WAY: I can't choose (paint or vinyl)
   └ Paint or vinyl?   IN THE WAY: I don't know if paint chips → Try it
       EXPECT  paint will hold   ·  WORK paint the cap ⏸  ·  COMPARE chipped after one wash: surprise
       → "paint chips; vinyl for the base"
   → "black vinyl sleeve, green pen for the drip, name decal" ✔
3. Make a rough one        Try it ⏸ → "done; drip uneven"
4. Is it good enough?      COMPARE against DONE WHEN: not yet → Try it (stencil) → "yes"
END  "Matte black, neon drip, my name. Survives the gym."   look back: keep "my Find out = look on Etsy"? yes
```

## 7. Where it meets what exists (to be checked by the review)

| Today | Under this routine |
|---|---|
| `goal-look`, `goal-fix` (recursion by a list of "smaller ones first") | Default strategies for *Find out* and for fixing under *Try it*; the list becomes optional, not the way recursion starts. |
| `way-question`, `way-guess`, `way-where`, `way-read`, `way-ask`, `way-count`, `way-try`, `way-together` | Candidate strategies for *Find out* (and `way-try` for *Try it*). `way-guess` overlaps EXPECT. |
| `way-options`, `way-try-on`, `way-choose`, `way-weak` | Candidate strategies for *Choose*. |
| `way-shape`, `way-rough`, `way-fresh`, `way-better`, `way-sketch`, `way-done` | Make strategies; `way-fresh` overlaps COMPARE; `way-done` overlaps the END check against DONE WHEN. |
| `way-plain`, `way-fit`, `way-back`, `way-other-side`, `way-write` | Integration and checking strategies, usable at COMPARE or at a parent's review. |
| `way-change` | The look back at END. |
| `aim · revised`, `question · revised` | Reframe, available at any DECIDE, not only at the end. |
| Goals' "Change how this goes" (`src/goals/change.js`) | Change strategy, as a pivot at DECIDE. |
| `partOf` (a step worked as a goal of its own, Revision 70) | The mechanism a sub-problem card already has. |
| ThinkPad drill and resolve | The same descend-and-return, in a pad (`docs/convergence-proposal.md`). |

## 8. Grounding

Three research passes (2026-12-04; write-ups kept with the session, to be committed as reports with the final draft). The fields converge on the same loop:

- **Cognitive science and AI:** TOTE (Miller, Galanter & Pribram 1960); Newell & Simon's means-ends analysis; Soar's impasse-driven subgoaling (four impasse types: tie, conflict, constraint failure, no change; a substate ends when its impasse is resolved, or when a higher level makes it irrelevant; only its results survive, and chunking learns only from a resolution); Pólya (solve a simpler or related problem; look back); Schoenfeld (control and self-monitoring; "what am I doing, why, does it help?" is a paraphrase); ACT-R's dropped goal stack and Cowan's working-memory limit (show the path, limit depth); Altmann & Trafton (resume from cues set on leaving); hierarchical task networks (task apart from method).
- **Inquiry and reflective practice:** Dewey's pattern of inquiry (five phases in the SEP's reading); Peirce's abduction, deduction, induction; Popper's P1 → tentative theory → error elimination → P2; Lakatos (progress or patching); Schön (reframing, the situation's back-talk); IBIS (question-rooted trees); Minto and Toulmin (a parent's answer as the "so what" of its children, with what would overturn it).
- **Practice:** PDSA (Deming: plan with a prediction, then study by comparing; reported failure mode: cycles run without prediction or iteration) and Toyota Kata (current card: what are we trying to achieve, where are we now, what's in our way, what's our next experiment and what do we expect, when can we see what we learned); the After Action Review (commonly given as expected, happened, why, what next; not checked against Army doctrine); Lean Startup (scheduled pivot or persevere); Cynefin (a sub-problem may need a different kind of loop); Masicampo & Baumeister 2011 (a specific plan for when and where to resume quiets an unfinished goal) and Gollwitzer & Sheeran 2006 (if-then plans raise follow-through).

**Evidence quality (source check, 2026-12-04):** read on the page and confirmed: Soar's impasses and substate removal (Soar manual); ACT-R's goal stack dropped (Altmann & Trafton 2002 on Anderson & Douglass 2001); resumption cues set before leaving, and changed cues hurting recovery (Trafton et al. 2003; Hodgetts & Jones 2006); Peirce, Popper and Lakatos (SEP); Schön's back-talk and surprise; Deming's PDSA prediction. Confirmed only from summaries: TOTE, Pólya, Cowan, Gollwitzer & Sheeran (d = .65), Masicampo & Baumeister, Leroy, Taylor et al. 2014, Sio & Ormerod. Unverified: Schoenfeld's exact questions and his share of failed attempts (not cited here), the After Action Review's four questions as doctrine, Ohlsson 1992. PubMed Central served a captcha and was not read.

## 9. Open questions

1. The six kinds of stuck: right set, right words?
2. How strategies are offered and kept (by use, ahead, or both), and how a person sees and edits "my Find out".
3. Where the card lives: in a pad (convergence proposal) or on Goals' page first.
4. What happens to goals started on the old skeletons.
5. The depth nudge: about three levels is an inference, not a measured limit.
