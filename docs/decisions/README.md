# Architecture decision records

Every founder decision and lesson, including ones too small for an ADR, is indexed in [LOG.md](LOG.md).

| ADR | Decision | Status |
| --- | --- | --- |
| [0001](ADR-0001-use-chromium.md) | Use Chromium as the browser base | Accepted |
| [0002](ADR-0002-one-brand-two-surfaces.md) | One platform and brand, two surfaces | Accepted, brand provisional |
| [0003](ADR-0003-dunton-owns-canonical-project.md) | Dunton owns canonical Project state | Accepted |
| [0004](ADR-0004-profile-project-view-run.md) | Separate Profile, Project, View, and Run | Accepted |
| [0005](ADR-0005-local-first-portable-folder.md) | Use a local-first portable folder/package | Accepted |
| [0006](ADR-0006-steward-and-isolated-workers.md) | Resident Steward plus isolated Worker Runs | Accepted |
| [0007](ADR-0007-native-runtime-and-capability-broker.md) | Use a shared native Runtime and capability broker | Accepted |
| [0008](ADR-0008-integrate-agent-harnesses.md) | Integrate agent harnesses rather than rebuild them | Accepted |
| [0009](ADR-0009-dunton-brand-and-dpps-namespace.md) | Use Dunton and the DPPS namespace | Accepted |
| [0010](ADR-0010-browser-core-and-shared-ui.md) | Separate browser core from shared Project UI | Accepted |
| [0011](ADR-0011-desktop-companion-installation-and-extension-pairing.md) | Use Dunton Desktop to install and pair the external-browser Runtime | Accepted |
| [0012](ADR-0012-profile-bound-browser-contexts-and-routing.md) | Profile-bound Browser Contexts, named browsing spaces, and safe link handoff | Accepted |
| [0013](ADR-0013-declarative-project-workshop.md) | Keep Workshop capabilities declarative and Project-local | Accepted |
| [0014](ADR-0014-forgehouse-crafts-and-profile-installs.md) | Make Forgehouse Crafts reusable with direct Project use and conditional Profile grants | Accepted |
| [0015](ADR-0015-explicit-project-composition.md) | Compose Projects through explicit Shares, Outposts, and Change Sets | Accepted, later-stage |
| [0016](ADR-0016-site-lenses.md) | Make Site Lenses explicit, source-anchored, host-local presentation adapters | Accepted, later-stage; amended 2026-11-04 (Reading view) |
| [0017](ADR-0017-provider-conversation-resources-and-tab-views.md) | Make provider conversations first-class Project Resources and tab-capable Views | Accepted, later-stage |
| [0018](ADR-0018-project-knowledge-and-reviewable-automation.md) | Make Project Knowledge a curated, indexed surface with reviewable automation | Accepted, later-stage |
| [0019](ADR-0019-scoped-knowledge-domains-and-publication.md) | Use scoped Knowledge Domains and reviewable publication | Accepted, later-stage |
| [0020](ADR-0020-portable-interchange-and-destination-projections.md) | Make portability package-first and external destinations explicit projections | Accepted, later-stage |
| [0021](ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md) | Make the command box a knowledge-aware, reviewed intent surface | Accepted, later-stage |
| [0022](ADR-0022-open-project-vaults-and-external-edit-reconciliation.md) | Make the Project folder an open vault with reconciled external edits | Accepted, later-stage |
| [0023](ADR-0023-code-environments-and-bounded-coding-runs.md) | Model Code Environments and bounded Coding Runs | Accepted, later-stage |
| [0024](ADR-0024-central-project-threads.md) | Central Project Threads and tiered conversation authority | Accepted |
| [0024-note](ADR-0024-note-provisional-page-threads.md) | Provisional page Threads (amends ADR-0024) | Accepted, later-stage |
| [0025](ADR-0025-profile-bookmarks-and-library.md) | Keep bookmarks Profile-local: portable native tree, Library sidecar, suggest-only Library assist | Accepted, later-stage |
| [0026](ADR-0026-browser-local-direct-search-bangs.md) | Resolve Dunton Bangs locally before RoutePlan, from a provenance-pinned catalogue with Profile-local routes | Accepted, later-stage |
| [0027](ADR-0027-use-helium-as-dunton-browser-upstream.md) | Use Helium as the Dunton Browser upstream | Accepted, later-stage |
| [0028](ADR-0028-platform-navigation-adapters.md) | Platform navigation adapters build one URL under evidence-classed controls, never reproduce results | Accepted, later-stage |
| [0029](ADR-0029-development-sessions-and-feature-verification-runs.md) | Development Sessions on classified origins, typed browser capabilities, and frozen-criteria Feature Verification Runs | Accepted, later-stage |
| [0030](ADR-0030-attention-controls-and-quiet-browsing.md) | Attention Controls are a Profile-local post-RoutePlan gate that never routes and never judges | Accepted, later-stage |
| [0031](ADR-0031-dunton-protocol-architecture.md) | Dunton Protocol is the product contract; divided authority and staged port freezes | Accepted in part (Decision A); Decision B deferred |
| [0032](ADR-0032-build-free-protocol-and-compiled-shared-ui.md) | The protocol stays build-free; the shared UI gains a compiler, not a bundler | Accepted, staged |
| [0033](ADR-0033-run-permission-modes.md) | Run permission modes: Ask by default, Full access as an explicit per-Run Grant preset above a fixed safety floor | Accepted |
| [0034](ADR-0034-browser-shape.md) | Browser Shape: AI Feature Switches; Profile sets the AI limit, a Project can only be stricter; the Runtime fails closed. Amended 2026-11-04: places, space setup and kits (the Interface level is gone) | Proposed |
| [0035](ADR-0035-instructions-are-memory-and-project-parts.md) | Instructions are Memory; a Project's parts are Knowledge, Skills, Connections, Runs | Accepted |
| [0036](ADR-0036-signed-in-site-connections-sensitive-guards-and-skill-making.md) | Signed-in sites as Connections, sensitive-site guards, and how Skills are made | Accepted |
| [0037](ADR-0037-new-tab-and-chat.md) | New Tab and Chat: one box, one line at rest | Accepted |
| [0038](ADR-0038-fast-light-gpu-ui-and-native-computer-use.md) | Fast and light is the golden rule: GPU-drawn Browser UI and native computer use; framework picked by a spike | Proposed |

## Reading order

New readers start with the four that establish the model —
[0003](ADR-0003-dunton-owns-canonical-project.md) (Dunton owns the canonical
Project), [0004](ADR-0004-profile-project-view-run.md) (the four primitives),
[0005](ADR-0005-local-first-portable-folder.md) (local-first portable folder),
and [0007](ADR-0007-native-runtime-and-capability-broker.md) (Runtime and
capability broker) — then
[0031](ADR-0031-dunton-protocol-architecture.md), which states the contract
that holds them together.

## Open decisions

- [ADR-0034](ADR-0034-browser-shape.md) — Browser Shape: AI Feature Switches,
  amended 2026-11-04 (places, space setup and kits). **Proposed.** Every other
  record in this index is accepted.

ADR-0015 and ADR-0024-note were the last two proposed records; both were
dispositioned on 2026-08-20 — ADR-0015 because six accepted ADRs and the
constitution already depended on its `Change Set` vocabulary, and ADR-0024-note
with its excerpt-timing ambiguity resolved to **first send**.

Accepted is not scheduled. Records marked *later-stage* carry delivery gates in
their own text, and ownership is tracked in the
[decision coverage map](../roadmap/03-decision-coverage.md).
