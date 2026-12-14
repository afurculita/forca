---
title: Dunton — Widevine CDM Side-Load Spike
type: research-prompt
app: dunton
round: "05"
status: chartered
created: 2026-08-29
tags: [research, browser, drm, widevine, helium]
---

# Widevine CDM side-load spike

> **Status:** chartered, not run. This spike gathers evidence for research
> ledger open work item 5 (Widevine DRM posture). It authorizes
> investigation only — no distribution change, no committed browser patches,
> no public claim about DRM support.

## Decision question

Can Dunton restore working DRM playback on the Helium base **without a
Widevine licence**, via "option D": keep the CDM-loading path enabled,
deliver Google's CDM through an explicit, consent-gated fetch (or a
documented manual install), and accept no-VMP / L3 quality limits at the
services' discretion?

The answer feeds the founder decision between: (A) pursue a Widevine/VMP
licence, (B) document a DRM gap, (C) scope DRM out of the daily-driver
claim, (D) unlicensed side-load with consent-gated delivery.

## What is already established

- Widevine is not in the Chromium source; the CDM is a proprietary Google
  binary. Chrome bundles it; licensees (Brave, Vivaldi, Edge) ship it under
  agreement; unlicensed forks cannot redistribute it.
- The ungoogled-chromium substrate sets `enable_widevine=true` in its
  `flags.gn` (verified 2026-08-29), so the loading scaffolding is compiled
  in upstream unless Helium overrides it. Helium's FAQ statement ("no
  Widevine support — Google restricts licensing to its partners") is
  therefore expected to be a delivery gap, not a disabled loading path.
- Netflix playback fails on stock Helium 0.16.x (founder observation,
  2026-08-29).
- VMP (Verified Media Path): the CDM attests the host browser's signing.
  Unlicensed forks have no VMP certificate; services decide per-policy
  whether to accept no-VMP playback and at what quality (typically L3,
  ≤1080p). This tolerance is revocable and varies by service.

## Required evidence

- **E1 — Helium's effective flags.** Confirm Helium (core + helium-macos,
  current stable) inherits `enable_widevine=true` and does not patch out CDM
  loading. Desk check of the repos' GN args and patch stacks.
- **E2 — CDM discovery path.** Identify where the built browser searches
  for the Widevine CDM on macOS (bundled component directory vs user-level
  `WidevineCdm` path), and whether substrate/Helium patches removed the
  component-updater route only, or the filesystem search too.
- **E3 — Live side-load test (macOS).** On the installed Helium 0.16.x
  release binary first, then a local build if needed: place the CDM from a
  licensed browser install into the discovered path and test Netflix (and
  one more service, e.g. Spotify web) playback. Record exact versions,
  paths, and failure modes.
- **E4 — Signing and entitlements.** Read Helium's release entitlements
  (`codesign -d --entitlements`). Determine whether hardened runtime +
  library validation blocks loading Google's signed dylib, and what
  entitlement a Dunton release would need (`disable-library-validation` or
  narrower), with the notarization and security-posture cost stated.
- **E5 — Service-policy snapshot.** Current no-VMP behavior of Netflix,
  Prime Video, Disney+, Spotify on desktop Chromium-with-side-loaded-CDM;
  dated, with the explicit caveat that this is revocable per-service policy.
- **E6 — Consent-gated delivery design sketch.** If E1–E4 pass: outline the
  scoped fetcher (Google's component CDN, user-initiated, per
  ADR-0027's service-boundary rules — an explicit consent-gated egress, not
  an ambient service call) versus documented manual install. Licensing
  exposure of each stated plainly: no redistribution by Dunton in either.

## Bounds

- Timebox: one focused session per leg; E1/E2/E4/E5 are desk work, E3 uses
  the existing local Helium install and build infrastructure.
- A licensed browser's CDM is used only on the researcher's own machine for
  the test; nothing is redistributed or committed.
- No change to the Helium baseline charters, the delivery queue, or any
  public positioning while the spike runs.

## Disposition rule

Findings land in `findings.md` + `source-index.md` in this round's folder,
the ledger's open work item 5 is updated, and the founder decision (A–D) is
then recorded as an ADR-0027 amendment or a short RFC. If E3 fails on both
the release binary and a local build, option D falls and the decision
reverts to A/B/C.

## Related

- [MV2-removal note](../2026-08-29-hn-mv2-removal-and-dunton.md) — evidence
  and the open decision's origin.
- [ADR-0027](../../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)
  — service boundaries and the browser-quality falsifier.
- [ungoogled-chromium `flags.gn`](https://github.com/ungoogled-software/ungoogled-chromium/blob/master/flags.gn)
  — substrate build flags (`enable_widevine=true`).
- [Helium FAQ](https://helium.computer/) — upstream's stated DRM position.
