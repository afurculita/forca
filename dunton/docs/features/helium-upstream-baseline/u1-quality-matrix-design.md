---
title: Dunton — Helium U1 unchanged-browser quality matrix
type: design
app: dunton
feature: helium-upstream-baseline
stage: U1
status: review
date: 2026-08-25
depends_on: [U0]
---

# U1 unchanged-browser quality matrix

## Outcome

Prove that the exact newest-stable unchanged Helium artifact accepted by U0
provides a usable browser-quality foundation on Apple Silicon. U1 produces
evidence only. It does not patch, brand, sign, notarize, distribute, or add
Dunton product behavior.

U1 passes only when every mandatory case below passes against the U0-bound
artifact. A failed case is preserved and produces U1 `NO-GO`; it is not
permission to modify upstream source inside U1.

## Chosen approach

Use a tiered matrix because one launch mode cannot prove every claim honestly:

1. **Automated isolated lane** — repeatable browser behavior and measurements
   with fresh browser profiles and upstream's `--use-mock-keychain` switch.
2. **Native lane** — ordinary application launch and an explicit real-Keychain
   persistence case without mock, CDP, remote-debugging, or injected-profile
   flags.
3. **Manual accessibility lane** — witnessed keyboard and VoiceOver traversal
   of native browser controls that CDP cannot validate.

The alternatives are rejected:

- A mock-only automated matrix cannot prove native launch or Keychain behavior.
- Full public-release certification would pull signing, notarization, updater,
  endpoint remediation, and distribution work into U1.

## Artifact binding

U1 consumes and rehashes the U0 artifact; it does not repeat the three-hour
build unless upstream freshness selects a different matched pair before U1
execution.

The packet must bind:

- Helium core tag, commit, and tree;
- helium-macos tag, commit, tree, and core gitlink;
- Chromium version and revision;
- U0 build-procedure hash;
- application executable hash;
- complete app-tree manifest hash;
- DMG hash.

Before execution, primary upstream metadata is checked again. If a newer stable
matched pair exists, U1 stops and U0 is refreshed first. Results from different
pairs may not be merged.

## Evidence architecture

Compact contracts and summaries live at `evidence/u1/`. Large raw artifacts
live under the immutable external candidate root and are referenced by absolute
path, byte size, and SHA-256.

```text
evidence/u1/
  README.md
  matrix.json
  run-01.json
  verdict.json
  validate_u1.py
  test_validate_u1.py
  fixtures/
    extension/
    site/
  runs/run-01/
    artifact-bindings.json
    measurements.json
    network-summary.json
    automated-results.json
    native-results.json
    accessibility-attestation.md
    artifact-sha256.txt
```

Each case owns a new profile, fixture state, process, port, evidence directory,
and teardown. No case may inherit another case's cookies, extension state,
downloads, credentials, or process.

## Mandatory matrix

| ID | Case | Mode | Passing observation |
| --- | --- | --- | --- |
| Q0 | Artifact binding | deterministic | Every U0 identity and hash matches; source pair is still newest stable. |
| Q1 | Startup, package, idle, network | automated mock-Keychain | Record app/DMG bytes, launch-to-CDP and launch-to-first-HTTPS readiness, fixed-window process-tree CPU/RSS samples, NetLog, and classified destinations. |
| Q2 | Navigation and tabs | automated mock-Keychain | HTTPS load, back/forward/reload, second-tab open/close, natural shutdown, no crash, process, or listener residue. |
| Q3 | Profiles | two isolated browser profiles | Create, use, close, and reopen both profiles on the stable IANA `https://example.com/` origin; transcript-bound navigation, matching commit, and complete load precede storage, while benign state persists within one and does not cross into the other with exact exception-free `A` string and object/null results. |
| Q4 | Extension lifecycle | pinned benign unpacked extension | Explicit install, visible operation, enable/disable, relaunch persistence, and removal are observed. |
| Q5 | Downloads | pinned controlled fixture | Browser-initiated download completes with expected name, byte size, SHA-256, presentation, and cleanup. |
| Q6 | Media | controlled local fixture | Audio/video starts, pauses, resumes, and ends without decoder failure; exact fixture codecs are recorded. |
| Q7 | Certificates | trusted and invalid TLS fixtures | Trusted HTTPS renders; invalid TLS remains blocked without bypass; certificate facts are captured. |
| Q8 | Accessibility | manual keyboard and VoiceOver witness | Tab strip, omnibox, profile control, extension UI, and download UI expose usable names, focus order, and operations. |
| Q9 | Content blocking | pinned controlled fixture | Shipped blocker state is visible; selected allowed and blocked requests behave as declared; toggle behavior is recorded. |
| Q10 | Native bangs | inherited Helium bang fixture | Omnibox input resolves to the expected direct destination; catalogue source and resulting URL are captured. |
| Q11 | Native/default launch | fresh macOS test account | Finder or `open -a` launch with no test/debug/profile flags opens a window and completes witnessed ordinary HTTPS navigation. |
| Q12 | Real Keychain persistence | fresh macOS test account | A benign controlled credential is written, read after restart, and removed; no secret or raw host identifier enters evidence. |

