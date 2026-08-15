# Dunton for Chrome — Cross-Cutting Design Questions

These are design explorations, not product-policy decisions. Each variation
must preserve the authority and recovery rules in the relevant page brief.

**Every challenge below is a live tweak axis.** Each becomes a named axis in the
Tweaks panel of the single unified prototype at the top of the canvas, with its
options (A/B/C) as selectable values — so a choice is made by flipping and
watching every affected page re-render together, not by comparing remembered
frames. [_unified-prototype.md](_unified-prototype.md) is the axis registry: it
holds each challenge's scope (`global` re-renders everything, `page-local` only
its listed pages), current default, status, page coverage, and the combination
checks. This file owns the *ideas*; the registry owns the *mechanism*.

## C1 — HUD geometry

**A. Docked overlay** keeps Project context near the browser edge.
**B. Floating panel** protects page width for reading.
**C. Narrow drawer** keeps controls reachable on constrained viewports.

Compare in [10 — HUD layouts](10-hud-layouts.md) and the proposed
[10b — Project workbench](10b-hud-project-workbench.md). Geometry may change
density, but never the data source, typed actions, keyboard model, close
behavior, or no-injection-until-invoked rule.

## C2 — Project context selection

**A. Anchored picker** opens from the visible Project name.
**B. Compact panel takeover** gives room for Project creation and filtering.
**C. Keyboard-first chooser** accelerates a large Project list.

Compare in [03 — Project Home](03-project-home-and-window-binding.md) and
[11 — Project context control](11-context-pickers.md). A choice never silently
rebinds a window.

## C3 — Capture feedback

**A. Inline receipt** keeps the page context visible.
**B. Side-panel handoff** favors durable Project inspection.
**C. HUD summary with an explicit “Open Project” route** stays compact.

Compare in [04 — Capture](04-capture-resource-and-reentry.md). All variants
must distinguish captured Resource from live tab and preserve a failed request
without a partial write.

## C4 — Working Set restore

**A. Checklisted Resources** favors precise selection.
**B. Compact grouped summary** favors fast routine restoration.
**C. Full Project view** favors larger or partial restores.

Compare in [05 — Working Set restore](05-working-set-restore.md). Every
variant needs restore target, pop-up/tab failure detail, retry, and cancel.

## C5 — Pairing recovery depth

**A. Guided Desktop checklist** supports consumer onboarding.
**B. Inline health row with repair route** supports a mostly-working setup.
**C. Diagnostic detail drawer** supports version or registration failures.

Compare in [02 — Desktop install and pairing](02-desktop-install-and-pairing.md)
and [51 — Settings and Runtime health](51-settings-health.md). No variant may
ask for secrets in the extension or imply a silent extension install.

## C6 — Run Grant review

**A. Compact scope card** is efficient for small source sets.
**B. Source-first review** centers evidence and redaction.
**C. Full-panel preflight** makes provider, budget, and expiry most explicit.

Compare in [22 — Run Grant and egress review](22-run-grant-and-egress-review.md).
Approval cannot broaden scope; denial and expiry remain first-class states.

## C7 — Cited draft review

**A. Answer-first** leads with the synthesis.
**B. Claims-first** leads with evidence.
**C. Provenance rail** keeps answer and source relationships visible together.

Compare in [31 — Draft review](31-draft-review.md) and
[36 — Project review page](36-project-review-page.md). Unsupported claims are
always visible and an invalid result never exposes save.

## C8 — Confirmation ergonomics

**A. Inline confirmation** preserves flow.
**B. Focused modal** makes a consequential local write unmistakable.
**C. Full-page review** supports large drafts without truncation.

Compare in [32 — Confirm and save](32-confirm-save.md). Declining preserves the
draft; failure never background-retries a save.

## C9 — Status density

**A. Local inline state** places recovery exactly where work stopped.
**B. Shared compact status bar** supports broad Runtime health visibility.
**C. Settings-only diagnostics** keeps routine UI quiet but may hide recovery.

Compare in [40 — Errors and resilience](40-errors-resilience.md),
[41 — Global status family](41-global-status-family.md), and
[51 — Settings and Runtime health](51-settings-health.md).

## C10 — Context-rich HUD density

**A. Summary-first dock** leads with Project name, objective, and one next
action; it minimizes page coverage.

**B. Expandable workbench** exposes Project objective, Resource/Working Set
counts, re-entry facts, local receipt, and an explicit action rail together.

**C. Drawer sections** keeps the same facts in progressive disclosure on a
narrow viewport.

Compare in [10 — HUD layouts](10-hud-layouts.md) and
[10b — Project workbench](10b-hud-project-workbench.md). Every option shows
the same durable Project facts, keeps capture separately explicit, reads no
live page/browser history/bookmarks automatically, and shows no provider or
Run control before Phase 3.
