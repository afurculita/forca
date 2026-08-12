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
