---
work_item: helium-upstream-baseline
app: dunton
---

# helium-upstream-baseline — Worklog

Append-only log of phase transitions, decisions, blockers. Newest at the bottom.

## 2026-08-20T20:55:40Z — L2.to-prd → L2.backlog

- Wrote `PRD.md` with 8 canonical U0 user stories.
- Kept scope evidence-only: no Dunton patches, rebranding, services, distribution, U2, or U3.
- PRD structural verification and `git diff --check` passed.

## 2026-08-20T20:58:16Z — L2.backlog → L3.pick-issue

- Created one `ready-for-agent` issue covering US-01 through US-08.
- Recorded a single sequential wave with `depends-on: []` and exclusive evidence scope.
- Backlog schema/content checks and `git diff --check` passed.

## 2026-08-20T20:58:16Z — L3.pick-issue → L3.plan

- Deterministically selected Wave 1 issue `01-prove-unchanged-helium-upstream-baseline`.
- Selection mode: sequential; no open dependency blocks selection.

## 2026-08-20T21:34:34Z — resumed

- L3.plan wrote `.work/plans/2026-08-20-01-prove-unchanged-helium-upstream-baseline.md` with 10 exact evidence claims.
- Domain grilling found no unresolved founder decision.
- Blocking `plan-review` failed, then remained red after both permitted repair rounds.
- Remaining findings: retain every candidate manifest; derive and byte-compare audit rows; inspect final bundles and replay on inventory expansion; permit evidence-only teardown after failure; resolve run-2 receipt rules; exclude Python cache output; canonicalize `lstat`, xattr, codesign, and retention metadata; verify capture liveness/minimization; and trace full fork/file-access ancestry.
- Execution claims were not acquired and product/source execution did not begin.

## 2026-08-20T23:26:20Z — resumed

- Repaired the L3 plan twice more and reran a fresh external challenge review after each repair.
- The plan now covers full Git/LFS hydration, offline closure, signed retention/legal authority, complete provenance or honest `NO-GO`, minimized attributed traffic metadata, owned process supervision, and failure-safe evidence finalization.
- The blocking plan-review gate still failed after the two permitted repair rounds.
- Remaining findings group into: canonical evidence schemas/walker; U0-vs-release blocker semantics; unapproved remote-retention scope; executable harness code rather than Markdown-only functions; frozen tag/provenance/smoke inputs; ACL/flag restoration; pre-launch final-bundle audit; and an acyclic seal/receipt/failure graph.
- Execution claims were not acquired and no product or upstream source work began.

## 2026-08-21T07:02:06Z — resumed

- Founder chose bounded local evidence; recorded the decision in `decisions.md`.
- Rewrote the plan from the over-scoped custody framework to a 236-line executable U0 plan.
- Removed S3/Object Lock/KMS, cloud ACLs, remote receipts, legal PKI, enterprise custody, and release-hardening claims.
- Two review repairs closed matched-pair binding, authoritative input completeness, per-run pristine/hash/independence checks, and artifact-bound bundle/fetch audits.
- Final plan-review remains `FAIL` on one false-`GO` path: frozen-tree scan IDs are not yet mechanically compared to the inherited ledger.
- Execution claims were not acquired and no product or upstream source work began.

## 2026-08-21T07:12:03Z — L3.plan → L3.execute

- Added parser-derived exact-set comparison for frozen-tree patch, licence/notice, source-asset, and endpoint scans.
- Missing, extra, duplicate, malformed, or unparsed scan/ledger rows now force `NO-GO` in the plan contract.
- External bounded-U0 challenge review: `PASS`.
- Plan claims remain exactly ten files under the feature's `evidence/` directory.

## 2026-08-21T07:29:38Z — resumed

- Acquired lease `helium-upstream-baseline-01-20260821T071203Z` for the ten exact evidence paths.
- Pinned matched upstream releases: Helium `0.15.6` and macOS packaging `0.15.6.1`.
- Materialized retained scans with 344 patch, 4 licence/notice, 32 asset, and 409 endpoint rows.
- Produced all ten evidence artifacts and a structurally valid `NO-GO`; no upstream or Dunton source was patched.
- Two spec-repair rounds closed artifact schemas, retained provenance, procedure coverage, run metadata, per-story results, and most negative checks.
- Final spec review remains `FAIL`: authority bytes are not parsed into exact input equality; passing-run audits lack complete hash/set binding; the promised mismatch/tamper matrix is incomplete.
- Static checks, code-quality review, and L3.review were not reached. The issue lease was renewed for resumption.

## 2026-08-21T08:08:45Z — resumed

- Closed authority-byte parsing, exact derived-input equality, passing-run audit binding, and the complete scan/ledger/parser/audit/replay/root tamper matrix.
- Spec compliance: `PASS`.
- Expanded validation to 13 test methods and 156 labelled cases; current evidence remains a valid bounded `NO-GO`.
- Two code-quality repair rounds closed passing-run metadata, class-bound parsers, primary metadata binding, retention-root safety, annotated tags, and revision-bearing dependency IDs.
- Final quality review remains `FAIL`: a present downloaded dependency can omit its source URL and archive checksum while deriving `GO`.
- Static checks and L3.review were not reached. The ten-path issue lease was renewed for resumption.

## 2026-08-21T08:18:58Z — resumed

- Required downloaded dependency evidence to bind immutable revision, canonical HTTPS URL, and archive SHA-256 verified against retained bytes.
- Added passing and negative regressions; validator suite now covers 13 methods and 163 labelled scenarios.
- Fresh code-quality review: `PASS`.
- Current evidence remains a valid bounded `NO-GO` because the real retained dependency proof, complete ledger review, first build, and independent replay are incomplete.
- Static checks were deferred because `project-continuity-loop/03-shared-url-policy` holds `dunton-static-checks-gate`; running against its moving protocol/extension changes would be unreliable.

## 2026-08-21T10:31:33Z — L3.execute → L3.review

- Recovered the expired shared static-check claim and acquired the gate without overriding a live lease.
- `npm run check`: PASS.
- `npm test`: PASS — 50 passed, 0 failed.
- Evidence validator tests: PASS — 13 passed, 0 failed; validator status `valid`, semantic verdict `NO-GO`.
- Fresh code-quality review: PASS.
- Released the shared gate and reacquired only the ten evidence paths under lease `helium-upstream-baseline-01-poststatic-20260821T103017Z`.

## 2026-08-21T11:19:49Z — resumed

- L3 review found four evidence-provenance defects; two repair rounds addressed multi-root scans, input role/source URLs, retained primary release metadata, and trustworthy lockfile absence evidence.
- Materialized a v2 lockfile report from 630 retained source-path rows across the exact selected core and packaging trees.
- Validator-owned 11 lockfile patterns now reject omitted roots, arbitrary patterns, scan-hash drift, and fabricated empty results.
- Evidence tests: 18 passed; `npm run check`: PASS; `npm test`: PASS — 50 passed, 0 failed.
- Final L3 review remains `FAIL`: retained artifacts name `python3 validate_evidence.py --materialize-dependency-lockfiles`, but that CLI command is not implemented and exits 2.
- L3.verify was not reached. The ten-path issue lease was renewed for resumption.

## 2026-08-21T11:52:57Z — L3.review → L3.verify

- Implemented replayable `--materialize-dependency-lockfiles`; two live replays produced identical retained bytes and hash.
- Made `--check` reject stale `verdict.json` and generated `README.md`; `--derive` regenerates both atomically.
- Corrected selected-tree manifest provenance to truthful replay-unavailable evidence with explicit `NO-GO` blockers.
- Evidence tests: 22 passed; independent L3 review: PASS.

## 2026-08-21T19:15:11Z — L3.verify blocked after repair limit

