---
title: Dunton — Ephemeral Browsing
type: charter
app: dunton
feature: ephemeral-browsing
delivery_status: proposed
date: 2026-08-20
surface: browser
roadmap_phase: 5
depends_on: [helium-browser-foundation]
owns_adr: []
requires_adr: [ADR-0012]
tags: [charter, browser, privacy, profiles, ephemeral, projects]
---

<!-- markdownlint-disable MD025 -->
# Ephemeral Browsing
<!-- markdownlint-enable MD025 -->

## Outcome

Once Dunton Browser owns normal tab, Window, Profile, and RoutePlan behavior,
every Project offers two kinds of ephemeral browsing, and handing the device
to another person is one safe action.

- A **Private window** derives from one named space's backing Profile with
  engine off-the-record semantics: fresh cookie jar, never starts signed in,
  saved passwords offerable on explicit use, nothing written back to
  history, suggestions, or bookmarks.
- A **Guest window** is a blank identity with no Profile: shares nothing,
  keeps no browser session state after close.
- A **handoff Guest** (Hand this device to someone) is an unassociated Guest
  session with a defined ending: neutral backdrop, owner windows
  unreachable, **End guest session**, and a visible erasure confirmation.

Project-launched ephemeral windows carry the Project's `projectId` as an
organizational association only. Ephemeral contexts are never named spaces,
defaults, resume targets, or archive-restore targets, and session restore
never revives one.

