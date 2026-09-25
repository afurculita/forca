---
work_item: helium-upstream-baseline
app: dunton
lane: full
status: in-progress
phase: L3.commit
next: ~
blocked-by: ~
created: 2026-08-20T23:50:00+03:00
updated: 2026-09-25T06:20:00Z
---

# helium-upstream-baseline — STATE

## Lifecycle status

U0 is `GO` for the current newest pair:

- Helium `0.16.2` — `b0cbc001d3798950f1eef654bd0e747c18fd6f43`
- helium-macos — `e03ee6d666be4a82e37d91b431df7bddf615839e`

Attempt 14 proves the unchanged build and exact clean sources but remains sealed
`FAILURE` at `smoke-tabs`. The immutable direct follow-up proves bounded smoke
on the exact retained hashes. Attempt 15 was never approved or launched and is
abandoned as superseded.

Run 02 remains optional and `not-attempted`. Distribution remains separately
`NO-GO` for 32 asset replacements, two endpoint remediations, and three ledger
unknowns. No Dunton patch or public-release authorization follows from U0.

The founder-approved mandatory Q0–Q12 U1 design and its eight-slice execution
plan passed the independent engineering gate. Immutable Run14 ended fail-closed:
Q0 reconfirmed `GO`; Q1–Q3 retain bounded raw evidence and clean teardown but
no case verdicts; Q4 is evidence-availability `BLOCKED` because its native and
founder receipt is unavailable. U1 is optional and inconclusive, not a
browser-quality or release-gate satisfaction.

The release-tag plus exact-packaging-commit authority contract now passes its
independent quality gate. Its complete regression suite passes 330/330, and a
synthetic `0.16.2` candidate reaches the top-level `GO` path. This validates the
evidence machinery only; it does not promote the candidate before its fresh
upstream build and smoke pass.

Attempt-13 implementation, specification, quality, and native checks passed
but were superseded before launch: its entrypoint test hard-coded mutable
`mode0755` and failed on the correctly sealed `0555` surface. Receipt SHA is
`3f6c3438ae62d46c0b5354b7717fc85a0e8f2a05fbd0bd0e07837c2ceee1fe09`, sealed
approval SHA is
`eed0ae9ece4387cad2e8fbd90276fc7ac6289ac492bc6328fc31bd3f02542369`, and
surface manifest SHA is
`2f7deaf7229b700f11f083eb4353431369a07a477b21a18a69d15f4a1fa2e251`.
Attempt-14 sealed after the unchanged official `./build.sh arm64` exited `0`
in `11,931.8803345s`, with bootstrap `212/212` and Ninja
`56,979/56,979` (`57,191` records). Sources remained exact and clean. The
pre-smoke app manifest, DMG, and executable SHA-256 values are
`572d2479d1e1487c0d1514a57337420d8462b24c6e9c4c9d6c9c62467b70378a`,
`2a9dd014483d4f1939bd8ecb71c655cf5ca0912a474ce0a1576825de92659e04`, and
`6d8ef1e0c61f2f890e553f0b9f8c5b92c51461ea28f1f03bfe404cc4b47c125a`.
HTTPS `example.com` returned
`200` over TLS 1.3; closing returned HTTP `200` with `Target is closing`; and
full cleanup passed. The sole sealed failure was `smoke-tabs`: the created
target remained after the existing approximately four-second close poll.
Terminal SHA is
`fd44817d661c4dd113ff24941765417107f39a02657c6c627e56e04b156a7992`; status
SHA is
`953625eec6695ada34a4bcceba4fbba81c8c79b2c9b2e76a42ca5a2d086e08c`.
The exact-hash direct follow-up passed in `1.553s`; its read-only immutable
`evidence.json` has SHA-256
`0bcd8eac4194c37b22d6b565fb6ab5b7e7ae1910804dfa7976a608211c2dec84`.
Attempt 15 was never approved or launched and is superseded.

## Proof boundary

The smoke proves startup, HTTPS navigation, tab lifecycle, natural shutdown,
and cleanup with a mock/in-memory Keychain. It does not prove real macOS
Keychain integration, credential persistence, or default end-user launch.

The `0.15.6` / `0.15.6.1` evidence is immutable historical feasibility
evidence. Failed no-switch attempts are diagnostic only.

## Artifacts (latest)

