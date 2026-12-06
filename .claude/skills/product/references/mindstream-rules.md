# Mindstream rules digest

A compact summary of what is settled, for checking proposals quickly. The sources of truth are:

- `docs/PRODUCT_ASSESSMENT_AND_ROADMAP.md`: identity, tool contract, message, shell, phases, risks. Read its revision notes first.
- `docs/capture-templates-proposal.md`: workflows, the open-item gate, resolution. Read its decisions table first.
- `reports/`: research on comparable apps.

If this digest disagrees with those documents, they win, and this file should be corrected. Last synced with roadmap Revision 86 (plus Revision 90) and proposal decisions 1 to 22.

## Contents

1. What Mindstream is
2. Identity rules
3. The tool contract
4. The message between tools
5. The workspace shell
6. Settled decisions that are easy to get wrong
7. Vocabulary
8. Code conventions
9. Known open questions
10. Outdated documents

## 1. What Mindstream is

A thinking workspace: a suite of independent tools that help one person process and refine their thoughts until they can answer a question, make a decision, or name the next small thing to do. Its bias is small actionable steps as the way to finish big, daunting things.

- **ThinkPad** is a document. You free-write (Stream), freeze the draft (Reflect), drill a passage into its own blank sub-pad, converge it to one idea, and resolve that back up to replace the passage. It holds the context of your thinking.
- **The Focus runner** is a stepper. One focus in view; break it down into smaller ones; finish with a takeaway; park a context that is waiting on something. It is usable on its own, without ThinkPad.
- **Workflows** is the routine library ("Routines" on screen since Revision 46), a tool with its own page (`/workflows`): routines kept in the runbook store, found, edited (Edit, then Save or Cancel) and started there. Asked for steps, it answers with a routine's steps: ThinkPad writes them as headings; Focus runs the routine itself at the step that asked.
- **Goals** (`/goals`, Revisions 51 to 54 and 57 to 59): guided work toward something to make, find out or decide, one step at a time in plain words, on the shared routines and engine. A goal's run is the runbook's, marked `ownedBy` the goal and listed by Goals, not Focus. Design: `docs/goals-design.md`. Revisions 66 to 68 (Miguel): goals nest, and every sub-goal's output feeds its parent; every goal is a production (learning a skill, a move, an event are Make something; Find something out and Decide something stay, as productions of knowledge and of a decision), and skills are learned by closing the gaps the making shows; a goal keeps each answer with its question (`notes`), shows where it is ("1 of 2", "You are here"), and a finished goal's changed aim can start a goal of its own. The strategy catalogue (`reports/goals-strategy-catalogue/README.md`) is proposals, not decisions; Revision 70: a step can be worked out as a goal of its own, of any kind (`partOf`); when done, what it gives is offered in the parent step's box. Revision 75 (built): "I'm not sure yet" lists up to three ways of working that fit the step (`waysAt` in `src/goals/ways.js`, each by its first-person cue), above the three general answers; a way runs as a part (`kind: "way"`, `partOf.need`) and hands back what the step needs; "It's too big" (split) and "I'm waiting on something" (a wait, stood on now, one Undo) change this goal's own copy. Revision 71 (Miguel; built): a change to how a goal goes applies to that goal's own instance of the method; the template stays the same; the instance, and any routine made while carrying the goal out, is the person's. Each new goal copies its method at start (`copyOwned`; routines marked `ownedBy` the goal, not listed in Routines, taking no name); goals started earlier keep the copy they share. Revision 76: Keep as a way of working keeps a goal's own method in Routines under a name; a later goal can start from it. Revision 78 (Miguel): under "I'm not sure yet", each answer to "Right now…" opens the library's strategies of that family by cue (`waysFor`, `FAMILIES`), the ones that fit first, with "None of these" to the old aim screen; a goal's screen says its aim once (title; no kind line; `withoutTitle` drops an opening that repeats it), and the kind, what a way is for, and hints sit under "How this works", after the box.
- **The investigate unit** (Revision 84, Miguel; slices 1 and 2 built): every new goal reads Aim · How · I expect · Doing · Came back · So · Then (`src/goals/unit.js`). How is a routine and Doing is its run, read from the engine, never copied; Goals keeps only `unit` (expect, so, lens). A lens changes the words under a label, never the label. Goals made before keep their screen. Design: `docs/general-routine-proposal.md`.
- **The general routine is a routine** (Revision 86, decisions 9 and 10, Miguel): every new goal is worked by `goal-investigate` (guess, way, run, review from a suite of strategies, the work still open worked out by the same routine, what next), written as instructions. The seven slots are labels over its steps, never fields or buttons of their own; Goals keeps only the lens. No forms, no first-person stems: a step is an operation with clear inputs and outputs.
- **No step starts from nothing; each makes its output in the form what reads it needs** (Revision 87, Miguel). A step needs no breakdown when it applies one named move to one thing already in hand; otherwise a routine produces what it asks for (one method per output for now), offered on the step to drill into when wanted, never required: the step can always be answered as it stands. A step that repairs an earlier step's output ("Rewrite X so that…") means the earlier step left its form loose: fix that step instead.
- **The general routine is enough on its own** (Revision 89, decision 11, Miguel): every step of `goal-investigate` is answered as it stands; a way of doing it is drilled into when wanted, never required. One output per step; every breakdown (a way, or the routine run on smaller aims) ends on its step's output (map, then reduce: `src/goals/mapreduce.test.js`). A split's parts are goals of their own, each its own row on Home naming its goal.
- **The general routine is an investigation that improves its own result** (Revision 95, Miguel): what done means, the questions, a hypothesis, a plan (answered directly or through Plan it), taken directly or split into the plan's steps, the results weighed, then what still falls short. Nothing short is done; otherwise the same routine runs on the result as a goal of its own, and its improved result is what the first goal gives.
- **The general routine has no decisions** (Revision 96, Miguel): every branch is a list that may be empty, and what works on an empty list runs over nothing. Splitting is a step: the steps of the plan too big for one sitting are picked out, each worked out as a goal of its own.
- **The routine editor shows no qualifiers** (Revision 95, Miguel): a value is a type, or other words.
- **Raising questions is part of the routine; an empty list stands for none** (Revision 94, Miguel): after what done means, the questions not yet known are listed and each is worked out as a goal of its own before the guess; none raised, that step goes on by itself. Any list step may come back empty, and what works on it runs zero times: no "or say that none is" on list steps (a single-value step still says so).
- More tools may join.
- **The runbook merge** (Revision 43). Mindstream absorbs the runbook app (repo `wanderment`). Its engine (`src/engine/`, TypeScript, pure, with its own tests) becomes the model for routines and runs: Focus becomes the run view on it, Workflows becomes the routine library, ThinkPad stays, handoff gains an artifact field. Built in eight slices (roadmap Phase 6); slice 1 (the engine) and slice 2 (its IndexedDB database `mindstream_runbook`, the Pinia store `src/runbook/store/runbookStore.js`, and the importer of runbook backups on the unlinked `/runbook` page) are built (Revision 44). Slice 3 (Revision 45): Focus is the run view on the runbook store; `sessionRunStore` is retired and Focus's old contexts were brought in once as runs. Slice 4 (Revision 46): Workflows is the routine library on the same store; the workflow store is retired and the old workflows were brought in once as routines (or the starter routines, into a library never seeded); a workflow's gap line, version and `produces` are routine fields. Slice 5 (Revision 47): handoffs and the shelf live in `mindstream_runbook` beside the runs (moved once from localStorage); a run's step asks other tools and can wait on several requests; replies land as content (an artifact of words or a link) on the step and in ThinkPad's thread; one tap from a waiting step to the item that answers it and back (`asked=`); time is recorded quietly as a run's sittings when the setting is on (off by default).

