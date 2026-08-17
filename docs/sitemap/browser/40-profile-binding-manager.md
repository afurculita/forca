---
page: 40-profile-binding-manager
section: identity-management
status: proposed
phase: 5
delivery-sequence: 3
---

# 40 — Browsing-space binding manager

## Purpose

Manage the local lifecycle of a Project browsing space: the immutable
association between a Project, a persistent Profile-backed Browser Context, and
its backing Profile. This surface prevents the two dangerous inversions:
“Project means identity” and “space means isolation.”

> Profiles isolate; spaces organize.

A Profile may serve spaces for many Projects, and those spaces share that
Profile's cookies, sessions, history, passwords/passkeys, extensions,
permissions, certificates, downloads, cache, service workers, session restore,
and policy. A space separates Windows and routing only. Every space label
renders its backing Profile in text; no UI may imply that two same-Profile
spaces have separate signed-in states or extension sets.

This page owns lifecycle, availability, repair, retirement, and Profile-loss
consequences. The origin/path routing grammar belongs only to
[24](24-saved-route-rules.md).

## The rules a space binding must obey

From [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md):

- A **Project browsing space** is exactly one persistent Profile-backed
  Browser Context with a non-null `projectId`. A **General space** is the same
  kind of Context with `projectId: null`.
- A space is 1:1 with Browser Context and 1:N with Windows and Views. Every
  Window has one immutable Context for its lifetime; selecting another space
  focuses or opens another Window, never mutates the current Window.
- Profile and Project association are immutable for a persistent Context's
  lifetime. Correcting a wrong Profile creates a new space; it never changes a
  live Context, moves a renderer, or merges session state.
- A Project with no space asks the person to choose a Profile and create one
  before browser navigation. It may explicitly use a named General space, but
  it must never inherit the active Profile into the Project.
- A Project's resume target is its last-active usable named space, or an
  explicit user-visible default. It is not ambient Profile-selection policy.
- Saved origin/path rules target existing named spaces and are created only in
  the explicit flows defined by [24](24-saved-route-rules.md). A Steward may
  propose a named-space choice but cannot create a space or rule.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Project settings, the Browsing spaces and Profile management surface, first Project browser action, route repair, or Profile lifecycle event. |
| Visible content | The Project's spaces, each as a name plus backing Profile; lifecycle status; last active time; affected Windows/Glance archives/rules where relevant; and explicit statement of same-Profile sharing. |
| Allowed actions | Choose a Profile and create a space; focus/open a space's Window; create a replacement space; explicitly open fresh copies of selected work there; retire a space; inspect affected local routes; enter Profile management. |
| Identity and route | Creating or replacing a space is an explicit Profile choice. Selecting a named space focuses/opens its own Window and is silent because the control names it. No action changes the Profile beneath an existing Window. |
| Preserved data | Space topology, lifecycle, and opaque local Context references are Browser-Core local. They are not DPPS, Project data, browser storage exports, or Runtime/Steward context. |
| Durable owner | Browser Core owns local contexts, Windows, and lifecycle. The Runtime never sees Profile identity or raw Context references as portable Project data. |
| Recovery / next state | `no space → choose Profile → create space`; `unavailable → wait for exact Profile or explicitly create another space`; `wrong Profile → replacement → fresh opens → retire old`; `Profile deleted → total local teardown`. |
| Focus / accessibility | Treat creation, repair, retirement, and deletion as consequential actions with readable consequences. A named-space launcher is keyboard-operable and every Profile label is textual, not colour-only. |

## Required states

- **No Project space** — normal for a newly created Project. Its first browser
  action asks which Profile should back a new named space, or offers explicit
  General-space browsing. It does not silently use the active Profile.
- **One space** — the concept may remain visually quiet, but the backing
  Profile remains available in chrome and management.
- **Several spaces** — list each Project space as a separate Window/routing
  environment. If two use the same Profile, state that their Profile state is
  shared.
