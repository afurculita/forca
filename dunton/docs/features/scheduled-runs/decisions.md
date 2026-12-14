---
title: Dunton — Scheduled Runs — decisions
type: decisions
app: dunton
feature: scheduled-runs
---

# Decisions — Scheduled Runs

Append-only.

## 2026-09-11 — Charter proposed for Aside parity

**Decision**: Propose this charter as the home for Project schedules: Cron,
Heartbeat, and later event wakes. It is not queued.

**Reason**: Founder direction that Dunton covers every Aside capability. Aside
Routines distinguish Cron (new task) from Heartbeat (continue a chat), skip
overlaps, and pause on unavailable targets.

**Evidence basis**: [Aside analysis](../../research/2026-09-11-aside-analysis-and-dunton-implications.md)
row 13; [verification addendum](../../research/2026-09-11-aside-verification-addendum.md)
(automation help).

## 2026-09-11 — Firings run in Ask mode

**Decision**: A firing's Run Grant is issued in Ask mode.

**Reason**: ADR-0033 allows Full access only as a per-Run choice by the local
user, who is absent when a schedule fires. Changing that needs an ADR-0033
revision, not a charter rule.

**Evidence basis**: [ADR-0033](../../decisions/ADR-0033-run-permission-modes.md)
§ 5 and "Revisit when".
