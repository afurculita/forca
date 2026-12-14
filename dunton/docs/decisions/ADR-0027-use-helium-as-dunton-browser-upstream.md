# ADR-0027: Use Helium as the Dunton Browser upstream

- **Status:** Accepted, later-stage
- **Date:** 2026-08-20
- **Source:** [Browser foundation research](../research/2026-08-20-browser-foundation-licensing-commercial-model-and-openwork.md)

## Context

[ADR-0001](ADR-0001-use-chromium.md) selected Chromium but deliberately left
the exact downstream browser integration path open. Starting from
ungoogled-chromium would provide a privacy-oriented Chromium substrate, but it
would leave Dunton to build a browser product layer, platform packaging,
content blocking, extension delivery, privacy controls, update integration,
and many user-facing defaults.

[Helium](https://github.com/imputnet/helium) already combines that
ungoogled-chromium substrate with an opinionated browser layer. Rebuilding its
current feature surface before validating Dunton's differentiators would spend
early capacity on parity rather than Projects, browser-native agent work, and
the Browse/Assist/Workbench experience.

The choice must not collapse Dunton's existing boundaries. Helium is a browser
upstream, not the canonical Project store, agent authority, service provider,
brand, or product architecture.

**Evidence note (2026-08-29).** The
[MV2-removal community-evidence note](../research/2026-08-29-hn-mv2-removal-and-dunton.md)
strengthens this decision on two points: a Chromium base pays none of the
**engine-level** site-compatibility and devtools switching costs that
dominate browser migration debates, and Helium maintains a first-party
uBlock Origin fork, so Dunton likely inherits a working first-launch
content-blocking answer. Verifying that inherited mechanism against the
current upstream stable is owned by the
[Helium upstream baseline charter](../features/helium-upstream-baseline/README.md);
the product question is proposed in
[RFC-0016](../rfcs/RFC-0016-profile-owned-content-blocking.md).

The same note records one confirmed compatibility exception: Widevine DRM is
Google-licensed, Helium ships without it by its own FAQ statement, and DRM
playback (Netflix) is confirmed non-functional first-hand (2026-08-29,
Helium 0.16.x). A Dunton derivative inherits that gap; closing it fully
requires a Widevine/VMP licence from Google, while an unlicensed CDM
side-load path exists at the services' discretion and is under
investigation ([research round 05](../research/05-widevine-cdm-spike/prompt.md)).
The Widevine posture decision is open in the
[research ledger](../research/README.md#open-research-to-contract-work)
and bears on this record's browser-quality falsifier. This note adds
evidence, a verification task, and one open decision; it changes no part of
the decision itself.

## Decision

Dunton Browser will be a downstream derivative of **Helium core plus the
relevant Helium platform-packaging repository**.

The first implementation target is macOS Apple Silicon. At this decision's
research snapshot, the known matched pair is
[Helium core 0.15.5](https://github.com/imputnet/helium/tree/0.15.5) and
[helium-macos 0.15.5.1](https://github.com/imputnet/helium-macos/releases/tag/0.15.5.1).
Implementation must revalidate the pair, record exact commits and submodules,
and build from pins rather than either repository's moving `main` branch.

### Layering

1. Preserve the inherited ungoogled-chromium and Helium patch stacks as an
   auditable upstream layer.
2. Keep Dunton-specific native changes in a small final `dunton/` patch layer.
3. Keep Projects, Threads, Runs, Artifacts, and most Workbench behavior in the
   shared Dunton product layer and typed BrowserHost/Runtime contracts rather
   than deep Chromium patches.
4. Keep `Profile`, `Project`, `View`, and `Run` as Dunton's canonical objects.
   Browser state and OpenCode sessions remain implementation details.
5. Present one continuous product in three forms: zero-agent-footprint
   **Browse**, temporary **Assist**, and the complete **Workbench**. The
   Workbench may be a full agent workspace, but it must collapse completely
   when a person only wants to browse.

### Upstream and service boundaries

- Fork Helium core and the macOS packaging repository under Dunton ownership.
  Retain an upstream remote and a documented import/rebase procedure.
- Fork onboarding only when the bundled onboarding flow is replaced. Do not
  fork Helium Services merely because the browser is forked.
- Do not ship Helium's non-free asset collection. Replace it with Dunton-owned
  or clearly redistributable material.
- Replace Helium branding, bundle/application identifiers, profile paths, URL
  schemes, entitlements, support/legal URLs, signing identities, updater keys,
  crash destinations, and service endpoints before any Dunton-branded binary.
- Do not make Dunton users depend on Helium's updater, crash, extension proxy,
  bang, dictionary, filter, or other production services. Disable inherited
  calls for the private alpha or replace them with reviewed Dunton-owned
  services.
- Inheriting Helium's local bang resolver as part of the browser base is
  permitted for parity. Dunton still owns the catalogue and service decision
  in [ADR-0026](ADR-0026-browser-local-direct-search-bangs.md); Helium's feed
  is not a Dunton runtime dependency.

### Licence and release posture

Treat the distributed Dunton browser derivative as GPL-3.0-covered. For every
binary release, provide the exact corresponding source: Chromium,
ungoogled-chromium, Helium and Dunton revisions; patches; submodules; build,
packaging, install, and release scripts; configuration; notices; and third-party
credits needed to reproduce that binary.

If Dunton modifies and hosts Helium Services, its AGPL-3.0 terms additionally
require a corresponding-source offer to network users. An independently
designed Dunton service is preferred unless reuse has a clear operational
benefit. This is an engineering decision; every public release still requires
a release-specific licence, trademark, privacy, and notice review.

### Delivery timing

This decision selects the upstream; it does not move browser distribution into
the current feature queue. The existing sequence remains authoritative:
validate Dunton's Project, consent, Thread, and reviewed-Run loops; prove the
BrowserHost boundary and ordinary browser quality; then invest in a supported
Helium-derived distribution. A bounded unchanged-build and rebase rehearsal may
run earlier as technical risk reduction, but it does not authorize a public
browser release.

## Consequences

### Positive

- Fastest route to a privacy-oriented, differentiated Chromium browser surface.
- Dunton inherits Helium's working product patches instead of rebuilding them
  feature by feature on ungoogled-chromium.
- Chrome extension compatibility and the accepted Chromium direction remain.
- Product effort can focus on the adaptive agent workspace, Projects, and
  reviewed work rather than baseline browser parity.

### Negative

- Dunton accepts GPL source-release obligations for the distributed browser.
- The team owns Chromium and Helium security rebases, platform builds, signing,
  notarization, updater trust, profile migration, and release operations.
- Helium-specific patches, endpoints, assets, branding, and service assumptions
  require an explicit downstream audit and cleanup.
- A fork can create patch debt if Dunton moves product logic into Chromium
  rather than the shared UI, BrowserHost, and Runtime layers.

## Falsifiers and revisit conditions

Revisit this decision if:

- two consecutive security rebases cannot meet Dunton's release target without
  unacceptable regressions or manual patch repair;
- required browser quality, accessibility, extension compatibility, or profile
  durability cannot be achieved on the Helium base;
- Helium becomes materially less maintainable than a direct Chromium or
  ungoogled-chromium downstream; or
- legal review finds the intended distribution or commercial model incompatible
  with the accepted GPL posture.

Do not reopen the decision merely because an upstream rebase is inconvenient.
The comparison must include the full cost of rebuilding Helium's product layer
and operating an alternative browser foundation.

## Related

- [Helium browser foundation charter](../features/helium-browser-foundation/README.md)
- [RFC-0016: Profile-Owned Content Blocking and the Inherited Helium Baseline](../rfcs/RFC-0016-profile-owned-content-blocking.md)
- [MV2-removal community-evidence note](../research/2026-08-29-hn-mv2-removal-and-dunton.md)
- [ADR-0001: Use Chromium as the browser base](ADR-0001-use-chromium.md)
- [ADR-0010: Separate browser core from shared Project UI](ADR-0010-browser-core-and-shared-ui.md)
- [ADR-0007: Native Runtime and capability broker](ADR-0007-native-runtime-and-capability-broker.md)
- [Browser-first platform architecture](../architecture/07-browser-first-platform.md)
- [OpenWork deep dive](../research/openwork-deep-dive/report.html)
