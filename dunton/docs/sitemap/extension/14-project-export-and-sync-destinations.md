---
page: 14-project-export-and-sync-destinations
section: project-export-and-destinations
status: proposed
phase: 4
traces-to: product/14; architecture/13; ADR-0020; dpps/11
---

# 14 — Project export and sync destinations

## Purpose

Give the current Chrome surface an honest entry into portable export and later
external destinations without pretending the extension owns a cloud sync
engine. From Project Home, side panel, or the invoked HUD, a person can start
an export, choose a destination scope, inspect a Runtime-produced plan, and
open a destination's receipt/recovery state. The Runtime owns every durable
write, external connection use, delivery, and import proposal.

**Open Project Vault** is deliberately outside this page. That specified-future
local workflow opens a bounded device-local editing view and reconciles it
through [15](15-open-project-vault.md); it does not create a package,
Projection Binding, foreign import, or sync peer.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person chooses **Export Project**, **Mirror to…**, **Import from…**, or an active-destination health/receipt item. |
| Visible content | Project, selected scope, destination/adapter, capability/fidelity summary, frozen revision, plan counts, approval status, last receipt, and precise recovery. Chrome never renders a fake native sync status from a page session. |
| Allowed actions | Start/continue the Runtime flow; choose allowed scope; inspect the plan and receipts; approve/cancel an exact one-off action; pause, retry the same safe operation, reconnect, or open full details in Project Home/Browser when available. |
| Preserved data | Portable Project/export and later Projection records are Runtime-owned; overlay/HUD placement is transient; Connection credentials, cookies, and external page state remain outside extension storage. |
| Durable owner | Runtime validates policy, produces the snapshot/plan, commits delivery, records receipts, and stages foreign imports as proposals. The extension only invokes and renders typed Runtime state. |
| Recovery / next state | `unconfigured → choose operation`; `needs_connection → Desktop/Profile connection repair`; `preview_ready → confirm or adjust`; `active → receipt`; `drift/conflict/partial → inspect details, import/overwrite-after-preview/detach`; `disconnected → rebind/recreate/retire`. |
| Focus / accessibility | Focus enters at operation/scope/receipt heading; exact/transformed/reference-only/redacted/omitted status is textual; a confirmation names Project, target, and external-write effect; Escape closes the temporary extension surface without committing. |

## Required states

- **Explicit handoff** — Project Home and Knowledge can offer **Export** or
  **Mirror** for a selected scope; they do not directly write Notion, infer an
  account, or add live-page content to the package. Their separate **Open
  Project Vault** entry goes to [15](15-open-project-vault.md), never to an
  account picker or destination plan.
- **Runtime plan** — show Full portable Project, Project Knowledge, selected
  records, or a Report/Artifact; then show target, mapping profile, frozen
  revision, creates/updates/unchanged, transformations, redactions, omissions,
  and any external archive/delete proposal.
- **Connection and approval** — a connected destination uses the later
  Connection → Destination Binding → time-bounded Run Grant path. The first
  commit, new destination, wider scope, mapping/adapter change, import, or
  remote delete remains a separate approval.
- **Receipt and health** — show receipt counts, destination link, time, source
  revision, mapping version, failures and retry/recovery actions. `syncing` is
  used only for a named Runtime operation, never for background extension work.
- **Drift/recovery** — remote edit, target move/delete, policy change, lost
  connection, partial delivery, or adapter capability change pause the
  destination. Local Project work remains intact. The extension can route to
  the corresponding reviewed Runtime action; it never silently import-merges
  or overwrites.

## Boundaries

- The extension remains neither a Notion client nor a generic cloud sync
  service. It does not store credentials, destination state, or a second copy
  of Project knowledge.
- A destination is a Projection Binding, not a provider Project Binding or a
  Chrome Profile/account relationship.
- A specified-future local Project Vault is neither a Projection Binding nor a
  destination. It has no remote target, connector, or peer protocol; local
  editor changes return only through the Runtime review in
  [15](15-open-project-vault.md).
- “Everything” is durable, policy-permitted Project content. Secrets,
  sessions, caches, live membership/ACLs, and unentitled Team/Organization
  material are excluded and named in the Runtime plan.
- A shared Knowledge Domain may be read from a Project, but only a later
  domain curator/policy flow can project its immutable publication versions.

## Design direction

Materialize **C13 — Destination delivery review** separately from
specified-future **C14 — Open Vault and reconciliation clarity**. Compare a
compact Project Home handoff, a side-panel scope-and-plan flow, and a
receipt/recovery-first flow. The result must make an external write and its
fidelity obvious while a nearby Vault state makes clear that nothing has left
the device. Both remain occasional project actions rather than a permanent
extension admin surface.

## Contract links

- [Project export and sync destinations](../../product/14-project-export-and-sync-destinations.md)
- [Portable interchange architecture](../../architecture/13-portable-interchange-and-destination-projections.md)
- [Extension state contract](state-contract.md)
- [Project Knowledge](12-project-knowledge.md)
- [Open Project Vault](15-open-project-vault.md)
