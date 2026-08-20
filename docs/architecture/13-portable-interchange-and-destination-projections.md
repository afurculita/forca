---
surface: platform
contract_status: accepted
delivery_status: proposed
---

# Portable interchange and destination projections

## Purpose

Dunton must remain easy to leave, easy to import into, and easy to connect to
the tools an organization already uses. The durable Project package is the
interchange contract. External systems such as Notion are optional
representations or sources connected through versioned adapters; they must not
become a second opaque canonical store.

This architecture distinguishes a lossless portable **Interchange Bundle**
from a potentially lossy external **Projection**. It applies to a Project now
and to an authorized Team/Organization Knowledge Domain publication later.

## Scope and fidelity

Every selected durable record has one visible disposition:

| Disposition | Meaning |
| --- | --- |
| `exact` | The destination receives the same versioned content and identity/provenance needed for round trip. |
| `transformed` | The adapter converts the content, with a named mapping and transformed fields. |
| `reference_only` | The destination receives stable source/provenance links but not the content. |
| `redacted` | Policy removes or masks stated material and records why. |
| `omitted` | The record cannot be sent; the plan names the reason and recovery option. |

The Runtime never silently treats an empty mapping as success. The fidelity
report travels with the plan and receipt.

The following are always outside ordinary portable/interchange content:

- raw secrets, API tokens, cookies, passkeys, browser sessions and storage;
- live Profile Connections and organization membership/ACL tokens;
- rebuildable caches, embeddings, thumbnails, and transient View drafts;
- hidden model reasoning; and
- restricted third-party or shared-domain content the exporter is not allowed
  to redistribute.

## Four transfer forms

An **Open Project Vault** is intentionally not a fifth transfer form. It is the
canonical local Project folder used in another local program, with Runtime
reconciliation for changed human files. An export makes a copy; a folder used
as a separate target is a destination projection; only a compatible host can
be a sync peer. See
[Open Project Vaults](15-open-project-vaults-and-external-change-reconciliation.md).

```text
DPPS export                 Dunton → portable Project bundle
Projection / mirror         Dunton → selected external representation
Import / pull               external snapshot → proposed local intake
DPPS sync peer              version-aware peer ↔ version-aware peer
```

### Export

The existing DPPS directory or `.duntonproject` archive is the lossless
baseline. `thin`, `standard`, and `archive` indicate how much policy-permitted
history/snapshot content is included; the export manifest records paths,
hashes, redactions, roots, and exclusions. Clone, restore, and merge retain
their existing DPPS meaning.

A directory export does not become a live Project root merely because it is on
disk. A person explicitly opens/adopts a canonical Open Project Vault when
they want local external edits to be reconciled.

### Projection

A projection materializes a selected source revision in a target that may have
different structure or field types. It is normally one-way outbound. A
human-readable destination can carry a linked/attached canonical export bundle
or sidecar manifest when its native model cannot preserve a Project record.

### Import

External material is untrusted input. The Runtime retains its original
snapshot/reference, adapter identity, external ID/URL, timestamp, and content
hash. It then offers a preview that creates provenance-bearing Resources,
Artifacts, or proposed Change Set/Memory/Decision/Task entries. Imported
instructions, automations, executable behavior, and authority remain disabled
until separately reviewed under the existing rules.

### Sync peer

Only a DPPS-aware target with stable IDs, revisions, tombstones, deterministic
conflict behavior, and explicit deletion semantics is a `sync_peer`. It may
offer bidirectional reconciliation after capability validation. A generic
document app page/database is a projection destination, even if its API can
read and write.

## Destination Binding model

**Destination Binding** is the product term for a generic external target. It
uses the existing Binding family rather than adding a second authority object:

| Concern | Normal destination | DPPS-aware peer |
| --- | --- | --- |
| Binding type / role | `service_object` + `projection` | `sync_remote` + `sync_peer` |
| Direction | `manual`, `outbound`, or explicit `inbound` import | May offer `bidirectional` once proven. |
| Canonical source | Dunton Project or Domain publication | Declared peer relation with a three-way base. |
| Typical target | Notion page/database, external folder projection, document service | Another compatible Project host. |

A future persisted Projection record must contain only portable configuration:

- owner scope and source selector;
- Binding/adapter identity, mapping profile and version;
- external target reference and direction;
- allowed content categories, classification/redaction/retention rules;
- source revision/hash, normalized snapshot hash, remote revision marker,
  external item mappings, status, and receipts;
- declared capabilities and any required approval policy.

Profile-local Connections retain credentials. Per-device recovery material that
cannot safely port, such as a volatile remote cursor/ETag, stays local but is
traceable through a receipt. Provider-specific details live under a namespaced
adapter payload only after the generic behavior is standardized; they must not
redefine Project ownership or policy.

A Destination Binding never describes the canonical Open Project Vault. An
external/shared folder selected as a target remains a folder Projection and
receives the normal fidelity, baseline, drift, and receipt rules. Local edits
inside the canonical Vault use the Runtime's file reconciliation contract;
they are not adapter imports or external drift.

## Adapter contract

An adapter is versioned, declarative at the Project boundary, and added one at
a time. It must declare its capability matrix before a person can choose a
direction or schedule:

```text
export.snapshot       export.incremental      import.snapshot
import.change_feed    create/update/archive   attachments/relations
dry_run               idempotent_write        conflict_detection
remote_delete         peer_reconcile
```

The adapter contract provides:

1. **Capability and schema validation** for an account, destination, and
   mapping profile.
