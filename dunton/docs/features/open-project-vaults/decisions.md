---
title: Dunton — Open Project Vaults — decisions
type: decisions
app: dunton
feature: open-project-vaults
---

# Decisions — Open Project Vaults

Append-only.

## 2026-08-20 — Charter created to own ADR-0022

**Decision**: Create this charter as the accountable owner of
[ADR-0022](../../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md).

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — Treat a dual-authority field as a build failure

**Decision**: A field writable from both the Vault and a Dunton surface without
a declared reconciliation rule fails the build.

**Reason**: Dual authority cannot be resolved correctly at runtime — by the time
two writers disagree, the information needed to decide is gone. Catching it at
build time is the only place the answer still exists.

**Evidence basis**: ADR-0022 § "preserve one authority per field, not two
competing stores".

## 2026-08-20 — A folder transport is not a sync peer

**Decision**: Git, Dropbox, and iCloud changes reconcile as ordinary external
edits.

**Reason**: A sync peer must preserve IDs, revisions, tombstones, conflicts, and
deletion semantics. A byte transport preserves none of them, and treating one as
a peer silently loses deletions.

**Evidence basis**: ADR-0022 § "the canonical Project folder is an open Project
Vault"; ADR-0020's sync-peer definition.

## 2026-08-20 — Never silently attribute a change to an agent

**Decision**: An unproven change is an observed external source.

**Reason**: Attribution is the basis of every later review decision. A wrong
attribution is worse than an unknown one, because it invites trust that was
never earned.

**Evidence basis**: ADR-0022; RFC-0001b § "a changed file is never silently
attributed to an agent".
