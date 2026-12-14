---
page: 17e-project-health-activity-and-recovery
section: shared-project-ui
status: supplementary-contract
authority: supplements-17-project-workbench-copilot
traces-to: RFC-0002
---

# 17e — Extension-parity conformance: Project health, activity, and recovery

## Purpose

Specify the health, receipt, activity, and recovery parity required inside the
canonical [central Project workbench](17-project-workbench-copilot.md). It is
the shared Project audit/recovery supplement, not browser history, Profile
settings, third-party extension management, or the separate Browser Lease
audit.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A Runtime/Project operation completes or fails; a person opens Project activity, health, or a receipt; a Run needs attention; a specified-future Vault detects/finishes/fails reconciliation; the browser reconnects after restart. |
| Visible content | Runtime compatibility/availability, Project name, operation/receipt facts, Knowledge proposal/automation and Vault-reconciliation outcomes, capability or policy outcome, exact failure/recovery path, and concise Project activity filtered to the active Project. |
| Allowed actions | Inspect a receipt; for a non-Run request, retry the same bounded request; for a Run, create a new bounded retry proposal with a fresh base revision where one applies; repair/reconnect the Runtime; reopen a review; open the exact Vault reconciliation where supported; dismiss a local notice; change no policy or binding without its dedicated explicit flow. |
| Identity and route | Project activity names Project and, when relevant, a browser-core action's local named-space label and lifecycle outcome. It never exposes Profile identifiers to Project data, Profile history, cookie/storage contents, or other-Project activity. |
| Preserved data | Runtime receipts, policy/audit records, Runs, and Project records are durable. Local notification dismissal, sort order, and panel placement are View state. |
| Durable owner | Runtime owns Project/Run receipts and durable audit. Browser core owns browser-specific action receipts and Profile-local audit. The surface labels both validators where both acted. |
| Recovery / next state | `healthy → operation`; `degraded → browser still usable + repair`; `failed/rejected → review or exact new bounded retry proposal`; `recovery-required → identify confirmed record and next action`. |
| Focus / accessibility | New critical failures announce once without stealing focus; opened details receive focus and have a clear return target. Activity rows have text labels, timestamps, and keyboard access. |

## Required states

- **Healthy / quiet** — no notification pressure. The surface can show a
  compact Runtime version/availability fact and the latest relevant receipt on
  demand.
- **Degraded / unavailable / incompatible / recovering** — says precisely
  whether browser-core browsing, Project read, Project write, Run execution, or
  a particular capability is unavailable. It never calls an unavailable
  embedded Runtime "unpaired" and never asks the Browser user to install a
  Native Messaging host.
- **Receipt and activity** — capture, restore, Run Grant, review, local write,
  Knowledge proposal acceptance/rejection, later Knowledge Publication/pin/
  withdrawal outcomes, later destination plans/deliveries/drift/redactions/
  omissions, specified-future Vault open/external-change/reconciliation
  outcomes, and browser-specific actions show actor, scope, outcome, timestamp, and a
  durable identifier where one exists. A pending row remains pending until the
  Runtime confirms it.
- **Policy outcome** — allow, ask, deny, rejected, revoked, and expired remain
  distinct. A failure cannot be made to look like a completed Project write.
- **Run attention / recovery** — a durable Run that needs review, reconnect,
  or cancellation links to [17d](17d-native-run-workspace-and-review.md), not to
  an unscoped conversation.
- **Future observed-session health** — no health row or attachment exists
  today. After RFC-0002's D5-B spike and a later charter, a user-selected
  local Herdr observation may show source-attributed allow-listed status,
  last-verified time, freshness/health, confidence, and a concrete reason.
  Its actions are only Inspect, repair/reconnect the local attachment, detach,
  or user-requested Open in Herdr when available. Missing, malformed,
  unauthenticated, incompatible, stale, or identifier-reused data fails closed
  to decision required with an unverified-since time; it never silently
  retargets, displays raw output, or controls Herdr.
- **Specified-future Vault/reconciliation recovery** — an unavailable editor,
  moved Project folder/root, invalid/protected edit, or stale-base conflict names the
  Project/base revision and preserves the canonical Project. It links to
  [26](26-open-project-vault.md)'s bounded review or recovery path; it never
  presents a raw local path, turns the event into a destination incident, or
  accepts a change by retrying.
- **Separate audits** — Browser lease audit stays in
  [52](52-lease-audit-and-revocation.md); Profile/browser settings and history
  stay in their own scoped surfaces.

## Boundaries

- This is the native counterpart of extension pages
  [40](../extension/40-errors-resilience.md),
  [41](../extension/41-global-status-family.md),
  [50](../extension/50-activity-history.md), and
  [51](../extension/51-settings-health.md). It preserves their Project/Runtime
  meanings while replacing pairing-specific recovery with Browser Runtime
  repair.
- Activity is not ambient browser surveillance. It contains only user-invoked
  Project/Run operations and required browser-core receipts; it never turns
  browsing history, extension inventory, cookie state, or page content into
  Project activity.
- The surface cannot widen a retry. A Run retry creates a new bounded Run
  proposal for the same safe scope with a freshly frozen base revision where
  one applies; it never resumes or retargets the prior Run. A non-Run retry
  repeats only the same bounded request after a person asks again and must
  state if a new consent, grant, or lease is required.
- A local Vault event is a later Runtime-owned reconciliation fact, not browser
  filesystem telemetry, a Profile event, or an external delivery receipt.
- A future observed-session health fact is device-local adapter evidence, not a
  Project Binding, Run receipt, provider log, output import, browser route, or
  portable audit record. Local dismissal or detach never pauses, approves,
  sends to, kills, or deletes the external session.

## Acceptance criteria

- Browser-native status and activity agree with Runtime receipts after UI or
  browser restart; no cached optimistic state reports a write as complete.
- A person can distinguish Runtime unavailable, browser permission denied,
  Runtime policy rejected, Run grant expired, and Browser lease revoked without
  reading technical logs.
- Browser-local Profile data and third-party extension data never appear in
  Project health/activity.
- Every repair or retry path preserves its original bounded scope and ends in a
  new receipt or an exact failure.

## Design direction

Use a quiet status line in browser chrome, with details in a Project-native
surface. Render healthy, degraded, rejected capture, completed restore, Run
needs-review, specified-future Vault conflict, and browser-lease-revoked
examples side by side so that the distinction between Runtime, browser-core,
Vault reconciliation, and lease outcomes is visible.

## Contract links

- [Browser state contract](state-contract.md)
- [Central Project workbench](17-project-workbench-copilot.md)
- [Native Run workspace and review](17d-native-run-workspace-and-review.md)
- [Project Knowledge](16-project-knowledge.md)
- [Project export and sync destinations](25-project-export-and-sync-destinations.md)
- [Open Project Vault](26-open-project-vault.md)
- [Lease audit and revocation](52-lease-audit-and-revocation.md)
- [Runtime](../../architecture/03-local-runtime.md)
- [Permissions, security, and egress](../../architecture/05-permissions-security-and-egress.md)
