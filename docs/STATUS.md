# Status

**Date:** 2026-08-30

**Stage:** Browser/extension MVP scaffold; companion installation and pairing
architecture documented; per-browser UI validation ongoing
**DPPS:** v0.1.0-draft

## Accepted direction

- Chromium browser base.
- Helium core plus the matching platform-packaging repository is the selected
  Dunton Browser upstream. The first target is a pinned macOS Apple Silicon
  derivative; the fork, rebrand, endpoint cleanup, signing, updater, GPL source
  release, and security-rebase pipeline are not implemented yet (ADR-0027).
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
- Bookmarks are Profile-local browser data with a portable native tree plus a
  Profile Library sidecar: saving stays Chrome-identical, retrieval carries the
  power, and Library assist only suggests, under a single Profile-level
  content-indexing opt-in. Accepted later-stage model; it adds no DPPS schema,
  Runtime API, feature-queue item, or extension permission change (ADR-0025).
- **Dunton Bangs** resolve an explicit `!trigger query` alias into a validated
  HTTPS URL locally, before RoutePlan computation, from a pinned and validated
  catalogue plus Profile-local routes. The resolver's only authority is the
  destination URL; there is no query egress and no reserved command namespace.
  Accepted later-stage model; it adds no DPPS schema, Runtime API,
  feature-queue item, or extension permission change (ADR-0026).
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

- Dunton Protocol is the stable product contract, with divided authority
  between Project Service, Runtime, and Browser Core, a crash-safe
  `run.prepare`/`run.start` split, and no `run.retry`
  ([ADR-0031](decisions/ADR-0031-dunton-protocol-architecture.md), Decision A).
  Port count and stable `/1` promises are deferred to Work package A.
- Platform navigation adapters build one validated URL under evidence-classed
  controls and never reproduce platform results; launch proves Google, YouTube,
  X, and Amazon only
  ([ADR-0028](decisions/ADR-0028-platform-navigation-adapters.md)).
- Development Sessions attach to Browser-Core-classified origins, expose typed
  default-deny browser capabilities to agents, and carry Feature Verification
  Runs whose acceptance criteria are frozen before execution
  ([ADR-0029](decisions/ADR-0029-development-sessions-and-feature-verification-runs.md)).
- Attention Controls are a Profile-local gate that runs after RoutePlan, never
  routes, never inspects a page, and never diagnoses a person
  ([ADR-0030](decisions/ADR-0030-attention-controls-and-quiet-browsing.md)).

## Surface map

Every current doc in `product/`, `architecture/`, and `roadmap/` (plus
`DUNTON.md` and each `sitemap/*/README.md`) carries a `surface:` frontmatter
tag (founder decision, 2026-08-13 — tags instead of splitting the active
corpus into per-surface trees). Archived wedge material retains its tag for
provenance:

| Tag | Meaning | Docs |
| --- | --- | --- |
| `platform` | Shared by both surfaces (ADR-0002) | DUNTON.md, product/00–07 and 10–15, architecture/00–15, roadmap/00–03 |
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

## Decision coverage

Every non-constitutional accepted ADR has exactly one accountable charter in
the [decision coverage map](roadmap/03-decision-coverage.md). There are **zero
ownership gaps** as of 2026-08-20. Charter frontmatter separates singular
`owns_adr` accountability from multi-consumer `requires_adr` constraints, and
`npm run check:features` enforces owners, references, and dependency cycles.

