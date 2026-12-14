# Browse native evidence

This directory contains the closed macOS capture and replay harness for Issue 02. A production capture requires the exact pinned Dunton and Helium inputs, the `macos-gui` lease, and an owner-only raw parent outside the repository.

## Current capture status

Tasks 1–5 are implemented, and all 303 Browse tests pass. Terminal now passes both the Accessibility and Screen & System Audio Recording permission checks.

The `issue-02-browse-run-20260903T131500Z` display-mapping failure (`display containing browser window unavailable`) did not reproduce on 2026-09-05 with one stable display online; capture cleared window/display binding for every sample.

The `issue-02-browse-run-20260904T213047Z` attempt failed closed at `native window readiness timeout: browser activation failed`: the macOS session screen was locked (`CGSSessionScreenIsLocked` true) at the moment of activation.

The latest fresh real run, `issue-02-browse-run-20260905T110040Z`, cleared launch and reached sample 8 (`download`) before failing closed at `bound CDP download completion events unavailable; observed=none`. Root cause: the native helper's keyboard input uses `CGEvent.postToPid`, which does not reset macOS's idle timer. `pmset`/`defaults` on this host showed `displaysleep 5` (minutes) and `askForPasswordDelay 300` (seconds); the session locked mid-run, after which every later native key dispatch (`back`, `forward`, `reload`, `tab-open`, `tab-switch`, `tab-close`, `download`) silently had no effect — screenshots 2 through 8 are all identical, and the NetLog records zero requests for `/download.txt`. It published nothing, and no task-owned browser or capture process survived cleanup.

Fixed: `capture-browse.mjs` now exports `createRealWakeLock()`, which spawns `caffeinate -d -i -s -u -w <pid>` pinned to the capture process (self-releasing on exit, success or failure). `loadDefaultMacOSAdapters` passes it to the native adapter as `spawnWakeLock`, held for the life of a real capture. This does not fix an already-locked screen — a retry still requires a human to unlock the macOS session screen first; the wake lock only keeps it from re-locking mid-run afterward.

A retry with the wake lock active, `issue-02-browse-run-20260905T142812Z`, confirmed the fix: `caffeinate` (verified running by PID against the capture process, `-d -i -s -u -w <pid>`) held the session unlocked for the whole run (`ioreg` showed no `CGSSessionScreenIsLocked` before, during, or after). It still failed closed at the same symptom, `bound CDP download completion events unavailable; observed=none`, but for a different reason: the NetLog shows zero requests past the launch origin — every native key dispatch from the very first one (`address-entry`) had no visible effect this run, where the immediately preceding run's `address-entry` and `back` had worked. This is a third distinct failure signature at the same native-keyboard-dispatch layer (display mapping, then screen-lock, now an unexplained non-deterministic drop of all `CGEvent`-via-`postToPid` key-chord/insert-text delivery to Helium), which points at the delivery mechanism itself rather than at any one fixable call site. Diagnosing that needs a session with Accessibility Inspector or a real hardware-input comparison, which is out of scope for this task; not attempted further per the run budget.

Until 2026-09-08 there was no canonical raw archive, `capture.json`, or machine verdict (see the 2026-09-08 paragraph below for the first complete capture). The native-review input, native review, and final verdict do not exist yet. Issue 02 is not complete.

Root cause of the keystroke drops, found 2026-09-05 by live probing a Dunton instance with the helper: the helper posted each key-up immediately after its key-down through `CGEvent.postToPid`, and Chromium loses the key-down about a third of the time. Measured on the same browser, ten rounds per variant: 6/10 Cmd-L and 7/10 text inserts landed with no gap; 10/10 of both landed with a 20 ms gap between key-down and key-up. Window focus, screen lock, stale processes, the event source state, and event timestamps made no difference. Fixed: `native/macos-capture-helper.swift` now sleeps `keyReleaseGapMicroseconds` (20 ms) between key-down and key-up, reads the key-window state before every post (`key-state` subcommand), and returns `not-dispatched` instead of exit 0 when the target application is not frontmost at the instant of posting (the accessibility focus attributes were measured not to predict landing, so they are recorded as evidence only); `native/macos-capture.mjs` fails the step on any status other than `dispatched` instead of recording `dispatched` unconditionally. The `tap` option added during investigation was removed because the HID tap delivers keys to whatever app the human is using.

As of 2026-09-05, the Browse capture is Dunton-only: the founder dropped the `helium-reference` subject because the two-subject comparison was never asked for, and US-03 is now proven directly from Dunton's own accessibility tree, screenshots, and window/web-area geometry (see `apps/dunton/docs/features/helium-browser-foundation/decisions.md`, 2026-09-05 entry).

