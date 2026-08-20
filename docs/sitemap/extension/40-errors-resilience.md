---
page: 40-errors-resilience
section: errors
status: current-platform-contract
lifecycle: current
successor: ../architecture/03-local-runtime.md and ../architecture/05-permissions-security-and-egress.md
phase: 1 onward
---

# 40 — Errors & Recovery

## Purpose

This is the current failure contract for Dunton hosts. A host reports a
typed Runtime result; it does not invent authority, retry privileged work, or
hide a partial result. Every state answers three questions in order:

1. What exact boundary failed or declined the request?
2. What local state is preserved?
3. What explicit next action is safe?

The Runtime is the source of truth for durable request, capture, grant, Run,
and Project-write state. The HUD, side panel, New Tab, and later BrowserHost
render the same state with surface-appropriate detail.

## Shared error anatomy

```text
┌──────────────────────────────────────────┐
│ Capture could not continue                │
│ Runtime is unavailable; no page data was  │
│ sent or saved.                            │
│ Request: capture_01H… · local only        │
│ [ Retry after reconnecting ] [ Details ]  │
└──────────────────────────────────────────┘
```

- **Fact first:** name the boundary and operation, never a generic “failed.”
- **Preservation second:** state whether the selection, draft, captured
  Resources, Run, or Change Set is durable. Never claim preservation until the
  Runtime confirms it.
- **One safe recovery:** Retry a non-Run request, reconnect, edit selection,
  request a new grant, choose another executor, or discard. A Run retry is
  always user-initiated and creates a new bounded proposal rather than
  resuming a terminal Run.
- **Receipt/detail:** show a request or Run id, timestamp, and local diagnostic
  reference; never show credentials, raw payload text, page secrets, or model
  chain-of-thought.

## Three things called Retry (board 31c)

"Retry" is copy for three different verbs with three different
consequences, and they must never share one generic label:

- **Re-running a Run** creates a new bounded Run proposal — a fresh grant,
  a fresh base revision where applicable — and never resumes or retargets a
  terminal Run.
- **Retrying a write** repeats the same non-Run request (a Project save,
  a capture) after reconnecting; it is the boundary's own idempotent retry,
  never a silent broader request.
- **Re-checking pairing** re-runs the Runtime health/pairing check; it
  changes no durable state and only refreshes connection status.

Copy names the exact one of these three verbs; no state in this contract
uses a bare, generic "Retry" button.

## In-flow state coverage

