# GPUI hosting probe — report

Date: 2026-11-07. Written by the probe agent (Opus); saved by the orchestrator
because subagents could not write report files.

**Verdict:** hosting works. A GPUI popup cannot be drawn over the page: it
must be a separate child window, and that works. Focus does not hand back
from the page to GPUI out of the box (one-line fix found). Idle CPU was above
the 0.1% gate in the one clean run with the window visible, cause not found.

**Substitution:** our Chromium build was not ready, so the page view is a
**WKWebView**, not Chromium's `RenderWidgetHostViewCocoa`. Both are plain
AppKit views drawn by another process. Re-check every result on Helium.

## Results

| # | Test | Result | Evidence |
|---|---|---|---|
| 1 | Hosting: the page renders in the GPUI window and resizes with it | **PASS** | `shots/01`, `shots/02`. Page frame went from 740×700 to 1040×850, exactly the content width minus the 260 px sidebar. |
| 2 | A GPUI overlay is visible on top of the page | **FAIL** (expected) | The magenta GPUI box is cut off at the page edge. A hit test at that point returns `WKWebView`. |
| 3 | Workaround: GPUI popup as a borderless child window that follows window moves | **PASS** (moved in code only) | `shots/04`: blue GPUI popup over the page. Window moved by (−120, −80); popup moved by exactly the same (`shots/05`). The popup never took key focus. |
| 4a | Click the GPUI field and type | **PASS** | GPUI got "abc"; first responder `GPUIView`. |
| 4b | Click the page input and type | **PASS** | First responder `WKWebView`; page shows `active=q val=xyz hasFocus=true`. |
| 4c | Click back into the GPUI field and type | **FAIL** | GPUI thinks its field has focus, but AppKit focus stayed on the web view, so "d" went into the page. Seen in two runs. |
| 4d | 4c with a fix: GPUI mouse-down calls `makeFirstResponder(GPUIView)` | **PASS** | "e" reached GPUI; the page lost focus. |
| 4e | GPUI notices when the page takes focus | **FAIL** | GPUI kept its field focused at every step: two focus rings. Needs a second fix (watch the window's first responder and blur GPUI). Not built. |
| 5a | Idle: does GPUI draw frames? | **PASS** | 0 renders, 0 paints over 60–85 s. |
| 5b | Idle: process CPU | **FAIL against 0.1%**, one clean run, noisy | Window visible: 0.82 s CPU in 60 s ≈ 1.4% of one core, with 0 GPUI frames. Screen locked: ≈ 0%. Cause not found: GPUI's `CVDisplayLink` or WebKit work inside the app process. |

## Build facts

- M2 Max, macOS 27.2 (26B123), Rust 1.99.1 (Homebrew).
- `gpui 0.2.2` (feature `runtime_shaders`), `objc2 0.6.5`, `objc2-app-kit 0.3.2`,
  `objc2-foundation 0.3.2`, `objc2-web-kit 0.3.2`, `raw-window-handle 0.6.2`.
  GPUI also pulls `cocoa 0.25/0.26` and `metal 0.29`. 720 packages in `Cargo.lock`.
- `runtime_shaders` was needed because the Metal Toolchain was missing at the
  time (since installed).
- Cold release build: 141 s wall, 549 s user CPU. Binary 5.8 MB (4.5 MB stripped).
- Memory at rest: 107–113 MB for the app process only (WebKit helpers not counted).
- GPUI 0.2.2 has no child-window API; the popup window is attached with objc2 calls.
- Input was synthetic (`NSWindow.sendEvent`), not real hardware.

## Founder checks by hand

1. Real mouse: page input → GPUI field → type. Confirm 4c and the fix.
2. Input methods in both: Romanian diacritics, dead keys, Japanese.
3. The page `<select>` popup.
4. Drag the window, second display, fullscreen: the popup should follow.
5. Five minutes untouched; `ps -o time= -p PID` before and after; `sample PID 10`.
6. Tab and Shift-Tab between GPUI and the page (not built).
7. VoiceOver (not tested).

## Files

`src/main.rs`, `Cargo.toml`, `Cargo.lock`, `page.html`, `run.sh`, `wb.js`,
`GpuiProbe.app/Contents/Info.plist`, `shots/01–06`, `logs/run6-final.log`
(main evidence), `logs/run3-active.log`, `logs/run7-*`. Run with
`cargo build --release && ./run.sh 60` (takes focus for about two minutes).

Caveat: the Mac was in use and the screen locked twice; focus verdicts use
only steps where the app was active.