- `evidence/verdict.json` — derived scoped verdicts
- `evidence/runs/run-01.json` — current build and smoke record
- `evidence/source-inventory.json` — pins and 174-file/15-CIPD closure
- `evidence/inherited-ledger.json` — current patch, licence, asset, and endpoint ledger (SHA-256: `c4260853be0344b88424b8eb647b088eb61596a9f384a6c654f50f8024e102ac`)
- `evidence/retained-artifacts.json` — 39 bound evidence artifacts
- `.work/acceptance.md` — current 8/8 U0 acceptance
- External Attempt 14 direct follow-up: `/Users/afurculita/Developer/dunton-helium-evidence/helium-upstream-baseline-20260829/attempt-14-direct-smoke-followup-20260830T200419259Z/evidence.json`
- `u1-quality-matrix-design.md` — founder-approved mandatory U1 contract
- `.work/plans/2026-08-25-02-prove-unchanged-helium-quality-matrix.md` — engineering-approved U1 execution plan
- External immutable candidate: `/Users/afurculita/Developer/dunton-helium-evidence/helium-upstream-baseline-20260825/candidate-0.15.7-0.15.7.1-attempt-11`
- External immutable U1 Run14: `.../u1/run-14` and private `.../u1/run-14-operator-logs`

## Next action

Attempt-01 for Helium `0.18.1` / `0.18.1.1` launched `2026-09-25T06:13:46Z`
(external root `helium-upstream-baseline-20260925`, parent approval
`96949c63…`; see worklog 2026-09-25). Next: read `attempt-01-terminal/` when it
seals (~4 h); on success retarget `evidence/validate_evidence.py`, record the
ledger diff and the rehearsal record; on failure classify upstream/harness/host
and open attempt-02. Issue 02 (U1) follows the refresh.

## Previous next action (2026-08-31, superseded)

