---
title: Hide the word / phrase / sentence selector on desktop
kind: bug
status: inbox
captured: 2026-12-09
where: ThinkPad editor, desktop width (the selector shown on mobile)
size:
until:
investigated_at:
files: []
---

## Saw
"The selector that appears on mobile for word, phrase, and sentence does not work on desktop. Let's hide it from desktop view."

## Expected
The word / phrase / sentence selector shows only at phone size; desktop selection works as it does without it.

## Steps (phone)
1. Open a pad at desktop width.
2. Select text: the word / phrase / sentence selector appears, and choosing in it does nothing.

## Exit test
At desktop width the selector does not appear and selecting text still offers the moves. At 390 by 844 with touch the selector still appears and works.

## Findings
Not investigated. Open question for tend: "does not work" on desktop may be a bug worth knowing the cause of (click vs touch handling) even if it is hidden.

## Log
- 2026-12-09 captured
