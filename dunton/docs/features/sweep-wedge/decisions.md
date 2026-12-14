---
title: Dunton — Sweep — decisions
type: decisions
app: dunton
feature: sweep-wedge
---

# Decisions — Sweep

Append-only. The v1 decision log is archived at
[`archive/research-copilot/sweep-wedge-v1/decisions.md`](../../archive/research-copilot/sweep-wedge-v1/decisions.md)
and is not continued here.

## 2026-08-20 — Sweep v1 PRD and issue tree are superseded and archived

**Decision**: Move the v1 PRD, decisions, architecture, worklog, and 17 issues
to
[`archive/research-copilot/sweep-wedge-v1/`](../../archive/research-copilot/sweep-wedge-v1/README.md).
The charter links the archive as historical input only.

**Reason**: The v1 material assumed a Notion destination and a local-CLI brain,
both of which the platform reversed. Leaving it inside the live feature folder
invited resuming an execution plan that no longer matches any accepted decision.

**Evidence basis**: founder decision 2026-08-20 ("Sweep v1 PRD is superseded");
[ADR-0003](../../decisions/ADR-0003-dunton-owns-canonical-project.md) and
[ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md), which reversed
v1's two load-bearing assumptions.

## 2026-08-20 — Own no ADR; inherit the Thread tier model

**Decision**: `owns_adr: []`, with
`requires_adr: [ADR-0008, ADR-0018, ADR-0024]`.

**Reason**: Sweep is a Run *kind*, not a decision. It is invoked from a Thread
and inherits that tier model; defining its own consent ceremony would create a
second, weaker path to provider egress.

**Evidence basis**: the single-owner rule in the feature contract check;
ADR-0024's tiered authority model.

## 2026-08-20 — Citation integrity is the exit gate

**Decision**: Every factual claim resolves to a Resource, excerpt, and capture
timestamp, or is visibly marked unsupported.

**Reason**: A cited draft whose citations cannot be checked is worse than an
uncited one, because it borrows credibility it has not earned.

**Evidence basis**: the charter's exit gate; the v2 design spec.
