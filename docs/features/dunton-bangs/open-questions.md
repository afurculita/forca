---
title: Dunton — Dunton Bangs — open questions
type: open-questions
app: dunton
feature: dunton-bangs
---

# Open questions — Dunton Bangs

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Which core routes ship first? | Charter Phase 0 | ADR-0026 fixed the *standard*; the list is charter work. Breadth is never the argument. |
| Q2 | Custom-route editing and repair UX when a saved template breaks | Charter design | Named as open by ADR-0026. |
| Q3 | Does Route Card disclosure need its own sitemap page beyond [63](../../sitemap/browser/63-direct-search-bangs.md)? | Charter design | Shared with [platform-navigation-adapters](../platform-navigation-adapters/open-questions.md) Q6. |
| Q4 | Should trailing syntax ever ship, and what usability evidence would justify it? | Post-v1 | Requires evidence it is discoverable and does not increase accidental resolution. |
| Q5 | How is a Kagi-seeded route attributed in the shipped artefact? | Charter Phase 0 | Licence and attribution are re-verified at implementation time. |
| Q6 | What happens to a Profile-local custom route whose destination starts failing? | Charter design | Related to Q2; a silently broken favourite is worse than a removed one. |

## Notes

**Q1's standard is already fixed**, which makes the list a smaller decision than
it looks: HTTPS with a documented stable search URL, searching *within* one
service rather than meta-searching, passing generated-URL validation, and
serving the browser's first audiences.
