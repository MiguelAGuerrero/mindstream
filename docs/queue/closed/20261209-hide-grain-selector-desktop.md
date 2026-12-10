---
title: Hide the word / phrase / sentence selector on desktop
kind: bug
status: done
captured: 2026-12-09
where: ThinkPad editor, desktop width (the selector shown on mobile)
size: s
until:
investigated_at: aae4f2d
files: [src/thinkpad/components/ThinkPadPanel.vue, e2e/leave-halfway.cjs]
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
- Cause (verified): `src/thinkpad/components/ThinkPadPanel.vue` shows the word / phrase / sentence / ¶ lens (`.thinkpad-pick-lens`) whenever `selectionState.pick` is set (the template's `v-if="selectionState.pick"`), with no screen or pointer condition. A pick is made only by a plain click or tap on a paragraph (ProseMirror `handleDOMEvents.click` → `tapPick`); a desktop drag selection opens the picker with no pick, so the lens never applies to it.
- Why it fails with a mouse (inferred, not reproduced): a click also moves the editor's caret; `onSelectionUpdate` dismisses the picker on an empty selection, so the lens fights the native selection and a second click starts over.
- Fix (default chosen): show the lens only at phone width, using the panel's existing 600px phone breakpoint (its docking CSS `@media (max-width: 600px)` already assumes it). Desktop keeps click-to-pick and the moves.
- Test: a browser check at desktop width (1280×800, mouse) that clicking a paragraph in Reflect shows the moves but no `.thinkpad-pick-lens`; the 390×844 flows keep the lens (`e2e/leave-halfway.cjs` "a question on a few words of a paragraph").
- Risk: low. Lifecycle: not involved.

## Log
- 2026-12-09 captured
- 2026-12-10 investigated; default chosen after Miguel ran /queue tend on the suggested defaults (confirm at plan approval)
- 2026-12-10 approved by Miguel ("Proceed")
- 2026-12-10 done: `ThinkPadPanel.vue` shows the lens only when Vuetify's `xs` (under 600px) holds, the same line as the picker's docked phone layout. A click at desktop width still picks the sentence and offers the moves. Flow added: "the word / phrase / sentence lens shows on a phone and not at desktop width …" (failed before: "the lens still shows at desktop width"). Why the lens failed with a mouse was not reproduced (inferred: a click moves the caret and an empty selection dismisses the picker); with the lens gone at desktop width it no longer matters there.