Order below the committed queue is now the
[release order](roadmap/03-decision-coverage.md#release-order), a
reach-for-next ranking by unblocking power. Its rank 1 —
`dunton-protocol` Work package A — has no gate and can start immediately.

As of 2026-08-20 **no ADR is Proposed** — ADR-0015 and ADR-0024-note were the
last two and are now accepted, later-stage.

## Research awaiting decision

The [research disposition ledger](research/README.md) records two unapplied
items: deferred Project classification/General inbox, and provider workspace
anchors. Neither is accepted vocabulary, implementation scope, or queue work
until its named decision step lands.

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
| Project Shares, Outposts, and Change Sets | [ADR-0015](decisions/ADR-0015-explicit-project-composition.md), [architecture/09](architecture/09-project-composition.md) | accepted later-stage 2026-08-20 — snapshot sharing, derived Scratch Projects, generalized review/merge receipts, and DPPS format evolution are **not started**. Its first gate is freezing the Change Set contract once, since six accepted ADRs cite it. |
| BrowserHost / Runtime typed contracts | ADR-0010, ADR-0012, [architecture/07](architecture/07-browser-first-platform.md) | drafted — `packages/browser-contracts/src/index.ts` now models Profile-backed/disposable/restricted contexts and RoutePlan resolution; no host implementation exists |
| Named browsing spaces, Profile isolation, identity-stable Windows, safe link handoff, and Glance | [product/09](product/09-browser-contexts-and-routing.md), [Glance charter](features/glance/README.md), ADR-0012 | spec only — real-host proof is still required for persistent/private contexts, Window containment, Profile loss, extension-created Views, and Glance restore |
| Shared Project UI | [product/11](product/11-project-workbench.md), [browser workbench](sitemap/browser/17-project-workbench-copilot.md) | drafted — `packages/ui/src/project-surface-contracts.ts` defines the host-neutral Project-surface seam; no shared components or adapters exist yet |
| Project attention and evidence-led review presentation | [product/04](product/04-reentry-brief-and-attention-inbox.md), [product/05](product/05-runs-review-and-merge.md), [browser Project Home](sitemap/browser/03-new-tab-project-home.md) | specified — the vocabulary, freshness, evidence floor, and retry presentation are accepted; no attention projection, Run/review UI, or Runtime support exists yet |
| Site Lenses (first-party reader and discussion adapters) | ADR-0016, [architecture/11](architecture/11-site-lenses.md) | specified, gated — no code; begins only after Sweep and uses an explicit, read-only host-local projection rather than ambient page access |
| Domain model package | [architecture/07](architecture/07-browser-first-platform.md) | stub — `packages/domain/` README only |
| Dunton Browser core | ADR-0001, ADR-0027, [Helium foundation charter](features/helium-browser-foundation/README.md), [architecture/07](architecture/07-browser-first-platform.md) | Helium `0.16.2` is the proven current upstream base; resume Browser foundation product work. No Dunton fork, rebrand, endpoint cleanup, release pipeline, or native shared-Project-UI host exists yet. |
| Helium upstream baseline | [baseline charter](features/helium-upstream-baseline/README.md) | current macOS baseline `GO`: Helium `0.16.2` plus exact matching helium-macos commit `e03ee6d…`, using Attempt 14 build evidence plus the immutable direct functional follow-up. Attempt 14 remains sealed `FAILURE`; Run 02 remains optional. U1–U3 and derivative/public distribution remain separate. |
| Agent Gateway + adapters (Codex, Claude SDK, OpenCode, ACP, …) | ADR-0008, [architecture/04](architecture/04-agent-gateway.md) | spec only — VS Code/AHP is explicitly parked behind ADR-0008's Phase 0 and stability gate; no companion, governed-Run adapter, observed-session adapter, or Agent Host UI exists |
| Herdr observed-session attachment | [RFC-0002](rfcs/RFC-0002-project-attention-and-external-agent-sessions.md) | accepted boundary only — D5-B has not run; no adapter, pairing state, observation data, UI, DPPS field, or feature-queue work exists |
| Protected Profiles (Locked; Hidden and locked) | [RFC-0004](rfcs/RFC-0004-protected-profiles-and-hidden-browsing-spaces.md), [product/09](product/09-browser-contexts-and-routing.md), ADR-0012 | accepted boundary only — the five RFC-0004 gates (threat model, key proof, surface-leak audit, host lifecycle proof, comprehension research) have not run; no charter, UI, key material, DPPS field, or feature-queue work exists |
| Ephemeral browsing (Private and Guest windows) | [RFC-0007](rfcs/RFC-0007-project-scoped-ephemeral-browsing.md), [product/09](product/09-browser-contexts-and-routing.md), ADR-0012, [charter](features/ephemeral-browsing/README.md) | accepted, chartered as future browser work — the RFC-0007 host proofs (concurrent windows, no-space launch, orphan cleanup, re-lock quiescence, external effects, handoff containment, resource limits) have not run; not in the delivery queue, no UI or implementation exists |
| Guest-first link preview (two-stage link safety) | [RFC-0008](rfcs/RFC-0008-guest-first-safe-link-preview.md), [product/09](product/09-browser-contexts-and-routing.md), ADR-0012, [charter](features/guest-first-link-preview/README.md) | accepted, chartered as future browser work — the RFC-0008 host spike, typed RoutePlan verdict extension, and fatigue/comprehension research have not run; not in the delivery queue, no UI or signal implementation exists |
| Profile-local Personas (simultaneous site accounts) | [RFC-0009](rfcs/RFC-0009-profile-local-personas.md), [product/09](product/09-browser-contexts-and-routing.md), ADR-0012, [charter](features/profile-local-personas/README.md) | accepted, chartered as future browser work — the RFC-0009 gates (Chromium host proof, storage-isolation conformance, extension compatibility, mental-model research, wrong-account safety, lifecycle and loss, performance limits, contract review) have not run; not in the delivery queue, no UI or implementation exists |
| Dunton Bangs (browser-local direct search) | [RFC-0006](rfcs/RFC-0006-dunton-bangs.md), [ADR-0026](decisions/ADR-0026-browser-local-direct-search-bangs.md), [product/09](product/09-browser-contexts-and-routing.md), ADR-0012, [charter](features/dunton-bangs/README.md) | accepted, chartered as future browser work — the RFC-0006 gates (core route set and inclusion standard, completion/Route Card behavior, Profile-local schema and isolation, catalogue provenance and validation, licence verification) have not run; not in the delivery queue, no resolver, catalogue artefact, or UI exists |
| Provider Project bindings + LLM conversation tabs | ADR-0017, [browser sitemap 06](sitemap/browser/06-llm-conversation-tabs.md), [19](sitemap/browser/19-provider-project-binding.md) | specified, later-stage — no provider adapter, conversation persistence, or Browser core implementation yet |
| Capability verbs, consent, audit, egress control | ADR-0007, [architecture/05](architecture/05-permissions-security-and-egress.md) | spec only |
| Steward + isolated Worker Runs | ADR-0006 | spec only |
| Events, sync, and branching | [architecture/06](architecture/06-events-sync-and-branching.md) | spec only |
| DPPS v0.1 | ADR-0005, ADR-0009 | draft spec + schemas/examples/validator — `specs/dpps-v0.1/` (validator is not a secure importer; see its KNOWN_LIMITATIONS) |
| Dunton Desktop (consumer installer/pairing) | ADR-0011 | spec only |

## Open decisions

**Carried from adopted ADRs.** These are open by design, with a named owner
document, not gaps in the record:

| Open item | Owner | Resolves in |
| --- | --- | --- |
| Port count and per-port stable `/1` promises (ADR-0031 Decision B: P4, P7) | [ADR-0031](decisions/ADR-0031-dunton-protocol-architecture.md) | Work package A — may *reduce* the port count |
| Protobuf with canonical JSON mapping vs JSON Schema alone | ADR-0031 Q1 | Work package B binding spike |
| Minimum durable Run-event retention after portable summary and Artifacts | ADR-0031 Q2 | Work package B |
| Cross-Run Project change mapping without dual stream ownership | ADR-0031 Q3 | Work package A |
| Local native transport for authenticated upgrade handoff across three OSes | ADR-0031 Q4 | Work package B |
| Reduced-capability exposure to a one-generation-behind client | ADR-0031 Q5 | Work package B |
| Which second executor proves provider-neutrality | ADR-0031 Q6 | Work package A paper mapping |
| Wire convention: camelCase/plural (shipped) vs snake_case/singular (proposed) | ADR-0031 | Work package A — free before freeze, permanent after |
| Chromium site-access scoping for official framework extensions | [ADR-0029](decisions/ADR-0029-development-sessions-and-feature-verification-runs.md) Q4 | Gate 3 spike — **research candidate** |
| `Capture bug` artifact format beyond screenshots, HAR, traces, recorded flow | ADR-0029 Q8 | Gate 6 |
| Minimal acceptance-criteria format yielding a deterministic verdict | ADR-0029 Q10 | Gate 6 |
| Foreground-time semantics: media, PiP, background audio counting | [ADR-0030](decisions/ADR-0030-attention-controls-and-quiet-browsing.md) | Phase 0 semantic contract + user research |
| Per-capability `documented`/`verified` support-class matrix | [ADR-0028](decisions/ADR-0028-platform-navigation-adapters.md) Q2 | Charter Phase 0 |
| Change Set contract must be frozen **once** for Share, Outpost return, Run, and Craft update | [ADR-0015](decisions/ADR-0015-explicit-project-composition.md) | Its DPPS revision — six accepted ADRs cite it, so divergent per-caller semantics would be breaking |
| DPPS revision for composition: entity schemas, lineage, receipts, migration, conflict rules — landed **together** | [ADR-0015](decisions/ADR-0015-explicit-project-composition.md) | Unscheduled; a partial portable lineage is worse than none |

**Standing.**

- Dunton trademark clearance and filing strategy.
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
