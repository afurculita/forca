---
issue: 01-prove-unchanged-helium-upstream-baseline.md
write_paths:
  - apps/dunton/docs/features/helium-upstream-baseline/README.md
  - apps/dunton/docs/features/helium-upstream-baseline/architecture.md
  - apps/dunton/docs/features/helium-upstream-baseline/decisions.md
  - apps/dunton/docs/features/helium-upstream-baseline/PRD.md
  - apps/dunton/docs/features/helium-upstream-baseline/issues/01-prove-unchanged-helium-upstream-baseline.md
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/validate_evidence.py
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/test_validate_evidence.py
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/run-02-operator-packet.md
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/README.md
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/verdict.json
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/audits/run-01-bundle-fetch-audit.json
  - apps/dunton/docs/features/helium-upstream-baseline/.work/acceptance.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/STATE.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/worklog.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/plans/2026-08-24-optional-run02-policy.md
exclusive_resources: []
---

# Optional Run02 Policy Alignment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make US-07 mean independently replay-ready packet evidence, keep actual Run02 optional extra assurance, derive a private-baseline `GO` from the current valid packet, and preserve the independent distribution `NO-GO` byte-semantically.

**Architecture:** Keep the public `evaluate(root)` result as the single policy boundary. Split packet-readiness errors from optional completed-replay validation: only readiness errors enter baseline blockers and US-07, while an attempted replay is separately reported as `not-attempted`, `passed`, or `rejected`. Top-level `verdict` and `blockers` mirror the baseline scope exactly; distribution blockers live only under `verdicts.distribution`.

**Tech Stack:** Python 3 standard library, `unittest`, JSON, Markdown, harness acceptance/state files.

**Solution category:** Clean & elegant — one existing evaluator policy is corrected and its already-coupled contracts are synchronized; no special-case subsystem or framework workaround is added.

---

## Claim summary

This sequential consistency sweep may change only the fifteen exact paths in `write_paths`: the four feature contracts, the selected issue, evaluator and unit suite, operator packet, three generated evidence outputs, acceptance matrix, harness state, append-only worklog, and this plan. The audit JSON is claimed because `--derive` owns and rewrites it even when its bounded Run 01 facts remain byte-identical. No directory wildcard, exclusive resource, parallel worker, staging, or commit is allowed.

## Resolved policy

- Pre-write `grill-with-docs` completed 1/1 with no unresolved branch.
- Approach A is final: US-07 is satisfied by a valid independent-replay packet. The current packet is the evidence; executing Run02 is optional extra assurance.
- A missing or altered packet blocks US-07 and baseline `GO`.
- If Run02 is recorded as attempted, its existing custody/build/smoke contract remains fail-closed. Rejected optional evidence earns no assurance credit but does not revoke the unchanged-baseline verdict.
- An arbitrary invalid Run02 record shape is publicly `rejected` with `run-02:independent-replay-record-invalid`; it never becomes a baseline blocker.
- Malformed optional authoritative evidence may make evidence `status` invalid, but it must never be mislabeled as a baseline blocker.
- A fully valid future passed replay earns assurance credit but does not change baseline, top-level, or distribution verdicts.
- Current top-level output is exactly `verdict: GO`, `blockers: []`. Distribution stays independently `NO-GO` with exactly the current two remediation counts and three ledger-unknown blockers. Neither baseline `GO` nor Run02 authorizes distribution.
- State stays at `L3.verify` until the remaining review and verification gates finish.

## Task 1: Lock the public policy with a failing test

**Files:**

- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/test_validate_evidence.py`

- [x] **Step 1: Add the first public-evaluate regression**

Add `# // @story dunton/helium-upstream-baseline/US-07` immediately above `test_not_attempted_optional_replay_packet_satisfies_us07_and_baseline_go`. Exercise `evidence.evaluate(PACKAGE)` rather than a private helper and assert this complete contract:

```python
result = evidence.evaluate(PACKAGE)
self.assertEqual(result["status"], "valid")
self.assertEqual(result["stories"]["US-07"], "satisfied")
self.assertEqual(result["verdict"], "GO")
self.assertEqual(result["blockers"], [])
self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})
self.assertEqual(result["optional_replay"], {"status": "not-attempted", "errors": []})
self.assertEqual(result["verdicts"]["distribution"], {
    "verdict": "NO-GO",
    "blockers": [
        "distribution:assets-require-replacement:32",
        "distribution:endpoints-require-remediation:2",
        "ledger-unknown:unknown:57008f4a8dd84fdbfc54630db21e8dffd4a1f2f710aa8d4a41a6aa686b416bac",
        "ledger-unknown:unknown:eea5b86b51929046b9a646850d972a90f867d457b77f880c47569e8e332b3a4c",
        "ledger-unknown:unknown:f002e0cb1783aaeae1c081c108600a2f19bc41bc81210fa208604df2f08a6eda",
    ],
})
```