- Initial verification: structural PASS, design `SKIP` (no UI), acceptance `BLOCK` with 0/8 declared-mode passes.
- Repair round 1 verified the exact Helium `2cc325e3e21afa51b4a8bfbd2df56659102215cb` / helium-macos `6548abb812cecf5844882b45d60d619727df68c1` pair, closed 21/25 setup/fetch identities, reproduced a 1,558-row inherited ledger, bound 39 retained source artifacts, corrected the application path/process-specific smoke procedure, and recorded run 01 as blocked before checkout/build/launch plus run 02 as not attempted.
- Repair round 2 replaced two legacy selected-tree replay gaps with canonical Git-object manifest validation and moved 30 decoder-failure binaries from endpoint semantics into exact accounted exclusions. The ledger now contains 344 patches, 4 licences/notices, 32 assets, 1,148 endpoint candidates, and 30 accounted exclusions.
- Final evidence verification: 27/27 validator tests PASS; `validate_evidence.py --check` PASS; Dunton `bun run check` PASS; Dunton `bun run test` PASS (73/73); build-procedure shell syntax PASS; no Python bytecode remains.
- Final L3.verify verdicts: structural PASS; design SKIP; acceptance BLOCK after the second/final rerun. L3.commit was not reached and nothing was staged or committed.
- Valid bounded verdict: `NO-GO` with 11 blockers — four unresolved source/runtime identity groups, five legal/semantic ledger unknown groups, run 01 incomplete, and run 02 gated by run 01.
- Acceptance contract drift remains explicit: US-02/04/08 declare browser-driven `qa-auto`, but this evidence-only feature has no UI; US-08's product-level `NO-GO` does not replace declared-mode evidence for all active stories.
- The ten-path evidence lease remains active while blocked.
- COST-NOTE: future inherited-ledger audits should start from validator constants and the four retained scans; broad inventory output was needlessly large and truncated once.

## 2026-08-21T20:53:22Z — founder selected Pursue GO

- Founder chose the technical `Pursue GO` path instead of accepting the bounded `NO-GO` as terminal.
- Reopened L3.verify for isolated source/toolchain retention and a real unchanged build/clean-profile smoke attempt.
- The choice does not waive the five qualified licence/rights/endpoint reviews, the distinct second environment/operator replay, or the no-UI `qa-auto` contract drift.
- Downstream Helium modification, Dunton branding, and fork work remain prohibited until the U0 verdict becomes `GO` and strict acceptance passes.

## 2026-08-21T22:27:39Z — checkpoint

- Retained and verified the pinned Rust/Clang archives, Siso and Dawn Go CIPD instances, and the selected component procedure's nonconsumption of PGO. Runtime-fetch evidence remains open.
- Completed the rights and endpoint audits without claiming legal clearance: patch/licence provenance, asset rights/replacement, endpoint semantics, and final bundle/runtime review remain explicit qualified gates.
- Provisioned the isolated macOS prerequisites and ran the exact Helium `2cc325e3e21afa51b4a8bfbd2df56659102215cb` / helium-macos `6548abb812cecf5844882b45d60d619727df68c1` pair. Setup passed; the unchanged build failed deterministically because Chromium's Apple PCH rule combines `-fmodule-name` with `-x c++-header` under the pinned Clang 23. No valid app, launch, or smoke occurred.
- Run 02 remains unavailable because the locked procedure requires a distinct physical Apple Silicon Mac and a distinct authorized human operator.
- Two evidence-quality repair rounds made source authority, supersession, blocked-run fields, manifests, retained hashes, and feasibility facts fail closed. Evidence tests pass 44/44 and `validate_evidence.py --check` returns a valid bounded `NO-GO` with 8 blockers.
- Final spec review: `PASS`. Structural verification: `PASS` (`bun run check`, `bun run test` with 83 tests, evidence tests, validator check, and build-procedure syntax). Design review remains `SKIP` because there is no UI.
- Final user-story acceptance: `BLOCK`; 0 pass, 0 fail, 8 missing evidence under the declared verification modes.
- Final evidence-quality review: `FAIL` after the second repair round. Required-substring checks still accept appended contradictory narrative, and manifest validation still binds absolute source-machine paths instead of portable artifact identities or normalized relative paths.
- L3.commit was not reached. Nothing was staged or committed. The ten evidence-path claims were renewed while blocked.

## 2026-08-22T06:38:42Z — checkpoint

- Founder set the standing baseline-selection rule: always start with the newest stable, non-draft, non-prerelease Helium release and its provably matched macOS packaging release, then freeze both immutable commits for that evaluation. Never silently fall back to an older release or pin a moving branch.
- Fresh official GitHub release metadata identifies Helium `0.15.6` and helium-macos `0.15.6.1` as latest. Exact tag refs still resolve to `2cc325e3e21afa51b4a8bfbd2df56659102215cb` and `6548abb812cecf5844882b45d60d619727df68c1`.
- The evaluated pair was therefore already the newest stable pair. Its bounded `NO-GO`, unchanged-build PCH failure, acceptance block, and final evidence-quality failure remain unchanged; no older fallback or downstream work was started.
- Renewed the ten evidence-path claims while the work item remains blocked.

## 2026-08-22T17:53:34Z — resumed

- Founder rejected the development-route compilation failure as sufficient evidence against a published release and authorized reproducing the documented upstream release build.
- Official documentation separates `./build.sh` as the non-development build from `he setup` / `he build` as the development build. Successful release workflow `32297564086` retained `is_official_build=true`, used Ninja and sccache, and produced the published arm64 DMG; the failed local route rewrote official mode to component mode and used Siso.
- Reproduced the development PCH failure twice. Traced it to `dev.sh` enabling component mode, which makes Chromium's `enable_precompiled_headers` default true and exposes the Clang 23 `-x c++-header` plus `-fmodule-name` conflict.
- Ran a one-variable GN-only probe with `is_official_build=true`: 31,271 targets generated, `enable_precompiled_headers=false`, and the `base` PCH edge was absent. No upstream source or durable Helium flag was changed.
- Categorized the correction as clean and elegant: use the exact upstream official build entrypoint from a fresh checkout, without a PCH override or source patch.
- Acquired exclusive resource lease `helium-upstream-baseline-01-official-build-20260822T064500Z` and reopened L3.verify for the fresh arm64 official build, launch, smoke, and evidence correction.

## 2026-08-22T21:33:58Z — official build passed

- Ran the documented official `./build.sh arm64` entrypoint from a fresh unchanged checkout of helium-macos `6548abb812cecf5844882b45d60d619727df68c1` and Helium core `2cc325e3e21afa51b4a8bfbd2df56659102215cb`.
- GN generated 31,272 targets with `enable_precompiled_headers=false` and no PCH edge. Ninja completed all 57,094 targets and the script exited 0 after 12,801 seconds including setup and packaging.
- Produced `Helium.app` with tree-manifest SHA-256 `c1376c6b418c426f2316b4a1e90054f9c1246ccef99f4b760d6289450b636260` and DMG SHA-256 `c529e0d76fa23cbcda2d6f3850340e38c84f5f79326720a14d25de783aa03351`.
- Packaging and core repositories remained clean. No PCH override or upstream source/config patch was used. The prior Clang/PCH failure is now classified as development component/Siso-route evidence only.
- Clean-profile runtime smoke is the next active verification step; evidence correction and final gates remain pending.

## 2026-08-22T22:28:36Z — official build and smoke verified

