# 11. Export, import, migration, and conformance

## 11.1 Export forms

### Directory

An ordinary folder following the package layout.

### `.duntonproject`

A ZIP archive with UTF-8 paths and the Project contents at archive root.

## 11.2 Export modes

- `thin` — manifests, entities, instructions, bindings, and external references; minimal snapshots.
- `standard` — managed files, selected snapshots, artifacts, current entities, and recent/full available Events according to policy.
- `archive` — maximal historical package including all exportable snapshots, Runs, Events, and artifacts.

No mode includes raw secrets or active browser sessions.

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
- records external session bindings;
- does not require hidden reasoning.

### Full Project Host

- supports import/export, roots, Resources, Relationships, memory, decisions, tasks, Events, Views, Runs, Bindings, and migrations.

## 11.9 Validation

The included validator is informative reference tooling. Schema validity is necessary but not sufficient; semantic checks include unique IDs, matching Project IDs, root references, relative paths, and absent secrets.
