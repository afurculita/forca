---
title: Dunton — Browser agent Runs — architecture
type: architecture
app: dunton
feature: browser-agent-runs
status: draft
date: 2026-09-11
surface: browser + Runtime
---

# Architecture — Browser agent Runs

Specifies a general site-acting Run against
[ADR-0029](../../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md)'s
typed browser capabilities and
[ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md) P5's
conjunctive authority.

## 1. Where it sits

```text
Person chooses task, Profile, targets, mode (ADR-0033)
        │
        ▼
Run Grant  ∧  Runtime policy  ∧  Browser Lease (exact targets)
        │
        ▼
Agent Gateway ──► integrated harness (ADR-0008)
        │                 │ asks for typed capabilities only
        ▼                 ▼
Typed browser capabilities ──► agent tabs in the Profile's Browser Context
```

A Browser Agent Run is not a Feature Verification Run. ADR-0029's Development
Sessions verify a developer's own origin under frozen criteria. This Run acts
on ordinary sites the person is signed in to.

## 2. Capability staging

| Stage | Verbs | Gate |
| --- | --- | --- |
| 1 | `browser.read_visible`, `browser.read_background`, `browser.navigate` | This charter |
| 2 | `browser.fill`, `browser.submit` | A later ADR (open question Q1) |
| 3 | `browser.download`, `browser.upload`, `credential.use` | Later ADRs; `credential.use` also needs the Secrets contract |

ADR-0029's side-effect rule holds at every stage: sign-in, MFA, purchases,
deletion, and uploads are blocked or asked, never silent.

## 3. Lifecycle and control

Reuse the Run states in
[product/05](../../product/05-runs-review-and-merge.md):
`queued → preparing → working → blocked → reviewing → completed`, with
`failed` and `cancelled`.

| Control | Effect | State |
| --- | --- | --- |
| Steer | New instruction revision; the harness abandons its current plan before its next action | stays `working` |
| Queue | Instruction appended; applied at the next step boundary | stays `working` |
| Stop | Current step ends; all Leases released | `cancelled` |
| Take over | Person acts in the agent tab; Lease paused | `blocked` until handed back |

Each control is a Runtime request with a receipt. None widens the Grant.

## 4. Background tabs and observation

Agent tabs open in the chosen Profile's Browser Context
([ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md))
with a locked viewport. They never take window focus. Observation uses the
accessibility snapshot first and a screenshot as fallback. Both carry
`untrusted_web_content` and cannot become instructions.

## 5. Effort and long-horizon mode

Effort sets model settings, step limit, and wall-clock limit. The long-horizon
mode (Aside's "Ultrabrowse") raises those limits for multi-site research. The
Runtime enforces every limit; the harness cannot extend its own.

## 6. Child Runs

A Run may start Worker Runs
([ADR-0006](../../decisions/ADR-0006-steward-and-isolated-workers.md)). Each
gets its own Lease and a Grant that is a subset of the parent's. Stopping the
parent stops every child.
