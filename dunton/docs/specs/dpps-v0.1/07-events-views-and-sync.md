# 7. Events, Views, and synchronization

## 7.1 Events

`events.ndjson` is an append-only history and audit stream.

Examples:

```text
project.created
resource.captured
resource.state_changed
relationship.created
memory.proposed
memory.accepted
decision.accepted
task.completed
run.started
run.permission_requested
run.completed
external_action.committed
view.updated
root.attached
binding.synced
```

Event types use lowercase namespaced strings.

## 7.2 Actor

An Event actor may be:

- user;
- agent;
- automation;
- system;
- import.

Provider and model details are optional metadata and do not replace the stable actor or Run identity.

## 7.3 Views

A View is device/window-specific spatial state.

A View can include:

- open Resource tabs;
- selected Resource;
- split arrangement;
- sidebar mode;
- local ordering;
- window identifier and device identifier.

Views MAY sync, but Project membership and Resource state MUST NOT depend solely on a View.

## 7.4 Sync defaults

Recommended:

- Project manifest, entities, accepted artifacts, and automations: synchronized.
- Views: device-local by default, opt-in synchronization.
- root device mappings: device-local.
- credentials and sessions: never through DPPS.
- caches: not synchronized as canonical state.

Organization/Team Knowledge Domain membership, publication, entitlement, and
withdrawal are outside DPPS v0.1 synchronization. They require a future
collaboration profile and must not be approximated by syncing a Project cache
or adding team/organization semantics to per-Project Events.

## 7.5 Conflicts

Conflicts MUST be explicit when two writers modify the same semantic record incompatibly.

Automatic merges are safe for:

- independent entity additions;
- non-overlapping namespaced extension fields;
- append-only Events with unique IDs.

Manual or domain-aware resolution is required for:

- conflicting Decision text;
- accepted Memory changes;
- simultaneous Task status transitions with different meanings;
- file edits on the same base revision;
- deletion versus modification.

## 7.6 Project revision

Runs and exports SHOULD record a base Project revision. The revision can be a digest of canonical entity files or an opaque sync revision.

## 7.7 Event retention

Implementations MAY compact old Events, but an archive export SHOULD preserve the full available history. Compaction MUST NOT remove current entity provenance or required audit records for consequential external actions.

## 7.8 Future destination projections

`binding.synced` is insufficient to describe an external document destination.
A later Projection format needs a frozen source revision/hash, normalized
projected snapshot, mapping profile/version, external item IDs, remote revision
marker, per-item fidelity/redaction disposition, approval, and receipt so that
drift, partial delivery, retry, and conflict are explicit. Until then,
implementations MUST NOT interpret generic Binding metadata as proof of a
bidirectional sync contract. A DPPS-aware `sync_peer` remains distinct from a
normal outbound projection such as a Notion page/database.

## 7.9 Future Open Project Vault profile

An ordinary v0.1 directory may be inspected or edited as files, but v0.1 does
not define a normative human-document mapping, frontmatter schema, field
ownership, watcher cursor/receipt, own-write suppression, move/delete mapping,
or external-file conflict record. Implementations MUST NOT infer that a normal
editor's text is accepted Memory, Decision, Task, policy, automation, Binding,
or authority.

A later Open Vault profile must define the file/record relationship and a
reconciliation path: clean file-owned revision with a local receipt; new file
as a discovery/adoption candidate; protected semantic change as a Change Set;
and concurrent/missing/invalid files as explicit recovery states. It is local
canonical storage, not a Destination Binding or a DPPS sync peer.
