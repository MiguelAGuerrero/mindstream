# What Mindstream is converging on

**Status:** proposal, 2026-12-03. Nothing in it is decided. Raised by Miguel after a goal ("I want to decorate my Gatorade jug") felt like a form instead of a way of thinking. Follows roadmap Revision 79 and `docs/views-and-document-surface-proposal.md`.
**Purpose:** say what the tools have in common, so they stop being separate philosophies that overlap and become one idea applied to different kinds of work. This sharpens the identity; it is not meant to overturn it.

## 1. What went wrong with the jug

Steps followed: "I need to make it happen", aim "A customized G gallon jug", then the Shape it way (`way-shape` in `src/engine/libraryContent.ts`).

- Shape it asks five planning questions in a row: who it is for, examples, the big parts in order, limits, and what "done enough" means. That is a form.
- To "Things I've seen that have something I want", the honest answer was "Somewhere on Etsy", which means *I would have to go look*. Goals stored it as the answer and quoted it in the next question: "With 'Somewhere on etsy' in mind, the big parts are, in order…", which makes no sense.
- There was nowhere to stop, go look, come back with what was found, and decide from it. The real block was "I don't know what I want it to look like". Nothing helped that converge to a line the rest of the goal could use.
- "I'm not sure yet" offers ways of working beside the step. It does not turn the stuck step into the next problem to solve.

## 2. The loop every tool already is

Miguel, distilled and confirmed:

> A goal is a problem worked through recursively. Each level down is a sub-problem that has to be solved or addressed, and it produces an output that feeds back into its parent. At each parent there is an integration point: the results that came back are judged against the parent problem, and that gives the decision about how to move forward.

Written as a loop:

```
work(problem):
  answer it now                   -> one line: the output; the parent takes it in
  something has to happen first   -> open a sub-problem (find out / choose / do), work(that)
  it happens away from here       -> stop; it waits, listed, until I come back with what I found
  outputs came back               -> integration point: answer the problem, open another sub-problem, or change it
```

This is the identity's own `resolve(thing)` (roadmap §1), with two things made explicit: the **stop point**, and the **integration point**.

Every tool is this loop applied to a kind of work:

| Tool | The problem | Going down | What comes back up | Integration point |
|---|---|---|---|---|
| ThinkPad | a question in a pad | drill a passage into a thread | the thread's resolution replaces the passage | Reflect, then Resolve |
| Focus | a focus | Decompose into smaller focuses | a takeaway | finishing the focus |
| Goals | an aim | a step worked out as a part (`partOf`) | the part's output, offered in the step's box | the next step (in practice, none) |
| A move or pipe (Revision 79) | a passage | the routine's prompts, each slot open to its own move | the last step's text | the passage it was called on |
| Routines | the method itself | a call, a step broken down | what the routine gives | the step that called it |

Goals is the one that does not yet run the loop: its depth comes from a fixed sequence, not from the person's own sub-problems.

## 3. The proposal

1. **ThinkPad is the medium.** All decisions, outputs and thoughts land on its surface, and context stays where it was made. Its job is to be the place where thinking is held and comes together over time.
2. **The other tools generate onto it.** Goals, Focus, routines and moves are structured, recursive ways of producing text. What they produce lands in a pad, where it can be resolved, worked on, revised or refined like anything else written there.
3. **A goal is a line in a pad.** It is put in at a place in a pad. Its sub-problems are threads under it, its outputs are what those threads resolve to, and its integration point is the goal's own passage taking them in.
4. **Views lay it out.** What a generator produces can show as text or through the views being built (Revision 79).
5. **The structure reacts to choices; there is no AI.** "Computational" means routines and views shape what happens next and how it is laid out.
6. **A step's output is one line of text**, for now.

### Like Obsidian

Obsidian's plugins are independent and never reach into each other, yet they all work on one medium, the notes. Mindstream can be read the same way:

- **The tool contract (§4.1) stays.** A tool owns its state and never reads or writes another tool's data. The tools meet in the medium, not in each other.
- **What changes is where the outputs live.** Today each tool keeps its own record and ThinkPad is one tool among peers. Under this proposal, the lasting record of thinking is in pads.

## 4. What this touches

These are rereadings, named so that each is chosen on purpose:

| Settled | Reading under this proposal |
|---|---|
| Identity §1: "a suite of tools", "independent" | Still independent. They are generators that share one medium, rather than a suite of peers. |
| §4.1.1: a tool "never requires another tool to be present" | Open. Can a goal exist outside a pad? (question 1) |
| Focus usable without ThinkPad; "the runner does not grow a document" | Focus keeps its stepper. What it produces may land in a pad (question 1). |
| Revision 79 recommendation: shared code, never shared documents | Reversed for outputs: they land in the pad where the work started. Tools still keep their own working state. |
| Goals' page and goal records (Revisions 51 to 78) | A goal's work lives in the pad. Its page becomes a list of where goals are (question 2). |

## 5. Open questions

1. **Do Focus and Routines keep their own screens?** Recommended: yes, as places to run or edit. What they produce lands in a pad.
2. **Where are unfinished goals found?** Recommended: Home lists open goal lines and stopped sub-problems across pads; each one opens at its place in the pad.
3. **Goals already started.** Recommended: they keep running as they are; new goals work the new way.
4. **How does a goal start?** Either a few suggested top-level steps (what it looks like → what I need → a rough one → good enough?), or only the aim, with each step added as the person says what is in the way. Recommended: only the aim, with the integration point offering those steps as suggestions when nothing is open.
5. **The integration point itself:** what is shown, and which choices are offered. To be settled by the mock (§6).

## 6. How it will be tested

1. **A clickable mock of the jug, at phone size.** It is a standalone page, not app code. It plays the goal line in a pad: "What will it look like?" opening into a sub-problem, stopping at "Go look on Etsy", coming back with what was found, resolving up, the integration point deciding the next step, and the goal finishing as text in the pad. It passes if the jug resolves to a decision cleanly, and if at each screen it is clear how you got there.
2. **A comparison** of Obsidian, Logseq and Tana: how each makes one shared medium work with structured tools on top, judged against the mock. Done: `reports/convergence-comparables.md`. In short: one medium written into by independent generators has strong precedent (Obsidian's Templater and Tasks), and so do a goal as a tagged line (Tana supertags, Logseq `#Task`) and nested sub-tasks found again by a query. None of the tools read or searched returns a child's output to its parent for the person to judge (the integration point), and none has a stop point; the most a parent gets is a count (`[2/3]`) or an automatic done. To borrow: Home rows that show the parent goal above each stopped sub-problem (Obsidian Tasks users waited three years for that), a `[1/3]` cue on the goal line, a small fixed status set each with an ending, and one encoding of a line with sub-problems shared by Goals, Focus and routines. Risks: scatter, lists that lose the parent, deep sprawl, phone cost, and what happens to open children when a goal ends.

   **Mock:** https://claude.ai/artifact/99DWyovKpTLWaGvovYK44v (private to Miguel); the jug played end to end at 390 px, including a stop, a reload and Home.
3. **Then a first slice**, planned only after 1 and 2: the goal line in a pad, sub-problems as threads, the stop point, and the integration point. Its exit test is the jug flow by hand, plus the leave-halfway check (stop at Etsy, reload, find it on Home, end it).
