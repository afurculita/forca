---
title: Dunton — Helium Browser Foundation
type: charter
app: dunton
feature: helium-browser-foundation
delivery_status: proposed
date: 2026-08-20
surface: browser
roadmap_phase: 5
depends_on: [sweep-wedge]
owns_adr: [ADR-0001, ADR-0010, ADR-0012, ADR-0027]
requires_adr: [ADR-0002]
tags: [charter, browser, chromium, helium, packaging, release, security]
---

<!-- markdownlint-disable MD025 -->
# Helium Browser Foundation
<!-- markdownlint-enable MD025 -->

## Outcome

Dunton ships as a trustworthy Helium-derived Chromium browser that preserves
ordinary browser quality and can expand into a complete agent workspace on
demand. In Browse Mode, the Workbench consumes no space, requires no account or
model, starts no agent worker, and sends no model traffic.

The normative upstream decision is
[ADR-0027](../../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md).
This charter is future browser work; it does not enter the current delivery
queue or weaken the BrowserHost and Runtime gates.

## Starting pin

The first macOS Apple Silicon build starts from the known matched research
snapshot:

- [Helium core 0.15.5](https://github.com/imputnet/helium/tree/0.15.5);
- [helium-macos 0.15.5.1](https://github.com/imputnet/helium-macos/releases/tag/0.15.5.1).

Before implementation, record the selected core tag/commit, packaging
tag/commit, pinned core submodule, Chromium revision, every fetched component,
and checksums. A newer compatible pair may replace this snapshot only through a
recorded baseline update.

## Repository and ownership map

| Repository or layer | Dunton treatment |
| --- | --- |
| ungoogled-chromium | Transitive privacy/de-Googling substrate inherited through Helium; no independent Dunton fork. |
| Helium core | Fork as the browser upstream; retain `upstream-helium` and an unmodified import branch/tag. |
| helium-macos | Fork for packaging, bundle identity, signing, entitlements, notarization, profile locations, and release production. |
| Helium onboarding | Fork only when replacing the bundled onboarding artifact; Dunton owns every visible string, asset, privacy link, and consent. |
| Dunton patches | Append a small `patches/dunton/` tail after inherited patches; do not casually rewrite upstream patch files. |
| Shared Dunton UI | Own Browse, Assist, Workbench, Projects, Threads, Runs, Artifacts, review, and settings outside Chromium internals where practical. |
| BrowserHost | Own typed browser state/commands, exact targets, isolated contexts, downloads, Profiles, spaces, and browser permissions. |
| Dunton Runtime | Own canonical Projects, policy, Run Grants, credentials, egress, audit, agent adapters, recovery, and durable receipts. |
| Helium Services | Not required. Disable inherited endpoints first; add an independent Dunton service only for a validated product need. |
| Helium non-free assets | Never ship. Replace with Dunton-owned or explicitly redistributable assets. |

## Layering contract

```text
Chromium
  -> ungoogled-chromium substrate
  -> pinned Helium patch/product layer
  -> small Dunton native patch tail
  -> shared Dunton Browse / Assist / Workbench UI
  -> typed BrowserHost
  -> Dunton Policy Broker and Agent Gateway
  -> OpenCode or another bounded executor
```

- Helium owns inherited browser behavior, not Dunton's product truth.
- The local portable Project remains canonical. Chromium state and OpenCode
  session state are host/executor projections.
- OpenCode never becomes the permission authority. Every executor receives an
  exact, expiring Run Grant and only the approved files, tabs, isolated
  contexts, connectors, provider, budget, and egress.
- Web content remains untrusted data. It cannot grant capabilities or expand a
  Run.
- Raw credentials, cookies, profile storage, and unrestricted DevTools access
  never enter the model or shared Project UI.
- Raw CDP is permitted only in a disposable, explicitly labelled engineering
  spike; the product boundary is a narrow semantic BrowserHost API.

## Product presentation contract

| Presentation | Required behavior |
| --- | --- |
| **Browse** | A complete normal browser using the full content area. No persistent agent rail, chat, composer, dashboard, worker process, account requirement, or model traffic. |
| **Assist** | A temporary panel or split for a quick question, capture, summary, or draft. Closing it returns every pixel to browsing without losing the Run. |
| **Workbench** | The complete agent workspace: Projects, Threads, Runs, files, Artifacts, automations, Connections, history, and review. Native web tabs remain first-class and can sit beside it. |

All three presentations use the same Project, Thread, Run, and receipt model.
The user chooses how much workspace is visible; merely opening or navigating a
page never opens the agent workspace.

## In scope

- Exact upstream pinning, source/component inventory, and a documented import,
  patch-refresh, and security-rebase procedure.
- Clean unchanged Helium build and behavior baseline on macOS Apple Silicon.
- Dunton core and macOS packaging forks with separate bundle/profile identity.
- Complete replacement of branding, IDs, assets, URLs, signing, updater,
  crash, and service assumptions.
- Dunton-owned manual signed/notarized alpha packaging before automatic update.
- Shared Dunton UI embedded through privileged internal surfaces, with Browse,
  Assist, and Workbench presentations.
- Typed BrowserHost and Runtime integration; lazy agent-worker startup.
- Release-matched GPL source publication, notices, credits, build instructions,
  and component/SBOM evidence.
- One real Chromium/Helium security update rehearsal before public beta.
- Profile, Project, and browser-data migration and rollback testing.

## Explicit non-goals

- Reimplementing Helium feature-by-feature on ungoogled-chromium.
- Renaming every internal `helium_*` symbol before it affects users,
  packaging, privacy, security, or maintainability.
- Forking Helium Services by default or shipping against Helium production
  infrastructure.
- Shipping Helium non-free assets or relying on its trademark/fair-use
  rationale.
- Making OpenCode, an extension, or a web renderer the browser or Project
  authority.
- Launching Linux or Windows before macOS release/rebase operations are
  sustainable.
- Entering the current delivery queue before its Project, consent, Thread,
  Sweep, and BrowserHost prerequisites are satisfied.

## Implementation milestones

### H0 — Freeze and audit the base

- [ ] Pin exact core, packaging, Chromium, submodule, and dependency revisions.
- [ ] Record inherited patches, licences/notices, fetched components, assets,
  and all build-time and runtime network endpoints.
- [ ] Define upstream remotes, import branch, Dunton patch tail, and rebase
  ownership.
- [ ] Mark every endpoint and asset **retain**, **replace**, **disable**, or
  **release-blocking**.

**Exit:** every inherited patch, component, asset, and endpoint has recorded
provenance, owner, licence, and disposition.

### H1 — Reproduce unchanged Helium

- [ ] Build the pinned upstream pair without Dunton modifications.
- [ ] Record build prerequisites, commands, checksums, elapsed time, package
  size, startup, idle CPU/RAM, and observed clean-profile network traffic.
- [ ] Smoke-test navigation, tabs, profiles, extensions, downloads, media,
  certificates, accessibility, content blocking, and native bangs.
- [ ] Have a second developer or clean runner repeat the build.

**Exit:** a documented, repeatable baseline exists and the result matches the
recorded upstream source and components.

### H2 — Fork, rebrand, and disconnect

- [ ] Fork core and macOS packaging; pin the packaging submodule to Dunton core.
- [ ] Replace name, marks, icons, bundle/application IDs, profile directories,
  URL schemes, keychain/entitlement groups, support/legal/privacy links, and
  onboarding.
- [ ] Remove the non-free asset dependency and substitute reviewed assets.
- [ ] Disable Helium updater, crash, extension-proxy, bang, dictionary, filter,
  and other service endpoints until each has a Dunton-owned disposition.
- [ ] Produce a Dunton-signed, notarized, manual-install private alpha.

**Exit:** the binary contains no Helium user-facing identity, production key,
profile path, non-free asset, or undocumented/unapproved runtime endpoint.

### H3 — Establish repeatable upstream maintenance

- [ ] Automate upstream import, patch application, component verification, and
  clean build in CI.
- [ ] Keep inherited patches unchanged where possible; make Dunton patches an
  ordered final series with owner and rationale.
- [ ] Run browser-baseline smoke tests against unchanged Helium and Dunton for
  every rebase.
- [ ] Rehearse one real Chromium/Helium security update and record turnaround,
  failures, manual repair, and regression results.

**Exit:** the team can advance the browser without losing patch provenance or
silently regressing baseline browsing.

### H4 — Add the adaptive Dunton workspace

- [ ] Mount shared Dunton UI through privileged browser-native surfaces rather
  than shipping the MV3 shell inside Dunton Browser.
- [ ] Implement Browse, Assist, and Workbench presentations over the same
  Project/Thread/Run model.
- [ ] Keep the address bar, tabs, navigation, downloads, extensions, and
  settings native and familiar in every presentation.
- [ ] Prove that Browse starts no agent process, sends no model request, and
  reserves no permanent pixels for agent UI.
- [ ] Preserve Runtime ownership and typed BrowserHost IPC.

**Exit:** Dunton is a normal high-quality browser when browsing and a complete
agent workspace when intentionally expanded, with no state fork between them.

### H5 — Add bounded agent work

- [ ] Integrate OpenCode through a versioned Agent Gateway; lazy-start it only
  for explicit Assist/Workbench work.
- [ ] Start with already captured/selected tabs and files in read-only Runs.
- [ ] Produce cited Artifacts, event history, cancellation/recovery, and
  complete receipts.
- [ ] Add isolated browser contexts before any action in a human Profile.
- [ ] Add exact-target leases and semantic browser actions only after read-only
  Runs pass the capability and prompt-injection gates.
- [ ] Enforce `Draft -> Preview -> Commit` for external or destructive writes.

**Exit:** no page, connector, model, or executor can broaden a Run, obtain raw
identity material, or make a consequential write outside an inspectable grant
and review path.

### H6 — Establish release operations

- [ ] Publish release-matched source archives/tags, build and packaging scripts,
  submodule/component records, SBOM, notices, and GPL source offer beside each
  test binary.
- [ ] Create Dunton-owned signing, notarization, update keys/feed, rollback,
  and profile-migration process.
- [ ] Test signature failure, interrupted update, rollback, Project/Profile
  durability, and source/binary correspondence.
- [ ] Define the maximum supported security-update turnaround and escalation
  owner.

**Exit:** a public-beta candidate can be updated and rolled back without data
loss, upstream/service ambiguity, or incomplete corresponding source.

### H7 — Optional services and additional platforms

- [ ] Add only validated optional services: encrypted sync/backup,
  collaboration, managed inference, team policy, and enterprise operations.
- [ ] Keep the local browser and local/BYO-model Workbench useful without an
  account.
- [ ] If any modified Helium Services code is deployed, publish the deployed
  corresponding source to network users under AGPL-3.0.
- [ ] Add Linux and Windows only after macOS rebase, updater, and support work
  are sustainable.

## Acceptance criteria

| Gate | Required proof |
| --- | --- |
| Base provenance | Core, packaging, Chromium, patches, submodules, components, and checksums are pinned and recorded. |
| Reproducibility | A clean runner can follow the documented process and produce the releasable product. |
| GPL completeness | Matching source, scripts, notices, credits, and source offer ship beside every binary. |
| Brand isolation | No Helium name, artwork, bundle/profile identity, signing key, support link, or production destination remains. |
| Network isolation | A clean install contacts only documented allowlisted Dunton, user-selected provider, or unavoidable certificate/revocation endpoints. |
| Updater trust | Dunton owns keys/feed; signature failure, interruption, rollback, and migration are tested. |
| Browser quality | Navigation, tabs, profiles, extensions, downloads, media, certificates, accessibility, blocker, and bangs pass the baseline suite. |
| Browse invisibility | No persistent agent UI, agent worker, account requirement, or model traffic exists during ordinary browsing. |
| Performance | Browse startup, idle use, page performance, and package size remain inside a recorded budget relative to pinned Helium. |
| Authority safety | Pages are untrusted; every agent capability is exact, expiring, revocable, and receipted. |
| Write safety | External and destructive changes use `Draft -> Preview -> Commit`. |
| Security maintenance | A real upstream security-update rehearsal meets the target turnaround. |
| Data durability | Profile, browser data, Project, update, and rollback tests show no silent loss or cross-boundary leakage. |
| Service licensing | Modified hosted Helium Services code has an AGPL source offer; otherwise no such code is deployed. |

## Verification and handoff

For every milestone, preserve the exact source pins, commands, environment,
result hashes, endpoint observations, test results, exceptions, and owner in a
release-engineering evidence folder. A milestone is not complete because one
developer produced a binary; another clean environment must reproduce its
documented exit gate.

Before public beta, run the complete browser baseline, Dunton Runtime and
protocol tests, manual Browse/Assist/Workbench checks, source-package rebuild,
signing/notarization/update/rollback exercises, endpoint audit, licence/notice
audit, and prompt-injection/capability-boundary tests.

## Contract links

- [ADR-0027: Use Helium as the Dunton Browser upstream](../../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)
- [ADR-0001: Use Chromium as the browser base](../../decisions/ADR-0001-use-chromium.md)
- [ADR-0010: Separate browser core from shared Project UI](../../decisions/ADR-0010-browser-core-and-shared-ui.md)
- [Browser-first platform architecture](../../architecture/07-browser-first-platform.md)
- [Implementation sequence](../../roadmap/00-implementation-sequence.md)
- [Foundation, licensing, commercial-model, and OpenWork research](../../research/2026-08-20-browser-foundation-licensing-commercial-model-and-openwork.md)
- [OpenWork deep dive](../../research/openwork-deep-dive/report.html)
- [Helium repository](https://github.com/imputnet/helium)
- [Helium macOS packaging](https://github.com/imputnet/helium-macos)
- [Helium Services](https://github.com/imputnet/helium-services)
- [Helium non-free assets](https://github.com/imputnet/helium-nonfree-assets)
