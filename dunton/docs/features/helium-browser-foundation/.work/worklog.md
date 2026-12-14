---
work_item: helium-browser-foundation
app: dunton
---

# helium-browser-foundation — Worklog

Append-only log of phase transitions, decisions, blockers. Newest at the bottom.

## 2026-08-26T18:51:49Z — Started

- Entry: L2.to-prd — approved specification ready for a canonical PRD.
- Goal: establish the Dunton Browser Foundation on the newest verified Helium baseline.
- Status: in-progress
- Lane: full
- Enrollment: inferred from the founder's explicit `/work helium-browser-foundation` instruction and prior approval of the recommended foundation design.

## 2026-08-26T18:54:58Z — L2.to-prd → L2.backlog

- Skill/agent: `to-prd` via `foundation_prd`.
- Artifact: `PRD.md`.
- Result: 36 canonical user stories, six deep modules, and all required PRD sections validated.
- Decisions: reused the already-approved foundation design; no new founder decision was required.
- Deferred gates: the existing Q1 and Q4 proof obligations remain explicit and were not silently closed.

## 2026-08-26T18:59:11Z — L2.backlog → L3.pick-issue

- Skills/agent: `to-issues` + `triage` via `foundation_backlog`.
- Artifacts: 13 ready-for-agent issue records plus `issues/execution-order.md`.
- Result: nine dependency-valid waves; all 36 PRD stories mapped exactly once.
- Deferred gates: Q1 and Q4 apply before issue 13/public beta and do not block Wave 1.

## 2026-08-26T18:59:34Z — L3.pick-issue → L3.plan

- Routing: selected Wave 1 from `issues/execution-order.md`.
- Mode: parallel.
- Issues: `01-own-dunton-identity-onboarding-and-network`, `04-route-profile-backed-spaces`, `10-produce-reproducible-compliant-release-evidence`.
- Prerequisite: the authoritative upstream baseline U0 verdict is GO.

## 2026-08-26T19:21:29Z — L3.plan blocked at plan-review

- Skill/gate: `writing-plans` with `grill-with-docs`, followed by `review` in challenge mode.
- Artifacts: three Wave 1 claim-scoped plans for issues 01, 04, and 10.
- Repair round 1: closed seven findings covering false GO claims, clean-root collision, split containment, protocol readiness, real evidence, baseline authentication, and CI wiring.
- Repair round 2: closed five findings covering tag/source ordering, deterministic artifact comparison, identity receipt separation, route-state validation, and duplicate split panes.
- Final verdict: FAIL after the two permitted repair rounds; source implementation did not start.
- Remaining blockers: derive product/patch/asset/source hashes from the tagged source and compare them to `application.json`; require `browser-core` authority for executable RoutePlans; require every Window context to be an available named browsing space even without tabs; hash exact stored receipt bytes for immutable binding.

## 2026-08-26T19:30:40Z — L3.plan fresh review repair round 1

- Closed the four carried blockers in parallel and reran the blocking review with a fresh independent reviewer.
- Fresh verdict: FAIL on six executable-plan gaps; source implementation remains untouched.
- Repair scope: separate post-commit provenance from immutable build-time evidence; define deterministic packet production and clean-run commands; require the reported issue-01 commit SHA and imported tag-object proof; bind the canonical committed Dunton mark by exact digest; replace substring compatibility checks with compile-level BrowserHost conformance.
- Repair round 1 is in progress across the three claim-disjoint plans.

## 2026-08-26T19:39:15Z — L3.plan repair round 1 re-review

- Closed all six round-1 findings and reran an independent blocking review.
- Verdict: FAIL on four remaining executable gaps; source implementation remains untouched.
- Final repair scope: correct clean-run checkout/build receipt paths; include every authenticated build input in deterministic corresponding source; validate archives before extraction; separate automated capture from a closed, witness-bound onboarding review receipt.
- Repair round 2 is the final automatic plan-repair round for this invocation.

## 2026-08-26T19:47:19Z — L3.plan terminal review stop

- Closed all four round-2 findings and ran the terminal independent blocking review.
- Verdict: FAIL after the two permitted repair rounds; no claims were acquired and no source implementation started.
- Remaining findings: normalize issue 10's corresponding-source contract to ten source members plus its separate manifest; add `apps/dunton/package.json` to issue 04's authorized writes; add and execute a compile-level consumer for the final migrated BrowserHost contract.
- Resume point: the next `/work helium-browser-foundation` repairs exactly these three findings and reruns plan review.

## 2026-08-26T21:00:14Z — L3.plan terminal review stop

- Repaired the three carried findings: normalized issue 10 to ten source members plus one manifest, authorized issue 04's root test-script edit, and added a final-contract TypeScript consumer.
- Repair round 1 aligned issue 04's authoritative/wave scope and added complete seven-tier route-precedence tests.
- Repair round 2 made issue 01 create its verified-absent product root and sequenced issue 10 after issue 01's reviewed focused commit and shared-resource release.
- Terminal verdict: FAIL on one exact command defect: the current machine lacks `/Users/afurculita/Developer/dunton-helium-foundation`, so the command must create and permission that parent before creating the issue root.
- No claims were acquired, no source implementation started, and nothing was staged or committed.
- Resume point: the next `/work helium-browser-foundation` applies that single parent-directory repair and reruns blocking plan review.

## 2026-08-27T06:21:31Z — L3.plan → L3.execute

- Repaired the sole carried command defect by safely creating and permissioning the external product parent before the verified-absent issue-01 root.
- Fresh independent blocking review verdict: PASS.
- Execution order: issues 01 and 04 run in parallel; issue 10 waits for issue 01's reviewed focused commit SHA and release of `dunton-helium-derivative-checkout`.
- Source implementation had not started at this transition.

## 2026-08-27T06:30:54Z — L3.execute issue 04 committed

- Implemented Profile-backed spaces, immutable Window containment, seven-tier routing, and the final public-contract compiler consumer.
- Review found and repaired stable validation-order precedence; independent re-review verdict: PASS.
- Verification: focused 19/19 and full Dunton 110/110, with zero failures or skips; static checks and diff check passed.
- Focused commit: `9cd24af68f3e8d9d2bb936f2857627557f502cd5` (`feat(dunton): add profile-backed browser spaces`).
- Released the issue-04 path and Git-index claims; issue 01 continues under the derivative-checkout lease.

## 2026-08-29T01:29:20Z — canonical derivative build started

