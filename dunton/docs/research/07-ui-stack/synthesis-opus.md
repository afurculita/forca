# Round 07 synthesis (Opus recommender): the UI and platform stack

Date: 2026-11-07. Author: Opus recommender, blind to the other synthesis.
Inputs: the shared brief and all five lane reports (`lanes/ai-browsers.md`,
`browser-stacks.md`, `toolkits.md`, `engine-platform.md`, `astra-blind.md`).
None was missing. I re-checked every load-bearing claim that only one lane
made, or that two lanes disagreed on (see "Claims I re-checked" at the end).

Legend: **[V]** = I or a lane read the primary source or inspected the app.
**[U]** = secondary source or judgment. Every score is a judgment, not a
benchmark.

## The answer in five lines

1. **Mac: AppKit for Dunton's own surfaces, inside the Helium window.** The
   Helium fork keeps the process, the run loop and Chromium's own prompts.
   Dunton's sidebar, command box, Project Home, Threads and moments are
   AppKit views in a separately built Swift framework, joined to the fork by a
   small C interface (Crest's shape).
2. **Windows and Linux: Chromium Views**, the toolkit Chrome, Edge and Brave
   already use there. Build them when those platforms come, not now.
3. **iOS: a separate Swift app (UIKit plus some SwiftUI) on WKWebView.** It
   shares Swift view models and design tokens with the Mac shell.
4. **Logic stays in the shared JS packages and the Runtime.** Shells only draw
   and send typed protocol commands. Swift and C++ types are generated from
   the protocol, never written by hand.
5. **No custom GPU toolkit.** AppKit and Views are already drawn and
   composited on the GPU. Rune and GPUI fail native feel, and Rune fails the
   screen reader gate.

Why this beats "Views everywhere" (the other strong option): on the Mac, which
ships first, AppKit wins native feel (real Mac text fields, menus, Liquid
Glass, Writing Tools) and wins agent speed (a Swift framework rebuilds in
seconds; a Chromium change rebuilds and relinks a 250 MB framework). It costs
a second desktop front end later. The spike measures that trade directly.

## 1. Recommended stack per surface

| Surface | Pick | Why (one or two lines) |
| --- | --- | --- |
| **Mac shell** | **AppKit surfaces hosted in Helium's own Mac window.** Swift framework built outside the Chromium build, linked through a `dunton/` C interface (dispatch, query, drain, view handles). Chromium keeps `main`, the browser window, permission prompts, autofill, extension popups and select popups. | Fastest Mac toolkit (Dia left SwiftUI for AppKit for speed [V]); native text, menus, glass and VoiceOver; no extra process. Hosting Chromium's page `NSView` in AppKit ships today in Crest and Dia [V]. |
| **Windows shell** | **Chromium Views** (Aura), Dunton surfaces written as Views in `dunton/`. | Windows users read Chrome and Edge as native browsers, and both are Views [V]. WinUI 3 is heavier than UWP by Microsoft's own words and cannot host an HWND cleanly [V]. |
| **Linux shell** | **Chromium Views**, same code as Windows. | GTK 4 cannot host a foreign native view [U]; Views already does Wayland, X11 and ATK [V]. |
| **iOS app** | **Swift: UIKit for the browser frame and long lists, SwiftUI for forms; WKWebView for pages.** | Every iOS browser uses WebKit [V]; Chrome iOS uses UIKit with small SwiftUI parts [V]. Swift view models and tokens are shared with the Mac. |
| **Chrome extension** | **Keep the current MV3 web UI** (`packages/ui`, plain ES modules). | Chrome offers no other way in. It validates the product, it is not the speed bar (ADR-0038 § 3). |
| **Shared logic** | **Keep `protocol`, `domain`, `runtime-core` in JS.** Desktop: the Runtime process. iOS: JavaScriptCore in the app, Node-only parts behind host adapters. Generate Swift and C++ types from the protocol schema. | Only about 4,300 lines exist today [V, engine lane], and the protocol is already message-shaped. One source of every type; no rewrite tied to the UI choice. |
| **Computer use** | **C++ `dunton/agent` module in the browser process.** Read with `WebContents::RequestAXTreeSnapshot`; act with an in-process CDP client (`DevToolsAgentHost::AttachClient`, no port). Built as a separately loaded library. | Crest ships exactly this in-process CDP client [V, re-checked]. Dia ships the same shape as typed accessibility nodes plus input calls [V]. A separate library is the only honest reading of "AI off means gone". |
| **DRM, Mac** | **In-app WKWebView pane for protected video, chosen per site before navigation. Apply for Widevine VMP now.** Safari handoff stays as the last fallback. | Crest does the WebKit pane with public API and no special entitlement [V]. Aside, a small startup, ships a Widevine VMP signature [V], so the licence is reachable. |
| **DRM, Windows** | **Widevine VMP if granted; else a WebView2 pane** (Widevine works in WebView2 out of the box [V]). PlayReady in a custom Chromium is a spike only. | Chromium enables PlayReady only on Chrome-branded Windows builds [U]. |
| **DRM, Linux** | **Widevine VMP if granted; else hand off to an installed browser.** ChromeOS CDM spoof stays a founder call. | The spoof is a ToS grey area (research 2026-08-30). |
| **DRM, iOS** | **WebKit and FairPlay**, tested per service. | It is the engine anyway. |

### Native feel and the GPU requirement, said plainly

The founder asked for a GPU UI. AppKit views are layers that WindowServer
composites on the GPU, and moments can draw in a `CAMetalLayer` when needed.
Views paints with Skia into Chromium's GPU compositor [V]. Both are GPU UIs.
A custom GPU toolkit adds a **second** GPU context and text stack beside
Chromium's, and loses native text, menus and materials. Here native feel and
GPU do not conflict, as long as "GPU UI" means "drawn and composited on the
GPU", not "our own renderer".

## 2. Complete stacks compared

### Criteria and weights

Performance first, native feel second, as the founder set them.

| Code | Criterion | Weight |
| --- | --- | ---: |
| S | Golden-rule speed and memory (idle, first frame, input latency, < 60 MB, no extra renderer) | 22 |
| N | Native feel (controls, menus, text, scrolling, shortcuts, windows, system materials) | 15 |
| G | GPU UI | 3 |
| X | Cross-OS reach, including iOS | 8 |
| A | Accessibility and input methods | 10 |
| H | Hosting the real Helium page (focus, IME, scroll, popups over it) | 12 |
| T | Agent buildability: edit-build-run loop, training data, headless tests | 12 |
| M | Maturity and vendor risk | 7 |
| D | Design fidelity (Liquid Glass, moments) | 5 |
| C | Cost for one founder plus agents | 6 |
| | **Total** | **100** |

G is low on purpose: every candidate is GPU-composited, so it barely
separates them.

### Matrix (scores 1 to 5; total is the weighted average out of 5)

| # | Stack | S | N | G | X | A | H | T | M | D | C | **Total** | Hard gate |
| --- | --- | -: | -: | -: | -: | -: | -: | -: | -: | -: | -: | -: | --- |
| 2 | **AppKit Mac (in Helium window) + Views Win/Linux + Swift iOS** | 5 | 5 | 5 | 4 | 5 | 4 | 4 | 5 | 5 | 3 | **4.56** | passes on paper |
| 1b | Views all desktops + AppKit glass bridge on Mac + Swift iOS | 5 | 4 | 5 | 4 | 5 | 5 | 2 | 5 | 4 | 4 | **4.30** | passes |
| 1 | Views all desktops, plain + Swift iOS | 5 | 3 | 5 | 4 | 5 | 5 | 2 | 5 | 4 | 4 | **4.15** | passes |
| 10 | OWL-style: Chromium out of process + AppKit Mac client | 4 | 5 | 5 | 2 | 4 | 3 | 4 | 3 | 5 | 1 | **3.70** | adds a process |
| 3 | AppKit Mac + WinUI 3 Windows + GTK 4 Linux + Swift iOS | 4 | 5 | 5 | 4 | 4 | 2 | 3 | 4 | 5 | 1 | **3.69** | GTK hosting unproven |
| 4 | React Native macOS/Windows/iOS + Views Linux (Ardia path) | 3 | 4 | 5 | 5 | 4 | 4 | 4 | 2 | 4 | 3 | **3.69** | resident JS VM vs idle budget |
| 9 | Web UI in Chromium, like Vivaldi + Swift iOS | 2 | 2 | 4 | 4 | 5 | 5 | 5 | 5 | 3 | 5 | **3.68** | **fails**: renderer per surface |
| 12 | Swift everywhere: AppKit Mac + Swift on WinUI (Arc path) + Swift iOS | 4 | 5 | 5 | 4 | 4 | 3 | 3 | 2 | 5 | 1 | **3.67** | needs a toolchain team |
| 8 | Qt Quick all desktops + iOS | 3 | 2 | 5 | 5 | 4 | 2 | 3 | 4 | 4 | 2 | **3.11** | foreign window "untested" (Qt) |
| 11 | Slint all desktops + iOS | 4 | 2 | 5 | 5 | 3 | 1 | 4 | 3 | 3 | 2 | **3.11** | no native-view embedding |
| 5 | GPUI all desktops + Swift iOS | 4 | 2 | 5 | 4 | 3 | 2 | 3 | 2 | 3 | 2 | **2.96** | Chromium hosting unproven |
| 7 | Flutter everywhere | 2 | 2 | 5 | 5 | 3 | 1 | 5 | 3 | 3 | 3 | **2.85** | AppKitView "expensive", no gestures |
| 6 | Rune all desktops + Swift iOS | 4 | 1 | 5 | 3 | 1 | 1 | 4 | 1 | 3 | 1 | **2.40** | **fails**: no screen reader |

### Why the scores land where they do

- **#2 vs #1b is the real decision.** They tie on speed, accessibility and
  maturity. #2 wins native feel on the Mac (AppKit text system, menus, real
  `NSGlassEffectView`) and wins the agent loop (Swift framework built apart
  from Chromium; huge Swift corpus; XCTest). #1b wins page hosting (free in
  Views) and cost (one desktop UI codebase).
