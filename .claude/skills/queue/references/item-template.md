# Queue item template

Copy this into `docs/queue/<YYYYMMDD>-<short-slug>.md`. The file name is the item's id. A date plus a slug needs no counter, so two sessions on different branches can capture at the same time without their ids colliding.

At capture, fill in only the top fields and **Saw**. Triage and investigation fill in the rest. Each section should be readable by a fresh agent with no other context, because during implementation the item file may be the whole brief.

```markdown
---
title: <one line, in the words a person would use>
kind: bug | improvement | chore | idea
status: inbox            # inbox | needs-answer | investigated | deferred | done | dropped | promoted
captured: YYYY-MM-DD
where: <screen or flow, e.g. "Home > Pick up", "ThinkPad editor, phone">
size:                    # set at triage: xs | s | m | too-big
until:                   # deferred items only: date it comes back up in triage
investigated_at:         # short commit hash the findings were made against
files: []                # files the fix is expected to touch, from investigation
---

## Saw
<what happened, in the person's own words; keep it as they said it>

## Expected
<what should have happened>

## Steps (phone)
1. <tap-by-tap, from a fresh load if possible>

## Exit test
<what a person does in the app to see it fixed; for anything that can be started,
also: start it, back out halfway, and check Home>

## Findings
<from investigation: cause with file:line, labelled verified / inferred / reported;
the failing test to write; risk; whether the lifecycle rule is involved>

## Log
- YYYY-MM-DD captured
```

## Notes on the fields

- **Saw vs Expected.** Keep them separate. The first is a fact. The second is a judgment, and triage may disagree with it.
- **Exit test.** It has two halves, as in the `product` skill: do the thing, and start it then back out. If no exit test can be written, the item is not understood yet. It is `needs-answer`.
- **Log.** Only add lines at the end, never rewrite them. Record every status change and every failed attempt with a reason, so the next session does not repeat a dead end.