- Verified upstream release metadata: core `0.16.1` has no matching macOS packaging release, so the newest compatible pair remains Helium `0.15.7` / helium-macos `0.15.7.1`.
- Fresh exclusive root: `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-canonical-1B0uqu` (mode `0700`).
- Exact commits: core `971d367d47ef82b3b6e3a4454aaf67e82c3e5f03`; packaging `88cfff0878eaf8891dd1c64f3c0db48778f7a25e`.
- Product source commit: `845ca96da1905c205645689ae041f725ade9b2c4`.
- The committed wrapper owns the fresh build and will preserve/authenticate the prepared tree before any resume.

## 2026-08-29T02:00:02Z — 0.15.7 derivative attempt parked

- Helium `0.16.2` at `b0cbc001d3798950f1eef654bd0e747c18fd6f43` is the required newest core baseline.
- Exact `helium-macos` commit `e03ee6d666be4a82e37d91b431df7bddf615839e` pins that core; the founder approved using the immutable commit before its packaging tag is published.
- Interrupted `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-canonical-1B0uqu` cleanly exited `130` during Chromium retrieval and produced no application receipt or valid app. It will not be resumed across the baseline change.
- The issue-01 path/resource leases expired. Foundation is blocked on upstream-baseline issue 03; existing source commits remain historical and are not release-authorized for 0.16.2.

## 2026-08-31T17:20:35Z — resumed

- Confirmed `helium-upstream-baseline` is `code-complete` with private macOS U0 `GO` for Helium `0.16.2` at `b0cbc001d3798950f1eef654bd0e747c18fd6f43` plus helium-macos `e03ee6d666be4a82e37d91b431df7bddf615839e`.
- Cleared the stale foundation blocker and resumed issue 01 at `L3.execute`.
- The superseded 0.15.7 derivative root remains abandoned. The next build must use a fresh root and freshly rebased patches.

## 2026-08-31T18:07:00Z — 0.16.2 derivative execution started

- Corrected the issue-01 plan through three challenge/repair rounds; the focused final Codex gate returned `PASS`.
- Recovered the expired upstream-baseline claims and acquired `dunton-helium-derivative-checkout` plus `apps/dunton/apps/browser/product/**` under lease `53e1e618-9fcb-4009-bade-ff0d77a3460e` through 2026-09-01T18:06:21Z.
- Dispatched the fresh 0.16.2 clone, patch rebase, and Task 1–4 verification. No 0.15.7 root or prepared tree may be reused.
- Task 1 passed in fresh root `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-wRXB84`: ledger digest, packaging commit/tree, core Gitlink/commit/tree, and both clean statuses match the approved baseline.
- Tasks 2–4 completed: contract/tree binding is on 0.16.2; outer patches apply with no offset/fuzz; the five-patch inner tail applies at fuzz zero across 39 files with no rejects; only the `webui_url_constants.h` onboarding context changed.
- Independent rerun passed 49/49 tests, `git diff --check`, retired-baseline search, and application-input digest `b44e01a32467bed9d5d22f1e23ee1ae59f457537213d745b1edf9eacd6bfb2bd`.
- Independent review then found three real gaps: ambient-`PATH` Git authentication, a terminal-truncated `pruning.list` fixture, and no single self-contained ordered application of all five inner patches. The official build remains unstarted while all three are repaired and re-reviewed.

## 2026-08-31T19:15:54Z — 0.16.2 derivative build gate passed

- Closed the original three review findings and the subsequent repository-local Git metadata, ignored-fixture, generated-pycache, fresh prepared-source, and resume-metadata findings.
- Fresh builds now require `build/src` absent; failed-build checkpoints bind every prepared byte, including all authentic `.git` metadata, before exact resume.
- Final independent review verdict: `PASS`.
- Fresh verification: 124/124 product tests passed with zero failures or skips; exact post-overlay source hashes match the canonical manifest; authentic outer checks, ignored/untracked gate, retired-baseline scan, and `git diff --check` passed.
- Canonical application-input SHA-256: `b44e01a32467bed9d5d22f1e23ee1ae59f457537213d745b1edf9eacd6bfb2bd`.
- Next action: launch the owned arm64 native build in the fresh 0.16.2 root; resume only from a wrapper-authenticated checkpoint.

## 2026-08-31T23:11:46Z — authenticated 0.16.2 native build passed

- The official arm64 wrapper build exited `0` on its first attempt; authenticated resume was not needed.
- Verified exactly one top-level app: `Dunton.app`, version `0.16.2.1`, executable `Dunton`, bundle ID `com.dunton.browser`.
- Verified the mode-restricted build state, toolchain receipt, 637-entry output-tree manifest, generated-icon cleanup, and absence of patch-hunk offset/fuzz diagnostics.
- Application receipt SHA-256: `689d83fbbcd6464f826da9a35038f9b996889e3dabb42c291809fd2e001bd935`.
- Narrowed two manual plan scans to actual patch-hunk diagnostics so Chromium's unrelated `--allow-section-header-offset-overflow` linker warning cannot create a false failure; synthetic positive and negative cases passed.
- Next action: run Task 6 identity audit and clean-install capture automatically, then present five preserved witnesses for the required founder confirmation.

## 2026-08-31T23:21:39Z — first build rejected by post-build source integrity gate

- Task 6 stopped before launching Dunton because the live post-build source hashes did not match the authenticated application input.
- Root cause: the build left packaging `.gcs_entries`, packaging `resources/generated/**`, and core `resources/generated/product_icon/**` plus its empty parent; all were created after the application input and are intentionally included by the all-files source hash.
- Expected core/packaging hashes: `5c818acdbac9ebef64a0bc915c61f0a5593e0a0db4979f606a389ee60cf3ba06` / `938e12e8a28f2af4865d131cbfe91c7a595ceb15345682141c2bd0e5d3b52cb0`; actual: `597260d4bdece786ec07abb455fe5b03639e8914a14d14d6e96a22c289423145` / `9326df468deffb03807ac507d2e0c6615cac213caf68826f2f422886a0c60c4b`.
- Identity and clean-install capture did not run. No residue was retroactively deleted and the prior receipt/artifact is not canonical evidence for the repaired patch set.
- TDD red is proven for success/failure cleanup, earliest producer ordering, resume coverage, exact empty-parent restoration, and preservation of `build/src`.
- Next action: repair the build-owned composed EXIT lifecycle, rerun review/tests, and perform a fresh official build with a regenerated authenticated input.

## 2026-08-31T23:26:11Z — generated-source cleanup repair passed

