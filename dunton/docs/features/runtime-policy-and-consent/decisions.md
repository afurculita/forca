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

## 2026-09-11 — Add updatable safety policy data; it can only tighten

**Decision**: The sensitive URL/content rules read versioned, signed policy
data (sensitive origins and content detectors). The data updates without a
release, can only add `ask` or `deny`, and falls back to the last good version.
Receipts record the data version.

**Reason**: Founder direction to reach parity with Aside, which ships agent
safety lists as independently updated browser components. Threat lists change
faster than releases. The "only tighten" rule keeps the charter's invariant
that no verb defaults to allow. It also means a compromised list can cause
extra prompts but never grant authority.

**Evidence basis**: the [Aside analysis](../../research/2026-09-11-aside-analysis-and-dunton-implications.md)
§ 4 (local install, 2026-09-11) and this charter's in-scope item "Runtime
enforcement of sensitive URL/content rules".

## 2026-09-11 — Adopt Full access mode; relax "fresh grant per egress"

**Decision**: Take ownership of
[ADR-0033](../../decisions/ADR-0033-run-permission-modes.md). The egress
acceptance criterion now requires a fresh grant per send in Ask mode only. In
Full access mode the Run Grant covers sends to its named provider, model, and
budget.

**Reason**: Founder chose full Aside parity over a trusted-folder preset or a
reads-only mode. Per-send prompts make long agent Runs and CLI/MCP
delegation unusable.

**Evidence basis**: the founder decision of 2026-09-11 and the
[Aside analysis](../../research/2026-09-11-aside-analysis-and-dunton-implications.md)
§ 4 (`aside exec --permission {ask,guard,full-access}`).

## 2026-09-11 — Amend ADR-0033 item 5 for paired clients

**Decision**: Every CLI or MCP caller is a paired client treated as an agent.
Its Full access flag takes effect only with the person's confirmation or a
revocable per-client Full access allowance.

**Reason**: The original item 5 both allowed a CLI flag and forbade agents
from requesting Full access. A coding agent running the CLI is both.

**Evidence basis**: [agent-control-surface](../agent-control-surface/open-questions.md)
Q2; founder decision of 2026-09-11.
