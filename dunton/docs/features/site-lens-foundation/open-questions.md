---
title: Dunton — Site Lens foundation — open questions
type: open-questions
app: dunton
feature: site-lens-foundation
---

# Open questions — Site Lens foundation

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Which renderer modules are in the initial allow-list? | Charter design | Each added module is new attack surface with its own review. |
| Q2 | What is "route sensitivity", and who classifies a route? | Charter design | Feeds the Runtime's authorize/deny decision. |
| Q3 | How is a document epoch defined such that dynamic pages invalidate correctly? | Charter design | Too coarse leaves stale projections; too fine makes Lenses unusable. |
| Q4 | What happens when a fixture drifts because the site changed? | Charter design | Fail closed to the original page, presumably — but the person needs to know why. |
| Q5 | Does a Lens have any state that survives one invocation (e.g. reading position)? | Charter design | Any survival is Profile-local browser data at most, never Project state. |
| Q6 | If ADR-0030 later routes ambient quieting here, what would need to change? | Deferred | Recorded so the answer is designed rather than absorbed. |

## Notes

**Q6 is deliberately parked, not ignored.** Attention Controls send persistent
feed-removal demand toward Site Lenses. If it ever arrives, it needs adapter
ownership, exact supported surfaces, persistence semantics, permission
disclosure, breakage behaviour, and accessibility review — a separate decision,
not an extension of this foundation.
