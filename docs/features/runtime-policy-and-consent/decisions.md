---
title: Dunton — Runtime policy and consent — decisions
type: decisions
app: dunton
feature: runtime-policy-and-consent
---

# Decisions — Runtime policy and consent

Append-only.

## 2026-08-20 — Record ADR ownership explicitly

**Decision**: This charter owns
[ADR-0006](../../decisions/ADR-0006-steward-and-isolated-workers.md),
[ADR-0007](../../decisions/ADR-0007-native-runtime-and-capability-broker.md),
and [ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md).

**Reason**: All three were accepted decisions whose enforcement lands here, and
the coverage audit found none of them cited by any charter.

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — Policy tests must pass with the UI removed

**Decision**: Runtime-boundary tests for every policy verb run without the
extension.

**Reason**: The charter's whole claim is that the Runtime — not an extension UI
— authorizes. A test that drives the UI proves the UI asks correctly, not that
the Runtime refuses correctly.

**Evidence basis**: the charter's acceptance criterion "Runtime enforcement of
sensitive URL/content rules even if an extension caller is compromised".

## 2026-08-20 — Record denials, not only approvals

**Decision**: A denial produces a receipt with the same fields as an approval.

**Reason**: Without a denial record, an audit cannot distinguish a refused
request from one never made — which is exactly the question asked after an
incident.

**Evidence basis**: the charter's acceptance criteria ("denials are auditable
too").

## 2026-08-20 — Adopt ADR-0031's Grant family vocabulary

**Decision**: Use Run Grant, Binding Use Grant, and Browser Lease as distinct,
conjunctive members rather than the bare term "Grant".

**Reason**: The bare term previously meant both the per-Run envelope and the
Connection permission, which made "the Grant permits this" ambiguous in exactly
the code path where ambiguity is dangerous.

**Evidence basis**: ADR-0031 P5 and the amended [glossary](../../GLOSSARY.md).
