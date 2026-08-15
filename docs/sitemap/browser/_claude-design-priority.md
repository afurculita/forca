# Dunton Browser — Design Priority

## What this file is

The **engineering** priority order. For the **design exploration** order — which
challenges each canvas round materializes and how many variations to ask for —
use [_canvas-run-guide.md](_canvas-run-guide.md); that is the operative sequence
for Claude Design work. Every round folds into the single unified prototype
defined by [_unified-prototype.md](_unified-prototype.md), where each challenge is
a live tweak axis rather than a set of loose frames.

Founder decision (2026-08-15): the browser surface is explored **broadly and
early**. Every page here gets multiple Claude Design variations so the picks can
be made from real alternatives, and the survivors made configurable where the
choice is taste rather than safety. Exploration is not gated.

**Implementation** still is. Dunton Browser sits behind proof gates A–D in the
[implementation sequence](../../roadmap/00-implementation-sequence.md), and
nothing in this folder authorizes a Chromium distribution or a browser build.
Design exploration ahead of that gate is deliberate: the gates are about
committing engineering, not about withholding design thinking.

## Highest present value — the contract-revision set

These eight enumerate the states the revised `BrowserHost` contract must be
able to express. ADR-0012, the Glance charter, and the STATUS ledger all block
on that revision, so this set has present value independent of the gates.

1. [state contract](state-contract.md) — the field set, storage tiers, and the
   pre-navigation transition rule.
2. [13 — Project activation and Browser Context](13-project-activation-and-browser-context.md)
   — the `BrowserContextKind` shape ADR-0012 requires be revised.
3. [20 — RoutePlan resolution](20-routeplan-resolution.md) — the seven-tier
   resolver and its visible rationale.
4. [21 — Route conflict prompt](21-route-conflict-prompt.md) — the one place
   identity may change by asking.
5. [22 — External link handoff](22-external-link-handoff.md) — OS, protocol,
   and cross-application intake.
6. [30 — Window Glance](30-window-glance.md) — the first Glance presentation.
7. [32 — Glance promotion](32-glance-promotion.md) — live-page state
   preservation, the hardest host requirement in the folder.
8. [40 — Profile Binding manager](40-profile-binding-manager.md) — the durable
   policy object every route reads.

## Phase 5 — ordinary browser quality

Design the boring browser before the clever one. If tabs, downloads, and
permissions do not feel ordinary, no routing model will rescue the product.

1. [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md)
2. [04 — Ordinary browsing quality](04-ordinary-browsing-quality.md)
3. [03 — New Tab Project Home](03-new-tab-project-home.md)
4. [10 — Project switcher](10-project-switcher.md)
5. [11 — Profile switcher](11-profile-switcher.md)
6. [12 — Create a Profile](12-create-profile.md)
7. [14 — Working Set restore](14-working-set-restore.md)
8. [15 — Splits and layout](15-splits-and-layout.md)
9. [05 — Extension compatibility](05-extension-compatibility.md)

## Phase 5 — routing and provisional links

1. [23 — Cross-Profile announcement and undo](23-cross-profile-announcement-and-undo.md)
2. [24 — Saved route rules](24-saved-route-rules.md)
3. [31 — Inline Glance](31-inline-glance.md)
4. [33 — Glance close safeguards](33-glance-close-safeguards.md)
5. [34 — Glance Archive](34-glance-archive.md)
6. [35 — Duplicates and overflow](35-glance-duplicates-and-overflow.md)

## Phase 5 — identity management and onboarding

1. [41 — Profile groups and resume](41-profile-groups-and-resume.md)
2. [43 — Per-Profile isolation](43-per-profile-isolation.md)
3. [42 — Profile import assistant](42-profile-import-assistant.md)
4. [00 — First run and import](00-first-run-and-import.md)
5. [01 — Default browser handoff](01-default-browser-handoff.md)

## Phase 6 — leases and bounded automation

Design only after Change Sets, receipts, and the lease vocabulary are stable.

1. [51 — Browser lease grant](51-browser-lease-grant.md)
2. [50 — Run Browser Context](50-run-browser-context.md)
3. [52 — Lease audit and revocation](52-lease-audit-and-revocation.md)
4. [53 — Brokered browser actions](53-brokered-browser-actions.md)

## Later — Project-aware data and native Lenses

1. [60 — Project-aware history](60-project-aware-history.md)
2. [61 — Project-aware downloads](61-project-aware-downloads.md)
3. [70 — Native Lens Views](70-native-lens-views.md)

## Do not

Do not use an extension page brief as a design source for a browser page, or
the reverse. The two `_design-context.md` files give opposite instructions
about browser chrome, and the two state contracts sit on opposite sides of the
navigation boundary.