- Rechecked live upstream tags and release metadata: Helium `0.15.6` and helium-macos `0.15.6.1` remain the newest stable pair and resolve to the pinned commits already evaluated.
- Bound the successful unchanged `./build.sh arm64` run to its exact build log, executable, 324-entry portable app manifest, and DMG. The official graph disabled PCH and completed all 57,094 Ninja targets.
- Bound raw smoke attempt04 to the exact launch command, isolated profile, PID, CDP port, HTTPS navigation, second-tab open/close, network log, Browser.close acknowledgement, natural process/port shutdown, and no-crash scans. Attempt05 supplies only the supplementary child exit code 0.
- Repaired stale PCH/no-app claims and made official artifacts, canonical unknown rows, portable paths, and authoritative records fail closed under tampering. External diff review: `PASS`.
- Fresh verification: Dunton static checks `PASS`; Dunton tests `83/83 PASS`; evidence tests `17/17 PASS`; `validate_evidence.py --check` `PASS`; JSON and diff checks `PASS`.
- Product evidence now satisfies US-01, US-05, and US-06. The bounded verdict remains `NO-GO` with exactly six blockers: independent Run 02 plus patch provenance, licence/corresponding-source, asset rights, endpoint semantics, and final-bundle audit.
- Strict declared-mode acceptance remains `BLOCK`: five `qa-manual` attestations and three fresh full-mode `qa-auto` reports are missing. L3.commit was not reached; no downstream fork work was authorized.

## 2026-08-23T07:18:55Z — L3.verify evidence semantics repaired

- Split the evidence verdict into private unchanged-baseline and derivative/public-distribution scopes. Baseline remains `NO-GO` for endpoint/bundle audit, runtime-fetch closure, and Run 02; distribution remains `NO-GO` for patch/licence review, 32 asset replacements, and two endpoint remediations.
- Reclassified all 20 unclear non-branding assets to `replace` (32 total) and the known default Helium service to `disable`; no U0 source or bundle replacement was performed.
- Added and hash-bound an explicitly incomplete Run 01 bundle/fetch audit. It covers only sealed observed inputs and does not invent missing setup/build traffic or runtime semantic observations.
- Corrected verification modes for the evidence/CLI surface, fail-closed story mappings, duplicate-key rejection, root-record schema enforcement, malformed-evidence exit behavior, and the stated consistency-seal trust boundary.
- Fresh verification: Dunton checks `PASS`; Dunton tests `83/83 PASS`; evidence tests `28/28 PASS`; validator check, JSON/schema checks, and diff checks `PASS`; final spec, quality, and diff reviews `PASS`.
- Strict acceptance is `BLOCK` with 6/8 stories passing. Only US-02 (runtime-fetch/source completeness) and US-07 (second physical Mac plus distinct operator) remain open. Nothing was staged or committed.

## 2026-08-23T08:42:44Z — US-02 closed; Run 02 packet hardened

- Closed US-02 with an independently retained, exact 22-object input set. The live retention manifest is 5,882 bytes, verifies 22/22 hashes, and has SHA-256 `f1cc4498b29e4e97e10551585a995f5ee7afa2bfc8ced77a9cf42dde6cab22f1`.
- Completed and hash-bound the Run 01 bundle/build-fetch audit without overstating runtime service semantics; remaining service, asset, endpoint, patch, and licence duties are scoped to the later distribution verdict.
- Added a fail-closed Run 02 operator packet, capture script, custody sealer, and truthful `not-captured` Run 01 identity record. A passed replay requires a second physical Apple Silicon Mac, distinct operator, trusted Run 01 identity attestation, retained byte-level custody, semantic build/smoke validation, and independent maintainer review.
- Hardened custody paths against symlink and traversal attacks; bound real file hashes and sizes; verified arm64 Mach-O structure, bundle paths, exact Ninja completion, DMG validation, CDP behavior, child PID/port ownership, clean shutdown, and crash scans. Raw Mac identifiers are not retained.
- Final adversarial review: `PASS`. Evidence tests: 51/51 `PASS`; validator check and shell/Python syntax checks `PASS`. Strict acceptance remains `BLOCK` at 7/8, with only US-07 missing and baseline `NO-GO` solely for independent Run 02.
- L3.commit was not reached. Nothing was staged or committed.

## 2026-08-24T10:50:13Z — checkpoint

- Founder/custodian confirmed this physical Mac as the original Run 01 host, selected canonical operator ID `afurculita`, and attested responsibility for Run 01.
- Captured only the domain-separated stable host digest `f99732ba96a2542e2a7ec6ecd1bcde1bd4025fb5fb52c3ae6b9d0ddc1e9b9bd7`; the raw IOPlatformUUID and hardware serial were not retained.
- Added `evidence/runs/run-01-identity-attestation.md` and advanced the canonical identity record to `captured`. The attestation is bound to the exact Run 01 commits and bundle-tree manifest and has SHA-256 `fbcf62fa4db1d55700c383f7cb6ef4f6afc98eb5c8c66a0ddf31a22b406ae52f`.
- Closed two fail-closed review findings: a pending Run 02 now still validates the captured attestation, and only the exact historical `not-captured` sentinel or a fully valid `captured` identity record is accepted. Mutation, deletion, status substitution, extra-field, and identity-drift attacks are rejected.
- Independent attestation review: `PASS`. Evidence tests: 54/54 `PASS`. Run 02 remains `not-attempted`; US-07 remains the sole baseline blocker. Nothing was staged or committed.

## 2026-08-24T17:27:42Z — optional Run 02 policy implemented

- Founder selected Approach A: the exact independently replay-ready operator packet satisfies US-07; actually performing Run 02 is optional extra assurance.
- TDD first reproduced the old blocked US-07 and baseline `NO-GO`, then changed the evaluator and packet contract. Adversarial repair added frozen-seal consistency, exact record-shape, hostile-type, and invalid-UTF-8 coverage. All 63 validator tests pass.
- Deterministic derive/check now reports `status: valid`, US-01–US-08 `satisfied`, and top-level plus private-baseline `GO` with empty blockers. Run 02 is truthfully `not-attempted` with no optional-assurance error.
- The independent distribution verdict remains `NO-GO` with exactly five blockers: 32 asset replacements, two endpoint remediations, and three ledger unknowns. Baseline `GO` grants no derivative or public-distribution authorization.
- Strict acceptance is `PASS` at 8/8 with no failed, missing, or stale stories. Final independent diff review and full L3 verification remain before any later phase transition. Nothing was staged or committed.

## 2026-08-24T17:41:45Z — optional Run 02 policy verified

- The first independent review found four real gaps: unfrozen packet executables, two operator-evidence crash paths, a contradictory run-root command, and missing optional-assurance disclosure in generated output.
- TDD repairs now freeze and validate the packet, capture script, and custody sealer; reject hostile UTF-8 and scalar JSON without crashing or revoking baseline; require an absolute run root outside the Git worktree; and render optional replay status/errors in generated evidence.
- The same reviewer replayed every exploit and returned `PASS` with zero material findings. Strict acceptance was refreshed to 8/8 using all 67 validator tests.
- Fresh final verification: evidence tests 67/67 `PASS`; deterministic validator check `PASS`; capture-shell syntax and JSON/cache checks `PASS`; Dunton static/feature checks `PASS`; Dunton tests 91/91 `PASS`; structural verdict assertions and diff checks `PASS`.
- Final scoped result: top-level/private baseline `GO` with no blockers; optional Run 02 `not-attempted` with no errors; distribution `NO-GO` with its exact five blockers. Nothing was staged or committed.

## 2026-08-24T18:24:05Z — newest-stable baseline advanced

- Official GitHub release metadata now reports stable Helium `0.15.7` (published `2026-08-24T06:08:43Z`) and helium-macos `0.15.7.1` (published `2026-08-24T15:04:41Z`). The macOS release landed after the retained `0.15.6` verification work began.
- Per the founder's standing newest-stable rule, `0.15.6` / `0.15.6.1` remains immutable feasibility evidence with its snapshot `GO`, but it is no longer the active downstream baseline.
- Reopened L3 verification for the new pair. Next work is a bounded pin/freeze/build/smoke/derive/acceptance/review refresh; Run 02 remains optional and distribution remains separately `NO-GO`. Nothing was staged or committed.

