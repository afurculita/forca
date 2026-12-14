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

## Durable events versus live frames

[ADR-0031](../decisions/ADR-0031-dunton-protocol-architecture.md) separates
what is recorded from what is delivered:

| | Durable event | Live frame |
| --- | --- | --- |
| Purpose | Recorded, replayable fact | Timely delivery |
| Ownership | Exactly one owning stream per durable fact | None — a frame owns nothing |
| Survives restart | Yes | No |
| Portable | Only where policy permits | Never portable merely because observed |

**Portable and live protocols stay distinct.** DPPS records durable,
policy-permitted Project meaning. Runtime transport frames and host-local
adapter state are not portable merely because they were observed.

**No hidden reasoning.** The protocol records visible messages, declared plans,
tool proposals and results, decisions, artifacts, evidence, and errors. It does
not require or persist private chain-of-thought.

Every frame in a newly frozen port carries `protocol_id`, `protocol_major`,
`message_type`, `message_id`, `correlation_id` where applicable, and `payload`.
A stored event keeps its own `schema_version`. A bare `{ version: 1 }` is never
enough to select a contract, and a message without `protocol_id` fails closed.

Open and tracked in ADR-0031's Work package A: the exact mapping that records a
cross-Run Project change **once** in its Project stream while correlating the
producing Run event, without dual ownership.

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

## Project composition and Change Sets

The same review semantics later apply to more than Runs. A generalized
**Change Set** can originate from a Run, an Outpost, an incoming Project Share,
a semantic command-box change, an external-file reconciliation, or a Craft update. A future Knowledge Publication uses the same per-item,
receipt-bearing review discipline, but publishes to a shared domain rather than
merging directly into a target Project.

```text
source change
        ↓
Change Set with source/base revision and selected items
        ↓
per-item review, conflict handling, and merge receipt
        ↓
new target Project revision
```

An Outpost records its parent Project ID and frozen base revision. A Project
Share records source Project, source revision, content hashes, sensitivity,
and recipient acceptance. The initial return path is additive: records created
in an Outpost can be accepted individually; edits to existing entities require
base-revision comparison. Policies, permissions, automations, Connections,
Craft authority, and external actions remain separate review flows.

Every completed Change Set produces an idempotent merge receipt with source,
target, base and resulting revisions, actor, timestamp, accepted/rejected
items, conflicts, and linked events. DPPS v0.1 has not yet defined these
generalized entities; this section is the target contract for a versioned
format evolution.

### Command-originated change preparation

A direct command-box save records the same normal entity event and Runtime
receipt as any other explicit Project write. An ambiguous or semantic command
creates a typed draft/Change Set with actor, target IDs, expected base revision,
source references, before/after intent, and command/Run correlation IDs where
applicable. The unsubmitted command input itself remains View-local and is not
an event, portable transcript, or source of authority.

### External-file change preparation

A clean update to a file-owned Resource becomes an ordinary Runtime record
revision with an `external_file` observation/receipt and a resulting Project
revision. A new file is a discovery/adoption candidate. An edit that changes a
semantic or protected field becomes an external-file Change Set containing the
last accepted base, external bytes/diff reference, path, mapping/identity
evidence, and honest observer attribution. It is not an import from a document
destination and it does not make its prose an authority source.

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

For an Open Project Vault, disappearance of a known file is first a
`missing_on_disk` recovery state, not an immediate tombstone. Rename/move
reconciliation uses stable identity where available plus file identity/hash;
uncertain moves and duplicate IDs stay explicit. A Run/Dunton revision and an
external revision from the same file base require a three-way comparison;
last-write-wins is not permitted.

## Collaboration

Future collaboration should operate on Project entities and event streams, not mirrored window/tab state. Shared Project policy decides which roots, artifacts, and identities are personal versus team-visible.

### Knowledge Domains and releases

Organization and Team knowledge need more than entity replication. A future
collaboration control plane owns membership/entitlement and shared-domain
policy; the portable Project stays canonical for Project work. A Project's
read-only Knowledge Link may surface an immutable Organization/Team release,
but never grants a live handle to the source Project, a credential, or ambient
Run context.

A Knowledge Publication carries a source/target domain, source entity
revisions and hashes, classification/retention/rights, curator approval,
publication version, and withdrawal/supersession state. Entitlement loss or
withdrawal prevents future discovery/delivery and raises a recovery state; it
does not rewrite an already recorded, policy-permitted Project pin or completed
Run input.

This requires a later versioned collaboration format. DPPS v0.1's events are
per-Project and must not be overloaded with unversioned Team/Organization ACL
or publication semantics.

### External projections and sync peers

A portable DPPS export is not the same thing as a destination projection or
peer synchronization. A future Projection records the frozen source revision
and hash, normalized projected snapshot hash, adapter/mapping version, mapped
external IDs, remote revision marker, per-item fidelity/redaction disposition,
and a receipt. These records make retries idempotent and show what actually
left the Project.

On the next delivery, the Runtime uses the source baseline and remote marker as
a three-way comparison. A source-only change can be an approved incremental
update. A remote-only change is drift and offers explicit import, reviewed
overwrite, or detach. Concurrent local/remote changes freeze as a conflict;
there is no last-write-wins rule. Remote disappearance or connection loss
pauses the destination rather than altering local entities.

Only a DPPS-aware `sync_peer` with IDs, revisions, tombstones, conflict rules,
and deletion semantics may use bidirectional reconciliation. A normal service
object such as a Notion page/database is an outbound projection by default.
Project/Domain projection records and receipts require a later versioned
format; DPPS v0.1 events remain per-Project and do not silently acquire those
semantics.

An Open Project Vault uses neither a Destination Binding nor a peer protocol:
it is local canonical storage with external-file reconciliation. A future DPPS
Open Vault profile must define its own file mapping, receipt, conflict, move,
and recovery semantics before an implementation claims portable full editing.
