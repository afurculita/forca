---
title: Dunton — Provider conversations — open questions
type: open-questions
app: dunton
feature: provider-conversations
---

# Open questions — Provider conversations

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Which providers ship first, and what does each require to be bindable? | Charter design | Depends on each provider's export or API surface, which differ sharply. |
| Q2 | How is a provider conversation kept fresh without a background poll? | Charter design | A poll is ambient activity; "Browse remains a complete browser" argues against it. |
| Q3 | What happens when a bound provider Project is deleted or access is revoked? | Charter design | The Dunton Resource is canonical and must survive, but its provenance is now unverifiable. |
| Q4 | Does a conversation Resource carry message content, or a reference plus selected excerpts? | DPPS work | Full content is portable but large and may exceed redistribution rights. |
| Q5 | How does a Thread tab instance authenticate — via the Window's Browser Context session, and what if that Profile is not signed in? | Charter design | Ties to Persona resolution under ADR-0012. |
| Q6 | Should a provider conversation be usable as Tier-1 context in a Dunton Thread? | Joint with [project-threads](../project-threads/open-questions.md) | It is a Resource, so ordinarily yes — but the egress path is provider-to-provider. |

## Notes

**Q4 is a rights question as much as a size one.** Message content may include
provider output whose redistribution terms differ from the person's own text,
which interacts directly with
[portable-interchange](../portable-interchange/README.md)'s exclusion of
material the person is not entitled to redistribute.

**Q6 has a non-obvious shape.** Sending one provider's conversation to another
provider is an egress event people may not anticipate, even though both are
"their own" conversations.