The normative contract is
[product/09 § Ephemeral browsing](../../product/09-browser-contexts-and-routing.md#ephemeral-browsing-private-and-guest-windows)
with the ADR-0012 Amendment (2026-08-20);
[RFC-0007](../../rfcs/RFC-0007-project-scoped-ephemeral-browsing.md) is the
review history, decision rationale, and gate record.

## Naming

User-facing names are **Private** and **Guest** — never "Incognito"
(Google's brand word). Contract vocabulary stays `off-the-record` /
`disposable`. The handoff affordance is **Hand this device to someone**;
its window is labelled plainly **Guest**.

## Why and constraints

Jobs: see a page as a stranger (Guest); research a sensitive tangent for a
Project without polluting the backing Profile (Private); hand the device
over safely (handoff Guest); give Runs an obvious clean-room wording over
the existing disposable/restricted contracts.

Boundaries that bind every part of this charter:

- The human-window rule is extended, not broken: a human Window binds for
  its lifetime to one named space **or** one declared ephemeral context.
  The Window-to-Context binding and no-adoption invariants are unchanged.
- Cardinality is defined: one off-the-record context per backing Profile
  (shared by its Private windows, destroyed at last close, disclosed as
  "one private session per Profile"); one fresh disposable context per
  Guest action (RFC-0008 preview coalescing is the one scoped exception).
- Ephemeral existence, count, and content are Browser-Core-local — never
  DPPS fields, Project metadata, Runtime inputs, model context, exports, or
  sync state — and grant no agent authority.
- Honest claims only: "no browser session state is retained." Downloads on
  disk, clipboard, printing, external-app launches, server-side records,
  and extension spanning storage outlive the context, and the product says
  so. No anonymity, fingerprint, or network claims.
- A Private window from a Protected Profile requires unlock and quiesces on
  every re-lock (RFC-0004 composition).

## In scope

- The seven host proofs of RFC-0007 § Delivery gates, as the charter's
  first work: concurrent ephemeral windows (and whether the host supports
  multiple off-the-record contexts per Profile), no-space Project launch,
  crash/restart orphan cleanup, re-lock quiescence, external-effects
  posture (downloads, extensions, permissions, protocols), capture and
  handoff containment, and resource limits.
- The typed-seam change: the ADR-0012 discriminated `BrowserContextSummary`
  plus an explicit human-ephemeral eligibility predicate in
  `packages/browser-contracts`.
- Entry affordances inside the unified "Open in…" system: per-space **New
  private window** (Guest deliberately absent per-space), Project-level
  Private and Guest, in-Window **Reopen this tab in Private / in Guest**,
  link context menu, routing-ask option, and the browser-level handoff
  action. Every choice point pairs the kinds with a one-line capability
  hint; launchers render ephemeral actions as one group.
- Identity legibility: honest labels (**Private — Contoso (Work Profile)**,
  **Guest — Contoso**, **Guest**), a distinct visual identity per kind
  (frame treatment, designed in Claude Design), and the shared-session
  disclosure when Private windows from different Projects share a Profile.
- Lifecycle behavior: multi-tab close confirmation, no restore ever,
  orphaned-storage destruction before UI on start.
- Explicit capture-to-Thread from Project-associated ephemeral windows with
  kind-named provenance (ADR-0024); no capture from the handoff Guest; no
  persistent Bookmarks or sidecars from ephemeral activity (ADR-0025).

## Explicit non-goals

- A resumable "ephemeral space" primitive, named ephemeral contexts, or any
  session-restore path for ephemeral state.
- A per-space "allow ephemeral browsing" policy gate (deferred to a
  managed/enterprise decision).
- Anti-detection, identity masking, fingerprint spoofing, or anonymity.
- Mounting Personas into Private windows
  ([RFC-0009](../../rfcs/RFC-0009-profile-local-personas.md) v1
  posture).
- Any Dunton for Chrome implementation.

## Interaction contract

| Situation | Default | Safe result |
| --- | --- | --- |
| Person opens Private from a space row or Project action | New Private window on that space's Profile (Project-level resolves like Project resume; asks when ambiguous) | Labelled window; one private session per Profile, disclosed when shared across Projects. |
| Person opens Guest from a Project action or link menu | Fresh disposable context, Project-associated | Blank identity; capture stays available and explicit. |
| Person hands the device over | Handoff Guest over a neutral backdrop | No Project surface reachable; End guest session returns to a neutral surface and confirms erasure. |
| Private opened from a protected space | Unlock required first | Re-lock quiesces Private windows with the Profile. |
| Ephemeral window closed with several tabs | One confirmation naming the stakes | No restore exists; single-tab closes are silent. |
| Crash or forced shutdown | Nothing revives | Orphaned ephemeral storage destroyed before any UI. |

## Acceptance criteria

- No ephemeral context ever appears as a named space, default, resume
  target, or archive-restore target, on any surface, including after crash.
- Every entry point shows the capability hint; every window shows kind (and
  Profile, for Private) in label and visual identity; no UI implies a Guest
  carries sign-ins or a Private window persists anything.
- The shared-Private-session disclosure appears whenever two Projects'
  Private windows share a Profile.
- Capture receipts from ephemeral windows name the context kind; the
  handoff Guest offers no capture path and reaches no Project surface.
- History, suggestions, autocomplete, and Profile Library never ingest
  ephemeral activity; downloads state their persistence at download time.
- Re-lock during Private browsing renders no protected content before
  re-authentication.

## Verification and handoff

Run the RFC-0007 § Delivery gates as automated host tests plus manual
checks; add comprehension research distinguishing Private, Guest, handoff,
Protected Profiles, and RFC-0008 guest previews. Measure: wrong-kind
open rate, capture-from-ephemeral comprehension, handoff end-of-session
confirmation visibility, and orphan-cleanup correctness. Collect no page
bodies, URLs, or session content.

## Contract links

- [product/09 § Ephemeral browsing: Private and Guest windows](../../product/09-browser-contexts-and-routing.md#ephemeral-browsing-private-and-guest-windows)
- [ADR-0012 Amendment (2026-08-20)](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [RFC-0007: Project-Scoped Ephemeral Browsing](../../rfcs/RFC-0007-project-scoped-ephemeral-browsing.md)
- [RFC-0008: Guest-First Safe Link Preview](../../rfcs/RFC-0008-guest-first-safe-link-preview.md) — builds on this charter's Guest window
- [Browser state contract](../../sitemap/browser/state-contract.md)
- [ADR-0024: Central Project Threads](../../decisions/ADR-0024-central-project-threads.md)
- [ADR-0025: Profile Bookmarks and Library](../../decisions/ADR-0025-profile-bookmarks-and-library.md)
