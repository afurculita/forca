---
title: Dunton — Scheduled Runs
type: charter
app: dunton
feature: scheduled-runs
delivery_status: proposed
date: 2026-09-11
surface: platform
depends_on: [runtime-policy-and-consent, project-threads]
owns_adr: []
requires_adr: [ADR-0018, ADR-0024, ADR-0031, ADR-0033]
tags: [charter, schedules, cron, heartbeat, automation, aside-parity]
---

# Scheduled Runs

## Outcome

A person gives a Project a schedule. A **Cron** starts a new bounded Run. A
**Heartbeat** continues a chosen Thread. Each firing runs under the same
authority as a Run started by hand, keeps its own notes, and lands its result
in re-entry for review.

## Delivery boundary

- A schedule is explicit Project policy
  ([ADR-0018](../../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md)).
  It is visible and can be paused. Each firing is an ordinary bounded Run
  through Connection → Binding → Run Grant. There is no new authority path.
- Firings produce proposals, Change Sets, or Artifacts. A firing never
  accepts knowledge on the person's behalf (ADR-0018).
- Results reach the person through the Attention Inbox and Resume
  ([RFC-0002](../../rfcs/RFC-0002-project-attention-and-external-agent-sessions.md)
  D2/D3). A result counts only after Runtime-confirmed termination and an
  addressable receipt. Results are not attention-gate items:
  [ADR-0030](../../decisions/ADR-0030-attention-controls-and-quiet-browsing.md)
  governs page visits, not Run results.
- Firings run in Ask mode.
  [ADR-0033](../../decisions/ADR-0033-run-permission-modes.md) allows Full
  access only as a per-Run choice by the local user. A Full access schedule
  needs an ADR-0033 revision (open question Q1). An ask with nobody present
  moves the Run to `blocked` and raises an attention item.
- Per-schedule notes are Project state in the Vault. There is no new
  knowledge primitive (ADR-0018).
- Out of scope: channels, cloud execution, and event-driven wakes (a named
  later stage, Q5).

## Acceptance criteria

- Creating, editing, pausing, and deleting a schedule each produce a receipt.
  A paused schedule never fires.
- A firing that comes while the same schedule's previous Run is still live is
  skipped and recorded.
- Missed firings (machine asleep, Runtime stopped) follow the schedule's
  declared policy: skip, or run once on wake. They never run in a burst.
- An unavailable target (locked Profile, signed-out site, archived Thread)
  pauses the schedule and raises an attention item. It does not retry in a
  loop.
- Every firing has an egress, step, and wall-clock budget. Exceeding it stops
  the Run with a receipt.
- A firing's Run Grant is issued at firing time from the schedule's stored
  scope. It is never wider than what the person last confirmed. The stored
  scope expires and needs confirming again (Q2).
- A Heartbeat resumes only its named Thread and never runs while the person is
  typing in that Thread.

## Verification

Run the third functional scenario in the
[Aside verification addendum](../../research/2026-09-11-aside-verification-addendum.md#functional-acceptance-scenarios-and-unknowns).
Simulate sleep, Runtime restart, overlap, and a signed-out target in tests at
the Runtime boundary.

## Contract links

- [Runs, review, and merge](../../product/05-runs-review-and-merge.md)
- [Re-entry brief and attention inbox](../../product/04-reentry-brief-and-attention-inbox.md)
- [Local Runtime](../../architecture/03-local-runtime.md)
- [Project Threads](../project-threads/README.md)
