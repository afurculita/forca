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

## 2026-09-11 — Put BrowserHost contracts and conformance in Work package E

**Decision**: Work package E owns BrowserHost contracts and conformance. With
Helium as the sole consumer, `dunton.browser-host` does not yet earn an
independently versioned stable wire major; that obligation begins with a second
consumer.

Browser Core owns browser identity, target validity, navigation, and effects.
Project Service owns Project schemas, invariants, semantics, and canonical read
models. Runtime owns trusted storage, policy, and Thread/Run/Grant/receipt
records. UI and executors hold no authority and receive no raw credentials.

**Reason**: Contract tests protect the present seam without creating versioning
cost before independent release skew exists. The authority split keeps durable
facts and secrets with their accountable owners.

**Evidence basis**: Founder-approved Foundation Q6 answer on 2026-09-11, recorded
canonically in [Foundation decisions](../helium-browser-foundation/decisions.md#q6-browserhost-boundary).
