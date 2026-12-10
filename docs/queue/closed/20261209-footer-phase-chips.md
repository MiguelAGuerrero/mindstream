---
title: Reflect / Draft / Write chips in the footer are cramped and their pill shape clashes with the footer
kind: improvement
status: done
captured: 2026-12-09
where: ThinkPad, page footer (draft phase bar)
size: xs
until:
investigated_at: aae4f2d
files: [src/thinkpad/components/DraftPhaseBar.vue]
---

## Saw
"The reflect, draft, and write chips are a little spaced tightly, and the pill shape doesn't really mesh well with the rectangular footer stylistically."

## Expected
More room between Reflect, the Draft navigator and Write, and a shape that matches the rectangular footer.

## Steps (phone)
1. Open a pad with text and tap Reflect.
2. Look at the footer bar at the bottom of the page.

## Exit test
At desktop and at 390 by 844, the footer controls have clear spacing, a shape consistent with the footer, and each is still easy to tap.

## Findings
- Cause (verified): `src/thinkpad/components/DraftPhaseBar.vue` styles the bar (`.phase-pill`) and every control in it with `border-radius: 999px`, with `gap: 0` and `padding: 3px`.
- Fix (default chosen): one rectangular bar with the footer's corners (8px; controls 6px), 8px between controls, 40px tap height kept on phones.
- Test: style only. A browser check that the bar's corner radius is no more than 8px and its controls are at least 6px apart, plus a screenshot at 390×844 and at desktop width. No unit test (nothing but CSS changes).
- Risk: low. Lifecycle: not involved.

## Log
- 2026-12-09 captured
- 2026-12-10 investigated; default chosen after Miguel ran /queue tend on the suggested defaults (confirm at plan approval)
- 2026-12-10 approved by Miguel ("Proceed")
- 2026-12-10 done: `.phase-pill` is a rectangle (8px corners, its buttons 6px), 8px between controls, padding 4px 6px; phone tap heights kept. Browser check added at the start of the "a move made by accident …" flow (radius ≤ 8, controls ≥ 6px apart); it failed before (radius 999, gap 3) and passes after. Seen at 390×844 and 1280×860.
