# Synthesis (Fable): the UI and platform stack for Dunton

Round 07, 2026-11-07. Recommender: Fable 5.1. Blind to the other recommender.
Inputs: the shared brief, the scoped Dunton docs, and the five lane reports
(`lanes/ai-browsers.md`, `browser-stacks.md`, `toolkits.md`,
`engine-platform.md`, `astra-blind.md`; all five were present). Where only
one lane made a claim my answer rests on, I re-checked it against the
primary source. Those checks are in section 7.

**Verified** = a lane read the primary source or inspected the app, or I
re-checked it myself. **Unverified** = secondary source, or a judgment.

## 0. The answer in five lines

1. **Desktop shell on all three OSes: Chromium Views and Skia, the toolkit
   the Helium fork already draws with.** Add a thin Objective-C++ bridge on
   the Mac for Liquid Glass, menus and window behaviour. This is the only
   option that meets the golden rule by construction: no new process, no
   second GPU or text stack, screen readers and input methods already
   wired, and the Chromium page hosted the way Chrome hosts every tab.
2. **It is a GPU UI.** Views paints with Skia into compositor layers that
   Viz draws on the GPU process pages already use (verified, Chromium
   `ui/compositor`). The founder's GPU wish and native-feel wish do not
   conflict here. A custom GPU toolkit (Rune, GPUI) would conflict with
   native feel, and no shipped browser uses one.
3. **iOS is a separate Swift app on WebKit**, whatever the desktop toolkit.
   Every iOS browser is (verified). Share the plain-JS protocol and domain
   packages, not UI.
4. **Computer use is a C++ module in the browser process**: read with
   `WebContents::RequestAXTreeSnapshot`, act through an in-process
   DevTools client (`DevToolsAgentHost::AttachClient`), no port, no
   extension, no relay. Crest ships the acting half today (verified).
5. **DRM: an in-app WebKit pane on the Mac now, a Widevine application
   filed now.** Aside, a small startup, got Widevine (verified `.sig`), so
   the licence is not out of reach.

## 1. Recommended stack per surface

