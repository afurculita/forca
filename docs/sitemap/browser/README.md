---
surface: browser
status: proposed
---

# Dunton Browser sitemap

The interaction-state map for **Dunton Browser**, the first-party Chromium
host. It describes a browser that makes the correct Project context the
ordinary way to browse without confusing that context with an identity: the
browser owns navigation, Profiles, and permissions; the Runtime owns durable
Project writes; and every navigation resolves a visible route before it
happens.

The platform contract is [ADR-0002](../../decisions/ADR-0002-one-brand-two-surfaces.md)
and [architecture/07](../../architecture/07-browser-first-platform.md). The
identity and routing model is
[product/09](../../product/09-browser-contexts-and-routing.md) and
[ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md).
The host-neutral contract for its central Project surface is
[Project workbench copilot](../../product/11-project-workbench.md).
The provisional-link model is the
[Glance charter](../../features/glance/README.md).

## Status — read this first

**Nothing in this folder authorizes implementation.** Dunton Browser sits
behind proof gates A–D in the
[implementation sequence](../../roadmap/00-implementation-sequence.md), and the
[STATUS ledger](../../STATUS.md) records the browser core as spec-only.

These pages have two present-tense jobs:

1. **Unblock the `BrowserHost` revision.** ADR-0012, the Glance charter, and
   the STATUS ledger all block on revising a drafted contract whose Browser
   Context shape predates ADR-0012. No document currently enumerates the states
   that revision must express. [13](13-project-activation-and-browser-context.md)
   and [state-contract.md](state-contract.md) do.
2. **Feed design exploration.** Each page carries a Claude Design prompt and
   names the cross-cutting challenges it materializes, so the canvas can
   produce several genuinely different answers per surface rather than one.

## Reading and implementation rule

Every page declares [state-contract.md](state-contract.md) and covers trigger,
visible content, allowed actions, identity and route, preserved data, durable
owner, recovery, and focus/accessibility. A design exploration may vary layout
and interaction mechanics; it may not vary the authority, identity,
storage-tier, or recovery behavior a page states.

Two invariants govern the whole folder:

- **A Project is never a Profile.** Not a storage partition, not a cookie
  container, not an identity. A Profile serves many Projects.
- **Browser core and the Runtime validate independently.** A screen showing one
  verdict where two checks occurred is incomplete.

## Page catalog

| Block | Pages | Phase | Purpose |
| --- | --- | --- | --- |
| Shell foundation | [00 — First run and import](00-first-run-and-import.md), [01 — Default browser handoff](01-default-browser-handoff.md), [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md), [03 — New Tab Project Home](03-new-tab-project-home.md), [04 — Ordinary browsing quality](04-ordinary-browsing-quality.md), [05 — Extension compatibility](05-extension-compatibility.md) | 5 | The frame, and the proof that ordinary browsing is ordinary. |
| Project and Profile context | [10 — Project switcher](10-project-switcher.md), [11 — Profile switcher](11-profile-switcher.md), [12 — Create a Profile](12-create-profile.md), [13 — Project activation and Browser Context](13-project-activation-and-browser-context.md), [14 — Working Set restore](14-working-set-restore.md), [15 — Splits and layout](15-splits-and-layout.md) | 5 · seq 1 | Activate a Project into the right container under the right identity. |
| Routing | [20 — RoutePlan resolution](20-routeplan-resolution.md), [21 — Route conflict prompt](21-route-conflict-prompt.md), [22 — External link handoff](22-external-link-handoff.md), [23 — Cross-Profile announcement and undo](23-cross-profile-announcement-and-undo.md), [24 — Saved route rules](24-saved-route-rules.md) | 5 · seq 2 | Resolve every navigation before it happens, visibly. |
| Glance | [30 — Window Glance](30-window-glance.md), [31 — Inline Glance](31-inline-glance.md), [32 — Promotion](32-glance-promotion.md), [33 — Close safeguards](33-glance-close-safeguards.md), [34 — Archive](34-glance-archive.md), [35 — Duplicates and overflow](35-glance-duplicates-and-overflow.md) | 5 · seq 2 | Inspect a provisional link without losing work or creating durable state. |
| Identity management | [40 — Profile Binding manager](40-profile-binding-manager.md), [41 — Profile groups and resume](41-profile-groups-and-resume.md), [42 — Profile import assistant](42-profile-import-assistant.md), [43 — Per-Profile isolation](43-per-profile-isolation.md) | 5 · seq 3 | Make bindings and isolation inspectable and correctable. |
| Runs and leases | [50 — Run Browser Context](50-run-browser-context.md), [51 — Browser lease grant](51-browser-lease-grant.md), [52 — Lease audit and revocation](52-lease-audit-and-revocation.md), [53 — Brokered browser actions](53-brokered-browser-actions.md) | 6 · seq 4 | Bound automation with a revocable, time-limited, auditable lease. |
| Project-aware data | [60 — Project-aware history](60-project-aware-history.md), [61 — Project-aware downloads](61-project-aware-downloads.md) | 6 | Attribution without surveillance. |
| Site Lenses | [70 — Native Lens Views](70-native-lens-views.md) | 3A, rendered after 5 | The same Lens contract with the browser's layout capability. |

