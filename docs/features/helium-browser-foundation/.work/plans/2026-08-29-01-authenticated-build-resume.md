---
issue: 01-own-dunton-identity-onboarding-and-network.md
write_paths:
  - apps/dunton/apps/browser/product/README.md
  - apps/dunton/apps/browser/product/apply-product.mjs
  - apps/dunton/apps/browser/product/validate-evidence.mjs
  - apps/dunton/apps/browser/product/contract/product.json
  - apps/dunton/apps/browser/product/assets/asset-manifest.json
  - apps/dunton/apps/browser/product/patches/outer/core.patch
  - apps/dunton/apps/browser/product/patches/outer/packaging.patch
  - apps/dunton/apps/browser/product/patches/dunton/identity.patch
  - apps/dunton/apps/browser/product/patches/dunton/search-assets-off.patch
  - apps/dunton/apps/browser/product/patches/dunton/onboarding.patch
  - apps/dunton/apps/browser/product/patches/dunton/services-off.patch
  - apps/dunton/apps/browser/product/patches/dunton/credits.patch
  - apps/dunton/apps/browser/product/test/product-contract.test.mjs
  - apps/dunton/apps/browser/product/test/apply-product.test.mjs
  - apps/dunton/apps/browser/product/test/fixtures/product.valid.json
  - apps/dunton/apps/browser/product/test/fixtures/product.unknown-key.json
  - apps/dunton/apps/browser/product/test/fixtures/packaging/build.sh
  - apps/dunton/apps/browser/product/test/fixtures/packaging/resources/generate_icons.sh
  - apps/dunton/apps/browser/product/test/fixtures/upstream/licenses-in-credits.patch
  - apps/dunton/apps/browser/product/test/fixtures/upstream/chrome-build-post-inherited.gni
  - apps/dunton/apps/browser/product/test/fixtures/upstream/resource-ids-post-inherited.spec
  - apps/dunton/apps/browser/product/test/fixtures/upstream/ublock-assets-post-inherited.json
  - apps/dunton/apps/browser/product/evidence/application.json
  - apps/dunton/apps/browser/product/evidence/identity-audit.json
  - apps/dunton/apps/browser/product/evidence/clean-install-capture.json
  - apps/dunton/apps/browser/product/evidence/network-audit.json
  - apps/dunton/apps/browser/product/evidence/onboarding-review-input.json
  - apps/dunton/apps/browser/product/evidence/onboarding-review.json
  - apps/dunton/apps/browser/product/evidence/verdict.json
exclusive_resources:
  - dunton-helium-0.16.2-rebase-probe
  - dunton-helium-0.16.2-derivative-build
  - dunton-browser-0.16.2-clean-profile
---

# Fresh Helium 0.16.2 Dunton Derivative Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebind issue 01 to the exact Helium 0.16.2 source pair, build a fresh arm64 Dunton derivative through the authenticated wrapper, and regenerate source-bound identity, onboarding, network, smoke, and cleanup evidence.

**Architecture:** The product contract binds both upstream commits and Git trees. Existing product behavior and `build-product.mjs` / `resume-product-build.mjs` remain the build authority; only baseline-bound contracts, patches, fixtures, and evidence change. A disposable probe supplies exact new upstream bytes, while certification starts in a second absent root through the normal `./build.sh arm64` route.

**Tech Stack:** Node 24 ESM and `node:test`, Git, Bash, Helium macOS packaging, Chromium patches, macOS arm64/Xcode.

**Solution category:** Clean & elegant — an explicit baseline rebind through existing contracts and wrappers, with no compatibility branch or obsolete generated state.

---

## Claim summary

- Repository writes are limited to the exact baseline-bound product files, refreshed fixtures, rebased patches, and canonical evidence listed above.
- `build-product.mjs`, `resume-product-build.mjs`, audit/capture/recording code, onboarding/policy sources, and product semantics remain read-only.
- Probe root: `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-rebase-probe`.
- Certifying root: `/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2`.
- The old `/Users/afurculita/Developer/dunton-helium-foundation/issue-01` 0.15.7 root is never used, modified, resumed, or certified.