- Added a composed build-owned EXIT lifecycle before resume and the first fresh retrieval producer.
- It cleans only toolchain temporary evidence plus packaging `.gcs_entries`, packaging `resources/generated`, core `resources/generated/product_icon` and its now-empty parent, and the two generated icon inputs; `build/src` is explicitly outside the cleanup boundary.
- Cleanup preserves an original nonzero exit status, promotes cleanup failure after success to nonzero, remains armed through final signing/packaging, and fails closed if unexpected core-generated siblings prevent exact topology restoration.
- TDD lifecycle checks passed on success and failure; authentic packaging patch apply check and `git diff --check` passed.
- Independent code-review verdict: `PASS`. Fresh full product suite: 124/124 passed, zero failures or skips.
- Next action: create a separate clean 0.16.2 root/application input and run the required official rebuild; preserve the rejected diagnostic root unchanged.

## 2026-09-01T04:26:32Z — canonical rebuild passed; Chromium 152 policy navigation repair started

- Fresh root `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-rebuild-equ7Oo` completed the official arm64 wrapper in one attempt and produced exactly one `Dunton.app`; source hashes, 63 expected dirty paths, toolchain, 637-entry app manifest, generated-source cleanup, and patch diagnostics all passed.
- Identity audit passed its static contract and cleanup, with signing still deferred to Issue 12. Its receipt SHA-256 is `7733deada6e9b12894b1fdc38c4673000ca67089040655b3549382061f4b0061`.
- Repaired the stale Chromium 152 GRIT resource IDs and a bounded CDP execution-context race; independent targeted suites passed.
- The real clean-install retry then proved a distinct native incompatibility: a trusted setup-page click commits `about:blank#blocked` instead of the owned policy page.
- Two independent traces confirmed renderer IPC calls `FilterURL` before Dunton's throttle; `CanRequestURL` correctly rejects the cross-scheme request. `dunton` is already standard, so another scheme registration or broad grant is not a fix.
- Added plan Task 5A. The clean repair keeps public URLs but routes trusted owned-WebUI clicks through an exact native message handler with transient-activation and edge validation. A new authenticated build is required after review; the successful pre-repair build remains diagnostic only.

## 2026-09-01T09:53:40Z — Chromium 152 policy navigation repair passed native preflight

- Replaced the unreachable renderer throttle and ineffective Blink origin-access grant with one exact `navigateDuntonPolicy` WebUI bridge. Public `dunton://` links remain; native code requires the primary frame's transient activation, validates committed source-to-target edges and exact targets, and performs browser-owned navigation to the internal `chrome://` route.
- Registered the handler on setup, policy, and support without exposing onboarding-state mutation outside setup. Policy pages reuse the owned script; malformed, queried, fragmented, alternate-port, unknown, and disallowed routes remain fail-closed.
- Added the direct `//chrome/browser/ui/webui:onboarding` GN dependency, pruned only obsolete handler dependencies, and added executable native coverage for argument shape, frame/activation, origin edges, and browser-owned navigation parameters.
- Independent spec verdict: `PASS`. Independent code-quality/security verdict: ready to merge with no remaining Critical, Important, or Minor findings.
- Fresh product suite: 127/127 passed, zero failures/skips/todos. Exact five-patch materialization passes with fuzz zero and no rejects; `git diff --check` passes.
- Disposable native root `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-policy-check-ckN265` passed GN generation, four owning-target GN checks, 35 native compile actions with zero warnings/errors, and `DuntonPolicyNavigationTest.*` 7/7 with zero skips.
- Final `mtree` proof over 2,863,513 entries returned exit 0 with a zero-byte diff and matching manifest digest, proving the successful pre-repair diagnostic root was not mutated.
- Next action: preserve preflight logs, reclaim only the disposable clone payload, archive stale pre-repair receipts, then start a new authenticated 0.16.2 build from fresh pinned inputs.

## 2026-09-01T10:29:39Z — disk gate passed; fresh repaired 0.16.2 rebuild dispatched

- Removed only the rejected `wRXB84` run's reproducible `external-repo/helium-macos/build` tree after exact-target validation. The operation physically reclaimed 33,823,648 KiB and left 50,440,368 KiB free.
- Preserved 11,806 files, including the rejected app, receipts, logs, manifests, pinned checkouts, and source-mismatch evidence. Their SHA-256 manifest reverified completely; the successful pre-repair diagnostic root remains untouched.
- Dispatched a new owner-only canonical run from fresh clones of the pinned 0.16.2 packaging/core commits. It must archive the stale pre-repair workspace receipts, create a new authenticated application input, run the official arm64 wrapper without reuse, and complete deterministic Task 5 verification before Task 6 capture.

## 2026-09-01T10:50:04Z — fresh repaired build passed preflight and entered official wrapper

- Fresh root `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-1TeCvA` authenticated the exact packaging/core commits and trees, passed 127/127 product tests with zero skips, passed both outer patch checks, produced the exact 63-path overlay, and wrote application input SHA-256 `7edcd5c8a50c6b2bbe5091d0c38c5004a6a2c7e69871f4aa9b865ecbaa0ba357`.
- The first preflight invocation exposed a test-fixture-only ambient-umask defect before application input existed. Independent reproduction proved `umask 077` created modes `0700/0700/0600` while the synthetic manifest claimed `0755/0755/0644`; production verification correctly failed closed.
- The fixture now explicitly applies the three claimed modes while exercising creation under restrictive umask. Focused checks pass under `077` and `022`, the network suite passes 29/29 under `077`, and the full product suite passes 127/127. No production validator, contract, patch, asset, or external build input changed.
- The official fresh `build-product.mjs` → `/bin/bash ./build.sh arm64` path is active without resume; Chromium 152 source retrieval is in progress.

## 2026-09-01T12:52:25Z — canonical compile protected with evidence-preserving headroom reclaim

- Fresh retrieval, dependency sync, pinned Rust/LLVM toolchain setup, and all 23 strict inherited/product patches completed without fuzz, offsets, rejects, or wrapper resume. GN generated 31,691 targets from 4,869 files and the official `chrome chromedriver` Ninja graph entered compilation.
- When free space reached 16,165,912 KiB during generated V8/Rust output expansion, a read-only audit proved the exact `helium-macos/build` payload under the old `issue-01-failed-nonfree-search-assets-20260827T1542EEST` root was reconstructible and unused. Its retained build log records the fatal missing proprietary search-assets input.
- Removed only that exact failed build payload after non-symlink, ownership, size, failure-marker, and open-process checks. The operation reclaimed 16,095,152 KiB net and restored 32,261,064 KiB free; 765/765 preserved files reverified against manifest SHA-256 `4a970e05676607f55c824e349379bf34bb6dd8754c45af14d58a36828217530e`.
- The active canonical root, successful pre-repair diagnostic root, rejected-source-mismatch packet, native-preflight evidence, and workspace were untouched. The canonical compile continued without interruption.

