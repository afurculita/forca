---
title: Consent-Gated Widevine and the DRM Posture
type: rfc
surface: browser
status: proposed
date: 2026-08-30
review: open
series: RFC-0017
---

# RFC-0017: Consent-Gated Widevine and the DRM Posture

## Status

**Proposed. Open for review.** This RFC changes no product truth on its own.

It derives from the [round 05 Widevine spike](../research/05-widevine-cdm-spike/findings.md)
(desk legs complete via two independent passes; live playback test staged,
not yet concluded) and a primary-source investigation of Brave's Widevine
implementation (`brave-core`, read 2026-08-30). It resolves research-ledger
open work item 5 if accepted.

It does not amend [DUNTON.md](../DUNTON.md), any accepted ADR, the DPPS,
the delivery queue, or [RFC-0016](RFC-0016-profile-owned-content-blocking.md),
which stays blocking-scoped.

Founder direction noted 2026-08-30: Brave is an explicit inspiration source
for Dunton Browser. This RFC adopts Brave's DRM architecture deliberately
and names the two places it diverges.

## Executive proposal

Dunton's DRM posture is **staged D → A**, and round 05 showed the two
stages divide the work more sharply than first assumed: D makes the CDM
load; A (the licence) is what actually unlocks the flagship services on
desktop.

1. **Now (unlicensed) — the CDM loads, but this is not yet Netflix.**
   Consent-gated, off-by-default Widevine on the Brave pattern: a
   permission-style prompt at first DRM encounter, an explicit
   user-initiated component fetch from Google's servers, nothing bundled
   or redistributed. Round 05 proved this loads the CDM with **delivery
   plus one line of signing configuration** on the Helium base
   (`enable_widevine=true` already set, no patch touches CDM loading,
   updater allowlists Widevine's ID; the only failure was Helium's release
   signing pinning the hard `library-validation` flag on the CDM-hosting
   helper — an upstream bug — which a Brave-style re-sign fixed, after
   which `CdmLoadResult` = success and Widevine license negotiation
   began). **But** Netflix on macOS then rejected every title (E100/1044)
   because it enforces **VMP** — signature files the licence provides. So
   unlicensed D delivers a *loaded, working CDM* for services that do not
   require VMP on desktop; it does **not** deliver Netflix on macOS.
2. **Later (licensed) — required for the flagship services, not just for
   quality.** Pursue the official Widevine/VMP licence once a named,
   distributable Dunton-branded derivative exists. Brave's documentation
   confirms the licence does **not** change delivery — even licensees are
   forbidden from redistributing binaries and redirect component polls to
   Google — it adds the VMP `.sig` files. Round 05 corrected the timing
   assumption: for Netflix/macOS the licence is required for **any**
   playback, so A is the stage that makes "Dunton plays Netflix" true.
3. **Throughout:** honest claims only. Unlicensed, Dunton must **not**
   claim Netflix support; DRM is described only as "sites that do not
   require verified media playback work; Netflix and similar require our
   licensed release." No "plays Netflix" until VMP is real.

## What the evidence established

From [round 05](../research/05-widevine-cdm-spike/findings.md) (Helium base):

- Widevine is enabled by Helium's own `flags.gn`; no patch removes CDM
  loading or search paths; the component-updater patch allowlists
  Widevine's ID through Helium's service. Upstream designed for DRM to
  work the moment licensing allows.
- Modern Chromium (151) has no "Helper (Plugin)"; the CDM loads in the
  plain utility helper, which Helium signs with
  `com.apple.security.cs.disable-library-validation`.
- A component-format CDM staged into the user-data `WidevineCdm/` path
  with the hint file **registers** on stock Helium (component listed at
  `4.10.3050.0`, registration confirmed in verbose logs) but fails at
  `dlopen` with a Team-ID library-validation rejection. Three-browser
  comparator (same machine): Chrome signs its helper with the hard
  `library-validation` flag but needs no exemption (same-team CDM); Brave
  — the cross-team case Dunton will be in — signs with the exemption and
  **without** the hard flag, and is the reference configuration; Helium
  ships both, and the flag wins. Full detail in the round 05 findings.

From `brave-core` (primary sources):

- `browser/widevine/widevine_utils.cc` — off-by-default local-state pref
  (`kWidevineEnabled`, registered `false`); enable = set pref + register
  component + on-demand install by component ID.
- `browser/widevine/widevine_permission_request.cc` — consent rides the
  standard Chromium permissions surface (`RequestType::kWidevine`), scoped
  to the requesting origin, with explanatory text and a respected
  "don't ask again" on deny.
- `browser/widevine/README.md` — Brave's licence **forbids redistribution
  of Widevine binaries**; their component server answers Widevine polls
  with a redirect to Google's server, isolated by a
  `SequentialUpdateChecker` so no other component rides in that request;
  the `.sig` (VMP) files exist so services offer high-definition content
  to a browser they trust.

## Decision 1 — DRM enablement is explicit, per-Profile consent

Widevine is off by default. The first time a site needs DRM, the person
sees a permission-style prompt naming the requesting origin, stating that
enabling will download Google's Widevine module from Google's servers, and
offering deny with "don't ask again." Nothing is fetched, loaded, or
registered before an explicit allow.

