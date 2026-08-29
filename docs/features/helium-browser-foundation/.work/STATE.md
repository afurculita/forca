---
work_item: helium-browser-foundation
app: dunton
lane: full
status: blocked
phase: L3.execute
next: L3.review
blocked-by: helium-upstream-baseline U0 refresh to Helium 0.16.2 and exact matching packaging commit
release_candidate_sha: ~
release_authorized_by: ~
release_authorized_at: ~
pending_source_commits:
  - 9cd24af68f3e8d9d2bb936f2857627557f502cd5
  - 845ca96da1905c205645689ae041f725ade9b2c4
release_authorized_source_manifest: []
pending_release_id: ~
pending_release_record: ~
release_record: ~
maintenance_issue: ~
maintenance_fallback_lane: ~
created: 2026-08-26T18:51:49Z
updated: 2026-08-29T02:00:02Z
---

# helium-browser-foundation — STATE

## Lifecycle status

The Wave 1 plan gate passed. Issue 04 is reviewed and focused-committed. Issue 01's product implementation and authenticated incremental-resume path are reviewed, focused-committed, and pass the full 112-test product suite, but they bind the superseded 0.15.7 baseline. The canonical 0.15.7 derivative attempt was interrupted during Chromium retrieval and produced no application receipt or valid app. Foundation is parked until the upstream-baseline feature proves Helium 0.16.2 with exact matching packaging commit `e03ee6d666be4a82e37d91b431df7bddf615839e`.

## Artifacts (latest)

- `README.md`
- `architecture.md`
- `decisions.md`
- `open-questions.md`
- `PRD.md`
- `issues/01-own-dunton-identity-onboarding-and-network.md`
- `issues/04-route-profile-backed-spaces.md`
- `issues/10-produce-reproducible-compliant-release-evidence.md`
- `issues/execution-order.md`
- `.work/plans/2026-08-26-01-own-dunton-identity-onboarding-and-network.md`
- `.work/plans/2026-08-26-04-route-profile-backed-spaces.md`
- `.work/plans/2026-08-26-10-produce-reproducible-compliant-release-evidence.md`
- `.work/plans/2026-08-29-01-authenticated-build-resume.md`

## Next action

Complete `helium-upstream-baseline` issue 03. Then replan issue 01 against the promoted 0.16.2 baseline, rebase every outer and inner Dunton patch, reacquire the derivative-checkout lease, and start a new fresh build root. Never resume the 0.15.7 checkpoint across this baseline change.

## Active wave

- Wave 1: staged (`01` + `04` parallel, then `10` after issue `01` review/commit/resource release)
- Issues: `01`, `04`, `10`
