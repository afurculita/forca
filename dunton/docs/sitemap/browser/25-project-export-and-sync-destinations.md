---
page: 25-project-export-and-sync-destinations
section: interoperability-and-destinations
status: proposed
phase: 4
traces-to: product/14; architecture/13; ADR-0020; dpps/11
---

# 25 — Project export and sync destinations

## Purpose

Let a person take durable Project work elsewhere without making a destination
the source of truth. From **Share & sync**, they can export a lossless portable
Project, mirror a selected scope to Notion or another adapter, import selected
external material for review, or manage a proven sync peer. This page owns the
full native Browser configuration, preview, delivery, drift, and recovery
experience; it does not promise that any generic provider supports two-way
sync.

**Open Project Vault** is intentionally outside this surface. It opens a
specified-future bounded device-local editing view and reconciles that view
back into the canonical Project through [26](26-open-project-vault.md); it
does not create a portable package, Projection Binding, foreign import, or
sync peer.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person chooses **Export Project**, **Mirror to…**, **Import from…**, uses a command such as “mirror this to Notion,” opens an active-destination card, follows a delivery receipt, or responds to drift/recovery. |
| Visible content | Current Project and frozen source revision; chosen scope; destination and adapter/profile version; capabilities; exact/transformed/reference-only/redacted/omitted counts; target location; change plan; approval/receipt; baseline/drift/conflict and recovery state. |
| Allowed actions | Choose scope and export mode; select/reconnect/rebind a destination; inspect mapping/fidelity; preview; confirm a one-off export or narrow delivery policy; pause/resume/retire; review a remote change as import; inspect per-item receipt/conflict. |
| Identity and route | A Destination Binding is a Project Binding, never a named browsing space, Browser Context, or Profile record. A Profile Connection is shown only when the adapter needs it; it does not select a browser identity or authorize a Run outside the bounded delivery. |
| Preserved data | DPPS package and Project records are Runtime-owned; destination configuration/receipts use the later interoperable format; Connection credentials and volatile host state remain Profile/device-local; browser placement is local View state. |
| Durable owner | Runtime forms the snapshot, validates policy/capability, executes/receipts transfers, and imports only proposals. Browser core presents the flow and independently validates any navigation to an external target. |
| Recovery / next state | `unconfigured → choose scope/destination`; `needs_connection → reconnect`; `preview_ready → approve or change scope`; `active/syncing → receipt`; `drift/conflict → import, overwrite-after-preview, detach, or resolve`; `partial/failed → inspect per-item retry`; `moved/deleted → locate, recreate, or retire`. |
| Focus / accessibility | Focus enters at the operation heading, scope picker, plan heading, or recovery heading; counts and disposition labels are text, not color-only; confirmations name exact target/data; Escape returns to the invoking Project surface without committing. |

## Required states

- **Choose operation and scope** — distinguish **Export once**, **Mirror**,
  **Import/Pull**, and **Connect sync peer** before an account picker. Scope
  options are Full portable Project, Project Knowledge, selected records, or a
  Report/release/Artifact. A linked Team/Organization Library is not silently
  added; domain exports are separate curator flows. **Open Project Vault** is
  a separate local-editor/reconciliation route in [26](26-open-project-vault.md),
  never a fifth destination operation.
- **Command handoff** — a command can prefill a clearly visible Project-owned
  item selection or desired destination, but it opens this plan before account
  choice, scope approval, egress, or any external write. Command text never
  creates a Destination Binding or a generic “sync now” effect.
- **Portable export** — choose `thin`, `standard`, or `archive` and a folder or
  `.duntonproject` destination. The manifest shows included/excluded paths,
  redactions, hashes, roots, and policy-safe recovery. No cloud Connection is
  implied.
- **Destination capability and mapping** — name what the adapter can really
  create/read/update/archive, whether it carries attachments/relations,
  detects conflicts, or supports a change feed. Show mapping profile/version
  and fallback for unsupported records: portable attachment/link, explicit
  redaction, or omission with a reason.
