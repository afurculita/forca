---
feature: helium-browser-foundation
app: dunton
target_url: native-macos-canonical-evidence
mode: full
generated: 2026-09-03T16:30:23Z
git_sha: 953760894dcc091341a6346fee6957a83614a8dc
stories_run: 2
stories_pass: 2
stories_hold: 0
stories_fail: 0
stories_skipped: 0
overall_health: 100
---

# helium-browser-foundation — Issue 01 QA report (20260903T163023Z)

## Summary

Reconstructed the complete Issue 01 `qa-auto` story scope from the canonical, already-verified native evidence packet. US-01 and US-28 pass. US-02 is separately recorded in `qa/manual-log.md`, as required by its `qa-manual` verification mode. Production signing is accepted separately by US-29 and Issue 12.

This report records existing evidence only. It did not launch the application, recapture the UI, or make new verification claims.

## Top findings

1. **US-01 — pass** — Dunton product, bundle/profile, assets, links, visible identity, and production-destination checks pass. Production signing is outside this story and remains owned by US-29 and Issue 12.
2. **US-28 — pass** — the clean-install audit records only three user-navigation destinations and classifies the story as passed.

## US-01 — pass

- **Statement:** As a browser user, I want Dunton to present only Dunton-owned identity, so that I know which product and organization I am trusting.
- **Acceptance:** a fresh install audit finds no user-visible Helium name, artwork, bundle/profile identity, support link, privacy link, or production destination; production signing identity is accepted separately by US-29
- **Verdict:** ✅ pass
- **Verified subset:** Dunton bundle identifier `com.dunton.browser`, name `Dunton Browser`, executable `Dunton`, profile directory `Dunton`, local Dunton policy routes, forbidden visible markers absent, and identity audit passed.
- **Canonical application:** `apps/dunton/apps/browser/product/evidence/application.json` — SHA-256 `fededdb691117786f179b991fd61fce165461e14a253958f104c843cad5898d1`
- **Identity audit:** `apps/dunton/apps/browser/product/evidence/identity-audit.json` — SHA-256 `95817604b07427d1de12b74d96a376a5217824d902eeba022afe0c2b03983daf`
- **Application binary:** SHA-256 `53f6a11c4a0cec83de71e9c3492279ad0593efcd7572ee480d56b4a58e5d97df`
- **Application tree manifest:** SHA-256 `09cf6db4657e69bc8d60a366b5082863b7bcfbd408c91c268ccaaf9e99012586`

## US-28 — pass

- **Statement:** As a privacy-conscious user, I want inherited service endpoints disabled, so that a clean Dunton install communicates only with documented destinations.
- **Acceptance:** a clean-install network audit observes only allowlisted Dunton endpoints, user-selected provider endpoints, or documented unavoidable certificate/revocation endpoints
- **Verdict:** ✅ pass
- **Result:** `us28_status: pass`; the three observed destinations are classified as user navigation (`https://example.com/`, its DNS request, and its TLS connection). No inherited Helium production destination is reported.
- **Clean-install capture:** `apps/dunton/apps/browser/product/evidence/clean-install-capture.json` — SHA-256 `7f7ad8108dde1e3a7936a9cdf46e68558f6137463f89ee18360ea0c5358579c1`
- **Network audit:** `apps/dunton/apps/browser/product/evidence/network-audit.json` — SHA-256 `c4c5975d05b088398ab7c848933a778627779c9f5ba4787d55ab2ab7141e01b3`
- **Initial netlog:** SHA-256 `4f5f707dc0938d4304fa4b437d565ff9a8895f8b2947665bdd7acdaae294ab0e`
- **Same-profile relaunch netlog:** SHA-256 `e1600b6eda2842e2dd82b595915857c5c489cea4410620d9ccfc610ea122ce56`

## Bound manual-review evidence

- **Review input:** `apps/dunton/apps/browser/product/evidence/onboarding-review-input.json` — SHA-256 `6dac48071f985c42b51271c6d6644551a6d3bde72b91fa5fd38968204ca7558c`
- **Review receipt:** `apps/dunton/apps/browser/product/evidence/onboarding-review.json` — SHA-256 `01a1eda43574dfb93670621eabc56485b1b434143a7573cad97addb6e8f8e297`
- **Reviewer:** `{"id":"afurculita","role":"founder/operator"}` at `2026-09-02T19:35:28Z`
- **Founder statement:** `I confirm all five pass. Reviewer: {"id":"afurculita","role":"founder/operator"}`
- **Five witness hashes:** first paint `68e1be91ae08eea9fccf1a5de131e1d08b245ee0b5111dc16a8adb03fdc98198`; local policy pages `50d4da3a26abeeefa433747657e107aaaf34f7627d6e17a13dfedec9ed48c358`; dismissal/relaunch `9fe62cde8490f6aa57862787950893bc9073d2aa6082ae3d80a29c473dbb8a5d`; keyboard focus `7638a48f1ee0cb0225d9ebde2cc303e0ae208b396729b780920b02559d966395`; browse without account `81d0ccb397c1e52e42fb184e768e04ffda140b6954a2b93e50e2447dfe24e3a3`.

## Overall issue verdict

`apps/dunton/apps/browser/product/evidence/verdict.json` (SHA-256 `11cb05bbc4a35554115ce22d30cc7cd472bdccb3a3447a6f59b55a26129f3cde`) records `BOUNDED-PASS`. Under the revised boundary, US-01, US-02, and US-28 are satisfied. The bound receipt still makes no signing-complete claim; US-29 and Issue 12 own that work. Issue 01 may close after its focused L3 commit.
