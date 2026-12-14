---
title: Dunton — Bookmarks and the Profile Library — open questions
type: open-questions
app: dunton
feature: profile-bookmark-library
---

# Open questions — Bookmarks and the Profile Library

The charter's gates are the primary open work. These are the design questions
that survive once those gates pass.

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Which of the charter's gates is cheapest to run first, and does any invalidate the others? | Gate sequencing | A gate that can falsify the feature should run before expensive ones. |
| Q2 | What is the precise user-visible vocabulary, and does it survive comprehension testing? | Charter design | Naming failures here read as authority failures to a person. |
| Q3 | How does this behave under a Protected Profile lock and unlock? | Charter design | Redaction while locked, quiescence on re-lock. |
| Q4 | What is the degraded behaviour when the browser primitive it needs is unavailable? | Charter design | Must fail to something explainable, never to a silent alternative. |
| Q5 | Does any state here need a sitemap page of its own? | Charter design | Gated features stay out of the page catalog until a charter enrolls them. |
| Q6 | What is the exact boundary against [attention-controls](../attention-controls/README.md) and [platform-navigation-adapters](../platform-navigation-adapters/README.md)? | Charter design | Three features now sit around RoutePlan; their edges must not overlap. |

## Notes

**Q1 is the scheduling question that matters.** These gates are not a checklist
to work through in order — one of them may show the feature should not ship at
all, and running that one first is the cheapest possible outcome.

**Q6 is new as of 2026-08-20.** The navigation pipeline gained two stages this
week, so features that previously sat alone beside RoutePlan now have
neighbours.
