# Why the queue works the way it does

Each decision below gives the default chosen, the principle behind it, the established practice it follows, and when to change it. Change the skill only for a reason that answers the principle, not because the default feels slow.

## 1. Capture and processing are separate steps

**Decision.** Capture writes the observation and stops. Investigation and fixing happen later, in a tend session.

**Principle.** Collecting work and doing it compete for attention, so keep them apart. Capture has to be cheaper than forgetting, or it stops happening.

**Practice.** David Allen's *Getting Things Done* separates capture from clarify. Kanban has a "to do" column that holds work before anyone pulls it. Issue trackers keep filing a report apart from triaging it.

**Cost.** An item captured in a hurry can be too thin to act on. Capture asks one question in that case, while the memory is fresh, and asks nothing otherwise.

## 2. The queue is plain files in the repository, one per item

**Decision.** Items live in `docs/queue/<YYYYMMDD>-<slug>.md`, not in GitHub Issues or Notion.

**Principles.**
- *State that outlives the session.* An agent's context ends with the session, and files do not. The next session starts by reading them.
- *Keep the spec next to the code.* An investigator can cite `src/…:120` in the item, and the commit that fixes the item can change the item in the same commit.
- *Ids that need no coordination.* A date plus a slug never collides, even across parallel branches. A counter (`#14`) would collide when two sessions capture at the same time.
- *One file per item.* Two sessions adding to one `QUEUE.md` would conflict when merged. Two new files never do.

**Practice.** Anthropic's guidance on harnesses for long-running agents keeps a feature list and a progress file in the repository, and has the agent commit after each unit of work. Spec-driven tools (GitHub Spec Kit, Kiro) keep the spec as markdown beside the code. Architecture decision records (ADRs) use the same one-file-per-decision pattern.

**When to change.** If capture from the phone becomes the bottleneck, add an input (a GitHub issue form, or a Mindstream capture template) that a tend session converts into item files. The files stay the record.

## 3. Unmerged branches are searched, not ignored

**Decision.** Capture commits to the current session branch. Tend starts by gathering item files from every `origin/*` branch.

**Principle.** Make the right path the easy one. Capture should not have to know which branch is "the queue branch", and pushing to `master` publishes the app.

**Cost.** One extra step in tend, done by the helper script (`queue.cjs remote`).

## 4. Triage first, and every question asked at once

**Decision.** One triage pass merges duplicates, sizes items, checks them against product rules, and picks a batch. All questions go to Miguel in one message, each with a recommendation.

**Principle.** The scarce resource is the person's attention, not the agent's time. Interrupt once, and only for decisions that are his.

**Practice.** Human-in-the-loop design: batch the questions, recommend an answer, and keep working on whatever does not depend on the reply. This also matches the `product` skill and Miguel's own preference: one batch of questions, never a drip.

## 5. Small batches (at most 5 items)

**Decision.** A tend session takes at most five items. The rest wait.

**Principle.** Limit work in progress. Small batches finish and teach you something. Large ones stall halfway and leave half-done work behind, which is the same failure the lifecycle rule exists to prevent.

**Practice.** Kanban's work-in-progress limits and Lean's small batch sizes. Anthropic's long-running-agent guidance also works on one feature at a time, and leaves the code clean when the session ends.

**When to change.** Raise it once several sessions in a row finish their whole batch with time to spare.

## 6. Reading in parallel, writing one at a time

**Decision.** Investigation runs up to five read-only agents at the same time. Implementation does one item after another, in a single line of commits.

**Principle.** Run work in parallel only where it cannot conflict. Reading has no conflicts, so splitting it across agents gives speed, and also isolation: each investigator's file reading stays in its own context, and only a short report comes back. Writing does conflict. Two agents changing overlapping code make decisions the other cannot see, and the merge is where the bugs appear.

**Practice.**
- Anthropic, *How we built our multi-agent research system*: an orchestrator with parallel read-heavy workers. Their point is that it pays off on breadth-first, independent subtasks and less so where agents need shared context.
- Cognition, *Don't Build Multi-Agents*: the argument that agents writing in parallel without shared context make conflicting decisions. Their remedy is a single thread for writes.
- Claude Code's subagent guidance: use subagents to keep exploration out of the main context, and keep their reports short.

**When to change.** Items that touch completely separate files could be built in parallel in separate git worktrees. Try it only after serial tending works reliably, and merge one item at a time.

## 7. Give investigators the symptom, not a theory

**Decision.** The investigator brief contains what was seen and how to reproduce it. It never says "I think it's X".

