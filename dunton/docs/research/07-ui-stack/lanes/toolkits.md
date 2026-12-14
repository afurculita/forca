# Lane: UI toolkits for Dunton's own surfaces

Research round 07, 2026-11-07. Lane owner: toolkit comparison.
Surfaces in scope: sidebar, command box, Project Home, Threads, settings,
moments. Pages stay in Chromium (Helium fork) and WebKit for DRM.

Every claim is marked **[V]** (verified: I read the primary source or
inspected the app bundle on this Mac) or **[U]** (unverified: secondary
source, or inferred). Memory and startup numbers are rare in primary
sources; where only secondary numbers exist I say so.

## 1. Method

- Read the shared brief and the scoped Dunton docs (DUNTON.md surfaces and
  principles, ADR-0038, ADR-0027, ADR-0010, ADR-0031, the DRM research,
  LOG.md).
- Inspected installed apps in `/Applications` read-only: `Info.plist`,
  `Frameworks/`, `otool -L`, `strings` on the main binaries. This is how
  the "what shipped browsers use" section was built. **[V]**
- Fetched primary docs: Chromium accessibility and WebUI docs, Apple
  NSGlassEffectView, Slint README and CHANGELOG, Xilem and Masonry READMEs,
  Qt scene graph and licensing docs, Flutter Impeller and AppKitView docs,
  react-native-macos releases, Compose docs, Tauri docs, GTK blog, WinUI
  repo, AccessKit README, Ardia and Rune READMEs, crates.io API.
- Did not launch any app. Did not read other agents' reports.

## 2. What the shipped browsers and agent apps use (bundle inspection)

All rows below are **[V]** from the bundle on this Mac (macOS 27.2).