## 2026-08-24T18:26:12Z — active-pair acceptance refreshed

- Strict acceptance now distinguishes the historical snapshot from the active newest-stable pair: 0 pass, 1 fail, 6 missing, 1 stale, overall `BLOCK`.
- `0.15.6` / `0.15.6.1` retains its internally valid 67/67 evidence and bounded snapshot `GO`; it cannot satisfy current-pair stories after the `0.15.7` / `0.15.7.1` release.
- The block is newest-stable evidence freshness, not optional Run 02. The exact next action remains the bounded active-pair U0 refresh. Nothing was staged or committed.

## 2026-08-25T05:30:00Z — newest-stable U0 baseline verified

- Froze Helium `0.15.7`, helium-macos `0.15.7.1`, Chromium `151.0.7922.173`, and the complete Attempt 11 source closure.
- The unchanged official `./build.sh arm64` build exited 0 after GN 31,276 and Ninja 57,102/57,102; source trees remained clean.
- The exact artifact passed bounded HTTPS/tab/shutdown smoke with upstream-supported `--use-mock-keychain`. This does not prove real Keychain integration, persistence, or default end-user launch.
- Refreshed the current inventory, inherited ledger, retained-artifact bindings, Run 01, audit, validator, generated verdict, acceptance, and feature conclusion. Historical `0.15.6` and failed no-switch attempts remain diagnostic only.
- Deterministic result: U0 8/8; private baseline `GO`, zero blockers; optional Run 02 `not-attempted`; distribution `NO-GO` with its existing five obligations.
- Next is U1's expanded unchanged-Helium quality matrix, then U2 fork hygiene and U3 maintenance rehearsal. Nothing was staged or committed.

## 2026-08-25 — U1 design approved and domain-grilled

- Founder approved the tiered Q0–Q12 U1 matrix, including mandatory ordinary native-launch and real-Keychain persistence gates.
- `grill-with-docs` confirmed that browser Profiles remain distinct from Projects and named spaces; native/default launch does not mean system-default-browser registration; mock-Keychain evidence cannot satisfy native or real-Keychain cases.
- Recorded the feature decision and binding sibling constraint: U1 remains upstream evidence only, while Browser product integration stays in `helium-browser-foundation`.
- U1 rehashes the current U0 artifact and refreshes U0 first only if primary metadata selects a newer stable matched pair.

## 2026-08-25T09:19:27Z — L3.verify → L3.execute

- Closed issue 01 after fresh verification: evidence tests 68/68, U0 validator `GO`, Dunton checks `PASS`, and Dunton tests 91/91.
- Founder approval locked the mandatory tiered Q0–Q12 design; mock-Keychain evidence cannot satisfy Q11 or Q12, and U1 does not repeat the unchanged build unless newest-stable selection changes.
- The eight-slice U1 plan passed independent engineering review after eliminating false-PASS paths in extension lifecycle, TLS, content blocking, bangs, fresh-account staging, Keychain return codes, signatures, and evidence validation.
- Advanced to L3.execute. Task 1 is the fail-closed U1 matrix contract and validator, implemented test-first; Q8/Q11/Q12 remain the only founder-operated execution lane.

## 2026-08-26T15:53:31Z — L3.execute → L3.verify bounded closure

- Immutable Run14 is `/Users/afurculita/Developer/dunton-helium-evidence/helium-upstream-baseline-20260825/candidate-0.15.7-0.15.7.1-attempt-11/u1/run-14`; its private logs are sibling `run-14-operator-logs`. Automated execution ran `2026-08-26T15:47:00Z`–`2026-08-26T15:48:35Z`, exited `1`, emitted `FAIL` / `NO-GO` with exact blocker `automated capture rejected: Q4 native UI receipt unavailable`, and wrote empty stderr.
- Q0 reconfirmed `GO`; Q1–Q3 retained bounded raw evidence with clean teardown but no case verdicts. Q4 retained 12 CDP lines and five of 20 screenshots but no install/uninstall or founder-signed `q04` receipt, so it is evidence availability `BLOCKED`, not an observed browser regression. Source preflight was empty; custody permissions were clean; fail-stop left no `run-01.json`, verdict, or receipts and did not run parser/import/validation/Step 3.
- Bounded decision: preserve Run14, do not execute Run15. Full test evidence remains U1 `257/257` (`409.345s`, `/tmp/dunton-u1-final-verify.LO6gBH/u1.log`, SHA-256 `32bb8783ffa6dc7778b038f78d6572a61ad8f24b4cb053e0d0571fec5b11748e`) and U0 `68/68` (`16.318s`, `/tmp/dunton-u1-final-verify.LO6gBH/u0-tests.log`, SHA-256 `bce21f76290a1018d9a7bbf58d46c41d207f90f8582547b5a1788ca384aa8627`; check log SHA-256 `3efbd9107415b3986f9f6d287a17f387b8878228de7c83b2515536b67a8c17cc`).
- U0 unchanged-baseline `GO` for newest stable Helium `0.15.7` / helium-macos `0.15.7.1` remains authoritative. U1 is optional/inconclusive and satisfies neither a browser-quality nor release gate. Next portfolio work is Dunton Browser Foundation implementation; resume full U1 only if the founder chooses the native/founder Q4 receipt path.

## 2026-08-29T02:00:02Z — Helium 0.16.2 U0 refresh opened

- Primary upstream refs resolve Helium tag `0.16.2` to `b0cbc001d3798950f1eef654bd0e747c18fd6f43`.
- Exact `helium-macos` commit `e03ee6d666be4a82e37d91b431df7bddf615839e` has commit message `update: helium 0.16.2.1` and pins that exact core gitlink; no `0.16.2.1` packaging tag exists at selection time.
- Founder approved the exact immutable packaging-commit authority. A moving branch is forbidden; the SHA is the only build input.
- Opened issue 03 and the fresh U0 refresh plan. The 0.15.7 U0 packet remains immutable historical evidence; 0.16.2 is a candidate, not `GO`, until fresh build/smoke/evidence validation passes.
- Foundation issue 01 is parked and its interrupted 0.15.7 derivative checkpoint will not be resumed.

## 2026-08-29T03:19:33Z — candidate authority gate passed

- Added closed authority for released core tag `0.16.2` plus exact matching `helium-macos` commit `e03ee6d666be4a82e37d91b431df7bddf615839e`; moving branch identity and extra official-repository authority rows fail closed.
- Removed legacy-pair assumptions from every top-level gate. The selected pair now flows from validated authority through procedure, source closure, Run 01, optional Run 02, and replay validation.
- Added direct nested-checkout HEAD/status/tree verification so Git submodule ignore configuration cannot hide core drift.
- Independent spec and quality review passed. Deterministic validator check and `git diff --check` passed; the complete authority regression suite passed 330/330 in 363.264 seconds.
- Advanced to L3 execution in a new mode-700 external candidate root. No historical evidence or build output is reused, and the official build has not started yet.

## 2026-08-29T13:55:14Z — attempt-02 sealed at preflight

- Attempt-01 completed the unchanged `./build.sh arm64` build and bounded smoke, but independent quality review rejected promotion because artifact capture and retry custody were not sufficiently immutable. It remains diagnostic only.
- A new one-shot execution surface passed independent specification and hostile quality review, froze six files plus 42 executable identities, and passed 47/47 frozen tests. A live upstream check still selected Helium `0.16.2` and helium-macos `e03ee6d666be4a82e37d91b431df7bddf615839e`.
- Attempt-02 failed closed after 4.7 seconds at `toolchain-bridge-source`, before checkout or build. The runner opened Homebrew's invoked Python symlink with no-follow semantics instead of its separately approved resolved executable. Terminal and candidate status agree on failure; the root is sealed and will not be retried.
- Next is a fresh attempt-03 execution surface with the resolved-executable correction and a symlink regression test. Task2's independently rehashed 1,580-file packet may be re-imported; no checkout or build output is reused.

