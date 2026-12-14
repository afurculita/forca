---
page: 53-brokered-browser-actions
section: runs-and-leases
status: proposed
phase: 6
delivery-sequence: 4
---

# 53 — Brokered browser actions

## Purpose

Navigation, form fill, submit, download, and upload are brokered through
explicit, revocable, time-bounded leases — never through a raw automation
endpoint ([roadmap Phase 6](../../roadmap/00-implementation-sequence.md)). This
page defines what a Run may ask for, what the person sees, and what is never
available at any privilege level.

## The broker boundary

An agent reaches browser functionality only through a capability broker that
turns intent into a reviewed command. The shared UI — and any agent behind it —
never obtains raw Chromium objects, filesystem handles, browser credentials, or
a DevTools endpoint
([architecture/07](../../architecture/07-browser-first-platform.md) § Host
boundary).

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A Run holding an active lease requests a browser action within its scope, naming its originating browsing space and leased target. |
| Visible content | The action, its target, the originating named space and any leased destination (with Browser-owned Profile label), and its result. Consequential actions — submit, download, upload — are individually legible, not summarized as "3 actions". |
| Allowed actions | Observe; interrupt a single action; revoke the whole lease; open the resulting page or file. |
| Identity and route | Every action runs in one leased Browser Context under the named target space. The Profile is derived locally by Browser Core, not supplied as agent route input. An action targeting anything outside that lease, including another Project space that shares the same Profile, is refused rather than renegotiated inline. |
| Preserved data | Downloads land in the leased Profile's storage and are attributed to the Run. Nothing becomes a Project Resource without a separate explicit capture. |
| Durable owner | Browser core executes and validates each command; the Runtime validates Project policy and records the receipt. `authority` is `both` for every action. |
| Recovery / next state | `requested → validated → executed → receipt`; `out of scope → refused, logged, Run informed`; `interrupted → clean stop, partial effect named`. |
| Focus / accessibility | Brokered actions never steal focus from the person. A consequential action produces an announcement, not a silent state change in a background tab. |

## Required states

- **Navigate** — within the leased target only; resolves an executable
  RoutePlan with one destination `contextId` like any other navigation.
- **Form fill** — visible; the fields written are logged; credential fields are
  out of scope entirely.
- **Submit** — the highest-consequence action here. Always individually
  logged, always interruptible before dispatch where the host can.
- **Download** — attributed to the Run and browser-owned destination context;
  visible in [61](61-project-aware-downloads.md). Profile display data does not
  become Project or Runtime metadata.
- **Upload** — names the exact local file; never a directory, never a glob, and
  never a file the Run selected without the person's involvement.
- **Refused** — out of scope, out of policy, or out of lease time. Refusal is
  logged and the Run is told the boundary.
- **Interrupted** — a person stops one action without revoking the lease.

## Boundaries

Never exposed at any privilege: cookies, profile storage, raw credentials, a
DevTools endpoint, Profile identifiers as Project data, or a general API that
enumerates browser storage or exports a session. External writes always use
prepare → review → execute → receipt. No persistent browser automation exists
outside a lease, and a lease's expiry ends all of it. A Steward may propose a
named-space route, but it cannot create bindings or convert a lease into
cross-space authority.

## UX laws

- **Von Restorff Effect** — submit, download, and upload are consequential and
  must break the pattern that navigation and fill establish. Summarizing them
  as "3 actions" defeats the entire surface.
- **Doherty Threshold, inverted** — a brokered action should be *legible*
  before it is fast. A person needs time to see a submit coming.
- **Law of Feedback** — every action produces a visible result, including
  refusals. A silent refusal teaches nothing.

## Open challenges

- **B10 — lease visibility**: brokered actions appear under the lease
  indicator's vocabulary.
- **B1 — shell geometry**: where a Run's activity surfaces without stealing the
  person's focus.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Show exactly what an agent is doing in a browser, action by action,
> with consequential steps individually legible and interruptible.
>
> **Layout.** An activity surface that never steals focus from the person's own
> work, paired with the lease indicator.
>
> **Content.** Each action kind rendered distinctly: navigate; form fill (with
> the fields written listed); **submit** — the highest-consequence action, shown
> with its interrupt affordance before dispatch; download attributed to the Run;
> and upload naming the **exact** local file. Plus a refused out-of-scope
> action, and a person interrupting one action without revoking the lease.
>
> **Audience.** Someone watching an agent operate in their browser for the
> first time, deciding whether they will ever do this again.
>
> **Variations.** Three activity registers — a live inline feed, a collapsed
> summary that expands on consequence, and a separate activity pane. Judge by
> "would I notice a submit before it happened?"
>
> **Must hold.** Consequential actions are individually legible, never
> summarized. Credential fields are out of scope entirely. Upload is never a
> directory or a glob. A request names an originating space and one leased
> target; it cannot reach another same-Profile space by proximity. Refusal is
> logged and the Run is told the boundary, never renegotiated inline. Never
> exposed at any privilege: cookies, Profile storage or identifiers as Project
> data, raw credentials, DevTools.

## Contract links

- [state contract](state-contract.md)
- [51 — Browser lease grant](51-browser-lease-grant.md)
- [52 — Lease audit and revocation](52-lease-audit-and-revocation.md)
- [Browser-first platform](../../architecture/07-browser-first-platform.md)
- [Agent gateway](../../architecture/04-agent-gateway.md)
