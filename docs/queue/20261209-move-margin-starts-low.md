---
title: Move cards in the margin start low on the page instead of at the top
kind: improvement
status: inbox
captured: 2026-12-09
where: ThinkPad, move margin (desktop width)
size:
until:
investigated_at:
files: [src/thinkpad/components/MoveMargin.vue]
---

## Saw
"The open threads are aligned at the bottom, not the top, so it looks awkward."

Screenshot: the margin is empty for its top fifth; the first card begins level with the second paragraph, and the fourth card runs off the bottom of the margin.

## Expected
Cards read from the top of the margin, without a large empty gap above them and the last one cut off below.

## Steps (phone)
Desktop width (margin is md and up): open a pad with several moves, the first of them on a passage that is resolved or lower down.

## Exit test
Open such a pad: the first card sits at the top of the margin and all cards are reachable. Select a card: it still lines up with its passage.

## Findings
Not investigated. Note from reading `MoveMargin.vue` `layout()`: each card is placed level with its passage (`y - 10`), by design ("like a comment in a word processor"); cards whose mark is gone (resolved, set aside) get `Infinity` and are stacked after. Whether to keep passage alignment (and only close the gap) or stack from the top is Miguel's call.

## Log
- 2026-12-09 captured