### Rules

- Enablement state is **Dunton Profile state**. This diverges from Brave
  deliberately: Brave stores the opt-in browser-wide in local state; Dunton's
  boundary model ([ADR-0004](../decisions/ADR-0004-profile-project-view-run.md),
  [RFC-0016](RFC-0016-profile-owned-content-blocking.md) Decision 1) puts
  browsing-policy switches at the Profile, so one Profile's DRM opt-in
  never leaks into another.
- A Project must not require, request, or record DRM enablement. A View
  may show the current state. A Run can never toggle it or observe the
  prompt. Consistent with the blocking-policy boundary in RFC-0016.
- The consent copy states plainly what is downloaded, from whom, and that
  playback quality is limited until Dunton is a licensed browser
  (Decision 4). No dark patterns; deny is as prominent as allow.

## Decision 2 — Delivery is user-initiated fetch from Google; nothing is redistributed

On allow, Dunton registers the Widevine component and triggers an
on-demand component-updater install. The update request for Widevine goes
to Google's component server. Dunton never bundles, mirrors, re-signs, or
redistributes the CDM in any installer, update, or repository.

### Rules

- Widevine polls are isolated from all other component traffic, on the
  Brave `SequentialUpdateChecker` precedent — Dunton's own component
  service ([ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)
  requires Dunton-owned services, and Helium's is not a runtime
  dependency) answers a Widevine poll only with a redirect to Google.
- The fetch happens only after Decision 1's consent, and only for the
  consenting Profile. There is no background or speculative CDM download.
- The Dunton release pipeline signs the CDM-hosting helper with the
  library-validation exemption entitlement and **without** the hard
  `library-validation` signing option — Brave's proven configuration.
  Helium 0.16.x's contradictory signing (both at once) is the captured
  failure mode and must not be inherited; reporting it upstream to
  imputnet is a candidate contribution.
- This is the second deliberate divergence from Brave: Brave polls for
  Widevine routinely once opted in; Dunton's first release may fetch
  strictly on-demand and check for CDM updates only on DRM use, keeping
  Google egress tied to actual playback intent. Whether routine update
  polls are needed for security is a review question.

## Decision 3 — Pursue the Widevine/VMP licence at the branded-derivative trigger