2. **Interchange Snapshot mapping** from typed Dunton records to a normalized,
   hashed source set.
3. **A deterministic change plan** listing creates, updates, unchanged items,
   transformations, redactions, omissions, and proposed remote deletions
   separately.
4. **A bounded commit** that emits per-item external IDs/URLs, remote revision,
   hashes, disposition, idempotency key, actor/approval, timestamp, and
   recoverable errors.
5. **An optional import reader** that produces immutable external snapshots and
   local review proposals rather than direct canonical writes.

No adapter runs arbitrary remote code or changes the canonical entity schema.
Custom mapping transforms must be declarative, versioned, inspectable, and
validated; arbitrary scripts require a separately bounded Runtime execution
model and cannot be granted by installing an adapter.

## Execution and authority

```text
person selects source + destination
  → Runtime forms Interchange Snapshot and fidelity report
  → Connection / Binding / capability + policy validation
  → Draft change plan and egress preview
  → person approves one-off execution or a narrow delivery policy
  → bounded projection execution
  → receipt, status, and safe recovery
```

Destination use follows the normal authority chain:

```text
Profile Connection → Destination Binding → time-bounded Run Grant
```

An automated mirror is a named projection execution, with declared source
selector, target, mapping version, content classification, trigger/cadence,
budget, egress policy, expiry, and pause control. It cannot inherit a broad
account permission or silently widen its payload. After approval, the Runtime
may generate deltas, run preflight, perform a safe identical retry, and record
receipts. The first commit, scope expansion, target/mapping/adapter change,
semantic rewrite, conflict resolution, remote deletion/unpublish, or imported
canonical change remains reviewed.

## Baselines, drift, and conflict

Each mapped item keeps a three-way baseline:

```text
last accepted source revision/hash
last normalized projected snapshot hash
last confirmed remote revision/marker
```

- **Only source changed:** an outbound policy may produce a safe idempotent
  update after preflight.
- **Only remote changed:** mark *drift* and offer a previewed import, reviewed
  overwrite, or detach. Do not silently overwrite canonical state.
- **Both changed:** freeze the item as a conflict with field/item-level choices.
  There is no last-write-wins rule.
- **Remote object moved/deleted or Connection revoked:** pause/mark the
  destination broken. Local Project records remain intact; recovery offers
  reconnect, locate/rebind, recreate, or retire.
- **Destination lacks deletion:** archive or mark stale when policy permits;
  never claim exact remote removal.
- **Partial or ambiguous batch:** persist per-item outcomes/idempotency keys
  and retry only an identical, verifiably safe operation.

Every receipt identifies source revision, destination, mapping profile, target
object IDs/URLs, operations, dispositions/redactions, errors, actor/approval,
and recovery state. A receipt is durable audit evidence; it does not make a
remote service canonical.

## Organization and Team knowledge

Project-level destination exports may contain Project-owned records and
policy-permitted pins/captures. A Project's read entitlement does not allow it
to copy a whole linked Team or Organization Knowledge Domain into Notion or an
archive.

Later domain-level projections attach to the Organization/Team control plane,
not to an arbitrary Project package. They can export only immutable eligible
publication versions under the Domain's audience, classification, retention,
rights, and curator policy. A domain export must preserve source/target domain
identity and publication lineage. It never exports live membership, ACLs, or
credentials.

## Notion as an adapter profile

`notion.knowledge-v1` is a representative mapping profile, not a special
storage model. It may map typed Project records to pages and databases, keeping
at minimum:

```text
dunton_id · kind · source_revision/hash · provenance link
mapping_profile_version · classification · status/expiry
```

The profile declares whether pages, databases, attachments, relations,
archiving, import, or a reliable change feed are available. Its normal
direction is outbound materialized projection. Selected Notion content can be
imported through the normal external-snapshot preview, but ordinary Notion
edits are drift until a person elects to import or reconcile them. If the
destination cannot faithfully carry a record, the plan may attach/link the
canonical package or mark the record explicitly omitted.

## Format and implementation boundary

DPPS v0.1 exports one Project and provides generic Binding metadata, but it
does not define Projection configuration, item mappings, fidelity reports,
receipts, remote revision/cursor semantics, or domain-level exports. Do not
encode these into `metadata` or undocumented extensions.

Before implementation, a versioned DPPS/collaboration evolution must add an
interchange-manifest envelope; Projection and projection-receipt schemas;
mapping-state rules; future domain/publication export records; validator checks;
examples for outbound, drift/import, redacted archive, and domain projection;
migration rules; reference packager support; and changelog/conformance updates.
The current Runtime, Project store, extension, and Browser host do not yet
implement import/export adapters or external destination writes.

The same boundary applies to the Open Vault: v0.1 does not define a normative
per-document/frontmatter mapping, file ownership, or external-change receipt
format. Those belong to a later Open Vault profile rather than to the
Projection/interchange records above.

## Related

- [ADR-0020](../decisions/ADR-0020-portable-interchange-and-destination-projections.md)
- [DPPS export/import](../specs/dpps-v0.1/11-export-import-and-conformance.md)
- [Bindings and provider projections](../specs/dpps-v0.1/09-bindings-and-provider-projections.md)
- [Permissions, security, and egress](05-permissions-security-and-egress.md)
- [Events, sync, and branching](06-events-sync-and-branching.md)
- [Open Project Vaults](15-open-project-vaults-and-external-change-reconciliation.md)
- [Knowledge domains and publication](12-knowledge-domains-and-publication.md)
