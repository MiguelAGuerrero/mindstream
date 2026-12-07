# The runbook engine (`src/engine/`)

The model for routines and runs, ported from the runbook app (repo `wanderment`, `src/domain/`) in slice 1 of the
merge (roadmap Revision 43). It is the one TypeScript folder in Mindstream: Vite and vitest compile it as they find
it, and `npm run typecheck:engine` checks it (`tsconfig.engine.json`). Since slice 2 the runbook store (`src/runbook/`) holds its data; since slice 3 Focus is its run view; since slice 4 the routine library (`/workflows`) is where its routines are kept and edited. Since slice 5 the store also writes two fields on a run that the engine keeps and does not read: `sittings` (quiet time, `src/runbook/sittings.js`) and, inside `focus`, `asks` and `given` (a step asking another tool and what came back, `src/runbook/asks.js`). What a routine keeps beyond the engine (a workflow's gap line, version, a step's `produces` and a decision's options) is in `src/runbook/routineMeta.js`, as fields the engine keeps and does not read.

**It was moved, not rewritten.** `run.ts` (about 4,150 lines) is correct mainly because of its tests. Change it only
with a failing test first, and keep the ported tests passing unchanged.

## The model

All state is one plain object, `Data` (`types.ts`): four collections of records keyed by id.

- **Routines** (`routines`): what to do, kept to be run again. A routine is a named list of rows (`items`). A row is
  a step (`{ id, text }`, maybe giving a value: `out`), a wait (`{ id, wait }`), or a reference to another routine
  (`{ id, ref }`). A reference is a **call** when the routine it names is named (shared, editable in one place,
  may call itself), and a **breakdown** when it is unnamed (`named: false`, the step's own smaller steps). Unnamed
  routines also hold For each blocks (`each`) and In any order blocks (`any`). `repeatFrom` / `repeat` make the
  tail of a routine repeat. Removing a routine sets `removedAt`; nothing is hard-deleted.
- **Runs** (`runs`): one carrying-out of a routine. A run's body holds its **levels** (`frames`, bottom first):
  each level walks one sequence, at one row (`at`, an item id), in one round. Stepping into a call or a breakdown
  pushes a level; finishing it pops back to the row it came from. At most one run is `running`; others are paused
  (with an optional note), waiting, or queued. An ended run keeps an execution record (`record.ts`): the values it
  logged, its notes, and a snapshot of every routine it touched.
- **Values** (`values.ts`, a run's `values`): named words a step gives (`{feature}`) and later steps use. A value
  belongs to the level that gave it; a call's routine asks for what its words use and hands back only what it
  gives. A value is a list (one item, usually); For each collects one item per round, In any order joins its parts'.
  `ValueEntry` is the stored shape; names compare by `nameKey`.
- **Declared signatures, open-place bindings and carried values** (Goals slice 1, roadmap Revision 51; tests in
  `signatures.test.ts`). All three are opt-in; a routine or block without them behaves exactly as before.
  - A named routine may hold `sig: { takes, gives }` (the Plan edit `signature`). Then `callIO` returns it instead of
    what its words show: a call copies in only what it takes, hands back only what it gives (including what came from
    an open place, which its words cannot show), and its steps read nothing from below that it does not take. A name it
    both takes and gives is handed back in place: the caller's value is replaced, not added to.
  - An open place (`▤ {name}`, a step with `slot: true`) carries `with` like a call row (the `bind` edit), and Step in
    passes it, so each piece of a For each can be given its own input ("with `{part}` as aim").
  - A For each block may carry names (`each.carry`, the Plan edit `carry`). Each round reads what the round before left
    (the first, what was there before the loop), and the loop leaves the last round's value instead of the list.
- **Places** (`places.ts`, a routine's `places`): named links or locations a routine refers to (`{ id, name,
  where }`). Only `http(s)` addresses open; anything else is plain words.
- **Tags** (`tags.ts`), **drafts** (`draft.ts`: Edit, then Save or Cancel, kept as a replayable log on the
  routine's record) and the **library** (`library.ts`: copying a shipped routine into the person's own; Mindstream's
  own routines are in `libraryContent.ts`, browsed and copied from Routines' Library view since roadmap Revision 104).
- **Threads and activities**: the runbook app's retired data. They are part of `Data` and of the backup format,
  and must be loaded, exported and imported unchanged. Never delete or convert them.

The verbs: `runVerb(data, verb, env)` for everything done to a run (start, next, step in, back, jump, pause, done,
values, the queue, tasks…) and `editRoutine(data, routineId, edit, env)` for every Plan edit. Both return a
`Result`: `{ ok, data, reason?, said?, runId?, … }`. A refusal returns the **same** `data` object.

Other modules: `diff.ts` (Undo: `undoEntry(before, after)` and `applyUndo`; per-record diffs for saving),
`migrate.ts` and `backup.ts` (the backup format, `{ app: 'wanderment', exportedAt, data }`, and import checks),
`said.ts` (what an action did, in words, for its notice and Undo label), `policy.ts` (below), and `importPlan.ts` /
`importText.ts` (the import preview: what a backup holds and what bringing it in would change; promoted from `testing/`
in slice 2, unchanged).

## Rules for code that calls it

1. **`env = { now, id }`.** The engine reads no clock and mints no ids. Every write takes an `Env`: `now` is an
   ISO time, `id()` returns a fresh id. The caller builds one per action (`{ now: new Date().toISOString(), id: () =>
   crypto.randomUUID() }`). Tests pass a fixed clock and counter ids. Never generate ids or read the time inside
   the engine; drafts replay by storing the ids and time each edit used.
2. **Copy-on-write.** Every write returns a new `Data` that shares every record it did not change. Nothing is
   mutated, ever. A no-op or refusal returns the object it was given (`r.data === data`), so "did anything
   change?" is an identity check. Several readers (`readRoutine`, `readRun`, `readDraft`…) cache by object
   identity in `WeakMap`s: mutating a record in place, or handing them a proxy of it, makes them stale or miss.
3. **Tolerant reads, whole writes.** Records type only their identity; everything else is an open body read
   through tolerant readers. Unknown fields must round-trip: store each record whole, as JSON.
4. **Store-held rules are pure functions here** (`policy.ts`), so a store only calls them:
   - `undoModeFor(data, action, opts)` then `undoAfter(before, action, result, mode)`: whether an action leaves an
     Undo. Moving through a run (Start, Next, Step in, Back, Pause, Resume, Plan, Home) leaves none; edits, New,
     Done, Jump to, labels, the queue, tasks and the values sheet leave one; a finished run never does. One slot.
   - `takeUndo(data, entry, draft?)`: Undo taken; inside a draft it steps back one edit at a time.
   - `oneAtATime(data, action)` / `runGuarded(data, verb, env)`: Resume or Jump to while another run is running
     is refused (`reason: 'running'`) instead of silently putting it down.

## For the Pinia store (slice 2, built: `src/runbook/store/runbookStore.js`)

- Hold `Data` in a **`shallowRef`** (or `markRaw` it), never in `reactive`/`ref` deep state. Deep proxies would wrap
  every record, so the identity caches would miss (proxy ≠ raw) or go stale.
- After each action, **replace it whole**: `data.value = result.data`. Never mutate `data.value.runs[id]`. Vue sees
  the new top-level object; components read through the engine's selectors.
- Build `env` per action in the store. Run `policy.ts` around each verb and keep the one Undo slot in the store.
- Persist with the per-record diff (`diffData(before, after)`) in one IndexedDB transaction per action.
- Every action the store adds goes in a `lifecycle.js` like the other tools (`CLAUDE.md`).

## Tests

`*.test.ts` beside the modules, run by `npm test`. They are the runbook app's own tests for these modules,
copied unchanged except for import paths, including the fuzz tests (`run.fuzz`, `calls.fuzz`, `executions.fuzz`),
which walk random verbs and edits and check every invariant and that each Undo restores the data exactly.

`runView.ts` (the screens' selectors: `runnerView`, `seeItAll`, `planView`, `noticeFor`…), `atPick.ts` and `hash.ts` were
promoted out of `testing/` in slice 3 with the runbook app's tests for them; Focus reads them through
`src/focus/model/runViews.js`. `testing/` still holds copies the tests use as oracles and that are **not** part of the
engine: `goText.ts`, `routines.ts`, the retired app's record builders (`records.ts`) and two golden fixtures. No engine
module may import from it (`boundary.test.ts` checks).
