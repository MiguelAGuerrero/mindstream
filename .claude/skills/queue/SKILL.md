---
name: queue
description: Keep a queue of small pieces of work for Mindstream (bug fixes, improvements, chores, small ideas) and work through it later in an agent-friendly way. Two modes. Capture ("/queue add <what I saw>", "queue this", "add to the queue", "note this bug for later", "remind me to fix", "put it on the list") writes one short item file and stops, without investigating or fixing. Tend ("/queue tend", "work the queue", "let's fix the queued bugs", "clear the backlog", "I'm ready to work on the app") gathers the items, triages them, investigates them with parallel read-only agents, shows a plan for approval, then implements them one at a time, test-first, with one commit per item. Also use for "/queue" with no argument (show what is queued), "what's in the queue", "drop/defer that item", and when a session finds an unrelated defect worth noting for later instead of fixing it in passing.
---

# Queue: capture now, tend later

Mindstream is built by one person on a phone, with agents doing much of the work. Small problems turn up while using the app, and that is a bad time to fix them: it breaks the use, and a fix started from a half-remembered symptom tends to be guessed. This skill splits the work in two.

- **Capture** takes seconds and records what was seen, while it is fresh.
- **Tend** is a separate, focused session. It reads first (in parallel, because reading cannot conflict), writes second (one item at a time, because writes can), and stops once for Miguel's approval in between.

The queue lives in `docs/queue/`, one markdown file per item. `references/principles.md` says why each choice was made and which established practice it follows. Read it if you need to change how this skill works.

The queue must follow the lifecycle rule in `CLAUDE.md` too. Every item ends as **done**, **dropped**, **deferred** (with a date) or **promoted** (passed to the `product` skill as a roadmap item). The skill never lets the queue fill up with items nobody will touch.

## Routing

| Request | Mode |
|---|---|
| `/queue add …`, "queue this", "note this for later", a defect found during other work | Capture |
| `/queue` with no argument, "what's queued" | Show |
| `/queue tend`, "work the queue", "I'm ready to work on the app" | Tend |
| "drop / defer / promote <item>" | End an item (see Endings) |

## Capture

Capture must stay cheap. Its only job is to keep the observation. Do not investigate, open source files, or fix anything, even if the fix looks obvious. The investigation happens later, in parallel with the others, against the code as it is at that time.

1. Write `docs/queue/<YYYYMMDD>-<short-slug>.md` from `references/item-template.md`. Fill in what the person said, keeping their own words in **Saw**. Infer `kind` and `where` if they are clear, and leave a field empty rather than guess. Set `status: inbox`.
2. If the observation is too thin to act on later ("Home is weird"), ask **one** question now, while they still remember: what did you see, and where? Otherwise ask nothing.
3. Commit only that file (`queue: add <slug>`) and push the current session branch. Never push to `master`, because that publishes the app.
4. Reply in one or two lines: the item's id, and anything left empty that tend will need to ask about.

When another skill finds an unrelated defect while working, it captures it the same way and carries on with its own task.

## Show

Run `node .claude/skills/queue/scripts/queue.cjs list`. Show the open items grouped by status, oldest first, with their age. Point out items older than 30 days.

## Tend

Before starting, read `CLAUDE.md` and `.claude/skills/product/references/mindstream-rules.md`. Then work through the phases in order. Each phase ends with something written to the item files, so a session that stops partway leaves the queue usable for the next one.

### 0. Ground and gather

- `git fetch origin`, then `git status`, `git log --oneline -5` and `npm test`. Note any tests already failing, so later failures can be told apart from them.
- Work on the session branch. If `master` has moved ahead of it, merge `origin/master` first.
- Items may have been captured on branches that were never merged. Run `node .claude/skills/queue/scripts/queue.cjs remote`. It lists item files that exist on `origin/*` branches but not here. Bring each one in with `git checkout origin/<branch> -- <path>` and commit them together (`queue: gather N items`).

### 1. Triage (main agent, in order)

Purpose: decide what this session will work on, and get every question to Miguel at once.

- **Review old items first.** For every open item older than 30 days, or deferred past its date, recommend an ending: drop it (say why), defer it (give a new date), or keep it. This stops the queue growing forever.
- **Merge duplicates.** Keep the clearer item, and copy the other's **Saw** into it under a note saying where it came from.
- **Size each item:** `xs` (an obvious one-liner), `s` (one area, one test), `m` (a few files), or `too-big`. A `too-big` item, or one that changes what a tool is or does, is a product decision: mark it `promoted` and pass it to the `product` skill. The queue is for work inside decisions already made.
- **Check against the rules digest.** If an "improvement" conflicts with a settled decision, say so. It is not a queue item until Miguel decides.
- **Choose the batch:** at most **5** items, highest value first, with related items together. The rest wait. A small batch ships, and a large one stalls halfway.
- **Ask once.** Gather every question about vague items into **one** message, with a recommendation for each. While waiting for answers, go on to the items that have no questions. Mark an unanswered item `needs-answer` and leave it out of the batch.

