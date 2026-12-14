---
title: Dunton — Desktop companion
type: charter
app: dunton
feature: desktop-companion
delivery_status: proposed
date: 2026-08-20
surface: platform
depends_on: [runtime-policy-and-consent]
owns_adr: [ADR-0011]
requires_adr: [ADR-0007]
tags: [charter, desktop, installer, pairing, runtime]
---

# Desktop companion

## Outcome

A person installs, updates, pairs, diagnoses, and removes the local Dunton Runtime through Dunton Desktop without using a terminal or granting broad browser access.

## Delivery boundary

The existing CLI remains a development tool. Consumer installation must use browser-approved extension installation, exact extension origins, visible pairing health, recoverable upgrades, and explicit removal.

## Acceptance criteria

- Installation, upgrade, repair, unpair, and uninstall are tested on each supported OS.
- Pairing names the exact browser and extension origin and never inspects browser profiles.
- Runtime failure and version mismatch have visible, recoverable states.

## Contract links

- [ADR-0011](../../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md)
- [Chrome MVP installation](../../product/08-dunton-for-chrome-mvp.md#installation-and-connection)

