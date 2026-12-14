---
title: Dunton — Open Project Vaults
type: charter
app: dunton
feature: open-project-vaults
delivery_status: proposed
date: 2026-08-20
surface: platform
depends_on: [project-continuity-loop, runtime-policy-and-consent]
owns_adr: [ADR-0022]
requires_adr: [ADR-0005, ADR-0015]
tags: [charter, vault, files, reconciliation, local-first]
---

# Open Project Vaults

## Outcome

A person edits declared Project files with ordinary local tools while Dunton preserves identity, revisions, provenance, review, and conflict recovery.

## Delivery boundary

Begin with a versioned DPPS Vault profile and declared file ownership. File text never becomes policy, a Grant, or accepted semantic Memory merely because it changed locally.

## Acceptance criteria

- Clean edits, conflicts, missing files, and external deletions have distinct states.
- Dunton never overwrites an unrecognized external revision silently.
- Watcher state is rebuildable; canonical human files remain inspectable without Dunton.

## Contract links

- [ADR-0022](../../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md)
- [Vault architecture](../../architecture/15-open-project-vaults-and-external-change-reconciliation.md)