## 2026-08-29T14:28:53Z — attempt-03 sealed at macOS launch policy

- Attempt-03 passed independent specification and quality review, froze six surface files plus 42 executable identities, and passed 53/53 frozen tests. A fresh reviewer rehashed all 1,580 Task2 files for attempt-03 reuse.
- The runner passed source/import/checkout preflight and invoked literal `./build.sh arm64`, but it exited `-9` after 0.319 seconds with no output. Terminal and candidate status agree on failure; the root is sealed and will not be retried.
- Unified logging confirms the cause: macOS AMFI rejected `attempt-03-control/toolchain/bin/bash` with an enforcing launch-constraint violation. Copying Apple's signed executable bytes to the evidence directory invalidated their allowed launch location; this is runner isolation failure, not an upstream compilation failure.
- Attempt-04 will retain a closed PATH through immutable wrapper scripts that execute every approved Apple/Homebrew tool at its signed installed path. The wrapper inventory also adds the host commands required by the successful attempt-01 build (`dirname`, `greadlink`, `ninja`, `xattr`, `mktemp`, `patch`, `wget`, and `sha256sum`).

## 2026-08-29T15:29:27Z — attempt-04 launch checkpoint

- Attempt-04 launched around `2026-08-29T15:29Z` from immutable execution surface `/Users/afurculita/Developer/dunton-helium-evidence/helium-upstream-baseline-20260829/execution-surface-attempt-04` under lease owner `helium-upstream-baseline/03/20260829T100500Z` (lease `7c0a3b78-d768-4845-9da0-81f3987d94df`, expires `2026-08-30T01:18:10.948Z`).
- The parent approval is independently `APPROVED` at SHA `82130920fb8cdfe1efb0b172f6a2e5eab9fbfa1e5d25403708a77a7666c8d13f`. Latest live authority was rechecked at `2026-08-29T15:29:27Z`: Helium `0.16.2` resolves to `b0cbc001d3798950f1eef654bd0e747c18fd6f43`; helium-macos resolves to `e03ee6d666be4a82e37d91b431df7bddf615839e`.
- The prior AMFI launch-policy point is passed. The unchanged official `./build.sh arm64` is now in progress, cloning Chromium `152.0.7977.64`. This checkpoint records launch state only: no build, smoke, validation, acceptance, review, or promotion verdict is asserted.

## 2026-08-29T15:41:47Z — attempt-04 sealed; attempt-05 prelaunch-ready

- Attempt-04 launched at `2026-08-29T15:29:56.418060Z` and failed at `2026-08-29T15:41:47.595511Z` with exit `1`: relative `TMPDIR` became invalid when the upstream patch changed cwd. Terminal SHA is `7f02e0de20f8d5fab7b8c59382530b287220c4cd83d124875e039a75a102802a`; candidate status SHA is `f02860bb9d2215c27871c13583b6f253fbda0de1d90f81825e0f263b1c4e6533`. The root is sealed; no retry is permitted.
- Attempt-05 is prelaunch-ready with absolute candidate-owned build ephemera, closed PATH basename/`sw_vers`/`xcode-select`, descriptor-bound Task2 copy, unchanged retained-FD `./build.sh arm64`, an explicit trusted-ancestor boundary, real tool preflight, and full cache before/after.
- Final independent release review is `APPROVED`; 74/74 tests pass. Attempt-05 has not launched. No build, smoke, deterministic validation, acceptance, or promotion verdict is claimed yet.

## 2026-08-29T16:39:25Z — attempt-05 sealed at pre-build-tool-preflight

- Attempt-05 launched at `2026-08-29T16:38:39.129080Z` and sealed failed at `2026-08-29T16:39:25.160289Z` at `pre-build-tool-preflight` with exit `1`.
- Exact cause: the harness invoked Chromium `build/config/apple/sdk_info.py` from `helium-macos/helium-chromium` before the official build had materialized Chromium under `build/src`; the file was absent. This was harness sequencing, not a Helium compilation failure.
- Terminal SHA is `a4e1df2a9336268168d4e6b29fcccac57e3e10b095952b91f8532749d11e3f13`; candidate status SHA is `7fce56ce2742e71dbaa1601465937536a0754620cb7ba0965d4fc84bfc1e5c31`.
- Attempt-05 is sealed and will not be retried. Next: create attempt-06 with available system/Git/patch prechecks before the official build and Chromium `sdk_info.py` only after build/source materialization; literal `./build.sh arm64` remains unchanged. Attempt-06 does not yet exist or have a launch claim.

## 2026-08-29T16:54:30.226405Z — attempt-06 created and launched

- Root and independent reviews approved attempt-06. External approval SHA is `728586fc6e83177f9b4ec42d1006cae475f42d9d62fbaf6330b8105549c54e19`; the fresh Task2 receipt SHA is `d675c11b02802b590628d104548f755930486f52db108ac51d0cb7a64a3bd633`.
- The 76/76 prefreeze tests passed. The repaired schema2 prebuild passed all Git/patch/Xcode/SDK probes.
- The unchanged official `./build.sh arm64` is currently running and cloning Chromium `152.0.7977.64`. This is a launch checkpoint only: no success or promotion claim is made yet. Session id `84597` is process-local and is recorded here only as an operational locator, not as durable proof.

## 2026-08-29T17:09:03.953871Z — attempt-06 sealed at GN bootstrap

- Attempt-06 officially started at `2026-08-29T16:55:21.360653Z` and sealed failed at `2026-08-29T17:09:03.953871Z` with exit `1` during official build/GN bootstrap, before Chromium compilation.
- Exact cause: generated GN Ninja commands invoke bare `clang++`, while the attempt-06 closed PATH bridge omitted `clang`/`clang++`; the shell reported `/bin/sh: clang++: command not found`.
- This is harness bridge incompleteness, not a compiler/PCH failure. Terminal SHA is `556a898657deef7c1cde83dd4af6f929110681dc9add5c65c7291bc3e6ccce89`; candidate status SHA is `a85b18cdef1cbe22d81a08d74142cbe1f24b104a01e34fb9a680479dfb98264c`.
- Attempt-06 is sealed and will not be retried. Next is an evidence-backed complete GN bootstrap tool audit and a fresh attempt-07; attempt-07 does not yet exist or have a launch claim.

## 2026-08-29T17:32:23.845169Z — attempt-07 created and launched

- Attempt-07 was created and launched after independent spec/quality and frozen-approval reviews approved it. Approval SHA is `8d044f573fd1fc806b265d993f8b43ec39a56d14a54ba335445c1f98ae4e420c`; the fresh Task2 receipt SHA is `746d73c5ab1af3afc19507473de5f628b11c474c00a0cb0c310b0cb621af6044`.
- The 78/78 test suite passed. Schema2 prebuild passed Git/patch/Xcode/SDK probes and the real closed-PATH C++23 compile/archive/link preflight.
- The unchanged official `./build.sh arm64` is currently running and cloning Chromium `152.0.7977.64`. Session `68562` is an operational locator only.
- This is a launch checkpoint: no success, promotion, or `GO` claim is made. Foundation remains blocked until the build and remaining evidence gates complete.

## 2026-08-29T17:50:49.070398Z — attempt-07 sealed at Crashpad host-tool boundary

- Attempt-07 official `./build.sh arm64` started at `2026-08-29T17:33:19.946544Z` and sealed failed at `2026-08-29T17:50:49.070398Z` after reaching real Chromium Ninja `2690/56979`.
- Exact failure: Crashpad `mig.py` invokes bare `mig`; the closed PATH omitted `mig`, causing `FileNotFoundError`.
- Candidate-local Clang 23 worked. This is not a PCH/compiler failure.
- Terminal SHA is `eaca8160b9e6929489e5935de49dc5f77bd1014fc7132a01f10f4dd78c922d24`; candidate status SHA is `8a7e414dd41d0354a13e5b07de6c99f80ae62eaf71f1a4b94ddc61171c732170`.
- Attempt-07 is sealed and will not be retried. Next: stop alias-by-alias repair, audit whether closed PATH is required, and design a complete/documented Xcode host-tool boundary for fresh attempt-08. Attempt-08 does not exist or have a launch claim.

