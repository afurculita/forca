# ADR-0003: Dunton owns canonical Project state

- **Status:** Accepted
- **Date:** 2026-08-12

## Context

ChatGPT, Claude, Codex, OpenCode, and other products have useful Project or session models, but no provider can represent all browser, local-file, identity, provenance, and cross-provider state. Provider APIs and memory semantics may change.

## Decision

The Dunton Portable Project is canonical. Provider Projects, document systems,
and sessions are bindings, projections, or execution contexts. Imports into
Dunton are explicit and retain provenance. The portable package is the
lossless exit path; a destination mirror has declared fidelity, review, receipt,
drift, and recovery semantics rather than becoming a second source of truth.

## Consequences

### Positive

- Provider independence and user ownership.
- Cross-provider continuity.
- Complete browser/local-file Project graph.
- Clear conflict and deletion semantics.

### Negative

- Dunton must build storage, migration, sync, and projection logic.
- Provider memory cannot always be mirrored.
- Some provider features will remain one-way or manual.
- Generic document destinations require an adapter and may be partial; only a
  compatible peer with version/conflict/deletion semantics can be bidirectional.

## Revisit when

An open, provider-neutral Project standard becomes widely adopted and can represent Dunton’s complete domain model.
