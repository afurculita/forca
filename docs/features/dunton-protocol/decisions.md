---
title: Dunton — Dunton Protocol — decisions
type: decisions
app: dunton
feature: dunton-protocol
---

# Decisions — Dunton Protocol

Append-only. One entry per decision, with the evidence it was made on.

## 2026-08-20 — Charter created to own ADR-0031

**Decision**: Create this charter as the accountable owner of
[ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md).

**Reason**: ADR-0031 was accepted with no owning charter, so its Work packages
A–F had no home and Decision B had no assignee.

**Evidence basis**: the
[decision coverage map](../../roadmap/03-decision-coverage.md) recorded ADR-0031
as a GAP; ADR-0031's own "required contract work if accepted" lists seven items
none of which was assigned.

## 2026-08-20 — Structure as work packages, not product phases

**Decision**: Organise delivery as Work packages A–F rather than the usual
charter phase sequence.

**Reason**: This charter ships no user-visible behaviour. A phase sequence
would imply product milestones that do not exist and would invite freezing a
port because a phase "completed" rather than because its evidence passed.

**Evidence basis**: ADR-0031 § "Protocol work packages, not product phases".

## 2026-08-20 — Rank first in the release order despite having no product surface

**Decision**: Place Work package A at rank 1 of the gated
[release order](../../roadmap/03-decision-coverage.md#release-order).

**Reason**: It is the only gated item with **no gate** and no product cost, and
the most-unblocking: it answers Decision B, is a precondition for freezing
`client-project`, and
[development-sessions](../development-sessions/README.md)' agent surface waits
on `normalized-run`. It can also run concurrently with the existing queue
without contending for the same work.

**Evidence basis**: ADR-0031 Decision B's four required inputs;
ADR-0029's disposition of open question 9 ("native Agent Gateway adapter until
`dunton.normalized-run` freezes").

## 2026-08-20 — Work package A may reduce the port count

**Decision**: Treat the six-port table as a proposal that A may shrink, and
record that explicitly in both the charter and the architecture.

**Reason**: Symmetry is not evidence. Four of the six ports have no
counterparty on an independent release cycle today, so conformance investment in
them would be unrepaid.

**Evidence basis**: ADR-0031 § "Freeze order and the scope of versioning";
Decision B's instruction that fewer real boundaries should reduce the count
"rather than preserve it out of symmetry".

## 2026-08-20 — No `run.retry`, and `outcome_unknown` is first-class

**Decision**: Adopt both as binding design commitments now, before any freeze.

**Reason**: A retry verb at the protocol level makes side-effect repetition a
transport concern rather than a policy one. An ambiguous outcome reported as
success or failure is a lie; reported as `outcome_unknown` it is actionable.

**Evidence basis**: ADR-0031 Decision A's "also adopted" list; the existing
[Agent Gateway](../../architecture/04-agent-gateway.md) rule that `resumeRun`
reconnects to an exact still-live Run and is not a retry mechanism.
