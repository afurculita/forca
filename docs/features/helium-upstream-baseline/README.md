---
title: Dunton — Helium upstream baseline
type: charter
app: dunton
feature: helium-upstream-baseline
delivery_status: queued
date: 2026-08-20
surface: browser
roadmap_phase: preflight
depends_on: []
owns_adr: []
requires_adr: [ADR-0001, ADR-0027]
tags: [charter, browser, chromium, helium, upstream, build, licensing, rebase]
---

# Helium upstream baseline

## Outcome

Dunton has a pinned, auditable, reproducible Helium macOS baseline and a proven
way to refresh it before any Dunton product patch is applied.

## Scope

### U0 — Freeze and audit

- Pin exact Helium core, macOS packaging, Chromium, submodule, dependency, and
  fetched-component revisions with checksums.
- Inventory inherited patches, licences/notices, assets, and build/runtime
  endpoints.
- Mark every endpoint and asset **retain**, **replace**, **disable**, or
  **release-blocking**.
- Define upstream remotes, immutable import refs, Dunton patch-tail location,
  rebase ownership, and evidence format.

### U1 — Reproduce unchanged Helium

- Build the matched upstream pair on macOS Apple Silicon without Dunton changes.
- Record prerequisites, commands, hashes, elapsed time, package size, startup,
  idle CPU/RAM, and clean-profile network traffic.
- Smoke-test navigation, tabs, Profiles, extensions, downloads, media,
  certificates, accessibility, content blocking, and native bangs.
- Repeat from a second clean environment.

### U2 — Prove fork hygiene

- Create auditable core and packaging fork/import mechanics without product UI.
- Preserve inherited patches and append an isolated Dunton patch tail.
- Prove separate bundle/profile identity and removal of non-free assets and
  undocumented production-service dependencies in a private engineering build.

### U3 — Rehearse maintenance

- Automate import, patch application, component verification, and clean build.
- Rehearse one real Chromium/Helium security update and record turnaround,
  failures, repair, and regression results.

## Explicit non-goals

- Dunton branding, onboarding, Browse/Assist/Workbench, Project UI, BrowserHost,
  Runtime integration, agent work, signing/notarization, updater, or public
  distribution.
- Reimplementing Helium on ungoogled-chromium or rewriting inherited patches.

## Acceptance criteria

- Every source, component, patch, asset, licence, and endpoint has provenance
  and disposition.
- Two clean environments reproduce the unchanged baseline from recorded steps.
- No Dunton product patch precedes the reproducible upstream baseline.
- The patch tail and upstream-refresh procedure are mechanical and auditable.
- A real security-update rehearsal completes with measured turnaround and a
  documented go/no-go conclusion.

## Contract links

- [Track split](../../specs/2026-08-20-browser-foundation-track-split-design.md)
- [ADR-0001](../../decisions/ADR-0001-use-chromium.md)
- [ADR-0027](../../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)
- [Browser foundation](../helium-browser-foundation/README.md)
