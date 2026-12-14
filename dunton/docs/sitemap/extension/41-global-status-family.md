---
page: 41-global-status-family
section: errors
status: current-platform-contract
lifecycle: current
successor: ../architecture/03-local-runtime.md and ../architecture/05-permissions-security-and-egress.md
phase: 1 onward
---

# 41 — Global Status Family

## Purpose

The global status family is the small, stable vocabulary a Dunton host may
show on open or in its chrome. It describes platform health without treating
the browser, a provider, or a legacy cloud service as the source of truth.
It does not replace the precise in-flow result on [40](40-errors-resilience.md).
Its global health severities are not a second Project-attention icon system:
when a policy block appears in Project attention, it renders as its concrete
reason under `decision required` according to
[product/04](../../product/04-reentry-brief-and-attention-inbox.md).

Every status has a **severity**, an **owner**, and an **effect**. The same
fault must not look healthy in one surface and blocking in another.

| Family | Owner | Host effect | User wording |
| --- | --- | --- | --- |
| `healthy` | Runtime confirms transport, pair, and store baseline. | Normal entry. | “Connected to Dunton Desktop.” |
| `notice` | Non-blocking fact: update available, optional executor absent, or no Project bound. | Keep the relevant local flow usable. | State the fact and optional next step. |
| `degraded` | A capability is temporarily unavailable but local Project work remains safe. | Disable only that capability. | “Runs unavailable; capture and re-entry still work.” |
| `action_required` | User must repair pairing, storage, policy, or a migration before a scoped capability can proceed. | Block that capability, not unrelated Project reads. | State the exact repair path. |
| `blocked` | Local policy or grant deliberately refuses a request. | Do not offer a disguised retry. In Project attention it is a reason under `decision required`, not a sixth icon state. | “This request is not permitted.” |
| `recovering` | Runtime is checking or migrating a durable operation, or reconnecting the exact still-live Run. | Show bounded progress and last confirmed state; never imply that a terminal Run resumed. | “Checking local Project…”. |

## Status matrix

| Code | Severity | What it means | What stays available | Recovery owner |
| --- | --- | --- | --- | --- |
| `runtime_unavailable` | degraded | Native Messaging transport or Runtime process cannot be reached. | Host UI and unsent selection. | Desktop/pairing. |
| `pairing_required` | action_required | Runtime does not recognize this host installation. | Read-only UI without Runtime data. | User completes Desktop pairing. |
| `protocol_incompatible` | action_required | Versioned protocol cannot safely negotiate. | No Runtime operation. | Update the named host or Runtime. |
| `project_store_healthy` | healthy | Selected Project is readable, current, and writable only under approved requests. | Normal scoped work. | None. |
| `project_store_locked` | action_required | Store is locked, another operation holds it, or access was revoked. | Other unaffected Projects; no write to this Project. | User/runtime repair. |
| `project_migration_required` | action_required | Stored format needs explicit compatible migration. | Read-only inspection if safe. | User reviews migration. |
| `project_store_recovery` | recovering | Runtime is verifying/recovering an interrupted local operation. | Confirmed prior revision; no speculative write. | Runtime, with visible result. |
| `capture_guard_active` | notice | Current page is sensitive or unsupported for capture. | Project selection and other eligible pages. | User changes selection. |
| `policy_restricted` | blocked | Capability policy disallows the requested local read/write/execution/credential/egress action. | Capabilities not named by the rule. | User narrows request or changes approved policy. |
| `grant_required` | action_required | Scope exists in policy but needs a fresh, time-bounded grant. | Local UI and non-privileged Project views. | User reviews/grants exact scope. |
| `grant_expired` | notice | Previous grant ended as promised. | No further privileged operation under it. | User may create a new grant. |
| `egress_unavailable` | degraded | A permitted remote route cannot be reached. | Local Project and local executor routes. | Provider/network; user may change route. |
| `provider_not_configured` | notice | Optional executor is not installed/configured. | Capture/re-entry and other local work. | User chooses/configures an executor when needed. |
| `provider_rate_limited` | degraded | Executor has declared a safe retry time. | Existing Run review; no dispatch on that route. | Provider/time; no manual hammering. |
| `run_active` | healthy | Durable Run continues in the Runtime. | Reopen/review/cancel according to its grant. | Runtime. |
| `run_attention_required` | action_required | Run needs a decision after failure, expiry, cancellation, result validation, or an unverifiable source fact. | Review of its durable state with reason and last verified time. | User may propose a new bounded retry, request a new grant, or discard; it never resumes a terminal Run. |

## Rendering rules

```text
Runtime unavailable · capture is not sent
[ Open connection health ]

Grant required · “Sweep” needs execution + local-model egress until 15:42
[ Review request ]
```

- Show the narrowest truthful status. `egress_unavailable` is not “offline”;
  `policy_restricted` is not an error; `project_store_locked` is not a lost
  Project.
- Do not expose provider credentials, filesystem paths, web payloads, or raw
  diagnostics in chrome. Settings may reveal a user-safe diagnostic reference.
- Do not use status color alone. Each state has an icon, word, concise fact,
  and accessible announcement.
- Status has no automatic side effects: it cannot reconnect, migrate, renew a
  grant, re-run a provider, or commit a Change Set.
- If more than one condition applies, chrome shows the highest-severity issue
  and a count; the status detail lists every affected boundary.

## Surface states

- **HUD/side panel/New Tab:** compact current status, with a route to Settings
  or the current flow’s error detail. A sensitive-page guard is contextual,
  not a global red alert.
- **Project re-entry:** show store/recovery state before offering restoration;
  never present stale restoration as current.
- **Run review:** show provider, grant, and lifecycle state together. A Run
  can be active while a different provider route is degraded.
- **Dunton Desktop:** owns pairing, Runtime process, update, and repair
  controls. Browser hosts only request those flows.

## Non-goals

This is not an HTTP-status translation, a Notion connection dashboard, or a
provider marketing surface. Optional integrations arrive after the Phase 3
Run contract and receive their own scoped status rows.
