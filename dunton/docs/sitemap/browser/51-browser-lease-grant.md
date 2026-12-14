---
page: 51-browser-lease-grant
section: runs-and-leases
status: proposed
phase: 6
delivery-sequence: 4
---

# 51 — Browser lease grant

## Purpose

The only door between a Run and a human Profile. A person may grant a
revocable, time-bounded lease to a selected tab or group in one named browsing
space; proof gate B requires that the lease UX make **originating space,
Profile, target, duration, and revocation unmistakable**.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A Run requests access to a specific tab or group in a named human browsing space, having exhausted what a disposable context can do. |
| Visible content | The Project; the **originating named space and backing Profile by name**; the Run and its executor; the exact target tabs or group; the capability scope; the duration; and what happens at expiry. |
| Allowed actions | Grant; deny; narrow the target; shorten the duration; grant once versus for this Run's lifetime. |
| Identity and route | The originating human space and backing Profile are **named in the approval**. There is no lease that does not name both, and no lease that covers "whatever is active" or an entire Project. |
| Preserved data | The grant and its receipt are Runtime-owned audit records. The lease itself is browser-local enforcement state. Raw storage is never in scope. |
| Durable owner | The Runtime records the grant and receipt; browser core enforces the lease. `authority` is `both`, and neither may infer the other's approval. |
| Recovery / next state | `requested → reviewed → granted with expiry`; `denied → Run reports the boundary`; `granted → active → expired or revoked`; `expired → no silent renewal`. |
| Focus / accessibility | A modal decision with focus trapped for its duration, every field readable, and the grant action never the default-focused control. Expiry and revocation are announced. |

## Required states

- **Requested** — the full disclosure set is visible before any action is
  possible.
- **Fresh grant required** — a Run cannot access a human browsing space without
  a fresh, visible lease. A previous lease never carries over.
- **Granted** — active, with expiry visible in browser chrome
  ([02](02-browser-chrome-anatomy.md)) for as long as it lasts.
- **Denied** — the Run is told the boundary and must not retry with a wider
  target or a different phrasing of the same request.
- **Narrowed** — the person reduces target or duration before granting; the
  reduced scope is what is recorded.
- **Expired** — access ends automatically. Expiry and revocation are
  indistinguishable in their safety result.
- **Revoked mid-Run** — immediate; the Run is told and must stop cleanly
  ([52](52-lease-audit-and-revocation.md)).

## Boundaries

A lease never conveys cookies, profile storage, raw credentials, or a DevTools
endpoint. It is not a capability upgrade for the Run's other work — local read,
Project write, execution, credential use, and cloud egress remain separate
approvals that never inherit from one another. A lease is never granted by
policy, by a saved rule, by a Steward, or by a prior grant; only a person grants
one.

## UX laws

- **Von Restorff Effect** — this is the single most consequential dialog in the
  product. It should not look like anything else in it.
- **Hick's Law, deliberately relaxed** — this is the one place where *more*
  deliberation is correct. Narrowing target and duration before granting should
  be easy to reach, not hidden behind "advanced".
- **Miller's Law** — Project, space, Profile, Run, executor, target, scope,
  duration: eight facts. Chunk them or the person will grant without reading.
- **Peak–End Rule** — expiry and revocation are the end of this experience and
  must feel as safe as the grant felt deliberate.

## Open challenges

- **B10 — lease visibility** (primary, safety-bound): persistent chrome band vs
  toolbar chip with countdown vs window-frame treatment.
- **B6 — modal ergonomics**: shares the folder's other interruptive register.
- **B2 — identity indicator**: the Profile named in the grant must be the same
  visual object as the one in the chrome.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make granting an agent access to a human Profile a decision the
> person understands completely, and can withdraw instantly afterwards.
>
> **Layout.** A focused modal, plus its persistent chrome indicator — design
> both together, because proof gate B requires them to agree.
>
> **Content.** The full disclosure set: Project; **named space and Profile by
> name**; Run and executor; the exact target tabs or group; capability scope; duration; and
> what happens at expiry. Show the narrowing controls (reduce target, shorten
> duration) as first-class, and render the **denied** state where the Run
> reports the boundary.
>
> **Audience.** Someone who has read about agents doing unexpected things and
> needs this dialog to answer "what exactly can it do, and for how long?"
>
> **Variations.** One variation per **B10** option for the persistent
> indicator, each paired with the same grant modal. Render each indicator at
> grant time, mid-lease, and thirty seconds before expiry.
>
> **Must hold.** The grant action is never the default-focused control. A fresh
> lease is required every time — no carry-over. Expiry and revocation are
> indistinguishable in safety result. Never conveys cookies, profile storage,
> raw credentials, or DevTools. No policy, rule, Steward, or prior grant can
> issue one; only a person can.

## Contract links

- [state contract](state-contract.md)
- [50 — Run Browser Context](50-run-browser-context.md)
- [52 — Lease audit and revocation](52-lease-audit-and-revocation.md)
- [Permissions, security, and egress](../../architecture/05-permissions-security-and-egress.md)
- [Implementation sequence — proof gate B](../../roadmap/00-implementation-sequence.md)
