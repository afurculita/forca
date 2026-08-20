# ADR-0005: Use a local-first portable folder/package

- **Status:** Accepted
- **Date:** 2026-08-12

## Context

A durable Project spans files, resources, decisions, and agent outputs. Locking this state inside a browser database or cloud provider undermines trust, interoperability, and long-term continuity.

## Decision

Define DPPS: an inspectable folder format using Markdown, JSON, NDJSON, YAML, native artifacts, and diffs. Support `.duntonproject` ZIP exports. Treat databases and indexes as rebuildable caches.

## Consequences

### Positive

- Backup, version control, migration, and external-tool access.
- Provider-neutral instructions and artifacts.
- Users can leave Dunton without losing Project substance.
- Easier testing and reproducibility.

### Negative

- Versioning, migrations, conflicts, and redaction become product responsibilities.
- Binary assets and large roots require policy.
- Portable schemas constrain casual internal changes.

The original folder decision establishes inspectability and package portability.
The later contract for using the canonical folder as an editable Open Project
Vault, including external-change reconciliation and conflict safety, is
[ADR-0022](ADR-0022-open-project-vaults-and-external-edit-reconciliation.md).

## Revisit when

Experience shows a subset of state cannot be represented portably without unacceptable performance or privacy costs; even then, the portable representation remains the minimum interoperability contract.
