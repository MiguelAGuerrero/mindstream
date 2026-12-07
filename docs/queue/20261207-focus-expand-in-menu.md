---
title: Focus step card's collapse and expand are hidden behind a menu
kind: improvement
status: inbox
captured: 2026-12-07
where: Focus, the run card (phone)
size:
until:
investigated_at:
files: []
---

## Saw
"Another UX concern is that the collapse, expansion, and highlighting of the test runner prompt are hidden behind a context window, when normally that's something accessible in the corner of the screen."

(At capture, Expand/Collapse was found in the card's ⋯ "More for this step" menu, `src/focus/components/RunCard.vue`.)

## Expected
Expand/collapse reachable directly in a corner of the card, not behind the ⋯ menu.

## Steps (phone)
1. Focus, start a focus.
2. Look for expand/collapse on the card: it is only under ⋯.

## Exit test

## Findings

## Log
- 2026-12-07 captured (said during the Revision 102 Done-button work)
- 2026-12-07 Miguel: ignore "highlighting"; only expand/collapse is in scope
