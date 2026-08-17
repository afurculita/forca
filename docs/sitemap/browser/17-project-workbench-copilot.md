---
page: 17-project-workbench-copilot
section: project-and-profile-context
status: proposed
phase: 5
delivery-sequence: 1
traces-to: product/11; architecture/07; product/09; ADR-0010; ADR-0012
---

# 17 — Central Project workbench copilot

## Purpose

Make the Project workbench copilot a central, native Dunton Browser surface:
Project identity and objective, re-entry, explicit Resource capture, Working
Set access, and truthful Runtime health. It is the Browser’s native expression
of the shared Project workbench defined in
[product/11](../../product/11-project-workbench.md), not a browser-only
alternative to the extension's HUD, side panel, or New Tab.

The browser may present the workbench in the native Project sidebar, an
invoked panel/overlay, or a full Project View. Those are presentation choices;
the Project data, Runtime operation, durable result, recovery behavior, and
permission boundary are identical to the extension's shared flow. Dunton
Browser never injects this UI into a visited page and never requires the
extension to be installed.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person opens the Project sidebar/workbench, invokes its shortcut, opens Project Home, or chooses an explicit capture action. |
| Visible content | Active Project name/objective, resolved named space and backing Profile, Runtime availability, safe Resource/Working Set/re-entry facts, compact Project Knowledge/review counts, later linked-domain availability, compact destination/transfer attention, specified-future local Vault/reconciliation attention, and only the actions that the current feature gate allows. |
| Allowed actions | Open or change Project; inspect re-entry; open Project Knowledge or the knowledge-aware command route; later inspect entitled Organization/Team domains; explicitly capture the current View or choose exact Views; restore a chosen Working Set; open Project export/destinations; where supported, open the local Project Vault; open the phase-gated Run workspace. |
| Identity and route | The workbench shows Project, named space, and backing Profile separately. It uses the already resolved Browser Context; opening it never creates an origin-to-space rule, changes the current Window's space/Profile, or re-routes the current View. |
| Preserved data | Project records and receipts remain Runtime-owned. Sidebar width, whether the workbench is open, and its placement are View state only. |
| Durable owner | Runtime owns Project reads/writes and receipts. Browser core validates browser-specific targets and owns the native presentation, current View, and permission prompt. |
| Recovery / next state | `unavailable → repair`; `no Project → Project Home`; `capture confirmation → receipt or exact failure`; `re-entry → chosen Working Set restore`; `Run entry → 17d`. |
| Focus / accessibility | Opening moves focus to the workbench heading or invoked action. Escape closes a transient workbench and returns focus; a persistent sidebar follows ordinary browser keyboard behavior. |

## Required states

- **No active Project** — ordinary browsing remains available. The workbench
  offers Project Home; it does not infer a Project from tabs, history, sites,
  accounts, or page text.
- **Bound Project workbench** — shows only Runtime-confirmed Project facts:
  objective, re-entry status, safe counts, the latest relevant local receipt,
  Project Knowledge/review-needed count, and the next explicit action. A page
  body is not read merely because its View is active.
- **Project Knowledge** — opens [16](16-project-knowledge.md) with the current
  Project. It can show durable counts and review-needed status, but it never
  turns the active page, live Thread, history, or Profile data into Knowledge
  without the appropriate explicit keep/capture/import action.
- **Knowledge command** — opens [07](07-knowledge-aware-command-box.md) with
  the current Project. It can find locally or prepare a typed change without a
  model; a conversational **Ask** remains a visible source-selection and Run
  Grant handoff, not a generic inline chat.
- **Later Knowledge Domains** — opens [18](18-scoped-knowledge-domains.md)
  only when an explicit entitlement/Knowledge Link is available. It shows
  owner/version references or a publication review, never a global context
  indicator or a Profile-derived Team guess.
- **Later destination attention** — a compact card may show a portable export,
  active destination, paused delivery, drift, or last receipt. It opens
  [25](25-project-export-and-sync-destinations.md); it never makes a Notion or
  other target look like Project state, starts an export, or exposes an
  account/connector toggle inline.
- **Specified-future Project Vault attention** — a compact card can name the
  selected Project's local Vault as clean, changes-detected, review-required,
  conflicted, or unavailable. It opens [26](26-open-project-vault.md); it
  never launches an editor, accepts external changes, or treats local editing
  as export, destination mirroring, foreign import, or a sync peer inline.
