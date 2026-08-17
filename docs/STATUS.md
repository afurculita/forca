# Status

**Date:** 2026-08-17

**Stage:** Browser/extension MVP scaffold; companion installation and pairing
architecture documented; per-browser UI validation ongoing
**DPPS:** v0.1.0-draft

## Accepted direction

- Chromium browser base.
- One platform with two surfaces: Dunton Browser and Dunton for Chrome.
- Arc-like instant workspace switching, generalized into durable Projects.
- Local files and web resources are first-class peers.
- Dunton owns canonical Project state.
- Portable folder/package format.
- Native Runtime for files, Git, local models, background work, and agent runtimes.
- Resident Project Steward plus isolated Worker Runs.
- Project attention is an accepted, derived Project-local presentation of
  named facts—not a durable task/agent state or authority. Its five-state,
  freshness, evidence, and recovery rules add no implementation-queue item.
- A future Herdr observed external session is separately gated by RFC-0002:
  person-selected, device-local, read-only evidence only, never a portable
  Binding or Run. The D5-B compatibility/threat-model spike has not run and
  creates no product code, state, UI, or feature-queue item.
- Provider integrations through MCP, ACP, native SDKs/protocols, or explicit projections.
- Provider conversations are first-class Project Resources and tab-capable
  Browser Views; provider Projects remain explicit bindings/projections, not
  canonical Project stores (ADR-0017).
- Project Knowledge is a per-Project, derived library over portable records:
  direct capture/note intake is easy, local indexing can be automatic, and
  generated findings remain source-backed review proposals (ADR-0018).
- The later Browser command box is a Project-bound knowledge entry point:
  local recall stays local, exact human changes receive Runtime receipts, and
  model-backed chat becomes a visible Thread plus bounded Run rather than a
  hidden global assistant (ADR-0021).
- Later Organization and Team Knowledge Domains are governed shared sources
  linked explicitly to Projects. Project releases create reviewable,
  attributable publication versions; availability is never ambient model
  context (ADR-0019).
- Portable Project packages are the durable exit path. Later Destination
  Bindings make Notion and other systems replaceable export/mirror/import
  adapters with declared fidelity, review, receipts, drift, and recovery—not
  second canonical stores or implied bidirectional sync (ADR-0020).
- The canonical Project folder is a later **Open Project Vault**: ordinary
  local programs can work on declared human files, and the Runtime reconciles
  safe external edits with receipts, review, conflict, and recovery. It is not
  a destination projection or a generic sync peer (ADR-0022).
- Native Project-file inspection is an accepted later-stage shared workflow:
  typed Runtime results can list, search, preview, compare, and report status
  only within a named Project Root; they never expose a raw handle or make a
  file ambient model/Run/egress context. V1 remains bounded to safe text/image
  preview and direct Root scanning; no Runtime API or host UI is implemented
  yet (ADR-0010, ADR-0022, ADR-0023).
- Later-stage code work uses named **Code Environments** and bounded **Coding
  Runs**: an Environment expresses a Project's intended code target, while a
  Run resolves a selected attachment and records its target, Root, revision,
  and review path. This is an accepted later-stage model; it adds no DPPS
  schema, Runtime API, native file or code-editing surface, VS Code integration,
  or Agent Host implementation (ADR-0023).
- A VS Code companion and Agent Host Protocol adapter are explicitly **parked**:
  they are not feature-queue work or a generic harness exception. Only the
  bounded Phase 0 research spike and objective reopening gate in ADR-0008 may
  reconsider them; no product adapter, live Agent Host UI, or persistent host
  state exists.
- Shared Project UI separated from browser-core authority through typed
  BrowserHost and Runtime contracts.
- Browser-native parity is required for every shipped shared Project workflow:
  the Browser mounts the same Project surface through native UI and direct
  Runtime IPC rather than running the MV3 extension.
- Dunton for Chrome MVP scaffold: MV3 side panel/New Tab, explicit capture,
  Working Set restore, local portable Project store, and Native Messaging
  Runtime. The development installer discovers recognized browsers and writes
  only exact-origin registrations; consumer release will package that logic in
  Dunton Desktop and retain browser-approved extension installation.
- Later Site Lenses are first-party, explicit, source-anchored host-local
  presentation adapters. They begin after Sweep and do not create ambient page
  access, durable Project state, or model egress.

## Surface map

Every current doc in `product/`, `architecture/`, and `roadmap/` (plus
`DUNTON.md` and each `sitemap/*/README.md`) carries a `surface:` frontmatter
tag (founder decision, 2026-08-13 — tags instead of splitting the active
corpus into per-surface trees). Archived wedge material retains its tag for
provenance:

