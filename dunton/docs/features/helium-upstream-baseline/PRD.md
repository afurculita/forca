---
title: Dunton — Helium upstream baseline — PRD
type: prd
app: dunton
feature: helium-upstream-baseline
date: 2026-08-20
surface: browser
scope: U0
---

# PRD — Helium upstream baseline U0

## Problem Statement

Dunton Browser has an accepted Chromium and Helium direction, but it does not
yet have a current, exact, auditable source baseline. The research snapshot
names Helium core `0.15.5` and macOS packaging `0.15.5.1`, but those versions
must not become implementation pins without proving that they remain the
matched upstream pair and resolving every transitive source input. Without that
proof, later Dunton patches would sit on an uncertain base whose source,
licensing, build behavior, and inherited network assumptions cannot be
reproduced or reviewed.

## Solution

Produce one immutable U0 baseline for macOS Apple Silicon. Inventory Helium
core, the matching macOS packaging release, Chromium and ungoogled-Chromium
inputs, submodules, fetched components, inherited patches, licences/notices,
assets, and runtime/build endpoints. Pin every resolved input by immutable
revision and checksum, classify every inherited asset and endpoint, then prove
that the unmodified matched pair builds and launches from the recorded inputs
once, with an independent-replay-ready evidence packet for later execution.
This work emits evidence only: no Dunton patch,
identity, branding, service replacement, or product integration is allowed.

## User Stories

- **US-01** — As the Dunton Browser maintainer, I want the current matched Helium core and macOS packaging pair proven from upstream release metadata, so that later work starts from a compatible pair rather than an assumed snapshot.
  - **Verification:** unit
  - **Acceptance:** the baseline record cites primary upstream evidence for the selected core and packaging releases, records both immutable commit SHAs and release tags, explains whether the `0.15.5` / `0.15.5.1` research snapshot was retained or replaced, and contains no moving branch reference as a pin
- **US-02** — As a release engineer, I want every source input frozen with provenance, so that the unchanged baseline can be reconstructed after upstream repositories move.
  - **Verification:** unit
  - **Acceptance:** a machine-readable inventory names repository URLs, exact commits, Chromium and ungoogled-Chromium revisions, submodule commits, fetched-component versions and URLs, and checksums for downloaded archives; an automated completeness check reports zero unresolved or moving inputs
- **US-03** — As a licence reviewer, I want inherited patches and redistribution obligations inventoried, so that the baseline does not hide source or notice requirements.
  - **Verification:** unit
  - **Acceptance:** known inherited patch series and discovered licences or notices are provenance-linked to their applicable components, and GPL-3.0 corresponding-source inputs are enumerated. Unresolved items are explicit, classified `release-blocking`, and scoped to the applicable verdict (`distribution` here), unless they invalidate the private unchanged-build evidence.
- **US-04** — As a security and release reviewer, I want inherited assets and endpoints classified, so that later distribution work has an explicit cleanup ledger.
  - **Verification:** unit
  - **Acceptance:** every discovered bundled asset and build-time or runtime endpoint has provenance plus exactly one disposition of `retain`, `replace`, `disable`, or `release-blocking`; an automated check reports zero unclassified rows, while no replacement or disabling is performed in U0
- **US-05** — As a browser maintainer, I want the selected upstream pair built without Dunton changes on macOS Apple Silicon, so that failures can be attributed to the upstream baseline before downstream work begins.
  - **Verification:** unit
  - **Acceptance:** a clean checkout at the pinned revisions builds successfully using recorded prerequisites and commands; the evidence records host architecture and OS/toolchain versions, elapsed time, artifact path, size, and SHA-256, and proves both source trees had no Dunton patch or uncommitted source change
- **US-06** — As a browser maintainer, I want the unchanged packaged browser launched from a clean profile, so that the baseline is known to produce a usable application rather than only a build artifact.
  - **Verification:** unit
  - **Acceptance:** the built application opens a browser window on macOS Apple Silicon, loads one ordinary HTTPS page, opens and closes a second tab, exits without a crash, and records the exact artifact hash, launch command, profile isolation method, observed result, and any upstream-only network traffic. An upstream-supported test switch may isolate host credential state only when it is recorded and the verdict explicitly excludes real Keychain integration, credential persistence, and default end-user launch behavior.
- **US-07** — As a future maintainer, I want an independent-replay-ready evidence packet, so that a different operator can execute the frozen procedure without author knowledge.
  - **Verification:** unit
  - **Acceptance:** the exact, independently executable replay-ready packet binds the exact pinned source inventory and frozen official procedure; requires a second physical Apple Silicon Mac and a different human operator; and specifies retained-output custody plus separate maintainer review and attestation. The packet is valid readiness evidence while Run 02 is `not-attempted`; if replay is attempted, its captured build, smoke, host/operator, comparison, custody, and review checks remain fail-closed.
