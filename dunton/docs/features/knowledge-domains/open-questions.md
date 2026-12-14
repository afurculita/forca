---
title: Dunton — Knowledge Domains — open questions
type: open-questions
app: dunton
feature: knowledge-domains
---

# Open questions — Knowledge Domains

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | What is the entitlement model, and where does it live given Dunton is local-first? | Charter design | Domains imply a shared authority Dunton does not currently have; this is the largest unanswered piece. |
| Q2 | Who curates, and what does curator review consist of? | Charter design | Publication without review is just a shared folder. |
| Q3 | How does a local-first Project search a remote domain without egressing the query? | Charter design | A naive implementation sends the person's query to an org service. |
| Q4 | What does a linked domain look like offline? | Charter design | ADR-0019 requires availability to be stated per result; offline is a first-class availability state. |
| Q5 | How are classification and retention policies expressed and enforced across surfaces? | Charter design, with [runtime-policy-and-consent](../runtime-policy-and-consent/README.md) | Policy must hold independently of the requesting surface. |
| Q6 | Does a pinned reference survive the domain deleting that version? | Charter design | Reproducibility argues for a local copy; entitlement may forbid one. |
| Q7 | What is the relationship between a Team domain and [project-composition](../project-composition/README.md)'s Project Link? | **Resolved 2026-09-11** — see [decisions](decisions.md) | One follow gesture at the surface, with a source-type badge; two distinct objects underneath. |

## Notes

**Q1 and Q3 are the ones that could reshape the charter.** Dunton is local-first
with no cloud control plane today, and both entitlement and remote search imply
one. If the honest answer is that domains require the deferred `dunton.sync`
port, this charter should say so rather than assume a service.

**Q6 is a genuine conflict**, not an oversight. Reproducibility wants a durable
local copy; entitlement wants revocable access. Whichever wins must be stated,
because a pinned reference that can silently vanish is not a pin.
