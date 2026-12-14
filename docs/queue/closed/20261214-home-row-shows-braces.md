---
title: Home's row for a running run shows the step's value names in braces
kind: bug
status: done
captured: 2026-12-14
where: Home > Pick up, a running run's row
size: xs
until:
investigated_at:
files: [src/runbook/openLoops.js]
---

## Saw
Found while checking Revision 120's browser flow (not reported by Miguel): a run on a step "Read the headings of {text}", handed "the chapter", is listed on Home as "Running: Read the headings of {text}". The run's own card shows "Read the headings of the chapter".

## Expected
Home's row says the step as the card does, with the value in place: "Running: Read the headings of the chapter".

## Steps (phone)
1. Routines > New "Skim a text", lines "Takes {text}", "Read the headings of {text}"; Save.
2. Focus: New focus "Skim the chapter"; tap "Skim"; Use this.
3. Home: the row reads "Running: Read the headings of {text}".

## Exit test
Same steps; Home's row reads the step with its value in place.

## Log
- 2026-12-14: done. Home's run row reads the step's parts (`partsText`), as its card does; checked in `src/runbook/store/runbookStore.slice4.test.js`.
