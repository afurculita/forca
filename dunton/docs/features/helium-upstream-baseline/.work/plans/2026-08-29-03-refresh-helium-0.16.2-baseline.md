---
issue: 03-refresh-helium-0.16.2-baseline.md
write_paths:
  - apps/dunton/docs/STATUS.md
  - apps/dunton/docs/features/helium-upstream-baseline/README.md
  - apps/dunton/docs/features/helium-upstream-baseline/decisions.md
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/**
  - apps/dunton/docs/features/helium-upstream-baseline/issues/02-prove-unchanged-helium-quality-matrix.md
  - apps/dunton/docs/features/helium-upstream-baseline/issues/03-refresh-helium-0.16.2-baseline.md
  - apps/dunton/docs/features/helium-upstream-baseline/issues/execution-order.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/acceptance.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/STATE.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/worklog.md
exclusive_resources:
  - dunton-helium-upstream-baseline
---

# Helium 0.16.2 Upstream Baseline Refresh Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to execute this plan. Do not rewrite or delete the 0.15.7 evidence packet.

**Goal:** Prove and promote an unchanged Helium `0.16.2` macOS baseline from exact immutable upstream inputs.

**Architecture:** Extend the existing evidence contract with two explicit source-authority kinds: `release-tag` for Helium core and `exact-commit` for the matching packaging repository. Reuse the established fresh-candidate capture, unchanged official build, smoke, and deterministic promotion pipeline; all pair-specific artifacts are regenerated.

**Tech stack:** Python 3.13 standard-library validator/tests, Bash evidence runners, Git, Helium's official macOS build.

**Solution category:** Clean & elegant — explicit immutable authority replaces the false assumption that both official repositories publish synchronously; no moving ref or validator bypass is introduced.

## Task 1: Make source authority truthful and fail closed

- [ ] Add failing validator and U1-Q0 tests for a released core plus exact packaging commit, a moved packaging ref, a mismatched gitlink, a fabricated tag, and a packaging tag that appears at a different commit.
- [ ] Replace the two-release-tag assumption with closed `release-tag` and `exact-commit` authority records. Require official repository URL, exact SHA/tree, observed ref, capture time, commit message, and packaging-to-core gitlink.
- [ ] Bind the candidate constants to core `b0cbc001d3798950f1eef654bd0e747c18fd6f43` and packaging `e03ee6d666be4a82e37d91b431df7bddf615839e`; do not alter active evidence yet.
- [ ] Run `python3 -B -m unittest -v evidence/test_validate_evidence.py evidence/u1/test_validate_u1.py` from the feature directory; require zero failures/skips.

## Task 2: Capture a fresh immutable candidate

- [ ] Create a new mode-`700` root below `/Users/afurculita/Developer/dunton-helium-evidence/helium-upstream-baseline-20260829/`; never reuse a prior candidate or the interrupted derivative root.
- [ ] Resolve/capture primary metadata, exact commits/trees/gitlink, source declarations, Python inputs, dependency closure, and clean pre-status using the established 0.15.7 capture scripts adapted only for the new pair and authority shape.
- [ ] Run `validate_evidence.py --scan-frozen-tree` against the exact pristine checkouts. Regenerate all four JSONL scans and candidate ledger; carry classifications only after comparing identity/path/content and surface every added, removed, or changed row.
- [ ] Verify both repositories remain clean and all retained bytes have path, size, SHA-256, producer, and capture time.

## Task 3: Build and smoke unchanged upstream

- [ ] From a distinct fresh `run-01` checkout, run only upstream `./build.sh arm64` with the recorded Python/Xcode environment and run-scoped caches. Capture complete stdout/stderr, timing, toolchain, source status, and resulting app/DMG identities.
- [ ] Require exit zero, full Ninja completion, pristine source, a valid arm64 executable, a valid app, and a verified DMG. Generate a portable app-tree manifest and immutable artifact hashes.
- [ ] Run the established bounded fresh-profile HTTPS/tab/shutdown smoke with upstream `--use-mock-keychain`; retain raw CDP/NetLog/process/cleanup evidence and state its proof boundary.

## Task 4: Promote only validated evidence

- [ ] Regenerate source inventory, inherited ledger, retained artifacts, build procedure, Run 01, optional Run 02 packet bindings, bundle/fetch audit, identity record, verdict, README conclusion, acceptance, and status ledger from the candidate.
- [ ] Run evidence unit tests, `validate_evidence.py --check`, Dunton `npm run check`, Dunton `npm test`, JSON validation, shell syntax, and `git diff --check`; require zero failures/skips.
- [ ] Obtain independent spec and quality reviews. Fix every material finding and rerun affected gates.
- [ ] Commit only the claimed paths with the required harness trailers, close issue 03, and then unblock Foundation for its separate 0.16.2 product-patch rebase.

## Proof boundary

The old `0.15.7` U0 result remains true historical evidence. The new pair is
only a candidate until Task 4 passes. This plan does not modify Dunton product
patches, claim U1 quality completion, or authorize derivative/public release.