- **Explicit current-View capture** — the person chooses capture, sees the
  exact target and effect, and passes browser-core target/permission checks and
  Runtime capture policy before a Resource can be written. The browser may
  offer richer native target information, but it cannot widen capture or skip
  sensitive-route rules.
- **Exact View picker** — selected View titles/origins and selected count are
  legible before capture. Selecting a View is not capture; the Runtime receives
  only the confirmed bounded selection.
- **Re-entry and Working Set** — the workbench can open the browser-native
  restore chooser ([14](14-working-set-restore.md)); restoration creates new
  Views from durable Resources and never reconstructs credentials or form
  state.
- **Runtime degraded / unavailable** — browsing and browser-core features keep
  working. The workbench says what cannot happen, preserves confirmed Project
  data, and routes to [17e](17e-project-health-activity-and-recovery.md).
- **Scoped Run entry** — only after the corresponding platform feature is
  shipped, a clearly named action opens
  [17d](17d-native-run-workspace-and-review.md).
  It is absent before then; a Project workbench is not a generic chat surface.

## Boundaries

- This page is the native counterpart of extension pages
  [04](../extension/04-capture-resource-and-reentry.md),
  [10](../extension/10-hud-layouts.md), and
  [11](../extension/11-context-pickers.md). It reuses their shared semantics,
  not their Chrome-specific layout or injection mechanism.
- A Project is not a Profile, and a space is not an isolation boundary. The
  workbench can display the resolved named space and backing Profile, but it
  cannot read or transfer cookies, credentials, extension storage, history,
  form values, or page state.
- Browser core and Runtime validate independently. A native confirmation may
  say **Saving** while pending, never **Saved** before a Runtime receipt.
- No ambient assistant, page summarizer, model call, egress, or Run starts
  from opening the workbench. A future scoped **Ask Dunton** interaction lives
  in [17d](17d-native-run-workspace-and-review.md) and keeps the Project and
  selected sources visible. The command box can start that handoff but cannot
  bypass it or silently turn a command into a durable knowledge change.
- A Project Vault is a later local Runtime/Desktop handoff. The workbench can
  show its typed status and open its dedicated route, but cannot expose a raw
  filesystem handle, editor process, or unreviewed external change as Project
  state.

## Acceptance criteria

- Each shipped extension Project-workbench flow has a browser-native path with
  the same bounded Runtime request, confirmed result, and recovery state.
- A browser-native capture test proves that inactive or unselected Views are
  not read or captured, and that a rejected request leaves no Project write.
- Opening, closing, moving, or resizing the workbench creates no durable
  Project record and changes no Profile/route state.
- The Project, named space, and backing Profile remain distinguishable in every
  placement and at the narrowest supported width.
- The implementation shares host-neutral Project UI and contracts; it does not
  embed the MV3 extension, duplicate a Project store, or call raw browser
  objects from the renderer.

## Design direction

Use the winning shell, identity, and command grammar from **B1–B3**, then
evaluate **B17**, **B18**, later **B19**, **B20**, and specified-future
**B21**. Start with the recommended quiet rail → central canvas
variant, and compare the persistent sidecar and Project-focus alternatives in
[_project-workbench-layout-variants.md](_project-workbench-layout-variants.md).
Show the same bound Project in ordinary browsing, focused workbench,
no-Project, explicit capture, and Runtime-degraded states. The focused surface
must make the objective, Project, named space/Profile, and exact capture action legible
without turning browser chrome into a permanent agent panel.

## Contract links

- [Project workbench copilot](../../product/11-project-workbench.md)
- [Browser state contract](state-contract.md)
- [Project workbench layout variants](_project-workbench-layout-variants.md)
- [Browser chrome anatomy](02-browser-chrome-anatomy.md)
- [Knowledge-aware command box](07-knowledge-aware-command-box.md)
- [New Tab Project Home](03-new-tab-project-home.md)
- [Working Set restore](14-working-set-restore.md)
- [Project Knowledge](16-project-knowledge.md)
- [Scoped Knowledge Domains](18-scoped-knowledge-domains.md)
- [Project export and sync destinations](25-project-export-and-sync-destinations.md)
- [Open Project Vault](26-open-project-vault.md)
- [Native Run workspace and review](17d-native-run-workspace-and-review.md)
- [Shared platform](../../architecture/02-extension-browser-shared-platform.md)
- [Extension versus browser capabilities](../../product/06-extension-vs-browser-capabilities.md)
