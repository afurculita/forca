---
page: 16-project-knowledge
section: project-and-profile-context
status: proposed
phase: 5
delivery-sequence: 1
traces-to: product/12; architecture/10; ADR-0018; product/11
---

# 16 — Project Knowledge

## Purpose

Make a Project's useful memory and evidence easy to find, keep, and review in
the native Browser. **Project Knowledge** is how a person understands one
Project: a Project-scoped search and review surface over existing Resources, accepted/proposed Memory, Decisions,
Tasks, Artifacts, cited Run output, and Relationships. It is not a global AI
memory, a second Project store, a Profile preference, or a claim that every
open tab is already context.

Later, this same surface can make permitted Organization/Team publication
versions discoverable through clearly labelled Knowledge Links. Those
shared-domain references remain separate from Project-owned Knowledge; page 18
owns their entitlement, publication, and withdrawal contract.

The surface is reachable from Project Home, the Project rail/workbench, a
command, and a direct **Keep in Project** action on an eligible source,
selection, answer, search result, or Run finding. It makes the durable result
of that action obvious before anything is written. In the rail, Knowledge sits
beside Home as chrome (**B24**) — no heading, no count, nothing to close, and a
fixed position that does not move as the working set grows — never a third
list of collected tabs.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person opens Project Knowledge, searches within an active Project, invokes a knowledge-aware command, chooses **Keep in Project**, or follows a Knowledge Inbox/receipt link. |
| Visible content | Project name/objective; query and filters; result type/status; source, actor/Run, confidence/freshness, expiry/supersession where present; selected count; and review-needed/automation status. |
| Allowed actions | Search/browse; open source/provenance; explicitly keep a source/selection; save a note; propose/edit/accept/reject/supersede a knowledge statement; select existing records for a bounded Run or destination plan; where supported, open the selected Project's local Vault; pause a named automation; open exact receipt/recovery. |
| Identity and route | Project, named space, and backing Profile remain separately legible. Opening Knowledge never changes a Window's space/Profile, Browser Context, RoutePlan, provider Binding, or current page. |
| Preserved data | Existing Project records and receipts are Runtime-owned. Query, filters, scroll position, and unopened result panels are local View state. Rebuildable index state is never the only copy of knowledge. |
| Durable owner | Runtime writes Resources, Memory, relationships, receipts, and policy records. Browser core owns presentation and validates any browser target/permission needed for a capture. |
| Recovery / next state | `no Project → Project Home`; `empty → explicit keep/note`; `indexing/unavailable → retain confirmed data + retry/repair`; `proposal → review`; `duplicate/conflict/stale → inspect or resolve`; `Run context → source/grant review`. |
| Focus / accessibility | Focus enters the Knowledge heading or search field; results announce type/count rather than color alone; source/provenance is keyboard reachable; Escape closes transient details and restores the invoking control. |

## Required states

- **No Project / empty Knowledge** — explains that Project Knowledge consists
  of explicitly kept sources, notes, Memories, Decisions, and outputs. It
  offers a one-step route to Project Home or a current eligible capture; it
  never guesses a Project from tabs, history, account, or page text.
- **Browse and search** — blends Sources, Remembered statements, Decisions,
  Outputs, and Review items while keeping type, provenance, status, and
  freshness visible. A local search may rank candidates but does not send the
  query or records to a model by opening the surface.
- **Command handoff** — a local command query can open Knowledge with its
  Project/scope/query intact. A command change draft shows the same source,
  target, revision, and review facts as an inline Knowledge edit; an **Ask**
  handoff moves only explicitly selected records to the Run/Thread path.
- **Keep source / selection / note** — says precisely whether the operation
  captures a Resource, saves a note Resource, or creates a proposed finding.
  Direct user capture remains the normal browser permission + Runtime policy
  path; the resulting source is indexed and duplicate-checked automatically
  only after a receipt.
- **Knowledge Inbox** — lists proposed Memory, relationships, tasks,
  summaries, stale-source flags, contradictions, and Run Change Set entries.
  Each proposal names sources, actor/Run, confidence, and exact durable effect;
  acceptance, rejection, deferral, edit, and supersession are explicit.
- **Accepted / superseded / expired / rejected** — historical statements stay
  inspectable and link to their replacement or expiry reason. A confidence
  score is evidence metadata, never a truth badge.
- **Duplicate, related, stale, or conflicting** — the Runtime may calculate
  candidates automatically, but it shows the proposed relationship and never
  silently merges, deletes, archives, or changes accepted meaning.
- **Agent or automation result** — a bounded Run or explicitly configured
  automation can prepare a Knowledge Change Set and index/metadata work. Its
  semantic outputs remain in Review; it has no automatic authority to accept
  Memory, update a Decision/Brief, write externally, or use a Profile
  Connection without its normal Grant.