- [x] **Step 2: Verify RED**

Run:

```bash
cd apps/dunton/docs/features/helium-upstream-baseline/evidence
PYTHONDONTWRITEBYTECODE=1 python3 -B -m unittest -v test_validate_evidence.HeliumEvidenceTests.test_not_attempted_optional_replay_packet_satisfies_us07_and_baseline_go
```

Expected: one failure. The current evaluator reports US-07 `blocked`, baseline/top-level `NO-GO`, lacks `optional_replay`, and includes `run-02:independent-replay-still-required`. Record this RED result in the later worklog entry; do not weaken the assertions.

## Task 2: Separate readiness from optional replay validation

**Files:**

- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/validate_evidence.py`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/test_validate_evidence.py`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/run-02-operator-packet.md`

- [x] **Step 1: Make the packet state the approved boundary**

Replace every mandatory-baseline sentence in the packet with these facts: the packet itself satisfies independent-replay readiness; Run02 is optional extra assurance; `not-attempted` is valid; failed or incomplete attempted evidence earns no assurance credit; and no Run02 outcome changes baseline or distribution authorization. Keep all execution, custody, independence, hash-difference, and maintainer-review requirements unchanged for an attempted replay.

- [x] **Step 2: Bind exact packet readiness**

Run:

```bash
shasum -a 256 apps/dunton/docs/features/helium-upstream-baseline/evidence/run-02-operator-packet.md
```

Expected: exit 0 and one 64-lowercase-hex digest. Store that exact digest as `RUN_TWO_PACKET_SHA256` in `validate_evidence.py`. Add `run_two_packet_readiness_errors(root)` that returns `run-02:operator-packet-missing` when the file is absent, `run-02:operator-packet-integrity-invalid` when its digest differs, and `[]` only for the exact reviewed packet.

- [x] **Step 3: Report optional replay assurance without feeding it into baseline blockers**

Replace the mandatory behavior of `run_two_errors` with a small result function following this exact table:

| `runs/run-02.json` state | `optional_replay` result | Baseline effect |
| --- | --- | --- |
| Exact canonical `not-attempted` record | `{"status": "not-attempted", "errors": []}` | none |
| `attempted: true`, `status: passed`, completion contract valid | `{"status": "passed", "errors": []}` | none |
| Attempted/pass-shaped record with any completion error | `{"status": "rejected", "errors": sorted(set(errors))}` | none |
| Any other record shape | `{"status": "rejected", "errors": ["run-02:independent-replay-record-invalid"]}` | none |

In `evaluate`:

```python
packet_errors = run_two_packet_readiness_errors(root)
blockers.extend(packet_errors)
optional_replay = optional_run_two_result(run2, root, run1_identity)
```

Do not add `optional_replay["errors"]` to baseline blockers. Derive US-07 from `not packet_errors`; retain root schema-version rejection for malformed JSON/schema. Keep one internal all-evidence error list for story/status evaluation, pass it through `scoped_verdicts`, and return public top-level fields from baseline only:

```python
baseline = verdicts["baseline"]
return {
    "status": "malformed" if malformed else "valid",
    "verdict": baseline["verdict"],
    "blockers": baseline["blockers"],
    "verdicts": verdicts,
    "optional_replay": optional_replay,
    # existing schema, stories, build, malformed, and hash fields remain
}
```

Distribution blockers must appear only in `verdicts["distribution"]["blockers"]`, never in public top-level `blockers`. Update `us08_verdict_valid` so top-level verdict and blockers equal baseline exactly, baseline `GO` is allowed only with `[]`, and distribution remains a non-empty `NO-GO`. A malformed optional Run02 JSON/schema may set top-level evidence `status` to `malformed`; it must not be converted into a baseline blocker or a false baseline `NO-GO`. Update `generated_outputs` to render the optional-assurance result, baseline-only top-level fields, and the unchanged independent distribution section.

- [x] **Step 4: Add the remaining fail-closed and invariance tests**

Add four public-evaluate test methods:

1. `test_missing_or_tampered_packet_blocks_us07_and_baseline_go`: in separate temporary copies, unlink the packet and replace `optional extra assurance` with `mandatory baseline gate`; assert the exact readiness blocker, US-07 `blocked`, `result["verdict"] == "NO-GO"`, `result["blockers"] == [expected_packet_blocker]`, `result["verdicts"]["baseline"] == {"verdict": "NO-GO", "blockers": [expected_packet_blocker]}`, and the unchanged distribution object from Task 1.
2. `test_malformed_attempted_optional_replay_is_rejected_without_revoking_baseline`: write a pass-shaped attempted record without `completion`; assert `optional_replay == {"status": "rejected", "errors": ["run-02:completion-required-fields"]}`, `result["verdict"] == "GO"`, `result["blockers"] == []`, baseline `{"verdict": "GO", "blockers": []}`, US-07 `satisfied`, and the unchanged distribution object from Task 1.
3. `test_arbitrary_invalid_optional_replay_record_is_rejected_without_revoking_baseline`: replace `runs/run-02.json` with the schema-valid arbitrary object `{"schema_version": 1, "run_id": "run-02", "mode": "independent-replay", "status": "failed", "attempted": true}`; assert `optional_replay == {"status": "rejected", "errors": ["run-02:independent-replay-record-invalid"]}`, `result["verdict"] == "GO"`, `result["blockers"] == []`, baseline `{"verdict": "GO", "blockers": []}`, US-07 `satisfied`, and the unchanged distribution object from Task 1.
4. `test_valid_future_optional_replay_adds_assurance_without_changing_verdicts`: write `completed_run_two_fixture(root)`; assert `optional_replay == {"status": "passed", "errors": []}`, `result["verdict"] == "GO"`, `result["blockers"] == []`, and the same US-07/baseline/distribution values as Task 1.

Also add one malformed-authoritative subcase by writing invalid JSON to `runs/run-02.json`: assert `result["status"] == "malformed"`, `result["verdict"] == "GO"`, `result["blockers"] == []`, baseline `{"verdict": "GO", "blockers": []}`, and no malformed optional-replay error is presented as a baseline blocker. This is an evidence-status failure, not permission to call optional evidence valid.

Update existing mandatory-Run02 assertions to the approved meanings. Preserve all custody, symlink, Mach-O, build, smoke, identity, packet-binding, and review negative tests; they now assert rejected optional assurance rather than baseline revocation. Keep the distribution object assertion exact so any obligation drift fails.

- [x] **Step 5: Verify GREEN**

Run:

```bash
cd apps/dunton/docs/features/helium-upstream-baseline/evidence
PYTHONDONTWRITEBYTECODE=1 python3 -B -m unittest -v test_validate_evidence.py
```

Expected: 67 tests pass, 0 fail, 0 skip, and no `__pycache__` is created.

## Task 3: Synchronize the feature contracts

**Files:**

- Modify: `apps/dunton/docs/features/helium-upstream-baseline/README.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/architecture.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/decisions.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/PRD.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/issues/01-prove-unchanged-helium-upstream-baseline.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/run-02-operator-packet.md`

- [x] **Step 1: Update the PRD story contract**

Change the Solution and implementation/testing decisions from two mandatory executions to one successful unchanged build/smoke plus a valid independent-replay packet. Replace US-07 with `Verification: unit` and acceptance that the frozen packet binds the exact pins and procedure, names the independent host/operator/custody/review requirements, and can be executed later without private author knowledge. Make US-08 allow baseline `GO` when US-01–US-07 under that definition pass, while explicitly stating that baseline `GO` is not derivative/public-distribution authorization. Describe live Run02 as optional retained evidence that is fail-closed when attempted.

- [x] **Step 2: Align charter, architecture, decision, and issue language**

Keep the already-approved README outcome and decision, removing only any remaining contradiction. In architecture, change `clean reproduction` from a mandatory emitted result to an independently replay-ready packet with optional replay assurance. In the issue, update US-07, desired behavior, run-record interface, acceptance rows, implementation notes, and final verdict rule; remove the second-Mac blocker as a completion prerequisite while preserving the execution contract for an attempted replay. In the 2026-08-24 decision, ensure the terms are exactly `independent-replay-ready evidence packet`, `optional extra assurance`, and independent distribution `NO-GO`.

- [x] **Step 3: Scan for stale mandatory language**

Run:

```bash
rg -n 'baseline remains NO-GO|still required|both clean runs|two clean environments|second clean replay is the principal|only.*Run 02.*satisfy US-07|Run 02.*baseline.*GO' \
  apps/dunton/docs/features/helium-upstream-baseline/{README.md,architecture.md,decisions.md,PRD.md,issues/01-prove-unchanged-helium-upstream-baseline.md,evidence/run-02-operator-packet.md}
