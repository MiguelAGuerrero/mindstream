---
title: Focus's outline shows a routine's stored words with braces, not the sentence it was written as
kind: improvement
status: inbox
captured: 2026-12-07
where: Focus, a run's outline, phone
size:
until:
investigated_at:
files: []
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

## Log
- 2026-12-07 captured
