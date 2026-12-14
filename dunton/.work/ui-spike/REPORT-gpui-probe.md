# GPUI hosting probe: can a GPUI window host Chromium's live page?

Date: 2026-11-12. Code and evidence: `.work/ui-spike/gpui-probe/`.
Run by a Claude subagent. Key screenshots and numbers re-checked by Claude.

## Verdict

**Yes.** A GPUI window hosts CEF 156's live page view (Alloy style) on
both routes. The page renders, stays live and resizes with the window.
A GPUI popup shows above the page, and clicks on the popup go to GPUI.

Keyboard focus does **not** work out of the box. Two small fixes make it
work, and both were tested:

1. When GPUI gets a mouse-down in its own UI, call
   `makeFirstResponder(GPUIView)`.
2. When CEF reports `OnGotFocus` (the page took focus), blur GPUI's
   focused element.

Route 1, GPUI Fast composition, is the better route. Its popup is a normal
GPUI `deferred` draw in the same window. In route 2, any GPUI draw over the
page is hidden under it, so overlapping UI needs a separate window.

## Results

| Check | Route 1: composition | Evidence | Route 2: child view | Evidence |
| --- | --- | --- | --- | --- |
| 1. Live page | PASS: 1,800 frames in 15 s | `evidence/frames-composition-anim.json` | PASS: 1,800 | `evidence/frames-child-anim.json` |
| 2. Focus, no fix | FAIL. GPUI shows focus, but AppKit focus stays on Chromium's page view, so "gp2" went into the page | `r1-nofix.events.txt`, `r1-c-gpui-typed-screen.png` | FAIL, same | `r2-nofix.events.txt`, `r2-b-gpui-typed-*.png` |
| 2. Focus, fixes 1 and 2 | PASS. Page, then GPUI, then page again; GPUI blurs when the page takes focus | `r1-fix.events.txt`, `r1fix-a/b-*.png` | PASS | `r2-fix.events.txt`, `r2fix-a/b-*.png` |
| 3. Popup above the page | PASS. The click hit GPUI's overlay, GPUI picked "Bookmarks", and the page's click count did not change | `r1-d-menu-open-w1.png`, `r1-e-menu-picked-*.png` | Menu drawn in the window: FAIL, hidden under the page. Separate popup window: PASS, the click went to the popup and the page did not see it | `r2-c-inline-menu-w1.png`, `r2-d-popup-window-*.png`, `r2-nofix.events.txt` |
| 4. Resize to 800×600 and 1300×900 | PASS | `r1-f-small-*.png`, `r1-g-big-*.png` | PASS | `r2-f-small-*.png`, `r2-g-big-*.png` |
| 5. At rest on about:blank | 0 frames, 22 display wakeups in 60 s | `frames-composition-blank.json`, `measure-composition-blank.json` | 0 frames, 0 wakeups | `frames-child-blank.json`, `measure-child-blank.json` |
| 6. Edit loop | median 1.43 s (one binary serves both routes) | `evidence/edit-loop.txt` | same | same |

In each screenshot set, `-w1.png` is the main window. `-w0.png` is an
unidentified invisible 500×500 window owned by the probe; it is blank.

## Numbers at rest

Release build, 60 s settle, 300 s window, one run each.

| | Route 1 | Route 1, pump at most once a second | Route 2 | CEF Alloy alone (open items, section 2) |
| --- | --- | --- | --- | --- |
| Processes | 6 | 6 | 6 | 6 |
| Memory, sum of RSS | 458 MB | 476 MB | 464 MB | 449 MB |
| CPU, all processes | 0.88% | 0.84% | 0.96% | 0.86% |
| Main process CPU | 0.71% | 0.72% | 0.82% | 0.72% |

- The main process holds both GPUI and CEF's browser code. Hosting CEF in
  GPUI adds almost nothing over CEF alone.
- Slowing CEF's message timer from 30 times a second to once a second
  changed nothing. The CPU at rest is CEF's own.
- `frames.py` counts only Chromium's frames, not GPUI's.

## Edit loop

