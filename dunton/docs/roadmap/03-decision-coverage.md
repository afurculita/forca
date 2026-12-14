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
| **chartered** | Owned and specified, but not promoted into the delivery queue |
| **constitutional** | Platform-wide truth; owned by [DUNTON.md](../DUNTON.md) and the architecture set, correctly not chartered |

## Coverage

| ADR | Decision | Owning charter | State |
| --- | --- | --- | --- |
| [0001](../decisions/ADR-0001-use-chromium.md) | Chromium as the browser base | [helium-browser-foundation](../features/helium-browser-foundation/README.md) | gated |
| [0002](../decisions/ADR-0002-one-brand-two-surfaces.md) | One platform and brand, two surfaces | — | constitutional |
| [0003](../decisions/ADR-0003-dunton-owns-canonical-project.md) | Dunton owns canonical Project state | [project-continuity-loop](../features/project-continuity-loop/README.md) | queued |
| [0004](../decisions/ADR-0004-profile-project-view-run.md) | Separate Profile, Project, View, Run | — | constitutional |
| [0005](../decisions/ADR-0005-local-first-portable-folder.md) | Local-first portable folder | [project-continuity-loop](../features/project-continuity-loop/README.md) | queued |
| [0006](../decisions/ADR-0006-steward-and-isolated-workers.md) | Resident Steward plus isolated Workers | [runtime-policy-and-consent](../features/runtime-policy-and-consent/README.md) | queued |
| [0007](../decisions/ADR-0007-native-runtime-and-capability-broker.md) | Shared native Runtime and capability broker | [runtime-policy-and-consent](../features/runtime-policy-and-consent/README.md) | queued |
| [0008](../decisions/ADR-0008-integrate-agent-harnesses.md) | Integrate agent harnesses | [runtime-policy-and-consent](../features/runtime-policy-and-consent/README.md) | queued; VS Code adapter parked |
| [0009](../decisions/ADR-0009-dunton-brand-and-dpps-namespace.md) | Dunton brand and DPPS namespace | — | constitutional |
| [0010](../decisions/ADR-0010-browser-core-and-shared-ui.md) | Browser core separated from shared UI | [helium-browser-foundation](../features/helium-browser-foundation/README.md) | gated |
| [0011](../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md) | Dunton Desktop installs and pairs the Runtime | [desktop-companion](../features/desktop-companion/README.md) | chartered |
| [0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md) | Profile-bound Contexts, spaces, safe handoff | [helium-browser-foundation](../features/helium-browser-foundation/README.md) | gated |
| [0013](../decisions/ADR-0013-declarative-project-workshop.md) | Declarative, Project-local Workshop | [workshop](../features/workshop/README.md) | non-queue spike |
| [0014](../decisions/ADR-0014-forgehouse-crafts-and-profile-installs.md) | Forgehouse Crafts and Profile installs | [workshop](../features/workshop/README.md) | non-queue spike |
| [0015](../decisions/ADR-0015-explicit-project-composition.md) | Shares, Outposts, Change Sets | [project-composition](../features/project-composition/README.md) | chartered |
| [0016](../decisions/ADR-0016-site-lenses.md) | Explicit, source-anchored Site Lenses | [site-lens-foundation](../features/site-lens-foundation/README.md) | queued |
| [0017](../decisions/ADR-0017-provider-conversation-resources-and-tab-views.md) | Provider conversations as Resources and tab Views | [provider-conversations](../features/provider-conversations/README.md) | gated |
| [0018](../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md) | Project Knowledge and reviewable automation | [project-threads](../features/project-threads/README.md) | queued |
| [0019](../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md) | Scoped Knowledge Domains and publication | [knowledge-domains](../features/knowledge-domains/README.md) | gated |
| [0020](../decisions/ADR-0020-portable-interchange-and-destination-projections.md) | Package-first portability, explicit projections | [portable-interchange](../features/portable-interchange/README.md) | chartered |
| [0021](../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md) | Knowledge-aware command box | [extension-hud](../features/extension-hud/README.md) | queued |
| [0022](../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md) | Open Project vaults, reconciled external edits | [open-project-vaults](../features/open-project-vaults/README.md) | chartered |
| [0023](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md) | Code Environments and bounded Coding Runs | [code-environments](../features/code-environments/README.md) | chartered |
| [0024](../decisions/ADR-0024-central-project-threads.md) | Central Project Threads, tiered authority | [project-threads](../features/project-threads/README.md) | queued |
| [0024-note](../decisions/ADR-0024-note-provisional-page-threads.md) | Provisional page Threads | [project-threads](../features/project-threads/README.md) | queued — staged after the base Thread model |
| [0025](../decisions/ADR-0025-profile-bookmarks-and-library.md) | Profile-local bookmarks and Library | [profile-bookmark-library](../features/profile-bookmark-library/README.md) | gated |
| [0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md) | Browser-local Dunton Bangs | [dunton-bangs](../features/dunton-bangs/README.md) | gated |
| [0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md) | Helium as browser upstream | [helium-browser-foundation](../features/helium-browser-foundation/README.md) | gated |
| [0028](../decisions/ADR-0028-platform-navigation-adapters.md) | Platform navigation adapters | [platform-navigation-adapters](../features/platform-navigation-adapters/README.md) | gated |
| [0029](../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md) | Development Sessions, Feature Verification Runs | [development-sessions](../features/development-sessions/README.md) | gated |
| [0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md) | Attention Controls and Quiet Mode | [attention-controls](../features/attention-controls/README.md) | gated |
| [0031](../decisions/ADR-0031-dunton-protocol-architecture.md) | Dunton Protocol is the product contract | [dunton-protocol](../features/dunton-protocol/README.md) | chartered |
| [0032](../decisions/ADR-0032-build-free-protocol-and-compiled-shared-ui.md) | Protocol stays build-free; shared UI compiles, never bundles | [project-threads](../features/project-threads/README.md) | queued; tooling lands before work item 3 |
| [0033](../decisions/ADR-0033-run-permission-modes.md) | Run permission modes: Ask and Full access | [runtime-policy-and-consent](../features/runtime-policy-and-consent/README.md) | queued |

