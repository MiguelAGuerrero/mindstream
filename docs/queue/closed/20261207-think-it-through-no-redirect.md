---
title: ThinkPad "Think it through" doesn't open the routine it starts
kind: bug
status: done
captured: 2026-12-07
where: ThinkPad, Think it through
size: xs
until:
investigated_at: 79055d3
files: [src/focus/components/RunCard.vue, e2e/leave-halfway.cjs]
---

## Saw
"When trying to think it through, ThinkPad, it doesn't automatically end in the routine itself. It doesn't open up automatically. You have to click on the button again, so there's no redirection."

## Expected
Tapping Think it through opens the routine it starts, in one tap.

## Steps (phone)
1. ThinkPad, a pad, Think it through.
2. The routine does not open; tapping the button again does.

## Exit test
In Focus, Break down a step, then (box focused, keyboard up) tap the notebook icon once: ThinkPad opens with the request. Then end the run from Home and nothing waits.

## Findings
- Miguel (2026-12-07): the button was Break down's ThinkPad icon in Focus ("Think it through in ThinkPad"), RunCard.vue.
- Inferred cause (not reproducible headless: no on-screen keyboard): Break down focuses its box (keyboard up); the first tap on the icon takes focus from the box, the keyboard closes and the layout jumps, so the click misses. Verified: the icon (and "Steps from a routine" beside it) lacked `@mousedown.prevent`, which the neighbouring "Out of the For every" button has for this reason. The handler itself routes to ThinkPad in one call (FocusRunnerPage handleAskForSteps → router.push).

## Log
- 2026-12-07 captured (said during the Revision 102 Done-button work)
- 2026-12-07 done: both source buttons keep the box's focus (`@mousedown.prevent`); e2e checks focus is kept on press
