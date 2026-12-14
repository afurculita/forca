# Qt Quick hosting probe — report

Date: 2026-11-07. Written by the probe agent (Opus); saved by the orchestrator
because subagents could not write report files.

**Verdict:** hosting and focus hand-off work. A normal QML `Popup` cannot draw
over the page. Qt Quick stays a viable reserve only if every overlay on the
page is its own window. No screenshots could be taken, so overlay verdicts
rest on window order, the view tree and hit tests.

**Substitution:** the page view is a **WKWebView**, a plain `NSView` drawn in
another process like Chromium's `RenderWidgetHostViewCocoa`. Wrapped with
`QWindow::fromWinId` and placed with QML `WindowContainer` (Qt 6.7+). Re-run
with the real Chromium view.

## Results

| # | Test | Result | Evidence (`run/results-run3-active.log` unless noted) |
|---|---|---|---|
| 1 | Hosting: page renders inside the Qt window and resizes with it | **PASS** (live; pixels not confirmed) | WKWebView is a subview of `QNSView`. Frame went 740×700 → 940×720 with the window at 1100×720. JS runs, scrolling works, typed keys reach the page. |
| 2 | Overlay: QML `Popup` (`Popup.Item`) over the page | **FAIL** | Qt Quick draws into `QNSView`'s layer; its subviews sit above. Hit test in the popup area returns `WKWebView`. Qt docs state the same limit. |
| 3a | Workaround: Qt 6.8+ `Popup.Window` | **PARTIAL** | Separate panel at window level 101, in front. Does not follow the main window: after a (+150,+80) move it stayed put (run 4). In run 3 it closed. |
| 3b | Workaround: frameless `Window` bound to the main window's position | **PASS** (programmatic moves only) | Offset (160,120) held after moves both ways. Not an AppKit child window; follows via a Qt binding. Live drag may lag. |
| 4 | Focus hand-off, page ↔ QML TextField | **PASS with two gaps** | Page "ab", QML "cd" (page unchanged), page again "abe". Tab from the QML field moves into the page. Gap 1: `forceActiveFocus()` does not move AppKit focus. Gap 2: Qt keeps the field marked focused while AppKit focus is in the page (two focus rings). Small glue code needed for both. |
| 5 | Idle 60 s | **PASS on frames; CPU flagged** | 1 frame in 60 s (0 and 2 in other runs). 0.24 s CPU per 60 s ≈ 0.41% of one core (0.29–0.30% in runs 1–2). WebKit's in-app side shares the process. Caret blink in a focused field: 93–112 frames a minute (expected). |
| – | Screenshots | **NOT TESTABLE** | No Screen Recording permission for the app; terminal captures failed or came back black. |

## Build facts

- Qt 6.12.0 (Homebrew arm64, 97 s install), macOS 27.2 (26B123), Xcode 27.2,
  Apple clang 21.0.0, CMake 4.4.5, Ninja, Release.
- Configure 10.5 s; build 13.6 s.
- Bundle as built 288 KB (links Homebrew Qt). Linked Qt frameworks about
  52 MB (QtCore 13.1, QtGui 12.1, QtQuick 9.4, QtQml 8.6, QtOpenGL 4.7,
  QtNetwork 3.0 MB). Self-contained `macdeployqt` bundle 133 MB, untrimmed.
- Memory at rest: 133 MB RSS, 60 MB physical footprint (app process only).
- Qt draws through Metal.

## Founder checks by hand

Run `open probes/qt/build/QtProbe.app --args --manual` (three toggle buttons).

1. Magenta `Popup.Item`: cut off at the page edge?
2. Yellow `Popup.Window`: over the page; does it stay behind on a drag?
3. Blue floating window: live-drag lag; does it hide on app switch?
4. Real mouse and keyboard focus, Romanian dead keys, Japanese IME in both.
5. The page `<select>` popup.
6. Page renders and resizes cleanly during a live drag.

## Files

`src/main.mm`, `src/Main.qml`, `src/page.html`, `src/CMakeLists.txt`,
`src/capture_helper.py`, `run/results-run3-active.log` (main evidence) plus
three earlier run logs, `build/QtProbe.app`, `deploy/QtProbe.app`.