```

Expected: no stale claim that completed Run02 gates US-07 or baseline `GO`. Any match that describes the strict contract for an optional attempted replay must explicitly say it does not gate or revoke baseline `GO`.

## Task 4: Derive evidence and refresh L3 verification records

**Files:**

- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/README.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/verdict.json`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/audits/run-01-bundle-fetch-audit.json`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/.work/acceptance.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/.work/STATE.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/.work/worklog.md`

- [x] **Step 1: Regenerate, never hand-edit, evaluator outputs**

Run:

```bash
cd apps/dunton/docs/features/helium-upstream-baseline/evidence
PYTHONDONTWRITEBYTECODE=1 python3 -B validate_evidence.py --derive
PYTHONDONTWRITEBYTECODE=1 python3 -B validate_evidence.py --check
```

Expected: both exit 0. `verdict.json` is `valid`, US-01–US-08 are `satisfied`, top-level is exactly `"verdict": "GO"` with `"blockers": []`, baseline is exactly `{"verdict": "GO", "blockers": []}`, optional replay is `not-attempted` with no errors, and all five distribution blockers live only under the exact distribution `NO-GO` object asserted in Task 1. Generated README states the same bounded result and says distribution remains unauthorized. The generated audit retains its Run 01 facts and receives only deterministic derivation changes.

