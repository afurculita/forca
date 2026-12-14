# 11. Export, import, migration, and conformance

## 11.1 Export forms

### Directory

An ordinary folder following the package layout.

A directory export is a portable copy. It does not automatically become a
live canonical Open Project Vault or establish a watcher/reconciliation
relationship merely because another editor opens it. A person must explicitly
adopt/open the canonical Project root, and the later Open Vault profile will
define what external file edits can round-trip safely.

### `.duntonproject`

A ZIP archive with UTF-8 paths and the Project contents at archive root.

## 11.2 Export modes

- `thin` — manifests, entities, instructions, bindings, and external references; minimal snapshots.
- `standard` — managed files, selected snapshots, artifacts, current entities, and recent/full available Events according to policy.
- `archive` — maximal historical package including all exportable snapshots, Runs, Events, and artifacts.

No mode includes raw secrets or active browser sessions.

Every selected durable item SHOULD be visibly accounted for as `exact`,
`transformed`, `reference_only`, `redacted`, or `omitted` with a reason. DPPS
v0.1 manifests can report included/excluded paths and redactions; the
per-item fidelity report required for a future external Projection is not yet
a v0.1 schema.

## 11.3 Export manifest

An export SHOULD include `.dunton/export-manifest.json` with:

- export ID;
- Project ID and schema version;
- mode and timestamp;
- included and excluded paths;
- required external roots;
- redactions;
- file hashes;
- optional encryption metadata.

## 11.4 Determinism

For reproducible archives, writers SHOULD:

- normalize path separators;
- sort archive entries;
- use stable JSON formatting where possible;
- omit volatile cache files;
- define timestamp normalization policy;
- compute hashes after redaction and packaging decisions.

## 11.5 Import

Importers:

1. inspect package and schema version;
2. validate paths and schemas;
3. treat executable behavior as disabled;
4. verify optional hashes;
5. assign or preserve Project identity according to user choice;
6. resolve managed content;
7. prompt to reconnect external roots;
8. leave bindings disconnected until authenticated;
9. surface conflicts and redactions;
10. rebuild local indexes.

Foreign-system import is not ordinary DPPS import. An adapter MUST retain an
original snapshot/reference and external identity, then offer provenance-bearing
Resources or proposed typed changes for review. It MUST NOT silently accept
Memory, overwrite Decisions/guidance, activate imported automation, or use a
foreign Connection.

## 11.6 Clone versus merge

- **Clone:** preserve content but assign a new Project ID; internal references are remapped.
- **Restore:** preserve Project ID into an empty target.
- **Merge:** combine with an existing Project of the same ID using entity IDs, revisions, tombstones, and explicit conflicts.

## 11.7 Migration

A writer changing schema versions MUST produce a migration record or Event. Destructive migrations SHOULD retain a backup or export.

Unknown extension data MUST be preserved when possible.

## 11.8 Conformance profiles

### Core Reader

- reads manifest and core entities;
- validates schemas;
- preserves unknown extension data;
- does not execute imported behavior.

### Core Writer

- writes valid manifest/entities;
- uses portable paths;
- exports without secrets;
- emits valid IDs and timestamps.

### Local Runtime

- attaches roots securely;
- enforces capabilities;
- supports revisions and staged writes;
- keeps local mappings outside portable state.

### Agent Runtime Adapter

- produces Run manifests and visible events;
- maps permissions and outputs;
- records external executor/session correlation only for Dunton-governed Runs;
- never records or exports a user-attached observed external session, its
  endpoint/session identity, terminal details, or raw output; and
- does not require hidden reasoning.

### Full Project Host

- supports import/export, roots, Resources, Relationships, memory, decisions, tasks, Events, Views, Runs, Bindings, and migrations.

### Future Interchange/Projection Host

- produces a deterministic Interchange Snapshot and fidelity report;
- validates a destination adapter and mapping before a write;
- creates previewed, receipt-bearing outbound projections and reviewable
  foreign imports;
- reserves bidirectional reconciliation for declared DPPS-aware sync peers.

### Future Open Vault Host

- declares human-facing managed content roots and their file/record ownership;
- reconciles local external edits with stable mappings, base revisions, bounded
  parsing, receipt/event attribution, own-write suppression, and recovery;
- preserves source bytes and requires explicit review for semantic/protected
  changes, concurrent modifications, moves, and deletion; and
- never converts a file edit into egress, execution, Binding/automation/grant
  activation, or automatic semantic acceptance.

## 11.9 Validation

The included validator is informative reference tooling. Schema validity is necessary but not sufficient; semantic checks include unique IDs, matching Project IDs, root references, relative paths, and absent secrets.