A one-line change to the top bar's label, then `cargo build` (debug):

- Runs: 3.20 s, 1.43 s, 1.19 s. Median 1.43 s.
- Copying into the app bundle adds 0.1 s.
- Relaunching the app is not included.
- First full build from clean: 116 s debug, 157 s release.

For comparison: the AppKit shell took 2–4 s, and Chromium Views took 41–60 s
per code file and 130 s per header.

## How it was built

- `native/probe_cef.mm`: Objective-C++ built with the `cc` crate and linked
  with `libcef_dll_wrapper.a`. A small C interface: start CEF with argv,
  create the browser as a child of a given NSView, focus hooks, shutdown.
- `src/main.rs`: gpui-kit 0.9.1 with the `gpui-fast` and `component`
  features.
  - Route 1: the CEF view lives inside
    `enable_window_composition()?.create_native_surface()?`. The surface's
    bounds are set when the page area lays out.
  - Route 2: the CEF view lives in a container NSView inside the GPUI view.
    The popup is a GPUI `WindowKind::PopUp` window, made a child window of
    the main window.
- `browser_subprocess_path` points at the cefsimple helper app. It worked
  as is.
- The app passes argv to CEF. `--user-data-dir` becomes `root_cache_path`;
  without it, a fresh temp folder is used.

## Problems hit (all fixed)

- `objc_getProtocol` returned nil until the code named the protocol directly
  with `@protocol(...)`.
- A `cache_path` under `/tmp` did not count as inside a `root_cache_path`
  under `/private/tmp`. Fixed with `realpath`.
- macOS would not let any app come to the front while the founder was
  typing. So the input came from an in-app driver that builds real
  NSEvents and sends them through `[NSApp sendEvent:]`. Each scripted click
  makes the app active first; some runs retried until it was.
- When the app lost focus in the middle of a run, clicks on the page were
  dropped. Those runs were thrown away and run again.

## Spike-only workarounds

1. GPUI's own app class, `GPUIApplication`, gets `isHandlingSendEvent`,
   `setHandlingSendEvent:` and a `sendEvent:` override added at runtime. A
   real product must own that class or add a hook to GPUI.
2. The cefsimple helper apps are reused.
3. The message pump is copied from CEF's sample app, cefclient.
4. Focus fix 1 fires only on a mouse-down in the top bar.
5. The in-app input driver.
6. `orderFrontRegardless` brings the window to the front for screenshots.
7. A single global browser.

## Not tested

- Real keyboard and mouse input from macOS, and typing in languages such
  as Japanese or Chinese.
- Whether the route-2 popup window follows when the main window moves.
- Scrolling, dragging, right-click, DevTools, several tabs, moving to
  another screen or scale.
- CEF's Chrome style. Only Alloy was tested.
- Stock gpui 0.2.2. Route 2 ran on GPUI Fast with composition turned off.
- Relaunch time in the edit loop.
- What causes route 1's 22 display wakeups.
- VoiceOver.
- What the invisible 500×500 window is.

## Accessibility and real input (part 1)

Date: 2026-11-12. Route 1 (GPUI Fast composition), both focus fixes on.
Checked from outside the app through the macOS accessibility API
(AXUIElement), the same API VoiceOver uses. pyobjc is not installed, so a
small Swift tool does it: `gpui-probe/scripts/probetool` (source
`scripts/probetool.swift`). This terminal already had Accessibility
permission. No Accessibility or Screen Recording prompt appeared.
Evidence: `gpui-probe/evidence/a11y/`.

### Verdict for part 1

- **GPUI's own UI: partly passes.** GPUI Fast exposes its elements, but
  only the ones the app gives an id and a role. Buttons press. Moving focus
  through accessibility does not work in this window.
- **The Chromium page: fails.** VoiceOver cannot reach the page by walking
  the window or by pointing at it. The page's tree exists only when Chromium
  is forced to build it, and even then the window does not list it.

### What GPUI implements

