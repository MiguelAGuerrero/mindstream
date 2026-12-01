# Goals persona simulation (2026-12-01)

Five personas walk through Goals as it is built today (slice 5, `master` at `3d88188`), to find its strengths, limits and
weaknesses before slice 6 ("Change how this goes" and the checkpoints).

The screens each persona meets are recorded from the real implementation, not the design: `screens-make.md`,
`screens-find.md`, `screens-decide.md` (one section per screen: the words, what it starts from and ends with, the field,
the button). They were made by driving the engine through the shipped routines with placeholder answers.

What else is true of the app today (for the simulations):
- **Start a goal** asks, one per screen: what you want to end up with; making / finding out / deciding; how you'll know
  it's done enough (skippable); how much time or effort (skippable); "have you done something like this before?" (only
  with earlier goals of that kind); then shows the plan in plain words, and Start. The aim fills screen 1, which is passed.
- The answers to "done enough" and "time or effort" are offered (pre-filled, editable) when the routine asks for them.
- A goal shows one step at a time: the words, "Starts from" / "Ends with", one text box labelled in plain words, Back and
  Next ("Begin" on a way of working, "Finish" on the last step). A text box for a list (where the routine goes through
  each item) says "One per line"; every other box takes free text, even when the step asks for "two or three things".
- Behind ⋯: Look underneath (opens the routine in Routines, the technical editor), Set aside, Remove (with Undo).
- Home lists each open goal as one row ("At: <the step>") with Set aside.
- When the last step is done, what the routine gives back is kept as the goal's outputs; a link in the words is kept.
- **There is no way yet to change how a goal goes from inside Goals** (that is slice 6). The only way to change the
  method is Look underneath, then Edit in Routines.
- Nothing is generated: the app only asks.

Reports: `persona-*.md`. The synthesis: `../goals-persona-simulation.md`.