- **General space** — shown beneath its backing Profile as ordinary no-Project
  browsing. It is a valid explicit or external-fallback target, not a Project.
- **Temporarily unavailable** — the backing Profile is unavailable. Its spaces
  become unavailable tombstones; Browser Core freezes or closes their live
  renderers, suspends dependent route rules/capture-space hints, and never
  re-points them. The exact Profile may later return.
- **Wrong-Profile repair** — create a correctly bound replacement, explicitly
  open fresh copies of selected work in it, then retire the incorrect space.
  No Context mutation, merge, session migration, or live-page movement occurs.
- **Retired** — removed from new routing and resume. Retirement names affected
  Windows, Glance archives, and route rules; it never migrates their state.
  A rule may be explicitly retargeted in [24](24-saved-route-rules.md), not
  silently repaired here.
- **Profile deletion preflight** — names every affected named/General space,
  Window and live renderer, Glance archive, saved route rule, local binding,
  and `ResourceSpaceOrigin` sidecar. It also states that the Project and its
  ordinary portable Resources remain, but no local route back to the Profile
  will remain.
- **Profile deleted** — on confirmation, Browser Core destroys all of those
  Profile-derived local records atomically. There is no broken binding,
  orphaned Context, or Profile-linked capture hint to repair later.

## Boundaries

This is not a Profile switcher and does not offer an ambient “change current
Window's Profile” operation. It does not import Profile data, create a Profile
from a Project, copy credentials, or divide a Profile's storage between its
spaces. A bare Profile selection is management only: create, import, inspect,
delete, or begin explicit space creation.

One Profile per Project is not the model, and one Profile can serve many
Projects. Space labels help a person reason about work; Profile labels state
the actual isolation boundary.

## UX laws

- **Tesler's Law** — the lifecycle has genuine complexity. Render space,
  backing Profile, availability, and consequences in sentences rather than as
  opaque chips.
- **Miller's Law** — several spaces and rules are not memorable. Show their
  outcome and affected objects, not merely their identifiers.
- **Von Restorff Effect** — unavailable, retired, and permanently deleted have
  materially different consequences and must not share an indistinct warning.

## Open challenges

- **B13 — settings density**: whether lifecycle lives in Project settings,
  Profile management, or a dedicated space surface.
- **B2 — identity indicator**: every space must show its backing Profile
  without making a Project look like an identity.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Let a person create, understand, and repair Project browsing
> spaces without teaching that a Project is an identity or that spaces isolate
> storage.
>
> **Layout.** Show a Project with no space, one space, three spaces across two
> Profiles, and two spaces sharing one Work Profile. Each row names the space
> and backing Profile.
>
> **Content.** Include first-time Profile choice, a same-Profile sharing note,
> wrong-Profile repair by replacement and fresh opens, a temporary unavailable
> tombstone, retirement consequences, and a Profile-deletion preflight naming
> spaces, Windows, Glance archives, rules, and local capture-space hints.
>
> **Audience.** Someone who works for several clients and must not accidentally
> use the wrong login, but who needs an honest explanation of what is and is not
> isolated.
>
> **Variations.** Compare Project-owned settings, Profile-owned management,
> and a dedicated space surface. Make the no-space state feel normal, not like
> a misconfiguration.
>
> **Must hold.** Selecting a space opens/focuses another Window; it never
> changes the current Window's Profile. Same-Profile spaces share storage.
> Profile deletion is total for Profile-derived local records. A Steward can
> propose but cannot create spaces or rules.

## Contract links

- [state contract](state-contract.md)
- [13 — Project activation and Browser Context](13-project-activation-and-browser-context.md)
- [24 — Saved route rules](24-saved-route-rules.md)
- [41 — Profile groups and space resume](41-profile-groups-and-resume.md)
- [43 — Per-Profile isolation](43-per-profile-isolation.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
