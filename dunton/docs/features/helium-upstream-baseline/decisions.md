---
title: Dunton — Helium upstream baseline — decisions
type: decisions
app: dunton
feature: helium-upstream-baseline
---

# Decisions — Helium upstream baseline

## 2026-08-20 — Promote upstream proof ahead of product integration

**Decision:** Queue the upstream baseline at order 1 with no feature dependency.

**Reason:** Source, licensing, build, and rebase feasibility can stop the
Browser thesis and can be tested without Project, Runtime, or agent features.
Product integration remains gated separately.

## 2026-08-21 — Keep U0 evidence local and bounded

**Decision:** U0 uses durable local evidence with in-file SHA-256 consistency
seals. Remote Object Lock, KMS, cloud ACLs, and dual remote retrieval receipts
are not `GO` requirements and belong to later distribution or release-hardening
work.

**Reason:** U0 exists to prove that an unchanged, exactly pinned Helium pair can
be inventoried, built, launched, and replayed. Cloud evidence custody does not
change that technical result and would add an unapproved infrastructure gate.

**Evidence basis:** Founder pick on 2026-08-21 after plan review expanded beyond
the approved PRD; `PRD.md` US-01 through US-08 required auditable evidence and
two clean runs — **Superseded by the 2026-08-24 decision** — but did not
require remote storage. These in-file digests detect accidental or
single-artifact drift only; Git commit/release attestation is the later external
integrity boundary, and U0 makes no malicious-editor tamper resistance claim.

## 2026-08-22 — Always select the newest stable Helium baseline

**Decision:** At every baseline selection or reselection, query primary
upstream release metadata and choose the newest non-draft, non-prerelease
Helium release with a provably matched macOS packaging release. Record the
release tags, resolve them to immutable commits, verify the packaging-to-core
pin, and freeze that exact pair for the evaluation. Never silently fall back to
an older release or use a moving branch; either case requires a new explicit
founder decision.

**Reason:** Dunton must not begin browser work on a knowingly stale upstream
security and compatibility baseline. Freezing the newest proven pair after
selection preserves reproducibility without turning the evaluation into a
floating build.

**Historical application:** On 2026-08-22, GitHub's official latest-release
metadata reports Helium `0.15.6` and helium-macos `0.15.6.1`. Their tag refs
resolve to the already selected commits
`2cc325e3e21afa51b4a8bfbd2df56659102215cb` and
`6548abb812cecf5844882b45d60d619727df68c1`. There is no newer stable pair to
substitute for the then-current unchanged build. The 2026-08-25 decision below
supersedes this pair as the active baseline.