| Surface | Recommendation | Why (one or two lines) |
| --- | --- | --- |
| **Mac shell** | **Chromium Views + Skia**, plus a small `dunton/` Objective-C++ bridge: `NSGlassEffectView` behind floating widgets, native menus, native window behaviour. | Chromium `main` already has `GlassFrameBackgroundView : NSGlassEffectView` behind `features::IsGlassFrameEnabled()` on macOS 26 (verified, section 7). Views hosts the page via `views::WebView` (verified). No second toolkit, no second runtime. |
| **Windows shell** | **Same Views code.** Mica or acrylic behind floating widgets through DWM. | One shell for three desktops. Chrome, Edge, Brave, Comet and Aside ship Views on Windows (verified). WinUI 3 has no clean way to host a child HWND page (verified docs). |
| **Linux shell** | **Same Views code**, Ozone Wayland/X11, ATK for screen readers. | Views is the only candidate with a proven Linux page host and a11y path (verified Chromium a11y docs). Every Rust GPU toolkit lacks a Wayland foreign-view path. |
| **iOS app** | **Swift: UIKit for the browser container and long lists, SwiftUI for bounded forms and sheets, `WKWebView` for pages.** No BrowserEngineKit build. | Every shipped iOS browser is WebKit (verified). An EU Blink build is a separate app with Apple's memory-safety bar and no extensions (verified Apple docs). Chrome iOS itself is UIKit with small SwiftUI parts (verified). |
| **Chrome extension** | **Keep vanilla HTML, CSS and JS ES modules** behind Dunton Protocol (ADR-0032). | It validates the product. It is not the speed bar. No framework migration. |
| **Shared logic** | **Keep JS** (`protocol`, `domain`, `runtime-core`): Runtime process on desktop, JavaScriptCore inside the iOS app. Put Node-only parts of `runtime-core` behind small host adapters now. Shells draw and send typed commands only, through one narrow typed boundary (Crest's `dispatch / query / drain` shape). | About 4,300 lines today (verified), so this costs days. Rust would be right only if the UI were Rust; it is not. No C#, no Swift-on-Windows, no KMP: each adds a toolchain nobody else in the tree uses. |
| **Computer use** | **`dunton/agent` in C++ in the browser process.** Read: `RequestAXTreeSnapshot` turned into a compact id-tagged list, screenshots only for canvas, video, maps. Act: in-process CDP client sending `Input.*`, batched per call. Gate every call on Run Grant + exact Browser Lease, checked at execution time. Expose as MCP tools behind the Runtime. Build it as a **separate dynamic library** loaded only when AI is on. | Dia ships this shape in-process with typed AX nodes (verified headers). Crest ships the in-process CDP half (verified source). Copy Chrome's `chrome/browser/actor` page-stability and observation-delay ideas; do not call it. |
| **DRM, Mac** | **In-app `WKWebView` pane (FairPlay), auto-switch per site, separate sign-in, Profile-isolated.** File the Widevine VMP application now. Keep "Open in Safari" as the fallback. | Crest and Ardia ship this (verified). Never claim a service the build cannot play (research 05 lesson). |
| **DRM, Windows** | **Widevine VMP once granted.** Spike PlayReady in the Helium Windows build. Fallback: a WebView2 pane (Edge runtime meets Widevine specs, verified Microsoft staff). | PlayReady in Chromium is gated to Chrome-branded builds and hardware robustness (unverified, source files via summary). |
| **DRM, Linux** | **Widevine VMP if granted.** Research 05's ChromeOS-CDM path only behind the consent gate, never by default. | Linux is the one OS where the no-licence path works (verified research 05). |
| **DRM, iOS** | **WebKit / FairPlay**, tested per service. | It is the only engine. |
| **Android, later** | Defer. If needed early, a thin Kotlin client over the system WebView. A real build is a Chrome-for-Android fork. | Helium has no Android build. |

### GPU UI versus native feel, said plainly

The founder asked for both. They conflict only if "GPU UI" means a custom
GPU toolkit. Views already draws on the GPU through Skia and the Chromium
compositor, in the browser process. AppKit draws through Core Animation,
also on the GPU. Both satisfy "GPU UI". Rune and GPUI add a second GPU
context, a second text stack, emulated glass, and (Rune) no screen reader.
They cost native feel to gain nothing on speed that Views does not already
give. So the GPU wish is met by the native path, and the native-feel wish
decides between Views and AppKit, not between native and custom.

Views on the Mac is not AppKit. Lists scroll with Chromium's physics, not
`NSScrollView`'s; text renders through Skia, not CoreText. That is the same
as Chrome today, which most Mac users accept. Where it matters most
(floating controls, menus, the window frame) the bridge uses real AppKit.
If the spike shows Views feel is not enough on the Mac, the fallback is
combination 4 below (AppKit on Mac, Views elsewhere), not a custom toolkit.

## 2. Stack combinations, one weighted matrix

Criteria and weights. The founder set the order: performance first, native
feel second. Everything else follows the brief.

| Code | Criterion | Weight |
| --- | --- | ---: |
| S | Golden-rule speed and memory (no idle frames, under 60 MB, no extra renderer) | 25 |
| N | Native feel (controls, menus, text, scrolling, shortcuts, window, materials) | 15 |
| H | Hosting the Chromium page in the same window with focus, IME, scroll, popups over it | 12 |
| X | Cross-OS reach including iOS | 10 |
| A | Accessibility and input methods | 10 |
| T | Agent buildability and headless testing | 8 |
| M | Maturity and vendor risk | 7 |
| G | GPU UI | 5 |
| D | Design fidelity (Liquid Glass, moments) | 4 |
| C | Cost for one founder plus agents | 4 |

Scores are 1 (worst) to 5 (best). They are judgments from the lanes'
verified facts, not measurements. Total = sum of score × weight, over 100,
shown out of 5.

| # | Combination | S | N | H | X | A | T | M | G | D | C | **Score** |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | **Views on all desktops + native Mac bridge (glass, menus) + Swift iOS** | 5 | 4 | 5 | 4 | 5 | 3 | 5 | 5 | 4 | 4 | **4.51** |
| 2 | Views on all desktops, no bridge (Skia-emulated glass) + Swift iOS | 5 | 3 | 5 | 4 | 5 | 3 | 5 | 5 | 3 | 4 | **4.32** |
| 3 | AppKit Mac + Views Windows and Linux + Swift iOS | 5 | 4 | 4 | 4 | 5 | 3 | 4 | 5 | 5 | 2 | **4.28** |
| 4 | AppKit Mac + WinUI 3 Windows + GTK 4 Linux + Swift iOS | 5 | 5 | 3 | 4 | 5 | 3 | 4 | 4 | 5 | 1 | **4.22** |
| 5 | React Native Mac, Windows, iOS + Views Linux | 3 | 4 | 4 | 5 | 4 | 4 | 3 | 4 | 4 | 3 | **3.74** |
| 6 | Web UI like Vivaldi (WebUI pages in the fork) + Swift iOS | 2 | 2 | 5 | 4 | 5 | 5 | 5 | 4 | 3 | 5 | **3.57** (fails the no-renderer gate) |
| 7 | Qt Quick everywhere | 3 | 2 | 2 | 5 | 4 | 4 | 4 | 5 | 3 | 3 | **3.28** |
| 8 | Slint everywhere | 4 | 2 | 2 | 4 | 3 | 4 | 3 | 5 | 3 | 3 | **3.26** |
| 9 | Flutter everywhere | 2 | 2 | 2 | 5 | 4 | 5 | 4 | 5 | 3 | 3 | **3.11** |
| 10 | GPUI on all desktops + Swift iOS | 4 | 2 | 2 | 3 | 3 | 3 | 3 | 5 | 3 | 3 | **3.08** |
| 11 | Rune on all desktops + Swift iOS | 4 | 1 | 1 | 3 | 1 | 5 | 1 | 5 | 3 | 2 | **2.59** (fails the screen-reader gate) |

How to read the scores:

- **S.** Views, AppKit and the per-OS natives add no process and no
  runtime. React Native keeps Hermes resident (verified Ardia bundle);
  Ardia's "under 0.5 % idle CPU" is self-reported. Flutter and Qt add a
  100 MB-class or 30 MB-class engine (unverified secondary numbers). Web UI
  adds a renderer per surface (verified Chromium WebUI explainer).
- **H.** Views: `views::WebView` is how Chrome shows every tab (verified).
  AppKit: Dia and Crest host Chromium's `NSView` (verified bundles).
  GPUI: gpui-webview 0.9.0 overlays only with `gpui-fast` on macOS, "the
  WebView covers overlays" on Windows, Wayland unsupported, no clipping
  (verified docs.rs, section 7), and that is for wry's WKWebView, not
  Chromium's view. Rune documents nothing. Qt calls foreign windows
  "untested" (verified docs). Flutter's `AppKitView` is "expensive" with
  no gestures on macOS (verified docs). WinUI has no `HwndHost`; GTK has
  no foreign view (verified docs / unverified for the reverse direction).
- **A.** Rune has no AccessKit at all (verified `Cargo.toml`). GPUI and
  Slint depend on AccessKit; nobody has documented VoiceOver on Zed
  (unverified). Compose lacks Linux a11y (verified docs), so it is not in
  the table.
- **N.** Only AppKit and WinUI give real platform controls and materials.
  Views gets native window, menus and text input on the Mac through
  Chromium's own bridges, so 3; with the glass and menu bridge, 4.
- **T.** Views' cost is the build: hours per full Chromium build on a Mac
  (unverified but well known). Rune, Slint and Flutter document a true
  headless loop. Views has `views_unittests`, `interactive_ui_tests`,
  Kombucha and pixel tests (verified), which agents can drive once the
  build is cached.
- **C.** Per-OS native shells (4) are what The Browser Company does, with
  compiler engineers for Swift on Windows (verified). Kagi, six
  developers, ended Orion for Windows and Linux on 2026-10-02 to focus on
  Mac and iOS (verified, section 7). One founder cannot carry three
  shells.

Combination 1 wins on the two heaviest criteria and loses nowhere that is a
gate. Combination 3 is the fallback if the Mac feel gate fails.

## 3. What competitors teach (which shipped browsers prove each path)

| Path | Proven by | What it proves | What it warns |
| --- | --- | --- | --- |
| **Chromium Views for the shell** | Chrome, Edge, Brave, Opera, Helium, Comet, Aside (all verified by bundle) | A two-person team (Helium) ships a daily-driver browser on plain Views. Aside's own AI surfaces are Views classes (`AsideAiTabsViewport`, `AsideTabSwitcherView`, verified strings). | The forks that put product UI in extension pages (Aside's side panel, Comet, BrowserOS) pay a renderer each. Dunton must be Views-only, no WebUI, no extension pages. |
| **AppKit shell over in-process Chromium** | Dia (verified), Arc, Crest (SwiftUI) | Native glass, a11y, IME and hosting all work. Dia dropped SwiftUI on the Mac for speed (verified letter). | Dia and Arc still link SwiftUI (verified). Crest is one person and rebases only when every hunk applies "without fuzz" (verified). TBC needs a toolchain team for Windows. |
| **React Native shell** | Ardia (verified bundle: Hermes, Expo 54, legacy arch) | Views are real AppKit, so a11y, IME, hosting and glass are native. | Stuck on the legacy architecture, had to drop Reanimated, two upstreams (Meta and Microsoft), no Linux. |
| **Out-of-process engine host (OWL)** | ChatGPT Atlas (unverified, OpenAI post via summary), now the ChatGPT app on OWL with an Electron API (verified bundle) | UI developers never build Chromium; a hang never freezes the shell; pixels in milliseconds. | OpenAI retired Atlas and moved to web UI with native glass in the compositor. A Mojo bridge plus Swift bindings is too much infrastructure for one founder. The lesson to keep: a separate UI build target over a narrow IPC. |
| **Web UI for the whole chrome** | Vivaldi (React, verified bundle), Firefox (HTML in the parent process, verified docs) | It ships and Vivaldi has 60 people on it. | Edge rewrote 14 surfaces off React for 40 % speed (verified Microsoft). Vivaldi needed a multi-year refactor for 37 % faster windows (unverified press). Chromium preloads WebUI renderers to hide latency (verified commit). Fails ADR-0038 by construction. |
| **Custom GPU toolkit** | Nobody. Zed uses GPUI as an editor, not a browser. Warp is Rust + Metal + AppKit (verified bundle). | Nothing, for a browser. | Dunton would carry all hosting, IME and VoiceOver risk alone. |
| **Native computer use in-process** | Dia (ADK: `ArcAccessibilityTreeNode`, `captureViewport:`, `sendKeyPress:`; verified headers), Crest (`DevToolsAgentHost::AttachClient`; verified source) | The ADR-0038 § 5 design ships today. Dia's prompt: numbered elements, batch actions, screenshot only when needed, hand logins back. OpenAI adds AX-tree diffs and per-turn tab claims (verified bundle). | Aside, Comet, Claude for Chrome and OpenCode Browse go through `chrome.debugger` plus a relay: three hops and a debug bar. |
| **WebKit for DRM beside Chromium** | Crest, Ardia (verified) | A one-person team ships it with a plain `WKWebView`, no special entitlement (verified entitlements). | Two sign-ins per site, no extensions in WebKit pages. Every funded Chromium AI browser ships Widevine instead (verified `.sig` files in Aside, Comet, Dia, Arc, Neon, ChatGPT). |
| **iOS** | Chrome (UIKit + SwiftUI parts), Brave (Swift, WKWebView), Firefox, Vivaldi, Orion, Crest (all WebKit; Chrome and Brave verified) | A separate Swift app sharing only the logic layer is the universal shape. | Comet shipped iOS four months after Android; Atlas never shipped mobile. Do not let iOS steer the desktop choice. |
| **Team size** | Helium 2, Crest 1, Ardia 1–2, Orion 6, Zen ~10, Vivaldi 60, TBC ~97 | One to six people ship a browser only when they take the engine's own UI (Helium) or write one native shell on one OS (Orion, Crest). | Every team with a web UI layer over Chromium is 60 people or more. Kagi gave up two OSes with six developers. |