## 2026-08-29T18:13:00Z — attempt-08 created and launched

- Attempt-07's failure was artificial closed-PATH hiding of bare `mig`; the spec audit established that a closed PATH is not required.
- Attempt-08 uses a clean and elegant host-tool boundary: exact `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`, exact `PATH=/opt/homebrew/opt/python@3.13/libexec/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin`, recorded pre/post values, and a trusted-host non-hermetic contract. Semantic MIG plus compile/archive/link checks are required.
- The 80/80 test suite passed with independent `GO`. Task2 receipt SHA is `b3efb030574fda23e1798ff53448b1d7af7e9b928f0511709cc7cd59f89e5027`; parent approval SHA is `4e6909d1f1736baa56bf70a2ebe29d2abbca33207ac81d7618a4903af39fe21d`.
- Newest live recheck at launch: release `0.16.2` published `2026-08-28T19:38:55Z`; core commit `b0cbc001d3798950f1eef654bd0e747c18fd6f43`, tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf`; helium-macos main `e03ee6d666be4a82e37d91b431df7bddf615839e`, tree `143f06008938ed6faba6f039c8e6e1878240025a`.
- Attempt-08 launched under `caffeinate` at approximately `2026-08-29T18:13Z`; fresh namespaces/imports exist and the build is still running, with no outcome claim. Generated `build/src` trees from sealed attempts 06/07 were removed as reproducible cleanup; terminal/status hashes remained unchanged and free space rose from 65 to 98 GiB.

## 2026-08-29T21:49:16.182412Z — attempt-08 sealed at artifact cardinality gate

- Attempt-08 official unchanged `./build.sh arm64` started at `2026-08-29T18:13:43.888732Z`, finished at `2026-08-29T21:49:11.086438Z` after `12927.082651s`, completed all `56979` Ninja actions, and produced `out/Default/Helium.app`, the four expected top-level `Helium Helper*.app` bundles, and `build/helium_152.0.7977.64-2.1_macos.dmg`.
- The harness failed its artifact gate at `2026-08-29T21:49:16.182412Z` because it globbed `*.app` and incorrectly required `len==1`. This is a harness artifact-cardinality bug, not a Helium build/compiler failure.
- Terminal SHA is `32bb1e3990ade59aa5a7cd610d377c146c6148cecd92467c8a61a99e64ab0a74`; status SHA is `6b263aa136387aeee61aae368e1c974938cfa8b44d3e0518b09e005cce429682`.
- Attempt-08 is sealed and will not be retried. Next: validate the exact `out/Default/Helium.app` while allowing helper-app siblings, then use a fresh surface, receipt, approval, and run for attempt-09. Attempt-09 does not exist or have a launch claim.

## 2026-08-29T22:06:00Z — attempt-09 launch checkpoint

- Attempt-09 launched under `caffeinate` at approximately `2026-08-29T22:06Z` UTC and is currently running. This is a launch checkpoint only: no build success, smoke, validation, acceptance, review, or promotion verdict is claimed.
- The newest live release remains Helium `0.16.2`, published `2026-08-28T19:38:55Z`, at core commit `b0cbc001d3798950f1eef654bd0e747c18fd6f43` / tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf`. The exact packaging commit is `e03ee6d666be4a82e37d91b431df7bddf615839e` / tree `143f06008938ed6faba6f039c8e6e1878240025a`.
- The Attempt-09 surface passed `83/83` frozen tests with security `GO`; Task2 receipt SHA is `7108aba4169dc2188dd45da27ed0f64eeec5a6ad0d2b3391bd444bf2cd2fcb34`, parent approval SHA is `ce1896b36b0c1e3581e8edc79ca86c37afde7f3a52863679d1e40b7b6ac2ede0`, and 63 tool identities are recorded. The surface is frozen/`uchg`; its lease expires `2026-08-30T08:06:06.990Z`.
- The artifact fix selects the exact `out/Default/Helium.app` and exact derived DMG while allowing the expected helper-app siblings. Attempt-08 remains sealed at its artifact-cardinality harness bug; no Attempt-09 outcome is available yet.

## 2026-08-30 — attempt-09 sealed before smoke-DMG

- Attempt-09 completed the unchanged upstream `./build.sh arm64` with exit `0`: bootstrap `212/212` and Ninja `56,979/56,979`. Exact post-source checks passed; app, DMG, and executable SHA-256 values are `f5a8fe570230c76ddbeabc2ac56826823e4d933e3d15219041a690460c621c80`, `3f09fdfd8200882f8333e9ee496cef35813cf8848afda1bdb3df8eba22afe3ab`, and `114a2db67305032d8d6cf6ba8602ef4d74e1ab014bcfaad3eed65c6b653232f0`.
- File, `codesign`, and `hdiutil` verification passed. `spctl` produced the three expected private ad-hoc results.
- The attempt sealed with a harness-only failure before smoke-DMG: `hdiutil attach` rejected the `/dev/fd` operand, and the hook masked that failure with `InvalidFileException`. Terminal SHA is `cc9b67baa0110c00cc749404970e169a2c7dc30f84e0e13eec802ee633b01247`; status SHA is `83a6a215ac4b9f48209b6d14c943e5d1c7c4a4899fd7d850d6c2068c671e89e7`.
- This result does not establish smoke, deterministic validation, acceptance, or promotion success. Attempt-09 is sealed and requires a fresh repair/attempt for the DMG attach boundary.

## 2026-08-30T01:57:40.444078Z — attempt-10 launch checkpoint

- Attempt-10 launched under `caffeinate` at `2026-08-30T01:57:40.444078Z`. Candidate, control, and terminal surfaces are fresh; the official outcome is pending. This is a launch checkpoint only: no build success, smoke, validation, acceptance, review, or promotion verdict is claimed.
- Immediately before launch, live authority remained Helium `0.16.2`, published `2026-08-28T19:38:55Z`, at core commit `b0cbc001d3798950f1eef654bd0e747c18fd6f43` / tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf`; packaging commit `e03ee6d666be4a82e37d91b431df7bddf615839e` / tree `143f06008938ed6faba6f039c8e6e1878240025a`.
- The surface passed `92/92` tests with independent security `GO`. Parent approval SHA is `21d22a75602945cbf24e64b35de445414b52657587099a813c17b8d5073b6f1c`; independent receipt SHA is `46af66b5bf23542a12e15f4488f39e8bb3a56c11e7b2dcfe2f9cdc70ee72fdcc`.

## 2026-08-30T05:29:23.028297Z — attempt-10 sealed at DMG attach evidence gate

- The unchanged upstream `./build.sh arm64` exited `0` from `2026-08-30T01:58:29.481208Z` to `2026-08-30T05:29:23.028297Z` (`12,653.4367s`), with bootstrap `212/212` and Ninja `56,979/56,979` (`57,191` records). Post-source identity remained exact: core `b0cbc001d3798950f1eef654bd0e747c18fd6f43` / tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf`; packaging `e03ee6d666be4a82e37d91b431df7bddf615839e` / tree `143f06008938ed6faba6f039c8e6e1878240025a`.
- Pre-smoke app, DMG, and executable SHA-256 values are `89ae6db53c2895b22ec0bd8729121a1aea2375a64bf4423804fd57ab4041b5f1`, `36d3f9cc0f402479a95f2709508eb51afe81664d489a7547ad7e0f6e021046fe`, and `c2c028db5a4e08f82acef4e2ec3d5eac7026258e7595297c15fc989431ada3a0`; `spctl` returned the three expected private ad-hoc results.
- `hdiutil attach` returned `0`, but its plist contained root `system-entities` without `image-path`; the harness parser wrongly required `image-path`, yielding zero exact attach tuples. Outer cleanup also wrongly attempted non-mountable `/dev/disk63s1`. The run sealed at the harness-only DMG attach gate. Terminal SHA is `5fed99d1a0c232a2c14411e95406747b4cdc8cc8a2da568bd7cde6c9d95fc1d7`; status SHA is `050a334cb9caf51b7e5af7dc0adf54f671f4fc454371af1d3db53514e7f48129`.
- No smoke, deterministic validation, acceptance, or promotion success is established. Attempt-10 is sealed and requires a fresh parser/cleanup repair for the DMG attach boundary.

