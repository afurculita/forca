---
title: Dunton — Knowledge Domains — architecture
type: architecture
app: dunton
feature: knowledge-domains
status: draft
date: 2026-08-20
surface: platform
---

# Architecture — Knowledge Domains

Specifies the seams accepted in
[ADR-0019](../../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md).

## 1. Domains

| Domain | Owns | Audience | Role in a Project |
| --- | --- | --- | --- |
| **Organization** | Approved knowledge and publication policy | Entitled org members | Searchable reference; **never automatic Run context** |
| **Team** | Practices, released learnings, curated knowledge | Entitled team members | Searchable reference; never an implicit copy of team work |
| **Project** | Working sources, accepted Memory, Decisions, Artifacts, proposed findings | Project participants | Canonical working knowledge |
| **Run** | A temporary selected context set and observations | One bounded execution | **Not a domain** — owns no lasting shared memory |

## 2. Availability is not injection

```text
Project ──[explicit read-only Knowledge Link]──► eligible Team / Org domain
   │
   ▼
Library search spans linked domains
   │
   ▼
every result states: owner · scope · version · source ·
                     classification · freshness · availability
   │
   ▼
explicit selection ──► Run context      ◄── the only path in
```

There is no other path. A linked domain being searchable never makes its content
part of a prompt, Thread, or Run.

## 3. Membership is an access-policy fact

An Organization or Team membership is **not** a Profile credential, a Project
Binding, or model authority. It determines what a person may see. It grants no
capability, and it never travels with Project context.

## 4. Content is evidence

Text in a knowledge item cannot create a Connection, Binding, Grant, automation,
or policy exception — the same rule that governs page content and provider
instructions elsewhere in the platform. Organization policy may *constrain*
classification, retention, and egress; domain content may not *expand* anything.

## 5. Pinning

A Project may pin an approved reference version when reproducibility matters. A
pin does not import the domain, and a later publication does not silently
change what a pinned reference resolves to.

## 6. Not a Share

Publication creates a shared-domain version with entitlement and curator review.
It is not a
[Project Share](../project-composition/README.md), not a Project Link, and not a
route to ambient cross-Project access. The two models must not be merged: a
Share is a one-way snapshot between Projects, a publication is an addition to an
owned domain.
