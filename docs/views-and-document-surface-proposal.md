# Views, the document surface, and what remains of ThinkPad

**Status:** proposal, 2026-12-03, following roadmap Revision 79. Slices 1 and 2 of §7 are built on the branch (see the roadmap's Revision 79 for exactly what); slice 3, the surface, is not. Decision 1 of §8 was settled differently: a place is a shared shape, its attachment a mark, "needs a source" ThinkPad's.
**Superseded in part (2026-12-04):** a routine in a thread no longer shows through a form view with every field live. It runs as a pipe, one step at a time (roadmap Revision 79, "A pipe is a series of transformations"); §3.2 and §4 describe the earlier form. Views remain for gathering input before a pipe.
**Asked by Miguel:** draft how views would be put into ThinkPad and how the document surface would be taken out of it, then see what is left. If what is left matches the model of a tool, that is a reason to go ahead.

## 1. The answer first

**What is left matches the model.** With the editor and the views taken out, ThinkPad is four things and nothing else:

1. **A routine:** it takes a question and gives a resolution, by a loop of writing, looking again, working on a passage and bringing the result in.
2. **A view for each step of that routine**, all of them supplied by the surface or by a view.
3. **Its own state:** pads, threads, drafts, open items.
4. **Its registration:** what it accepts from other tools and what it answers.

Most of ThinkPad's code is in the first and third. About 3,100 of its 14,082 lines are candidates for the shared surface; the rest is the method. So taking the surface out does not hollow ThinkPad: it shows what ThinkPad is.

The model strains in four places (§6). None of them breaks it; each is a decision about where a line goes.

**How sure this is.** File sizes and word counts below were measured. Which functions stay with ThinkPad was judged from their names and headers, not by reading all 2,343 lines of the model. Treat the per-file table as a first cut.

## 2. The model being tested

From Revision 79, in Miguel's words and the two qualifications he accepted:

- A tool is a routine given visuals. What is on screen is the view for the step the person is in.
- Every tool says what it takes and what it gives.
- A tool's routine is a loop the person moves about in freely, not a sequence to complete.
- A routine knows nothing of presentation. A view is a general template with slots, kept apart. A routine fits a view automatically; the person overrides only when it is ambiguous.
- A move is a routine run as a pipe: text in, different text out. The view is an affordance; the result is a piece of text.

## 3. Three layers

| Layer | Knows about | Must not know about | Lives in |
|---|---|---|---|
| **Document surface** | One level of text as paragraphs; marks on ranges; a selection; scrolling or paged; read-only | Threads, tags, drafts, routines, any tool | `src/document/` (new) |
| **Views** | A routine's steps and answers; slots; layouts | Which tool is showing it; where the text is kept | `src/views/` (new) |
| **ThinkPad** | Pads, threads, drafts, open items, moves, requests | How text is edited or how a layout is drawn | `src/thinkpad/` |

Shared code, never shared documents. Each tool keeps its own text, as Focus, Routines and Goals share `src/engine/` today and each keep their own records.

### 3.1 The document surface

What it does, stated without ThinkPad's words:

- **Shows and edits text** as paragraphs with stable ids, plain text in and out.
- **Paints marks.** The tool passes a list of ranges, each with an id and a kind; the surface draws them and reports taps on them. It does not know what a kind means.
- **Reports a selection** as a span of the text, picked by tap on a phone (the word-snapping in `spanPick.js`).
- **Offers actions the tool supplies** for a selection or a paragraph. The surface shows the buttons; the tool decides what they are.
- **Presents the text** scrolling or in pages, editable or read-only.

What moves into it:

| Today | Lines | Note |
|---|---|---|
| `editor/thinkPadDoc.js`, `thinkPadHighlightExtension.js`, `thinkPadHighlights.js`, `thinkPadBlockActionsExtension.js`, `thinkPadTitle.js` | 628 | Already close to neutral |
| `domain/spanPick.js`, `utils/pageBreaks.js` | 170 | Pure; no ThinkPad concept in them |
| The editing and painting half of `components/ThinkPadPanel.vue` | part of 2,363 | The hard part, below |

**The hard part.** `ThinkPadPanel.vue` is the editor and ThinkPad's use of it in one component. Its 2,363 lines mention "tag" 94 times, "drill" 67 and "reflect" 38. Taking the surface out means replacing those with the neutral terms above (marks, selection, supplied actions) and leaving the ThinkPad half behind as a thin wrapper that turns threads and tags into marks and actions. This is a refactor with no change the person should see, so the existing tests and the phone check are what guard it.

### 3.2 Views

A view is three small things:

- **Its slots:** a name, whether each holds one answer or a list, and which are required. Side by side: Left (one, required), Right (one, required), Under (the rest).
- **A fit rule:** given what a routine takes and gives, either the slots filled in order, or the reason it does not fit. An override names which step fills which slot.
- **A layout component** that draws the slots as live fields.

**The text stays the source of truth.** A routine in a thread is already written as plain text: each prompt a `# ` heading, the answer under it (`formFromSteps.js` writes exactly this today). A view reads that text into slots and writes slots back as text. The synthesis board does the same for themes and quotes (`synthesisBoard.js`: "nothing new is stored for it"), so this generalises something that exists.

Views to begin with:

- **Line:** one answer after another. This is today's form, and the fallback for any routine.
- **Side by side:** the one walked through in the mock.

## 4. Putting views into ThinkPad

**What a thread gains.** Two optional fields, default-filled so old pads load unchanged: the routine it is running (ThinkPad's own copy of the steps, as it keeps a copy for tag shortcuts today) and the name of its view.

**Starting.** Choosing a move on a passage opens a thread, writes the routine's prompts into it and records the two fields. A plain thread is the same thing with no routine. The existing per-tag shortcut becomes the tag's move: a name, a routine and a view, kept by ThinkPad.

**Working.** The thread shows through its view, with a switch to Text. This generalises the Board / Text switch synthesis has. Every field is live and can be filled in any order.

**Resolving.** The answer under the last prompt is the resolution; the rest stays as the thread's working. Today a thread resolves from one block, so this is "the last step's block".

**Nesting.** A slot's answer is a paragraph of the thread, so a move inside a slot is the drill that exists today, one level down. The outer thread cannot resolve while something inside it is undecided: the existing open-item gate.

**Lifecycle.** A routine thread starts nothing new. It is "a thread on a passage", already declared in `src/thinkpad/lifecycle.js` with its endings (resolve, set aside, remove, back out). A thread left halfway is listed and ended exactly as now.

## 5. What remains of ThinkPad

### Its routine

- **Takes:** a question, or a passage another tool sends.
- **Steps, in a loop:**
  1. Write freely.
  2. Freeze the draft and read it.
  3. For each passage that needs work, run a routine on it. Its own routine again is a plain thread; another routine is a move.
  4. Bring the results in as the next draft.
  5. Go round again until it comes down to one thing.
- **Gives:** a resolution: an answer, a decision, a sharper question or a next step.

Two features this loop needs are things the routine engine already has: parts taken in any order (`anyOrder`) and a routine that calls itself (`run.ts`, P-113). ThinkPad would be described this way, not run by the engine.

### The view at each step

| Step | What is shown | Supplied by |
|---|---|---|
| Write | Scrolling text | Surface |
| Freeze and read | Paged, read-only text with marks, and the move cards | Surface, plus ThinkPad's cards |
| Work a passage | The thread's text, or its view | Surface or a view |
| Bring results in | The new draft; the history of drafts | Surface, plus ThinkPad's history |

### Its state and method

| Stays in ThinkPad | Lines | Why it is ThinkPad's |
|---|---|---|
| `domain/thinkPadModel.js` | 2,343 | Threads, drafts, staging, open items, set aside, synthesis: the method |
| `store/padStore.js`, `persistence/padsDb.js` | 953 | Its own state |
| `ThinkPadPage.vue`, the composables | about 2,600 | The loop: which step, which level |
| Move cards, draft bar, revision history, open-items dialog | about 1,500 | Views of ThinkPad's own steps |
| `moves.js`, tag shortcuts | 346 | Becomes the list of moves |
| Handoff composables | 317 | Its registration and replies |

## 6. Where the model strains

1. **Marks carry ThinkPad's meaning.** Tags, hidden passages and "needs a source" are painted in the text. The surface has to take marks it does not understand. This is the main work of the extraction, and it is the test of whether the surface is truly general.
2. **Links are in between.** Any document wants links, so they could belong to the surface. "Needs a source" is an open item, so it is ThinkPad's. Proposed: links to the surface, the open item to ThinkPad.
3. **Synthesis is an older view.** It is a view over a thread's text with its own code and its own quote marks. Re-expressing it as a view would prove the views are general; it would also risk a working feature. Proposed: leave it, and revisit once two views exist.
4. **Drafts.** Freezing and versions could be read as a document feature. Proposed: they are ThinkPad's method. The surface only shows the text it is given, editable or not.

None of these moves something out of ThinkPad that the model says a tool should own.

## 7. Order of building

| Slice | What | Exit test |
|---|---|---|
| 1 | Views as pure code in `src/views/`: slots, fit, read and write text, for Line and Side by side | Unit tests only: a routine's text reads into slots and writes back unchanged; a routine that cannot fill a view is refused with its reason |
| 2 | Routine threads in ThinkPad: a move starts one, it shows through its view, the last step resolves | By hand on a phone: run a move and see only its result land. Then start one, fill a field, leave, reload and end it from Home |
| 3 | Take the surface out to `src/document/` behind neutral marks and actions | Nothing the person can see changes; all tests and the phone check pass |
| 4 | A second tool uses the surface, when one wants it | That tool's own exit test |

Slice 1 and 2 are proven with two routines of different shape (a plain thread, and one multi-step routine), so that a third move is content and not a feature.

**Not in these slices:** the insert at a line, a views tool, a builder, a view field on the message between tools, any change to Focus, Routines or Goals.

## 8. Decisions for Miguel

1. **Do links belong to the surface** (§6.2)? Recommended: yes.
2. **Is synthesis left as it is for now** (§6.3)? Recommended: yes.
3. **Do tag shortcuts become moves**, each a name, a routine and a view kept by ThinkPad (§4)? Recommended: yes.
4. **Views before the surface** (slices 1 and 2 before 3)? Recommended: yes. The views prove the idea cheaply; the extraction is the costly part and is safer once the views show what the surface must support.
5. **Is the verdict in §1 enough to go ahead?**