## Fixed source identity

```json
{
  "coreCommit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43",
  "coreTree": "507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf",
  "packagingCommit": "e03ee6d666be4a82e37d91b431df7bddf615839e",
  "packagingTree": "143f06008938ed6faba6f039c8e6e1878240025a"
}
```

No tag, branch, prior checkout, or version label may substitute for these four values.

## Task 1: Rebind and test the closed baseline contract

**Files:** Modify `contract/product.json`, `apply-product.mjs`, `validate-evidence.mjs`, `test/product-contract.test.mjs`, `test/apply-product.test.mjs`, and both claimed product fixtures.

- [ ] **Step 1: Write RED contract tests.** Change the expected closed `baseline` object and fixtures to the four fixed values. Add one test per repository whose Git shim returns the right commit but a wrong `HEAD^{tree}`; require `core-baseline-tree-mismatch` or `packaging-baseline-tree-mismatch`, unchanged checkouts, and absent output.
- [ ] **Step 2: Confirm RED.** Run `cd apps/dunton && node --test --test-name-pattern='product contract is exact|baseline tree' apps/browser/product/test/product-contract.test.mjs apps/browser/product/test/apply-product.test.mjs`; expect failure because 0.15.7 is still encoded and tree identity is unchecked.
- [ ] **Step 3: Implement the minimum rebind.** Set `contract/product.json.baseline` to exactly the JSON above. In `apply-product.mjs`, resolve `HEAD` and `HEAD^{tree}` with `/usr/bin/git`, compare both before any patch, asset, checkout, or output write, and carry the four-field object unchanged into application input and receipts. Update only the exact product constant in `validate-evidence.mjs`; keep identity, service, onboarding, network, signing, and verdict rules unchanged.
- [ ] **Step 4: Confirm GREEN.** Repeat Step 2; expect all selected tests to pass and both wrong-tree cases to fail before an invocation witness or output exists.
- [ ] **Step 5: Prove wrapper compatibility unchanged.** Run `cd apps/dunton && node --test apps/browser/product/test/build-product.test.mjs`; expect every clean-build and authenticated-resume test to pass. Do not edit the wrapper.

## Task 2: Rebase only changed upstream patch contexts

**Files:** Modify only claimed patch, asset-manifest, packaging-fixture, and post-inherited-fixture files whose exact 0.16.2 bytes require change; update their literal SHA-256 assertions in `test/apply-product.test.mjs`.

- [ ] **Step 1: Create and prove a pristine probe.** Run:

  ```bash
  set -euo pipefail
  DUNTON_PROBE_ROOT=/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-rebase-probe
  test ! -e "$DUNTON_PROBE_ROOT"
  mkdir -m 700 "$DUNTON_PROBE_ROOT"
  git clone --no-checkout https://github.com/imputnet/helium-macos.git "$DUNTON_PROBE_ROOT/helium-macos"
  git -C "$DUNTON_PROBE_ROOT/helium-macos" checkout --detach e03ee6d666be4a82e37d91b431df7bddf615839e
  git -C "$DUNTON_PROBE_ROOT/helium-macos" submodule sync --recursive
  git -C "$DUNTON_PROBE_ROOT/helium-macos" submodule update --init --recursive
  test "$(git -C "$DUNTON_PROBE_ROOT/helium-macos" rev-parse HEAD)" = e03ee6d666be4a82e37d91b431df7bddf615839e
  test "$(git -C "$DUNTON_PROBE_ROOT/helium-macos" rev-parse 'HEAD^{tree}')" = 143f06008938ed6faba6f039c8e6e1878240025a
  test "$(git -C "$DUNTON_PROBE_ROOT/helium-macos/helium-chromium" rev-parse HEAD)" = b0cbc001d3798950f1eef654bd0e747c18fd6f43
  test "$(git -C "$DUNTON_PROBE_ROOT/helium-macos/helium-chromium" rev-parse 'HEAD^{tree}')" = 507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf
  test "$(git -C "$DUNTON_PROBE_ROOT/helium-macos" ls-tree HEAD helium-chromium | awk '{print $3}')" = b0cbc001d3798950f1eef654bd0e747c18fd6f43
  test -z "$(git -C "$DUNTON_PROBE_ROOT/helium-macos" status --porcelain=v1 --untracked-files=all)"
  test -z "$(git -C "$DUNTON_PROBE_ROOT/helium-macos/helium-chromium" status --porcelain=v1 --untracked-files=all)"
  ```

  Expected: both commits, both trees, the gitlink, and both clean statuses match exactly. Any mismatch blocks all product writes.
