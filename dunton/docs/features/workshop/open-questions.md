---
title: Dunton — Workshop tracker — open questions
type: open-questions
app: dunton
feature: workshop
---

# Open questions — Workshop tracker

The spike is implemented. These are the questions it deliberately left open.

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | What is the disposition of the `workshop.*` request family — freeze, rename, or retire? | [dunton-protocol](../dunton-protocol/README.md) Work package A | One of four inputs Decision B depends on. |
| Q2 | Does Forgehouse Craft authoring ever become product, and on what evidence? | Long horizon | ADR-0014 permits it; nothing schedules it. |
| Q3 | What would a conditional Profile grant for a Craft require? | Future charter | Profile-scoped authority is a much larger review than this spike. |
| Q4 | Does the DPPS `workshop` extension namespace survive a portable-format revision? | DPPS work | Provider-specific fields live in namespaced extension objects; this is one. |

## Notes

**Q1 is time-sensitive in the same way protocol conventions are.** An
implemented request family that nobody dispositions is likely to be frozen by
default simply because it exists — which would grant a spike a permanent
compatibility promise it was never meant to carry.