## 2026-09-01T15:20:20Z — checkpoint overflow repaired; final clean run gated

- The repaired official compile reached 28,947/56,975 with zero compiler failures. At 22% battery it received SIGINT only at Ninja so completed objects could be checkpointed; AC was connected before the post-exit integrity pass completed.
- The checkpoint writer then failed closed with `Maximum call stack size exceeded`: recursive `entries.push(...childEntries)` attempted a variadic call across the real prepared tree. No authenticated resume state was written, so the retained build was not resumed or manually blessed.
- Replaced only that accumulation/control flow with iterative lexicographic DFS. It preserves directories, files, symlinks, `.git` metadata, ENOENT behavior, entry ordering, modes, targets, and hashes. The exact wide-tree RED reproduced; focused 3/3, builder 26/26, full product 128/128, `git diff --check`, and two independent reviews pass.
- Stabilized the regression by reading the child-owned checkpoint inside the constrained-stack subprocess and returning its digest before parent cleanup; production code did not change.
- Recorded the failed run in `logs/failed-checkpoint-forensic-manifest.txt` (SHA-256 `168404e5d9ac01c8a9563bf5a2ec74a5a1bc494460d21ac5b30571f6b09ac14d`), then permanently removed only its invalid `helium-macos/build` payload: 23,058,380 KiB. Application input, state, toolchain, full build log, driver log, and their hashes remain preserved; free space reached 69,296,856 KiB.
- Fresh owner-only root `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-WREWjr` has exact pinned clean clones and is rerunning the complete preflight before apply/input/build. No application input or native build existed when its first flaky test-only gate stopped.

## 2026-09-01T15:32:12Z — final clean official wrapper entered retrieval

- `WREWjr` passed the stabilized full product gate 128/128, then applied the exact pinned overlay with 63 changed paths: core 47 and packaging 16.
- Application input SHA-256 is `7edcd5c8a50c6b2bbe5091d0c38c5004a6a2c7e69871f4aa9b865ecbaa0ba357`; post-overlay, patch-set, and independently recomputed core/packaging hashes match exactly.
- The official fresh arm64 `build-product.mjs` wrapper started with no stale receipt or artifacts. Chromium checkout completed 497,300/497,300 files; dependency/toolchain retrieval is active on AC, with `caffeinate -i` bound to the full wrapper PID.

## 2026-09-01T19:45:13Z — runtime contracts repaired; final certifying build started

- `WREWjr` completed all 56,975 Ninja actions, packaging, deterministic source/output checks, and the identity audit. Its build and receipts remain preserved.
- The canonical capture proved the app blocks fetch, XHR, and media, but Chromium 152 emits a CSP event only for custom-scheme fetch; XHR/media reject `dunton://` before CSP. Added a second `https://example.invalid` no-egress sentinel so all three CSP directive paths remain directly proved. Focused/full tests and independent review pass.
- The next capture exposed two inert rendered policy links. The exact native table had four edges while the three HTML pages require six unique edges. Added only policy→privacy and support→terms; a contract test now derives the required table from rendered links. TDD RED/GREEN, 128/128 tests, and independent review pass.
- A noncanonical old-artifact run traversed the original allowed cycle and produced all five witnesses. Its network analyzer then identified three Chromium 152 NetLog aliases: DNS `qname`, `TCP_CONNECT_JOB_CONNECTOR_CONNECT_START`, and SSL cache-hit `aliases`. With diagnostic-only support for those shapes, the full UI/network run passed and cleaned every owned runtime resource.
- Preserved the old application/identity receipts under `WREWjr/evidence/pre-six-edge`. Fresh root `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-final-ahm0DD` passed pinned commit/tree checks, 24/24 apply preflight, and the exact 63-path overlay. Application input SHA-256 is `289d31184c6de3d2dce457ad7e141c9c0dc1c69843bbc772d5de57aa2058234b`; the official clean wrapper is active on AC.

## 2026-09-01T20:11:19Z — six-edge diagnostic and full clean-install capture passed

- The incrementally rebuilt diagnostic app passed all eight trusted CDP traversals: setup→privacy, all six unique rendered policy-page edges, and the return path. Critical terms→privacy and support→terms committed to the exact internal pages. Observation SHA-256: `303ddecad586dedb1bc91c6d808ca47a0ec5ad67f7f1c65661dd29e66a41bfca`.
- The first full-capture retries exposed a harness-only defect. The selected setup target was attached without activation, so Chromium background-tab timer throttling stranded its bounded CSP probe. Activating the exact selected target before attach reduced all six probes to 52–331 ms; a regression fixes the order, the network suite passes 38/38, the full product suite passes 137/137, and independent review passes.
- Diagnostic application, identity, five UI witnesses, split CSP proof, strict US-28 network classification, profile cleanup, and owned-process teardown all pass. Capture receipt SHA-256: `43887d87c365cd27fecc09549cfc965d7e36a9414c57900a9d978c0411463f1d`; network SHA-256: `6c3795cb8b6dc72162e59773bb855780ab21b389e1b0e94c7d4c395c149696d7`.
- The diagnostic root `/Users/afurculita/Developer/dunton-helium-foundation/diagnostic-six-edge-i9vWiG` is explicitly noncanonical. The clean `final-ahm0DD` wrapper continues; its builder-certified artifact and receipts remain required for Task 6.

## 2026-09-01T22:40:54Z — final clean build and canonical capture passed; founder checkpoint reached