- Stock gpui 0.2.2 has no accessibility code at all.
- GPUI Fast 0.1.14 has AccessKit built in (accesskit 0.24, accesskit_macos
  0.26). It hooks the window's view and answers VoiceOver from its own tree.
- A GPUI element appears only if it has an id and a role. gpui-component's
  `Button` and `Input` set both. A plain string has no id, so it is
  invisible. `text!()` gives it an id and the role Label.
- `on_click` adds the press action. Setting focus and blur are handled.
- The likely cause of the page problem: AccessKit replaces the view's
  `accessibilityChildren` with its own nodes only
  (`accesskit_macos/src/subclass.rs`). Chromium's view sits under GPUI's
  view, so it drops out. Fixing that needs a change in GPUI or AccessKit. I
  did not check whether AccessKit can hold a native child view.

### What the accessibility tree showed

"As built" is the probe code from the first probe. "With roles" is after a
small change in `src/main.rs`: `.role(Role::Menu)` and `.role(Role::MenuItem)`
on the popup, and `text!()` for the labels. Part 2 uses the "with roles" build.

| Element | Seen as built | Seen with roles | Role | Actions tried, result |
| --- | --- | --- | --- | --- |
| Top-bar label "Dunton GPUI probe" | No | Yes | AXStaticText, value is the text | none |
| GPUI text field | Yes | Yes | AXTextField, title and placeholder "GPUI text field", focusable | Set AXFocused: the call returns success, but focus does not stay. Tries 1 and 2 (app not in front): nothing happened. Try 3 (app in front): GPUI logged `focus` and then `blur` at once. The app's focused element stayed on the page. **FAIL** |
| Menu button | Yes | Yes | AXButton "Menu" | AXPress opened the menu (log `GPUI_MENU open=true`, `a11y-menu-open.png`). **PASS** |
| Inline menu button | Yes | Yes | AXButton "Inline menu" | not tried |
| "picked: none" label | No | Yes | AXStaticText | none |
| Popup menu items (menu open) | No | Yes | AXMenu holding 4 AXMenuItem, e.g. "GPUI menu: Bookmarks" | AXPress on "Bookmarks" returns success but does nothing, because the item has no click action (it uses mouse-down). It needs `on_click`. **FAIL as built** |
| Page web area (AXWebArea) | No | No | — | A hit test on the page returns GPUI's group |
| Page `<input>` | No | No | — | — |
| Page text | No | No | — | — |
| Page, with `--force-renderer-accessibility` | Only as the app's focused element | same | AXWebArea "probe page" holding AXStaticText "Page input:", AXTextField (placeholder "type here (page)", AXPress), the status line, the click target | Its parent chain says scroll area, then window. But the window's child list does not include it, and a hit test still returns GPUI's group. VoiceOver cannot walk to it. **FAIL** |

Order of the window's children: GPUI's group first (label, field, Menu,
Inline menu, picked, in screen order), then the title-bar buttons. The page
is missing, so "top bar, then page" is not met.

Other things seen:

- Without the force flag, Chromium never builds its page tree. Setting
  `AXEnhancedUserInterface` on the app returns "not implemented", and
  `AXManualAccessibility` cannot be set. In Chrome, its own application class
  handles these. Here the class is GPUI's, so nothing turns the tree on.
  Live VoiceOver in part 2 will show whether VoiceOver turns it on another way.
- **A permission prompt appeared:** a keychain password dialog, "GPUIProbe
  wants to use your confidential information stored in … To allow this, enter
  the login keychain password." It came from CEF at 11:14:01, right after a
  probe launch. I did not answer it, and it is still open. Part 2 passes
  Chromium's `--use-mock-keychain` flag to avoid it (the flag is in the CEF
  binary, but I have not tried it live). Part 2 also stops at the start if a
  password dialog is open.

### What part 2 will do

Command (run it with nobody at the keyboard; answer or close the keychain
dialog first):

```
~/Developer/dunton/.work/ui-spike/gpui-probe/scripts/live-input.sh
```

It should take about 3 to 4 minutes. A watchdog stops it at 9.5 minutes.
It saves evidence to `gpui-probe/evidence/live-<time>/` (`live.log`,
`probe.log`, screenshots).

