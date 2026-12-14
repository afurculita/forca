# ADR-0004: Separate Profile, Project, View, and Run

- **Status:** Accepted
- **Date:** 2026-08-12

## Context

Current browsers often use profiles, windows, tab sets, and AI sessions as overlapping notions of workspace. This causes synchronization, identity, and lifecycle problems.

## Decision

Use four distinct primitives:

- Profile: identity and security.
- Project: durable purpose and work state.
- View: device/window spatial state.
- Run: bounded execution branch.

**Clarification (2026-08-17):** A named browsing space is not a fifth
primitive. It is the user-visible local form of one persistent,
Profile-backed Browser Context under [ADR-0012](ADR-0012-profile-bound-browser-contexts-and-routing.md).
It organizes identity-stable Windows and inherits its backing Profile's state;
it never becomes portable Project state or a new security boundary.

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