Phases 0 and 1 are done (Revisions 9 and 13); Phase 2's exit test passed (Revision 27), with tag shortcuts and pins waiting on decisions. Phase 4's exit test passed (Revision 28). Phase 3 is built except the multi-tool layout (dropped); its exit test (a) was not run (Revision 30). What is built (roadmap Revision 8): the runner persists and holds plans of steps with decision steps; the message in §4 is real in `src/handoff/` (a store plus a registry of `want` verbs, not yet the shell's layout, "Send to…" or shelf); bridges exist between ThinkPad, the runner and the library.

Scope for now: one user (Miguel), local-first in the browser, no accounts, no sync, no AI generation. The person does the thinking; the app guides.

Stack: Vue 3, Vite, Vuetify, Pinia, TipTap, IndexedDB. Tests with Vitest. Run with `npm run dev`, test with `npm test`, build with `npm run build`.

## 2. Identity rules

Use these to accept or reject a feature or a new tool.

0. **Text is the interface.** Every tool takes in text that stands for a thought and returns text. A feature needing its own non-text input format is suspect.
1. **One principle, independent tools, one workspace.** Each tool breaks something daunting into pieces small enough to act on and folds results back up, in its own way, with its own state.
2. **Convergence is the gate.** Nothing ascends unresolved: one block, and no open items left undecided.
3. **Fold the result, archive the process.** The parent receives the result only. The working-out stays re-openable.
4. **One level in view.** A cue to where you are, never a permanent parent-and-child split.
5. **The app guides, you execute.** It asks the next question or shows the next step. It never generates the answer. Since Revision 74 (Miguel; the voice is built, surfacing the ways that fit a step is not): prompts are worded in the first person, as the person's own sentences to finish ("I want…", "I believe…"); the app nudges toward what the person's intuition says and never prescribes how to think; at a step it can surface the routines or strategies that would resolve what the step needs.
6. **Results come home.** A result lands at the passage or step that asked for it, however many tools it passed through.
7. **Every session can end in a next small action.** A tool that leaves a bigger pile than you brought is working against the product.

Not, for this horizon: a note vault, an outliner you browse, a general to-do list, a team tool, an AI writer.

## 3. The tool contract

A Mindstream tool:

1. **Stands alone.** Useful opened cold; never requires another tool.
2. **Owns its state.** Its own store, model and persistence. No tool reads or writes another tool's data.
3. **Speaks text through the shell.** It registers what it accepts and marks which of its text can be sent. It never names another tool.
4. **Replies to what it was asked.** A request ends resolved, as a sharper question, or abandoned. Never silently unanswered.
5. **Ends in something smaller.** An answer, a decision, a sharper question, or a next step.

Each tool has one job. ThinkPad does not grow a step-by-step view; the runner does not grow a document. If a pad's content needs stepping through, it is sent to the runner; if a step needs room to think, it is sent to ThinkPad.

## 4. The message between tools

Only two shapes may cross between tools: text, and an ordered list of prompts.

```js
Message = {
  id,
  kind: "request" | "reply",
  text,            // the subject to work on
  context: [],     // optional surrounding lines, outermost first
  steps: [],       // optional ordered prompts: { prompt, produces: "text" | "action" }
  want: null,      // optional neutral verb from the shell's short list, e.g. "think"
  replyTo: null,   // { tool, ref }, opaque to the receiver
  tag: null,       // opaque to the receiver, handed back (e.g. workflow id + version)
  // replies only:
  inReplyTo: id,
  outcome: "resolved" | "question" | "abandoned",
  notes: [],       // plain lines that qualify the result
  artifact: null,  // optional { words?, link?: { name, where } } (Revision 47); only an http(s) link opens
  at: null,        // when the reply was written (Revision 47)
}
```

- **Content, not labels.** A workflow travels as its list of prompts. The receiver looks nothing up and interprets no name or type. Its behaviour follows from the message's shape.
- **The broker is a dumb pipe.** It matches what tools registered, shows a picker when several fit, routes, and returns the reply. It does not expand, translate or classify. Putting logic in the broker was proposed and rejected.
- **ThinkPad's words stay in ThinkPad.** Doubt, claim, question and the tags never go on the wire. ThinkPad shows reply `notes` as caveats; that is its display choice.
- **The test for any new field:** could a tool that has never heard of the sender make sense of it?
- **A routing slip is linear.** Steps on a message are decided up front and run in order. Nesting or branching happens inside the receiving tool, by the person's hand, not in the message.

Named patterns this follows: smart endpoints and dumb pipes; FDC3 and Android intents for matching and picking; Routing Slip, Return Address, Correlation Identifier and Request-Reply from Enterprise Integration Patterns.

## 5. The workspace shell

The one shared thing. It owns:

- **Layout.** Several tools open at once; reopening restores the arrangement and each tool's place.
- **Registry.** What each tool accepts: text, steps (with or without action steps), which `want` verbs.
- **"Send to…"** on every text item, built from the registry. A tool may promote one option to a button by naming a `want` verb.
- **Ask and Send.** Ask expects a result back at the origin; Send is one-way.
- **The shelf.** A workspace tray for text in transit; where one-way sends and orphaned replies land.
- **The workflow library.** A workspace page. Workflows are not a ThinkPad or runner construct.

Caution: when one tool is working on a piece of what another shows, dim the asker down to the item that asked, so there is one place to look.

## 6. Settled decisions that are easy to get wrong

- **"Resolve", not "Complete".** A resolution means understanding was reached, even with room for doubt. Both tools now say Resolve (runner: `resolveFocus`). The stored ThinkPad field `completedAt` keeps its name on purpose; renaming it would need a migration.
- **A pipe is a series of transformations, not a form** (Revision 79, Miguel, 2026-12-04; built in ThinkPad's threads, `src/views/pipe.js`). Each step takes what the step before gave and gives something different; the prompt names an operation on the text in front of it. Steps unfold one at a time: later ones can be read, never answered early. Changing an earlier answer sends the later steps round again (what they held is shown as last time). A form only gathers input before the transformations (not built). No "for each" primitive.
- **Plain steps first; a layout only where it is part of the operation** (Revision 79, Miguel, 2026-12-04). A step-by-step transformation of text is preferred. A step gets a view (two inputs side by side, say) only when its operation needs them seen together, as a comparison does. Never add a view to dress a routine up.
- **Every tool's routines are procedures, and no step is optional** (Revision 79, Miguel, 2026-12-04). Goals and Focus too: each step has explicit inputs and one output and works on what an earlier step gave. A form only structures input for a dedicated output. Where a step that gives one value might have nothing to say, the procedure says so outright or makes it a decision ("It holds / It needs narrowing / It falls"); never "Empty if…". A step that gives a list is different (2026-12-06, see the list rule below): it may give nothing, and what goes through it is then skipped. The library is written this way (`src/engine/libraryContent.ts`, checked in `src/goals/starters.test.js`).
- **A step's words name its operation** (Revision 79, Miguel, 2026-12-04; revises Revision 74). "Say its one claim in a plain sentence", not a first-person stem to finish. The first person was a way of naturalising the procedure in Goals and may have a place, but the routine itself is written as explicit operations. The library is written this way; a step's own answer has a plain name, and only what passes between routines is typed.
- **A step is an abstraction; its practice is written out and drilling in is optional** (Revision 88, Miguel, 2026-12-05; built for ThinkPad's four moves). A step is answered as it stands. Every step also carries its own breakdown (`how`): the practice behind it as steps, ending on the same thing by the same name, each of which can be broken down in turn. Drilling in is one tap ("Step by step") and never required; never write the practice as a call the person must go through. A step that cannot be broken down is a fault in the routine. When writing or changing any routine, write each step's breakdown with it.
- **A step can call a move, a plain thread, or any library routine that is writing only** (Revision 79, Miguel, 2026-12-05; built). The list is in the step ("A routine…"), holds the stored routines and the shipped ones together, and leaves out anything with a wait, a call, a list gone through or a branching decision: that is work beyond writing and belongs to Focus or Goals (`src/runbook/callable.js`).
- **A decision never leads to nothing** (Revision 79, Miguel, 2026-12-04; built in the engine and the library). A decision is chosen from stated options. Prefer passing it on: a step after it takes it and gives the output. Where the work differs, each option is a routine (`routes` on the decision step, a routine-as-value row after it) and every one gives the same named output, which the caller goes on with. Never an option with nothing behind it, never a row switched on or off.
- **A step that gives a list is always part of the routine; what goes through an empty list is skipped** (Miguel, 2026-12-06; revises the last clause of the rule above, which read "never an empty list standing in for 'no'"). Raising questions, doubts or options is a step of the procedure itself, never an optional extra offered beside it; only drilling into how it is done is a preference (Revision 88). When the step gives nothing, whatever works on each of its items (a goal per question) runs zero times, as a function called over nothing does. No decision, and no "say that none", is needed to skip it. The engine already passes a for each over an empty list (P-107).
- **A move runs its routine** (Revision 79, Miguel, reversing "tags do not start workflows" and decision 22; decided; one tap built for a tag that has a kept routine). Each move (Doubt and the like) is mapped to a text routine and is a means of production, not a label: over a passage, or inserted at a line. A tag with no routine is not offered: Doubt ships with one; Expand and Flag do not, so only Doubt and the plain Thread are at a passage.
- **A level ends in a call or a sharper question.** A sharper question is a legitimate result.
- **A move is a pipe** (Revision 79, Miguel; decided, not built). A text routine run on a passage inside ThinkPad: guided prompts, each answer leading to the next, text in and different text out; the output is the routine's last step. Thinking that is only writing is a pipe in ThinkPad; work beyond writing goes to Focus. Called on a passage it opens a thread and resolves onto the passage; called with nothing selected it inserts its output as new text, while writing. A thread can be resolved or have the same moves run inside it. Doubt and Expand are first. A routine knows nothing of presentation: views are general templates with slots, kept apart, stating what they need in takes-and-gives form; a routine fits a view automatically and the person overrides only when ambiguous. Doubt is an example only: build the general means, not one move. Every tool embodies a routine with a clear input and output (Miguel); how that is captured is open. Built on the branch: `src/views/` (a routine as text, Line and Side by side, automatic fit), routine threads in ThinkPad shown through a view with only the last answer resolving up, and one place shape (`asPlace`, `src/place.contract.test.js`). Still proposed: the moves' prompts. The insert control and where an insert's working is kept were settled in Revision 93.
- **A routine runs in line, at a point or on a passage** (Revision 93, Miguel, 2026-12-06; built). While writing, a + beside the paragraph being written opens a searchable sheet of every writing-only routine (stored and shipped, `callableRoutines`). The routine runs in a thread anchored after that paragraph and is given nothing; one that works on what it is given first asks for it ("Write what this works on", `givenFirst`). Resolve writes only its output, as a new paragraph after it. Until then a row there opens the thread. A selected passage (Reflect) gets the same list through "A routine…", resolving onto the passage. Closing the sheet starts nothing.
- **A move runs a routine, tagged or not; a choice may come from a list the person wrote** (Revision 79, Miguel, 2026-12-04; built on the branch). ThinkPad ships four moves: Doubt (tags the passage; one definition with Argue the other side), Find the question, Decide, Weigh options. A step can take its options from the lines written at an earlier step (`optionsFrom`). No option leads to nothing: whatever is chosen is what a later step works on. Accepted, not yet applied in the library and Goals: merge Make a decision into `way-choose`, drop Research and synthesize, move `way-change` to the goal's end.
- **A routine is a function, and so is each step** (Miguel, 2026-12-05; built on the branch). A step can call a move or a plain thread to do its work (a drill on a span: breakdown in ThinkPad is drilling); what the call gives is the step's answer. The routine's output is its last step's answer and is the only text that lands in the document; there is no output, and no Resolve, until it is given. Changing a step blanks every answer made from it and no others: one input, one output.
- **Open-item gate.** A level cannot resolve while moves started there are undecided. Each is addressed, accepted as a stated caveat, lifted to an ancestor, or parked. Built in ThinkPad.
- **Steps declare what they produce:** text or an action. ThinkPad accepts a set of steps only if all produce text; the runner accepts any. A step may also carry `expects: "decide"` (written `"call"` before Revision 45; both are read) with `options`: a decision step, finished by choosing an output (Revision 8).
- **A workflow is only its steps** (a routine since Revision 46: its steps, its gap line and its version). No workflow-level notes; notes belong to the run. A run shows as one outline: its name once, its steps indented by level, the step it is on opened in place as the card (Revision 60, replacing Revision 8's card-plus-side-panel; settled by Miguel). Breaking down your own focus makes its steps the run's own, one level.
- **Mobile-first is a design constraint** (Revision 14). Every feature must work by touch on a phone; nothing hover-only or drag-only. "If it works on mobile, it works on desktop." The phone's small surface is what limits the feature set. Desktop stays supported.
- **Freezing is a state of Reflect, not a move** (Revisions 14 and 15). The document is living; Reflect freezes it while you reflect. Entering Reflect records a draft version; leaving it applies waiting results first (then a short "Draft N is ready" notice; the study beat is retired, Revision 34) and returns to writing. Write more is removed. Supersedes the one-way stamp (lifecycle doc §6).
- **Citations and links are supported** (Revisions 14 and 15). Attaching a link to a passage is a document action (not an open item); "this needs a source" is a move (an open item). Pasted URLs become links, stored as Markdown-style text.
- **Phases follow the roadmap order.** The gate and bridges landing before Phase 1 was circumstance, not a reorder (Revision 11).
- **Every finished phase lands on `master`** once its exit test passes, without asking again (Miguel, Revision 11). Work inside an unfinished phase stays on the branch.
- **A connection is a thought written as text that references two or more passages** (Revision 17). It adds content and never replaces what it references; it can resolve an open item like any text. No relation types ("supports", "contradicts"): the sentence says it.
- **Connections and quotes are snapshots** (Revision 21). They keep the text and draft version they drew on and do not change when the source changes; a connection is "a product of its context and time". The app may note "drawn from text that was later refined" as a prompt for reflection, never as an error. A connection need not argue; it can be an insight such as a proposed generalization.
- **Synthesize: pick paragraphs, write the broader idea over them; the evidence stays under it** (Revisions 80 and 81, Miguel; replaces Revisions 18, 21, 22's acknowledge step, 26's quoting and 56's board). A thread over two or more top-level paragraphs picked in Reflect (whole paragraphs; not necessarily adjacent). Resolve writes the idea at the first pick and gathers the picks right after it as its evidence; unpicked paragraphs between them follow. It nests (a picked idea brings its evidence). Evidence is folded in Reflect, shown indented while writing. Stored as `doc.groups` over the flat text (`domain/outline.js`); a group holds only while its evidence follows its idea. Ended by "Ungroup evidence" with Undo. There are no separate themes: the synthesis is the theme, and the argument keeps its evidence.
- **Select in place; the idea is written where it lands** (Revision 82, Miguel). Synthesize puts a circle on each top-level paragraph of the document itself (no sheet); ✕ ends selecting with nothing made. Next opens a box at the first pick; Insert shows the idea there at once, picks folded under it, and it goes in with the next draft (Undo or Edit takes it back). A synthesis left half-written stays in place, in progress, as an open item with no Home row; its thread is one more way into it. Next Draft asks "Continue with N open items?" when anything is open. In Writing, selecting paragraphs moves them up and down together.
- **Synthesis over open threads** (Revision 22, amended by Revisions 80 and 81). Nothing is acknowledged and nothing moves: since no paragraph is removed, threads stay on the paragraph they were opened on. Links may target passages (as snapshot connections).
- **No separate themes** (Revision 80, reversing Revision 18's theme and thesis; Revision 81 keeps the evidence). A synthesis is already the move that makes a thread of ideas; its result is one broader idea, followed by its evidence.
- **Paragraph ids are kept by words across Next Draft** (Revision 81, `reconcileIdeasByText`), so a result that adds a paragraph does not shift the ids after it. Writing keeps ids through the editor's node ids.
- **One tool per screen** (Revision 29). No multi-tool layout for now; Home's Pick up list and a thin return strip connect the tools.
- **No pins** (Revision 29).
- **Writing scrolls, Reflect is paged** (Revision 31). Writing is one continuous scroll; Reflect opens in a Pages view (swipe or tap to turn, "page N of M") with a Document view to switch to, as in a word processor.
- **The page is the phone screen** (Revision 32). On phones the ThinkPad has one thin bar (Home, the page's actions, New and Open as icons (Revision 77), and ⋯ for Export), no card frame, and a one-line thread strip; the Writing / Reflect switch stays at the bottom. Desktop keeps its reading width.
- **Leaving ThinkPad closes the pad** (Revision 77). Coming back from Home opens on the document list; a Home row or another tool's request opens its own pad.
- **A pad's quick actions: Rename and Delete, Delete with Undo** (Revision 90, Miguel). ⋯ or a long press on a card (document list and Open dialog); no "can't be undone" confirmation. The pad leaves the store only when the Undo notice closes or the page is left.
- **A new think-pad starts from + on phones** (Revision 33). The phone welcome is two columns of page tiles (first lines, title, when; Revision 37, replacing the Revision 33 list) with a thumb-reach + that opens a dialog asking the question, skippable. Desktop keeps the full-screen question prompt.
- **Revision history, not a study card** (Revision 34). Tapping "Draft N / M" opens each draft with the moves that made it (writing pass with word change, or the thread results brought in); tap to read a past draft. The before → after study card is retired.
- **Pages are real pages** (Revision 35). In Reflect's Pages view you only ever see one page: the lines that fit whole; the rest starts the next page. No partial lines, no repeated lines, no free scrolling.
- **A standard document editor; moves look like comments** (Revisions 38 and 39). In Reflect, the moves of the level show as cards: in a margin beside the page on desktop, level with their passages; in a bottom sheet on phones (`MoveMargin.vue`, `MoveSheet.vue`, `MoveCard.vue`, `domain/moveCards.js`). A card is a cue, never the thread's text; a one-line result can be given in the card, longer work opens the thread. Picking a tag stays on the page and selects the card; "Thread" opens the thread. A tagged move with no work stays until answered or removed; an untagged empty thread is still removed on Back. Defaults open to change: cards in Reflect only, no menu row. No formatting toolbar: pads are plain text.
- **Anything started can be ended; no request waits forever** (Revisions 40 and 41). Every state, run, thread, context and request needs a way out by tap. A receiver that turns a request down, or whose work for it is deleted, answers it as abandoned; a sender whose asking thread, pad or focus is gone cancels it (`handoffStore`: `accept` with a ref, `answer`, `decline`, `cancel`, `settleAccepted`, `cancelOrphans`; there is no bare take). Enforced since Revision 42 by `src/lifecycle.contract.test.js` (each tool's `lifecycle.js`), rows that carry their own `end`, and `npm run test:e2e`; `CLAUDE.md` has the steps for a new feature. Ending a ThinkPad thread means set aside (the existing "parked" decision): writing kept, can be brought back; a default, open to change. Check any new feature against this.
- **One question, one box; several answers make a form** (Revision 64, decided, not yet built; the Goals session builds it): a step asks one thing; several answers are several one-value steps shown as one form (a facade; the engine is unchanged); a record type only where parts belong and travel together; a step's answer names one real thing (needing "and" means two steps); a value is named for what it is (an audience is not a "source"); a list is read back and shown as a list.
- **The routine editor has one vocabulary, plain words, and a step is added as an operation** (Revision 92, Miguel, 2026-12-06; built). No braces on screen: a value is said by `say(name)` (`src/runbook/editorWords.js`) in rows, chips, sheets and notices, and plain words typed or tapped are read back to the stored name (`nameFor`, `written`). A value's name is the person's own words first, with matching types suggested (this reverses "types first" for the editor). A new step asks what to do, offers the values above by tap, and asks what it gives. A warning carries its fix as a tap. Less-used kinds of step are behind "Other kinds". A step is opened by tapping it and edited in place (sentence, what it gives, what a decision is chosen from), with its actions as buttons; there is no row menu. Waits, the action mark and carrying between rounds are not offered in the editor (a value is carried by passing it in a routine call); the engine still runs them. A value a step gives is given back by the routine only when the person says so.
- **A routine always declares what it takes and gives** (Revision 63, decided, not yet built; the Goals session builds it): Takes and Gives rows of plain chips at the top and bottom of a routine, no braces; inputs and outputs are declared, not inferred; steps that read an undeclared name are flagged.
- **A quieter interface** (Revisions 55 and 56). A screen shows how it works by its layout; text explains only what layout cannot: one primary action in view, the rest behind ⋯; each thing shown once and each count meaning one thing; a flow opens on its material; actions in place, a dialog only when final or needing a field; a notice names what happened in a few words and goes away; placeholders, not instructions. A move can anchor to a few words of a paragraph (picked by tap, `domain/spanPick.js`); marks may overlap. Synthesize opens a picker of the draft's paragraphs, then a thread showing the picks above the idea (Revisions 80 and 81; the board is gone). Decompose opens in Focus's card; Pause has no dialog. `reports/ui-crawl-2026-12-01/` has the crawl.
- **Notices interrupt only for a reason; input takes the fewest taps** (Revision 72). A notice carries Undo or says what happened out of sight (another tool's reply, an import, a file saved); never narrate a tap the screen already shows (`say(text, undoable, elsewhere)` in the runbook store; a notice whose Undo has gone is cleared). After a move the box to type in is focused; Enter goes on in a one-answer box (`enterkeyhint`), a list box keeps Enter for lines; choosing an option moves on; a wizard is not closed by a stray tap outside; text being typed survives leaving the screen; small controls get a 40px hit area on touch (`src/style.css`).
- **Tag shortcuts are declared per tag** (Revision 29): each tag can have one workflow as its shortcut.
- **Defaults settled in Revision 29:** the runner's opt-in Reflect button stays; the typed thesis on resolve stays; a decision step does not branch; receivers never read the library (they ask with choose-steps; only the library page writes).
- **Reflection is not an app feature.** Nothing prompts it. It is a step or a workflow the person chooses.
- **Human executes.** No AI agent in this horizon. If revisited, an agent would be one more tool behind the shell.
- **Time is recorded quietly, off by default** (Revision 47): a run's sittings, opened when it is taken up and closed when it is put down, kept by the runbook store (never `run.ts`). No countdown, alarm, streak or time shown while working; minutes go into replies. Time-boxing is words in a template, never enforced. One engine, two views: Focus is where work is done, Routines where methods are kept.
- **"question" is sent where a tool genuinely asks back** (Revision 47): ThinkPad's reply column ("Ask back instead"). Every request a run's step sends is answered resolved, question or abandoned; nothing waits for an ended run.
- **The runbook engine is the model for routines and runs** (Revision 43). Port it, do not rewrite it: `run.ts` is held correct by its tests and fuzz tests. Its rules for callers are in `src/engine/README.md`: pass `env = { now, id }`, never mutate (copy-on-write, identity caches), hold its data in a `shallowRef` replaced whole, and use `policy.ts` for Undo and one run at a time. A finished run has no Undo. The runbook app's retired records (threads, activities) are kept, never deleted or converted.
- **Bring in adds; it never replaces** (Revision 48, revisiting "Replace for now"). A backup's records are added beside what is here; the same id is kept as the newer copy (version, then its own dates; a tie keeps the one here); a taken routine name gets "(2)"; requests and the shelf here are never changed; an unused starter gives way to the backup's of the same name; one Undo takes it all back. Export writes everything in `mindstream_runbook` (format the importer reads, plus `mindstream: { version: 1, handoffs, shelf, meta }`).
- **No shared data model between tools.** Considered and rejected in favour of message passing. The strongest counter-argument (Ink and Switch, "one shared reality") is known; do not re-propose a shared tree without new evidence.

## 7. Vocabulary

| Scope | Concept | Word |
|---|---|---|
| Shared | What tools exchange | text (a message) |
| Shared | Asking another tool to work on text | request / reply; Ask / Send |
| Shared | A move started and not yet settled | open item |
| Shared | A method made of prompted steps | workflow; one execution is a run |
| Shared | Finishing a level | resolve; what comes back is a resolution |
| ThinkPad | Top-level unit | pad |
| ThinkPad | A nested piece of a pad | thread |
| ThinkPad | Going down | drill |
| Runner | Top-level unit | context |
| Runner | One unit of attention | focus |
| Runner | Going down | break down ("decompose" before Revision 61) |

## 8. Code conventions

- **Functional core, imperative shell.** Domain reducers in `src/thinkpad/domain/` are pure: `(pad, args, { now, makeId }) -> pad` or `-> { pad, ... }`. They read no clock and mint no ids; the store passes those in from `src/thinkpad/store/idClock.js`.
- **Same reference on no-op.** A reducer that changes nothing returns the object it was given. Stores rely on this.
- **Additive persistence.** New fields are default-filled in `padPersistenceMapper.js`. Old records must load unchanged.
- **Tests sit beside the code** as `*.test.js` (`*.test.ts` in `src/engine/`), run in Node without a DOM. Keep domain logic free of Vue so it stays testable that way.
- **One TypeScript folder:** `src/engine/`, compiled by Vite and vitest, checked by `npm run typecheck:engine`. The rest of the app is JavaScript. Engine reducers have the same shape as ThinkPad's: `(data, args, env) -> { ok, data, … }`, the same object back on a refusal.
- **The look is outline-only** (Revision 49). Plain, bare, nothing raised. The Vuetify `defaults` in `src/main.js` make cards outlined, buttons text, chips and fields outlined, and bars, sheets, dialogs and snackbars flat; set `variant="flat"` (filled) only on the one primary action of a screen or dialog, and use `outlined` (never `tonal`) for a secondary emphasis. Lines are 1px from one token, `var(--ms-border)` (`style.css`, from Vuetify's `border-color` / `border-opacity`); no `box-shadow` or `elevation` for depth. State (selected, current, waiting) is a primary border or primary text, never a shadow. One accent (teal); two themes, `light` and `dark`, following the system setting; muted text uses `var(--v-medium-emphasis-opacity)`, not a hand-set opacity below it (AA in both themes). Typography classes are Vuetify 4's; the MD2 names (`text-body-2`, `text-caption`, `text-subtitle-1`, `text-overline`) no longer exist and do nothing. Sizes are Mindstream's intended ones (Revision 50): running body text 16px; a secondary line `text-body-medium` (14px); a caption or date `text-body-small` (12px); a small heading `text-label-medium` (12px at 500); a title `text-title-medium` (16px at 500). Nothing new below 12px, so not `text-label-small` (11px) and no hand-set size under 0.75rem (older ones are listed in Revision 50). Secondary text pairs the smaller size with `text-medium-emphasis`, never `text-disabled` (which fails AA in light).
- **Paths:** `src/thinkpad/` and `src/focus/` are separate modules. `docs/FRONTEND_PATHS.md` maps them; if it disagrees with the tree, trust the tree and fix the doc.

## 9. Known open questions

Check the documents for the current list. At last sync:

- The Goals tool (Revision 51, `docs/goals-design.md`): opinionated, on the shared routines; typed values from a fixed vocabulary of creative types; integration's further work produced by the routine's own steps, not the interface; refinement applied to the routine during the work. Its words, type list and slices are proposed. Slice 1, the engine's declared signatures, open-place bindings and carried values, is built (Revision 52); slice 2, Goals' pure domain in `src/goals/` (vocabulary, fit, earlier outputs, the goal record and its lifecycle), is built (Revision 53). Defaults taken in Revision 53: Goals takes the place of the runbook merge's slice 8; *impression* is *feeling*; Slice 3 (Revision 54): Routines' editor chooses a value's type from the vocabulary, shows and declares what a routine takes and gives, flags a value given and never read, and sets what a For each carries. Slices 1 to 3 landed on `master` (Miguel, Revision 54). Revision 57 (Miguel): Goals is guided, not technical: no routine editor and none of its notation in Goals; wizards make the edits underneath; a plain-words phrasebook; Routines' editor stays the technical view, and the person can always inspect the routine there. Slice 4 (Revision 58): the phrasebook and 30 shipped routines (the three skeletons and the ways of working) in the engine's library. Slice 5 (Revision 59): the Goals page with Start a goal; slices 4 and 5 on `master`. Revisions 63 (decided) and 65 (built): a routine always says what it takes and gives — Takes and Gives rows of plain chips in Routines, flags for a step needing what nothing gives and a give no step gives; routines made before are given their reading, once. Revision 62: a persona simulation (`reports/goals-persona-simulation.md`), then slice 6 reshaped from it: every question has a box, lists, waits, fewer screens; Change how this goes (skip, ask extra, say differently, split, earlier, later, wait first), made on the way of working the step is in, with Undo.
- How much of the shell already exists in the undeployed multi-tool layout work.
- Whether ThinkPad's one-way stamp into Reflect is too formal. Research found a published critique of mandatory drafts ("formality on demand"); the roadmap already calls for a "Write more" escape.

## 10. Outdated documents

`docs/stream-reflect-lifecycle.md` §6 (one-way stamp, "flow is never the default canvas again") is superseded by Revision 14.

Everything in `docs/archive/` describes an earlier product ("Rep-it", a workflow-step session app) or removed code. Do not use it as current context. `docs/feature-science-map.md` is also historical as a product description; its research principles still hold. `README.md` and `docs/FRONTEND_PATHS.md` were brought up to date in Phase 0 (Revision 8).

`docs/recursive-resolve-contract.md` and `docs/stream-reflect-lifecycle.md` remain the design basis for ThinkPad, though they use older file paths and names.
