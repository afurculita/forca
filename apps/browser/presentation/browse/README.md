# Browse native evidence

This directory contains the closed macOS capture and replay harness for Issue 02. A production capture requires the exact pinned Dunton and Helium inputs, the `macos-gui` lease, and an owner-only raw parent outside the repository.

## Current capture status

Tasks 1–5 are implemented, and all 303 Browse tests pass. Terminal now passes both the Accessibility and Screen & System Audio Recording permission checks.

The latest fresh real run, `issue-02-browse-run-20260903T131500Z`, failed closed at `display containing browser window unavailable`. It published nothing, and no task-owned browser or capture process survived cleanup.

There is currently no canonical raw archive, `capture.json`, machine verdict, native-review input, native review, or final verdict. Issue 02 is not complete.

## Implemented capture safeguards

The harness now provides:

- macOS process identity bound to PID, executable, start time, process group, and session ID (SID), with an isolated root session;
- authoritative Accessibility traversal through `AXChildren`, with visibility taken from `AXHidden` or `AXVisible` and a bounded-window geometry fallback when neither attribute exists;
- repeated CDP target observations that require exactly one visible active page to remain stable before capture;
- browser-level download events collected from the same persistent Browser CDP socket used to enable download behavior;
- process identity, app activation, frontmost-window ownership, and exact window/display readiness checks before launch completion and before every native input step.

These safeguards fail closed. They do not turn the failed 2026-09-03 attempt into evidence.

## Exact inputs

```text
Dunton app: /Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-final-ui-20260902T145000Z/artifacts/Dunton.app
Dunton application receipt: /Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-final-ui-20260902T145000Z/application.json
Helium app: /Users/afurculita/Developer/dunton-helium-evidence/helium-upstream-baseline-20260829/candidate-0.16.2-e03ee6d-attempt-14/run-01/artifacts/Helium.app
Helium evidence: /Users/afurculita/Developer/dunton-helium-evidence/helium-upstream-baseline-20260829/attempt-14-direct-smoke-followup-20260830T200419259Z/evidence.json
```

Never replace the pinned Helium 0.16.2 artifact with another version. If any exact input is unavailable, leave US-03 `not-provable`.

## Capture

Do not retry until the CGWindow-to-display mapping failure is fixed and its focused regression tests pass. A retry also requires:

- both Terminal permissions to remain enabled;
- both pinned 0.16.2 inputs above to remain available and unchanged;
- a fresh harness claim covering this directory and the `macos-gui` resource;
- a new owner-only external parent with mode `0700`, while the `--raw-parent` child itself remains absent;
- no task-owned Dunton, Helium, fixture, or capture process from an earlier attempt.

From the workspace root, acquire a new claim through the `/work` harness. Then create only the external container and run the capture with a never-created child:

```bash
issue02_attempt_root="$(mktemp -d /tmp/issue-02-browse-run-XXXXXXXX)"
chmod 0700 "$issue02_attempt_root"

bun apps/dunton/apps/browser/presentation/browse/capture-browse.mjs \
  --dunton-app '/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-final-ui-20260902T145000Z/artifacts/Dunton.app' \
  --dunton-application-evidence '/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-final-ui-20260902T145000Z/application.json' \
  --helium-app '/Users/afurculita/Developer/dunton-helium-evidence/helium-upstream-baseline-20260829/candidate-0.16.2-e03ee6d-attempt-14/run-01/artifacts/Helium.app' \
  --helium-evidence '/Users/afurculita/Developer/dunton-helium-evidence/helium-upstream-baseline-20260829/attempt-14-direct-smoke-followup-20260830T200419259Z/evidence.json' \
  --raw-parent "$issue02_attempt_root/raw" \
  --capture-evidence '/Users/afurculita/Developer/workspace/apps/dunton/apps/browser/presentation/browse/evidence/capture.json'
```

The capture publishes only after both app runs finish, all owned PIDs and listeners exit, the raw archive verifies, and the bundle trees remain unchanged. Cleanup signals only freshly revalidated owned PIDs; never signal a process group or a foreign browser.

## Replay and verdict

From `apps/dunton`:

```bash
bun apps/browser/presentation/browse/validate-browse.mjs \
  --capture-evidence apps/browser/presentation/browse/evidence/capture.json \
  --contract apps/browser/presentation/browse/contract.json \
  --repository-root "$(cd ../.. && pwd)" \
  --verdict-output apps/browser/presentation/browse/evidence/machine-verdict.json
```

The content-addressed archive is `evidence/raw/<archive-sha256>.tar`. Replay verifies its digest, safe USTAR structure, manifest, journals, screenshots, Accessibility trees, process/network/IPC observations, and capture bindings before deriving the machine verdict.

Canonical schemas are:

- `dunton-browser-browse-capture/v1`
- `dunton-browser-browse-raw-manifest/v1`
- `dunton-browser-browse-host/v1`
- `dunton-browser-native-action/v1`
- `dunton-browser-geometry/v1`
- `dunton-browser-accessibility/v1`
- `dunton-browser-process-sample/v1`
- `dunton-browser-ipc-observation/v1`
- `dunton-browser-network-observation/v1`
- `dunton-browser-authority-observation/v1`
- `dunton-browser-account-gate-observation/v1`
- `dunton-browser-browse-machine-verdict/v1`

Do not create `native-review-input.json`, `native-review.json`, or `verdict.json` without a new exact human statement bound to the published capture and machine-verdict digests. None of those files exists canonically today.

## Verification and cleanup

```bash
cd apps/dunton/apps/browser/presentation/browse
bun test test/*.test.mjs
bun run build-native.mjs
for file in *.mjs native/*.mjs test/*.test.mjs; do node --check "$file"; done

cd /Users/afurculita/Developer/workspace/apps/dunton
bun run check
bun run test
```

After verification, confirm that no exact task-owned Dunton, Helium, fixture, or capture process survives. Preserve a successful content-addressed archive and its canonical receipts; failed external parents may be moved intact to Trash. Release the new exact lease only after all GUI work and repository writes finish.

## Deferred owners

- US-03 is `not-provable`: it still needs a successful comparative capture, a passing machine verdict, and a human judgment bound to their digests.
- US-04 is `not-provable`: Runtime, Agent Gateway, browser lease-store, and account-gate owners must provide authoritative absence observers; capture alone cannot supply that authority.
- US-05 is partial: Issue 03 owns Assist and Workbench presentation coverage. This harness covers Browse controls only.