## 4. Risks, and the kill criteria that would make me switch

| Risk | Why it is real | Kill criterion (switch if true) | Switch to |
| --- | --- | --- | --- |
| **Views feel is not native enough on the Mac** | Skia text, Chromium scroll physics, emulated materials outside the bridge. | After the spike, the founder judges the Mac screens "not Mac" with the glass and menu bridge in place, or VoiceOver flows fail in a way AppKit would not. | Combination 3: AppKit shell on the Mac, Views on Windows and Linux. |
| **Agent loop too slow** | A full Chromium build is hours; every patch rides the rebase. | Agents cannot land a bounded Views change (new surface, accepted tests) in under four working hours with a cached build, across three tries. | Combination 3 for the Mac (Swift builds in seconds), keep Views elsewhere. |
| **Rebase cost grows** | The `dunton/` layer touches `chrome/browser/ui` on every Chromium bump. | Two consecutive upstream bumps each need more than one founder-day of UI repair. | Crest's discipline (overlay folder, named patch list) first; if still too slow, a narrower Views footprint plus AppKit for product surfaces. |
| **Liquid Glass through Chromium's layer tree breaks** | Chromium's `GlassFrameBackgroundView` notes `NSGlassEffectView` "intercepts hit testing even when added below" (verified source). Helium turned its own materials off by default: "May cause UI clarity issues" (verified patch). | Glass behind floating widgets costs idle frames, breaks hit testing, or cannot be clipped to a bubble after one week of spike. | Skia blur for floating controls (combination 2), or AppKit panels for the floating controls only. |
| **Budgets missed by Views itself** | Views is not instrumented for 50 ms first frame or zero idle frames. | Any ADR-0038 budget missed after two optimisation attempts. | Measure AppKit on the same screens; if AppKit passes and Views does not, combination 3. |
| **Widevine never granted** | Research 05's indie pattern. Aside got it, Helium, Crest, Ardia did not (verified). | Twelve months without a grant. | Keep the WebKit pane as the permanent Mac answer; WebView2 pane on Windows; research 05 option B on Linux behind consent. |
| **Strict "AI off means gone"** | Code compiled into the browser binary is mapped even when never run. | The founder rules that mapped-but-unused code counts as loaded. | A separate dynamic library for `dunton/agent`, loaded on first Run Grant. (I recommend this from the start.) |
| **Computer use needs screenshots too often** | The AX tree may be thin on canvas-heavy sites. | More than 30 % of actions on a fixed 50-site corpus need a screenshot to proceed. | Add Chrome's Annotated Page Content extraction (verified to exist in Blink) as a second reading mode. |

