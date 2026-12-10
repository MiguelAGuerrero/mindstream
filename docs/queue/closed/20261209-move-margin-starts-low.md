---
title: Move cards in the margin start low on the page instead of at the top
kind: improvement
status: done
captured: 2026-12-09
where: ThinkPad, move margin (desktop width)
size: s
until:
investigated_at: aae4f2d
files: [src/thinkpad/components/MoveMargin.vue, src/thinkpad/components/moveLayout.js, src/thinkpad/components/MoveCard.vue]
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
- Cause (verified): `src/thinkpad/components/MoveMargin.vue` `layout()` puts each card level with its passage (`y - 10`); a card whose passage has no mark (resolved: its text was replaced; set aside) gets `Infinity` and is stacked after the rest. So the first card starts as far down as its passage, and cards with no mark pile up at the bottom and run off.
- Fix (default chosen): cards stack from the top of the margin in passage order; the selected card still moves level with its passage (the existing pivot), the cards before it stacking up from it. Resolved cards shrink to one line at the end of the stack. (Set-aside cards fold into a group: item close-out-moves.)
- Test: take the placement out of the component into a pure function (cards with y and height, the active id → tops) and test: with nothing selected the first card is at 0 whatever its passage's y; the selected card is level with its passage; unmarked cards follow. Then a browser look at desktop width.
- Risk: low to medium (layout feel). Lifecycle: not involved.

## Log
- 2026-12-09 captured
- 2026-12-10 investigated; default chosen after Miguel ran /queue tend on the suggested defaults (confirm at plan approval)
- 2026-12-10 approved by Miguel ("Proceed")
- 2026-12-10 done: placement moved into `src/thinkpad/components/moveLayout.js` (`stackCards`, tested): cards stack from the top in passage order, the selected card lines up with its passage (cards before it just above), cards with no mark follow; resolved cards fold to one line until selected (`MoveCard` `compact`); the set-aside group follows the stack. Card actions tightened so Open thread · Set aside · Remove fit one line in the 280px margin. Checked at 1280×860 with two moves, before and after selecting the lower one.