- **Preview and approval** — presents the frozen Project revision plus creates,
  updates, unchanged items, transformations, redactions, omissions, and remote
  archive/delete proposals separately. A mirror is Draft → Preview → Commit;
  it uses Connection → Binding → time-bounded Run Grant only for the named
  destination action.
- **Active destination** — an active card reports target, last safe receipt,
  source revision, mapping, scope, next allowed delivery, pause control, and
  pending local changes. A scheduled mirror is a narrow delivery policy, not a
  background account permission.
- **Drift, conflict, and remote disappearance** — remote-only edits are drift;
  concurrent source/remote edits freeze as conflict; moved/deleted/revoked
  targets pause. Offer **Import selected changes**, **Update destination from
  this Project** after preview, **Locate/rebind**, **Recreate**, or **Retire**.
  None of these can delete/archive canonical Project work.
- **Receipt and partial recovery** — show each external object ID/link, remote
  revision, disposition, redaction/omission reason, idempotency result, actor,
  approval, timestamp, and safe retry. A retry repeats an identical verified
  operation only; it does not expand scope or egress.

## Notion adapter expectation

Notion is an ordinary named destination, not a privileged workspace. An initial
`notion.knowledge-v1` profile is normally an outbound materialized mirror of
selected Resources, Memory, Decisions, Tasks, Artifacts, Runs, and eligible
publication versions into pages/databases. Each visible target record retains
Dunton ID, kind, source revision/hash, provenance link, mapping profile,
classification, and status/expiry. A Notion edit creates drift until the person
explicitly imports it as a reviewed proposal or overwrites the projection after
preview. The portable DPPS package remains available throughout.

## Automation boundary

| Automatic only after a narrow approved delivery policy | Always reviewed |
| --- | --- |
| deterministic source snapshot/delta, mapping validation, hashing, idempotent retry, capability/status refresh, receipt, delivery of already-approved matching updates | connection/target selection; first commit; broader scope/recipient/category; mapping or adapter upgrade; semantic rewrite; foreign import into canonical records; conflict resolution; remote delete/unpublish; Team/Organization export outside domain policy |

## Boundaries

- A destination is an explicit Projection Binding, distinct from provider
  Project Binding, origin-to-space rule, Connection, Knowledge Link, and sync
  peer.
- “Everything” means all durable, policy-permitted Project work; it never
  includes secrets, sessions, caches, live membership/ACLs, or unentitled
  shared-domain content. Every omission is stated.
- A normal document/provider object is a projection. Only a DPPS-aware peer
  with revisions, tombstones, conflict, and deletion semantics may be called
  bidirectional sync.
- The specified-future local Project Vault is neither a Projection Binding nor
  a destination. It has no remote target or DPPS peer, and its external-editor
  changes return only through the Runtime-owned reconciliation review in
  [26](26-open-project-vault.md).
- This is Phase 4 architecture. The Browser page does not authorize a Notion
  adapter, cloud write, background sync, or persistent Projection format today.

## Design direction

Materialize **B20 — Export and destination-sync clarity** separately from the
specified-future **B21 — Open Vault and reconciliation clarity**. Compare a
scope-first flow, a destination-first flow, and a diff-first flow. Each must
make clear what leaves Dunton, what is represented/lost, whether the action is
one-time or ongoing, and how a person gets back to a safe local Project after a
remote problem. A nearby Vault state must make equally clear that nothing has
left Dunton. It must feel like ordinary project handoff—not a generic admin
console or a deceptive one-click sync toggle.

## Contract links

- [Project export and sync destinations](../../product/14-project-export-and-sync-destinations.md)
- [Portable interchange architecture](../../architecture/13-portable-interchange-and-destination-projections.md)
- [DPPS export/import](../../specs/dpps-v0.1/11-export-import-and-conformance.md)
- [Browser state contract](state-contract.md)
- [Provider Project binding](19-provider-project-binding.md)
- [Knowledge-aware command box](07-knowledge-aware-command-box.md)
- [Open Project Vault](26-open-project-vault.md)
