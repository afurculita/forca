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

**Ratified (board 1f).** The job stays in the context zone — it never
travels.

Compare in [10 — HUD layouts](10-hud-layouts.md) and the proposed
[10b — Project workbench](10b-hud-project-workbench.md). Geometry may change
density, but never the data source, typed actions, keyboard model, close
behavior, or no-injection-until-invoked rule.

## C2 — Project context selection

**A. Anchored picker** opens from the visible Project name.
**B. Compact panel takeover** gives room for Project creation and filtering.
**C. Keyboard-first chooser** accelerates a large Project list.

**Answered (board 9b).**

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

**Answered (board 10b).**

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

## C11 — Knowledge intake and review

**A. Inline keep confirmation** makes the exact source, note, or proposed
finding explicit at the moment a person saves it.

**B. Library-first side panel** gives Sources, Remembered entries, Outputs,
and Review a persistent Project-local destination.

**C. Review-first inbox** keeps direct intake compact and brings proposed
memories, contradictions, stale sources, and automation results together for
explicit acceptance.

**D. Command-first knowledge intent.** A compact Project input routes a
person's request to local **Find**, a typed **Change** preview, or an explicit
**Ask** handoff to the existing Run flow. It names Project/scope and direct-save
versus Review before an effect occurs; it never pretends to be Chrome's
omnibox or a native chat tab.

Compare in [12 — Project Knowledge](12-project-knowledge.md),
[10 — HUD layouts](10-hud-layouts.md), and
[36 — Project review page](36-project-review-page.md). Indexing and duplicate
candidates may be automatic after a direct save; no option may silently read a
page/history/Thread, accept a generated Memory, or send Project context to a
provider. The command-first option also may not invoke a model by typing or
turn a semantic edit into a direct Project write.

## C12 — Knowledge scope and release

Later Organization and Team knowledge must appear as governed references from
inside a bound Project, never as an inferred employer/account context or a
hidden payload for a future Run.

**A. Scope switch** — a compact control moves among **This Project**, **Team**,
**Organization**, and **All available** while each result names its owner and
version.

**B. Owner-labelled results** — the Library stays query-first, with a stable
owner/version/classification label on every shared result and a one-step route
to pin, explicitly capture, or select the exact version for a future Run.

**C. Publication review** — direct Library search remains quiet; **Share
learning with Team** opens a focused candidate review that shows selected
Project sources, audience, redactions, expiry, and required curator approval.

Compare in [12 — Project Knowledge](12-project-knowledge.md),
[13 — Scoped Knowledge Domains](13-scoped-knowledge-domains.md), and
[36 — Project review page](36-project-review-page.md). No option may infer
membership from a Profile/account, import a full Team/Organization library,
turn a result into Run context, auto-publish semantic knowledge, or overwrite
Project Memory/Decisions.

## C13 — Destination delivery review

An extension user needs to start an export or external mirror without believing
Chrome is silently syncing a whole Project to the current website/account. The
flow must make the selected scope, destination capability, fidelity, external
write approval, receipt, and recovery visible in a small temporary surface.

**A. Project-Home handoff.** A compact card begins with **Export Project**,
**Mirror to…**, or **Import from…**, then opens the Runtime plan only after
scope selection.

**B. Side-panel plan.** The side panel shows destination, frozen revision,
capability/fidelity counts, and approval in one focused flow; detailed
per-item receipts open on demand.

**C. Receipt/recovery-first.** Routine entry remains a compact command, while
the visible state is optimized for active delivery, drift, partial work, or a
lost target and routes to exact repair.

**Constraint:** no option may connect an account, transmit data, schedule a
mirror, import a remote edit, treat a document provider as a sync peer, hide an
omission/redaction, or delete Project work as a consequence of remote state.
Team/Organization read access is not permission to mirror shared knowledge.

Compare in [14 — Project export and sync destinations](14-project-export-and-sync-destinations.md),
[03 — Project Home](03-project-home-and-window-binding.md), and
[12 — Project Knowledge](12-project-knowledge.md).

## C14 — Open Vault and reconciliation clarity

A person should be able to open a Project in a familiar local editor and return
to an honest review of what changed, without mistaking this device-local action
for a Chrome sync, a cloud destination, a foreign import, or a compatible sync
peer.

**A. Local-editor handoff.** Project Home or Knowledge offers **Open Project
Vault** with a local-only label; the return state shows the Project base revision
and a compact changed/review count.

**B. Vault status card.** The temporary HUD or side panel gives a quiet
clean/open/needs-review status card and a single route to the Runtime-owned
reconciliation preview.

**C. Reconciliation-first review.** The extension leads with the base/current/
external change list and per-item dispositions, while the editor/reveal action
remains an explicit secondary local action.

**Constraint:** the extension never obtains a raw filesystem handle, owns a
second Project copy, scans arbitrary folders, opens a provider/model path, or
commits an external edit just because it was detected. Hashing/diff construction
inside the explicitly opened bounded Vault may be automatic; semantic changes,
conflicts, protected records, deletes, policy changes, and every external write
remain reviewed. **Export**, **Mirror**, **Import**, and **sync peer** must be
named as different flows without relying on colour or an app icon.

Compare in [03 — Project Home](03-project-home-and-window-binding.md),
[12 — Project Knowledge](12-project-knowledge.md),
[14 — Project export and sync destinations](14-project-export-and-sync-destinations.md),
[15 — Open Project Vault](15-open-project-vault.md), and
[40 — Errors and recovery](40-errors-resilience.md).

## C15 — Approval-mode visibility

**A. Always-on** shows the active mode continuously.
**B. On-deviation** surfaces the indicator only when behavior deviates from
the default mode.
**C. Receipt-only** shows the mode after the fact, in the receipt, not
ambiently.

**Answered (board 10e).**

Compare in [67 — Approval modes](67-approval-modes.md).

## C16 — Ambient signal strip (deferred)

**A. Stacked cards** — one card per signal, stacking vertically.
**B. Digest strip** — signals collapse into a single summarized strip.
**C. Badge-count popover** — a compact badge that expands into signals on
demand.

**Deferred**, per [66 — Related-Brief banner and revisit chips](66-resurfacing-revisit.md)
(phase 6, opt-in local reminders only). The contract worth keeping regardless
of which shape ships: two weights, one card, any number of chips, and it
collapses rather than grows.

Compare in [66](66-resurfacing-revisit.md), [65 — Brief peek](65-brief-peek.md),
and [62 — Session close](62-session-close.md).

## C17 — Tray representation (open)

**A. List** — linear rows, easiest to scan sequentially.
**B. Grid** — compact multi-column layout for larger trays.
**C. Accordion** — grouped, collapsible sections for dense trays.

**Still open.** No board round has picked a winner; referenced from
[34 — Compare tabs](34-compare-tabs.md) and
[63 — Source health](63-source-health.md) (badge placement depends on this).

Compare in [20 — Source tray](20-source-tray.md).
