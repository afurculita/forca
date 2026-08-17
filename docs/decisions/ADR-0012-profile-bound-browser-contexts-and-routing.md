# ADR-0012: Profile-bound Browser Contexts and safe link handoff

**Status:** Proposed

**Date:** 2026-08-14

## Context

Dunton Browser needs to make project-aware browsing feel automatic while
preserving the accepted distinction between Profile, Project, View, and Run.
Profile-management products such as [Donut Browser](https://donutbrowser.com/)
show that persistent local isolation and explicit incoming-link routing can be
easy to use. Their anti-detection positioning, however, is neither needed nor
compatible with Dunton’s trust model.

Without a crisp policy, a Project switch could be mistaken for an identity
switch, route suggestions could leak a tab into the wrong logged-in Profile,
or a portable Project could accidentally acquire browser session state.

## Decision

1. Preserve the four core primitives in [ADR-0004](ADR-0004-profile-project-view-run.md).
   A Project is never a cookie container and a Profile is never a durable
   Project workspace.
2. Define **Browser Context** as a local browser-host container. Persistent
   human contexts are Profile-backed; agent contexts are disposable or
   restricted. A Browser Context can associate with a Project but does not own
   canonical Project semantics.
3. Store Profile Bindings as local browser policy. A Project may select one
   default local Profile and explicit origin-specific Profile Bindings. Bindings
   contain opaque local references only; raw browser storage and credentials
   never enter DPPS.
4. Resolve every browser navigation into a visible RoutePlan containing the
   Project, Profile Binding, Browser Context, placement, and rationale. An
   existing, explicit user binding may route across Profiles; ambiguous or
   inferred routes must ask or use Glance/Scratch rather than silently changing
   identity.
5. Treat system default-browser registration, Profile import, and local
   integrations as explicit, reversible browser onboarding. Dunton Desktop and
   the extension installer must not scan or import external browser Profile
   data.
6. Keep Worker Runs isolated by default. Access to a human Profile requires a
   user-granted, time-bounded, reviewable lease; raw browser storage and an
   ambient DevTools endpoint are never granted.
7. Do not implement fingerprint spoofing, anti-detection, account-evasion,
   proxy rotation, or automatic credential/session migration as part of this
   direction.

The earlier `BrowserContextKind = "profile" | "project" | "run"` draft
predated this decision and was superseded on 2026-08-16. The current typed
contract uses `"profile-backed" | "disposable" | "restricted"`, with an
explicit nullable `projectId` association. It is still a drafted seam, not a
browser implementation, but it can no longer mistake a Project association for
a storage or identity context.

## Consequences

### Positive

- The browser gets a user-friendly default without collapsing identity into
  work context.
- Profile changes are inspectable and recoverable, reducing accidental
  cross-account activity.
- The system remains compatible with local-first Project portability and
  least-authority agent Runs.
- Browser-only capabilities are sharply distinguished from extension
  approximations.

### Negative

- A Project/Profile binding model and route resolver add browser-core state and
  UI complexity.
- The first browser release must communicate two concepts—Project and
  Profile—without making normal browsing feel administratively heavy.
- Profile migration and safe Run leases require platform-specific engineering
  and security validation.
- The drafted BrowserHost contract still needs an implementation proof against
  real browser lifecycle, routing, and isolation behavior.

## Revisit when

- user research shows that default Profile inheritance is confusing or causes
  wrong-identity incidents;
- Chromium’s profile/context APIs force a materially different host design; or
- collaboration needs a portable logical identity-policy model without ever
  exporting browser credentials.
