---
title: Dunton — Dunton Protocol — open questions
type: open-questions
app: dunton
feature: dunton-protocol
---

# Open questions — Dunton Protocol

Carried from [ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md).
Each names where it resolves. None may be closed by a default.

| # | Question | Resolves in | Blocking |
| --- | --- | --- | --- |
| Q1 | Protocol Buffers with canonical JSON mapping, or JSON Schema as the sole source? | Work package B binding spike | Any schema authoring |
| Q2 | Minimum durable retention for Run events after the portable summary and Artifacts are complete | Work package B, jointly with redaction and limits | The limits registry |
| Q3 | How a cross-Run Project change is recorded once in its Project stream while correlating the producing Run event, without dual ownership | Work package A | The event-family ownership table |
| Q4 | Which local native transport best supports authenticated upgrade handoff on macOS, Windows, and Linux | Work package B | Nothing semantic — transport is a binding |
| Q5 | How a Runtime exposes reduced capability to a client one supported generation behind, without hiding a safety-relevant difference | Work package B | Negotiation tests |
| Q6 | Which second executor best proves the protocol is not OpenCode renamed | Work package A paper mapping | Adapter conformance credibility |
| Q7 | **Decision B**: are there really six ports, and which earn a stable `/1`? | Work package A | Every freeze |
| Q8 | Wire convention: camelCase + plural namespaces (shipped) or snake_case + singular aggregates (proposed) | Work package A | **Time-sensitive** — nearly free now, permanent after a freeze |

## Notes

**Q7 and Q8 are the ones that expire.** Q8 in particular costs almost nothing
to settle before the first freeze and cannot be changed afterwards without a
major version, so it should not wait for the rest of A to complete.

Foundation Q6 resolves only the BrowserHost portion of Q7: Work package E owns
its contracts and conformance, and no independent stable wire major is required
until a second consumer exists. Local Q6 remains the separate executor-choice
question; Q7 remains open for the other proposed ports.

**Q1 is not a style preference.** It determines whether the registries in
`docs/specs/dunton-protocol/` have one normative source or two, and whether
canonical JSON is derived or authored. Deciding it late means rewriting fixtures.

**Q3 has a failure mode worth naming.** The tempting answer — write the fact to
both streams — violates "one owning stream per durable fact" and produces
divergence at exactly the moment recovery matters most.
