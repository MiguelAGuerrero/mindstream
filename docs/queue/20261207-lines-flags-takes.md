---
title: Lines flags every use of a value the routine takes as "one new value a line for now"
kind: bug
status: inbox
captured: 2026-12-07
where: Routines, a routine's Lines view, phone
size:
until:
investigated_at:
files: []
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

## Log
- 2026-12-07 captured