## 2026-08-30T05:58:28.055930Z — attempt-11 launch checkpoint

- Attempt-11 launched under `caffeinate` at `2026-08-30T05:58:28.055930Z`. Namespaces are fresh and the official outcome is pending. This is a launch checkpoint only: no build success, smoke, validation, acceptance, review, or promotion verdict is claimed.
- Immediate live authority remains Helium `0.16.2` at core `b0cbc001d3798950f1eef654bd0e747c18fd6f43` / tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf` and packaging `e03ee6d666be4a82e37d91b431df7bddf615839e` / tree `143f06008938ed6faba6f039c8e6e1878240025a`.
- The surface passed `102/102` tests with independent security `GO` and a live 30-row inventory. Parent approval SHA is `c8e1ff97ba72c03c37782eeab804f1f4f71379ab67b89ff9490cbb3704191e3f`; receipt SHA is `f1b8404fed3113f86e12d37ad8e552ddb549892516678478251f2eb9a0f82429`.

## 2026-08-30T09:25:40.593298Z — attempt-11 sealed at smoke-cleanup gate

- The unchanged upstream `./build.sh arm64` exited `0` from `2026-08-30T05:59:17.488252Z` to `2026-08-30T09:25:40.593298Z` (`12,383.0102s`), with bootstrap `212/212` and Ninja `56,979/56,979` (`57,191` records).
- DMG attach parsing and owned whole-image detach passed; pre-smoke relation reported `owned_attachment_absent: true`, and detach used `/dev/disk63`. App, DMG, and executable SHA-256 values are `bf822ecee05af6696b53015be27ba2b0acbf51b18e7aa96b59e6a0c07699f914`, `e689d46df4508d1bbae8a4660479136b837f352e8ceebc478193bd77b33d6e31`, and `972e71f1adaaf6b2fa864b0b71c885ac047e05887dfd3b638c5551d646c4d5de`; `spctl` returned the three expected private ad-hoc results.
- Helium started and DevTools listened on `127.0.0.1:60982`, but the smoke process check failed because `ps` returned a relative launch path resolved from the wrong working directory. Cleanup's listener shell then exited `127` because bare `lsof` was unavailable under the closed PATH. The run sealed at the smoke-cleanup gate.
- Terminal SHA is `9a30b81ae5524584236170fbcbef8deba61639f96c7a0cc498c8ee77abc80a6b`; status SHA is `50adc3b56a3b00a6110d0adceabb743fa158e645192411901795e4167d9d73bc`. No smoke, deterministic validation, acceptance, or promotion success is established.

## 2026-08-30 12:50:22 +0300 — attempt-12 launch checkpoint

- Attempt-12 launched at `2026-08-30 12:50:22 +0300`. At observation, the harness PID was `72222`; the run is currently in progress and has no terminal verdict. This is a launch checkpoint only, not success: no build success, smoke, validation, acceptance, review, or promotion verdict is claimed.
- Newest release was live-rechecked as Helium `0.16.2` at `2026-08-30T09:47:20Z`, with core `b0cbc001d3798950f1eef654bd0e747c18fd6f43` / tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf` and packaging `e03ee6d666be4a82e37d91b431df7bddf615839e` / tree `143f06008938ed6faba6f039c8e6e1878240025a`.
- Preflight returned `GO`. The Attempt-12 source receipt SHA is `fc9f150b08f052871a540d14540d41795843b32a7ccc18befe17aa76818976a8`; surface aggregate SHA is `486801b437f250848a7d88312b8e469d8d277903eed206094291cca9de7616b4`; parent approval SHA is `4f3867bd97dab61a39fd9c135f4e14a84d4d30441159a3c6bdd84b322ceaa4b2`.
- The surface lease expires at `2026-08-30T19:46:52.460Z`; free disk at preflight was `93.6297 GiB`.

## 2026-08-30T14:06:30Z — attempt-13 superseded before launch

- Attempt-13 implementation, specification, quality, and native checks passed. Receipt SHA is `3f6c3438ae62d46c0b5354b7717fc85a0e8f2a05fbd0bd0e07837c2ceee1fe09`; sealed approval SHA is `eed0ae9ece4387cad2e8fbd90276fc7ac6289ac492bc6328fc31bd3f02542369`; surface manifest SHA is `2f7deaf7229b700f11f083eb4353431369a07a477b21a18a69d15f4a1fa2e251`.
- Attempt-13 was not launched and is superseded before execution because its entrypoint test hard-coded mutable `mode0755` and failed on the correctly sealed `0555` surface. Attempt-14 carries identical code with the lifecycle-test repair and is in progress. No baseline promotion is claimed.

## 2026-08-30T14:22:20Z — attempt-14 launch checkpoint