### 2. Investigate (parallel, read-only)

Purpose: understand each item before any code is written, without filling the main context with file contents.

- Skip investigation for `xs` items where the cause is clear from the symptom. Note "no investigation needed" in the item.
- For the others, start up to 5 read-only investigators (`Explore` agents) **in one message**, so they run in parallel. Give each one item, or a small group of items that are clearly related. Use `references/investigator-brief.md`. Give each agent the symptom and the steps to reproduce, **not your theory about the cause**: an agent given a hypothesis tends to report it confirmed.
- Treat what comes back as a draft. Before writing the findings into the item, check the main claim yourself: open the cited `file:line` and confirm it says what the report says.
- Write the findings into the item: the cause and its evidence label (verified, inferred or reported), the files to touch, the failing test to write, the risk, and whether the change touches the lifecycle rule. Set `investigated_at` to the current commit (`git rev-parse --short HEAD`) and `status: investigated`.
- If a bug looks like one example of a wider problem ("this probably happens on other screens too"), do not widen the item. Record it as a note that the `ux-audit` skill is a candidate, and leave the decision to Miguel.

### 3. Plan, then stop for approval

Purpose: one decision from Miguel, made with everything in front of him.

- **Order the batch.** Items that touch the same files go next to each other, in the order that keeps each step small. Independent items go highest value first. Every item is still done one after another.
- Present the plan as a table: order, item, cause in one line (with its evidence label), files, the test to be written, size, risk. Below it, list what is left out of the batch and why, and any endings recommended in triage.
- **Stop and wait for approval.** Implementation starts only after Miguel approves in his own words. He may change the order, cut items, or answer questions. Write his choices into the items.

### 4. Implement (one item at a time)

For each item, in the approved order:

1. **Check the findings are still current.** `node .claude/skills/queue/scripts/queue.cjs stale <item>` shows commits since `investigated_at` that touch the item's files. If any changed, re-read those places before trusting the findings.
2. **Write a failing test** that shows the bug, or the improvement missing. Run it and see it fail for the right reason.
3. **Make the smallest change that turns it green.** Keep to the item. Capture anything else you notice as a new queue item instead of fixing it now.
4. If the change adds or changes anything a person can start, follow the five steps in `CLAUDE.md`: declare it in `lifecycle.js`, and add a flow to `e2e/leave-halfway.cjs`.
5. Run `npm test`. When it is green, commit the code **and** the updated item together. Record the change in the item's Log, set `status: done`, and move the file to `docs/queue/closed/`. Use the message `fix|improve|chore: <title> (queue <id>)`. One commit per item means any item can be reverted on its own.
6. **If it fails,** stop working on this item before it eats the session. Use at most two fresh attempts after the first test is written. Then reset to the last green commit, write in the item's Log what was tried and what blocked it, set `status: investigated` (or `needs-answer`), and go on to the next item. One failed item must not leave the branch broken.

Implement in the main thread by default. If the context is getting long, hand single items to a fresh agent one after another, never at the same time. The item file is the whole brief, which is why it has to stand on its own.

### 5. Verify and record

- After the batch, run `npm test`, `npm run test:e2e` and `npm run build`. For items that change the UI, perform each one's exit test in the running app at phone size (390 by 844, touch) and take a screenshot.
- Push the branch, then merge it into `master` and push once the fixes are ready for manual testing (tests and the browser flows they touch pass): Miguel's standing instruction (Revision 101). Pushing `master` publishes the app. No pull request unless asked.
- Bring the roadmap up to date through the `product` skill's Record stage. Defects fixed go in the defect table.
- Report in this shape:

```
## Done
<one line per item: what a person saw before, what they see now; commit>

## Not done
<item, why, and what it needs: an answer, a fresh attempt, a product decision>

## Queue now
<counts by status; items recommended for ending>

## Checked
<what was run, and what was seen in the browser; what was not checked>
```

## Endings

Every ending is a status change plus a line in the item's Log saying why. Ended items move to `docs/queue/closed/` with `git mv`, which keeps their history and keeps the open queue short.

| Ending | When | Status |
|---|---|---|
| Done | Fixed and committed | `done`, with the commit |
| Dropped | No longer true, not worth it, or a duplicate | `dropped`, with the reason |
| Deferred | Real, but not now | `deferred`, with `until: <date>`. It stays in `docs/queue/` and comes back up in triage on that date |
| Promoted | Too big, or a product decision | `promoted`, with where it went (the roadmap section). Moved to `closed/` |

Endings are recommended by the agent and decided by Miguel, except **done**, which the commit proves.
