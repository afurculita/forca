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

## Highest present value — the contract-proof set

These eight enumerate the states the drafted `BrowserHost` contract must prove
against a real host. ADR-0012's corrected Browser Context shape is now in the
type seam; routing, isolation, and browser lifecycle proof remain blocked, so
this set has present value independent of the gates.

1. [state contract](state-contract.md) — the field set, storage tiers, and the
   pre-navigation transition rule.
2. [13 — Project activation and Browser Context](13-project-activation-and-browser-context.md)
   — prove the corrected `BrowserContextKind` and explicit Project association.
3. [20 — RoutePlan resolution](20-routeplan-resolution.md) — the seven-tier
   resolver and its visible rationale.
4. [21 — Route conflict prompt](21-route-conflict-prompt.md) — the one place
   identity may change by asking.
5. [22 — External link handoff](22-external-link-handoff.md) — OS, protocol,
   and cross-application intake.
6. [30 — Window Glance](30-window-glance.md) — the first Glance presentation.
7. [32 — Glance promotion](32-glance-promotion.md) — live-page state
   preservation, the hardest host requirement in the folder.
8. [40 — Space routing and Profile management](40-profile-binding-manager.md) — the durable
   policy object every route reads.

## Phase 5 — ordinary browser quality

Design the boring browser before the clever one. If tabs, downloads, and
permissions do not feel ordinary, no routing model will rescue the product.

1. [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md)
2. [07 — Knowledge-aware command box](07-knowledge-aware-command-box.md)
3. [04 — Ordinary browsing quality](04-ordinary-browsing-quality.md)
4. [03 — New Tab Project Home](03-new-tab-project-home.md)
5. [10 — Project switcher](10-project-switcher.md)
6. [11 — Browsing spaces and Profile management](11-browsing-spaces-and-profile-management.md)
7. [12 — Create a Profile](12-create-profile.md)
8. [14 — Working Set restore](14-working-set-restore.md)
9. [15 — Splits and layout](15-splits-and-layout.md)
10. [05 — Extension compatibility](05-extension-compatibility.md)
11. [06 — LLM conversation tabs](06-llm-conversation-tabs.md)
12. [16 — Project Knowledge](16-project-knowledge.md)
13. [17 — Central Project workbench](17-project-workbench-copilot.md)
14. [19 — Provider Project binding](19-provider-project-binding.md)

## Phase 4 — portability and connected destinations

Design only after the Project ownership, export package, Connection/Binding,
approval, and receipt vocabulary is stable.

1. [25 — Project export and sync destinations](25-project-export-and-sync-destinations.md) — lossless export, explicit destination projection/import, fidelity, drift, and recovery; Notion is one adapter, not a source of truth.

## Phase 2 — local Project Vault (specified future)

Design only after the Runtime/Desktop local-file, revision, field-ownership,
and Change Set vocabulary is stable. The Vault is the canonical Project
folder, with an explicitly attached managed content root for watching—not a
cloud connector, staged workspace, or shortcut around Project review.

1. [26 — Open Project Vault](26-open-project-vault.md) — open/reveal one
   selected Project's canonical folder, observe only its attached managed root,
   and reconcile bounded external edits. A clean known file-owned note or
   declared low-risk Markdown Artifact body can produce a direct Runtime
   receipt; semantic/protected,
   concurrent, move, delete, and invalid cases use review, conflict, or
   recovery. It remains distinct from export, mirror, import, and a
   DPPS-aware sync peer.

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

## Browser-native shared Run workspace

Design only after the shared Run, review, receipt, and consent vocabulary is
stable. This preserves browser-native parity without implying that a normal Run
has a human Browser Context or lease.

1. [17d — Extension-parity Run workspace and review](17d-native-run-workspace-and-review.md)
2. [17e — Extension-parity Project health, activity, and recovery](17e-project-health-activity-and-recovery.md)

## Phase 7 — Scoped Knowledge Domains

Design only after the collaboration-format, membership/entitlement,
publication/revocation, and audit vocabulary is stable. This is neither an
early browser feature nor a generic enterprise-admin surface.

1. [18 — Scoped Knowledge Domains](18-scoped-knowledge-domains.md) — labelled
   Organization/Team sources, exact-version selection, and reviewable
   Project-release publication without inherited model context.

## Later — Project-aware data and native Lenses

1. [60 — Project-aware history](60-project-aware-history.md)
2. [61 — Project-aware downloads](61-project-aware-downloads.md)
3. [70 — Native Lens Views](70-native-lens-views.md)

## Do not

Do not use an extension page brief as a **visual/chrome** design source for a
browser page, or the reverse. The two `_design-context.md` files give opposite
instructions about browser chrome, and the two state contracts sit on opposite
sides of the navigation boundary. Shared Project workflows remain a semantic
source for page 17 and its supporting contracts: reuse the Runtime/Run
behavior, not the MV3 shell.
