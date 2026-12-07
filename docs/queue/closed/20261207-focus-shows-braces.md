---
title: Focus's outline shows a routine's stored words with braces, not the sentence it was written as
kind: improvement
status: done
captured: 2026-12-07
where: Focus, a run's outline, phone
size: s
until:
investigated_at: b370335
files: [src/focus/model/runViews.js, src/runbook/notation.js, src/focus/model/runViews.test.js]
---

## Saw
Noticed while checking Revision 100 (routines written as lines). A routine written as "Skim the contents and split {book} into {chapters}" / "For every chapter:" / "Answer my {question} from the {main ideas}" runs in Focus with its later steps listed as "Skim the contents and split {book} into chapters", "For each chapter in {chapters}" and "Answer my {question} from the {main idea}": the engine's stored words, braces showing, and the collected value in its engine name (singular) rather than as written.

## Expected
The outline reads as the routine's lines read: values shown as plain words (Revision 92: no braces on screen), and each step's sentence as written when it is kept beside the step (`said.line`, src/runbook/notation.js), with "For every chapter" for the loop.

## Steps (phone)
1. In Routines, New, write the lines above, Save, Start.
2. Look at the steps listed under the current one in Focus.

## Exit test
The same routine started in Focus lists its upcoming steps without braces and with "main ideas" as written; a run started then left halfway still ends from Home.

## Findings
- Verified: the outline prints `row.words` (RunOutline.vue:75) from runSteps (runViews.js) ← seeItAll (runView.ts) ← wordsOf (run.ts), the stored text with braces; a loop row is its block's words "For each x in {list}".
- Verified: Routines prints the line as written (`said.line`, kept on the item) only while it still matches (notation.js printNotation: `kept.words === i.text && kept.out === out`; a loop: `kept.item/list`). `said.line` itself keeps braces and a loop's trailing ":".
- Fix: in runSteps, a row's words are the kept line when it is current (same check, exported from notation.js), else the stored words; then braces are dropped and a trailing ":" trimmed. Test in runViews.test.js. Lifecycle not involved (display only).

## Log
- 2026-12-07 captured
- 2026-12-07 investigated
- 2026-12-07 done: runSteps shows each row as written in Lines while that line is current (`lineAsWritten`, sharing printNotation's check), else its own words; braces and a For every's ":" dropped. Test in runViews.test.js
