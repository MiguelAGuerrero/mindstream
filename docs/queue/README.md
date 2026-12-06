# Work queue

Small pieces of work waiting for a tending session: bug fixes, improvements and chores. There is one file per item, named `<YYYYMMDD>-<slug>.md`. Open items are in this folder. Ended items (done, dropped, promoted) are in `closed/`.

The `queue` skill (`.claude/skills/queue/SKILL.md`) manages this folder. Capture an item with `/queue add <what you saw>`. Work through the queue with `/queue tend`. To see what is waiting, run `/queue`, or:

```
node .claude/skills/queue/scripts/queue.cjs list
```

Anything that changes what a tool is or does belongs in the roadmap, not here (`docs/PRODUCT_ASSESSMENT_AND_ROADMAP.md`).