- Final root `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-final-ahm0DD` completed the official 56,975-action wrapper with exit 0, one `Dunton.app`, and successful packaging/cleanup. Source hashes `5b1dcf690418b98127f8d999736f24d3501bbd5f62f7000b0e2ab058f8e76f81` / `6d8c4544ca0a6f7b819e5ee7f275c266c06006ed983001086ae7f683ca590a77`, all 63 changed paths, toolchain/output receipts, generated-source absence, and the no-fuzz scan pass.
- Identity audit passed with US-01 pending signing. Canonical capture returned `captured`, US-28 PASS, and US-02 pending operator review; the dedicated profile and every owned process were removed.
- Receipt SHA-256 values: application `e2e85a89eb54dacdba0ef74a538591e32d1d6ab4a152d4753f4cade011c6c682`; identity `933be6b7f80341b1ed205bc05f7e6a1ed8eb63efe3a02f20766898c7357c4cab`; capture `33270ff41862a3e128c69841ac81eef8b9018167c8c26c4f4d897753bd4d2bd1`.
- Fresh witness SHA-256 values: first paint `46f8bdbec1a6e95d3e7cb15ee188c28164077bb294e80b2e26e9a95e618b41fa`; local policy/CSP `48892e84c0c47f2d03d538b5750702a92fb5f24c837cd53b54668faa3c2d51ad`; dismissal/relaunch `9fe62cde8490f6aa57862787950893bc9073d2aa6082ae3d80a29c473dbb8a5d`; keyboard focus `7638a48f1ee0cb0225d9ebde2cc303e0ae208b396729b780920b02559d966395`; browse without account `81d0ccb397c1e52e42fb184e768e04ffda140b6954a2b93e50e2447dfe24e3a3`.
- Mandatory stop: both onboarding review files remain absent until founder `afurculita` explicitly confirms all five fresh observations and supplies reviewer `{id, role}`.

## 2026-09-02T13:14:14Z — L3.execute → L3.review

- Founder/operator `afurculita` explicitly confirmed all five fresh canonical witnesses with reviewer `{ "id": "afurculita", "role": "founder/operator" }` at `2026-09-02T12:57:46Z`.
- Created the byte-bound onboarding input and recorder-owned receipt. SHA-256: input `bb82ae3185ec19a4fdf9378f4fdf6cf159a3b94cfed78219c6c13f4e1cbbe4ee`; review `ea07f3c9e97fc751ccff47fa4a2947ae05bd5e85cddf4872fa7a1da9a4a661fe`. US-02 is satisfied.
- Retained packet: `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-final-ahm0DD/evidence-packet.json`, SHA-256 `c60b79ed57477b82f47d3ffb467b8064fa853789cb7dda6e6029aa8326d3f446`.
- Final verdict: `BOUNDED-PASS`; US-02 and US-28 satisfied; US-01 remains pending Issue 12 signing. Verdict SHA-256: `11cb05bbc4a35554115ce22d30cc7cd472bdccb3a3447a6f59b55a26129f3cde`.
- Task 6 cleanup passed: artifact, packet, five witnesses, and both NetLogs remain; the audit root, capture profile, rooted process set, and owned listener set are absent.
- Launched the exact final `Dunton.app` with clean preview profile `/tmp/dunton-0162-preview.F4LBII` so the founder can inspect the built result without touching existing browser state.

## 2026-09-02T13:14:15Z — L3.review → L3.verify

- The real packet exposed two validator false negatives, not evidence tampering: order-sensitive JSON semantic comparison rejected canonical key ordering, and the raw-path guard mistook the public `same-profile-relaunch` phase filename for a Profile directory.
- TDD reproduced both against the production-shaped fixture. Semantic equality now canonicalizes keys; sensitive-path validation still rejects actual Profile directories and secret-bearing paths while accepting the canonical phase filename.
- Independent L3 review verdict: PASS with zero Critical, Important, or Minor findings.
- `npm run check` passed. `npm test` passed 110/110 after installing the repository-pinned Playwright Chromium revision required by the existing rendered extension tests. The focused product gate passed 83/83 before the final repair and both new regressions pass after it.

## 2026-09-03T13:35:00Z — reconciled execution state

- Corrected the stale Issue 01 pointer from `issue-01-helium-0.16.2-final-ahm0DD` to the newer canonical `issue-01-helium-0.16.2-final-ui-20260902T145000Z` root.
- Issue 01 evidence packet SHA-256: `0ed410ab43d4ca1edd5f0213d3efb073046a23b2ea9c709a81e79676135f4ba5`; application `fededdb691117786f179b991fd61fce165461e14a253958f104c843cad5898d1`; identity `95817604b07427d1de12b74d96a376a5217824d902eeba022afe0c2b03983daf`; capture `7f7ad8108dde1e3a7936a9cdf46e68558f6137463f89ee18360ea0c5358579c`; network `c4c5975d05b088398ab7c848933a778627779c9f5ba4787d55ab2ab7141e01b3`; onboarding review `01a1eda43574dfb93670621eabc56485b1b434143a7573cad97addb6e8f8e297`.
- Issue 01 verdict remains `BOUNDED-PASS`: US-02 and US-28 are satisfied; US-01 remains pending Issue 12 signing. The whitespace validator repair passes 93/93 focused product tests. Issue 01 remains open because L3 commit/closure has not occurred.
- Recorded the founder's explicit Issue 02 queue override without changing its `depends-on: [01]` contract.
- Issue 02 Tasks 1–5 are implemented and reviewed: closed verdict contract, deterministic/safe archive primitives, native capture and replay, machine validation, and byte-bound human review publication. Current focused suite: 303/303 passing, zero failures.
- Task 6 real-run repairs now cover process SID binding, visible AXChildren discovery, target quiescence, same-CDP-socket download events, and per-step readiness. Accessibility and Screen Recording permissions are granted.
- Real capture attempts failed in sequence on AX visibility, target visibility, download event/completion, display mapping, and frontmost binding. Latest run `/Users/afurculita/Developer/dunton-helium-foundation/issue-02-browse-run-20260903T131500Z` exits 1 with `display containing browser window unavailable`.
- No Issue 02 canonical capture, raw archive, machine verdict, native-review receipt, or combined verdict was published. Reconciled the lifecycle back to `L3.execute`; L3 review, verification, and commit are not claimed.
- Preserved `pending_source_commits` unchanged: `9cd24af68f3e8d9d2bb936f2857627557f502cd5`, `845ca96da1905c205645689ae041f725ade9b2c4`.

## 2026-09-03T16:37:44Z — L3.verify → L3.commit

- Issue 01 structural verification PASS: 149 product tests, 110 full-app tests, and 303 Browse tests passed; harness validation, diff checks, and secret scan passed.
- Design conformance PASS: `.work/design-review/20260902/report.md`.
- Scoped acceptance PASS 3/3: `.work/acceptance.md`, backed by canonical QA records for US-01, US-02, and US-28.
- Signing boundary verified: Issue 01 proves Dunton-owned identity under US-01; production signing/notarization remains exclusively US-29 / Issue 12. `BOUNDED-PASS` does not claim signing completion.
- Cleared the Issue 02 display-mapping blocker from the active Issue 01 commit transition. The failure remains recorded for the next wave.
- No commit or issue closure is claimed. `pending_source_commits` remains unchanged.

