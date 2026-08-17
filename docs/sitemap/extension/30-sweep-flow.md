---
page: 30-sweep-flow
section: sweep
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 3-4; RFC-0002
covers: durable Sweep Run execution, progress, cancellation, and recovery
status: phase-3
---

# 30 — Sweep progress and durable Run state

## Purpose

After a Run Grant is approved, Sweep is a Runtime-owned durable Run. HUD shows
compact progress; side panel/review surfaces show results. Closing a tab,
extension, or browser does not silently discard a Run, and reopening never
repeats egress or a local merge.

## State contract

| State | Trigger and visible state | Preserved data | Actions and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| Queued | Approved grant awaits executor. | Grant, Resource snapshots, question, budget, receipt. | Cancel/revoke; inspect grant. | Runtime Run manager | Status says “not started”; cancel is labelled. |
| Capturing | Selected pages become Resources. | Per-source completion/failure state and selection. | Cancel remaining; retry named failures later; partial result remains visible. | Runtime capture pipeline | Announce aggregate plus per-source details on demand. |
| Executing | Gateway uses the grant’s executor/model. | Immutable inputs, actual provider/model, progress events, audit start. | Cancel/revoke; detach HUD; open side panel. | Runtime gateway | Do not expose false percentage; announce meaningful stages. |
| Reconnecting | Extension/browser reopened while Run continues. | Run id and durable state. | Reattach to status, inspect receipt, or cancel if eligible. | Runtime Run manager | Explain that work continues locally/under its grant. |
| Needs attention | Partial capture, timeout, gateway failure, malformed result, or an unverifiable source fact. | Inputs, completed outputs, failure code, receipt, and last verified time. | Create a new bounded Run proposal/new grant, change selection, or open details; no background replay or Run resumption. | Runtime gateway | Error says what remains safe and what did not occur. |
| Ready for review | Valid structured draft returned. | Draft, citations, open questions, provenance, Run receipt. | Open side panel/full Project page; discard draft; re-run is a new Run. This is not Project-attention `result ready` until the product evidence floor is met. | Runtime Run manager | Announce readiness with citation/uncited count. |
| Cancelled/revoked | Person or policy ends Run. | Completed capture/output, cancellation receipt. | Review completed data if any; new attempt needs new grant. | Runtime Run manager | State whether execution/egress had already started. |

## Rules

- Progress belongs to a Run id, not to the current tab or HUD instance.
- Cancellation and browser close do not create an automatic retry. A retry is
  a new bounded Run proposal with policy rechecked and a fresh base revision
  where applicable; it returns to grant review rather than resuming or
  retargeting the historic Run.
- Invalid structured output enters Needs attention and has no save action.
- Compact HUD status must never replace the side-panel review or hide a
  material failure.

- The Run-local Needs attention and Ready for review labels are workflow
  states, not Project-attention reasons. A result enters Project result ready
  only through the evidence floor named above.
- A future observed external session cannot enter this state machine, reconnect
  as this Run, supply Run output, or be retroactively promoted into it. Any
  governed work informed by an external session starts as a new bounded Run
  with its own explicit selected context and grant.

## Cross-references

- [Run Grant](22-run-grant-and-egress-review.md)
- [Draft review](31-draft-review.md)
- [Sweep design error handling](../../specs/2026-08-13-sweep-wedge-v2-design.md)
