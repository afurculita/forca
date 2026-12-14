---
title: Dunton — Development Sessions
type: charter
app: dunton
feature: development-sessions
delivery_status: proposed
date: 2026-08-20
surface: browser
depends_on: [helium-browser-foundation, code-environments]
owns_adr: [ADR-0029]
requires_adr: [ADR-0023, ADR-0031, ADR-0008]
tags: [charter, browser, development, verification, runs]
---

# Development Sessions

## Outcome

A developer and bounded agent can understand and verify a classified development origin through typed browser capabilities and a Feature Verification Run with frozen criteria and replayable evidence.

## Delivery boundary

The RFC's gates 0–6 precede product work. Repository changes remain separate Coding Runs; a Development Session never grants arbitrary shell, CDP, unrelated-tab, credential, or production authority.

## Acceptance criteria

- Origin classification, capability exposure, evidence redaction, and verdict semantics pass the RFC gates.
- Each required criterion ends Passed, Failed, or Inconclusive; unresolved criteria cannot yield a pass.
- Revocation immediately ends agent access without weakening browser security controls.

## Contract links

- [ADR-0029](../../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md)
- [RFC-0011](../../rfcs/RFC-0011-local-development-sessions-and-developer-tools.md)

