# ADR-0020: Make portability package-first and external destinations explicit projections

- **Date:** 2026-08-16
- **Status:** Accepted, later-stage

## Context

People should be able to leave Dunton, move work to another system, or keep a
useful external workspace such as Notion up to date without losing the work's
meaning. The promise cannot be fulfilled by exporting a few Markdown files or
by treating a provider page as the durable record. A Project contains
structured knowledge, provenance, decisions, tasks, Artifacts, Runs, and
bindings as well as human-readable files.

DPPS already provides a portable Project package and `thin`, `standard`, and
`archive` export modes. Bindings can identify an external service object or a
DPPS-aware sync peer. What is missing is the product and architecture contract
between that lossless portable package and a destination with its own, often
less expressive, data model. Calling every connector “sync” would hide
important questions: what is canonical, who owns a field, how conflicts and
deletions work, and whether a destination can faithfully represent a record.

## Decision

### The portable package is the exit path for all durable Project work

Every **durable, policy-permitted Project record** must be exportable through a
canonical, inspectable package. This includes the constitution, Resources and
permitted snapshots, Memory, Decisions, Tasks, Artifacts, Runs, Events,
provenance, bindings, and optional Views. DPPS is the lossless interchange
baseline; another system may implement a Core Reader/Writer without knowing a
specific provider.

“Everything” never promises the export of secrets, credentials, cookies,
browser sessions or storage, membership tokens, rebuildable caches, hidden
model reasoning, or material the person is not entitled to redistribute. An
export must account visibly for every selected item as **exact**, **transformed**,
**linked/reference-only**, **redacted**, or **omitted with a reason**. It may
not silently drop unsupported or restricted material.

### Keep four user-facing operations distinct

| Action | Meaning | Canonical result |
| --- | --- | --- |
| **Export** | Create an immutable portable package or human-readable file output. | The source Project remains canonical. |
| **Mirror** | Materialize selected Dunton state outward at a destination. | The destination is a projection of Dunton state. |
| **Import / Pull** | Bring selected external material in through an explicit preview. | Imported content is provenance-bearing Resource or proposed change, never instant Project truth. |
| **Sync peer** | Reconcile two compatible, version-aware peers incrementally. | Allowed only when the peer can preserve IDs, revisions, tombstones, conflicts, and deletion semantics. |

The product may use **Share & sync** as a friendly entry point, but it must name
which of these operations a person is actually approving. An ordinary service
page or database is not called a bidirectional sync peer merely because both
systems can be edited.

### A Destination is a generic, replaceable projection target

A **Destination Binding** is the user-facing form of an explicit Project
Binding used for export, projection, or import. Its later portable configuration
selects an adapter, an external target, source selector, mapping profile and
version, permitted content categories, direction, redaction/retention policy,
and status. It contains no credential.

Technically, a normal destination such as a Notion page or database is a
`service_object` Binding with the `projection` role. A true DPPS-aware
replication target uses `sync_remote` with the `sync_peer` role. This preserves
the existing Binding vocabulary and keeps a destination distinct from a
provider Project Binding, browser origin-to-space rule, and Connection.

A Profile-local **Connection** supplies the account authorization only at
execution time. A destination adapter is versioned and declares its
capabilities, schema requirements, mapping profiles, and fidelity limits. It
cannot reshape Dunton's canonical model or introduce arbitrary executable
connector code.

### Projection follows a reviewed, receipt-bearing path

```text
canonical Project or publication revision
  → deterministic Interchange Snapshot + fidelity report
  → adapter capability/schema validation
  → visible change plan
  → bounded approved projection execution
  → per-item receipt and recovery state
```

An external write follows Draft → Preview → Commit. Connection use follows the
ordinary **Connection → Binding → time-bounded Run Grant** path; a recurring
mirror is a named, bounded projection execution with a narrow pre-authorized
scope, not a hidden background writer. New content categories, a wider target,
a new mapping/adapter version, a new recipient, remote deletion, or a broader
egress policy reopen review.

After a person approves a narrow destination policy, the Runtime may calculate
deltas, validate mappings, hash content, perform safe idempotent retries,
refresh status, and deliver already-approved outbound changes. It may not
silently accept imported semantic claims, resolve conflicts, broaden scope,
publish external content, or delete remotely.

### External destinations remain projections unless proven peers

Dunton's Project or authorized Knowledge Domain remains the source of truth.
For an outbound mirror, remote edits create **drift** rather than silently
changing canonical Project records. The person can preview an import, overwrite
the projection after review, detach it, or resolve an item deliberately.
Moving or deleting a remote object never deletes or archives the Project.

Every projection retains a baseline: source revision and hash, normalized
projected snapshot hash, remote revision marker, mapped destination object IDs,
adapter/mapping version, and last receipt. If local and remote state both
changed since the baseline, the Runtime freezes the item and shows a conflict;
there is no last-write-wins rule. A destination unable to express deletion uses
an archive or stale marker rather than pretending to delete accurately.

### Notion is one adapter profile, not a special data store

The initial Notion shape is an optional outbound materialized mirror, for
example `notion.knowledge-v1`. It can map Project knowledge, Artifacts,
Resources, Memories, Decisions, Tasks, Runs, and later eligible publication
versions into pages or databases while retaining Dunton ID, kind, source
revision/hash, provenance link, classification/expiry/status, and mapping
profile version.

The adapter must reveal whether it supports a requested feature—read/import,
create/update/archive, hierarchy, attachments, relations, idempotency, and a
reliable change feed—before the UI offers it. A readable Notion view may link
or attach the canonical DPPS package/sidecar when Notion cannot represent a
record without loss. An explicit Notion import preserves the external snapshot
and identity, then creates Resources or proposed typed changes for review.

### Shared knowledge has its own export authority

A Project can mirror only Project-owned work and permitted pins/captures. It
does not acquire the right to re-export an entire linked Team or Organization
Domain merely because a person can read it. A Team or Organization Domain may
project only immutable publication versions and only under its domain policy
and curator authority. A Project package carries permitted opaque Knowledge
Links and lineage, not live memberships, ACLs, or an unentitled shared library.

## Consequences

- A person always has a provider-neutral way to move durable work, even when a
  destination connector is unavailable or lossy.
- Notion, external folder destinations, document systems, and later adapters can be added without
  making their object model canonical or baking their fields into a Project.
- Users get a clear distinction between a one-time export, a controlled mirror,
  an explicit import, and the much stronger promise of peer synchronization.
- External writes, data loss, and conflict handling remain visible and
  recoverable rather than being hidden in a connector setting.
- The current DPPS v0.1 schemas are not enough to persist projection mapping,
  fidelity, cursor, receipt, or collaboration-domain export semantics. Those
  require a versioned format evolution with schemas, examples, validation,
  migration, and conformance updates together.

## Related

- [Portable interchange and destination projections](../architecture/13-portable-interchange-and-destination-projections.md)
- [Project export and sync destinations](../product/14-project-export-and-sync-destinations.md)
- [DPPS export/import](../specs/dpps-v0.1/11-export-import-and-conformance.md)
- [Bindings and provider projections](../specs/dpps-v0.1/09-bindings-and-provider-projections.md)
- [Knowledge domains and publication](../architecture/12-knowledge-domains-and-publication.md)
