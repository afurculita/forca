---
title: Dunton — Widevine CDM Spike: Findings
type: research-findings
app: dunton
round: "05"
status: in-progress
started: 2026-08-29
updated: 2026-08-30
tags: [research, browser, drm, widevine, helium]
---

# Widevine CDM spike: findings

> **Status:** E1/E2/E4 complete (two independent passes: Claude Fable 5
> and GPT Sol via the Codex runtime, converging verdicts). **E3
> concluded 2026-08-30 with a split result:** the CDM-load/signing
> question is proven (a Brave-style-signed helper loads the CDM), but
> Netflix playback while unlicensed on macOS is blocked by VMP, so the
> licence is required for the flagship service — the "D works now"
> framing is corrected below. E5 (does any service play unlicensed?) and
> E6 (delivery sketch) remain. Two interpretations are retracted below.

## Verdicts

| Leg | Verdict |
| --- | --- |
| E1 | **Settled — enabled by Helium's own choice.** `enable_widevine=true` is set in Helium core's own `flags.gn:9` (not merely substrate inheritance); `flags.macos.gn` does not override it; local and CI macOS builds concatenate both into `args.gn` (`build.sh:59`, `github_before_build.sh:21`). |
| E2 | **Settled — no removal; Widevine is allowlisted.** No patch in either repo touches CDM loading or the filesystem search path. Helium's `component-updates.patch` redirects the component updater to Helium's own service and **explicitly allowlists Widevine's component ID** (lines 144–156). Helium's code is Widevine-ready; only CDM distribution rights are absent — matching the FAQ. |
| E4 | **Settled, with corrections.** The macOS signing sequence (`sign_and_package_app.sh:29`) signs four helpers; `helper-entitlements.plist:5` grants `com.apple.security.cs.disable-library-validation` to the plain `Helium Helper.app` and the framework. Confirmed present on the **installed release binary**. Comparator: **Chrome 151 ships no "Helper (Plugin).app" either** — modern Chromium dropped it; the CDM loads in the plain utility helper. |
| E3 | **Concluded 2026-08-30 — CDM registers, load is blocked by Helium's release signing.** The staged component CDM `4.10.3050.0` (side-loaded to the user-data `WidevineCdm/` path with the hint file) registers fully: `helium://components` lists it, and the verbose log shows `StartRegistration` → `Component ready` → `Registering Widevine CDM 4.10.3050.0 with Chrome`. On playback, the CDM utility process fails at `dlopen`: *"code signature not valid for use in process: mapping process and mapped file (non-platform) have different Team IDs"* (`media/cdm/cdm_module.cc:126`). Root cause: `Helium Helper.app` is signed `flags=0x12a00(kill,restrict,library-validation,runtime)` — the hard `library-validation` flag overrides the `disable-library-validation` entitlement the same helper carries. Netflix surfaces this as error M7702-1003. The protected-content setting was on; it was not the cause. |

## Corrections to 2026-08-29 partial findings

Two release-binary interpretations from the first desk pass were wrong and
are retracted:

1. "No library-validation exemption exists anywhere in the bundle" — false.
   Only the main app was checked; the plain helper carries the exemption
   (caught by the GPT Sol pass reading the signing script, confirmed by
   `codesign` on the installed helper).
2. "Helium's packaging omits the CDM-hosting Plugin helper, so option D
   requires a helium-macos packaging patch" — false premise. Chrome 151
   has no Plugin helper either; nothing was removed, and no packaging
   patch is indicated. Option D may be **delivery-only** after all,
   pending E3.

Method lesson, recorded deliberately: the two-model pass earned its cost —
the second reader worked from the build *source* while the first worked
from the shipped *artifact*, and the disagreement between those views was
exactly where both errors lived.

## E3 conclusion: the three-browser signing comparator

Verified on the same machine, 2026-08-30 (plain CDM-hosting helper of each):

| Browser | `library-validation` signing flag | `disable-library-validation` entitlement | CDM signer vs app team | CDM loads |
| --- | --- | --- | --- | --- |
| Chrome 151 | yes | no | same team (Google) | yes — same-team passes validation |
| Brave | **no** | **yes** | foreign team | yes — **the reference configuration** |
| Helium 0.16.x | yes | yes (neutralized) | foreign team | **no — the observed failure** |

Chrome never needs the exemption because Google signs both browser and CDM.
Brave is the cross-team case Dunton will be in, and signs accordingly.
Helium ships the entitlement (showing intent to support CDM loading) but
also passes the hard `library-validation` option at signing, which pins
validation on regardless of the entitlement. This is an upstream signing
bug in `helium-macos`'s sign sequence — a strong candidate for an upstream
report/PR to imputnet.

**Consequence for option D:** unchanged in shape, corrected in one detail.
Side-loading into *stock release Helium* is dead until upstream fixes its
signing. For *Dunton's own signed releases*, everything is proven except
the last bit, and that bit is release-pipeline configuration: sign the
CDM-hosting helper with the exemption entitlement and **without** the
`library-validation` signing option — Brave's exact configuration. Zero
source divergence.

