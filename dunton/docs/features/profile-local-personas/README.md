---
title: Dunton — Profile-local Personas
type: charter
app: dunton
feature: profile-local-personas
delivery_status: proposed
date: 2026-08-20
surface: browser
roadmap_phase: 5
depends_on: [helium-browser-foundation]
owns_adr: []
requires_adr: [ADR-0012]
tags: [charter, browser, identity, profiles, personas, sessions]
---

<!-- markdownlint-disable MD025 -->
# Profile-local Personas
<!-- markdownlint-enable MD025 -->

## Outcome

Once Dunton Browser owns normal tab, Window, Profile, and RoutePlan
behavior, one Profile can be signed into the same site as several accounts
at once, and comparing them side by side is one action.

- A **Persona** is a Profile-owned site-session identity: isolated cookies
  and origin-bound site storage with a name, icon, and color, while the
  Profile's history, bookmarks, passwords, extensions, settings, and
  network identity stay shared.
- Tabs carry `personaId | null`; `null` is the **Default session**,
  presented as **Default — {Profile name}**. Mixed-Persona tabs and splits
  are legal in one Window; the named space and immutable `contextId` are
  untouched.
- The **as** grammar — New tab as…, Open link as…, Duplicate as…, Reopen
  as…, Compare as… — is the only way Persona identity changes: always a
  fresh open, never a silent rebind.
- A **Cast** launches an ordered Persona group on one launch-time URL as a
  comparison layout; it stores no web state.

