---
title: Dunton — Knowledge Domains — decisions
type: decisions
app: dunton
feature: knowledge-domains
---

# Decisions — Knowledge Domains

Append-only.

## 2026-08-20 — Charter created to own ADR-0019

**Decision**: Create this charter as the accountable owner of
[ADR-0019](../../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md).

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — Keep publication and Project Share strictly separate

**Decision**: This charter owns publication into an owned domain;
[project-composition](../project-composition/README.md) owns cross-Project
transfer. Neither may be implemented as a special case of the other.

**Reason**: They differ in who owns the result. A Share hands a snapshot to
another Project; a publication adds a version to a governed domain with
entitlement and curator review. Merging them would mean either Shares acquire
curator review or publications lose it.

**Evidence basis**: ADR-0015 § "later Organization/Team reusable knowledge is
governed separately by ADR-0019 … it is not a Project Share, Project Link, or
route to ambient cross-Project access".

## 2026-08-20 — Availability is not injection, enforced by test

**Decision**: A linked domain must be searchable while contributing nothing to
any Run without explicit selection, and this is a test rather than a convention.

**Reason**: This is the single property that distinguishes the model from an
ambient knowledge pool, and it is the one most likely to erode under a
"helpful defaults" argument.

**Evidence basis**: ADR-0019 § "availability is not injection".

## 2026-08-20 — A Run is not a Knowledge Domain

**Decision**: Runs own no lasting shared memory and are excluded from the domain
model.

**Reason**: A Run is a bounded execution with a temporary selected context set.
Treating it as a domain would give disposable work durable shared authority.

**Evidence basis**: ADR-0019's domain table; ADR-0004's Run definition.

## 2026-09-11 — One follow gesture for Project Link and Knowledge Link

**Decision**: A person follows updates with one gesture. A badge names the
source type — a Project or a Team library. Underneath, Project Link and
Knowledge Link remain two objects with separate authority rules and are never
implemented as one.

**Reason**: Open question Q7 warned the two must not become "two answers to one
question". They are one answer at the surface and two at the contract, which
keeps the user model small without merging entitlement rules into Share rules.

**Evidence basis**: founder acceptance 2026-09-11 in the
[relationships discussion](../../research/2026-09-11-project-relationships-and-shared-knowledge-discussion.md)
§ "Merged reviewer proposals"; this charter's 2026-08-20 decision to keep
publication and Project Share strictly separate.
