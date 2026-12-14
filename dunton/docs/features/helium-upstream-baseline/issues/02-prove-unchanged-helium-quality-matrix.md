---
status: ready-for-agent
category: enhancement
app: dunton
feature: helium-upstream-baseline
created: 2026-08-25
assignee: ~
depends-on: [01, 03]
delivery: feature
write_paths:
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/**
  - apps/dunton/docs/features/helium-upstream-baseline/.work/acceptance.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/STATE.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/worklog.md
---

# Prove unchanged Helium browser quality with the U1 matrix

## Stories

- US-09 — bind the U0 artifact and re-check the newest stable matched pair.
- US-10 — measure unchanged-browser startup, idle process usage, package bytes, and browser-observed traffic.
- US-11 — prove the Q2–Q7, Q9, and Q10 browser behaviors in isolated mock-Keychain lanes.
- US-12 — record the required Q8 accessibility witness and Q11/Q12 fresh-account native evidence.
- US-13 — derive a deterministic U1 `GO` or `NO-GO` verdict that fails closed.

## Agent Brief

**Category:** enhancement

**Summary:** Produce the approved U1 Q0–Q12 evidence packet for the exact
newest-stable, unchanged Helium artifact accepted by U0.

**Current behavior:** U0 proves the `0.15.7` / `0.15.7.1` pair built and
completed a bounded mock-Keychain smoke. It deliberately does not prove
profiles, extensions, downloads, media, certificates, accessibility, content
blocking, native bangs, ordinary launch, or real Keychain persistence.

**Desired behavior:** `evidence/u1/` contains only small, deterministic
contracts, fixtures, validator code, compact results, and SHA-256 references.
All logs, NetLogs, screen/VoiceOver witness material, process samples, app-tree
manifests, TLS material, downloaded/media bytes, and raw browser outputs live
under the immutable external candidate root. No U1 action changes Helium core,
helium-macos, the built app, the DMG, signing, or distribution state.

**Key interfaces:**

- U0 artifact binding — tags, commits, trees, packaging-to-core gitlink,
  Chromium pin, procedure hash, app/executable/app-tree/DMG hashes, and fresh
  primary-upstream release metadata.
- Matrix contract — one isolated result for Q0–Q12 with mode, allowed claim,
  raw absolute path, byte count, SHA-256, cleanup record, and pass/fail facts.
- Raw-evidence boundary — repository JSON never embeds raw host IDs, secrets,
  private keys, credentials, or browser logs; those objects are retained only
  externally and referenced by immutable digest.
- Deterministic validator — recomputes all compact derivations and yields `GO`
  only when every mandatory case is `PASS`; otherwise it yields `NO-GO` and all
  blockers.

## Acceptance criteria

- [ ] Q0 confirms the selected source pair is still the newest stable matched
      pair before any U1 browser case begins, and every U0 artifact identity
      and hash matches. A changed selection stops U1 for a U0 refresh.
- [ ] Q1 records app, executable, app-tree, and DMG bytes; monotonic
      launch-to-CDP and launch-to-first-HTTPS clocks; complete process-tree
      CPU/RSS raw samples and min/median/max/p95; NetLog digest; and one
      classification for every observed destination.
- [ ] Q2–Q7, Q9, and Q10 each use their own process, port, evidence directory,
      fixture state, and fresh profile. Their cleanup proves no case listener
      or process remains.
- [ ] Q3 uses exactly two profiles: A across two launches and distinct B across
      one launch, with three unique process/port identities and isolated state.
- [ ] Q4 installs the target only through the visible `chrome://extensions`
      Load unpacked UI, then observes persistence, disable/re-enable, confirmed
      uninstall, and post-uninstall absence through a controller-only relaunch.
- [ ] Q7 proves ordinary `https://example.com/` and a controlled local
      self-signed invalid-TLS interstitial without trust-store mutation or any
      certificate bypass.
- [ ] Q9 pins uBlock component `blockjmkbacgjkknlgpkjjiijinjdanf` and proves
      request plus execution behavior across visible enabled → disabled →
      enabled toggles with temporary local filters removed afterward.
- [ ] Q10 records the fetched catalogue count/hash/time, requires a nonempty
      schema-valid root array with exactly one valid `w` row, and drives `!w
      cats` through the visible omnibox suggestion and Return to Wikipedia;
      parsing alone cannot pass and a legitimate final redirect is allowed.
- [ ] Q8 is a signed manual keyboard-and-VoiceOver attestation covering the
      tab strip, omnibox, profile control, extension UI, and download UI.
- [ ] Q11 and Q12 run only in a founder-created fresh macOS account from an
      exact metadata-preserving transfer archive extracted by that account under
      `/Users/Shared/Helium-U1/<run-nonce>/`, using no mock, CDP,
      remote-debugging, or injected-profile flag. The staged byte+mode+xattr
      manifest matches U0 before and after the native lane; the
      transfer archive and staging tree are deleted after evidence import.
- [ ] Q12 probes only Helium service `Helium Storage Key` and account `Helium`:
      absent → plain launch → present → restart → present → delete → absent. It
      retains only booleans and hashes, never secret bytes, user identity, or a
      Keychain dump.
- [ ] Q4/Q8/Q11/Q12 receipts and founder signatures verified against a
      pinned public key bind each canonical receipt; Q11/Q12 additionally bind
      the fresh-account assertion, run nonce, archive/script/manifest hashes,
      and timestamps, without a username or raw host identifier.
- [ ] Mutation tests prove the validator rejects missing, swapped, reused,
      overclaimed, malformed, secret-bearing, stale, or misclassified evidence;
      a clean derive/check cycle is deterministic.
- [ ] `matrix.json` names exact required observations, semantic `PASS`
      predicates, allowed modes, and `allowed_claims` for Q0–Q12; case verdicts
      use only `PASS`, `FAIL`, or `BLOCKED`.
- [ ] Raw-reference validation is schema/path allowlisted, symlink-safe,
      canonicalizes with strict existence, requires files under the external
      root outside the repository, streams hashes, and reports malformed
      JSON/path/time plus all other discoverable blockers in one `NO-GO`.
- [ ] The U1 `GO` decision requires Q0–Q12 `PASS`; every other outcome is an
      exhaustive `NO-GO`. U0's verdict and the independent distribution
      `NO-GO` remain unchanged.

## Out of scope

- Source, build-script, app-bundle, DMG, code-signing, notarization, updater,
  branding, endpoint, asset, or product-behavior changes.
- Default-browser registration, broad Keychain/passkey claims, WCAG
  conformance, DRM/Widevine coverage, performance budgets, and public release.
- A fresh macOS account created with automation, `sudo -n`, or an existing
  interactive user account.

## Implementation notes

- Use Python 3 standard library modules (`argparse`, `hashlib`, `http.server`,
  `json`, `pathlib`, `ssl`, `statistics`, `subprocess`, `time`, `unittest`, and
  `urllib.request`) for contracts, fixtures, transport, and validation.
- Treat the existing candidate scripts as U0 provenance only. Do not edit,
  rerun, ad-hoc re-sign, or use their signing helpers in U1.
- An unresolved Q11 or Q12 is a recorded U1 `NO-GO`, never a reason to weaken
  its lane or patch upstream.

## Blocked by

U0 is complete. Q11 and Q12 remain execution-blocked until the founder creates
a fresh dedicated macOS account and makes it available for the native lane.

## Comments

- 2026-08-25 status → ready-for-agent. Founder approved the mandatory tiered
  Q0–Q12 matrix and its proof boundaries.
