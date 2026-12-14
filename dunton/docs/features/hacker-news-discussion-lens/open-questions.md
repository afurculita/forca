---
title: Dunton — Hacker News Discussion Lens — open questions
type: open-questions
app: dunton
feature: hacker-news-discussion-lens
---

# Open questions — Hacker News Discussion Lens

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Which routes are in the initial public route policy? | Charter design | Must be public routes only; signed-in or personalised routes are out. |
| Q2 | How does the Lens behave when the site's markup changes underneath the extractor? | Charter design | Fail closed to the original page, with a stated reason. |
| Q3 | Which renderer modules does this Lens require beyond the foundation's allow-list? | Charter design | Each addition carries its own threat-model review. |
| Q4 | Does the Lens preserve reading position or view state across invocations? | Charter design | Any survival is Profile-local browser data at most. |
| Q5 | How are localized or variant versions of a public discussion thread handled? | Charter design | Route policy and fixtures are per-locale work. |

## Notes

**Q2 is the maintenance question that decides whether this Lens is
sustainable.** Public sites change markup without notice; a Lens that degrades
silently teaches readers not to trust it, so failing closed to the original page
is the only honest default.
