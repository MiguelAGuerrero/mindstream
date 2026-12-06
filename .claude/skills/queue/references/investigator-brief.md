# Investigator brief

Use this for each read-only investigator in Tend phase 2. Send all the briefs in **one** message, so the agents run in parallel. Fill in every part. The brief is the only context the agent has.

```
Investigate one queued item in the Mindstream repo at /home/user/mindstream.
Mindstream is a local-first, single-user Vue 3 + Pinia + Vuetify app, used mostly
on a phone. Read CLAUDE.md first.

The item (verbatim from docs/queue/<id>.md):
  Saw: <...>
  Expected: <...>
  Steps: <...>
  Where: <...>

Already known / ruled out: <anything from triage, or "nothing yet">.

Find the cause. Start from the screen or flow named in "Where", follow the code
path the steps exercise, and stop when you can point at the line(s) that produce
the behaviour seen. Do not assume the cause is in the first plausible place:
check that the code you cite actually runs on the steps given.

Read only. Do not edit, create or delete any file, and do not run the dev server.
You may run `npm test -- <pattern>` to see existing tests.

Report, in this shape and nothing else (under 300 words):
  Cause: <one or two sentences>
  Evidence: <file:line for each claim, each labelled verified (you read and traced it)
            or inferred (likely, not traced)>
  Files to touch: <list>
  Failing test to write: <file, and what it asserts; prefer a pure store or domain
            test over a browser test>
  Lifecycle: <does the fix add or change anything a person can start or end? yes/no, what>
  Risk: <what else uses this code; what could break>
  Wider pattern: <is this probably one instance of a class seen elsewhere? name one
            other place if you saw it; do not go looking>
  Confidence: high | medium | low, and what would raise it
```

## Why the brief is shaped this way

- **The symptom, not a theory.** An investigator given a suspected cause tends to come back having confirmed it. Given only the symptom, it has to find the cause itself.
- **Read-only.** This is what makes running investigators in parallel safe. Nothing they do can conflict.
- **A fixed, short report.** The main agent combines up to five of these reports, and each costs context. A fixed shape makes them quick to compare and check.
- **Evidence labels.** Agents report mistakes as confidently as real findings. The labels show the main agent which claims to check before writing them into the item.
- **"Do not go looking" for the wider pattern.** One investigator per item stays focused on its item. Widening an item into a whole class of problem is the `ux-audit` skill's job, and Miguel decides whether to do it.