## E3 on a re-signed helper (2026-08-30): CDM loads, VMP wall found

The signing hypothesis was tested directly. The installed
`Helium Helper.app` was re-signed ad-hoc, keeping the
`disable-library-validation` entitlement and dropping the hard flag —
`flags` went `0x12a00(kill,restrict,library-validation,runtime)` →
`0x10002(adhoc,runtime)`, Brave's configuration. Relaunched into Netflix
with verbose logging.

What worked (the signing fix is proven):

- **`Media.EME.CdmLoadResult` = 0.0 (success)** — was `2.0` (failure)
  before the re-sign. The `dlopen`/Team-ID error is gone entirely. The
  CDM loads.
- Widevine initialized and Netflix issued license requests
  (`licensedmanifest`, `pbo_licenses/router`) and fetched some
  `nflxvideo.net` byte ranges (manifest/probe stage).

What failed, on **every** title (founder-confirmed):

- Netflix returns **E100 / error 1044** across all titles — not a
  per-title restriction. Every request carries `browsername=chrome`,
  `osname=mac`.
- Root cause: **VMP (Verified Media Path)**. On Windows and macOS,
  Netflix requires the browser to present valid Widevine `.sig`
  signature files proving the binary is untampered. Helium ships none,
  and an ad-hoc re-sign cannot produce them. Without VMP, Netflix on
  macOS refuses **all** playback — this is not a quality downgrade.
- The L3-degrades-to-720p behavior is the **Linux** case (VMP not
  required there); it does **not** apply to macOS. An earlier note in
  this file's history claimed standard titles would play at L3 on macOS
  — retracted here as wrong.

## Corrected verdict

Two separate questions, two separate answers:

1. **Does a correctly-signed Chromium on the Helium base load a
   user-supplied Widevine CDM? — YES, proven.** This is the packaging /
   signing question, and it is fully answered. Gate G1's *technical* core
   (CDM loads and initializes) is met.
2. **Does that yield Netflix playback while unlicensed on macOS? — NO.**
   Netflix/macOS enforces VMP, and VMP `.sig` files require the official
   Widevine agreement (Brave's README confirms Brave generates them under
   licence). So for the flagship service on the flagship desktop OS, the
   licence is **required for any playback**, not merely for HD.

**Consequence for the posture (feeds RFC-0017).** The "option D works
now, licence is later for quality" framing is too optimistic and is
corrected:

- **Unlicensed (D):** the CDM loads. Playback works only for services
  that do **not** require VMP on desktop. Netflix does require it on
  macOS → no Netflix unlicensed. Prime Video and Disney+ are likely the
  same (verify in E5).
- **Licensed (A):** required for Netflix/macOS at all. This moves the
  Widevine/VMP licence from "nice-to-have later" toward "required for the
  marquee streaming claim." The licence's payload is exactly VMP signing
  (round 05 already established the licence does not change CDM delivery).

Caveats of the *test method* (not the Dunton release path): the ad-hoc
re-sign breaks the outer bundle seal and has no VMP either way; Helium's
auto-updater will overwrite it.

## Open question raised by this result

Whether **any** major DRM service plays unlicensed-but-CDM-loaded on
macOS (i.e., is option D worth shipping on its own, or is DRM effectively
all-or-nothing behind the licence on desktop?). E5 must test a
VMP-optional service (e.g. Spotify web, Amazon Music) to see if unlicensed
D delivers *anything* users care about, or whether DRM on macOS is
licence-gated end to end.

Rollback of the staged CDM: delete
`~/Library/Application Support/net.imput.helium/WidevineCdm/`. Restore the
original helper from `scratchpad/Helium Helper.app.backup` (or reinstall
Helium).

## Remaining legs

- **E5:** dated no-VMP service-policy snapshot (Netflix, Prime Video,
  Disney+, Spotify) — requires a build whose helper signing permits the
  CDM to load (or an upstream-fixed Helium release); cannot run on stock
  Helium 0.16.x.
- **E6:** consent-gated delivery sketch. The E2 allowlist finding sharpens
  it: Helium already routes component updates through its own service, so
  a Dunton-owned equivalent (per ADR-0027's no-Helium-services rule) is the
  natural shape, with the user-initiated fetch consent-gated at first DRM
  use.

## Disposition

The posture proposal is drafted as
[RFC-0017](../../rfcs/RFC-0017-consent-gated-widevine-drm.md)
(2026-08-30), incorporating this round's evidence plus a primary-source
investigation of Brave's implementation (off-by-default pref,
permission-style consent, on-demand component fetch redirected to Google's
server, VMP `.sig` files as the licence's payload). E3 remains RFC-0017's
gate G1; E5 its gate G2. This round's evidence moves option D's cost
estimate **down** (delivery-only, no build or packaging divergence) and
its viability **up**, but nothing is accepted until the RFC dispositions.