**Evidence basis:**
[`imputnet/helium` latest release](https://github.com/imputnet/helium/releases/latest),
[`imputnet/helium-macos` latest release](https://github.com/imputnet/helium-macos/releases/latest),
and fresh exact-tag `git ls-remote` resolution captured at
`2026-08-22T06:37:33Z`.

## 2026-08-23 — Separate private baseline proof from derivative distribution duties

**Decision:** U0 reports two explicit verdict scopes. `baseline` covers only
private unchanged-upstream reproducibility: pinned inputs, recorded build/smoke
evidence, final bundle/fetch closure, and independent replay — **Superseded by the 2026-08-24 decision**. `distribution` carries patch lineage, qualified
licence/corresponding-source review, asset replacement, and known
service-remediation obligations for a Dunton derivative or public release.

**Reason:** U0 neither creates nor distributes a Dunton derivative. Requiring
U2 replacement work or legal sign-off to validate an unchanged private baseline
would misstate the evidence boundary and make the baseline verdict useless.
The downstream obligations remain visible and independently `NO-GO`; this
decision does not clear them or authorize a public release.

**Evidence basis:** The recorded Run 01 application, portable manifest, build
log, and bounded smoke NetLog prove a successful unchanged build/launch only.
They do not prove the complete runtime traffic matrix, final fetch closure, or
distribution readiness.

## 2026-08-24 — Make independent replay optional assurance

**Decision:** US-07 now requires an independent-replay-ready evidence packet,
not a completed independent replay. The current valid packet satisfies that
readiness requirement. One successful unchanged official build and smoke,
together with all other U0 evidence, is sufficient for the `baseline` `GO`
verdict. This decision explicitly supersedes every prior feature decision or
requirement that made a completed independent replay mandatory, including the
replay language in the 2026-08-21 and 2026-08-23 decisions.

Run02 remains optional extra assurance and never gates an otherwise valid
unchanged-baseline `GO`. If attempted, it must still apply the full fail-closed
validation contract: use the frozen inputs and recorded clean procedure,
capture its own environment and artifact evidence, and explain every artifact
hash difference. Any missing check or unexplained difference makes Run02
`FAIL` and earns no replay-assurance credit; it does not retroactively revoke
the unchanged-baseline verdict.

The `distribution` verdict and obligations are unchanged and independent.
Patch lineage, qualified licence and corresponding-source review, asset
replacement, service remediation, and public-distribution authorization remain
`NO-GO` regardless of the `baseline` verdict or any Run02 result.

**Reason:** The unchanged official build and smoke already establish the
technical baseline when the remaining U0 evidence is complete. A replay-ready
packet preserves transferability and makes later independent execution useful
without turning duplicate execution into a prerequisite for the same bounded
baseline conclusion.

**Evidence basis:** Founder pick on 2026-08-24 via pre-write
`grill-with-docs`; the recorded Run 01 application and current valid evidence
packet. No new research was required for this policy clarification.

## 2026-08-25 — Advance the active baseline to 0.15.7 / 0.15.7.1

**Decision:** The active Dunton Browser upstream baseline is Helium `0.15.7`
at `971d367d47ef82b3b6e3a4454aaf67e82c3e5f03` plus helium-macos `0.15.7.1`
at `88cfff0878eaf8891dd1c64f3c0db48778f7a25e`. The successful unchanged
official build and bounded functional smoke satisfy U0 and produce a private
baseline `GO`.

**Reason:** This is the newest stable matched pair, its packaging gitlink binds
the exact core commit, its 174-file source closure is retained, and the exact
upstream `./build.sh arm64` route completed without a Dunton source or build
configuration change. The prior pair remains historical evidence only.

**Boundary:** Distribution remains independently `NO-GO`; no branding,
product patch, signing/notarization claim, service replacement, or public
release is authorized.

## 2026-08-25 — Use the upstream mock-Keychain switch for U0 smoke

**Decision:** The canonical U0 functional smoke may use Helium's own
upstream-supported `--use-mock-keychain` launch switch with a fresh profile.
The evidence must record the switch and label the result as test-mode browser
startup/navigation/tab/shutdown proof.

**Reason:** Two no-switch runs reached CDP and created the target URL but timed
out before the ordinary HTTPS title became ready. The same unchanged
executable completed the full smoke with the mock/in-memory Keychain backend.
This isolates host credential state without changing source, the app bundle,
the executable, or network validation.

**Boundary:** The result does not prove a specific underlying Keychain fault,
real macOS Keychain integration, credential persistence, or normal end-user
launch. Those require a separate explicit credential test without the mock
backend and do not retroactively change this bounded U0 result.

## 2026-08-25 — Use a tiered, mandatory U1 quality matrix

**Decision:** U1 reuses and rehashes the exact newest-stable U0 artifact, then
requires all cases in the approved Q0–Q12 matrix to pass. Repeatable browser
behavior runs in isolated profiles with the upstream mock-Keychain switch;
ordinary native launch, real-Keychain persistence, and accessibility use their
own non-test or witnessed lanes. Q11 native launch and Q12 real-Keychain
persistence are mandatory U1 gates and cannot inherit a mock-lane result.

If primary upstream metadata selects a newer stable matched pair before U1
execution, U1 stops and U0 refreshes first. U1 does not repeat the unchanged
build when the selected U0 pair and artifact remain current and hash-identical.

**Reason:** A mock-only matrix would preserve the exact U0 proof gap, while
public-release certification would improperly pull U2 cleanup and later
distribution work into U1. The tiered matrix keeps each claim bound to the
launch mode capable of proving it and avoids a redundant multi-hour build.

**Boundary:** U1 records browser-quality evidence only. It does not establish
system-default-browser registration, broad Keychain/passkey correctness, WCAG
conformance, DRM coverage, performance budgets, signing/notarization, updater
readiness, endpoint remediation, or public-distribution authorization.

**Evidence basis:** Founder approval of the recommended design on 2026-08-25
after review of the U1 alternatives and proof boundaries.

## 2026-08-29 — Allow an exact matching packaging commit ahead of its release tag

**Decision:** When the newest stable Helium core release is newer than the
latest published `helium-macos` release, Dunton may select an exact immutable
`helium-macos` commit only when that commit's `helium-chromium` gitlink pins the
exact released core commit. The packaging SHA, tree, observed ref, commit
message, and absence of a release tag must be recorded. A moving branch name is
never a build input.

For the current refresh, the candidate is Helium `0.16.2` at
`b0cbc001d3798950f1eef654bd0e747c18fd6f43` plus exact `helium-macos` commit
`e03ee6d666be4a82e37d91b431df7bddf615839e`, whose gitlink pins that core.
The packaging commit was observed at `refs/heads/main` with commit message
`update: helium 0.16.2.1`; it has no published `0.16.2.1` tag at selection
time.

**Reason:** Packaging publication can lag the core release even when the
official packaging repository already contains the exact matching immutable
source. Pinning and proving that commit honors the founder's newest-baseline
rule without following a moving branch.

**Boundary:** This supersedes only the two-release-tag selection requirement
in the 2026-08-22 decision. The candidate is not an active baseline `GO` until
fresh inventory, unchanged build, smoke, and deterministic evidence validation
pass. If a packaging tag appears before promotion, it must resolve to the same
commit or selection restarts.

**Evidence basis:** Founder direction on 2026-08-29 after the exact core tag,
packaging commit, and packaging-to-core gitlink were verified.

## 2026-08-30 — Promote 0.16.2 under the trusted-host composite contract

**Decision:** The active private macOS baseline is Helium `0.16.2` at
`b0cbc001d3798950f1eef654bd0e747c18fd6f43` plus exact helium-macos commit
`e03ee6d666be4a82e37d91b431df7bddf615839e`. Its U0 verdict is `GO` from a
composite: Attempt 14 proves the unchanged build, clean sources, and retained
artifact identity; the immutable direct follow-up proves bounded smoke on those
exact retained hashes.

**Truth boundary:** Attempt 14 remains sealed `FAILURE` at `smoke-tabs`.
Attempt 15 was never approved or launched and is abandoned as superseded; its
review failures are not baseline failures. Run 02 remains optional and
distribution remains `NO-GO`.

**Evidence basis:** live authority check `2026-08-30T14:19:02Z`; Attempt 14
build (`212/212`, `56,979/56,979`, exit `0`); immutable direct follow-up
`evidence.json` SHA-256 `0bcd8eac4194c37b22d6b565fb6ab5b7e7ae1910804dfa7976a608211c2dec84`.

## 2026-09-11 — Adopt the Foundation maintenance and security policy for U3

**Decision:** U3 applies the canonical Foundation decisions for
[upstream maintenance](../helium-browser-foundation/decisions.md#q1-upstream-maintenance)
and [security-update capacity](../helium-browser-foundation/decisions.md#q4-security-update-capacity).
Daily checks, immediate security integration, weekly plus emergency capacity,
the eight-hands-on-hour routine-refresh limit, and the two-overrun growth pause
therefore govern this track. Unattended build wait is excluded from hands-on
time and recorded separately.

The applicable-release requirement is at most 48 hours from Chromium's
security release to a signed, available Dunton update, with a 24-hour emergency
target that includes Helium delay. Funding, named owner backup, and a completed
full rehearsal remain evidence gaps.

**Boundary:** U3 mechanical-refresh evidence and Foundation Issue 13's signed,
tested, available-update rehearsal are distinct deliverables with no circular
prerequisite. Security integration continues during any native-growth pause.

**Evidence basis:** Founder-approved answers to Foundation Q1 and Q4 on
2026-09-11. This records policy, not proof that the capacity or rehearsal has
passed.