What would **not** make me switch: a new Rune release, a GPUI 1.0, or a
Slint milestone. Those change the Rust toolkits' maturity, not the hosting,
native-feel and screen-reader facts that rank them last.

## 5. Spike plan with pass/fail numbers

Four weeks, one founder, agents in parallel tracks. Two candidates only:
**Views + Mac bridge** and **AppKit shell**. GPUI gets a one-day hosting
probe to close the question with evidence; Rune gets none (fails the
screen-reader gate on paper, verified).

| Week | Work | Output |
| --- | --- | --- |
| 1 | Reproducible pinned Helium release build on the slowest supported Mac (provisionally M1, 8 GB). Baseline idle CPU, RSS, process list, first frame. Instrument presentation timestamps. | A baseline table or the spike is blocked; no substitute demo. |
| 2 | Same two screens in both candidates beside a live Helium page: sidebar with Project list (1,000 Resources, virtualised) and the command box with typing. One glass control, one moment (the paper boat). GPUI one-day probe: can Chromium's `NSView` sit in a GPUI window with focus and a popup over it. | Two working builds; GPUI verdict. |
| 3 | `dunton/agent`: `RequestAXTreeSnapshot` to compact list; in-process CDP `Input.*`; Run Grant + Lease check. WKWebView DRM pane with auto-switch on Netflix and Disney+. AI-off check. | Measured snapshot and action times; DRM playback log; process inventory with AI off. |
| 4 | Agents land three equivalent changes per candidate plus one seeded regression. One Chromium minor-bump rehearsal. Windows and Linux build of the Views candidate. Repeat all measurements. Write the decision. | Decision with raw traces attached. |

