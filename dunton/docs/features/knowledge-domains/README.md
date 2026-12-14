---
title: Dunton — Knowledge Domains
type: charter
app: dunton
feature: knowledge-domains
delivery_status: gated
date: 2026-08-20
surface: platform
depends_on: [project-threads, project-composition]
owns_adr: [ADR-0019]
requires_adr: [ADR-0018, ADR-0015]
tags: [charter, knowledge, organization, team, publication, entitlement, collaboration]
---

# Knowledge Domains

## Outcome

A team or organization can own governed, published knowledge that a Project may
search and reference — with every result naming its owner, scope, version,
source, classification, and freshness, and without any of it becoming automatic
Run context.

## Why and constraints

Shared knowledge usually arrives as one ambient hierarchy that quietly becomes
model context. This model refuses that: **availability is not injection.**

A Knowledge Domain is a collaboration model, not a replacement for Profile,
Project, View, or Run. Organization and Team memberships are *access-policy
facts* — never a Profile credential, a Project Binding, or model authority. And
domain content remains evidence: text in a knowledge item cannot create a
Connection, Binding, Grant, automation, or policy exception.

This is explicitly **not** a Project Share. Cross-Project transfer is
[ADR-0015](../../decisions/ADR-0015-explicit-project-composition.md)'s model;
publication into an owned domain is this one.

## In scope

- Organization and Team domains with owned, governed published or working
  knowledge, plus entitlement and curator review.
- Explicit read-only **Knowledge Links** from a Project to eligible domains, and
  one optional primary Team affiliation.
- Unified Library search across linked domains, where every result states owner,
  scope, publication version, source, classification, freshness, and
  availability.
- Version pinning for reproducibility, without importing a whole domain.
- Organization policy constraining classification, retention, and egress.

## Explicit non-goals

- Ambient cross-Project access, or any automatic copy of team work.
- Domain knowledge entering Run context without explicit selection.
- A membership acting as a credential, Binding, or model authority.
- Knowledge-item text creating a Connection, Binding, Grant, automation, or
  policy exception.
- Replacing Project Knowledge, which stays ADR-0018's Project-owned library.
- Being a route to a Project Share.

## Acceptance criteria

- **Availability is not injection.** A linked domain is searchable; nothing from
  it enters a Run, prompt, or Thread without explicit selection.
- **Every result is attributed** with owner, scope, publication version, source,
  classification, freshness, and availability.
- **A membership grants no capability.** Tests assert it cannot act as a Profile
  credential, Project Binding, or model authority.
- **Knowledge content is evidence, never authority.** Text in an item cannot
  create a Connection, Binding, Grant, automation, or policy exception.
- **A Knowledge Link is read-only** and never copies a domain into the Project.
- **A pinned version stays reproducible** after the domain publishes a newer one.
- **Organization policy is enforced** for classification, retention, and egress,
  independently of the requesting surface.
- **A Run owns no lasting shared memory** — it is not a Knowledge Domain.

## Verification and handoff

Run `npm run check`, `npm test`, and `npm run validate:dpps`. Add
injection-boundary tests (a linked domain must be searchable while contributing
nothing to any Run without selection), attribution-completeness tests,
membership-grants-nothing tests, and pinned-version reproducibility tests.

Depends on [project-threads](../project-threads/README.md) for the Knowledge
retrieval surface and on
[project-composition](../project-composition/README.md) for the reviewed-change
model publication uses.

## Contract links

- [ADR-0019 — scoped Knowledge Domains and publication](../../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md) — decision authority
- [ADR-0018 — Project Knowledge](../../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md)
- [ADR-0015 — explicit Project composition](../../decisions/ADR-0015-explicit-project-composition.md) — the different, non-overlapping model
- [knowledge domains and publication](../../architecture/12-knowledge-domains-and-publication.md)
- [scoped Knowledge Domains](../../product/13-scoped-knowledge-domains.md)
