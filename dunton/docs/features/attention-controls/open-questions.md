---
title: Dunton — Attention Controls — open questions
type: open-questions
app: dunton
feature: attention-controls
---

# Open questions — Attention Controls

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Media exceptions: how do picture-in-picture and background audio count? | Phase 0 contract + user research | ADR-0030 leaves this explicitly open; the expected behaviour is not obvious. |
| Q2 | The hold-page visual and copy contract | Charter design | Constrained by a long prohibition list; the remaining space is narrow and worth testing. |
| Q3 | Which Quiet Mode presets ship? | Charter design | Presets are a classification in disguise; keep them structural, not topical. |
| Q4 | Does the browser settings surface need its own sitemap page? | Charter design | — |
| Q5 | Retention window for usage aggregates | Aggregate opt-in design | "Short default" is specified; the number is not. |
| Q6 | Does a bounded continuation reset a per-visit timer or extend it? | Charter design | Determines whether repeated continuations are effectively unlimited. |
| Q7 | What happens to an in-flight bounded allowance when Quiet Mode starts? | Charter design | Two rules can apply to one navigation; precedence is unstated. |
| Q8 | Does a held navigation ever belong in the Attention Inbox, or does it stay entirely browser-local? | [RFC-0014](../../rfcs/RFC-0014-attention-admission-and-deferral-intents.md) review | ADR-0030 keeps attention rules out of Project context. RFC-0014 defines the inbound half of attention; the two must not meet by accident. |

## Notes

**Q6 has a loophole shape.** If every **Continue for 5 minutes** resets the
visit timer, a person can extend indefinitely without ever seeing an
end-of-visit hold — which would satisfy the letter of the ladder while
defeating it. The safe reading is that continuations extend rather than reset.

**Q8 is a boundary question, not a feature request.** The default answer is
no — ADR-0030 states that a Project receives no usage aggregate and stores no
browser rule, and RFC-0014's admission model would have no source fact to name.
Q8 exists so that answer is recorded deliberately rather than assumed.

**Q1 is a user-research question, not an engineering one.** Whether a
backgrounded video should consume an allowance depends on what people mean by
the boundary they set, and ADR-0030 deliberately declines to guess.
