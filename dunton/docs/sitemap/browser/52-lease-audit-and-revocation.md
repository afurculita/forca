---
page: 52-lease-audit-and-revocation
section: runs-and-leases
status: proposed
phase: 6
delivery-sequence: 4
---

# 52 — Lease audit and revocation

## Purpose

Show the Project, originating named space, backing Profile, Run, capability
scope, duration, and actions of every browser lease in an audit view, and make revocation available at every moment a
lease is active ([product/09](../../product/09-browser-contexts-and-routing.md)
§ Agent and integration boundary). A grant a person cannot find is a grant they
cannot withdraw.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Opening the audit view, clicking an active-lease indicator in browser chrome, or reviewing a completed Run. |
| Visible content | Active leases first, then historical ones. Each names Project, originating named space, backing Profile, Run, executor, capability scope, target, grant time, expiry, and the actions actually taken under it. |
| Allowed actions | Revoke an active lease; inspect the action log; open the Run; export nothing — the log is read-in-place. |
| Identity and route | Every entry names its originating space and backing Profile. Entries are never aggregated across Profiles in a way that obscures which identity or space was used. |
| Preserved data | Audit records are Runtime-owned receipts and outlive the lease. They record actions and scope, never page bodies, cookies, form values, or credentials. |
| Durable owner | The Runtime owns the audit record; browser core owns enforcement and revocation. |
| Recovery / next state | `active → revoke → immediate stop → Run notified`; `expired → historical entry retained`; `revoked → indistinguishable in safety result from expired`. |
| Focus / accessibility | A conventional log surface: keyboard-navigable, chronologically ordered, with revocation reachable in one action from any active entry and its effect announced. |

## Required states

- **No leases** — the expected steady state; say so plainly rather than showing
  an empty table.
- **Active lease** — visible here **and** in browser chrome; both surfaces
  offer revocation and must never disagree about whether a lease is live.
- **Action log** — what the Run actually did under the lease: navigations,
  fills, submits, downloads, uploads ([53](53-brokered-browser-actions.md)).
- **Revoked** — immediate cessation; the Run is told; the entry records who
  revoked and when.
- **Expired** — automatic; no renewal prompt appears at the moment of expiry,
  because an expiring lease is the worst moment to ask for a new one.
- **Multi-fault** — a revoked lease during a degraded Runtime must not look
  healthy in one surface and blocking in another.
- **Historical** — retained per the person's local policy and inspectable long
  after the Run ends.

## Boundaries

The audit view is not analytics and not telemetry: nothing here is sent
anywhere. It never records page content or credentials. Revocation never
requires a reason, never asks the person to reconsider, and is never delayed by
a Run's in-flight work.

## UX laws

- **Fitts's Law** — revoke is the panic action. One target, large, reachable
  from anywhere a lease is visible.
- **Serial Position Effect** — active leases first, always. History is
  secondary and can be chronological.
- **Miller's Law** — an action log grows quickly. Group by lease and by action
  kind so "what did it actually do?" is answerable in one pass.

## Open challenges

- **B10 — lease visibility** (primary): the audit view and the chrome
  indicator are two faces of the same problem and must never disagree.
- **B13 — settings density**: where the historical log lives.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Let a person find every grant they have made, see exactly what was
> done with it, and end it in one action.
>
> **Layout.** Active leases at the top with revoke inline; history below. The
> chrome indicator from **B10** must be rendered alongside, showing the two
> surfaces agreeing.
>
> **Content.** The empty state (the expected steady state — design it as a good
> outcome). One active lease with a live action log: navigations, a form fill,
> a submit, a download. One expired lease. One revoked mid-Run, recording who
> revoked and when. One refused action logged with its boundary. And a
> multi-fault case: a revoked lease during a degraded Runtime, which must not
> look healthy in one surface and blocking in another.
>
> **Audience.** Someone who granted a lease an hour ago and has just thought
> better of it.
>
> **Variations.** Three log densities — a summary timeline, a per-action table,
> and a grouped-by-kind view. Judge by "can I tell whether it submitted
> anything?"
>
> **Must hold.** Revocation requires no reason, offers no reconsideration, and
> is never delayed by in-flight work. Expiry never prompts for renewal at the
> moment of expiry. The log records actions and scope, **never page bodies,
> cookies, form values, or credentials**. Nothing here is sent anywhere.

## Contract links

- [state contract](state-contract.md)
- [51 — Browser lease grant](51-browser-lease-grant.md)
- [53 — Brokered browser actions](53-brokered-browser-actions.md)
- [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md)