## 2026-09-03T16:42:00Z — L3.commit → L3.pick-issue

- Issue 01 focused source commit `89123e64b81b2d63a015222ecd93d56b00b79e76` created with the required Harness-Work-Item, Harness-Issue, and Release-Source trailers; hooks and `git diff --cached --check` passed.
- The commit contains only `.gitignore`, Dunton product implementation/evidence/fixtures, the named Helium Browser Foundation records/plans/state/QA/design artifacts, and the closed Issue 01 record. Browse presentation code, attention-controls, brainstorming/research/RFC material, Novelette, and unrelated Avocabo changes were excluded.
- Issue 01 moved to `issues/closed/`; the durable pending source list is now `9cd24af68f3e8d9d2bb936f2857627557f502cd5`, `845ca96da1905c205645689ae041f725ade9b2c4`, `89123e64b81b2d63a015222ecd93d56b00b79e76` in topological order.
- Transitioned to `L3.pick-issue`. Issue 02 remains next by founder override; its display-mapping failure is retained and no canonical Browse evidence is claimed.

## 2026-09-03T16:42:01Z — manual override (L3.pick-issue → L3.execute)

- Deterministically selected unfinished Issue 02 as the founder-overridden next wave.
- Founder explicitly requested committing everything now. Normal `/work` permits an issue source commit only at L3.commit together with issue closure; Issue 02 is incomplete and cannot close.
- The upcoming source checkpoint is therefore non-release: Issue 02 stays open with `status: ready-for-agent`, receives no `Release-Source` trailer, and does not alter or reconcile `pending_source_commits`.
- This is a surfaced orchestration-invariant exception, not a hidden L3 commit, verification, or completion claim. No checkpoint SHA exists yet.
- Resume blocker: `native display containing browser window unavailable; no canonical capture/verdict`.

## 2026-09-03T16:45:00Z — founder-requested non-release checkpoint

- Committed the exact Issue 02 Browse implementation, tests, native helper sources, README, and harness STATE/worklog records as `bb51f95b90` (`chore(dunton): checkpoint Browse evidence harness`).
- Commit trailers identify the work item and Issue 02 and explicitly set `Release-Source: false`; no issue closure, release-source reconciliation, canonical evidence, or release status is claimed.
- Hooks and `git diff --cached --check` passed; staged paths contained no binaries or credentials. Issue 02 remains open and Task 6 remains blocked on native display mapping.

## 2026-09-05T14:35:00Z — resumed · L3.execute → L3.execute (Issue 02 Task 6 real-run attempts)

- Founder chose `helium-browser-foundation` over the stale `project-continuity-loop` (`AskUserQuestion`). Display online (3440x1440), so the 2026-09-03 display-mapping blocker was retried. Lease `issue-02` acquired (`path:apps/dunton/apps/browser/presentation/browse`, `resource:macos-gui`), renewed twice, released at this stop because no orchestrator stays alive to renew it.
- Implementer (sonnet, one dispatch + two `SendMessage` continuations = continuation cap) loaded `systematic-debugging` + `test-driven-development`.
- Run 1 `issue-02-browse-run-20260904T213047Z`: display mapping bound cleanly for every sample; failed at `native window readiness timeout: browser activation failed` because `CGSSessionScreenIsLocked=true` (screen locked). Founder unlocked.
- Run 2 `issue-02-browse-run-20260905T110040Z`: `address-entry` and `back` worked, then `bound CDP download completion events unavailable; observed=none`. Root cause: `CGEvent.postToPid` keystrokes never reset the macOS idle timer, so the host's `displaysleep 5` + `askForPasswordDelay 300` locked the session mid-capture; screenshots 2–8 pixel-identical, NetLog shows no `/download.txt`. Fix: `createRealWakeLock()` in `capture-browse.mjs` spawning `caffeinate -d -i -s -u -w <pid>` (self-releasing), `spawnWakeLock` DI seam in `native/macos-capture.mjs` (no-op default, called once per real capture), red→green tests in both test files. Focused 303→305/305, 0 skip; `apps/dunton` `npm run check` pass; `npm test` 110/110, 0 skip. Founder unlocked again.
- Run 3 `issue-02-browse-run-20260905T142812Z`: `caffeinate` PID 5277 confirmed; screen never locked; same final symptom, but from the very first `address-entry` no keystroke reached the browser (NetLog only `/` + `/favicon.ico`; screenshots 1–8 identical to fresh launch). Third distinct failure at the same dispatch layer — a non-deterministic total drop. Implementer stopped: no correct testable seam without deeper native-input tracing. README "Current capture status" updated with all three runs. No orphan Helium/Dunton/caffeinate processes.
- Verdict: PARTIAL-PROGRESS; capture, archive, `machine-verdict.json`, human review all unmet. Task 6 checkboxes satisfied: focused-test zero-failures, exact-input resolution, check/test gates. Nothing staged or committed; Issue 02 open; `pending_source_commits` unchanged (3 SHAs).
- Blocker recorded as Q7 in `open-questions.md`. Orchestrator wrote only STATE.md, worklog.md, open-questions.md.
- COST NOTE (orchestrator): each real capture run costs ~4–13 min wall-clock and a founder unlock; check `ioreg` lock state and `pmset -g` idle timers in the Task 6 pre-flight before launching a run, so a locked/soon-to-lock screen fails in seconds instead of minutes.

## 2026-09-05T15:20:00Z — resumed · L3.execute → L3.execute (Q7 native-input investigation, round 1)