1. Launches the probe and brings it to the front.
2. Real clicks and key presses through the window server (CGEventPost with
   real key codes): page "abc", GPUI field "xyz", page "123". After each step
   it logs the page's key events, GPUI's input events, and the GPUI field's
   value, and takes screenshots.
3. Japanese. The Kotoeri Romaji input method is off on this Mac, so it turns
   it on, picks Hiragana, and types "nihongo", space, return: first in the
   GPUI field, then in the page. It takes screenshots while composing, after
   space, and after return. Then it picks ABC again.
4. VoiceOver. "Allow VoiceOver to be controlled with AppleScript" is off, so
   the script reads VoiceOver's caption panel through the accessibility API
   and takes screenshots. It presses VO+Right 10 times, then VO+Shift+Down
   once and VO+Right 3 more times. Then it does the same again with the page
   started with `--force-renderer-accessibility`. If VoiceOver shows its
   first-run welcome dialog, the script presses the dialog's own button. That
   may save a VoiceOver setting.
5. On exit, even after a failure, Ctrl+C or the watchdog, a trap undoes
   everything. It turns VoiceOver off, quits the probe (only the PIDs it
   started), selects the original input source (ABC), turns off any input
   source it turned on, and compares the input-source list and the HIToolbox
   settings with the copy it saved at the start.

Tested now, without touching the keyboard: syntax, a full dry run
(`--dry-run` prints every action and changes nothing), the trap on a TERM
signal in the middle of a dry run, the input-source restore logic on a
simulated list (it would turn off exactly
`com.apple.inputmethod.Kotoeri.RomajiTyping`), and the click positions from
a real launch (GPUI field 479,144; page input 467,210).

## Real input, Japanese typing and live VoiceOver (part 2)

Run 2026-11-12 11:31 with `gpui-probe/scripts/live-input.sh` (473 s), route 1
with both focus fixes on. Real mouse and keyboard events through the macOS
window server. Evidence: `gpui-probe/evidence/live-20261112-113133/`
(`live.log`, `*-win.png`). The full-screen shots (`*-d1.png`, `*-d2.png`)
show the founder's other apps and are git-ignored.

| Check | Result | Evidence |
| --- | --- | --- |
| Real clicks and keys: page "abc", GPUI field "xyz", page "123" | **PASS.** Each word landed in the right box. Focus moved both ways. | `live.log` steps 02–04, `04-page-123-win.png` |
| Japanese typing on the Chromium page | **PASS.** Composing showed (に, にほ, にほん), space converted to 日本語, return committed it. | `live.log` step 05-ja-page |
| Japanese typing in the GPUI text field | **FAIL.** The field got the raw letters "nihongo". No composing text, no conversion. Cause not found. Zed's editor supports Japanese input, so the gap may be in the gpui-component text field or in the probe's `sendEvent:` patch. | `05-ja-gpui-b-composing-nihongo-win.png`, `live.log` |
| Live VoiceOver | **NO DATA.** VoiceOver's first-run Quick Start tutorial took the screen, so VO+Right moved through its panels. In the second run another app (Crest) came to the front, and VoiceOver read that page. | `06-vo-stock-03-d1.png`, `07-vo-forced-05-d1.png` (git-ignored) |
| Everything put back | PASS. VoiceOver off, input source back to ABC, the Japanese input method disabled again. The VoiceOver Quick Start window stayed open; Claude closed it afterwards. `AppleInputSourceHistory` in `com.apple.HIToolbox` now also lists Japanese (history only, not enabled). | `hitoolbox.diff`, `tis-after.txt` |

What this means:

- Real input and focus work, with the two focus fixes.
- Japanese typing in GPUI UI fails in this probe. It is a hard gate for
  Dunton's own text fields, such as the address bar and the command box.
- VoiceOver still has only part 1's data: GPUI's own controls partly show,
  and the hosted Chromium page is missing from the window's tree. A valid
  live run needs the Quick Start tutorial finished once, and no other app
  coming to the front.