## Measurement rules

U1 records a baseline; it does not invent performance budgets.

- Startup clocks are monotonic and define both process-launch-to-CDP-ready and
  process-launch-to-first-HTTPS-ready.
- Idle measurement begins only after page readiness and a declared quiet
  settling interval.
- CPU and RSS cover the complete Helium process tree, use a fixed interval and
  sample count, and report raw samples plus median, minimum, maximum, and p95.
- Package measurement distinguishes app bundle, executable, and DMG sizes.
- NetLog records browser-observed traffic only. It is not machine-wide capture.
  Every destination is classified without claiming that U1 remediates it.

Completeness of the measurements is a gate. Their numeric values are findings,
not pass/fail thresholds until a later decision establishes budgets.

## Fixture rules

- Fixtures are minimal, deterministic, locally controlled, and hash-bound.
- The extension fixture requests only the permission needed for its visible
  test action and performs no external network request.
- Download bytes and media bytes have fixed SHA-256 values.
- TLS uses ordinary trusted HTTPS at `https://example.com/` plus a controlled
  local self-signed invalid endpoint. U1 never mutates a trust store and records
  setup and guaranteed external private-key teardown without retaining keys in Git.
- The content-blocking fixture contains one declared block target and one
  declared allow target. It tests inherited parity, not filter-list quality.
- The bang case uses one inherited Helium catalogue entry. It does not define
  or test Dunton's future bang catalogue.

## Proof boundaries

- Mock-Keychain cases prove behavior only under Chromium's mock/in-memory
  credential backend. They cannot satisfy Q11 or Q12.
- A fresh `--user-data-dir` proves test-directory isolation, not a pristine
  macOS account or native Profile Manager behavior.
- “Native/default launch” means ordinary app launch, not system-default-browser
  registration.
- Q12 proves one controlled Keychain write/read/restart/delete lifecycle. It
  does not prove passkeys, arbitrary production logins, or all Keychain APIs.
- Accessibility evidence covers the named controls and assistive technology,
  not complete WCAG conformance.
- Media evidence covers only the retained fixtures, not DRM/Widevine or every
  codec.
- U1 does not clear branding, licensing, signing, notarization, updater,
  service, asset, or public-distribution obligations.

## Validator and verdict

The U1 validator fails closed when:

- an artifact/source identity differs from U0;
- newest-stable freshness is absent or stale;
- a mandatory case, fixture hash, raw artifact, result, or cleanup record is
  missing;
- a case reuses another case's profile or process identity;
- mock/test-mode evidence is presented as Q11 or Q12 proof;
- a recorded claim exceeds its lane's allowed proof;
- a secret, raw host identifier, or unclassified network destination appears;
- generated summaries do not match deterministic derivation.

`GO` requires Q0–Q12 `PASS`, no malformed evidence, and no unresolved U1
blocker. Otherwise the validator emits `NO-GO` with every blocker. The existing
U0 verdict remains unchanged and the distribution verdict remains independent.

## Execution order

1. Define schema, fixtures, negative tests, and artifact binding.
2. Implement measurement and network capture.
3. Run navigation, tabs, profiles, downloads, extension, media, TLS, blocker,
   and bang cases.
4. Perform the accessibility witness.
5. Perform native launch and real-Keychain cases in the isolated macOS account.
6. Derive the U1 verdict, run adversarial validation, and update acceptance,
   state, and worklog.

## Acceptance

U1 is accepted when:

- the active source pair is still the newest stable matched pair;
- the exact U0 artifact is bound and unchanged;
- Q0–Q12 pass with complete raw evidence and cleanup;
- validator mutation tests demonstrate that missing, swapped, reused,
  overclaimed, malformed, or secret-bearing evidence fails closed;
- a fresh derive/check cycle is deterministic;
- Dunton feature checks and the existing U0 validator remain green;
- the final report states measured values and every proof limitation.

U1 acceptance authorizes U2 fork-hygiene work only. It does not authorize a
Dunton derivative or public release.