- [ ] **Step 2: Check outer patches.** Run `git apply --check` in the exact core and packaging roots against the absolute `core.patch` and `packaging.patch` paths. Record rejected hunks. Rebase only those hunks with `apply_patch`, preserving touched files, toolchain capture, official GN/Ninja/package commands, and fail-closed resume behavior. Never use `--3way`, fuzz, reject files, or inherited-patch edits.
- [ ] **Step 3: Materialize exact post-inherited bytes and prove RED.** Use the probe's official `./build.sh arm64` preparation path to materialize pinned Chromium. Refresh only the claimed post-inherited/packaging fixtures and their exact SHA-256 assertions. Run `cd apps/dunton && node --test apps/browser/product/test/apply-product.test.mjs`; expect each affected old Dunton hunk to fail its focused contract.
- [ ] **Step 4: Rebase the Dunton tail sequentially.** For every `patches/dunton/series` entry, run `/usr/bin/patch --dry-run -p1 --ignore-whitespace --forward -i <absolute-patch> -d <fresh-post-inherited-source>`, require exit `0`, apply it, then advance. Preserve public `dunton://` routing, bundle/profile identity, disabled services, search-asset gate, local onboarding, and credits behavior. Update `asset-manifest.json` only if an existing replacement row moved or changed dimensions.
- [ ] **Step 5: Prove GREEN.** Run `cd apps/dunton && node --test apps/browser/product/test/apply-product.test.mjs`; expect all outer/inner patch, asset, clean-source, deterministic-replay, and hostile-input tests to pass with no skips. Re-run both outer `git apply --check` commands on a newly checked-out exact pair; expect exit `0` and clean status.
- [ ] **Step 6: Quarantine the probe.** Never invoke `resume-product-build.mjs` there and never use its outputs as issue evidence.

## Task 3: Certify a second fresh derivative

**Files:** Modify `README.md`; exclusively create `evidence/application.json`.

- [ ] **Step 1: Update operating documentation.** Record the exact commits/trees and fresh-root commands. State: first certification always uses `build-product.mjs`; resume is allowed only after an unchanged failed attempt in the new 0.16.2 certifying root. Any patch, contract, source, toolchain, or input change requires another absent root. The 0.15.7 root is forbidden.
- [ ] **Step 2: Prove outputs absent.** Require the certifying root and all seven claimed evidence files to be absent. If one exists, stop; do not delete, overwrite, or reinterpret it.
- [ ] **Step 3: Clone and prove certifying source.** Repeat Task 2 Step 1 with `DUNTON_PRODUCT_ROOT=/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2`; expect mode `700`, exact commits/trees/gitlink, and clean statuses.
- [ ] **Step 4: Apply once.** From `apps/dunton`, run:

  ```bash
  node apps/browser/product/apply-product.mjs \
    --core-root "$DUNTON_PRODUCT_ROOT/helium-macos/helium-chromium" \
    --packaging-root "$DUNTON_PRODUCT_ROOT/helium-macos" \
    --baseline-ledger docs/features/helium-upstream-baseline/evidence/inherited-ledger.json \
    --output "$DUNTON_PRODUCT_ROOT/application-input.json"
  ```

  Expected: exact clean pre-overlay source proof, patch application without fuzz, unchanged inherited patch hashes, mapped assets, and one canonical application input with post-overlay hashes.