| Tag | Meaning | Docs |
| --- | --- | --- |
| `platform` | Shared by both surfaces (ADR-0002) | DUNTON.md, product/00–07 and 10–15, architecture/00–15, roadmap/00–02 |
| `extension` | Dunton for Chrome only | product/08, sitemap/extension/ |
| `browser` | Dunton Browser only | product/09 (named browsing spaces, Profile isolation, identity-stable Windows, safe link routing, and Glance), sitemap/browser/, features/glance/ |
| `historical-wedge` | Superseded research-copilot era; raw material, not plan | [archive/research-copilot/](archive/research-copilot/) |

`sitemap/` is the one deliberate per-surface tree (founder decision,
2026-08-15). A sitemap page *is* a screen in exactly one host, and the two
surfaces need structurally different state contracts: the extension contract
begins at an explicit user action, while the browser contract must resolve a
RoutePlan **before** navigation and record which of browser core and Runtime
validated each step. Tagging alone cannot keep two contradictory contracts
apart in one folder. The shared corpus stays tagged, not split.

Untagged folders: `decisions/` (ADRs are platform-scoped; ADR-0011 leans
extension), `specs/dpps-v0.1/` (platform), `features/` (per-work-item, each
charter states its own scope), `research/` (historical inputs). The wedge→
platform feature re-derivation is tracked as the
[`wedge-rederivation`](features/wedge-rederivation/README.md) work item.

## Docs vs code ledger

Where each documented component actually stands on disk. Statuses:
**implemented+tested** (src + passing test suite), **implemented** (src, no
tests), **drafted** (types/contracts only), **stub** (README placeholder),
**spec only** (no code).

