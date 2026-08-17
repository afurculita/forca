---
page: 12-project-knowledge
section: project-knowledge
status: proposed-phase-2
phase: 2
traces-to: product/12; architecture/10; ADR-0018; product/11
---

# 12 — Project Knowledge

## Purpose

Give Dunton for Chrome the shared Project Knowledge Library from Project Home,
the side panel, and a user-summoned HUD. It makes a bound Project's sources,
Memory, Decisions, cited outputs, and review-needed proposals discoverable and
easy to keep. It is not browser chrome, a generic chat panel, a history
harvester, or a new extension-owned Project store.

Chrome remains a host: the Runtime owns all durable Project Knowledge writes,
indexing, policy checks, and receipts. The Browser later gives the same shared
contract a native central library; neither host changes the Project data model
or consent boundary.

Later, Organization/Team publication versions appear through a separate
entitlement-checked Knowledge Link contract in [13](13-scoped-knowledge-domains.md).
They remain owned shared references, not a new extension store or ambient Run
context.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person opens **Knowledge** from Project Home/side panel/HUD, uses a later command-style Project input, searches a bound Project, or chooses **Keep in Project** from an explicitly eligible capture, selected answer/finding, or reviewed Run result. |
| Visible content | Bound Project; query/filters; source/type/status; provenance, actor/Run, confidence/freshness, selected count; exact intended save; proposed-review count; and Runtime availability. |
| Allowed actions | Browse/search existing Project records; open source/provenance; explicitly capture/keep a source or selection; save a note; accept/reject/edit/supersede a proposal; select already-kept records for a future Run or destination plan; where supported, open the selected Project's local Vault; inspect receipt or recovery. |
| Preserved data | Project records and receipts survive extension restart in the Runtime. Query, filters, HUD placement, and unsubmitted note draft are local presentation state. |
| Durable owner | Runtime confirms Resource/Memory/relationship writes and local indexes. Chrome only obtains `activeTab` or selected-tab access after the exact user action; it cannot report success before the Runtime receipt. |
| Recovery / next state | `unbound → choose Project`; `empty → capture/note`; `pending → receipt/failure`; `proposal → Review`; `Runtime unavailable → repair/retry`; `Run context → Source Tray/Grant`. |
| Focus / accessibility | Focus enters Knowledge heading/search; capture confirmation and proposal review use labelled landmarks and text statuses; Escape closes only the invoked temporary surface and restores the invoker. |

## Required states

- **Unbound / empty** — no default Project is inferred. The person chooses a
  Project or explicitly captures an eligible source after binding.
- **Library and search** — results preserve record type, status, source, Run,
  and freshness. A local query is not egress and does not turn history, page
  text, a provider chat, or all open tabs into Project context.
- **Command-style handoff** — a later input can **Find** locally, prepare a
  visible typed **Change** draft, or pass an explicit **Ask** to the existing
  Source Tray/Run Grant. It is shared Project UI, not a fake Chrome omnibox or
  a direct model/chat control.
- **Keep in Project** — distinguishes exact-source capture, user-authored note,
  and proposed finding. A direct source capture uses the existing safe target,
  permission, and Runtime validation flow; metadata/indexing/deduplication may
  follow automatically only after its receipt.
- **Review** — agent, Thread-import, or automation-produced claims arrive as
  source-backed proposed Memory or Change Set entries. A person accepts,
  rejects, edits, or defers them; no generated semantic claim is silently
  accepted.
- **Use in a Run** — the UI passes only explicitly selected existing Knowledge
  references to the Source Tray. A future model/executor, egress, or browser
  action remains subject to its own Run Grant and does not inherit from opening
  Knowledge.
- **Later export/mirror selection** — selected Project-owned records can hand
  off to [14](14-project-export-and-sync-destinations.md) for scope, mapping,
  fidelity, and external-write review. A linked Team/Organization result does
  not become exportable merely because it is visible in the Library.
- **Specified-future Vault handoff** — the selected Project can open
  [15](15-open-project-vault.md) for its declared human-authored local editing
  surface. External editor changes remain uncommitted until the Runtime shows
  the reconciliation Change Set and a person reviews its exact Project effect;
  this is not a destination mirror, foreign import, or sync peer.

## Boundaries

- No persistent `<all_urls>` permission, ambient capture, transcript reading,
  history collection, provider control, or hidden model context.
- Project Knowledge is Project-scoped. Profile preferences, cookies,
  credentials, extension storage, and account connections are not part of it.
- Local indexes are rebuildable. Chrome does not maintain a competing Project
  database and never silently imports/merges a provider's memory.
- Later recurring or model-assisted organization is explicitly enabled per
  Project and returns reviewable proposals/receipts; it does not run as an
  unbounded extension background task.
- Organization/Team Knowledge Domains are later shared sources with their own
  membership, publication, withdrawal, and context-selection rules. A Chrome
  account or Profile never makes one appear by inference.
- A destination receives a previewed projection and receipt. A remote edit is
  an explicit provenance-bearing import proposal, never an extension-side
  merge into Project Knowledge.
- A Project Vault is a later device-local editing view, not a Chrome profile,
  extension store, destination, import source, or peer. Chrome cannot read its
  files or commit its changes; [15](15-open-project-vault.md) owns the typed
  Runtime reconciliation handoff.
- A command-style intent is local presentation state until the Runtime returns
  a receipt or Change Set. It never turns a typed request into an implicit
  provider/model call, Team/Organization write, or external destination write.

## Design direction

Materialize **C11 — Knowledge intake and review** with specified-future
**C14 — Open Vault and reconciliation clarity** in Project Home, side panel,
and the temporary HUD. Compare a compact direct-keep confirmation, a persistent
Review inbox, an expandable library, and a plainly local Vault handoff while
keeping the source/proposal/accepted distinction clear. A later command-style
route may make local recall and typed change preparation fast, but do not fake
a Browser tab strip or an available chat composer before the Run gate.

## Contract links

- [Project Knowledge product contract](../../product/12-project-knowledge.md)
- [Capture a Resource](04-capture-resource-and-reentry.md)
- [Context pickers](11-context-pickers.md)
- [Source Tray](20-source-tray.md)
- [Scoped Knowledge Domains](13-scoped-knowledge-domains.md)
- [Project export and sync destinations](14-project-export-and-sync-destinations.md)
- [Open Project Vault](15-open-project-vault.md)
- [Extension state contract](state-contract.md)
