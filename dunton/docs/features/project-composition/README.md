---
title: Dunton — Project composition
type: charter
app: dunton
feature: project-composition
delivery_status: proposed
date: 2026-08-20
surface: platform
depends_on: [project-continuity-loop, runtime-policy-and-consent]
owns_adr: [ADR-0015]
requires_adr: [ADR-0019, ADR-0031]
tags: [charter, projects, shares, outposts, change-sets]
---

# Project composition

## Outcome

A person shares selected Project material, explores an alternative in an Outpost, and brings discoveries home through one reviewable Change Set contract without leaking ambient context between Projects.

## Delivery boundary

The first work freezes one Change Set model for Share import, Outpost return, Run output, and Craft updates. The DPPS schemas, lineage, receipts, migration, and conflict rules land together.

## Acceptance criteria

- Every cross-Project transfer is explicit, source-attributed, and reviewable.
- Snapshot identity and later divergence remain legible.
- No partial DPPS composition profile is published.

## Contract links

- [ADR-0015](../../decisions/ADR-0015-explicit-project-composition.md)
- [Project composition architecture](../../architecture/09-project-composition.md)