- Sanity: `validate:harness` passed; STATE.md matched disk; no live claims. `blocked-by` named a dispatchable action, so the runtime dispatched it instead of asking. Pre-flight: screen unlocked at 15:01Z, `displaysleep 5`, one stale Dunton (PID 6455, Issue 01 preview folder) noted as a lead.
- Lease `issue-02` acquired (owner `helium-browser-foundation/02/20260905T1500Z`; path `apps/dunton/apps/browser/presentation/browse/**` + resource `macos-gui`, TTL 5400 s).
- Dispatched Q7 investigation (opus, `systematic-debugging`): explain why `CGEvent postToPid` drops, fix inside `browse/**`, then re-run Task 6. Agent stopped after ~15 min because the screen locked and every live GUI probe hard-fails while locked (`binding <pid>` → `no visible layer-zero browser window`).
- Refuted by measurement: (a) stale duplicate process — the helper is PID-explicit everywhere (`NSRunningApplication(processIdentifier:)`, `postToPid`, `kCGWindowOwnerPID`); a second stale instance PID 49478 (`issue-01-helium-0.16.2-final-ui-…/artifacts/Dunton.app`, the exact bundle the run launches) was found; both left running. (b) screen lock / display sleep / Secure Input — both failed runs had valid on-screen geometry for all 9 samples and `pmset -g log` shows the display on for their ~15 s spans; no `SecureInput` key; `preflight` = accessibility true, screen_recording true.
- Sharper signature: run 110040Z landed only sample 1 (`address-entry`), samples 2–8 dropped (⌘T never opened a tab); run 142812Z landed none. Run A on the built-in Retina 2x, run B on the external 3440×1440 1x. In every AX snapshot of both runs no element has `AXFocused=true`.
- Leading hypothesis (not reproduced, so not fixed): the harness verifies application frontmost-ness but never that the target window is key; `postToPid` reaches only a key window. `dispatch()` discards `windowBinding(pid:)`; `result: 'dispatched'` is recorded unconditionally (helper always exits 0); `stableGuiBinding` posts ~25 ms after an async `activate()`.
- Changes: none. Headless checks: focused 305/305, `npm run check` pass, `npm test` 110/110, 0 skipped. Task 6 not run; no new run folder; README untouched. Nothing staged or committed; Issue 02 open; `pending_source_commits` unchanged (3 SHAs).
- Verdict: FAIL (root cause not demonstrated; blocked on an unlocked screen with a present user, not on analysis). Stop reason: external precondition, screen locked at 15:17Z re-check.
- Lease `issue-02` released at the stop (no orchestrator alive to renew). Orchestrator wrote only worklog.md, STATE.md, open-questions.md.
- COST NOTE (investigator): ~4 turns spent reconstructing the lock/display timeline from `pmset` and the unified log before one read-only `macos-capture-helper binding` probe refuted it in a single call → when a native helper binary exists, run its read-only subcommands against the live system first.

## 2026-09-05T22:01:09Z — resumed · L3.execute → L3.execute (Q7 root cause fixed, capture made Dunton-only, 18 real runs, no canonical capture)

- Founder rejected a third subagent probe and asked for something useful; the orchestrator ran the investigation directly (founder-directed exception to the pure-delegator contract). Lease `issue-02` held 18:11Z–23:00Z, released at this stop.
- **Q7 root cause found and fixed** by live probing a Dunton instance with the helper: the helper posted key-up immediately after key-down via `CGEvent.postToPid` and Chromium lost the key-down about a third of the time. Measured 10 rounds per variant: 6/10 Cmd-L and 7/10 text inserts landed at 0 ms gap; 10/10 both at 20 ms. Window focus, screen lock, stale processes, event source, and timestamps made no difference. Fix: `keyReleaseGapMicroseconds` (20 ms) in `native/macos-capture-helper.swift`; helper reports `not-dispatched` when the app is not frontmost at post time; adapter fails the step on any non-`dispatched` status (test).
- **Founder decision (decisions.md 2026-09-05)**: capture is Dunton-only; the `helium-reference` subject from the 2026-09-02 plan was dropped. Implemented by a sonnet subagent: contract.json subjects → [`dunton`], CLI/adapter/validator/tests/README/plan updated; US-03 is now an absolute geometry rule (AXWebArea flush with window left/right/bottom, forbidden surface markers) instead of a Helium diff.
- **Six further latent defects fixed with red→green tests** once runs got past the keystrokes: (1) descendant helper vanishing between the `ps` snapshot and its identity read; (2) descendants recorded with `ps sess=` (always 0 on macOS) vs helper `getsid` → `process identity mismatch: sid` at teardown; (3) zombie helpers pass `kill(pid,0)` → shared `isLiveProcess` (ps `stat=`, not Z) in both call sites; (4) live helper mid-exec has a parenthesized `ps comm` → bounded retry, never silently dropped; (5) helper exiting between liveness check and identity read inside the terminator after `Browser.close`; (6) NetLog truncated because SIGTERM followed `Browser.close` immediately → bounded wait for a clean exit. Also: failure path now closes handles even when teardown throws (failed runs used to hang forever, three were found alive), and the CLI exits on failure.
- Gates at the stop: focused `bun test` 310/310 (0 skip), `npm run check` pass, `npm test` 110/110 (one transient 108/110 seen once mid-session, clean on rerun).
- 18 real runs tonight under `~/Developer/dunton-helium-foundation/issue-02-browse-run-20260905T*`. Five Dunton passes landed all 12 samples (runs 4, 7, 9, 11, 12, 18); each then died in a later step that was fixed the next run, or on a host condition: screen locked (runs 1, 14–16; pre-flight was reading `IOConsoleLocked`, the real flag is `CGSSessionScreenIsLocked`), founder switching Space/app mid-run (`could not create image from window`, `Accessibility bounds unavailable`), one 5 s CDP `Page.enable` timeout right after an unlock. No run produced a canonical archive, `capture.json`, or machine verdict. Issue 02 stays open. Nothing staged or committed.
- Founder ended the session after run 18. README recipe defect noted: `mktemp -d /tmp/...` yields a symlinked parent that the capture rejects; use a folder under `~/Developer/dunton-helium-foundation/`.
- COST NOTE: 18 runs × ~2–3 min each with the founder present were spent discovering teardown-path defects one per run. The Dunton-only teardown path had never executed before tonight; a single dry teardown pass against a launched browser (no samples) would have surfaced defects 2–6 in one run.

## 2026-09-06T08:36:13Z — resumed · L3.execute → L3.review → L3.verify (blocked: canonical capture needs founder-attended run)

