---
title: Dunton — Scheduled Runs — open questions
type: open-questions
app: dunton
feature: scheduled-runs
---

# Open questions — Scheduled Runs

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Can a schedule run in Full access? | ADR-0033 revision | ADR-0033 allows only a per-Run choice by the local user. Aside routines have no such limit. |
| Q2 | How long does a schedule's stored scope stay valid before the person must confirm it again? | Charter design | Too short and schedules keep pausing; too long and a stale approval keeps running. |
| Q3 | Default missed-run policy: skip, or run once on wake? | Charter design | Skip is safer; run-once suits daily digests. |
| Q4 | Where do per-schedule notes live in the Vault, and do they enter Project Knowledge? | Charter design | ADR-0018 forbids a new knowledge primitive. Notes may be plain Project files. |
| Q5 | Which events can wake a schedule (page change, new email), and can the Runtime watch them without ambient browser access? | Later stage | Aside's changelog describes event-driven wakes. Watching a page is itself a browser capability. |
| Q6 | Do schedules fire when no browser is open? | Architecture | Depends on the Runtime running as a background service (architecture/03) and on Browser agent Runs being able to open their own agent tabs. |
