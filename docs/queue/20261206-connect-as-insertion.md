---
title: There is no way to make a connection; add Connect, which inserts a paragraph without moving what it ties together
kind: improvement
status: inbox
captured: 2026-12-06
where: ThinkPad, Reflect, phone
size:
until:
investigated_at:
files: []
---

## Saw
"Currently, there's no obvious way to perform a connection in the UI. I can't find it." Came up after a doubt surfaced an unstated premise (the routine assumes the person has agency) and the later paragraphs needed tying to it: "I could have just formed the connection or performed the synthesis to resolve the tension between the resolved doubt and the rest of the thread." And: "the thing about connections is that it's an insertion rather than a synthesis."

Noted while discussing (not investigated): Link under ⋯ in the passage picker links one passage to one paragraph and seems hidden when the selection overlaps a thread; Synthesize folds its picks under the new idea as evidence; there is a `connect` move in `src/thinkpad/moves.js` that does not appear in the picker.

## Expected
A connection as Revision 17 defines it: new text that refers to two or more passages, inserted into the draft without moving or replacing them.

Proposal (mocked at https://claude.ai/artifact/8iZxFV4ZREhxpZBg5MLknM): reuse Synthesize's select-in-place; Next opens a writing box after the first pick (an arrow moves it down); Insert adds one paragraph, waiting for the next draft with Undo; the picks stay where they are, each with a ↔ mark; the new paragraph has "↔ N", which shows the picks as they read when linked (snapshot, "Refined later").

Open questions for triage:
- Where Connect is entered: beside Synthesize in the bar, or as the second choice after "Select paragraphs".
- Whether a result still waiting for the next draft (such as a doubt's resolution) can be picked.
- Whether picks get a ↔ margin mark, or only the connection shows it.

May be a product decision (a new action in Reflect); triage decides whether to promote it.

## Steps (phone)
1. Open a ThinkPad with several paragraphs and enter Reflect.
2. Try to write one new paragraph that refers to two of them without moving them.

## Exit test
Select three paragraphs with Connect, write a line, Insert: one new paragraph appears after the first pick, the picks are unmoved, ↔ 3 lists them; Undo removes it. Then start Connect, select, write a few words, back out with ✕ or Cancel, and check Home.

## Findings

## Log
- 2026-12-06 captured
