# ADR-0004: Separate Profile, Project, View, and Run

**Status:** Accepted  
**Date:** 2026-08-12

## Context

Current browsers often use profiles, windows, tab sets, and AI sessions as overlapping notions of workspace. This causes synchronization, identity, and lifecycle problems.

## Decision

Use four distinct primitives:

- Profile: identity and security.
- Project: durable purpose and work state.
- View: device/window spatial state.
- Run: bounded execution branch.

## Consequences

### Positive

- Projects can use shared identities without multiplying profiles.
- Multiple windows can show different Views without corrupting Project state.
- Agent execution can be isolated and reviewed.
- Sync policies become clearer.

### Negative

- The model is more sophisticated than ordinary browser workspaces.
- UX must hide most complexity until needed.
- Cross-object permissions and binding rules require careful design.

## Revisit when

User research shows that one of the concepts can be safely collapsed without reintroducing identity, sync, or execution ambiguity.