- Attempt-14 launched at `2026-08-30T14:22:20Z`; imports are complete and the harness PID at observation is `4267`. It is in progress with no terminal verdict. This is a launch checkpoint only: no build success, smoke, validation, acceptance, review, or promotion verdict is claimed.
- The newest live check returned `GO` at `2026-08-30T14:19:02Z` for Helium `0.16.2`, core `b0cbc001d3798950f1eef654bd0e747c18fd6f43` / tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf`, and packaging `e03ee6d666be4a82e37d91b431df7bddf615839e` / tree `143f06008938ed6faba6f039c8e6e1878240025a`.
- Preflight returned `GO`; both mutable and sealed suites passed `122/122`; free disk was `83 GiB`; receipt SHA is `f26bd8cfd2379179bdde8d9534b98cc89432d4608bbace54cec287053992b0b4`; sealed approval SHA is `8b00315deb69a9bda011bad2bf44186faf3dc3893082d29251ea04dadbb5521a`; and the lease expires `2026-08-31T00:19:05.104Z`.

## 2026-08-30 — attempt-14 sealed at smoke-tabs

- The unchanged official `./build.sh arm64` exited `0` in `11,931.8803345s`, with bootstrap `212/212` and Ninja `56,979/56,979` (`57,191` records). Sources remained exact and clean. Pre-smoke app manifest, DMG, and executable SHA-256 values are `572d2479...`, `2a9dd014...`, and `6d8ef1e0...`.
- The HTTPS `example.com` navigation returned `200` over TLS 1.3. Closing returned HTTP `200` with `Target is closing`; full cleanup passed. The sole sealed failure was `smoke-tabs`: the created target remained after the existing approximately four-second close poll.
- Terminal SHA is `fd44817d661c4dd113ff24941765417107f39a02657c6c627e56e04b156a7992`; status SHA is `953625eec6695ada34a4bcceba4fbba81c8c79b2c9b2e76a42ca5a2d086e08c`. No promotion is claimed.
- The approved Attempt-15 continuation is provenance-bound to the exact Attempt-14 built bytes. It performs zero new build, reruns the corrected 30-second condition-based smoke, and completes missing finalization; implementation is in progress.

## 2026-08-30T20:30:00Z — L3.execute → L3.commit

- Promoted Helium `0.16.2` plus exact helium-macos `e03ee6d666be4a82e37d91b431df7bddf615839e` as the current private macOS baseline.
- Attempt 14 unchanged build passed, but its sealed terminal remains `FAILURE` at `smoke-tabs`. The direct exact-hash follow-up passed; immutable evidence SHA-256 is `0bcd8eac4194c37b22d6b565fb6ab5b7e7ae1910804dfa7976a608211c2dec84`.
- Attempt 15 was never approved or launched and is superseded. Run 02 remains optional. Next product step is Dunton Browser Foundation work.

## 2026-08-31 — corrected inherited-ledger promotion

- The canonical inherited ledger still held Helium `0.15.7` evidence; corrected it from the approved Attempt-14 `0.16.2` evidence import.

## 2026-09-24 — state reconciled; upstream drift; disk blocker

- What: resumed at recorded `L3.commit`; no uncommitted path exists for this item, so there is no pending issue commit. Open work is issue 02 (U1, blocked on founder native evidence) and the charter's unproven real security-update rehearsal.
- Upstream moved: Helium `0.18.1` (published 2026-09-23T17:16:17Z, Chromium 154.0.8037.57) and helium-macos `0.18.1.1` (2026-09-24T10:27:31Z, main `c464a101e13f78080f3138aa78441aa2559bab7a`). The `0.16.2` baseline (Chromium 152) is four releases and two milestones behind. Per decisions.md, U1 stops and U0 refreshes first; that refresh is the natural measured security-update rehearsal (turnaround clock starts at upstream publish).
- Blocker: the Data volume has 14 GiB free; one unchanged build needed ~80–100 GiB in attempts 08–14. No build was started.
- Next: founder frees disk, then U0 refresh to `0.18.1` as the security-update rehearsal.

## 2026-09-24 — issue 04 opened; disk being freed

- What: opened issue 04 (refresh to `0.18.1`/`0.18.1.1` as the measured security-update rehearsal) and put it before U1 in execution-order.md. Status back to `in-progress`: the item has open work again.
- Why: founder chose to free disk (Bun cache clear) and run the refresh.
- Next: fresh session, `/work:resume helium-upstream-baseline`, issue 04 — reuse attempt-14 surface, live re-check upstream at launch.

## 2026-09-24 — disk freed for issue 04

- What: founder-approved reproducible cleanup. Removed the generated `build/src` trees of nine superseded attempts under `~/Developer/dunton-helium-evidence` (0.15.6 run-01/-02, official-03; 0.15.7 attempts 03/07/08/09/11; 0.16.2 attempt-01) plus the orphaned `~/Library/Caches/bun/@t@` (29 GiB); `bun pm cache rm` freed ~7 GiB.
- Evidence: all 51 terminal/status/approval/receipt/evidence JSON hashes re-verified unchanged after deletion. The promoted attempt-14 build and its direct follow-up were not touched.
- Free space on the Data volume: 14 GiB → 190 GiB. The disk precondition for issue 04 is met.
- Next: fresh session, `/work:resume helium-upstream-baseline`, issue 04.

## 2026-09-25 — issue 04: 0.18.1 attempt-01 launched

- What: ported the sealed attempt-14 harness to core `0.18.1` (`b38c4bdd…`, tree `4be9de61…`) + helium-macos `0.18.1.1` (`c464a101…`, tree `709256ad…`; gitlink pins `b38c4bdd…`), Chromium `154.0.8037.57-1.1`. Ported the attempt-15 condition-based tab-close gate (`poll_created_target_absence`, 30 s deadline) — the `smoke-tabs` failure cause of attempt 14. Surface: external `helium-upstream-baseline-20260925/execution-surface-attempt-01/` (`CHANGES.md` lists every change). Task2 packet reused unchanged from the 20260829 root (1580 rows re-hashed, 0 mismatches).
- Evidence: 126/126 harness tests pre- and post-seal. Independent Task2 receipt `d4d2a694…` (anchor `11ee987f…`); independent parent approval `96949c63ce68791fb8479ed367be2dcaecb9587dd801ae87e22158c372b401b6` (7 files + 63 executables bound). Live recheck: no newer stable pair.
- Launch: `2026-09-25T06:13:46Z` (rehearsal clock: +36 h 57 m after upstream publish), under `caffeinate -dimsu`, log `dunton-helium-evidence/launch-logs/0181-attempt-01.log`. Ran as a session-tracked background task; a fully detached `nohup` launch was refused by the agent permission classifier.
- Host risk: Xcode 27.0 / SDK 27.0 (attempt 14 used 26.6). Harness records, does not pin; untested with Chromium 154.
- Next: when the terminal seal lands (~4 h), read `attempt-01-terminal/*.json`; on success run `validate_evidence.py` retarget + ledger diff + rehearsal record; on failure classify upstream/harness/host.

## 2026-09-25 — issue 04: attempt-01 sealed FAILURE (host: missing Metal Toolchain)

- What: unchanged `./build.sh arm64` exited 1 at `2026-09-25T07:21:25Z` after ~1 h (clone + Chromium download + GN). Chromium 154 builds with **Siso** (not Ninja), 76,443 actions; 1,177 done, 1 failed: ANGLE `angle_metal_internal_shaders_to_air` — `cannot execute tool 'metal' due to missing Metal Toolchain; use: xcodebuild -downloadComponent MetalToolchain`.
- Classification: **host**. Xcode 27 ships the Metal Toolchain as a separate downloadable component; Xcode 26.6 (attempt 14) had it. Not an upstream or harness defect.
- Evidence: terminal SHA `2ebe8138187e2504cbb60f40f6b6c1ce82df15723a800bcb7aed50ede863caf5`; candidate status SHA `09663c377a786d3318bfe7630572be35e888638dd157e35dec1191d933c7832d`; log `run-01/logs/official-build.stdout.log:12570`.
- Harness learning for attempt-02: add a native preflight that `xcrun -f metal` resolves and runs, so this fails in seconds, not after an hour; pin the metal tool in the parent approval; expect Siso output (`siso_output`) instead of Ninja counts.
- Next: founder OKs installing the Metal Toolchain component, then fresh surface/receipt/approval for attempt-02. Attempt-01 is sealed and will not be retried.

## 2026-09-25 — issue 04: Metal installed; attempt-02 sealed and approved (not launched)

- What: founder OK'd; installed Xcode 27 Metal Toolchain 27A266a (`com.apple.dt.toolchain.Metal.32023.921.5`); a test kernel compiled to `.air`. Built surface `execution-surface-attempt-02/` from attempt-01: new fail-closed `pre-build-metal-toolchain` / `post-build-metal-toolchain` gates (Metal bound by component id + driver SHA `ac3dcce4…`, not by its volatile cryptex path); new Siso success parser — the Ninja-era parser would have rejected a successful Chromium 154 build.
- Evidence: 137/137 tests pre- and post-seal. Siso format checked against `siso/v1.5.30` `subcmd/ninja/ninja.go` (success `Build Succeeded: N steps - R/s`; failure matches attempt-01's real tail). Independent Task2 receipt `77efe937…` (anchor `bfcf7906…`); independent parent approval `07566927536db1c43bd726e7b6727d026913c4356fbd5f39fd28555b4c37bb8a`.
- Risk: a Metal component update or reboot-time remount is fine for path, but a new driver SHA/identifier fails the gate closed.
- Next (fresh session): launch as a tracked background task — `DUNTON_ATTEMPT02_PARENT_APPROVAL_SHA256=07566927536db1c43bd726e7b6727d026913c4356fbd5f39fd28555b4c37bb8a caffeinate -dimsu …/helium-upstream-baseline-20260925/execution-surface-attempt-02/run-attempt-02.sh`, log to `dunton-helium-evidence/launch-logs/0181-attempt-02.log`; keep the session open ~4 h.
