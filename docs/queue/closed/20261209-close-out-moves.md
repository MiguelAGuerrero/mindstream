---
title: No way to close out a move made by accident; Set aside doesn't get rid of it
kind: bug
status: done
captured: 2026-12-09
where: ThinkPad, move cards (margin on desktop, sheet on phone) and the bar inside a thread
size: m
until:
investigated_at: 06f745a
files: [src/thinkpad/domain/thinkPadModel.js, src/thinkpad/domain/moveCards.js, src/thinkpad/domain/moveCards.test.js, src/thinkpad/store/padStore.js, src/thinkpad/lifecycle.js, src/thinkpad/components/MoveCard.vue, src/thinkpad/components/MoveMargin.vue, src/thinkpad/components/MoveSheet.vue, src/thinkpad/ThinkPadPage.vue, e2e/leave-halfway.cjs]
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
Investigated at the commit above (verified unless marked).
- **Cause of the symptom:** Remove shows only when the move's thread is empty (`canRemove: !resolved && !t.hasWork && openInside === 0`, `src/thinkpad/domain/moveCards.js`; `hasWork` = thread text not blank). A move that runs a routine (Doubt and the rest) has its steps written into the thread as it opens (`padStore.drillIntoSpan` → `writeStepsInto`), so it "has work" from the first second and only Set aside is ever offered. `removeMove` → `discardThread` also refuses any thread with text, annotations, output or sub-threads.
- **Set aside:** the passage highlight already goes for a set-aside move (`ThinkPadPanel.vue` `threadAnnotations` filters out any `disposition`); the highlight in the screenshot came from a second, open thread on the same passage. What stays is the card: `moveCardsAt` keeps parked moves in the list (`setAside: true`), and on desktop they sort to the bottom of the margin because their passage has no mark. Home already leaves parked threads out (`openLoopsFor` skips any `disposition`).
- **Removing a thread with work, what goes with it:** the thread and its sub-threads (nested), its mark on the parent's passage (as `discardThread` does), items lifted from it into an ancestor's `lifted` list (`disposeOpenItem` kind "lifted" records `from`), and the surface pointer if it is inside it. Requests it sent (a Focus ask, a workflow slot) are cancelled by `useDecomposeHandoff.js` once the thread leaves the tree (`cancelOrphans`), and a cancel cannot be taken back, so **Undo must come before the removal happens**: the two-phase pattern of deleting a pad (`startDeletePad` / `undoDeletePad` / `finishDeletePad`, snackbar in `ThinkPadPage.vue`).
- **Defaults (Miguel ran /queue tend on them; confirm at plan approval):** Remove on every unresolved move, on its card and in the thread's ⋯, even with writing in it; an Undo notice for 6 seconds, saying when it had writing. Set aside folds the card into a collapsed "Set aside (N)" group at the end of the cards (margin and phone sheet), where Bring back and Remove are. No "Done without a result".
- **Plan:** domain `removeThread(pad, threadId)` (thinkPadModel.js: thread, anchor, lifted entries) with tests; `canRemove: !resolved`; store `startRemoveMove` / `undoRemoveMove` / `finishRemoveMove` (pending removal hides the card and its Home row; finished on unmount or when another starts); `lifecycle.js` gets "a move being removed (its Undo offered)"; the old "removeMove returns the same pad once the thread has text" test is rewritten to the new rule (deliberate change). Cards: a collapsed set-aside group in `MoveMargin.vue` and `MoveSheet.vue`.
- **Exit flow to add (`e2e/leave-halfway.cjs`):** make a Doubt move on a passage by accident; Remove from its card → card gone, Undo → back; Remove again and let it go → gone from the cards and from Home. Set aside → in the "Set aside (1)" group; Bring back → in the list again. Start a move and walk away → Home row ends it.
- **Risk:** medium (deletion of written work; guarded by Undo). Lifecycle rule: yes.
- **Product record:** changes the digest's default "ending a ThinkPad thread means set aside" (open to change): record a revision.

## Log
- 2026-12-09 captured
- 2026-12-10 investigated (two read-only passes, main claims checked by hand)
- 2026-12-10 approved by Miguel ("Proceed") with the defaults above
- 2026-12-10 done: `removeThread` (thinkPadModel.js) and `removeMove` now take any unresolved move with what is in it; store `startRemoveMove` / `undoRemoveMove` / `finishRemoveMove` (declared in lifecycle.js) hide the move from its cards and Home while a 6-second Undo notice is up; Remove on every unresolved card and "Remove this thread" in the thread's ⋯; set-aside moves fold into `SetAsideGroup.vue` (margin and sheet; on a phone the sheet moves on to the next move, or shows the group, and shows a move brought back). A reload during the Undo window keeps the move (nothing lost), as deleting a pad does. Flow added: "a move made by accident is removed with Undo …".