- **US-08** — As the Dunton technical lead, I want a bounded go/no-go record for the upstream baseline, so that downstream browser work cannot begin on incomplete evidence.
  - **Verification:** unit
  - **Acceptance:** the final `baseline` verdict is `GO` when US-01 through US-07 have evidence, including one successful unchanged official build and clean-profile smoke, and zero unresolved source inputs or unclassified inventory rows remain; otherwise it is `NO-GO` with each blocker named. A baseline `GO` is not derivative or public-distribution authorization; the separate `distribution` verdict remains `NO-GO` and neither verdict claims fork hygiene, rebranding, or security-update rehearsal is complete.

## Implementation Decisions

- U0 is one evidence-producing work package with three deep modules: an
  immutable source/provenance inventory, an inherited patch/licence/asset/
  endpoint disposition ledger, and an unchanged build-and-launch record. These
  modules are artifacts and deterministic validation procedures, not Dunton
  product code.
- Primary upstream release and repository metadata decides the matched pair.
  ADR-0027's `0.15.5` / `0.15.5.1` pair is a candidate research snapshot, not a
  default that may bypass current compatibility evidence.
- A pin is complete only when all transitive inputs needed by the build are
  immutable and integrity-checkable. Tags may be recorded for readability, but
  commits and content checksums are authoritative.
- The baseline preserves upstream source and behavior. Any local edit needed
  merely to make the build pass invalidates the unchanged-build proof and must
  be recorded as a blocker, not folded into U0.
- Test-only launch isolation is not a source or artifact edit. The canonical
  smoke may use an upstream-supported mock credential backend, but its proof
  boundary and excluded default-launch/credential claims must be explicit.
- Build output and upstream clones remain outside the application source tree.
  Permanent repository content is limited to compact manifests, procedures,
  logs or summaries needed to audit the evidence; large generated artifacts are
  identified by hash and retained in the designated evidence location.
- Endpoint and asset disposition is classification only in U0. `replace` and
  `disable` describe later obligations; they do not authorize changing the
  upstream binary. Any item unsafe or legally unclear even for the private
  engineering proof is marked `release-blocking`.
- Baseline reproducibility requires one successful unchanged official build and
  clean-profile smoke from immutable inputs, plus an independent-replay-ready
  evidence packet. A later replay is optional extra assurance, not a baseline
  `GO` gate. If attempted, it follows the frozen procedure from those inputs;
  byte-identical bundles are not assumed and differences require an explicit
  explanation.
- This U0 PRD does not absorb the later U3 maintenance work. The policies for
  local Q2 and Q3 are now adopted through the linked Foundation decisions, but
  their capacity and rehearsal evidence still belongs to U3. Local Q1 closes
  only through the U0 primary-source evidence defined by US-01.

## Testing Decisions

- Tests assert external evidence and outcomes, not shell-script structure or
  incidental log wording.
- The source inventory and disposition ledger receive deterministic validation:
  required fields are present, revisions are immutable, checksums are well
  formed, classifications use the closed vocabulary, and unresolved counts are
  zero before a `GO` verdict.
- In-file SHA-256 values are consistency seals for accidental or single-artifact
  drift; they do not establish malicious-editor tamper resistance. Git
  commit/release attestation is the later external integrity boundary.
- The evidence validator's unit suite verifies the recorded build, launch, and
  bounded smoke contracts against retained bytes. The separate live macOS
  execution remains retained evidence, not browser QA.
- Unit validation verifies the independent-replay-ready evidence packet binds
  the pins, frozen procedure, second-host/operator, custody, and separate
  review requirements. Run 02 execution is optional extra assurance; if
  attempted, every required check remains fail-closed, but its outcome does not
  gate or revoke an otherwise valid baseline verdict.
- Existing Dunton app tests are not substitutes for this evidence: the browser
  core is not implemented in the repository, and U0 intentionally changes no
  Runtime, extension, DPPS, BrowserHost, or product behavior.

## Out of Scope

- Any Dunton source patch or patch-tail creation.
- Dunton branding, identifiers, profile paths, URL schemes, entitlements,
  onboarding, signing, notarization, updater, or public distribution.
- Replacing or disabling inherited assets, endpoints, or Helium services.
- Browse, Assist, Workbench, Project UI, BrowserHost, Runtime, agent, extension,
  DPPS, or provider integration.
- The broader browser smoke matrix, fork/import mechanics, separate Dunton
  identity, non-free asset removal, and service cleanup described by U1/U2.
- Security-update or rebase rehearsal, patch-surface limits, rebase cadence, or
  operational turnaround targets described by U3.
- Reimplementing Helium on ungoogled-Chromium or reopening Chromium/Helium as
  the accepted upstream direction.

## Further Notes

- ADR-0001 and ADR-0027 remain authoritative. This PRD narrows their early risk
  reduction path; it does not authorize browser distribution.
- Every evidence record must distinguish observed facts, upstream claims, and
  reviewer conclusions. Unknowns stay visible and block their applicable scoped
  verdict. Licence or corresponding-source unknowns block `distribution` unless
  they invalidate the private unchanged-build evidence, in which case they also
  block `baseline`.
- A `GO` verdict means only that Dunton has a current, auditable, unchanged
  Helium macOS baseline. It is not evidence that a Dunton derivative is ready,
  maintainable, legally cleared for release, or safe to launch publicly.