Supporting, non-canonical: [design context](_design-context.md),
[cross-cutting challenges](_challenges.md),
[Project workbench layout variants](_project-workbench-layout-variants.md),
[unified prototype](_unified-prototype.md),
[design priority](_claude-design-priority.md),
[canvas run guide](_canvas-run-guide.md).

## One unified prototype

All 34 pages go into **one** Claude Design prototype, pinned at the top of the
canvas, with every variant from `_challenges.md` exposed as a live **tweak axis**
rather than a separate frame. Rounds fold into that build; they never fork a
second one. [_unified-prototype.md](_unified-prototype.md) is the assembly
contract — axis registry with scopes and defaults, page coverage table, fold-in
rule, and the combination checks that catch options which are individually fine
but jointly incoherent.

## State coverage matrix

| State family | States covered | Pages |
| --- | --- | --- |
| Shell and ordinary browsing | first paint; navigation; pop-up; download; permission prompt; error page; session restore; narrow reflow; Runtime degraded | 00, 02, 04, 05 |
| Identity | active Profile; Profile change announced; cross-Profile undo; Profile created; groups; resume; deletion; broken binding | 02, 11, 12, 23, 40, 41 |
| Project context | no Project; list; selected; activated; restored View; created View; unbound inheritance; missing or archived | 03, 10, 13, 14 |
| Browser Context | profile-backed; disposable; restricted; created; destroyed; unavailable | 13, 50 |
| Route | resolving; resolved silent; resolved explained; suggested; conflict; asked; remembered; undone; deferred to Glance/Scratch | 20, 21, 22, 23, 24 |
| Provisional | window glance; inline glance; promoted; state-loss warning; close safeguards; archived; restored; duplicate; overflow eviction | 30–35 |
| Isolation | per-Profile storage, permissions, extensions, downloads, history, cache, service workers, session restore | 05, 43, 60, 61 |
| Lease | requested; granted; narrowed; denied; active; expired; revoked; action log; refused action | 50, 51, 52, 53 |
| Lens | unavailable; authorized; rendering; anchored; split; reverted; captured | 70 |
| Accessibility and responsive | initial and return focus; keyboard order; Escape and cancel; announcements; modal handling; reduced motion; narrow reflow | state contract and every page |

## Challenge coverage

Which cross-cutting design questions each page materializes. See
[_challenges.md](_challenges.md) for the options and
[_canvas-run-guide.md](_canvas-run-guide.md) for the round order.

| Challenge | Primary pages |
| --- | --- |
| B1 shell geometry | 02, 04 |
| B2 identity indicator | 02, 10, 11 |
| B3 command surface | 02, 10 |
| B4 switcher form | 10, 03 |
| B5 route rationale | 20, 23 |
| B6 conflict ergonomics | 21 |
| B7 window glance geometry | 30, 22 |
| B8 inline glance | 31 |
| B9 promotion affordance | 32 |
| B10 lease visibility | 51, 52, 02 |
| B11 split controls | 15, 70 |
| B12 lens register | 70 |
| B13 settings density | 43, 41, 05 |
| B14 onboarding register | 00, 42, 01 |
| B15 theme and Profile expression | every round, via the Tweaks panel |

## Boundary with the extension sitemap

[extension/](../extension/) is Dunton for Chrome. Its design context forbids
drawing browser chrome; this one owns it. Its state contract begins at an
explicit user action; this one begins before navigation. Do not use a page brief
from one folder as a design source for the other, and do not port a capability
across: Dunton for Chrome may remember a Project per window and propose a route,
but native pre-navigation routing, Profile isolation, Profile import,
default-browser handling, and native Window Glance are **Browser-only**.