The normative contract is
[product/09 § Profile-local Personas](../../product/09-browser-contexts-and-routing.md#profile-local-personas-several-accounts-in-one-space)
with the ADR-0012 Amendment (2026-08-20: Profile-local Personas);
[RFC-0009](../../rfcs/RFC-0009-profile-local-personas.md) is the review
history, decision rationale, and gate record.

## Naming

The user-facing name is **Persona** — never "Container" (a mechanism word
the glossary already uses generically; Firefox and Zen own the feature
name) and never "profile" (a Persona is subordinate to one). The null
state is always **Default — {Profile name}**, so the default reads as the
Profile itself rather than as an absence.

## Why and constraints

Jobs: administer a tenant while viewing the customer experience; compare
owner, editor, viewer, and suspended states; operate several client
organizations in one SaaS product; reproduce a support issue without
leaving the operator account; demonstrate real-time multi-role flows.
Profiles are too heavy for these jobs; spaces deliberately do not isolate.

Boundaries that bind every part of this charter:

- **Profiles own Personas; spaces consume them; tabs carry them.** A
  Persona is never a Browser Context, named space, Project, Run identity,
  or DPPS record; a space stores non-owning presentation preferences only.
- Session selection composes **after** RoutePlan: explicit choice, else
  source-tab inheritance (unconditional for continuation flows — redirects,
  authentication pop-ups, every child tab), else a site preference for
  newly initiated navigations only, else the space default, else the
  Default session. It never selects a space or Profile; an ineligible pair
  asks rather than substitutes.
- Sessions never cross Profiles — no cookie, token, storage, credential,
  or login-state copy, including the later metadata-only Promote to
  Profile.
- Honest claims only: **separate website sessions**. No tracking,
  anonymity, or fingerprint claim before the RFC's staged proof publishes;
  no activity-shaped default set — the registry starts empty and creation
  templates suggest job-shaped names only.
- The registry and stores are Browser-Core-local and grant no Steward,
  Worker, Runtime, extension, or integration authority; agent use would
  require a later exact-target lease contract. Guest has no Personas; v1
  mounts none into Private windows.

## In scope

- The eight proofs of RFC-0009 § Delivery gates, as the charter's first
  work: the Chromium host proof (persistent per-tab session stores without
  a hidden Profile per Persona), hostile-site storage-isolation
  conformance with a published shared/isolated matrix, MV3 extension
  compatibility, mental-model research (including Firefox/Zen switchers),
  wrong-account safety, lifecycle and loss, performance limits at 4/12/30
  Personas, and the contract review — including the extension-compatibility
  page and Profile-deletion preflight amendments that land with it.
- Phase 1: Profile-local registry CRUD plus inline **New Persona…** in
  every "as" picker; the "as" actions; badge and address-bar identity with
  focus-follows-identity and the badge-hover "why this Persona?" source
  explanation.
- Phase 2: Persona-aware Split View, Compare as… and Casts (Add a role…,
  Swap panes), notification attribution in the originating Persona, and
  safe fresh-load semantics.
- Phase 3: site-to-persona preferences for new visits, space presentation
  references (pin, order, hide, default, ask-every-time), the
  group-tabs-by-Persona lens with the derived-membership drag rule, the
  one-time mental-model nudge, and full route explanations.
- The typed-seam change: `PersonaSummary`, the per-tab `personaId`
  selector, and `BrowserSessionSelection` on the resolved RoutePlan —
  landing only on top of the already-accepted ADR-0012 discriminated
  contract in `packages/browser-contracts`.

## Explicit non-goals

- Anti-detection, fingerprint spoofing, proxy rotation, IP separation,
  anonymity, or service-policy evasion.
- Per-Persona extensions, bookmarks, history, settings, or password
  stores — that job is a Profile.
- Session copy, export, sync, or migration of any kind; pre-created
  activity-shaped Personas (Banking, Shopping).
- Automatic account or role inference from page content; automatic
  mirroring of consequential actions across accounts.
- Any Dunton for Chrome implementation (RFC-0009 Option G stands
  rejected).
- Phase 4 items — metadata-only templates or sync, Promote to Profile,
  synchronized navigation experiments, exact-Persona Run leases,
  per-Persona proxy research, enterprise policy — are recorded, not
  implied.

## Interaction contract

| Situation | Default | Safe result |
| --- | --- | --- |
| Person opens a link "as Customer A" | Fresh open in the resolved space with that Persona | Space, Profile, and routing unchanged; badge and address-bar chip name the Persona. |
| Continuation flow (redirect, auth pop-up, `_blank` child) | Inherits the source tab's Persona unconditionally | Site preferences never break an in-flight Persona flow. |
| Newly initiated navigation with a saved site preference | Preferred Persona for that origin | An explicit "as" choice always overrides; loaded tabs never change. |
| Compare as… or Cast launch | One URL opens in each selected Persona as panes of one split in one space | Focus follows identity; every pane badge is persistent; consequential actions are never mirrored. |
| Sensitive origin under a non-preferred Persona | Confirmation before input (static local origin list, user-editable) | Wrong-account actions are caught before submit. |
| Persona deleted | Preflight names tabs, preferences, and Casts; the isolated store is destroyed | Siblings and the Default session are untouched; pages reopen in Default only after a fresh-load warning. |
| Profile locked or deleted | Personas quiesce or are destroyed with the Profile | No independently protected Persona and no orphan survives. |

## Acceptance criteria

- The published conformance matrix shows required isolation — cookies, DOM
  storage, IndexedDB, Cache Storage, service workers, shared workers,
  BroadcastChannel, Web Locks — with zero required-state leaks; shipment
  is blocked otherwise.
- The active Persona is legible before input in every presentation —
  splits, compact mode, full screen, notifications, permission prompts,
  grouped tab lists — by text and icon, never color alone.
- No surface implies Personas isolate history, extensions, passwords, or
  network identity; product copy says **separate website sessions** only,
  and claim escalation follows the RFC's staged proof.
- Wrong-account measures from the RFC (caught-before-submit and
  after-submit rates, shared-state comprehension) pass their research gate.
- No Persona state enters DPPS, Runtime input, model context, telemetry
  (no names, origins, or Project-plus-Persona combinations), or Dunton for
  Chrome.

## Verification and handoff

Run the RFC-0009 § Delivery gates as automated host tests plus manual
checks and research; publish the shared/isolated matrix (tracking-claim
staging keys off that publication). Measure: time to first Persona,
comparison task time, avoided log-out/log-in cycles, wrong-account rate,
session-restore correctness, and per-Persona resource cost at 4/12/30.
Collect no page bodies, URLs, account identifiers, or Persona names.

## Contract links

- [product/09 § Profile-local Personas](../../product/09-browser-contexts-and-routing.md#profile-local-personas-several-accounts-in-one-space)
- [ADR-0012 Amendment (2026-08-20)](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [RFC-0009: Profile-local Personas](../../rfcs/RFC-0009-profile-local-personas.md)
- [RFC-0006: Dunton Bangs](../../rfcs/RFC-0006-dunton-bangs.md) — reserved `!as` session modifier
- [RFC-0007: Project-Scoped Ephemeral Browsing](../../rfcs/RFC-0007-project-scoped-ephemeral-browsing.md) — Guest/Private posture Personas compose with
- [Browser state contract](../../sitemap/browser/state-contract.md)
