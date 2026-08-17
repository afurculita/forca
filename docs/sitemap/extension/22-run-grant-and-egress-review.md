---
page: 22-run-grant-and-egress-review
section: sweep
traces-to: product/11; architecture/05-permissions-security-and-egress.md; features/runtime-policy-and-consent; specs/2026-08-13-sweep-wedge-v2-design.md
covers: Resource scope, provider/model/budget, egress, grant lifecycle, and receipt
status: phase-3
---

# 22 — Run Grant and egress review

## Purpose

Before Sweep executes, the Runtime presents a reviewable Run Grant. It names
the exact captured Resources, executor, model, budget, local-versus-external
egress, duration, and intended local result. Approval permits one bounded Run;
it never gives an executor direct Project-write authority or permission to make
an external write.

## Grant review content

```text
Project: House
Resources: 7 captured Resources + any exact shared publication versions (ids, origins, and owners available to inspect)
Purpose: cited synthesis; optional question shown verbatim
Executor: local model or named external provider/model
Egress: local only | selected Resource payload leaves this device
Budget: stated token/cost/time limit; expiry: stated timestamp
Result: proposed draft and local Change Set; save remains separately confirmed
```

## State contract

| State | Trigger and visible state | Preserved data | Actions and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| Composing | Captures succeeded and a Run is requested. | Project id, immutable Resource ids/snapshots, question, request id. | Wait, edit source selection, or cancel. | Runtime Run manager | Loading status names that no executor has started. |
| Local-only review | Local executor selected; no network egress. | Exact Resource set, local executor/model, budget, expiry. | Approve, deny, or edit context/budget. | Runtime consent | State “stays on this device” in text, not just an icon. |
| External-egress review | Selected payload would leave the device. | Exact Resource set/payload summary, provider, model, classification, retention note, budget, expiry. | Approve one Run, deny, or return to selection; changes invalidate this review. | Runtime consent | Separate warning landmark; readable resource count, provider, model, and cost/time. |
| Approved | Runtime issued a scoped, time-bounded grant. | Grant id, decision, scope snapshot, expiry, audit receipt. | Start/observe Run; revoke before execution where feasible. | Runtime authority | Announce approval and expiry; receipt is navigable. |
| Denied | Person or policy rejects request. | Selection/question and deny receipt; no egress/execution. | Edit scope and create a new request, or close. | Runtime authority | Explicitly state “nothing was sent.” |
| Expired | Clock reaches expiry before or during authorization. | Original request, expiry receipt; no new authority. | Re-review and approve a new grant. | Runtime authority | State expiry and focus the Re-review action. |
| Revoked | Person cancels/revokes an active grant. | Receipt, completed outputs, remaining selection. | Runtime cancels pending work; any retry is a new bounded Run proposal with a new grant. | Runtime Run manager | Confirm revocation and any already-completed effect. |
| Dispatch failure | Executor cannot start after approval. | Grant receipt, selection, question; no unreported egress. | Create a new bounded Run proposal and re-review/grant; never automatically replay or resume the failed dispatch. | Runtime gateway | Explain whether anything was sent; no automatic replay. |
| Completed receipt | Run ended, succeeded or failed. | Actor, Resources, provider/model actually used, budget result, timestamps, result reference. | Open review, inspect receipt, or create a new Run. | Runtime audit | Receipt is structured, searchable, and announced. |

## Non-negotiable rules

- Local read and local capture do not imply external egress. Every external
  provider/model run requires its own fresh review.
- The extension has no credentials and never calls a provider directly. The
  Runtime brokers credentials and records the actual executor/provider chain.
- Scope is Resource ids and immutable capture snapshots, not “this tab,” “this
  Project,” a Team/Organization library, or an origin wildcard. Any scope,
  model, provider, or budget change creates a new request. A shared-domain item
  is an exact selected publication version; its source-domain classification
  and egress policy further restrict the Run Grant.
- Approval authorizes execution only. An output is a draft/Change Set; saving
  to the local Project is handled on page 32. No provider external write is in
  this flow.
- A terminal Run receipt is not Project-attention `result ready` by itself.
  That state appears only after Runtime confirmation plus the validated,
  addressable Change Set or Artifact receipt for the expected revision and
  policy.

## Cross-references

- [Project workbench copilot](../../product/11-project-workbench.md)
- [Source tray](20-source-tray.md)
- [Sweep progress](30-sweep-flow.md)
- [Permissions and egress](../../architecture/05-permissions-security-and-egress.md)
- [Scoped Knowledge Domains](13-scoped-knowledge-domains.md)