## Coverage result

As of 2026-08-21, every non-constitutional ADR has exactly one accountable
charter and there are no ownership gaps. `owns_adr` records that single owner;
`requires_adr` records any number of decision constraints or consumers. The
feature contract checker enforces the distinction.

**No ADR is Proposed.** ADR-0031 is accepted in part: Decision A is binding and
Decision B remains a named work-package decision, not an unowned proposal.

## Rules

1. Every ADR moving to **Accepted** gets a row here in the same change.
2. An ADR marked **constitutional** must be traceable to a section of
   [DUNTON.md](../DUNTON.md) or the architecture set — "no charter" is only
   valid when a platform-wide document owns it.
3. A charter must own each ADR it is accountable for through `owns_adr`, and
   cite every ADR constraining it through `requires_adr`. Ownership is singular;
   constraints may have many consumers.
4. A **proposed** ADR may not be cited as settled anywhere. A document that
   needs one must say it is proposed and name what it would change. As of
   2026-08-20 there are none — reaching that state again means an ADR was added
   without being dispositioned.
5. An ADR whose vocabulary is cited by an accepted ADR **cannot remain
   proposed**. ADR-0015 sat proposed while six accepted decisions and the
   constitution depended on its `Change Set` model; that is a governance defect,
   caught only by this map.

## Release order

Layers 1–5 in the [feature index](../features/README.md#how-order-is-decided)
order *committed* work. This section orders the **chartered future pool** below
that line.

It is a **reach-for-next ranking, not a schedule**. Nothing here is a date, an
estimate, or a commitment. An item becomes reachable only when its owning ADR's
own gates pass; this ranking says which one to reach for when several are ready
at once.

The key is **unblocking power** — how many other charters or gates an item
releases — tie-broken by cost.

| Rank | Charter | Unblocks | Cost | Gate status |
| --- | --- | --- | --- | --- |
| 1 | `dunton-protocol` — Work package A only | ADR-0031 Decision B; the `client-project` freeze; ADR-0029's agent surface, which waits on `normalized-run` | Inventory and analysis; **no product work** | **None. Can start now**, in parallel with the queue |
| 2 | `desktop-companion` | The shipped extension MVP already depends on installation and pairing | Small | None — arguably a missing queue row, not gated work |
| 3 | `project-composition` — Change Set freeze first | Coherent review semantics across six accepted ADRs that already cite Change Set | Medium | Its DPPS revision |
| 4 | `code-environments` | ADR-0029 names it a dependency; ADR-0022 pairs with it | Medium | Its own write/reconciliation contract |
| 5 | `helium-browser-foundation` product integration | Every browser-side charter — seven declare it in `depends_on` | Large | Queue-order 1 upstream baseline plus Project/Run proof gates |
| 6 | `ephemeral-browsing` → `guest-first-link-preview` | Guest preview strictly depends on the Guest window | Medium | Seven host proofs, then the host spike |
| 7 | `dunton-bangs` → `platform-navigation-adapters` | Adapters nest inside the bang resolver and cannot precede it | Medium | RFC-0006 gates, then RFC-0010 Phase 0 |
| 8 | `profile-local-personas`, `profile-bookmark-library`, `attention-controls` | Leaf features; nothing depends on them | Medium | Per-ADR gates |
| 9 | `development-sessions` | Leaf, and the heaviest gate set in the corpus | Large | Gates 0–6 |
| 10 | `open-project-vaults`, `portable-interchange`, `provider-conversations`, `knowledge-domains` | Later-stage; no current dependent | Medium | Per-ADR gates |

### Why rank 1 is not a browser feature

The instinct is to rank browser work first, because that is where the product
is visible. Work package A ranks above it because it is the only item that is
**pure analysis with no gate**: it inventories the authority map, resolves the
`workshop.*` disposition, and produces the second-executor paper mapping. Until
it reports, ADR-0031 Decision B cannot be answered, no port can freeze, and
ADR-0029's agent surface has nothing to build against.

It is also the cheapest thing on this list, and the only one that can run
concurrently with the existing queue without contending for the same work.

### Rules

1. This ranking is advisory below the queue line and **normative nowhere**. The
   queue table still owns committed order.
2. An item may not be reached for before its owning ADR's gates pass, however
   high it ranks.
3. Re-rank when a gate passes or a dependency lands — not on a calendar.
4. Promoting an item into the numbered queue is a founder decision, recorded in
   the feature index, not an inference from this table.
