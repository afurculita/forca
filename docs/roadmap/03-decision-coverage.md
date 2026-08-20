---
surface: platform
---

# Decision coverage map

Every accepted ADR must be owned by exactly one charter, or be explicitly
recorded as constitutional truth that no single charter owns. This table is the
audit: an ADR with no owner is a decision nobody is accountable for shipping.

Ownership here is **documentation ownership**, not schedule. A `gated` charter
owns its ADR today and ships when its gates pass.

## Legend

| Mark | Meaning |
| --- | --- |
| **queued** | In the [delivery queue](../features/README.md#current-delivery-queue) |
| **gated** | Chartered, delivery blocked on named gates |
| **constitutional** | Platform-wide truth; owned by [DUNTON.md](../DUNTON.md) and the architecture set, correctly not chartered |
| **proposed** | The ADR itself is not accepted; must not be cited as settled |
| **GAP** | Accepted decision with no owning charter — Phase 2 work |

## Coverage

| ADR | Decision | Owning charter | State |
| --- | --- | --- | --- |
| [0001](../decisions/ADR-0001-use-chromium.md) | Chromium as the browser base | [helium-browser-foundation](../features/helium-browser-foundation/README.md) | gated |
| [0002](../decisions/ADR-0002-one-brand-two-surfaces.md) | One platform and brand, two surfaces | — | constitutional |
| [0003](../decisions/ADR-0003-dunton-owns-canonical-project.md) | Dunton owns canonical Project state | [project-continuity-loop](../features/project-continuity-loop/README.md) | queued |
| [0004](../decisions/ADR-0004-profile-project-view-run.md) | Separate Profile, Project, View, Run | — | constitutional |
| [0005](../decisions/ADR-0005-local-first-portable-folder.md) | Local-first portable folder | [project-continuity-loop](../features/project-continuity-loop/README.md) | queued |
| [0006](../decisions/ADR-0006-steward-and-isolated-workers.md) | Resident Steward plus isolated Workers | [runtime-policy-and-consent](../features/runtime-policy-and-consent/README.md) | **GAP** — charter must cite it |
| [0007](../decisions/ADR-0007-native-runtime-and-capability-broker.md) | Shared native Runtime and capability broker | [runtime-policy-and-consent](../features/runtime-policy-and-consent/README.md) | queued |
| [0008](../decisions/ADR-0008-integrate-agent-harnesses.md) | Integrate agent harnesses | [runtime-policy-and-consent](../features/runtime-policy-and-consent/README.md) | queued; VS Code adapter parked |
| [0009](../decisions/ADR-0009-dunton-brand-and-dpps-namespace.md) | Dunton brand and DPPS namespace | — | constitutional |
| [0010](../decisions/ADR-0010-browser-core-and-shared-ui.md) | Browser core separated from shared UI | [helium-browser-foundation](../features/helium-browser-foundation/README.md) | gated |
| [0011](../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md) | Dunton Desktop installs and pairs the Runtime | *(none)* | **GAP** — needs `desktop-companion` charter |
| [0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md) | Profile-bound Contexts, spaces, safe handoff | [ephemeral-browsing](../features/ephemeral-browsing/README.md), [glance](../features/glance/README.md), [guest-first-link-preview](../features/guest-first-link-preview/README.md), [profile-local-personas](../features/profile-local-personas/README.md) | gated |
| [0013](../decisions/ADR-0013-declarative-project-workshop.md) | Declarative, Project-local Workshop | [workshop](../features/workshop/README.md) | **GAP** — charter cites only ADR-0014 |
| [0014](../decisions/ADR-0014-forgehouse-crafts-and-profile-installs.md) | Forgehouse Crafts and Profile installs | [workshop](../features/workshop/README.md) | non-queue spike |
| [0015](../decisions/ADR-0015-explicit-project-composition.md) | Shares, Outposts, Change Sets | *(none — correct)* | **proposed** |
| [0016](../decisions/ADR-0016-site-lenses.md) | Explicit, source-anchored Site Lenses | [site-lens-foundation](../features/site-lens-foundation/README.md) | **GAP** — charter cites zero ADRs |
| [0017](../decisions/ADR-0017-provider-conversation-resources-and-tab-views.md) | Provider conversations as Resources and tab Views | *(none)* | **GAP** |
| [0018](../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md) | Project Knowledge and reviewable automation | [project-threads](../features/project-threads/README.md) | queued |
| [0019](../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md) | Scoped Knowledge Domains and publication | *(none)* | **GAP** — collaboration gate |
| [0020](../decisions/ADR-0020-portable-interchange-and-destination-projections.md) | Package-first portability, explicit projections | [profile-bookmark-library](../features/profile-bookmark-library/README.md) *(partial)* | **GAP** — no charter owns interchange itself |
| [0021](../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md) | Knowledge-aware command box | [extension-hud](../features/extension-hud/README.md) | **GAP** — charter must cite it |
| [0022](../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md) | Open Project vaults, reconciled external edits | *(none)* | **GAP** |
| [0023](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md) | Code Environments and bounded Coding Runs | *(none)* | **GAP** — needs `code-environments` charter |
| [0024](../decisions/ADR-0024-central-project-threads.md) | Central Project Threads, tiered authority | [project-threads](../features/project-threads/README.md) | queued |
| [0024-note](../decisions/ADR-0024-note-provisional-page-threads.md) | Provisional page Threads | *(none — correct)* | **proposed** |
| [0025](../decisions/ADR-0025-profile-bookmarks-and-library.md) | Profile-local bookmarks and Library | [profile-bookmark-library](../features/profile-bookmark-library/README.md) | gated |
| [0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md) | Browser-local Dunton Bangs | [dunton-bangs](../features/dunton-bangs/README.md) | gated |
| [0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md) | Helium as browser upstream | [helium-browser-foundation](../features/helium-browser-foundation/README.md) | gated |
| [0028](../decisions/ADR-0028-platform-navigation-adapters.md) | Platform navigation adapters | *(none)* | **GAP** — needs `platform-navigation-adapters` charter |
| [0029](../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md) | Development Sessions, Feature Verification Runs | *(none)* | **GAP** — needs `development-sessions` charter |
| [0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md) | Attention Controls and Quiet Mode | *(none)* | **GAP** — needs `attention-controls` charter |
| [0031](../decisions/ADR-0031-dunton-protocol-architecture.md) | Dunton Protocol is the product contract | *(none)* | **GAP** — needs `dunton-protocol` charter |

## Outstanding gaps

Fourteen accepted decisions are unowned or under-cited. They divide into three
kinds, and only the third needs product judgment.

### Citation-only — the charter exists and is correct, but does not name its ADR

- **ADR-0006** → `runtime-policy-and-consent`
- **ADR-0013** → `workshop`
- **ADR-0016** → `site-lens-foundation` (this charter currently cites **no** ADR at all)
- **ADR-0021** → `extension-hud`

### New charters for newly adopted decisions

- **ADR-0028** → `platform-navigation-adapters`, gated behind `dunton-bangs`
- **ADR-0029** → `development-sessions`, gated behind BrowserHost
- **ADR-0030** → `attention-controls`, gated behind the foreground-time contract
- **ADR-0031** → `dunton-protocol`, structured as Work packages A–F rather than product phases

### New charters for older unowned decisions

- **ADR-0011** → `desktop-companion` — installation and pairing has no owner even
  though the extension MVP depends on it
- **ADR-0017** → provider conversation Resources and tab Views
- **ADR-0019** → scoped Knowledge Domains and publication
- **ADR-0020** → portable interchange, distinct from the Library's partial use of it
- **ADR-0022** → open Project vaults and external-edit reconciliation
- **ADR-0023** → Code Environments and bounded Coding Runs, which
  [ADR-0029](../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md)
  now depends on as a named consumer

## Rules

1. Every ADR moving to **Accepted** gets a row here in the same change.
2. An ADR marked **constitutional** must be traceable to a section of
   [DUNTON.md](../DUNTON.md) or the architecture set — "no charter" is only
   valid when a platform-wide document owns it.
3. A charter must cite every ADR it implements. A gap in this column is a
   documentation defect, not a scheduling decision.
4. A **proposed** ADR may not be cited as settled anywhere. A document that
   needs one must say it is proposed and name what it would change.