When a named, distributable Dunton-branded derivative exists (the same
gate as ADR-0027's asset/endpoint cleanup), Dunton applies for the
Widevine CDM agreement. The licence changes nothing in Decisions 1–2; it
adds the VMP `.sig` signing that Netflix and other major desktop services
require. Round 05 established that without VMP, Netflix on macOS refuses
all playback — so this stage is what makes the flagship streaming claim
true, not merely a quality upgrade.

### Rules

- Do not apply before the trigger: Widevine agreements are per-product,
  and an application without a named product stalls.
- Budget for a months-long, possibly unanswered process. Because VMP gates
  the flagship services, the unlicensed posture (Decision 4) must stay
  honest about what does and does not work while the application is
  pending; the licence is on the critical path to a credible "plays
  Netflix" claim.
- VMP signing, once granted, becomes a release-pipeline obligation
  recorded alongside signing/notarization in the launch gates.

## Decision 4 — Honest claims

Until VMP, the claim must match what round 05 actually observed: DRM
sites that do **not** require verified media playback work; **Netflix and
other VMP-enforcing services do not play** and require Dunton's licensed
release. Never "plays Netflix," never "full DRM support," no fine-print
inversion — the E100/1044 result makes an over-claim immediately false in
front of any user who tries. Once VMP is real, the claim upgrades to the
supported-services list. This applies the Orion lesson recorded in the
[MV2 note](../research/2026-08-29-hn-mv2-removal-and-dunton.md): a browser
audience tests claims the same day and remembers a false one.

## Non-goals

- **Not a scheduling decision.** Implementation enters the queue per the
  existing sequence; ADR-0027's delivery timing stands.
- **Not a blocking change.** RFC-0016 owns content blocking; the two
  share only the Profile-boundary rule.
- **No MV2, no bundling, no CDM mirroring** under any option.
- **Not legal clearance.** The fetch-from-Google posture and the redirect
  design get legal review before any public build ships them (gate G3).

## Platform reality and the no-license question

The [no-license options note](../research/2026-08-30-drm-without-widevine-license.md)
resolves the founder's "Netflix without paying" question and reshapes the
staging above with three facts:

- **The license is free of fee, gated by Google's approval** — and the
  indie experience of that gate is denial-by-silence over months. So the
  cost was never money; the scarce resource is approval, which Dunton must
  assume may never arrive.
- **macOS has no clean no-license path to Netflix.** The community Linux
  workaround (ChromeOS aarch64 CDM + ChromeOS user-agent → 720p, no VMP)
  cannot run on macOS: that CDM is a Linux ELF binary and Darwin's loader
  handles only Mach-O. The only CDM macOS can load reports macOS and hits
  the VMP wall. This makes the licence (Decision 3) the sole clean macOS
  fix.
- **Linux is different.** A future Linux Dunton *can* run the
  ChromeOS-CDM-plus-UA path for no-license 720p Netflix — a real
  differentiator, wrapped in this RFC's consent gate and an honest
  720p/ToS disclosure.

Consequent additions to the posture:

- **macOS interim — external handoff (Decision 5 companion).** Where
  Dunton cannot serve a VMP-gated service, it offers a one-click open in
  Safari (FairPlay plays Netflix natively) or the Netflix app. Honest,
  zero-license, works today; replaces a broken page with a deliberate
  handoff. This is the macOS answer until a licence lands.
- **Circumvention stays ruled out.** Dumped/leaked CDMs and provisioning-
  cert extraction are a standing boundary (legal exposure, revocation,
  ToS), not an option on the table.

## Gates

- **G1 — CDM-load proof on a correctly-signed build. ✅ MET 2026-08-30.**
  Spike E3 found the load blocked only by Helium's upstream signing flag,
  then proved the fix: the CDM-hosting helper re-signed per Decision 2's
  rule (exemption entitlement, no hard `library-validation` flag) loads
  the CDM (`Media.EME.CdmLoadResult` success) and Widevine license
  negotiation begins. This settles the signing/packaging question — zero
  source divergence for Dunton's own builds.
- **G1b — Netflix rejects unlicensed macOS playback (VMP). Found
  2026-08-30.** With the CDM loaded, Netflix still returned E100/1044 on
  every title because macOS Netflix enforces VMP signature files, which
  require the licence (Decision 3). This is a finding, not a gate failure:
  it relocates Netflix support from stage D to stage A. Options A/B/C are
  not triggered — the CDM works — but the RFC no longer claims unlicensed
  Netflix.
- **G1c — Does any service play unlicensed on macOS? (spike E5, open.)**
  Test a VMP-optional desktop service to determine whether stage D has
  standalone user value or whether desktop DRM is licence-gated end to
  end. Sharpens whether D ships before A at all (review question 6).
- **G2 — Service-policy snapshot (spike E5).** Dated no-VMP behavior of
  the major services, setting Decision 4's copy.
- **G3 — Legal review** of user-initiated fetch, the redirect responder,
  and the consent copy.
- **G4 — Consent-surface review** against Dunton's consent and
  founder-confirmation conventions before the prompt ships.

## Falsifiers

- Google closes unlicensed component fetch of the CDM → Decision 2 falls;
  the posture reverts to licence-first (Decision 3 accelerates, options
  B/C interim).
- Services drop no-VMP tolerance broadly → Decision 4's claim becomes
  "DRM requires our licensed release," and Decision 3 becomes the only
  path to any DRM value.
- The licence, once examined, imposes terms incompatible with Dunton's
  GPL posture or service boundaries → Decision 3 falls; unlicensed
  standard-quality remains the ceiling, documented.

## Required contract work if accepted

- An ADR recording the posture (new ADR or ADR-0027 amendment — reviewer's
  choice), closing research-ledger open work item 5.
- Round 05 findings finalized with E3/E5 evidence and dispositioned.
- The consent prompt added to the owning consent-surface contract when one
  exists; the feature charter carries G1–G4.
- Launch-gate docs gain the VMP/licence trigger of Decision 3.

## Review questions

1. Per-Profile enablement (Decision 1) vs Brave's browser-wide switch:
   right call, or does per-Profile consent-fatigue argue for
   browser-wide-with-per-Profile-override?
2. Should enabled Profiles poll for CDM security updates routinely (Brave
   behavior) or only on DRM use (Decision 2's stricter default)?
3. Does the Widevine redirect belong in Dunton's component service from
   day one, or may the private alpha call Google's endpoint directly?
4. Should the UI surface the ceiling ("Netflix and similar need our
   licensed release") at the consent prompt, in settings, or both?
5. Is the branded-derivative trigger for the licence application
   (Decision 3) the right moment, or — given VMP gates the flagship
   services — should the application start earlier despite the stall risk?
6. Given round 05's VMP finding, does unlicensed stage D have standalone
   user value (services that play without VMP), or should DRM ship only
   once licensed? Spike E5 (G1c) answers the factual half; this question
   is the product call on top of it.

## Related

- [Round 05 spike: charter](../research/05-widevine-cdm-spike/prompt.md) and
  [findings](../research/05-widevine-cdm-spike/findings.md)
- [MV2-removal note](../research/2026-08-29-hn-mv2-removal-and-dunton.md)
- [RFC-0016](RFC-0016-profile-owned-content-blocking.md) — the shared
  Profile-boundary rule
- [ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)
  — service boundaries, licence posture, delivery timing
- Brave primary sources: [`browser/widevine/README.md`](https://github.com/brave/brave-core/blob/master/browser/widevine/README.md),
  [`widevine_utils.cc`](https://github.com/brave/brave-core/blob/master/browser/widevine/widevine_utils.cc),
  [`widevine_permission_request.cc`](https://github.com/brave/brave-core/blob/master/browser/widevine/widevine_permission_request.cc),
  [`components/widevine/constants.h`](https://github.com/brave/brave-core/blob/master/components/widevine/constants.h)
