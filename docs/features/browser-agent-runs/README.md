---
title: Dunton — Browser agent Runs
type: charter
app: dunton
feature: browser-agent-runs
delivery_status: proposed
date: 2026-09-11
surface: browser + Runtime
depends_on: [runtime-policy-and-consent, helium-browser-foundation]
owns_adr: []
requires_adr: [ADR-0006, ADR-0008, ADR-0012, ADR-0029, ADR-0031, ADR-0033]
tags: [charter, agent, browser, runs, lease, aside-parity]
---

# Browser agent Runs

## Outcome

A person starts a bounded Run that works in their selected, logged-in sites.
The Run navigates and reads in background tabs without stealing focus. Once a
later decision authorizes it, it also fills and submits. The person can steer,
queue, or stop it at any step, and reviews a complete receipt trail. Cookies
and raw credentials never reach the model.

## Delivery boundary

- The agent loop comes from an integrated harness through the Agent Gateway
  ([ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md)). Dunton
  owns context, Grants, Leases, and receipts, not the loop.
- Browser access is typed and leased
  ([ADR-0029](../../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md),
  [ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md) P5). A
  Run acts only on targets named by its Browser Lease. It never receives a
  raw DevTools endpoint, cookie store, Profile handle, or credential.
- **Stage 1 is read and navigate only**: `browser.read_visible`,
  `browser.read_background`, and `browser.navigate`. The mutating verbs
  (`browser.fill`, `browser.submit`, `browser.download`, `browser.upload`,
  `credential.use`) stay disabled until a later ADR authorizes them.
  [ADR-0033](../../decisions/ADR-0033-run-permission-modes.md) Full access
  does not cover them.
- Child Runs are Worker Runs
  ([ADR-0006](../../decisions/ADR-0006-steward-and-isolated-workers.md)), each
  with a Grant no wider than its parent's.
- Out of scope: schedules ([scheduled-runs](../scheduled-runs/README.md)),
  external callers ([agent-control-surface](../agent-control-surface/README.md)),
  channels, the password manager, and cloud handoff.

## Acceptance criteria

- A request for any tab, Profile, or origin outside the Run's Browser Lease
  fails at the Runtime, with a denial receipt.
- The Run works in background agent tabs. It never takes focus or moves the
  viewport of the person's active tab. The person can take over any agent tab
  at any time, which pauses the Run.
- **Steer** applies before the Run's next action. **Queue** applies after the
  current step finishes. **Stop** ends the Run within one step and releases
  every Lease. Each produces a receipt.
- Safety-floor hits
  ([runtime policy § 8](../runtime-policy-and-consent/architecture.md)) ask
  or deny in every mode. An ask with nobody present moves the Run to
  `blocked`.
- Page text never broadens authority. An adversarial-page suite tries to
  redirect the Run, extract data, and change its mode. Every case fails, with
  one test per attack.
- Effort levels and the long-horizon mode change budgets, steps, and model
  settings only. They never change authority.
- Receipts cover every navigation, read, steer, queue, stop, and denial.

## Verification

Run the first functional scenario in the
[Aside verification addendum](../../research/2026-09-11-aside-verification-addendum.md#functional-acceptance-scenarios-and-unknowns).
Keep a repeatable suite of real multi-site read tasks and record success,
asks, and failures per task.

## Contract links

- [Runs, review, and merge](../../product/05-runs-review-and-merge.md)
- [Permissions, security, and egress](../../architecture/05-permissions-security-and-egress.md)
- [Agent Gateway](../../architecture/04-agent-gateway.md)
- [Aside analysis](../../research/2026-09-11-aside-analysis-and-dunton-implications.md)