| App | Version | Shell / UI toolkit | Engine | Evidence |
| --- | --- | --- | --- | --- |
| **Aside** | 1.0.1022.1 | Chromium fork. The product UI is a bundled MV3 extension ("Aside Browsing Agent" 1.26: `sidepanel.html`, `newtab.html`, `main.html`, React, KaTeX, shiki). Glass is CSS `backdrop-filter: blur()`. A separate **Node.js daemon** (`Aside Daemon.app`, 159 MB binary, native `.node` addons `aside-native.node`, `moss-core.node`) runs agents. | Chrome 154.0.8037.100, bundle id `at.studio.AsideBrowser` | `Frameworks/Aside Framework.framework/.../Libraries/AsideAgentManager/manifest.json`, `.../AsideDaemon/mac-arm64/Aside Daemon.app`, `liquid-glass-*.css`. 1.6 GB on disk. |
| **OpenWork** | 0.18.63 | **Electron** (Electron Framework, Squirrel, Mantle, Helper (GPU/Renderer/Plugin)). | Chromium via Electron | `Frameworks/Electron Framework.framework`. 913 MB on disk. Matches the openwork deep-dive: "Electron desktop or browser-rendered React UI". |
| **Crest** | 0.8.50 | **SwiftUI + AppKit** shell (`CrestChromiumUIProduct.framework` links SwiftUI, AppKit, libswiftMetal) and a **C# NativeAOT** core (`CrestCore.Native.dylib`). Main executable is Chromium's. | Chromium 155.0.8059.84 in-process, Sparkle updater | `otool -L` on `CrestChromiumUIProduct`. 480 MB. Min macOS 26.1. |
| **Ardia** | 0.2.44 | **React Native macOS (Expo SDK 54), legacy architecture**, Hermes, plus SwiftUI and Metal in the host binary. | Chromium 156.0.8078.79 (ArdiaCore layer), WebKit for streaming | `hermes.framework`, `strings` show Expo/react-native, main binary links SwiftUI, Metal, MetalKit, WebKit. 370 MB. |
| **Dia** | 1.56.0 | **AppKit** (ArcCore, GRDB, Lottie, Sentry). Binary still contains SwiftUI symbols, but the Browser Company's letter says the Mac UI is AppKit only. | Chromium (libvk_swiftshader, libaperitif present) | `otool -L`, 21 `NSVisualEffectView` refs, 3 `glassEffect`, no `NSGlassEffectView`. 1.2 GB. |
| **Arc** | 1.171.0 | AppKit + SwiftUI (722 SwiftUI strings), Lottie, gRPC, Firebase. | Chromium | 16 `NSVisualEffectView` refs, no `NSGlassEffectView`. 871 MB. |
| **Comet** | 155.0.8059.148 | Plain Chromium Views (Perplexity fork). | Chromium 155 | Only `Comet Framework.framework`. 1.4 GB. |
| **Helium** | 0.16.2.1 | Plain Chromium Views (Dunton's base). | ungoogled-chromium | Only `Helium Framework.framework`; `AXPlatformNodeCocoa` present; **no `NSGlassEffectView` reference**. 342 MB. |
| **Zen** | 1.22b | Firefox/Gecko front end (XUL/HTML). | Gecko | `libmozglue`, `libnss3`. 573 MB. |
| **Raycast** | 2.11.1 | AppKit. **Uses `NSGlassEffectView`** (the only inspected app that does). | n/a | `strings` hit. Min macOS 26. |
| **Warp** | 2026.07 | Rust (cargo/rustc strings), Metal/MetalKit, AppKit. | n/a | `otool -L`. 447 MB. |

What this says:

- Every indie Chromium browser on this Mac keeps Chromium's process model and
  puts a **native Apple shell** around the page view: AppKit (Dia), SwiftUI
  (Crest), React Native over AppKit (Ardia). None uses a custom GPU toolkit. **[V]**
- Aside and OpenWork, the two "agent" apps, are **web UI**: an extension in
  a Chromium fork, and Electron. Aside pays for that with a second runtime
  (a Node daemon). This is the design ADR-0038 §3 rules out. **[V]**
- No shipped Chromium browser here uses the native Liquid Glass view yet.
  Raycast does. **[V]**
- One live observation: Crest was running during this session with about 18
  renderer helpers; its browser process showed 1.22 GB RSS. That is a
  many-tabs number, not a shell number. **[V, not controlled]**

## 3. The matrix

Three tables, same 15 rows. Gate columns come from ADR-0038 §4: budgets,
host a Chromium page in the same window, VoiceOver, IME, headless by agent.

### 3a. Drawing, idle, memory, startup

| Toolkit | How it draws (GPU path) | Idle behaviour | Measured memory | Startup |
| --- | --- | --- | --- | --- |
| **Chromium Views + Skia** | Views paint with Skia into `ui::Layer`s; `ui::Compositor` "handles GPU painting for the browser" and feeds cc → Viz, the same GPU process as pages. UI GPU raster is behind a feature flag (`IsUiGpuRasterizationEnabled`). **[V, source header]** | cc commits only on damage; no frame when nothing changes. **[U, standard cc behaviour]** | Adds **no process** and no second text or GPU stack; the UI lives in the browser process Dunton already pays for. **[V by construction]** Helium bundle 342 MB on disk. **[V]** | Same as the browser; a Views bubble is a native widget, well under 50 ms once the browser is up. **[U]** |
| **AppKit** | Core Animation layers composited by WindowServer on the GPU; drawing via CoreGraphics or Metal layers. **[U, platform knowledge]** | Draws nothing when nothing changes. **[U]** | Smallest of all: the framework is already in memory system-wide. Dia chose AppKit for speed. **[V letter]** | Instant; Dia and Arc ship on it. **[V]** |
| **SwiftUI (macOS)** | Backed by AppKit views and CA layers. **[U]** | Same as AppKit, but diffing cost on state change. | No primary numbers. The Browser Company: "any use of SwiftUI (on Mac specifically) consistently regressed performance." **[V letter]** Crest ships on it anyway. **[V]** | OK for small surfaces. **[U]** |
| **WinUI 3** | XAML on Windows.UI.Composition / DirectX. **[U]** | Composition is retained; idle is fine. **[U]** | Microsoft's own migration doc (SDK 1.5): WinUI 3 apps have slower startup, more RAM and larger installs than UWP; no numbers. **[V]** | Slower than UWP per Microsoft. **[V]** |
| **GTK 4** | GSK renderers: NGL (GL) and Vulkan, unified code, per-node shaders. On macOS only GL; "Metal and DirectX" are listed only as possible future targets. **[V blog]** | Frame clock; idle draws nothing. **[U]** | No primary numbers. | Fast on Linux. **[U]** |
| **GPUI** | Own renderer: Metal on macOS, Win32/DirectWrite on Windows, Wayland/X11 on Linux. **[V brief]** gpui 0.2.2 on crates.io, 2026-10-30. **[V]** | Redraws on invalidation. **[U]** | Zed 1.0 idle: 180–222 MB and 0.4–0.6 s cold start in secondary posts, methods unpublished; GPUI's share not isolated. **[U]** | See left. |
| **Rune** | Own Metal renderer, one draw call per frame. **[V brief]** README: "macOS, Windows, Linux and the web". **[V]** | "Draws nothing when idle." **[V brief]** | Self-reported idle window ~70 MB, 0.85 % CPU. **[V brief, self-reported]** | Not published. |
| **Slint** | Three renderers: FemtoVG (OpenGL ES 2 / WGPU), Skia (Metal on Apple, Vulkan/D3D elsewhere, WGPU variants), software. 1.18.1, 2026-09-21. **[V README, CHANGELOG, crates.io]** | Winit event loop; redraw on request. **[U]** | No desktop numbers in primary sources; 1.18.0 "Reduced the size, compile time, and memory usage of the generated code." **[V]** | Not published. |
| **Xilem / Masonry** | Vello + wgpu (Metal via wgpu on macOS). **[V README]** "Experimental." **[V]** crates.io still at 0.4.0 from 2025-10-29 while the repo moves (MSRV 1.96). **[V]** | Redraw on request. **[U]** | None published. | None published. |
| **Qt Quick** | Scene graph over RHI: "Direct3D 11 for Windows, Metal for macOS, OpenGL elsewhere"; Vulkan/D3D12 selectable. Batching, retained GPU geometry. **[V docs]** | Frame starts only when `QQuickItem::update()` is called by a change or animation; threaded loop paced by vsync; a 5 ms GUI timer backs `requestUpdate`. **[V docs]** | No primary numbers. Qt Quick hello-world is commonly tens of MB. **[U]** | Fast once QML is compiled; QML JIT adds to first frame. **[U]** |
| **Flutter** | Impeller, on by default on macOS/Windows/Linux since 3.47; Metal on Apple, Vulkan on Android. **[V docs]** | Frames only when scheduled. **[U]** | Secondary posts: 100–200 MB RSS for a bare macOS window; one real app 200–230 MB. No rigorous primary number. **[U]** | ~200–420 ms cold in the same posts. **[U]** |
| **React Native (macOS/Windows/iOS)** | No own renderer: RN macOS creates **AppKit NSViews**; RN Windows creates WinUI/Composition visuals. Hermes JS runs the app logic. **[U for macOS internals; V that Ardia links AppKit, SwiftUI, Metal, Hermes]** | Native views idle fine; the JS runtime stays resident and any JS timer wakes it. Ardia claims "under half a percent of CPU with a tab open". **[V README, self-reported]** | No primary numbers. Hermes + bridge is tens of MB. **[U]** | JS bundle load adds to first frame. **[U]** |
| **Compose Multiplatform** | Skia via Skiko on the JVM (desktop) and onto a CAMetalLayer on iOS. **[U; JetBrains says "hardware-accelerated" V]** | Compose redraws on state change. **[U]** | JVM desktop apps commonly 150–300 MB. **[U]** Desktop needs JDK 11+ because of Skia bindings' memory scheme. **[V docs]** | JVM start; seconds, not ms. **[U]** |
| **Tauri** | System web view: WKWebView (macOS, iOS), WebView2 (Windows), webkit2gtk (Linux), Android WebView. **[V docs]** | Web view idle. | Careful 2026 tests: Tauri 109 MB vs Electron 128 MB idle; another 142 vs 149 MB on Windows. Older "5×" claims disputed. **[U, secondary]** | Web view spin-up. **[U]** |
| **Chromium WebUI / Electron** | Blink in a renderer process; "a new renderer is created to load the URL". **[V explainer]** | Renderer idles, but exists. | **One renderer process per surface**; this is what ADR-0038 forbids. OpenWork is Electron. **[V]** | Page load. |

### 3b. Platform fit: screen readers, IME, foreign views, Liquid Glass, animation, platforms

| Toolkit | Screen readers | Input methods | Host Chromium's page view (NSView/HWND) in the same window | Liquid Glass | Animation quality | Platforms (desktop / iOS / Android) |
| --- | --- | --- | --- | --- | --- | --- |
| **Chromium Views + Skia** | Each View gets a `ViewAccessibility` → `AXPlatformNode`; merged with the web tree; NSAccessibility on macOS, IAccessible2/UIA on Windows, ATK on Linux. **[V docs]** `AXPlatformNodeCocoa` present in Helium. **[V]** | Chromium's own `ui::InputMethod`; it is what the omnibox uses today, dead keys and diacritics included. **[U but in daily use]** | **Native**: `views::WebView` is how Chrome shows every tab. Focus, keyboard and scroll are already right. **[V by Chrome itself]** | Not native. No `NSGlassEffectView` in Helium, Comet or Crest's Chromium. **[V strings]** Options: a `dunton/` patch that puts an `NSGlassEffectView` behind a Views widget, or Skia blur. **[U]** | Views animations + cc; Skottie (Lottie in Skia) exists in Chromium. **[U]** | Windows, macOS, Linux, ChromeOS. **Not iOS** (Chrome iOS is UIKit/SwiftUI), not Android. **[U, well known]** |
| **AppKit** | Native NSAccessibility. **[V platform]** | `NSTextInputClient`; best possible. | **Native**: Chromium's `RenderWidgetHostViewMac` is an NSView; Dia (AppKit) and Crest (via a C ABI) host it. **[V bundles + brief]** | **Native `NSGlassEffectView` and `NSGlassEffectContainerView`, macOS 26+.** Container "efficiently merges descendant glass effect views". Raycast ships it. **[V Apple docs, strings]** | Core Animation; Lottie available (Dia, Arc bundle it). **[V]** | macOS only. |
| **SwiftUI** | Native. | Native. | `NSViewRepresentable`; Crest does exactly this with Chromium's WebContents view. **[V]** | Native `.glassEffect()`, plus `glassEffectID`/union that AppKit lacks. **[U, third-party note]** | Good; spring system. | macOS, **iOS first-class**, no Windows/Linux (TBC ported it privately). **[V brief]** |
| **WinUI 3** | UIA, Narrator. **[U]** | TSF. **[U]** | No `HwndHost` like WPF. XAML Islands go the other way (XAML inside Win32). A child HWND can be placed over XAML with airspace limits; Microsoft docs on islands warn about sizing, focus and input wiring. **[V docs for islands; U for the reverse]** | n/a (Fluent/Mica). | Composition animations; good. | Windows 10 1809+ only. **[V]** |
| **GTK 4** | AT-SPI on Linux. **AccessKit backend merged in GTK 4.18, opt-in**, "first time GTK apps can be made accessible on Windows and macOS". **[V GTK blog]** | GtkIMContext. **[U]** | No documented way to embed an NSView or HWND into a GTK 4 widget tree; GtkGLArea exists, foreign native views do not. **[U]** | None. | Fine. | Linux first; macOS and Windows ports; no iOS/Android. |
| **GPUI** | Upstream depends on AccessKit (`accesskit.workspace = true` in `crates/gpui/Cargo.toml`). **[V]** Whether Zed reads correctly in VoiceOver is not documented; no primary statement found. **[U]** | Own IME handling on macOS; works in Zed. **[U]** | **Overlay only.** `gpui-webview` 0.9.0 (wry) "will render on top of the GPUI window, any GPUI elements behind the WebView bounds will be covered", macOS and Windows only. Same sibling-NSView trick would be needed for Chromium's view: no z-order with GPUI content, popups and glass over the page are impossible. **[V crate README via search; U for Chromium]** | Emulated. Rio (winit fork) shows a window-level `NSGlassEffectView` wrap is possible. **[U]** | Good; Zed's UI. | macOS, Windows, Linux; iOS only via a community 0.1 crate; no Android. **[V brief]** |
| **Rune** | **None.** No AccessKit in `Cargo.toml`; only a planned hook. **[V]** | winit IME. **[V brief]** | No documented way. **[V brief]** | Emulated. | Springs built in. | macOS, Windows, Linux, web claimed. **[V README]** |
| **Slint** | AccessKit since 1.1; 1.17 added orientation, live-region and landmark roles. **[V brief + CHANGELOG]** | winit; 1.17 fixed Android IME; 1.18 `repeat` flag for held keys. **[V]** Dead keys untested here. | No documented native-view embedding. Winit window; overlay trick only. **[U]** | Emulated. | Declarative animations, fine. | Windows, macOS, Linux, **iOS (Metal rendering, UIScene, 120 Hz fixed in 1.18.x) and Android (Rust)**, WebAssembly, MCU. **[V CHANGELOG]** |
| **Xilem / Masonry** | AccessKit. **[V]** | Parley text stack; IME not documented. **[V README]** | None. | Emulated. | Early. | Desktop via winit; Android "not yet generally usable"; no iOS. **[V]** |
| **Qt Quick** | Qt bridges to platform APIs; separate docs for Qt Quick items. **[V, generic]** | Mature IME (Qt Virtual Keyboard is GPL-only). **[V licensing]** | `QWindow::fromWinId` wraps a foreign native window and embeds it "if the platform supports it"; anything beyond re-parenting is "incidental, highly platform dependent and untested". **[V docs]** Foreign window inside a Qt Quick scene = separate native window, no z-order with Quick items. **[U]** | Emulated. | Excellent (states, transitions, shader effects). | Windows, macOS, Linux, iOS, Android. **[U, well known]** |
| **Flutter** | macOS VoiceOver supported; Windows via NVDA/Narrator; Linux Orca only mentioned. **[V docs]** | Native text input plugin. **[U]** | `AppKitView` with **hybrid composition** on macOS, "an expensive operation", gestures "not yet available on macOS", widget paints nothing until the NSView is ready. **[V docs]** No Windows platform views. **[U]** | Emulated (third-party `fresnel_macos`). **[U]** | Very good; Impeller shaders. | macOS, Windows, Linux, **iOS, Android**, web. **[V]** |
| **React Native** | Native, because the views are AppKit/WinUI. **[U]** | Native. | **Native**: any NSView can be an RN component; Ardia hosts "Chrome tabs hosted in our views". **[V README]** | `expo-glass-effect`: **iOS 26 only**, falls back to plain View elsewhere; on macOS you wrap `NSGlassEffectView` yourself. **[V docs]** | RN `Animated`/Reanimated; Ardia had to skip Reanimated on the legacy arch. **[V]** | react-native-macos 0.83.0 (2026-09-30, syncs RN 0.83.10); react-native-windows Fabric-only since 0.82; iOS and Android first-class; **no Linux**. **[V releases + brief]** |
| **Compose Multiplatform** | macOS "fully supported"; Windows via Java Access Bridge (off by default); **Linux not supported**. **[V docs]** | JVM/AWT IME. **[U]** | `UIKitView` on iOS; `SwingPanel` on desktop. Hosting an NSView inside the AWT window hierarchy is unsupported territory. **[U]** | Emulated. | Good. | Android, iOS, desktop JVM all **Stable**; web Beta. **[V]** |
| **Tauri** | Web a11y of the platform web view. | Web view. | No; a Chromium view beside a WKWebView is two engines in one window. | CSS. | CSS. | Desktop + iOS + Android. **[V]** |
| **Chromium WebUI / Electron** | Blink a11y, merged into the browser tree. **[V docs]** | Blink. | n/a (it is Chromium) | CSS `backdrop-filter` (Aside). **[V]** | CSS/Lottie. | Same as Chromium. |

### 3c. Licence, maturity, vendor risk, AI-agent fit

| Toolkit | Licence | Maturity / vendor risk | Can agents write it? (training data) | Headless test harness | Hot reload |
| --- | --- | --- | --- | --- | --- |
| **Chromium Views + Skia** | BSD-3. | Google-maintained for 15+ years. Risk is **rebase cost**: every Dunton patch in `dunton/` is touched on each Chromium bump (ADR-0027). | C++ in a huge tree; lots of Chromium code in training data; the hard part is the **build**: hours per full build on a Mac, which stretches every agent loop. **[U]** | `views_unittests`, `interactive_ui_tests`, `browser_tests`, UI DevTools, pixel tests. **[U, standard Chromium]** | No. |
| **AppKit** | Apple SDK terms. | 25 years; Apple-only. | Swift/ObjC: very large training set. | XCTest + XCUITest via `xcodebuild test`, Accessibility Inspector. **[U]** | No (previews only in SwiftUI). |
| **SwiftUI** | Apple SDK. | Apple; performance regressions on Mac per TBC. **[V]** | Largest Apple training set. | XCTest; previews. | Xcode previews. |
| **WinUI 3** | MIT; "not yet ready to accept code contributions". **[V]** | Microsoft; Windows only. | C#/C++ XAML; good training data. | WinAppDriver (UIA). **[U]** | XAML Hot Reload in VS. **[U]** |
| **GTK 4** | LGPL-2.1. | GNOME; macOS/Windows are second-class. | C with bindings; medium. | Broadway/headless backends. **[U]** | No. |
| **GPUI** | Apache-2.0. **[V]** | 0.2.x, pre-1.0, frequent breaks; Zed hit 1.0 in April 2026 (the editor, not the crate). **[V crates.io; U Zed]** Takes PRs. | Rust; GPUI code is mostly Zed itself; moderate training data. | `TestAppContext` simulates input; no documented headless PNG. **[V brief]** gpui-component adds "headless UI integration testing". **[V]** | No. |
| **Rune** | MIT. **[V]** | Pre-release, "Pin a rev of `dev`", "We don't take pull requests", one author. **[V]** | Rust; tiny corpus; README is written for coding agents. **[V]** | **Best in class**: "render to PNG, dump the element tree and drive it with scripted input." **[V]** | No. |
| **Slint** | Your choice: Royalty-free (attribution), GPLv3, or commercial. **[V]** Dunton's browser is GPL-3-covered anyway (ADR-0027), so GPLv3 Slint is clean. | 1.x "stable API"; SixtyFPS GmbH (small company). **[V]** | `.slint` DSL + Rust/C++/JS/Python; small corpus. Ships an **MCP server** and a live-preview. **[V CHANGELOG]** | `i-slint-backend-testing`: `ElementHandle::find_by_accessible_label`, click/drag/scroll; `SLINT_BACKEND=headless` software raster + screenshots. **[V docs]** | Live preview. **[V]** |
| **Xilem / Masonry** | Apache-2.0. **[V]** | "Experimental." Linebender, volunteer-driven. **[V]** | Rust; small corpus. | `masonry_testing` harness. **[V]** | No. |
| **Qt Quick** | LGPLv3 for Qt Quick core; GPL-only: Qt Quick 3D, Timeline, Qml Compiler, Virtual Keyboard; commercial available. **[V]** Fine under Dunton's GPL-3 release posture. | 30 years; The Qt Company steers licensing. | QML + C++; very large corpus. | Qt Quick Test, `QT_QPA_PLATFORM=offscreen`. **[U]** | QML hot reload via tools. **[U]** |
| **Flutter** | BSD-3. **[U]** | Google; desktop is behind mobile (AppKitView gaps). **[V]** | Dart; very large corpus. | **Best mainstream loop**: `flutter test` widget tests headless, golden screenshots, `integration_test`. **[U]** | Yes, stateful. |
| **React Native** | MIT. **[V]** | Two upstreams (Meta + Microsoft forks); Ardia was stuck on 0.81 legacy arch. **[V]** | TS/React: the largest corpus of all. | Jest + react-test-renderer; Maestro/Detox for E2E (iOS best). **[U]** | Fast Refresh. |
| **Compose Multiplatform** | Apache-2.0. **[V]** | JetBrains; stable on all three main targets. **[V]** | Kotlin; large corpus. | `runComposeUiTest` headless. **[U]** | Compose Hot Reload. **[U]** |
| **Tauri** | MIT/Apache. **[U]** | v2; small core team. | Rust + web: huge corpus. | `tauri-driver`: "only Windows and Linux are supported on desktop, as macOS has no WKWebView driver tool"; macOS needs the WebdriverIO in-app server or CrabNebula's paid fork. **[V]** | Vite HMR. |
| **Chromium WebUI / Electron** | BSD / MIT. | Mature. | Best corpus; Playwright. | Playwright, Chromium `browser_tests`. | Yes. |

## 4. Verdict per toolkit

Gates: (1) budgets, (2) Chromium page in the same window, (3) VoiceOver,
(4) IME, (5) headless by agent.

1. **Chromium Views + Skia — passes 2, 3, 4 by construction; 1 and 5 with no new stack.** It already *is* a GPU UI: Skia into cc into Viz on the GPU process the pages use. Zero extra processes, zero second text stack, screen reader tree already merged with the web tree. Costs: C++, long builds, and every patch rides the rebase. Liquid Glass is not native; it needs a small macOS patch (an `NSGlassEffectView` behind the toolbar widget) or Skia blur. Verdict: **the floor. Any other choice must beat it on something the founder values more than the rebase cost.**
2. **AppKit — the best Mac answer, and the one Dia chose for speed.** Native glass, native a11y, native IME, hosts Chromium's NSView directly (Dia, Crest prove it). Fails only cross-platform: Windows needs a second shell (TBC's answer was Swift on WinUI with their own toolchain team). Verdict: **best feel on macOS; pair it with Views or WinUI elsewhere.**
3. **SwiftUI — fine for small floating surfaces, not the whole shell.** Crest ships a SwiftUI shell; TBC moved off it for speed. Verdict: **use for iOS; on Mac only where measured.**
4. **GPUI — the strongest Rust GPU option, but the Chromium view can only float above it.** AccessKit is a dependency, not a proven VoiceOver experience. Pre-1.0. Verdict: **worth the spike only if the overlay limit (no popups or glass over the page) is acceptable; it is not for a sidebar-beside-page product.**
5. **Slint — the most complete Rust toolkit: 1.x API, AccessKit, headless testing by accessible label, iOS and Android, an MCP server for agents.** Same foreign-view problem as GPUI, a DSL with little training data, and a small vendor. Verdict: **second Rust choice; same overlay limit.**
6. **Rune — fails gate 3 today (no AccessKit at all), one author, no PRs.** Its headless PNG + element-tree loop is the model for how Dunton should test whatever it picks. Verdict: **no, but copy the testing idea.**
7. **Xilem/Masonry — experimental, crates a year stale.** Verdict: **no.**
8. **Qt Quick — technically the best "foreign" GPU toolkit (Metal RHI, render-on-change, batching, a11y, iOS/Android), and its GPL modules are fine under Dunton's GPL-3 posture.** But foreign windows are "untested" by Qt's own words, and it adds a 30 MB+ runtime and a second text stack. Verdict: **no for a Chromium host.**
9. **Flutter — the best agent loop (hot reload, headless widget tests, goldens) and real iOS/Android.** But `AppKitView` is "expensive", gestures over it are missing on macOS, and the engine is a second renderer and text stack of 100 MB-class. Verdict: **no for the Browser; a candidate for the iOS app only if SwiftUI is rejected.**
10. **React Native (macOS) — Ardia proves it ships, and because the views are AppKit, a11y, IME, hosting and glass are all native.** Cost: a resident JS runtime, two lagging upstreams, legacy-arch traps, no Linux. Verdict: **the only cross-platform option that keeps native views; viable if Linux is dropped and the JS runtime fits the idle budget.**
11. **WinUI 3 — Windows only; Microsoft itself says slower and heavier than UWP.** Verdict: **only as the Windows half of a per-OS shell.**
12. **GTK 4 — Linux only in practice; macOS a11y is opt-in and new.** Verdict: **no.**
13. **Compose Multiplatform — JVM on the desktop, no Linux a11y.** Verdict: **no.**
14. **Tauri — a second web engine (WebKit) beside Chromium, no macOS WebDriver.** Verdict: **no.**
15. **Chromium WebUI / Electron — what Aside and OpenWork do; a renderer process per surface.** Breaks ADR-0038 §3 by definition. Verdict: **no for the Browser; it stays the Dunton for Chrome stack.**

