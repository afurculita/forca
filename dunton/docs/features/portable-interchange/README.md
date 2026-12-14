---
title: Dunton — Portable interchange
type: charter
app: dunton
feature: portable-interchange
delivery_status: proposed
date: 2026-08-20
surface: platform
depends_on: [project-continuity-loop]
owns_adr: [ADR-0020]
requires_adr: [ADR-0005, ADR-0022, ADR-0025]
tags: [charter, portability, export, import, projections]
---

# Portable interchange

## Outcome

A person can export and import a lossless Dunton package and configure explicit external projections with visible fidelity, scope, receipts, drift, and recovery.

## Delivery boundary

Package portability comes first. A destination is never described as a sync peer unless it passes a separately versioned bidirectional conformance contract.

## Acceptance criteria

- Export/import round trips preserve supported canonical records and provenance.
- Every lossy mapping declares omissions and transformations before execution.
- External writes use exact scope, review, idempotency, receipts, and repair.

## Contract links

- [ADR-0020](../../decisions/ADR-0020-portable-interchange-and-destination-projections.md)
- [Interchange architecture](../../architecture/13-portable-interchange-and-destination-projections.md)

