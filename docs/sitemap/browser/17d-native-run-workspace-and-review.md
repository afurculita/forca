---
page: 17d-native-run-workspace-and-review
section: shared-project-ui
status: supplementary-contract
authority: supplements-17-project-workbench-copilot
---

# 17d — Extension-parity conformance: Run workspace and review

## Purpose

Specify the extension-parity checks for the shared Project Run workflow inside
the canonical [central Project workbench](17-project-workbench-copilot.md):
the scoped **Ask Dunton** composer, Source Tray, payload and policy inspection,
Run Grant, progress, cited output, local confirmation, and Project review. It
is not a separate browser agent or an ambient chat sidebar.

This page becomes implementable only after the corresponding shared Run,
consent, egress, citation, Change Set, and receipt gates have passed. Its
`phase: 5` label describes the browser-host work; it does not advance those
platform gates or authorize browser automation.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person explicitly opens **Ask Dunton** from Project Home, the native workbench, or the knowledge-aware command box; selects a Project action; or reopens a Run that needs review. |
| Visible content | Project name/objective, exact selected Resources and Project Knowledge entries with safe summaries, later selected Organization/Team publication versions, requested task, executor/model when applicable, budget, egress/capability scope, progress, citations, proposed local changes, and receipts. |
| Allowed actions | Select/remove already-captured Resources, existing Project Knowledge entries, or entitled published-domain versions; inspect the exact payload and guard result; request, approve, deny, cancel, or reopen a bounded Run; review, accept, discard, or rerun a proposed local change. |
| Identity and route | The normal Run does not need a human Browser Context or Profile lease. If it asks to use browser functionality, that distinct request routes through [50–53](50-run-browser-context.md), names its originating browsing space, target execution Context, duration, and backing Profile in browser-owned chrome, and remains revocable. |
| Preserved data | Run state, cited output, Change Sets, and receipts are Runtime-owned Project records. Draft text and selection are recoverable only through the Run state; panel placement is View state. |
| Durable owner | Runtime owns Run lifecycle, policy, egress, citations, Change Sets, and receipts. Browser core validates any browser-specific action independently. |
| Recovery / next state | `command/composer → source selection → grant → queued/running → Thread + review`; denial, expiry, cancellation, malformed output, and write conflict name the exact preserved state and safe next action. |
| Focus / accessibility | The composer names Project and source scope before typing. Grant and confirmation dialogs keep focus; progress never steals it; cited output and diff/review controls are fully keyboard-operable. |

## Required states

- **Scoped composer** — says which Project and which selected Resources are in
  scope. It may offer a future conversational interaction, but opening it
  reads no current page or Profile data and does not execute a model request.
- **Command-box handoff** — a command can supply its person-authored question
  and explicitly selected candidates, then hands off here before execution.
  Local command retrieval and an unsubmitted change draft are not a Run; a
  model-backed answer creates or resumes a visible Project Thread after Grant.
- **Source Tray and payload guard** — only already-captured Resources enter a
  Run. The person can inspect selections, sensitive-data outcomes, executor,
  budget, and egress before approval.
- **Later shared-domain reference** — a Team/Organization result enters only
  as an exact immutable version selected through a Knowledge Link. Membership
  or search availability does not add a whole domain to the Run.
- **Run Grant** — execution begins only after an exact, time-bounded,
  reviewable grant. A Project binding, capture permission, or browser context
  never implies a model, credential, egress, external-write, or browser lease
  grant.
- **Progress and recovery** — queued, running, reconnecting, needs-attention,
  canceled, revoked, expired, and failed states identify the Run and preserve
  what the Runtime confirmed.
- **Cited result and local review** — output distinguishes source-backed claims
  from unsupported text. A proposed Project write is a Change Set; saving it
  requires a separate human confirmation and records a receipt.
- **Knowledge Change Set** — a Run may propose source-linked Memory,
  relationships, tasks, or stale/contradiction flags beside its normal output.
  Each is individually accepted, edited, rejected, or deferred in Project
  Knowledge; no generated claim becomes accepted memory on completion.
- **Browser action request** — exceptional. It opens the lease flow rather than
  adding a browser tool to the conversation. Denial, expiry, or revocation
  leaves the human Profile inaccessible.

## Boundaries

- This is the native counterpart of extension pages
  [20–22](../extension/20-source-tray.md),
  [30–32](../extension/30-sweep-flow.md), and
  [36](../extension/36-project-review-page.md). It uses the same Run and
  Runtime contracts, not a browser-specific execution path.
- The composer is not permission. It does not imply page extraction, browser
  history, a logged-in session, a local root, model access, credential use,
  egress, or external write.
- A command-box handoff is not permission either. It cannot carry hidden
  Knowledge, upgrade a direct local draft to a model request, or bypass the
  Run Grant/Change Set review path.
- A Browser lease is not a Run Grant. The former allows one named browser
  capability for a bounded target; the latter authorizes the Run's selected
  Project context and executor. Both remain independently visible and
  revocable.
- Browser core never exposes raw tabs, pages, cookies, profile storage, or a
  DevTools endpoint to Project UI or a Run.

## Acceptance criteria

- The browser's Run workspace reaches the same Runtime request and reviewable
  result as the extension flow for equivalent Project context.
- Every execution screen shows the Project, selected Resource count, grant,
  executor/egress scope, and exact durable/recovery state.
- A Run with no browser lease cannot act in a human Profile, even while its
  native workspace is open.
- Closing the native workspace does not cancel or hide a durable Run; reopening
  recovers the Runtime-confirmed lifecycle and receipts.
- No free-form browser chat appears before the scoped composer and Run-review
  gates are implemented and tested.

## Design direction

Use the workbench grammar from
[17](17-project-workbench-copilot.md)
for entry, then transition into an intentionally calm review surface. Render a
composer with two selected sources, a denied egress state, an active Run with
cited output, a proposed local change, and a browser-lease request as a
separate—not nested or implied—decision.

## Contract links

- [Browser state contract](state-contract.md)
- [Central Project workbench](17-project-workbench-copilot.md)
- [Knowledge-aware command box](07-knowledge-aware-command-box.md)
- [Project Knowledge](16-project-knowledge.md)
- [Run Browser Context](50-run-browser-context.md)
- [Browser lease grant](51-browser-lease-grant.md)
- [Brokered browser actions](53-brokered-browser-actions.md)
- [Runs, review, and merge](../../product/05-runs-review-and-merge.md)
- [Extension HUD](../../features/extension-hud/README.md)