## 5. What the comparison says, in one place

- **"GPU UI" is already true of Chromium's own toolkit.** Views draws through Skia and the Viz compositor on the GPU process. Nothing else gets a GPU UI for free; every Rust or Dart option adds a second GPU context and text stack to the window.
- **Hosting Chromium's page view is the gate that kills the Rust GPU toolkits.** GPUI, Slint, Rune and Xilem draw into one Metal layer; a foreign NSView can only sit above it (gpui-webview's README says so plainly). A sidebar beside a page is fine; a glass command box or popup *over* the page is not. AppKit, SwiftUI, React Native and Views have no such limit.
- **Screen readers split the field.** Native toolkits and Views pass. GPUI and Slint carry AccessKit; Rune has nothing. Flutter and Compose pass on macOS; Compose fails on Linux.
- **Liquid Glass is native only through AppKit (`NSGlassEffectView`) or SwiftUI.** Every other toolkit emulates it with blur, including Chromium itself today (no inspected Chromium fork references the class).
- **Agents write TypeScript, Swift, Dart and C++ well; `.slint`, GPUI and Rune have thin corpora.** Only Rune, Slint and Flutter document a real headless loop; Views has Chromium's harnesses but hours-long builds.
- **iOS is a separate WebKit shell whatever is picked.** SwiftUI is the natural choice there; the plain-JS protocol and domain packages are what gets shared (brief).

