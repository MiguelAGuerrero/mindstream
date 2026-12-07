---
title: The routine editor shows a for each's item with its raw qualifier ("For each source · this")
kind: improvement
status: inbox
captured: 2026-12-07
where: Routines, a routine's Lines view, phone
size:
until:
investigated_at:
files: []
---

## Saw
Noticed while building Routines' Library view. A library routine copied into Routines (Find and read) opens in Lines with its loop as "For each source · this in source": the item's engine name, qualifier and all. The Library's own preview sheet says it plainly ("For each this source in “source”", `src/runbook/libraryList.js`).

## Expected
Revision 98: the routine editor shows no qualifiers. The loop's item is said in plain words (`say`, `src/runbook/editorWords.js`), in Lines and in Steps.

## Steps (phone)
1. Routines, Library, Find and read, Copy to my routines.
2. Look at the For each line in Lines.

## Exit test
The copied routine's loop reads without "·" in Lines and Steps; Cancel on an edit of it still leaves nothing open on Home.

## Findings

## Log
- 2026-12-07 captured
