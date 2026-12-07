---
title: There is no way to make a connection; add Connect, which inserts a paragraph without moving what it ties together
kind: improvement
status: done
captured: 2026-12-06
where: ThinkPad, Reflect, phone
size: m
until:
investigated_at: 98b0b59
files: [src/thinkpad/domain/thinkPadModel.js, src/thinkpad/domain/padPersistenceMapper.js, src/thinkpad/store/padStore.js, src/thinkpad/ThinkPadPage.vue, src/thinkpad/components/ThinkPadPanel.vue, src/thinkpad/components/SelectionBar.vue, src/thinkpad/editor/thinkPadInPlaceExtension.js]
---

## Saw
"Currently, there's no obvious way to perform a connection in the UI. I can't find it." Came up after a doubt surfaced an unstated premise (the routine assumes the person has agency) and the later paragraphs needed tying to it: "I could have just formed the connection or performed the synthesis to resolve the tension between the resolved doubt and the rest of the thread." And: "the thing about connections is that it's an insertion rather than a synthesis."

Noted while discussing (not investigated): Link under ⋯ in the passage picker links one passage to one paragraph and seems hidden when the selection overlaps a thread; Synthesize folds its picks under the new idea as evidence; there is a `connect` move in `src/thinkpad/moves.js` that does not appear in the picker.

## Expected
A connection as Revision 17 defines it: new text that refers to two or more passages, inserted into the draft without moving or replacing them.

Proposal (mocked at https://claude.ai/artifact/8iZxFV4ZREhxpZBg5MLknM): reuse Synthesize's select-in-place; Next opens a writing box after the first pick (an arrow moves it down); Insert adds one paragraph, waiting for the next draft with Undo; the picks stay where they are, each with a ↔ mark; the new paragraph has "↔ N", which shows the picks as they read when linked (snapshot, "Refined later").

Answered at capture (Miguel, 2026-12-06): "same as synthesis because it relies on the same selection logic. Any aggregate operation, so effectively an operation that relies on multiple selections of paragraphs, should be in the same view." So Connect is not a separate entry: there is one selection view for paragraphs, and every operation over several paragraphs (Synthesize, Connect, any later one) is offered from it. The mock's own "Connect" header is superseded by this.

Also answered (Miguel, 2026-12-06): "A result that hasn't landed can't be selected, and paragraphs get the bidirectional mark in the margin." So only text already in the draft can be picked (a waiting result is picked after Next draft), and every paragraph a connection ties together shows a ↔ mark in its margin.

Still open for triage: in the shared selection view, is the operation chosen after selecting (Next offers Synthesize or Connect; recommended) or before (each operation's button opens the same view, as Synthesize works today)?

May be a product decision (a new action in Reflect); triage decides whether to promote it.

## Steps (phone)
1. Open a ThinkPad with several paragraphs and enter Reflect.
2. Try to write one new paragraph that refers to two of them without moving them.

## Exit test
Select three paragraphs with Connect, write a line, Insert: one new paragraph appears after the first pick, the picks are unmoved, ↔ 3 lists them; Undo removes it. Then start Connect, select, write a few words, back out with ✕ or Cancel, and check Home.

## Findings
- Verified: Synthesize's in-place flow (ThinkPadPage selectMode → padStore.startSynthesis → composer widget → insertSynthesis stages it for the next draft) and the reveal's "annotate" write-back (spliceStepIntoPad inserts after the anchor, keeping it) together are Connect: a synthesis thread anchored on the first pick, written back as a new paragraph.
- Miguel 2026-12-07: the operation is chosen after selecting.

## Log
- 2026-12-06 captured
- 2026-12-06 entry answered: aggregate operations share Synthesize's selection view
- 2026-12-06 answered: waiting results can't be picked; picks get a ↔ margin mark
- 2026-12-07 done (Revision 106): Select → Next → Connect or Synthesize; connection kept as `doc.connections`; ↔ marks