- **Sensitivity.** Cut native feel to 5 and raise cost to 16: #2 still leads,
  4.36 to 4.30. But if the spike shows Views incremental builds are fast
  enough that agents iterate as quickly as in Swift (T = 4), #1b rises to
  4.54, a tie. **So the build-loop measurement in the spike decides between
  #2 and #1b.** Nothing else in the matrix is close.
- **Web UI (#9)** scores well on paper because agents build it fastest. It
  fails the founder's binding rule: each Chromium WebUI surface needs a
  renderer process [V], and Chrome itself preloads them to hide the delay [V].
- **OWL (#10)** keeps the UI responsive when Chromium stalls and lets UI
  engineers skip Chromium builds. It costs a process, private `CALayerHost`
  layer hosting and custom Mojo bindings [V per Astra lane]. OpenAI retired
  Atlas and moved to an Electron-style web UI on OWL [V, ai-browsers lane].
  Too much infrastructure for one founder. #2 gets the same "UI builds without
  Chromium" benefit in-process.
- **Qt Quick** scores lower here than in the Astra lane (3.92 there) because I
  weigh native feel at 15 and Qt's own docs call foreign-window embedding
  "untested" [V, toolkits lane].
- **GPUI** went up one point on hosting after a re-check: `gpui-webview` now
  draws GPUI overlays above a WKWebView on macOS with its `gpui-fast` mode [V].
  That is WebKit, not Chromium, and Windows still cannot overlay [V]. It still
  draws its own controls and text, so native feel stays low.

## 3. What competitors teach

| Path | Who ships it | What it proves |
| --- | --- | --- |
| Chromium Views for all chrome | Chrome, Edge, Brave, Opera, Helium, Comet [V] | Views meets "no extra process, GPU, VoiceOver, IME" on all three desktops. A two-person team (Helium) ships on it [U for headcount]. |
| Views chrome + web side panel for AI | **Aside** [V, re-checked]: Views classes (`aside_tab_switcher_view.cc`, `aside_agent_session_tabs_view.cc`, `aside_profile_menu_view.cc`) plus a web `sidepanel.html` in a component extension, plus a 159 MB Node daemon | Fast to build. Pays a renderer for the side panel and a resident JS runtime: what ADR-0038 forbids. |
| AppKit shell over in-process Chromium | **Dia**, Arc [V] | The best-funded native Mac browser team chose AppKit for speed. Dia also ships the computer-use API shape Dunton wants (typed accessibility nodes, capture, input) [V]. |
| SwiftUI/AppKit shell, Chromium owns `main`, C ABI | **Crest**, one person [V] | One person can host Chromium in a Swift shell with 15 patches and 46 overlay files [V], plus in-process CDP and a WebKit DRM pane [V]. |
| React Native macOS shell over Chromium | **Ardia**, 1 to 2 people [V] | RN on the Mac keeps native views. Ardia sits on RN's legacy architecture [V]; `react-native-macos` 0.83.0 (2026-09-30) release notes say nothing about Fabric on the Mac [V]. |
| Out-of-process Chromium (OWL) | Atlas, now the ChatGPT app [V] | UI never freezes with Chromium. The ChatGPT app now uses web UI on OWL with native glass in the compositor [V, ai-browsers lane]. |
| Electron + React | **OpenWork**, Min [V] | Right for an agent workspace prototype. OpenWork's own browser panel is an Electron `WebContentsView` plus a CDP bridge [V]. Not a default-browser base. |
| Web chrome | Vivaldi (React), Firefox and Zen (HTML in the parent process) [V] | Workable, but Vivaldi and Edge each spent years making web UI fast [V]. |
| Native per OS, WebKit | Orion, six people [V] | Kagi **ended Orion for Linux and Windows on 2026-10-02** to focus its small team [V, re-checked]. A per-OS native UI on three desktops is too much for a small team. This is a warning for stack #3. |
| Swift on Windows | Arc for Windows [V] | Works, but The Browser Company pays compiler engineers to keep it alive [V]. |
| Custom GPU toolkit for browser chrome | **Nobody** [V, three lanes agree] | Rune or GPUI would make Dunton the first, with all hosting, focus, IME and VoiceOver risk alone. |

Two more lessons:

- **Liquid Glass is reachable from Views too.** Upstream Chromium's Mac frame
  already has a `GlassFrameBackgroundView : NSGlassEffectView`, behind
  `features::IsGlassFrameEnabled()` and macOS 26 [V, re-checked]. Helium's own
  materials patch swaps it for `NSVisualEffectView`, off by default and marked
  experimental [V, re-checked]. So glass in a Views build is a flag and a
  patch away, but Helium does not ship it today.
- **Computer use converges on one design.** Dia and OpenAI both read a
  compact accessibility tree first, batch actions, send diffs and take
  screenshots only when needed [V]. Crest and Dia do it in-process with no
  port and no debug bar [V].

## 4. Risks and kill criteria

### Risks of the recommendation

| Risk | How bad | Mitigation |
| --- | --- | --- |
| AppKit views inside Chromium's Mac window fight Chromium over focus, key events, IME or the responder chain. | High: it is the one new integration. | Spike gate H. Chromium already supports hosting an `NSView` in a Views tree (`NativeViewHostMac`, "Mac implementation of NativeViewHostWrapper") [V]. Crest and Dia host Chromium's view the other way round [V]. |
| Two desktop front ends (AppKit, Views) plus web plus iOS. | Medium, delayed until Windows. | Shells draw only. Logic, state and types come from one protocol. Windows work starts only when Windows is scheduled. |
| The `dunton/` C interface drifts on every Chromium rebase. | Medium. | Crest's rule: new files in one overlay folder, a short named list of edits to upstream files, rebase must apply without fuzz [V]. |
| Chromium's own prompts (permissions, autofill, extension popups) look like Chrome next to AppKit surfaces. | Low to medium (feel). | Accept for alpha. Restyle the few that matter later. |
| Glass sampling a live page costs GPU every frame while the page scrolls. | Medium (budget). | One `NSGlassEffectContainerView` per window [V Apple]; glass only on floating controls (the feel decision of 2026-11-06). Measured in the spike. |
| Widevine VMP refused. | Medium. | WKWebView pane works without it [V]. |

### Kill criteria: switch from #2 to #1b (Views everywhere) if any holds

1. AppKit surfaces in the Helium window fail the page-hosting gate (fewer than
   100/100 passes on focus, IME, popups, scroll, resize) after two focused fix
   attempts.
2. The agent loop advantage is not real: median edit-to-running time for a
   Swift UI change is not at least **2x faster** than for the same Views
   change, or agents do not finish three equal changes at least **1.5x
   faster** in AppKit.
3. Windows is pulled forward to within six months of the Mac alpha. Then one
   desktop UI codebase is worth more than Mac-only native feel.
4. The C interface needs more than one founder-day of repair on two rebases in
   a row.

### Switch from #2 to a full Crest-style AppKit shell (Dunton owns the window) if

- Hosting AppKit inside Chromium's window works, but Chromium's window
  layout keeps blocking Dunton's sidebar-first design after two attempts.

### Reopen custom GPU toolkits only if

- Rune ships a release with platform screen reader support and a documented
  way to host a foreign `NSView`, or GPUI shows Chromium's page view hosted
  with glass and popups above it, VoiceOver passing, inside the 60 MB budget.

## 5. Spike plan (two weeks, pass/fail numbers)

**Candidates.** A = #2 (AppKit surfaces in the Helium window). B = #1b (Views
plus the upstream glass flag). C = GPUI, a **one-day hosting probe only**,
stopped if it cannot show a live Helium page with a GPUI popup above it.
Rune is checked on paper for one hour (has AccessKit landed?) and not built.
This changes ADR-0038's candidate list; see decision D2.

**Machine.** The slowest supported Mac (decision D7; provisional M1, 8 GB),
at 60 Hz and at 120 Hz.

**Same work in A and B.** Sidebar with 1,000 Resources (virtualized), command
box with typing, a live Helium page beside them, one glass floating control,
one moment (the paper boat), Threads with 200 messages.

| Days | Work |
| --- | --- |
| 1–2 | Pinned, reproducible Helium build. Baseline numbers for plain Helium. Freeze fixtures and timing hooks. If no baseline by day 2, stop and report. |
| 3–5 | Build A and B. Run probe C on day 3. |
| 6–7 | Add Threads, glass control, moment. Add `dunton/agent` read and act calls. |
| 8–9 | Measure everything below. VoiceOver by hand, ten flows. |
| 10–11 | Agents make three equal product changes in A and in B. Time each. One rebase rehearsal onto the next Helium tag. |
| 12 | Repeat measurements, write the result. |

| Gate | Pass |
| --- | --- |
| UI memory | Under **60 MB** added over plain Helium, all surfaces open, browser + GPU process counted |
| Renderers | **Zero** extra renderer processes for Dunton UI |
| Idle | Five minutes static: **zero** Dunton frames; CPU within **0.1% of one core** of baseline |
| Idle with glass | Glass visible over a static page: still **zero** frames |
| Input latency | p99 key-to-presented-frame **≤ 8.3 ms at 120 Hz, ≤ 16.7 ms at 60 Hz**, over 1,000 events |
| Open a surface | p99 first useful frame **< 50 ms** |
| Animation | **< 1%** missed frames over 100 runs; zero frames after it settles |
| Glass over a scrolling page | **< 1%** missed frames while the page scrolls under it |
| Page hosting | **100/100** on focus hand-off, IME composition, select popups, drag and drop, fullscreen, resize |
| VoiceOver | **Zero** blocking failures in ten flows; sidebar, page and command box all reachable |
| Input methods | **100%** correct: Romanian diacritics (ă â î ș ț), dead keys, Japanese composition, emoji, undo |
| Agent loop | Median edit-to-running UI: A **< 90 s**; B measured. Kill B as primary if median **> 10 min** |
| Agent throughput | Three equal changes each reach passing tests in **≤ 4 h** with **≤ 30 min** founder help |
| Headless tests | **100** runs in a row with no manual recovery, producing an accessibility-tree dump and an image |
| Computer use | AX snapshot p95 **≤ 50 ms** on a fixed page set; one action p95 **≤ 20 ms** |
| AI off | **Zero** AI processes, sockets, timers or mapped agent library, at cold start and after on→off |
| Rebase | Next Helium tag applied and green in **≤ 4 founder-hours** |
| DRM pane | Three services: log in, play ten minutes, seek, fullscreen. Record resolution. One failure removes that claim, not the stack |

Decision rule: pick among candidates that pass every gate. If both A and B
pass, A wins unless kill criterion 2 or 3 holds.

## 6. Decisions for the founder

**D1. Mac shell.**
- **A. AppKit surfaces inside the Helium window (recommended).** Best Mac feel and agent speed; second desktop UI later.
- B. Views on every desktop, with Chromium's glass flag. One desktop UI codebase; Chrome-like feel on the Mac; slow agent builds.
- C. Full AppKit shell that owns the window (Crest/Dia). Most native; Dunton redraws every Chromium prompt.

**D2. Spike candidates (amends ADR-0038 § 4).**
- **A. Spike AppKit and Views fully, GPUI as a one-day probe, Rune on paper (recommended).**
- B. Keep ADR-0038's three (Views, Rune, GPUI) and add AppKit.
- C. Views and AppKit only.

**D3. Windows and Linux toolkit, when they come.**
- **A. Chromium Views (recommended).**
- B. WinUI 3 on Windows, GTK 4 on Linux. Orion just quit this path.
- C. Decide when Windows is scheduled.

**D4. Is Linux a launch platform?**
- A. Yes, with Windows.
- **B. After Windows (recommended).** It rules nothing out under D3-A.

**D5. Mac DRM.**
- **A. WebKit pane now, and apply for Widevine VMP now (recommended).** Aside got VMP.
- B. WebKit pane only.
- C. Safari handoff only (research 2026-08-30's answer).

**D6. "AI off means gone" for computer use.**
- **A. Computer use is a separate library, loaded only when AI is on (recommended).**
- B. Compiled into the browser, never run when off. Mapped in memory.

**D7. Slowest supported Mac** (sets every budget).
- A. M1, 8 GB.
- B. M2, 8 GB.
- C. Intel Macs too. Not recommended: Helium is Apple Silicon first (ADR-0027).

**D8. Shared logic language.**
- **A. Keep JS; generate Swift and C++ types from the protocol (recommended).**
- B. Port the core to Rust with UniFFI. Only makes sense if a Rust UI wins.

**D9. iOS shell.**
- **A. Swift: UIKit frame, SwiftUI forms, WKWebView (recommended).**
- B. All SwiftUI. Simpler; Dia's Mac experience suggests risk on long lists.

## Claims I re-checked against primary sources

| Claim | Lane(s) | Result |
| --- | --- | --- |
| Aside's own UI is web vs Views | ai-browsers, toolkits say web; browser-stacks, engine-platform say Views | **Both.** Aside 1.0.1022.1 framework contains `chrome/browser/ui/views/frame/aside_tab_switcher_view.cc`, `aside_agent_session_tabs_view.cc`, `views/profiles/aside_profile_menu_view.cc`; its component extension declares a `side_panel` with `sidepanel.html` [V, inspected] |
| Chromium has `NSGlassEffectView` frame code | Astra only | **True**, behind `features::IsGlassFrameEnabled()` and macOS 26 [V] |
| Helium has a native-material bridge | Astra only; toolkits found no glass in Helium | **Both true.** Helium's patch uses `NSVisualEffectView`, removes the glass view, flag off by default, labelled experimental [V] |
| Orion ended Windows and Linux | Astra only; browser-stacks reported a Linux beta | **Ended 2026-10-02**: "We are ending development of Orion for Linux and Windows" [V] |
| GPUI web view is overlay-only | toolkits only | **Outdated.** `gpui-webview` now lets GPUI overlays sit above WKWebView on macOS and Linux X11 with `gpui-fast`; Windows not yet [V] |
| Crest in-process CDP, no port | engine-platform only | **True.** `host_->AttachClient(this)`, `DispatchProtocolMessage`; `Input.dispatchMouseEvent`, `Input.insertText`, `Input.dispatchKeyEvent`, `Runtime.evaluate` [V] |
| An `NSView` can be hosted in a Views tree on Mac | my own premise | **True**: `NativeViewHostMac` holds an `NSView` and implements `NativeViewHostWrapper` [V] |
| react-native-macos status | toolkits | 0.83.0 released 30 Sep; notes only "Sync … with React Native 0.83.10", nothing on Fabric for macOS [V] |

Not re-checked, carried from lanes: the ChatGPT app being Electron-on-OWL
(ai-browsers lane inspected `owl-electron-app.json`; engine-platform lane
called it plain Electron; it does not change any pick).

## Sources

Lanes: `lanes/ai-browsers.md`, `lanes/browser-stacks.md`, `lanes/toolkits.md`,
`lanes/engine-platform.md`, `lanes/astra-blind.md`, and their source lists.

Re-checked here:
- Aside bundle, read-only: `/Applications/Aside.app/Contents/Frameworks/Aside Framework.framework/Versions/1.0.1022.1/` (binary strings, `Libraries/AsideAgentManager/manifest.json`)
- Chromium Mac frame glass: https://chromium.googlesource.com/chromium/src/+/main/chrome/browser/ui/views/frame/browser_native_widget_mac.mm
- Chromium `NativeViewHostMac`: https://chromium.googlesource.com/chromium/src/+/main/ui/views/controls/native/native_view_host_mac.h
- Helium materials patch: https://raw.githubusercontent.com/imputnet/helium/main/patches/helium/ui/native-frame-materials.patch
- Kagi, Orion Linux and Windows: https://blog.kagi.com/update-orion-linux-windows
- gpui-webview: https://docs.rs/crate/gpui-webview/latest
- Crest in-process agent: https://github.com/pauljoda/Crest/blob/main/CrestEngines/Chromium/Overlay/chrome/browser/ui/crest/crest_engine_agent.cc
- react-native-macos releases: https://github.com/microsoft/react-native-macos/releases

Repo context: `docs/decisions/ADR-0038-…`, `ADR-0027-…`, `ADR-0010-…`,
`ADR-0031-…`, `docs/research/2026-08-30-drm-without-widevine-license.md`,
`docs/decisions/LOG.md`, `docs/DUNTON.md`.