Gates. A candidate passes only if every row passes.

| Gate | Pass |
| --- | --- |
| Idle | Five minutes of static UI beside a static page: zero Dunton-scheduled frames; added CPU within 0.1 % of one core of baseline noise. |
| Input to pixel | 1,000 key presses in the command box: p99 ≤ 8.3 ms at 120 Hz (16.7 ms at 60 Hz), input-to-presented-frame, measured by presentation timestamp and spot-checked by camera. |
| First frame | Opening the sidebar or command box: p99 < 50 ms, cold after launch and warm. |
| Memory | All Dunton surfaces open: RSS delta over the baseline < 60 MB, counting browser, GPU and any added process; zero added renderer processes. |
| Animation | The paper boat: < 1 % missed deadlines over 100 runs; zero frames after it settles. |
| Hosting | 100/100 passes: focus in and out of the page, IME composition in the page and in the command box, `<select>` popup, a Dunton popup drawn over the page, drag-drop, fullscreen, resize, mixed-DPI. |
| Screen reader | Ten VoiceOver flows, zero blocking failures; every control has name, role, state, keyboard path. NVDA and Orca before Windows and Linux pass. |
| Input methods | 100 % correct for Romanian diacritics, dead keys, Japanese and Chinese composition, emoji, selection, undo. |
| Agent build loop | Cached incremental build plus tests under 10 minutes; 100 consecutive headless test runs with no manual recovery; a UI-tree dump and a screenshot per run. |
| Agent delivery | Each of three bounded changes accepted within four working hours, founder intervention ≤ 30 minutes. |
| Computer use | Snapshot p95 ≤ 50 ms and action p95 ≤ 20 ms on a fixed 50-page corpus, browser side only. 1,000/1,000 denied cases rejected (expired grant, wrong lease, stale document, cross-Profile, browser-shortcut escape). |
| AI off | Zero AI processes, sockets, timers or mapped AI libraries at cold start and after on→off. |
| DRM | Two services: login, ten minutes of playback, seek, fullscreen, subtitles; record the resolution. |
| Rebase | One Chromium minor bump repaired in ≤ 4 founder-hours. |