- **Use in a Run** — selected Knowledge entries become an exact candidate
  context list. The next screen names those Resource/Memory ids, executor,
  egress, and budget before a Run Grant; nothing in Knowledge creates model
  access or injects context into a provider Thread.
- **Later shared-domain handoff** — Organization/Team results are available
  only through a policy-checked Knowledge Link and show owner/version/source
  before a person can pin, capture, or select them. They do not change the
  current Project's Memory or enter a Run by merely being searchable.
- **Export/mirror selection** — selected Project-owned Knowledge can open the
  scope review in [25](25-project-export-and-sync-destinations.md). A linked
  Team/Organization result does not gain redistribution rights merely because
  it is selected; the plan shows any reference-only/redacted/omitted result
  before an external write.
- **Specified-future Vault handoff** — the selected Project can open
  [26](26-open-project-vault.md) for declared human-authored local material.
  An external editor change does not become Project Knowledge until the Runtime
  shows its reconciliation Change Set and the person reviews the exact effect.
  This local path is not a destination projection, foreign import, or sync
  peer.

## Automation boundary

| May happen automatically after an explicit save or accepted change | Must remain visible and reviewed |
| --- | --- |
| local index rebuild; canonical URL/hash/metadata; duplicate/related-source and freshness candidates; source links; receipt/re-entry materialization | semantic Memory acceptance; Decision/Brief mutation; archive/delete; cross-Project Share; external publish; selected context sent to a model/service; enablement or change of an automation policy |

Recurring or model-assisted organization is later-stage. It must name its
Project, trigger, engine, budget, capabilities, egress, and recovery, then
return a bounded Run/result rather than becoming background authority.

## Boundaries

- A live page, browser history entry, Lens projection, provider Thread, and
  search query are not Project Knowledge until a person uses the appropriate
  explicit capture/import/keep path.
- Provider Project/Thread binding does not grant automatic transcript import,
  provider continuation, or Knowledge population. Any provider use follows
  Connection → Binding → Run Grant when needed.
- Project Knowledge never creates an origin-to-space rule, transfers cookies
  or credentials, or treats a Profile preference as evidence about the Project.
- This page is a native Browser presentation of shared Project semantics. It
  does not give the Browser a second Project database or loosen Runtime policy.
- Organization/Team Knowledge Domains are later collaboration sources, not a
  Profile or provider binding; see page 18 instead of extending this page into
  an implicit hierarchy.
- A destination is an explicit Projection Binding. It receives a previewed
  representation and receipt; a remote edit returns only through an explicit
  provenance-bearing import/review path.
- A Project Vault is an explicitly opened device-local editing view, not a
  destination, import source, or synchronization peer. Its externally edited
  material returns only through [26](26-open-project-vault.md)'s Runtime-owned
  reconciliation review.
- A knowledge-aware command is a View-local interaction route, not a generic
  knowledge write. It uses the same Runtime receipt or Change Set lifecycle as
  Knowledge and becomes a Thread only for an approved model-backed exchange.

## Design direction

Materialize **B18 — Knowledge intake and review** with the specified-future
**B21 — Open Vault and reconciliation clarity**. Show an ordinary browsing
state beside an invoked Knowledge surface, then a direct keep confirmation, an
agent-produced proposal batch, and a local-editor reconciliation handoff. Make
the difference between *source kept*, *proposal waiting for review*, *external
edit awaiting reconciliation*, and *accepted Project knowledge* legible
without colour alone or a dense database interface.

Materialize **B25 — Knowledge presence** alongside B18: an omnibox origin
tick, margin anchors on a kept passage, a one-time arrival whisper, and
tab-rail ticks are composable, page-local cues that a page is already kept —
only one of the six board-catalogued answers is an actual tab. Every cue opens
the same page record: kept date, citing claims, in-review status, and
changed-since-kept, never a different summary depending on which cue was
clicked.

## Contract links

- [Project Knowledge product contract](../../product/12-project-knowledge.md)
- [Project workbench copilot](17-project-workbench-copilot.md)
- [Knowledge-aware command box](07-knowledge-aware-command-box.md)
- [Scoped Knowledge Domains](18-scoped-knowledge-domains.md)
- [LLM conversation tabs](06-llm-conversation-tabs.md)
- [Provider Project binding](19-provider-project-binding.md)
- [Project export and sync destinations](25-project-export-and-sync-destinations.md)
- [Open Project Vault](26-open-project-vault.md)
- [Browser state contract](state-contract.md)
- [ADR-0018](../../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md)
