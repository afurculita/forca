# Dunton for Chrome — Design Priority

Design the Thread flow first — it is the launch bundle's selling point per
[ADR-0024](../../decisions/ADR-0024-central-project-threads.md) — then the
continuity-loop pages it leans on. Use each page brief with
[`_design-context.md`](_design-context.md) and the
[state contract](state-contract.md).

## Design first

1. [06 — Project Threads](06-project-threads.md) +
   [06a — The Thread flow](06a-thread-flow.md) — the central surface: sigil
   grammar, click budgets, inline tier ceremony, ⚑ remembered indicator,
   grant-card lifecycle. The component grammar every other page reuses.
2. [10 — HUD layouts](10-hud-layouts.md) — the floating mount of the Thread,
   durable-context boundaries, focus, teardown, and responsive geometry.
   Compare [10b — proposed workbench variant](10b-hud-project-workbench.md)
   when choosing compact versus full-workbench density; it does not add scope.
3. [02 — Desktop install and pairing](02-desktop-install-and-pairing.md) —
   the trust/recovery register for local authority.
4. [03 — Project Home and window binding](03-project-home-and-window-binding.md)
   — Project list, empty state, creation, and the durable context choice.
5. [04 — Capture, Resource, and re-entry](04-capture-resource-and-reentry.md)
   — explicit capture, safety holds, receipt, and no-partial-write behavior.
6. [05 — Working Set restore](05-working-set-restore.md) — deliberate reopen,
   progress, partial failure, and re-entry success.
7. [11 — Project context control](11-context-pickers.md) — bind/rebind and
   context visibility without a picker maze.
8. [20 — Source tray](20-source-tray.md) +
   [22 — Run Grant](22-run-grant-and-egress-review.md) — Tier-2 selection and
   the grant card's three lifecycle states.
9. [40 — Errors and resilience](40-errors-resilience.md) — calm, local,
   recoverable failure behavior.
10. [41 — Global status family](41-global-status-family.md) — shared Runtime,
    storage, policy, and future-provider state anatomy.
11. [50 — Activity and audit history](50-activity-history.md) — receipts and
    decisions remain inspectable.
12. [51 — Settings and Runtime health](51-settings-health.md) — pairing,
    repair, capability, and diagnostic rows.

## Then — Project Knowledge and local Vault

1. [12 — Project Knowledge](12-project-knowledge.md) — one Project-scoped
   library/search and review surface; direct saves stay explicit while
   indexing, source linking, and duplicate candidates reduce clerical work.
2. [15 — Open Project Vault](15-open-project-vault.md) — **specified future**
   Runtime/Desktop local external-editor handoff and reviewable reconciliation.
   It is not a Chrome filesystem feature, cloud mirror, import path, or sync
   peer.

## Phase 4 — portability and connected destinations

1. [14 — Project export and sync destinations](14-project-export-and-sync-destinations.md) — later Runtime-owned portable export, destination projection/import, fidelity, receipt, drift, and repair. Notion is an adapter, never an extension-owned source of truth.

## Phase 7 — Scoped Knowledge Domains

1. [13 — Scoped Knowledge Domains](13-scoped-knowledge-domains.md) — later
   collaboration expression only after entitlement, publication, withdrawal,
   and portable-format work exists. It keeps Organization/Team sources
   labelled and selected, rather than turning them into extension-owned global
   context.

## Phase 3 — design after the continuity grammar holds

1. [20 — Source tray](20-source-tray.md)
2. [21 — Capture preview and sensitive guards](21-payload-inspector-guards.md)
3. [22 — Run Grant and egress review](22-run-grant-and-egress-review.md)
4. [30 — Sweep in progress](30-sweep-flow.md)
5. [31 — Draft review](31-draft-review.md)
6. [32 — Confirm and save](32-confirm-save.md)
7. [36 — Project review page](36-project-review-page.md)

## Deferred and historical briefs

Do not use a deferred or historical page as a design source for an active
feature. They preserve questions and research only. The sitemap index lists
their successor or future phase.
