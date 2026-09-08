---
work_item: helium-browser-foundation
app: dunton
lane: full
status: in-progress
phase: L3.verify
next: L3.commit
blocked-by: ~
release_candidate_sha: ~
release_authorized_by: ~
release_authorized_at: ~
pending_source_commits:
  - 9cd24af68f3e8d9d2bb936f2857627557f502cd5
  - 845ca96da1905c205645689ae041f725ade9b2c4
  - 89123e64b81b2d63a015222ecd93d56b00b79e76
release_authorized_source_manifest: []
pending_release_id: ~
pending_release_record: ~
release_record: ~
maintenance_issue: ~
maintenance_fallback_lane: ~
created: 2026-08-26T18:51:49Z
updated: 2026-09-08T20:32:00Z
---

# helium-browser-foundation — STATE

## Lifecycle status

Issue 01 is committed and closed. Issue 02 Tasks 1–5 implemented and reviewed; Task 6 code reviewed PASS on 2026-09-06. On 2026-09-08 the founder attended 8 real runs: seven surfaced one latent finalize/validator defect each (fixed red→green, see worklog), and run 8 (`issue-02-browse-run-20260908T202502Z`) produced the **first canonical capture**: verified raw archive, `evidence/capture.json`, and `evidence/machine-verdict.json` (overall PARTIAL; US-03 `failed` on `allocation-regression` = Helium's 3-pt chrome frame vs threshold 0; US-04/US-05 `partial` on expected deferred legs). Gates: Browse 320/320, app check pass, app tests 110/110. Issue 02 stays open pending the Q8 decision, human native review, and acceptance. `pending_source_commits` unchanged (3 SHAs) until L3.commit.

## Artifacts (latest)

- `issues/02-deliver-zero-footprint-browse.md`
- `.work/plans/2026-09-02-02-deliver-zero-footprint-browse.md` (scope-change note 2026-09-05)
- `decisions.md` — 2026-09-05 Dunton-only capture decision
- `open-questions.md` — **Q8** (US-03: is Helium's inherited 3-pt frame a reserved surface?)
- `apps/dunton/apps/browser/presentation/browse/evidence/{capture.json, machine-verdict.json, raw/fc7d7f22….tar}` — canonical capture 2026-09-08 (run `issue-02-browse-run-20260908T202502Z`)
- `apps/dunton/apps/browser/presentation/browse/README.md` — 2026-09-08 status + corrected recipe
- Commit `25eb302429` — 2026-09-08 checkpoint (fixes + canonical evidence + README); not yet independently reviewed. L3.review PASS (2026-09-06) covers `290a526cc3` only
- Run evidence (external, owner-only): `~/Developer/dunton-helium-foundation/issue-02-browse-run-2026090{5,8}T*` (26 folders; only `20260908T202502Z` canonical)

## Next action

Founder decides Q8 (`open-questions.md`): (A) allow inherited Helium chrome → set `contract.json` `maximumAllocationRegressionCssPixels` to 3 and re-run `validate-browse.mjs` (no new capture); (B) keep 0 and open a Dunton UI fix for the frame; (C) keep 0 and record US-03 failed for this build. Then `/work` resumes L3.verify: independent review of tonight's fixes, human native review of the 12 archived screenshots, acceptance, then L3.commit closes Issue 02.

## Active wave

- Founder-overridden active wave: Issue `02`; canonical capture exists (2026-09-08); awaiting Q8 decision + native review before L3.commit.
