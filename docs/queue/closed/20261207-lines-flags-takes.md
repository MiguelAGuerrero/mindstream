---
title: Lines flags every use of a value the routine takes as "one new value a line for now"
kind: bug
status: done
captured: 2026-12-07
where: Routines, a routine's Lines view, phone
size: small
until:
investigated_at: 821fcee
files: [src/runbook/notation.js, src/runbook/notation.test.js, e2e/leave-halfway.cjs]
---

## Saw
Noticed while fixing the editor's qualifiers. A library routine copied into Routines (Find the real question, which takes `aim`) opens in Lines with a warning under three of its four lines: "One new value a line for now: “aim” is asked for when the step runs. Write it in a line of its own to make it a value." The routine takes `aim` (its signature), but Lines has no way to say what a routine takes (Revision 100 left "Takes {x}" unbuilt), so the first use of `{aim}` in a line that already writes a value reads as a second new value.

## Expected
A value the routine takes is in scope from the first line, as the reading of Steps has it; no warning for it. (Revision 100's proposal: "Takes {x}" lines, or the routine's takes read from its signature.)

## Steps (phone)
1. Routines, Library, Find the real question, Copy to my routines.
2. Read the lines.

## Exit test
The copied routine reads in Lines with no warnings; Edit then Cancel leaves it unchanged and nothing open on Home.

## Findings
Verified (tests and the running app). Worse than a warning: `writeNotation` set every routine saved from Lines to take nothing (`signature` with `takes: []`), so a library copy edited in Lines and saved lost its input, and a caller binding `aim` would bind nothing.

Fixed (Revision 100's proposal, "Takes {x}"): `printNotation` prints what the routine takes as a first line ("Takes {aim}", "Takes {aim} and {question}", "Takes {a}, {b} and {c}"); `readNotation` reads it into scope from the top (each name a value written by the line, used after) and answers `takes`; `writeNotation` declares those as what the routine takes. A Takes line anywhere but first is flagged and blocks Save; a bare "Takes" too. Only braces count, so a step starting with the word ("Takes a walk") stays a step. A routine with no Takes line takes nothing, as before.

## Log
- 2026-12-07 captured
- 2026-12-07 done: four tests in `notation.test.js` (read, flagged, written, a library routine printed and saved keeps its input); the Library flow in `e2e/leave-halfway.cjs` checks the copy reads "Takes aim" with no flags, and Edit then Cancel leaves nothing open.