If both candidates pass, the founder picks on feel. If only AppKit passes
on the Mac, take combination 3. If neither passes the budgets, the budgets
are wrong, not the toolkits; re-measure Chrome itself on the same machine
before changing anything.

## 6. Decisions the founder must make

**D1. Desktop shell.**
- **A. Views on all three desktops with a Mac bridge** (my recommendation).
  One shell, native hosting, a11y and IME for free, GPU-drawn by Chromium.
- **B. AppKit on the Mac, Views on Windows and Linux.** Best Mac feel; two
  shells to keep in step; Dia's path on the Mac.
- **C. Run the spike on A and B and pick on measured feel.** Costs four
  weeks. (This is what section 5 assumes.)

**D2. Liquid Glass on the Mac.**
- **A. Real `NSGlassEffectView` through a `dunton/` bridge** behind floating
  widgets only, building on Chromium's own `GlassFrame` code. Native look;
  hit-testing and clipping risk to prove in the spike.
- **B. Skia blur** drawn by Views. Zero AppKit, portable, not the real
  material.
- **C. AppKit panels for the floating controls only**, Views for the rest.

**D3. Shared logic language.**
- **A. Keep JS** in the Runtime process; JavaScriptCore on iOS (my
  recommendation; days of work, no new toolchain).
- **B. Rust core with UniFFI** for Swift and Kotlin. Only worth it if the
  UI were Rust. It is not.

**D4. "AI off means gone", strict reading.**
- **A. Separate dynamic library** for `dunton/agent`, loaded on the first
  Run Grant (my recommendation).
- **B. Compiled in, never run.** Simpler; mapped pages exist while off.

**D5. DRM on the Mac.**
- **A. WebKit pane now and a Widevine application now** (my
  recommendation).
- **B. WebKit pane only.** Two sign-ins per site forever.
- **C. Wait for Widevine.** Netflix broken until a grant that may not come.

**D6. Linux at launch.**
- **A. Yes, with Views.** Same code; the one OS where the no-licence DRM
  path works.
- **B. Later.** Does not change the toolkit choice under D1-A; it would
  reopen React Native under D1-B.

**D7. Windows DRM.**
- **A. Widevine when granted, WebView2 pane until then.**
- **B. Spike PlayReady first.** Unknown whether services accept a non-Edge
  client.

**D8. Android.**
- **A. Defer** (my recommendation).
- **B. Thin Kotlin client over the system WebView** early, for Project
  re-entry only.

## 7. Single-lane claims I re-checked