## 6. Open points for the spike

1. Measure, do not read: a Views bubble, an AppKit panel, and a GPUI window
   each beside a live Helium page on the slowest supported Mac (idle CPU,
   RSS delta, first frame). No primary memory numbers exist for any of the
   Rust toolkits or Flutter on macOS.
2. Check whether a `dunton/` patch can put an `NSGlassEffectView` behind
   the Views toolbar without breaking Chromium's Core Animation layer tree.
3. Decide whether Linux is a launch target. If it is, React Native is out.
4. Verify VoiceOver on Zed (GPUI) by hand; no primary source states it.

## Sources

Local inspection (read-only, this Mac): `/Applications/{Aside,OpenWork,Crest,Ardia,Dia,Arc,Comet,Helium,Zen,Raycast,Warp}.app` via `Info.plist`, `otool -L`, `strings`, `ls`.

- Chromium accessibility overview: https://chromium.googlesource.com/chromium/src/+/main/docs/accessibility/overview.md
- Chromium Views overview: https://chromium.googlesource.com/chromium/src/+/main/docs/ui/views/overview.md
- Chromium WebUI explainer: https://chromium.googlesource.com/chromium/src/+/main/docs/webui/webui_explainer.md
- `ui::Compositor` header ("handles GPU painting for the browser"): https://chromium.googlesource.com/chromium/src/+/00b1750b7cc977e46ff486e2543f45dc706040a6/ui/compositor/compositor.h
- Apple NSGlassEffectView: https://developer.apple.com/documentation/appkit/nsglasseffectview ; container: https://developer.apple.com/documentation/appkit/nsglasseffectcontainerview
- Rio winit fork glass wrapper (secondary): https://docs.rs/crate/rio-window/0.5.14/source/src/platform_impl/macos/glass.rs
- WinUI repo: https://github.com/microsoft/microsoft-ui-xaml ; WinUI 3 vs UWP startup/RAM (Microsoft, SDK 1.5): https://learn.microsoft.com/es-es/windows/apps/windows-app-sdk/migrate-to-windows-app-sdk/what-is-supported ; XAML Islands hosting: https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/xaml-islands/using-the-xaml-hosting-api
- GTK renderers: https://blog.gtk.org/2024/01/28/new-renderers-for-gtk/ ; GTK AccessKit backend (4.18): https://blog.gtk.org/2025/05/12/an-accessibility-update/
- GPUI crate: https://crates.io/api/v1/crates/gpui ; gpui Cargo.toml (accesskit dep): https://raw.githubusercontent.com/zed-industries/zed/main/crates/gpui/Cargo.toml ; gpui-component: https://github.com/longbridge/gpui-component ; gpui-webview 0.9.0: https://docs.rs/crate/gpui-webview/latest ; Zed 1.0 (secondary): https://phoronix.com/news/Zed-1.0-Released
- Rune: https://github.com/anomalyco/rune ; Cargo.toml: https://raw.githubusercontent.com/anomalyco/rune/dev/Cargo.toml
- Slint README: https://github.com/slint-ui/slint ; CHANGELOG: https://raw.githubusercontent.com/slint-ui/slint/master/CHANGELOG.md ; releases: https://github.com/slint-ui/slint/releases ; testing backend: https://docs.rs/i-slint-backend-testing ; crates.io: https://crates.io/api/v1/crates/slint
- Xilem: https://github.com/linebender/xilem ; Masonry: https://github.com/linebender/xilem/blob/main/masonry/README.md ; crates.io: https://crates.io/api/v1/crates/xilem
- Qt scene graph: https://doc.qt.io/qt-6/qtquick-visualcanvas-scenegraph.html ; renderer: https://doc.qt.io/qt-6/qtquick-visualcanvas-scenegraph-renderer.html ; licensing: https://doc.qt.io/qt-6/licensing.html ; QWindow::fromWinId: https://doc.qt.io/qt-6/qwindow.html ; accessibility: https://doc.qt.io/qt-6/accessible.html
- Flutter Impeller: https://docs.flutter.dev/perf/impeller ; macOS platform views: https://docs.flutter.dev/platform-integration/macos/platform-views ; AppKitView: https://api.flutter.dev/flutter/widgets/AppKitView-class.html ; assistive tech: https://docs.flutter.dev/ui/accessibility/assistive-technologies ; memory posts (secondary): https://devmil.de/2026/06/30/2026-06-30-Desktop-framework-comparison/ , https://dev.to/johalputt/comparison-tauri-20-vs-flutter-40-desktop-for-cross-platform-app-performance-5cng
- react-native-macos: https://github.com/microsoft/react-native-macos ; releases: https://github.com/microsoft/react-native-macos/releases ; expo-glass-effect: https://docs.expo.dev/versions/latest/sdk/glass-effect/
- Ardia: https://github.com/mantrakp04/ardia
- Compose Multiplatform: https://github.com/JetBrains/compose-multiplatform ; stability: https://kotlinlang.org/docs/multiplatform/supported-platforms.html ; desktop a11y: https://kotlinlang.org/docs/multiplatform/compose-desktop-accessibility.html
- Tauri start: https://v2.tauri.app/start/ ; webviews: https://v2.tauri.app/reference/webview-versions/ ; WebDriver: https://v2.tauri.app/develop/tests/webdriver/ ; memory (secondary): https://betterstack.com/community/guides/scaling-nodejs/tauri-vs-electron-vs-deno-vs-electrobun/ , https://github.com/tauri-apps/tauri/issues/5889
- AccessKit: https://github.com/AccessKit/accesskit
- Zed memory posts (secondary, unverified): https://falcao.org/posts/zed-1-0/ , https://noqta.tn/en/news/zed-editor-1-0-stable-rust-ai-coding-2026