**Principle.** Avoid anchoring. An agent asked to check a hypothesis tends to confirm it. An agent given the symptom has to follow the code.

**Practice.** The same reason scientific review is blinded and code review starts from the diff, not from the author's summary. The Agent tool's own guidance warns about this.

## 8. Check what agents report before trusting it

**Decision.** The main agent opens the cited `file:line` for the main claim before writing the findings into the item. Findings are labelled verified, inferred or reported.

**Principle.** A summary is a claim, not evidence. Agents report mistakes in the same confident tone as facts.

**Practice.** "Trust, but verify". In code review, a reviewer checks the line, not the comment. The `ux-audit` and `product` skills label evidence the same way.

## 9. A record of when the findings were made

**Decision.** Each investigation records `investigated_at` (a commit) and `files`. Before implementing an item, `queue.cjs stale` lists commits since then that touch those files.

**Principle.** Knowledge goes stale as the code changes, so record when it was true and check it before relying on it.

**Practice.** Optimistic concurrency: record a version, check it before acting. This is the same idea as the `base_version` check on a publish, or an HTTP `If-Match` header.

## 10. A human checkpoint at the plan, not at each step

**Decision.** One approval, after investigation and before any code. Implementation then runs without stopping, unless an item fails.

**Principle.** Put the human where their judgment changes the outcome the most for the least of their time. A plan with causes, evidence and proposed tests is the cheapest point at which to say "not that one" or "wrong order".

**Practice.** Anthropic's recommended Claude Code loop: explore, plan, code, commit, with plan mode for review. Spec-driven development: approve the spec, then build. In code review terms, review the design before the diff.

## 11. A failing test first, one commit per item, keep the branch green

**Decision.** Each item starts with a test that fails, and ends with `npm test` green and one commit that contains both the code and the updated item.

**Principles.**
- *An executable definition of done.* An agent can tell when an item is finished because the test turns green. "Looks right" is not a check.
- *Small, reversible steps.* One commit per item can be reverted on its own.
- *Never leave the branch broken.* An item that fails is reset and logged, and the next item starts from green.

**Practice.** Test-driven development, which agents follow well because the test gives them a clear goal. Continuous integration keeps the main line green. Anthropic's long-running-agent guidance commits after each feature and leaves the code clean.

## 12. A limit on attempts per item

**Decision.** At most two fresh attempts after the first test. Then reset, write down what was tried, and move on.

**Principle.** Bound the cost of a failure. An agent stuck on one item will use up the whole session. A written note of a failed attempt is worth more than a sixth retry, because the next session (or Miguel) starts from it.

**Practice.** Retry budgets and circuit breakers in distributed systems. Time-boxed spikes in agile work.

## 13. The queue follows the lifecycle rule too

**Decision.** Every item ends as done, dropped, deferred (with a date) or promoted. Triage starts by bringing up old items and recommending an ending for each.

**Principle.** The repository's own rule: nothing is listed as unfinished without a way to end it. A backlog that only grows teaches its owner to stop reading it.

**Practice.** Backlog grooming in agile teams. Issue bots that close stale issues, but with a person choosing the ending instead of a timer.

## 14. Big items leave the queue

**Decision.** `too-big` items, and anything that changes what a tool is or does, are promoted to the `product` skill.

**Principle.** Each process has one job. The queue is for work inside decisions already made. Product decisions need the slower path (research, decide, plan a slice) and Miguel's explicit say.

## 15. The item file is the whole brief

**Decision.** Items are written so a fresh agent with no other context could implement them. They contain the steps to reproduce, the exit test, findings with `file:line`, and the attempt log.

**Principle.** Assume a cold start. Context will be lost: the session ends, the context is compacted, or the work goes to a subagent or a different session. Writing for a reader who knows nothing is what makes every one of those safe.

**Practice.** Good bug-report templates (steps, expected, actual). Anthropic's advice to brief subagents like a capable colleague who has never seen the code.

## Where this differs from common practice, on purpose

- **No tracker as the source of truth.** Teams use Jira, Linear or GitHub Issues because many people edit at once and need notifications. With one person and agents, a version-controlled file that agents can read and change wins.
- **No automatic merge to `master`.** Many agent pipelines open a pull request per issue automatically. Here `master` deploys, so publishing stays Miguel's call.
- **No parallel writers.** Some tools (Devin, Copilot's coding agent, Claude Code in worktrees) run many implementations at once, one branch each. That pays off with reviewers and a CI queue behind it. For one person reviewing, serial work with one plan to approve costs less attention.
