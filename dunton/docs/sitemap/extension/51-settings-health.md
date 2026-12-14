---
page: 51-settings-health
section: panels
status: current-platform-contract
lifecycle: current
successor: ../product/08-dunton-for-chrome-mvp.md and ../architecture/05-permissions-security-and-egress.md
phase: 1 onward; Desktop repair controls in Phase 2
---

# 51 — Settings & Local Health

## Purpose

Settings is the diagnostic and repair home for Dunton’s local platform. It
separates **health facts** from **authority choices**: a green Runtime is not
permission to capture, run a model, use a credential, or send data out.
Browser hosts can show the panel, but Dunton Desktop owns pairing, Runtime
installation/update, and repairs that need OS authority.

## Panel model

```text
LOCAL HEALTH
✓ Runtime transport   connected · protocol v1
! This extension       pairing required          [ Pair in Desktop ]
✓ Project store        Kitchen research · revision 42

AUTHORITY & EXECUTION
  Capture guards       2 pages excluded in this session
  Grants               no active egress grant
  Executors            local model unavailable   [ Diagnose ]

DATA & ABOUT
  Local Projects       /chosen location · inspect
  Activity             open local receipts
  Runtime              version · last self-check
```

Rows use an icon, word, exact fact, last-check time where meaningful, and one
safe action. A row never reports only color and never offers a speculative
“fix all.”

## Health rows and state coverage

| Row | Healthy | Degraded/action-required states | Allowed action |
| --- | --- | --- | --- |
| Runtime transport | Connected; negotiated protocol version. | Unreachable, restarting, malformed frame, protocol incompatible. | Re-test; open Desktop repair/update. |
| Host pairing | This extension/browser is paired to the named Runtime. | Required, revoked, host identity changed. | Start/revoke pairing in Desktop. |
| Project store | Selected Project readable; current revision/schema known. | No Project selected, locked, missing, unreadable, migration required, recovery running. | Choose/locate, inspect, explicitly migrate or recover. |
| Later Project Vault | Runtime/Desktop can open the selected Project's canonical local folder and report explicit managed-root/base/reconciliation state. | Not configured, editor unavailable, Project folder/root moved, bounded scan failed, protected change, or reconciliation conflict. | Open the exact Vault/review or Desktop repair; never a global sync toggle, broad filesystem permission, or destination substitute. |
| Capture safeguards | Guard policy loaded; optional-origin permissions reported. | Current page blocked, permission declined, batch/content limit reached. | View reason; change selection/request only needed origin. |
| Local policy | Policy version loaded and enforceable. | Policy unavailable, corrupt, or request denied. | Inspect reason; repair policy only through its approved flow. |
| Grants | Current active grants summarized by capability/scope/expiry. | Required, expired, revoked, or no longer matches request. | Review a new exact request; revoke an active grant. |
| Egress routes | Local route and explicitly configured remote routes described separately. | Remote network unavailable, endpoint rejected, egress blocked by policy. | Diagnose route or request scoped grant; never enter credentials in a host UI. |
| Executors/providers | Installed local executor/version; optional remote executor availability. | Not configured, unauthenticated, rate limited, invalid response. | Open executor setup/diagnostic; choose another route only on a new Run. |
| Later destinations | Each Destination Binding names target, adapter/mapping, last receipt, and pause state. | Connection revoked, target moved/deleted, mapping capability changed, drift/conflict, partial delivery. | Open the exact plan/receipt; reconnect, rebind, inspect, pause, or retire—never a global sync toggle. |
| Run recovery | No stranded Runs, or active durable count is shown. | Attention required after timeout, cancellation, result validation, recovery, or an unverifiable source fact. | Open the exact Run; reconnect only if it is still live, otherwise propose a new bounded retry with fresh revision/policy checks, cancel, or discard. |
| Later observed Herdr session | No row exists before RFC-0002 D5-B and a later charter. Afterwards, a person may explicitly select, pair/authenticate, and read one local source/session for one Project; it shows only source-attributed allow-listed status metadata and last verification. | Source/session missing, unauthenticated, incompatible, malformed, stale, disconnected, or identifier-reused. | Inspect, repair/reconnect the local attachment, detach, or user-requested Open in Herdr when available; never start, message, pause, approve, interrupt, or import raw output. |
| Activity/audit | Local receipt store readable. | History unavailable/corrupt or retention action pending. | Open details; run explicit repair. |
| Updates | Host and Runtime compatibility known. | Update available, compatibility block. | Update named component; no silent protocol downgrade. |

## States

- **All baseline-local:** Runtime, pairing, and selected Project store are
  healthy. Optional executors may still be absent; do not label the whole
  product unhealthy.
- **No Runtime:** Capture/restore UI states make clear that no Runtime-backed
  action can proceed. Pairing/installation route is present; user data is not
  claimed saved.
- **Paired but store issue:** connection remains healthy while one Project is
  locked/missing/migrating. Other Projects are not implied broken.
- **Policy/grant block:** show the capability and scope class that is refused,
  not a provider-branded error. Provide inspect/request-new-grant, never a
  toggle that silently broadens scope.
- **Provider route issue:** distinguish local model unavailable, remote route
  unreachable, auth/configuration issue, rate limit, and invalid result. Each
  preserves the Project; only the affected execution route is unavailable.
- **Recovery in progress:** show last confirmed durable revision/Run state and
  a bounded check. On failure, route to [40](40-errors-resilience.md).
- **Later Vault issue:** distinguish a local editor/workspace/reconciliation
  problem from Project-store recovery, destination drift, a Profile issue, or
  a provider route. Preserve the canonical Project and route to the exact
  [Vault review](15-open-project-vault.md); do not treat it as background sync.
- **Later observed-session issue:** this is not available now. When a later
  charter authorizes it, an unverifiable observed session fails closed to
  decision required with an unverified-since time and an attributed source
  label. It never presents as a current Run, monitoring/working claim, or
  result-ready outcome, and it never silently replaces a reused identifier.
- **Multiple issues:** order by action-required > degraded > notice; retain a
  count and details so a high-priority pairing error does not conceal a store
  recovery issue.

## Controls and non-controls

Settings may expose: local Project location/inspection, host pairing state,
Runtime diagnostics, selected optional executor configuration, explicit grant
review/revocation, UI preferences, and links to local audit history.

When the specified-future Vault capability exists, Settings may expose its
support/health fact and a link to the selected Project's canonical-folder Vault
recovery.
It must not reveal raw editor-process state or grant the extension arbitrary
filesystem access.

Settings must not expose: browser-history import, persistent all-sites access,
cookie/password/form-data access, raw secret fields in the extension, a global
“allow AI” switch, or a cloud sync promise. Egress and credentials stay
separate from local read/write permissions and are granted per request.

Settings also must not turn an observed-session row into a terminal or
agent-control panel. Labels/reasons remain literal source-attributed text; the
row cannot execute external content, create a link-derived action, or reveal
raw output, commands, paths, or credentials.

## Relationship to global and in-flow state

The compact family in [41](41-global-status-family.md) links here for
diagnosis. This page tests and repairs dependencies; it does not auto-retry an
in-flight capture, Run, or Project write. Those recoveries stay on
[40](40-errors-resilience.md), with the durable receipt recorded in
[50](50-activity-history.md). The specified-future Vault's local health and
reconciliation route is [15](15-open-project-vault.md).
