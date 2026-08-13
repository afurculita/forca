---
surface: platform
---

# Events, sync, and branching

## Hybrid durable model

DPPS v0.1 uses a hybrid approach:

- current portable entity records are canonical and easy to inspect;
- `events.ndjson` is an append-only audit/history stream;
- implementations may derive materialized state from events;
- implementations must export current entity state even if their internal database is fully event-sourced.

This avoids making every implementation replay an unbounded event history while preserving provenance and future branching.

## Event shape

Every event includes:

- event ID;
- Project ID;
- timestamp;
- type;
- actor;
- causation and correlation IDs where relevant;
- target entity references;
- payload;
- optional device and Run IDs.

## Project revision

A Project revision is a stable digest or opaque version referencing the canonical entity set at a point in time. Runs store their base revision.

## Run branching

A Run records changes relative to its base revision:

```text
base Project revision
        │
        └── Run branch
            ├── resources added/updated
            ├── relationships added
            ├── file diffs
            ├── memories proposed
            ├── tasks/decisions proposed
            └── external actions staged
```

The review system can accept changes individually. Accepted changes create new canonical entity records and events.

## Device Views

Views are device/window-specific and can sync separately from Project state. A Project can therefore be shown differently in two windows without a synchronization fight.

Default sync policy:

- Project entities and accepted artifacts: sync.
- Current open tabs and split geometry: device-local unless opted in.
- Credentials, cookies, and secrets: never via DPPS.
- Caches and indexes: never required for sync.

## Conflict handling

For v0.1:

- entity IDs are stable;
- edits carry `updated_at` and optional `revision`;
- independent compatible additions merge automatically;
- concurrent edits to the same decision, memory, or file produce an explicit conflict;
- deletes are tombstones, not silent disappearance;
- user-visible conflict records retain both variants and provenance.

## Collaboration

Future collaboration should operate on Project entities and event streams, not mirrored window/tab state. Shared Project policy decides which roots, artifacts, and identities are personal versus team-visible.