| Component | Spec anchor | Status |
| --- | --- | --- |
| Dunton for Chrome MVP (side panel, New Tab, capture, Working Set) | [product/08](product/08-dunton-for-chrome-mvp.md) | implemented — `apps/extension/`, no build step; `tabGroups` permission declared but unused |
| Native Messaging Runtime host | [architecture/03](architecture/03-local-runtime.md) | implemented — `apps/runtime/bin/dunton-runtime-host.mjs` (JavaScript; Rust preference unresolved, see open decisions) |
| Runtime protocol (7 request types) | [architecture/03](architecture/03-local-runtime.md) | implemented+tested — `packages/protocol/` |
| Portable Project store (DPPS-compatible, `~/.dunton/`) | ADR-0005 | implemented+tested — `packages/project-store/`; no Open Vault watcher, external-edit reconciliation, or Obsidian-compatible document profile |
| Dev installer + browser discovery (exact origins) | ADR-0011 | implemented+tested — `packages/installer/` (CLI dev form; Dunton Desktop not started) |
| Runtime service | ADR-0007 | implemented+tested — `packages/runtime-core/`; capability broker, consent, audit, and egress policy **not started** |
| Workshop tracker (internal technical spike) | ADR-0013, [architecture/08](architecture/08-workshop.md) | implemented+tested — local deterministic tracker draft, explicit install/disable, portable Task records, and typed Runtime protocol. It is **not** an early Forgehouse product commitment; bounded Author Runs, generic module blocks, connector policy, and scheduling are **not started**. |
| Forgehouse Craft catalog + Project use | ADR-0014, [architecture/08](architecture/08-workshop.md) | specified, very late — one Craft may be added independently to multiple Projects; conditional Profile adapter grants, catalog, rollout, and rollback come only after core Project, Run, capability, audit, portable-format, and composition systems mature. |
| Typed work products, Project Knowledge, and context layers | [product/10](product/10-outcome-led-project-home.md), [product/12](product/12-project-knowledge.md), [architecture/10](architecture/10-context-and-capability-layers.md) | specified — Project Brief/Report/Deck Artifact roles, Project Knowledge Library and reviewable intake, Connections → Bindings → Run Grants, source-backed Project Memory, Quick actions, and declarative Skills are **not started**. |
| Knowledge-aware command surface | [architecture/14](architecture/14-knowledge-aware-command-surface.md), [browser sitemap 07](sitemap/browser/07-knowledge-aware-command-box.md), ADR-0021 | specified, later-stage — no Knowledge query/change-draft IPC, conversational Run, or command-box/Thread handoff exists in the current Runtime or UI. |
| Scoped Organization/Team knowledge and publication | [product/13](product/13-scoped-knowledge-domains.md), [architecture/12](architecture/12-knowledge-domains-and-publication.md), ADR-0019 | specified, Phase 7 — collaboration control plane, entitlement, Knowledge Links, immutable publication versions, revocation, and shared-format evolution are **not started**. |
| Portable interchange and Destination Bindings | [product/14](product/14-project-export-and-sync-destinations.md), [architecture/13](architecture/13-portable-interchange-and-destination-projections.md), ADR-0020 | specified, later-stage — current DPPS package export is the baseline; no generic import/projection Runtime API, Notion adapter, delivery receipts, or destination cloud write exists. |
| Open Project Vault and external editing | [product/15](product/15-open-project-vaults-and-external-editing.md), [architecture/15](architecture/15-open-project-vaults-and-external-change-reconciliation.md), ADR-0022 | specified, later-stage — current Project folders are inspectable, but no watcher, file-change inbox, external-edit receipt/reconciliation, or formal DPPS Vault profile exists. |
| Project Shares, Outposts, and Change Sets | ADR-0015, [architecture/09](architecture/09-project-composition.md) | proposed — snapshot sharing, derived Scratch Projects, generalized review/merge receipts, and DPPS format evolution are **not started**. |
| BrowserHost / Runtime typed contracts | ADR-0010, ADR-0012, [architecture/07](architecture/07-browser-first-platform.md) | drafted — `packages/browser-contracts/src/index.ts` now models Profile-backed/disposable/restricted contexts and RoutePlan resolution; no host implementation exists |
| Named browsing spaces, Profile isolation, identity-stable Windows, safe link handoff, and Glance | [product/09](product/09-browser-contexts-and-routing.md), [Glance charter](features/glance/README.md), ADR-0012 | spec only — real-host proof is still required for persistent/private contexts, Window containment, Profile loss, extension-created Views, and Glance restore |
| Shared Project UI | [product/11](product/11-project-workbench.md), [browser workbench](sitemap/browser/17-project-workbench-copilot.md) | drafted — `packages/ui/src/project-surface-contracts.ts` defines the host-neutral Project-surface seam; no shared components or adapters exist yet |
| Project attention and evidence-led review presentation | [product/04](product/04-reentry-brief-and-attention-inbox.md), [product/05](product/05-runs-review-and-merge.md), [browser Project Home](sitemap/browser/03-new-tab-project-home.md) | specified — the vocabulary, freshness, evidence floor, and retry presentation are accepted; no attention projection, Run/review UI, or Runtime support exists yet |
| Site Lenses (first-party reader and discussion adapters) | ADR-0016, [architecture/11](architecture/11-site-lenses.md) | specified, gated — no code; begins only after Sweep and uses an explicit, read-only host-local projection rather than ambient page access |
| Domain model package | [architecture/07](architecture/07-browser-first-platform.md) | stub — `packages/domain/` README only |
| Dunton Browser core | ADR-0001, [architecture/07](architecture/07-browser-first-platform.md) | spec only — `apps/browser/` is an architecture-boundary README; native shared-Project-UI parity is specified but unimplemented |
| Agent Gateway + adapters (Codex, Claude SDK, OpenCode, ACP, …) | ADR-0008, [architecture/04](architecture/04-agent-gateway.md) | spec only — VS Code/AHP is explicitly parked behind ADR-0008's Phase 0 and stability gate; no companion, governed-Run adapter, observed-session adapter, or Agent Host UI exists |
| Herdr observed-session attachment | [RFC-0002](rfcs/RFC-0002-project-attention-and-external-agent-sessions.md) | accepted boundary only — D5-B has not run; no adapter, pairing state, observation data, UI, DPPS field, or feature-queue work exists |
| Provider Project bindings + LLM conversation tabs | ADR-0017, [browser sitemap 06](sitemap/browser/06-llm-conversation-tabs.md), [19](sitemap/browser/19-provider-project-binding.md) | specified, later-stage — no provider adapter, conversation persistence, or Browser core implementation yet |
| Capability verbs, consent, audit, egress control | ADR-0007, [architecture/05](architecture/05-permissions-security-and-egress.md) | spec only |
| Steward + isolated Worker Runs | ADR-0006 | spec only |
| Events, sync, and branching | [architecture/06](architecture/06-events-sync-and-branching.md) | spec only |
| DPPS v0.1 | ADR-0005, ADR-0009 | draft spec + schemas/examples/validator — `specs/dpps-v0.1/` (validator is not a secure importer; see its KNOWN_LIMITATIONS) |
| Dunton Desktop (consumer installer/pairing) | ADR-0011 | spec only |

## Open decisions

- Dunton trademark clearance and filing strategy.
- Exact Chromium integration path for the earliest browser shell.
- Local Runtime language and process topology; Rust is preferred but not finalized.
- Sync architecture and collaboration conflict semantics.
- First commercial authentication model for Codex and Claude integrations.
- Whether the first extension maps a Project primarily to a tab group, a window, or a hybrid.
- Scope of browser history captured into Projects by default.
- Whether, and how, a separate Project activity record should be explicitly
  captured without becoming cross-Profile browser history.
- Default privacy and cloud-egress posture for local indexes.
- Whether DPPS should use JSON Schema alone or add a normative TypeScript/Rust model package.
- Exact browser-host prototyping path before a Chromium distribution: Electron
  is acceptable only as a replaceable host spike, not as the extension-compatible
  default-browser foundation.
