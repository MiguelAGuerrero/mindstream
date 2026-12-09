---
title: Reflect / Draft / Write chips in the footer are cramped and their pill shape clashes with the footer
kind: improvement
status: inbox
captured: 2026-12-09
where: ThinkPad, page footer (draft phase bar)
size:
until:
investigated_at:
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
Not investigated. The styles are in `DraftPhaseBar.vue` (`.phase-pill`, `border-radius: 999px`, `gap: 0`, `padding: 3px`, and 999px radii on its buttons).

## Log
- 2026-12-09 captured
