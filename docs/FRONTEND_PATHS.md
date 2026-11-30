# Front-end path map

Checked against the source tree on 2026-11-24. If this file and the tree disagree, trust the tree and fix this file.

Route-mirrored layout: `App.vue` is the shell; features are top-level routes with co-located code.

## Routes

| URL | Route `name` | Page | Module |
|-----|--------------|------|--------|
| `/` | `home` | `src/dashboard/DashboardPage.vue` (launcher, lists `src/handoff/toolRegistry.js`) | `src/dashboard/` |
| `/thinkpad` | `thinkpad` | `src/thinkpad/ThinkPadPage.vue` | `src/thinkpad/` |
| `/focus` | `focus` | `src/focus/FocusRunnerPage.vue` (`/focus?handoff=<id>` opens the ready-to-start screen) | `src/focus/` |
| `/workflows` | `workflows` | `src/workflows/WorkflowsPage.vue`, the routine library (`?id=<id>` a routine's editor; `?handoff=<id>` pick a routine or keep steps) | `src/workflows/` |
| `/runbook` | `runbook` | `src/runbook/RunbookDataPage.vue` (not linked from Home: what is stored, and the runbook-backup importer) | `src/runbook/` |
| anything else | — | redirects → `/` | — |

Router: `src/router/index.js`  
Shell: `src/App.vue`  
ThinkPad page widths are set in `src/thinkpad/ThinkPadLayout.vue` and `ThinkPadPage.vue`. Move vocabulary lives in `src/thinkpad/moves.js`.

## App shell (`src/App.vue`)

App bar, route chrome, `router-view`. Provides Focus UI state (`provideFocusUi`) and routes audio events (`src/sfx`). Each tool bootstraps its own store on its route.

## `src/thinkpad/` — `/thinkpad`

| Path | Role |
|------|------|
| `ThinkPadPage.vue` | Page orchestrator |
| `ThinkPadLayout.vue` | Route layout; renders ThinkPadAppBar and hosts DecomposeHandoffPanel as a side column while a `think` request is open |
| `components/` | ThinkPadPanel, IdeaGutter, IdeaGutterRow, DraftPhaseBar, DecomposeHandoffPanel, ThinkPadAppBar |
| `composables/` | useThinkPadSurface (current surface, resolve), useThinkPadReflect, useThinkPadWelcome, useThinkPadBootstrap, useSessionUi, useFocusHandoff, useDecomposeHandoff |
| `dialogs/` | DocumentPickerDialog, OpenItemsDialog (the open-item gate) |
| `editor/` | TipTap editor internals |
| `domain/` | thinkPadModel (incl. the open-item gate), padDomain, padPersistenceMapper, blockActions, ideas, moveHandoff, decomposeReturn, `__testkit__` (deterministic clock and ids for tests). `snapshot.json` is an unused devtools dump (roadmap D9) |
| `store/` | padStore, idClock |
| `persistence/` | padsDb |
| `moves.js` | Move vocabulary (domain data + helpers) |
| `utils/` | formatRelativeTime |

## `src/focus/` — `/focus`

| Path | Role |
|------|------|
| `FocusLayout.vue` | Route layout |
| `FocusRunnerPage.vue` | Page |
| `components/` | ContextRail (the queue as a list), ContextBoard + ContextStack (the queue as columns), RunTrail (levels + every step, Jump to), RunCard (the current step only; moves, fields, decision choices, the values row, a For each's item, In any order's parts, a wait), ListField (a list a For each goes over), FocusComposer, HandoffReadyCard, DecomposeReturnDialog |
| `model/` | runViews.js (what the screens read from the runbook's data), requests.js (runs that answer requests), decomposeHandoff.js (Focus's handoff adapter) |
| `composables/` | useFocusUi, useFocusHandoff |
| `persistence/` | focusUiStorage (view preferences). Since slice 3 (Revision 45) the runs are the runbook store's (`src/runbook/`); Focus's old database `mindstream_focus` is only read, once, by the import. |

## `src/handoff/` — tool registry and messages
Shared channel between tools (the message in `PRODUCT_ASSESSMENT_AND_ROADMAP.md` §4.2); tools never read each other's state.
- `toolRegistry.js`: tools (name, job, route, icon, what each `receives`: `wants` verbs and whether it takes `steps`) and the shell's verb list `WANTS` (`step-through`, `think`, `choose-steps`, `keep`). `toolsFor(want, steps)` is the broker's match. The launcher lists the tools.
- `steps.js`: the step every tool exchanges, `{ prompt, produces: "text" | "action", expects?: "decide", options? }` (`"call"` is still read).
- `handoffModel.js`: pure `createRequest` / `normalizeReply` / `normalizeHandoffRecord` (also reads the earlier `{ from, task, result }` records) / `summarizeReplies`. `handoffStorage.js`: localStorage blob. `handoffStore.js`: Pinia store (`create`, `peek`, `consume`, `reply`, `get`, `replyFor`, `bindTarget`, `openFor`, `cancel`, `summaryFor`, `routeFor`).
- The URL carries only the request id.

## `src/workflows/` — `/workflows`, the routine library

Since slice 4 of the runbook merge (Revision 46) its routines are the runbook store's (`src/runbook/`); the workflow store, model and database code are retired. The old database `mindstream_workflows` is only read, once, by the import.

| Path | Role |
|------|------|
| `WorkflowsPage.vue` | Page (no layout): the library, a routine's editor, or the picker |
| `components/` | RoutineLibrary (find, open, start, new), RoutineEditor (Edit, then Save or Cancel; gives, choices, waits, calls and their inputs, For each, In any order, Repeat, places), RoutinePicker |
| `composables/` | useWorkflowsHandoff (answers `choose-steps` with a routine's steps and tag, keeps steps handed over with `keep`, writes a routine out for `think`) |

## `src/engine/` and `src/runbook/` — the runbook merge (roadmap Revision 43)

| Path | Role |
|------|------|
| `src/engine/` | The runbook engine (TypeScript, pure): the model for routines and runs. Its rules for callers are in its `README.md` |
| `src/runbook/store/` | runbookStore: the engine's `Data` in a `shallowRef`, verbs through `policy.ts`, one Undo slot, drafts, the importer |
| `src/runbook/persistence/` | runbookDb (own IndexedDB `mindstream_runbook`: `routines`, `runs`, `threads`, `activities`, records kept whole) |
| `src/runbook/openLoops.js`, `lifecycle.js` | Its unfinished rows and its lifecycle manifest (Focus's and the library's actions too) |
| `src/runbook/routineViews.js`, `routineMeta.js` | The library's list and editor views; what a routine keeps beyond the engine (gap line, version, a step's action mark and choices) |
| `src/runbook/focusImport.js`, `workflowImport.js`, `starters.js` | The one-time imports of Focus's contexts and the library's workflows; Mindstream's starter routines |
| `src/runbook/fixtures/focus/`, `fixtures/workflows/` | The old databases as Focus and the library left them, for the imports' tests and flows |
| `src/runbook/fixtures/golden/` | Runbook-app backups and what its store held, copied from `wanderment` for the importer's tests |

## Shared app infra

| Path | Role |
|------|------|
| `App.vue`, `main.js`, `style.css` | Bootstrap + app shell |
| `dashboard/DashboardPage.vue` | Home launcher |
| `sfx/` | Audio engine, disabled: `index.js` exports no-ops because the sound packs are kept out of the repo |
| `assets/` | Static assets |
| `router/index.js` | Route table |

## Removed (do not reference)

`src/home/` (replaced by `src/dashboard/`), `src/workflow/` (replaced by `src/workflows/`), `src/workflows/store/`, `model/`, `persistence/` (slice 4: routines are the runbook's), `src/domain/`, `src/stores/`, `src/models/`, `src/persistence/`, `src/layouts/`, `src/routes/`, `src/pages/`, `src/components/`, `src/composables/`, `src/shell/`, `src/utils/`, `src/constants/`. Documents that describe the removed code are in `docs/archive/`.
