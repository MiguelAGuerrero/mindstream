---
title: Focus step card's collapse and expand are hidden behind a menu
kind: improvement
status: done
captured: 2026-12-07
where: Focus, the run card (phone)
size: s
until:
investigated_at: b370335
files: [src/focus/components/RunCard.vue, e2e/leave-halfway.cjs]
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
In Focus, the step card has an Expand icon in its corner (no ⋯ needed); tapping it shows the card alone, with Collapse in the same corner; Collapse brings the outline back.

## Findings
- Verified: Expand/Collapse is a list item in both of RunCard's ⋯ menus: `.srun-top` (shown when not inline, i.e. expanded) at RunCard.vue:168, and `.srun-moves`'s ⋯ (the inline card in the outline, the normal view) at :326. FocusRunnerPage.vue:475 renders the card `inline` in the outline; :479 alone when expanded; :216 toggles `focusUi.expanded`.
- Fix: an icon button in the card's top-right corner (inline) / in `.srun-top` before ⋯ (expanded), aria-label "Expand step" / "Collapse step"; remove the two list items. Pause and ✕ already sit outside ⋯, so a corner icon follows precedent; Done stays the one primary action.
- Test: no RunCard component test exists; an e2e flow (tap Expand step, outline gone, Collapse step, outline back). Lifecycle rule: expanding is a mode; its ending (Collapse) becomes reachable in one tap.

## Log
- 2026-12-07 captured (said during the Revision 102 Done-button work)
- 2026-12-07 Miguel: ignore "highlighting"; only expand/collapse is in scope
- 2026-12-07 investigated
- 2026-12-07 done: Expand step in the inline card's top-right corner; Collapse step in the expanded card's top row; both removed from ⋯; e2e flow added