- [ ] **Step 5: Build through the authenticated official route.** Run:

  ```bash
  node apps/browser/product/build-product.mjs \
    --packaging-root "$DUNTON_PRODUCT_ROOT/helium-macos" \
    --architecture arm64 \
    --artifact-dir "$DUNTON_PRODUCT_ROOT/artifacts" \
    --application-input "$DUNTON_PRODUCT_ROOT/application-input.json" \
    --application-evidence apps/browser/product/evidence/application.json
  ```

  Expected: `/bin/bash ./build.sh arm64`, canonical mode-`600` toolchain/build state, normal GN/Ninja/package execution, exit `0`, exactly one `artifacts/Dunton.app`, and an exclusive application receipt bound to the new baseline, input bytes, toolchain, executable, and app-tree manifest.
- [ ] **Step 6: Retry only unchanged new-root work.** If Step 5 fails after authenticated preparation and no source/toolchain/input changed, run existing `resume-product-build.mjs` with the same five values. Expect checkpoint validation plus GN/Ninja/package. Any input change requires a different absent certifying root; the old 0.15.7 root is never allowed.

## Task 4: Regenerate smoke, cleanup, onboarding, and network proof

**Files:** Exclusively create the remaining six evidence files; do not modify their producers.

- [ ] **Step 1: Prove launch and cleanup.** Run `audit-product.mjs` against the new app and application receipt with run root `$DUNTON_PRODUCT_ROOT/identity-profile-audit-run-01`, its `profile` child, and canonical identity output. Expect `IDENTITY-CONTRACT PASS`, US-01 `PENDING-SIGNING`, matching new source/binary hashes, successful app launch, and both audit/profile paths absent after exit.
- [ ] **Step 2: Capture clean install.** Run `capture-clean-install.mjs` with the new app/receipts, run root `$DUNTON_PRODUCT_ROOT/network-capture-run-01`, its `profile` child, and canonical capture/network outputs. Expect five witnesses, two NetLogs, `capture_status:captured`, US-28 `PASS`, US-02 `PENDING-OPERATOR-REVIEW`, no owned process/listener, and profile cleanup.
- [ ] **Step 3: Record operator review.** After personal review of all five witness files, the operator creates the closed onboarding input from runtime-derived exact receipt/witness hashes, five literal `pass` assertions, RFC 3339 time, and non-secret reviewer id/role. Run `record-onboarding-review.mjs`; expect US-02 `PASS`. Missing review, non-pass, stale hash, unknown key, or existing output fails.
- [ ] **Step 4: Validate verdict.** Create the external compact packet bound to the new raw root and stored receipt bytes; run `node apps/browser/product/validate-evidence.mjs <absolute-packet> --output apps/browser/product/evidence/verdict.json`. Expect `BOUNDED-PASS`, US-02/US-28 satisfied, US-01 `pending-signing`, downstream `BLOCKED`, and blocker `US-01-signing-identity-pending-issue-12`; never `GO`.
- [ ] **Step 5: Run gates.** Run `cd apps/dunton && node --test apps/browser/product/test/*.test.mjs && npm run check && npm test`; expect exit `0`, no failures, and no skips. No template sync applies.
- [ ] **Step 6: Hand off to L3.commit.** Report exact touched paths, commit/tree proofs, patch checks, test totals, build result, artifact/app-tree hashes, cleanup facts, retained raw paths, and signing blocker. Do not stage or commit; `L3.commit` owns the index.

## Self-review

- The old 0.15.7 root, checkpoint, output, log, app, and evidence are never consumed.
- Both repositories bind commit and Git tree; certification starts absent and uses the existing official wrapper route.
- Patch checks prohibit three-way application, fuzz, rejects, inherited-patch rewrites, and silent fixture drift.
- Clean source, artifact, launch, teardown, profile cleanup, onboarding, network, byte binding, and final blocker each have a producing command/tool and expected outcome.
- No product behavior, UI/service decision, optional signing/update work, placeholder, broad write claim, or unclaimed repository output is introduced.