- Sanity: `validate:harness` passed; HEAD `290a526cc3` is the 2026-09-05 non-release checkpoint (`Release-Source: false`, 15 files, Issue 02 open); no live claims; dirty files belong to sibling agents (novelette, avocabo) and were not touched.
- static-checks gate (after-L3.execute), run inline as a deterministic command: `apps/dunton` `npm run check` pass (29 charters, 33 decisions); `npm test` 110/110, 0 skipped; Browse focused `bun test test/` 310/310, 0 skipped.
- L3.review dispatched (sonnet, `requesting-code-review`; blast radius has no payments/auth/schema/shared-libs, so Codex not required) on commit `290a526cc3`. Verdict: **PASS**, no findings, no rework paths. Reviewer confirmed: `isLiveProcess` excludes zombies and is shared by both terminators; `signal` rethrows identity-read errors unless the PID is already dead, so a live helper is never skipped; descendant retry bounded 20×25 ms and rethrows for live-unreadable; `requestBrowserClose` waits at most 100×100 ms; `assertObjectiveAllocation` matches the Dunton-only scope note (left/right/bottom ≤ 0 px, top evidence-only); tests state intent; no TODO/console.log/any; README, decisions.md, open-questions.md, and plan agree with the code.
- L3.verify not dispatched: its `user-story-acceptance` leg needs the canonical Dunton Browse archive + `machine-verdict.json`, which do not exist. Producing them requires one attended run on the founder's host (screen unlocked, no fullscreen app in front, machine untouched ~3 min). The founder ended tonight's run loop after run 18, so this is an external block, not a dispatchable action.
- Orchestrator wrote only STATE.md and worklog.md this transition.

## 2026-09-08T20:32:00Z — resumed · L3.verify (blocked) → L3.verify (first canonical capture + machine verdict; US-03 threshold decision open)

- Founder present (invoked `/work` 22:57 EEST), screen unlocked, no stale processes → the recorded blocker (attended run) was resolvable, so the runtime ran captures instead of waiting. Lease `d06f836e-bf0d-4c6f-8bc6-6662129c60d9` (paths `browse/**` + resource `macos-gui`) held for the session.
- **8 real runs tonight (26 total).** Runs 1–7 each reached a step no earlier run had executed and failed closed on a latent defect; each was fixed red→green before the next run. Run 8 (`issue-02-browse-run-20260908T202502Z`) completed: raw archive verified, `evidence/capture.json` published, `evidence/machine-verdict.json` produced by `validate-browse.mjs`.
- Defects fixed (all in `apps/dunton/apps/browser/presentation/browse/`): (1) `finalizeGeometryAuthorities` rejected zero-area AXGroup containers Chromium always reports → `rectangle(..., allowZero)` for descendants, matching the validator; (2) one 5 s per-target CDP probe timeout (`Runtime.evaluate` on `extensions`; later `Page.enable` at launch) aborted the run → timeout error carries `code: 'CDP_REQUEST_TIMEOUT'` (`lib.mjs`), `observeTargets` re-observes within `targetProbeTimeoutRetries` (3); (3) **no run ever contained an AXWebArea** → helper sets app-level `AXEnhancedUserInterface` and waits ≤5 s for the web area (`renderer_accessibility` evidence in each raw snapshot); `AXManualAccessibility` refuted live (-25205, Electron-only); (4) after `download` the front-most layer-0 CGWindow was the 320×68 download bubble → `binding` selects the CGWindow whose bounds equal the focused AXWindow (`binding` now requires Accessibility); (5) `screencapture -l` composited the bubble + shadow (2624×1800) → `-R x,y,w,h` of the verified window rectangle; (6) validator `reload` rule demanded byte-identical history entries, but Chromium re-records the current entry's `transition_type` as `reload` → rule now requires exactly that change and nothing else; fixtures in three test files updated to the real behavior.
- Failed approaches worth avoiding: `AXManualAccessibility` (unsupported by this build); exact-bounds `binding` can miss for ~1 s while a fresh window settles (readiness loop already retries — do not loosen the equality).
- Gates: Browse focused `bun test test/` 320/320 (0 skip; +10 tests); `apps/dunton` `npm run check` pass; `npm test` 110/110. Helper rebuilt via `bun run build-native.mjs`.
- **Machine verdict: PARTIAL.** US-03 `failed` (`allocation-regression`): Helium chrome draws a 3-pt frame (dark border + 1-pt line) left/right/bottom; viewport 1274 CSS px in a 1280-pt window; contract threshold 0. US-04 `partial` (operational observations passed; authority observer unavailable; account gate not provable). US-05 `partial` (browse controls passed; assist workbench deferred). Decision recorded as Q8 in `open-questions.md`; re-validation after a contract change needs no new capture.
- Unexplained transient (2 of ~26 launches, 2026-09-05 and tonight run 6): page-level DevTools socket silent >20 s while NetLog shows the page loaded. Not reproduced on demand; retry budget absorbs single occurrences only.
- README: 2026-09-08 status paragraphs, recipe moved off `/tmp` (symlinked parent is rejected), Dunton-only wording, hands-off note.
- Founder-attention COST NOTE: 7 of 8 attended runs were spent discovering finalize/validator defects one per run. The finalize + validator path can be exercised offline against any completed raw folder (all 12 samples were on disk after run 1). A `--finalize-only <raw-folder>` dry path, or an offline validator run over a synthetic 12-sample raw folder built from real helper output, would have found defects 1, 3, 5, 6 without the founder present.
- Next: founder answers Q8. Then `/work` resumes L3.verify: human native review of the 12 screenshots + acceptance, then L3.commit closes Issue 02 (or reopens for a Dunton frame fix under option B).
- Checkpoint commit `25eb302429` (`Release-Source: false`, 13 files incl. 1.4 MB canonical archive). Lease released at the stop.

## 2026-09-11T06:25:56Z — Foundation policy and delivery-document sync

- Founder adopted all eight answers and requested propagation. Canonical decisions now own Q1–Q8; foundation/upstream/protocol charters, architecture, PRDs, and issue criteria are synchronized. This is a documentation update, not a workflow resume or release transition; prior phase `L3.verify` and next `L3.commit` remain unchanged.
- Added US-37 for gradual Chrome adoption and Issue 14 (`needs-triage`) for independent extension/ad-block capability delivery; Issue 11 depends on 14 and owns verification. Closed Issue 01 evidence is unchanged.
- Q8 is decided: exact inherited Helium 0.16.2 3 CSS px left/right/bottom frame, zero additional agent allocation. Preserve the original failed capture/verdict; Issue 02 still needs versioned contract/validator implementation, separate evidence-bound revalidation, and human review. No runtime code or capture result changed.
- Verification: whitespace check and new local-link/anchor checks passed; 37 unique PRD stories map to issue references, dependencies are acyclic, and Issue 11 requires 14. Independent consistency review found and corrected U3/Issue 13 ownership duplication and Q2 implementation ownership. Application tests were not run for this documentation-only change.
- Q1 sustainability, Q4 funded capacity/turnaround, and Q5 migration acceptance remain unproven. Release metadata and pending source commits are unchanged.
- Next: implement and verify the Issue 02 Q8 contract change, then finish outstanding native review and acceptance; triage Issue 14 before its dependent quality gate.
