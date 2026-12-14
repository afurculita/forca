---
page: 17d-native-run-workspace-and-review
section: shared-project-ui
status: supplementary-contract
authority: supplements-17-project-workbench-copilot
traces-to: RFC-0002; ADR-0008; ADR-0022; ADR-0023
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

This page owns the **Run-created** branch of native file/change review: a
bounded Coding Run's diff and validation evidence. It does not turn the Run
workspace into an unscoped file explorer; ordinary Project-file browsing and
external Vault reconciliation remain [26](26-open-project-vault.md).

It is not a VS Code window, an AHP client, or an Agent Desk. Under
[ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md), an external
agent-host adapter is parked behind its own threat-model and stability gate;
this page cannot be used to introduce a live session, terminal, host file
explorer, host Changes view, or a second execution path.

The future RFC-0002 Herdr observer is not an exception. It has no Run workspace
or review entry here: an observed session is external evidence, never a
retroactively governed Run. A person who needs governed work starts a new
bounded Run with explicit context, grant, and review.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person explicitly opens **Ask Dunton** from Project Home, the native workbench, or the knowledge-aware command box; selects a Project action; or reopens a Run that needs review. |
| Visible content | Project name/objective, exact selected Resources and Project Knowledge entries with safe summaries, later selected Organization/Team publication versions, requested task, executor/model when applicable, budget, egress/capability scope, progress, citations, proposed local changes, and receipts. |
| Allowed actions | Select/remove already-captured Resources, existing Project Knowledge entries, or entitled published-domain versions; inspect the exact payload and guard result; request, approve, deny, cancel, or reopen a bounded Run; review, accept, discard, or propose a new bounded retry for a prior local change. |
| Identity and route | The normal Run does not need a human Browser Context or Profile lease. If it asks to use browser functionality, that distinct request routes through [50–53](50-run-browser-context.md), names its originating browsing space, target execution Context, duration, and backing Profile in browser-owned chrome, and remains revocable. |
| Preserved data | Run state, cited output, Change Sets, and receipts are Runtime-owned Project records. Draft text and selection are recoverable only through the Run state; panel placement is View state. |
| Durable owner | Runtime owns Run lifecycle, policy, egress, citations, Change Sets, and receipts. Browser core validates any browser-specific action independently. |
| Recovery / next state | `command/composer → source selection → grant → queued/running → Thread + review`; denial, expiry, cancellation, malformed output, and write conflict name the exact preserved state and safe next action. |
| Focus / accessibility | The composer names Project and source scope before typing. Grant and confirmation dialogs keep focus; progress never steals it; cited output and diff/review controls are fully keyboard-operable. |

## Required states

- **Scoped composer** — says which Project and which selected Resources are in
  scope. It may offer a future conversational interaction, but opening it
  reads no current page or Profile data and does not execute a model request.
  Its chip row of selected Resources is a distinct list from the Project
  rail's durable holdings ([17](17-project-workbench-copilot.md)) — the rail
  shows what the Project **has**, the chip row shows exactly what the model
  **gets**, and the two are never styled alike.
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
  what the Runtime confirmed. Reconnecting applies only to the exact still-live
  Run. A retry is a new bounded Run proposal with a freshly frozen base
  revision where applicable; it never resumes or silently retargets a historic
  Run.
- **Cited result and local review** — output distinguishes source-backed claims
  from unsupported text. An agent-reported completion remains an unverified
  claim until the Runtime confirms termination and validates an addressable
  Change Set or Artifact receipt against the expected revision and policy; only
  then may the attention surface show `result ready` and offer acceptance. A
  proposed Project write is a Change Set; saving it requires a separate human
  confirmation and records a receipt.
- **Coding Run diff and review** — when a bounded Coding Run has produced a
  change, the review names its Code Environment, attachment availability,
  working Root, frozen base revision, worktree/branch or remote target,
  originating Run, validation evidence, and exact review path. The person can
  inspect, validate, review the Change Set, merge, discard, or hand off to a
  supported editor; it is never an ambiguous Vault **Accept** action.
- **Knowledge Change Set** — a Run may propose source-linked Memory,
  relationships, tasks, or stale/contradiction flags beside its normal output.
  Each is individually accepted, edited, rejected, or deferred in Project
  Knowledge; no generated claim becomes accepted memory on completion.
- **Browser action request** — exceptional. It opens the lease flow rather than
  adding a browser tool to the conversation. Denial, expiry, or revocation
  leaves the human Profile inaccessible. This is the concrete browser-side
  shape of ADR-0024's Tier-2 Run when it needs browser functionality: Tier 2
  becomes exactly a [Browser lease grant](51-browser-lease-grant.md) — named
  space, Profile, target, duration — never a hidden capability folded into
  the conversation.
- **Visibility line** — one sentence, present before the Run starts and again
  in its review, naming exactly what the Run can read: *"This run sees: this
  Project + 2 items you picked. Nothing from other Projects or libraries."*
  The count is the chip row above, so the two never disagree. It is a
  statement of scope, not a permission dialog; nothing to confirm. Accepted
  Shares and pinned Domain items appear only if explicitly selected, and then
  by name with their source. (Decision:
  [project-composition 2026-09-11](../../features/project-composition/decisions.md).)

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
- A Coding Run diff is distinct from an observed external Vault change and a
  semantic Project Change Set. It names its Run and code provenance; the shared
  review contract determines whether it can be merged or discarded.
- No external agent host can use this review surface as a back door to a Code
  Environment attachment, a Run Grant, browser lease, filesystem write, or
  external write. Any later adapter has to pass ADR-0008's reopening gate and
  then acquire its own host proof while preserving these named boundaries.
- An observed Herdr session cannot appear as a reconnectable Run, a live Agent
  Screen, a provider output, or a reviewable result. The later local
  read-only attachment may only route the person to Inspect or Open in Herdr;
  it supplies no raw output, session control, Run Grant, or authority shortcut.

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
- [Open Project Vault and native Project files](26-open-project-vault.md)
- [ADR-0008: Integrate agent harnesses](../../decisions/ADR-0008-integrate-agent-harnesses.md)
- [ADR-0023: Code Environments and bounded Coding Runs](../../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md)
- [Runs, review, and merge](../../product/05-runs-review-and-merge.md)
- [Extension HUD](../../features/extension-hud/README.md)