| Claim | Lane | What the primary source says | Verdict |
| --- | --- | --- | --- |
| Chromium has `NSGlassEffectView` integration | astra-blind (toolkits said no inspected Chromium fork references it) | `chrome/browser/ui/views/frame/browser_native_widget_mac.mm` on `main` has `@interface GlassFrameBackgroundView : NSGlassEffectView`, created in `CreateNSWindow()` when `features::IsGlassFrameEnabled()`, guarded by `@available(macOS 26.0, *)`, with the comment "NSGlassEffectView intercepts hit testing even when added below the". My `strings` check found zero hits in the installed Chrome 156 and Helium 0.16 binaries. | **Verified in source, not in shipped binaries.** The code path exists upstream; Dunton can enable and extend it. |
| Helium has an AppKit native-material bridge | astra-blind | `patches/helium/ui/native-frame-materials.patch`: `BASE_FEATURE(kHeliumNativeFrameMaterials, base::FEATURE_DISABLED_BY_DEFAULT)`, pref default false, label "Use native frame materials (experimental)", flag text "May cause UI clarity issues". It replaces the earlier `NSGlassEffectView` frame code with an `NSVisualEffectView` background. | **Verified.** Off by default and it moved away from `NSGlassEffectView`. Dunton owns this decision. |
| GPUI can only float a web view above its content | toolkits | gpui-webview 0.9.0 (wry): "It covers GPUI content in its bounds, including popovers, dialogs, menus and tooltips" without `gpui-fast`; with `gpui-fast` on macOS "GPUI overlays can render above it"; Windows: "Not yet; the WebView covers overlays"; Wayland: "Not supported; run on XWayland"; it "cannot be clipped either". | **Verified, with a softer edge on macOS.** Still fails on Windows and Wayland, and it is wry's view, not Chromium's. |
| Crest does in-process CDP with no port | engine-platform | `crest_engine_agent.cc`: `host_ = content::DevToolsAgentHost::GetOrCreateFor(web_contents()); attached_ = host_ && host_->AttachClient(this);` sends `Input.dispatchMouseEvent`, `Input.dispatchKeyEvent`, `Input.insertText`, `Runtime.evaluate`, `Network.*`, `Emulation.setFocusEmulationEnabled`. No port, no socket. It reads pages with `Runtime.evaluate`, not the accessibility tree. | **Verified.** Dunton should keep Crest's acting path and use `RequestAXTreeSnapshot` for reading. |
| `WebContents::RequestAXTreeSnapshot` exists | engine-platform | `content/public/browser/web_contents.h` on `main`: `virtual void RequestAXTreeSnapshot(AXTreeSnapshotCallback callback, ui::AXMode ax_mode, size_t max_nodes, base::TimeDelta timeout, AXTreeSnapshotPolicy policy) = 0;` "a one-time snapshot of the accessibility tree without changing the accessibility mode". | **Verified.** |
| Kagi ended Orion for Windows and Linux | astra-blind (browser-stacks still had "Windows late 2026") | Kagi blog, 2026-10-02: "Orion is built by a very small team, just a handful of developers"; "Rather than spread a small team across three platforms, we're putting our energy where we can do our best work"; Linux beta stops receiving updates; Windows will not ship from Kagi; both open-sourced. | **Verified.** browser-stacks' Windows date is stale. |
| Dia's ADK exposes a native accessibility tree | ai-browsers | Bundle inspection by the lane (205 headers, `ArcAccessibilityTreeNode`). My quick header listing did not find a `Headers` folder at the path I tried; I did not search further. | **Verified by the lane, not re-checked by me.** Not load-bearing alone: Crest's source proves the in-process path. |

## Sources

Lane reports in `lanes/` and the shared brief. Primary sources I fetched
on 2026-11-07:

- Chromium `browser_native_widget_mac.mm` (main): https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/ui/views/frame/browser_native_widget_mac.mm ; same file at the commit astra cited: https://chromium.googlesource.com/chromium/src/+/005c6a2094b83a0c665fbcca0d3b40e1d6e45f57/chrome/browser/ui/views/frame/browser_native_widget_mac.mm
- Chromium `web_contents.h` (main): https://raw.githubusercontent.com/chromium/chromium/main/content/public/browser/web_contents.h
- Helium native frame materials patch: https://raw.githubusercontent.com/imputnet/helium/main/patches/helium/ui/native-frame-materials.patch
- gpui-webview 0.9.0: https://docs.rs/crate/gpui-webview/latest
- Crest in-process CDP agent: https://raw.githubusercontent.com/pauljoda/Crest/main/CrestEngines/Chromium/Overlay/chrome/browser/ui/crest/crest_engine_agent.cc
- Kagi, Orion for Linux and Windows update: https://blog.kagi.com/update-orion-linux-windows
- Local read-only checks: `strings` on `/Applications/Google Chrome.app` and `/Applications/Helium.app` framework binaries for `NSGlassEffectView` (0 hits each); `/Applications/Crest.app` framework for `Input.dispatchMouseEvent` (present).

All other sources are listed at the end of each lane report.
