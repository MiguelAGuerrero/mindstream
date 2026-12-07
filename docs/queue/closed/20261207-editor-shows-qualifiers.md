---
title: The routine editor shows a for each's item with its raw qualifier ("For each source · this")
kind: improvement
status: done
captured: 2026-12-07
where: Routines, a routine's Lines view, phone
size: small
until:
investigated_at: d5a95ce
files: [src/runbook/editorWords.js, src/runbook/routineViews.js, src/workflows/components/RoutineLines.vue, e2e/leave-halfway.cjs]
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
Verified in the running app. Two places showed a stored name as it is: Steps built a For each row's parts from the engine's words ("For each source · this in {source}"), where the item is bare text, so only the list went through `say`; Lines showed every name a line reads or writes as stored (its chips, notes and Gives), so any qualified name in a library routine ("question · sub") showed too. Lines also flagged the loop in a routine it can't say (a call gives its list): "No list of these above. Write {source · thiss}…", a false problem, since such lines are read only.

Fixed: Steps braces the loop's item before splitting it into parts (`routineViews.js`), so it is said as a value; Lines shows a qualified name by its plain words, a plain name as written (`sayQualified`, `editorWords.js`; display only, the stored name and the typed text unchanged); Lines shows no problems for a routine it can't say. Left as is: the Edit box of Lines still holds the stored text, qualifiers included, as braces are kept while typing (Revision 92).

## Log
- 2026-12-07 captured
- 2026-12-07 done: tests in `editorWords.test.js` and `routineViews.test.js`; the Library flow in `e2e/leave-halfway.cjs` checks a copied routine in Lines and Steps. Seen and queued: `20261207-lines-flags-takes.md`.