- [x] **Step 2: Refresh strict acceptance to 8/8**

Run the `user-story-acceptance` skill in strict L3.verify mode using the fresh 67-test run and generated verdict. Expected `.work/acceptance.md`: `total_stories: 8`, `pass: 8`, `fail: 0`, `missing_evidence: 0`, `stale_evidence: 0`, `overall: PASS`. US-07 cites `test_not_attempted_optional_replay_packet_satisfies_us07_and_baseline_go`, packet tamper coverage, and public rejection of invalid optional records; US-08 records top-level/baseline `GO` with empty blockers and independent distribution `NO-GO` without release authorization.

- [x] **Step 3: Update state without advancing the phase**

Keep `.work/STATE.md` at `phase: L3.verify` and `next: L3.verify`, clear the obsolete US-07 second-machine blocker, record 8/8 acceptance and the bounded baseline/distribution split, and state that remaining L3 gates still must finish before commit. Append one dated worklog checkpoint recording Approach A, the RED test, 67/67 GREEN, derive/check results, top-level/baseline `GO` with empty blockers, 8/8 acceptance, unchanged distribution obligations, and that nothing was staged or committed.

## Task 5: Final verification and handoff

**Files:**

- Verify every claimed path; modify only the failing claimed file when a check exposes drift.

- [x] **Step 1: Run proportional checks**

```bash
cd apps/dunton/docs/features/helium-upstream-baseline/evidence
PYTHONDONTWRITEBYTECODE=1 python3 -B -m unittest -v test_validate_evidence.py
PYTHONDONTWRITEBYTECODE=1 python3 -B validate_evidence.py --check
python3 -m json.tool verdict.json >/dev/null
python3 -m json.tool audits/run-01-bundle-fetch-audit.json >/dev/null
cd /Users/afurculita/Developer/workspace
git diff --check -- apps/dunton/docs/features/helium-upstream-baseline
find apps/dunton/docs/features/helium-upstream-baseline/evidence -type d -name __pycache__ -print
git status --short -- apps/dunton/docs/features/helium-upstream-baseline
```

Expected: 67/67 tests pass; validator check exits 0; both JSON files parse; diff check exits 0; the cache search prints nothing; status lists only claimed paths already owned by the feature work. Confirm top-level `blockers` is `[]`, distribution blockers occur only under `verdicts.distribution`, `.work/acceptance.md` says 8/8 `PASS`, and `.work/STATE.md` remains `L3.verify`.

**As executed:** Four additional regression methods from adversarial review cover frozen-seal consistency across packet, custody, and completion; exact record shapes; hostile types; and invalid UTF-8. Four final reviewed repairs cover frozen capture/sealer dependencies, UTF-8/scalar-JSON total parsing, absolute external run root, and generated optional-replay disclosure.

**Actual result:** Evidence 67/67; `validate_evidence.py --check`; packet shell syntax; JSON/cache; Dunton check; Dunton 91/91; structural/diff assertions all PASS; strict acceptance 8/8; no index mutation and no commit.

- [x] **Step 2: Hand off without Git index mutation**

Report exact paths touched, RED/GREEN evidence, derive/check evidence, acceptance 8/8, baseline/top-level `GO`, unchanged distribution `NO-GO`, and optional Run02 `not-attempted`. Do not run `git add`, `git commit`, or advance the harness phase; `L3.commit` owns staging and the focused commit after all remaining gates pass.
