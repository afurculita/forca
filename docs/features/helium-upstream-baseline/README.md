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

**Baseline reproducibility** means one successful unchanged official build and
smoke from frozen, complete inputs and the recorded procedure, together with
all other U0 evidence. It does not require a completed second-environment
replay. The frozen evidence packet for an evaluated pair satisfies
independent-replay readiness; executing Run02 is optional extra assurance.

## Current conclusion

**2026-08-25 — GO for the newest-stable unchanged Helium baseline.** Helium
core `0.15.7` plus helium-macos `0.15.7.1` completed the official upstream
`./build.sh arm64` route from frozen inputs on Apple Silicon. GN generated
31,276 targets, Ninja completed 57,102/57,102, and the build exited `0`.

The unchanged artifact passed the bounded clean-profile browser smoke using
Helium's upstream-supported `--use-mock-keychain` test switch: ordinary HTTPS,
second-tab open/close, natural shutdown, and cleanup all passed. That switch
does not prove real macOS Keychain integration, credential persistence, or
default end-user launch behavior; those are separate tests. Run 02 remains
optional assurance and never gates this baseline result.

The immutable `0.15.6` / `0.15.6.1` run is retained only as historical
feasibility evidence. The active source and evidence records now bind
[Helium `0.15.7`](https://github.com/imputnet/helium/releases/tag/0.15.7) and
[helium-macos `0.15.7.1`](https://github.com/imputnet/helium-macos/releases/tag/0.15.7.1).

This `GO` authorizes the next private foundation step only. It does not
authorize a branded or public Dunton distribution: that separate verdict
remains `NO-GO` until the recorded asset, endpoint, and ledger obligations are
resolved and the later U1–U3 work is completed. The bounded Run14 U1 attempt is
optional and inconclusive: it does not claim Q0–Q12 passed or satisfy a
browser-quality/release gate. U0 remains authoritative for Helium `0.15.7` /
helium-macos `0.15.7.1` and permits Foundation implementation to begin; U1–U3
must still pass before Foundation completion, public beta/release, or downstream
product acceptance.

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

Detailed design: [U1 unchanged-browser quality matrix](u1-quality-matrix-design.md).

- Build the matched upstream pair on macOS Apple Silicon without Dunton changes.
- Record prerequisites, commands, hashes, elapsed time, package size, startup,
  idle CPU/RAM, and clean-profile network traffic.
- Smoke-test navigation, tabs, Profiles, extensions, downloads, media,
  certificates, accessibility, content blocking, and native bangs.
- Keep the evidence packet ready for an independent replay from a second clean
  environment; executing that replay is optional assurance, not a baseline
  `GO` gate.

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

- Known sources, components, patches, assets, licences, and endpoints are
  provenance-linked; unresolved items are explicit, classified, and scoped to
  the applicable verdict (`distribution` here).
- One clean environment successfully builds and smokes the unchanged official
  baseline from the recorded steps, and the evidence packet is independently
  replay-ready.
- No Dunton product patch precedes the reproducible upstream baseline.
- The patch tail and upstream-refresh procedure are mechanical and auditable.
- A real security-update rehearsal completes with measured turnaround and a
  documented go/no-go conclusion.

## Contract links

- [Track split](../../specs/2026-08-20-browser-foundation-track-split-design.md)
- [ADR-0001](../../decisions/ADR-0001-use-chromium.md)
- [ADR-0027](../../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)
- [Browser foundation](../helium-browser-foundation/README.md)