Resume Dunton Browser Foundation work on the proven `0.16.2` base. Do not run
more baseline attestation unless the upstream pair changes or optional
assurance is explicitly requested. Attempt-01 proved the unchanged build and bounded smoke but remains
diagnostic because its evidence capture had mutable gaps. Attempt-02 sealed
before checkout/build because the toolchain bridge rejected Homebrew's approved
Python symlink. Attempt-03 reached the literal build command, then macOS AMFI
killed the copied Apple `bash` with a launch-constraint violation. Attempt-04
launched at `2026-08-29T15:29:56.418060Z` and failed at
`2026-08-29T15:41:47.595511Z` (exit `1`) because relative `TMPDIR` became
invalid when the upstream patch changed cwd; terminal SHA is
`7f02e0de20f8d5fab7b8c59382530b287220c4cd83d124875e039a75a102802a`, and
candidate status SHA is
`f02860bb9d2215c27871c13583b6f253fbda0de1d90f81825e0f263b1c4e6533`.
Attempt-04 is sealed and will not be retried. Attempt-05 is prelaunch-ready
with absolute candidate-owned build ephemera, closed PATH basename/
`sw_vers`/`xcode-select`, descriptor-bound Task2 copy, unchanged retained-FD
`./build.sh arm64`, an explicit trusted-ancestor boundary, real tool preflight,
and full cache before/after. Attempt-05 launched at
`2026-08-29T16:38:39.129080Z` and sealed failed at
`2026-08-29T16:39:25.160289Z` at `pre-build-tool-preflight` with exit `1`:
the harness invoked Chromium `build/config/apple/sdk_info.py` from
`helium-macos/helium-chromium` before the official build had materialized
Chromium under `build/src`, so the file was absent. This was harness sequencing,
not a Helium compilation failure. Terminal SHA is
`a4e1df2a9336268168d4e6b29fcccac57e3e10b095952b91f8532749d11e3f13`; candidate
status SHA is `7fce56ce2742e71dbaa1601465937536a0754620cb7ba0965d4fc84bfc1e5c31`.
Attempt-05 is sealed and will not be retried. Attempt-06 was created and
launched at `2026-08-29T16:55:21.360653Z` after root and independent reviews
approved it, with external approval SHA
`728586fc6e83177f9b4ec42d1006cae475f42d9d62fbaf6330b8105549c54e19` and fresh
Task2 receipt SHA
`d675c11b02802b590628d104548f755930486f52db108ac51d0cb7a64a3bd633`. The
76/76 prefreeze tests passed, and the repaired schema2 prebuild passed all
Git/patch/Xcode/SDK probes. Attempt-06 sealed failed at
`2026-08-29T17:09:03.953871Z` with exit `1` during official build/GN bootstrap,
before Chromium compilation: generated GN Ninja commands invoke bare
`clang++`, but the closed PATH bridge omitted `clang`/`clang++`, producing
`/bin/sh: clang++: command not found`. This is harness bridge incompleteness,
not a compiler/PCH failure. Terminal SHA is
`556a898657deef7c1cde83dd4af6f929110681dc9add5c65c7291bc3e6ccce89`; candidate
status SHA is
`a85b18cdef1cbe22d81a08d74142cbe1f24b104a01e34fb9a680479dfb98264c`.
Attempt-06 is sealed and will not be retried. Attempt-07 was created and
launched at `2026-08-29T17:32:23.845169Z` after independent spec/quality and
frozen-approval reviews approved it. Approval SHA is
`8d044f573fd1fc806b265d993f8b43ec39a56d14a54ba335445c1f98ae4e420c`; the
Task2 receipt SHA is
`746d73c5ab1af3afc19507473de5f628b11c474c00a0cb0c310b0cb621af6044`.
The 78/78 test suite passed. Schema2 prebuild passed Git/patch/Xcode/SDK
probes and the real closed-PATH C++23 compile/archive/link preflight. The
unchanged official `./build.sh arm64` reached real Chromium Ninja `2690/56979`
before attempt-07 sealed failed at `2026-08-29T17:50:49.070398Z`. Crashpad
`mig.py` invokes bare `mig`, but the closed PATH omitted that host tool, causing
`FileNotFoundError`. Candidate-local Clang 23 worked; this was not a PCH or
compiler failure. Official build start was `2026-08-29T17:33:19.946544Z`.
Terminal SHA is
`eaca8160b9e6929489e5935de49dc5f77bd1014fc7132a01f10f4dd78c922d24`; candidate
status SHA is `8a7e414dd41d0354a13e5b07de6c99f80ae62eaf71f1a4b94ddc61171c732170`.
Attempt-07 is sealed and will not be retried. At that checkpoint, attempt-08
did not yet exist or have a launch claim. Foundation stays blocked until the
complete host-tool boundary is designed and a fresh build/evidence attempt
completes.
Attempt-08 was then approved independently and launched under `caffeinate` at
approximately `2026-08-29T18:13Z`; fresh namespaces and source imports exist,
and the build is still running. Attempt-07's failure was artificial: the spec
audit established that a closed PATH is not required. The clean and elegant
attempt-08 boundary uses exact `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`
and
`PATH=/opt/homebrew/opt/python@3.13/libexec/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin`,
records pre/post values, and uses a trusted-host non-hermetic contract with
semantic MIG plus compile/archive/link checks. The 80/80 suite passed with an
independent `GO`; Task2 receipt SHA is
`b3efb030574fda23e1798ff53448b1d7af7e9b928f0511709cc7cd59f89e5027`, and parent
approval SHA is `4e6909d1f1736baa56bf70a2ebe29d2abbca33207ac81d7618a4903af39fe21d`.
At launch, live recheck selected release `0.16.2` (published
`2026-08-28T19:38:55Z`), core commit
`b0cbc001d3798950f1eef654bd0e747c18fd6f43` tree
`507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf`, and helium-macos main commit
`e03ee6d666be4a82e37d91b431df7bddf615839e` tree
`143f06008938ed6faba6f039c8e6e1878240025a`. Generated `build/src` trees from
sealed attempts 06/07 were removed as reproducible cleanup; terminal/status
hashes remained unchanged and free space rose from 65 to 98 GiB. Attempt-08's
official unchanged `./build.sh arm64` started at `2026-08-29T18:13:43.888732Z`,
finished at `2026-08-29T21:49:11.086438Z` after `12927.082651s`, completed all
`56979` Ninja actions, and produced `out/Default/Helium.app`, the four expected
top-level `Helium Helper*.app` bundles, and
`build/helium_152.0.7977.64-2.1_macos.dmg`. The harness then failed its artifact
gate at `2026-08-29T21:49:16.182412Z` because it globbed `*.app` and incorrectly
required `len==1`; this is an artifact-cardinality harness bug, not a Helium
build/compiler failure. Terminal SHA is
`32bb1e3990ade59aa5a7cd610d377c146c6148cecd92467c8a61a99e64ab0a74`; status
SHA is `6b263aa136387aeee61aae368e1c974938cfa8b44d3e0518b09e005cce429682`.
Attempt-08 is sealed and will not be retried. Next: validate the exact
`out/Default/Helium.app` while allowing helper-app siblings, then use a fresh
surface, receipt, approval, and run for attempt-09. Attempt-09 does not exist
or have a launch claim.
