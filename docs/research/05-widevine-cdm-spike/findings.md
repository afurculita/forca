---
title: Dunton — Widevine CDM Spike: Partial Findings
type: research-findings
app: dunton
round: "05"
status: in-progress
started: 2026-08-29
tags: [research, browser, drm, widevine, helium]
---

# Widevine CDM spike: partial findings

> **Status:** desk legs partially run on the installed release binary
> (2026-08-29). E3 (live side-load test) and the repo desk checks (E1
> against Helium's own build config) have not run. Conclusions below are
> release-binary observations, not final verdicts.

## Evidence collected

| Leg | Observation | Method |
| --- | --- | --- |
| E1 (partial) | The ungoogled-chromium substrate sets `enable_widevine=true` in `flags.gn`. Whether Helium overrides it is unverified. | Substrate `flags.gn`, fetched 2026-08-29. |
| E2 | No Widevine files anywhere in `/Applications/Helium.app`. User data dir is `~/Library/Application Support/net.imput.helium` (no `WidevineCdm/` present). | Bundle and filesystem inspection. |
| E4 (main app) | Main-app entitlements contain **no** `com.apple.security.cs.disable-library-validation`: app identifier `S4Q33XPHB4.net.imput.helium`, web-browser public-key-credential, device and personal-information entitlements, keychain groups only. | `codesign -d --entitlements` on Helium 0.16.x. |
| E4 (helpers) | **No `Helium Helper (Plugin).app` exists.** The bundle (Chromium 151.0.7922.169 framework) ships only Helper, Helper (GPU), Helper (Renderer), Helper (Alerts). Stock Chrome/Chromium packaging includes the Plugin helper, which carries the library-validation exemption used to load third-party CDMs. | Bundle helper enumeration. |

## Working interpretation

The release Helium binary almost certainly cannot load a side-loaded
Widevine CDM: the helper process that would host it is absent from the
packaging, and no library-validation exemption exists anywhere in the
bundle. Helium's "no Widevine support" is enforced at the **macOS packaging
level**, not merely by missing CDM delivery.

Consequence for option D: it is not a drop-a-file fix. It would require a
Dunton-side packaging patch to `helium-macos` (restore the Plugin helper and
its entitlement) plus confirming `enable_widevine` in the effective build
args — i.e., a deliberate, maintained divergence from Helium's packaging,
carried across every upstream rebase. The cost is bounded but recurring, and
it belongs in the same audit ledger as other Dunton-layer patches per
ADR-0027's layering rules.

## Remaining legs

- **E1 (complete it):** check Helium core / helium-macos repos for
  `enable_widevine` overrides and any patches removing the Plugin helper
  target (`chrome/BUILD.gn` helper variants) — confirms whether the omission
  is deliberate patch or packaging default.
- **E3 (revised):** release-binary side-load is expected to fail (per E4);
  the meaningful test now requires a local build with the Plugin helper
  restored. Fold into the existing Helium build-infrastructure work rather
  than a standalone session.
- **E5:** dated service-policy snapshot (no-VMP L3 tolerance per service).
- **E6:** consent-gated delivery sketch — only worth writing if E1/E3 pass.

## Disposition

Unchanged from the [charter](prompt.md): findings feed ledger open work
item 5; the A–D posture decision lands as an ADR-0027 amendment or short
RFC. The E4 evidence raises option D's cost estimate (packaging divergence,
not delivery-only) but does not decide anything.
