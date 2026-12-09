---
title: No way to close out a move made by accident; Set aside doesn't get rid of it
kind: bug
status: inbox
captured: 2026-12-09
where: ThinkPad, move cards (margin on desktop, sheet on phone) and the bar inside a thread
size:
until:
investigated_at: e0b6458
files: [src/thinkpad/components/MoveCard.vue, src/thinkpad/domain/moveCards.js, src/thinkpad/components/MoveMargin.vue, src/thinkpad/components/MoveSheet.vue, src/thinkpad/ThinkPadPage.vue, src/thinkpad/store/padStore.js, src/thinkpad/lifecycle.js]
---

## Saw
"Currently, there's no way to resolve or close out moves. For example, if I accidentally create a doubt thread, 'set aside' doesn't actually get rid of it."

Screenshot: a Doubt card whose thread holds "# Rewrite the passage to say that" offers only Open thread and Set aside. A set-aside card ("Thread · Set aside") still sits in the margin with its passage highlighted.

## Expected
A move made by accident can be removed by tap, even after something was written in its thread, with Undo. Set aside visibly moves the move out of the way.

## Steps (phone)
1. In a pad, select a passage and make a Doubt move.
2. Open its thread and type a line (or let it be seeded), then go back.
3. Open the move sheet: there is no Remove, only Set aside.
4. Tap Set aside: the card stays in the list and the passage stays highlighted.

## Exit test
Make a doubt move, write in it, remove it from its card and from inside the thread: card and highlight go; Undo brings both back. Set aside a move: it leaves the main list for a folded "Set aside (N)" group, highlight quiet; Bring back restores it. Then start a move, walk away, and check Home.

## Findings
Already read while the report came in (verified, at 8f0a3c1 or thereabouts):
- `src/thinkpad/domain/moveCards.js` `canRemove: !resolved && !t.hasWork && openInside === 0`: Remove only for a thread with no text. `removeMove` calls `discardThread`, which refuses any thread with text, annotations, output or children (`src/thinkpad/domain/thinkPadModel.js` `discardThread`).
- The bar inside a thread (`ThinkPadPage.vue`, `drill-bar__actions`) offers Set aside / Bring back, never Remove.
- Set aside = `setAsideThread` → `disposeOpenItem(kind: "parked")`; the card keeps its place with a "Set aside" label (`MoveCard.vue` `meta`) and the mark is still drawn.
- Product rules (`mindstream-rules.md`, "Anything started can be ended") record "Ending a ThinkPad thread means set aside … a default, open to change". This item changes it: a product decision, record it.
- Proposed (asked, not yet answered by Miguel): Remove on every unresolved move, with Undo (delete-with-Undo like `startDeletePad`/`undoDeletePad`); set-aside moves fold into a collapsed group with a quiet highlight; no "Done without a result" for now.
- Lifecycle: removing a thread with work must settle any handoff it asked or accepted (`settleAccepted` / `cancelOrphans`), and the new actions go in `src/thinkpad/lifecycle.js`; add a flow to `e2e/leave-halfway.cjs`.

## Log
- 2026-12-09 captured
