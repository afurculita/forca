---
title: Dunton — Helium browser foundation — decisions
type: decisions
app: dunton
feature: helium-browser-foundation
---

# Decisions — Helium browser foundation

Append-only.

## 2026-08-20 — Own the browser-base decisions, including ADR-0012

**Decision**: This charter owns ADR-0001, ADR-0010, ADR-0012, and ADR-0027.

**Reason**: ADR-0012's subject — Profile-bound Browser Contexts, named spaces,
Window containment, RoutePlan — is Browser Core behaviour, and Browser Core is
this charter's deliverable. Seven charters `requires_adr: [ADR-0012]` against
it; exactly one must own it.

**Evidence basis**: the single-owner rule in the feature contract check; the
[decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — Keep product logic out of Chromium internals

**Decision**: Dunton product logic lives outside Chromium internals wherever
practical.

**Reason**: Every line inside internals is a permanent rebase cost against an
upstream that moves constantly, and the top recorded risk is browser maintenance
overwhelming product work.

**Evidence basis**: [AGENTS.md](../../AGENTS.md) current constraints;
[roadmap/02](../../roadmap/02-risks-and-mitigations.md).

## 2026-08-20 — Release engineering is a shipping gate, not follow-up

**Decision**: Security updates, signing, updater reliability, and support are
preconditions for public release.

**Reason**: A browser that cannot be security-updated on schedule is a liability
to the people using it, however complete its features are.

**Evidence basis**: [roadmap/00](../../roadmap/00-implementation-sequence.md)
proof gate D; ADR-0027.
