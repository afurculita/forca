---
title: Dunton — Scheduled Runs — architecture
type: architecture
app: dunton
feature: scheduled-runs
status: draft
date: 2026-09-11
surface: platform
---

# Architecture — Scheduled Runs

Specifies recurring Runs as the "automations" named in the Project definition
([glossary](../../GLOSSARY.md)), under
[ADR-0018](../../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md)'s
rule that automation runs as a bounded Run with reviewable output.

## 1. Objects

```text
Schedule (Project policy record)
  trigger · kind · target · stored scope · budget · missed-run policy · status
        │  fires
        ▼
Firing (receipt: time, decision, reason if skipped)
        │  starts or resumes
        ▼
Run (ordinary lifecycle, product/05)
```

The Schedule is Runtime-owned state
([ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md) P2),
recorded in the Project.

## 2. Trigger kinds

| Kind | Fires | Target | Stage |
| --- | --- | --- | --- |
| Cron | On a calendar expression | A new Run of a named kind | 1 |
| Heartbeat | On an interval | Continues one named Thread ([ADR-0024](../../decisions/ADR-0024-central-project-threads.md)) | 1 |
| Event | On a named signal (Q5) | Either | Later |

## 3. Authority at firing time

The person confirms a stored scope when creating the schedule. At each firing,
the Runtime issues a fresh Run Grant from that scope, in Ask mode. The Grant
can be narrower than the stored scope but never wider. When the stored scope
expires (Q2), the schedule pauses and asks for confirmation.

## 4. Failure handling

| Situation | Behavior |
| --- | --- |
| Previous Run still live | Skip; record the Firing |
| Missed while asleep or stopped | Declared policy: skip, or run once on wake |
| Target unavailable | Pause the schedule; attention item |
| Budget exceeded | Stop the Run; receipt |
| Ask with nobody present | Run goes `blocked`; attention item |

## 5. Notes

Each schedule keeps notes that later firings read, like Aside's
`routines/<slug>/MEMORY.md`. They are Project files in the Vault. Their exact
path and whether they enter Project Knowledge is open question Q4.

## 6. Result delivery

A finished firing reports through the same Run lifecycle as any Run. RFC-0002
turns it into "Result ready" only after Runtime-confirmed termination and an
addressable Change Set or Artifact receipt.