On 2026-09-08 the first canonical capture completed (run `issue-02-browse-run-20260908T202502Z`, the 26th real attempt) after five defects that only a full run could reach were fixed with red→green tests: (1) `finalizeGeometryAuthorities` rejected the zero-width/zero-height container groups Chromium always reports in the Accessibility tree, while `validate-browse.mjs` already accepted them (`allowZero`); (2) one per-target CDP probe timeout (`Page.enable`/`Runtime.evaluate`, 5 s) aborted the run during a web→`chrome://` renderer swap — a timed-out probe is now an unstable observation retried inside a bounded budget (`targetProbeTimeoutRetries`, default 3); (3) no run had ever contained an `AXWebArea`, because Chromium builds the renderer accessibility tree only after an assistive-technology client announces itself — the helper now sets the app-level `AXEnhancedUserInterface` flag (the one VoiceOver uses; `AXManualAccessibility` is Electron-only and unsupported by this build) and waits bounded for the web area, recording the attempt under `renderer_accessibility` in each raw snapshot; this is observer-side and leaves the subject's launch arguments, processes, and network untouched; (4) after `download`, CGWindowList's front-most layer-0 window for the PID was the 320×68 download bubble — `binding` now selects the CGWindow whose bounds equal the focused Accessibility window, the same coupling finalization enforces; (5) `screencapture -l` composited that bubble and its shadow into sample 8 (2624×1800 for a 1280×900 window at 2x) — screenshots now capture the verified window rectangle with `-R x,y,w,h`. The validator also learned Chromium's real reload semantics: the reloaded history entry's `transition_type` becomes `reload`; every other entry field stays identical.

The machine verdict from that archive is **PARTIAL**: US-03 `failed` (`allocation-regression`) because the Helium chrome draws a 3-point frame (dark border plus a 1-point line) on the left, right, and bottom of the web area — the viewport is 1274 CSS px inside the 1280-point window — and `contract.json` sets `maximumAllocationRegressionCssPixels` to 0; US-04 and US-05 are `partial` for their expected deferred legs. The founder accepted the scoped inherited Helium 0.16.2 frame on 2026-09-11, with zero additional agent-reserved pixels (feature `decisions.md`, Q8). Issue 02 must version the measurement contract/validator, permanently preserve this capture and its original failed verdict, and bind a separate revalidation result. Existing capture reuse requires sufficient measurements and matching evidence identities; otherwise recapture is required. One transient remains unexplained: in 2 of ~26 launches the page-level DevTools socket answered nothing for >20 s while the page itself had loaded (NetLog shows the fixture and favicon).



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
```

If the exact input is unavailable, leave US-03 `not-provable`.

## Capture

A retry requires the key-release gap fix above and its focused regression tests to pass, plus:

- both Terminal permissions to remain enabled;
- the pinned 0.16.2 input above to remain available and unchanged;
- a fresh harness claim covering this directory and the `macos-gui` resource;
- a new owner-only external parent with mode `0700`, while the `--raw-parent` child itself remains absent;
- no task-owned Dunton, fixture, or capture process from an earlier attempt.

From the workspace root, acquire a new claim through the `/work` harness. Then create only the external container and run the capture with a never-created child. Keep the container under `~/Developer/dunton-helium-foundation/`: a `mktemp -d /tmp/...` parent resolves through a symlink and the capture rejects it. The host must stay untouched for about three minutes — any app or Space switch fails the run closed at the next pre-step window check.

```bash
issue02_attempt_root="$HOME/Developer/dunton-helium-foundation/issue-02-browse-run-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir "$issue02_attempt_root"
chmod 0700 "$issue02_attempt_root"

bun apps/dunton/apps/browser/presentation/browse/capture-browse.mjs \
  --dunton-app '/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-final-ui-20260902T145000Z/artifacts/Dunton.app' \
  --dunton-application-evidence '/Users/afurculita/Developer/dunton-helium-foundation/issue-01-helium-0.16.2-final-ui-20260902T145000Z/application.json' \
  --raw-parent "$issue02_attempt_root/raw" \
  --capture-evidence '/Users/afurculita/Developer/workspace/apps/dunton/apps/browser/presentation/browse/evidence/capture.json'
```

The capture publishes only after the Dunton run finishes, all owned PIDs and listeners exit, the raw archive verifies, and the bundle trees remain unchanged. Cleanup signals only freshly revalidated owned PIDs; never signal a process group or a foreign browser.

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