| State | Meaning | Preserved | Safe action |
| --- | --- | --- | --- |
| `transport_unavailable` | Native Messaging Runtime cannot be reached. | Host selection and unsent request only; nothing is assumed written. | Reconnect/pair, then retry. |
| `pairing_required` | Runtime exists but this extension/browser installation is not paired. | Unsent request. | Open Desktop pairing; no terminal-only consumer path. |
| `protocol_incompatible` | Host and Runtime versions cannot safely exchange this request. | Unsent request and current UI state. | Update the named component; never downgrade a request silently. |
| `runtime_restarting` | Runtime restart interrupted a non-durable operation. | A durable Run or stored draft only when the Runtime says it exists. | Reopen and inspect; repeat a non-Run request only when safe. For a Run, reconnect only to the exact still-live Run or create a new bounded proposal—never replay or resume a terminated Run. |
| `project_unavailable` | Project folder is missing, locked, unreadable, or needs migration. | Other Projects and the unsent request. | Locate/repair/migrate or choose another Project; never create a replacement silently. |
| `project_vault_unavailable` / `project_vault_open_failed` *(specified future)* | Runtime/Desktop cannot access the selected Project's canonical local folder, declared managed root, or supported editor handoff. | Canonical Project, current revision, and unsent local-open intent; no folder or destination is substituted. | Explain the gate; repair/reveal Project or retry the same named Vault open. |
| `project_vault_changes_detected` / `project_vault_reconciliation_conflict` / `project_vault_protected_change` *(specified future)* | An explicitly opened local Vault has a new/protected/invalid external change needing review or has diverged from its base. | Canonical Project, base revision, safe external bytes/diff reference where available, and any review item; no semantic/protected change is assumed written. | Open the exact reconciliation, resolve/defer/reject it, or close/reopen the named Vault; never force-write or redirect to export/sync. |
| `capture_rejected` | URL, page kind, query data, batch size, or content guard rejects capture. | Other eligible selections; rejected page is not stored. | Remove it, inspect why, or choose an allowed page. |
| `capture_partial` | Some selected pages captured and others did not. | Successful Resources with provenance; failed rows retain only safe identifiers. | Retry only failed rows or continue with the captured set. |
| `policy_denied` | A capability is not allowed by local policy. | Request intent; no privileged action occurred. | Read the policy reason or make a narrower request. |
| `grant_required` / `grant_expired` | The requested local read, execution, credential use, or egress scope lacks a live grant. | Selection and draft; no broadening occurred. | Review exact scope and grant anew. |
| `egress_blocked` | Data may not leave the device under the requested provider/model route. | Local Resources and draft. | Use a permitted local executor or explicitly request the required egress grant. |
| `destination_disconnected` / `destination_capability_changed` | A later destination Connection/target/mapping cannot safely continue. | Local Project and last confirmed receipt; no remote or local deletion is assumed. | Reconnect, rebind, inspect the new plan, or retire the destination. |
| `projection_drift` / `projection_conflict` / `projection_partial` | Remote state changed, both sides changed, or only part of a delivery completed. | Frozen source revision, per-item receipt, and canonical Project records. | Inspect an explicit import/overwrite/detach or retry only the identical safe subset. |
| `provider_unavailable` / `provider_rate_limited` | Chosen executor cannot run now. | Runtime-owned Run input and its last durable state. | Wait until the shown safe time, cancel, or explicitly choose another executor. |
| `invalid_result` | Executor output fails the result schema or citation contract. | Original Run context and raw result only in protected diagnostics. | Create a new bounded Run proposal or choose another executor; no save control appears. |
| `run_cancelled` / `run_timed_out` | A Run reached a terminal cancelled/timed-out state before a valid result. | Durable progress and completed capture records. | Create a new bounded Run proposal for the same safe scope, rechecking policy and freezing a fresh base revision where applicable; never resume or retarget the terminal Run. |
| `changeset_conflict` | Proposed local write no longer applies to the current Project revision. | Reviewable Change Set and current Project. | Rebase/review again or discard; never force-write. |
| `project_write_failed` | Confirmed local write could not commit. | Reviewable Change Set/draft when stated; Project remains unchanged. | Retry commit after repair or discard. |

## Future observed-session failure

RFC-0002 creates no observer or error code now. After its D5-B spike and a
later charter, a user-selected local Herdr observation that is missing,
malformed, unauthenticated, incompatible, stale, disconnected, or
identifier-reused fails closed. The attention presentation is decision required
with a source label and unverified-since time; it is never shown as confident
monitoring, working, or result ready and never silently retargets a replacement
session. The only safe recovery is Inspect, local repair/reconnect, detach, or
user-requested Open in Herdr when available. No recovery action sends,
approves, pauses, interrupts, starts, or imports raw output from Herdr.

## Invariants

- No background retry of capture, execution, egress, or Project writes.
- A host cannot turn a denial into a different or broader request.
- A partial capture never becomes an implied successful sweep; source-level
  status is visible before a Run starts.
- A malformed or uncited model result cannot render as a valid saveable result.
- An agent-reported completion or terminal lifecycle event cannot render as
  `result ready` on its own. That attention state requires the product-owned
  evidence floor: Runtime-confirmed termination plus a validated addressable
  Change Set or Artifact receipt for the expected revision and policy. The
  evidence floor's fields are [36](36-project-review-page.md)'s review-packet
  anatomy — source, reason, last-verified, evidence, one action (boards
  31a/31b); an observed-session card is reserved in that anatomy but not
  built.
- A detected local Vault edit is not a Project write. Only a Runtime-confirmed
  reviewed reconciliation may commit it, and a host never receives raw
  filesystem handles or editor process state.
- An observed external session is not a Run, output, transcript, or control
  channel. A loss of its local attachment does not alter the external process,
  and local detach never deletes or pauses it.
- Closing a host does not cancel a Runtime-owned Run; reopening reports its
  durable state. Closing a host does discard unsent UI-only input unless it was
  explicitly saved as a draft.
- Recovery messages are accessible: word + icon, announced state change, and
  keyboard-reachable recovery action.

## Relationship to global status

Use this page inside an active flow. Use [41](41-global-status-family.md) for
the ambient health state visible before a flow starts, [50](50-activity-history.md)
for its local receipt, and [51](51-settings-health.md) for diagnosis and
repair. The specified-future local Vault flow is defined in
[15](15-open-project-vault.md).
