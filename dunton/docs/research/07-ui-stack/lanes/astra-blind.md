**My recommendation is Chromium Views/Skia for all three desktop shells, with a small AppKit bridge for Mac materials. Build iOS separately with UIKit, selective SwiftUI, and WebKit.**

This gives Dunton the strongest starting position against its performance budget without making a one-founder team maintain three desktop UI implementations.

**Evidence labels:** **Verified** means primary documentation, source code, or an installed application was inspected. **Unverified** means an inference, an untested outcome, or an undisclosed implementation. Recommendations and scores are judgments, not benchmark results. Facts carried from the supplied brief are identified explicitly.

This review remained read-only and blind to the other round-07 reports.

## 1. Recommended stack per surface

| Surface | Recommendation | Why |
|---|---|---|
| **Mac shell** | **Chromium Views/Skia**, plus thin Objective-C++/AppKit integration for native glass, menus, and window behavior. | Reuses the chosen browser’s page-hosting machinery. Native materials already coexist with Views in Chromium and Helium. **Verified foundation; Dunton performance unverified.** |
| **Windows shell** | **The same Views/Skia components**, using Chromium’s Windows integration. | Avoids introducing a separate WinUI application around an already complete browser host. **Recommendation.** |
| **Linux shell** | **The same Views/Skia components**, retaining Chromium’s Wayland/X11 integration. | Maximizes desktop reuse while preserving the existing browser’s input and accessibility paths. **Recommendation.** |
| **iOS app** | **UIKit for browser containment, navigation, and demanding lists; SwiftUI for bounded forms and secondary surfaces; WKWebView for pages.** | Gives the mobile app native behavior without forcing desktop Views onto iOS. **Recommendation.** |
| **Chrome extension** | **Keep HTML/CSS and JavaScript ES modules**, behind the Dunton Protocol. | Preserves the implemented MV3 surface and avoids a framework migration unrelated to the platform decision. **Verified current implementation; recommendation to retain it.** |
| **Shared logic** | **Keep the existing JS ESM Project/Runtime services initially. Share versioned contracts, fixtures, and generated native clients.** | Shares product meaning without adding a JavaScript renderer to every native surface. Do not combine UI selection with a wholesale Runtime rewrite. **Recommendation.** |
| **Computer use** | **A narrow native C++ Browser Core adapter over Chromium accessibility and page-input facilities.** | Avoids the extension/relay path while keeping exact targets under Browser Core authority. **Verified underlying facilities; adapter performance unverified.** |
| **Mac DRM** | **Lazy, Profile-isolated WKWebView mode for tested protected sites; Safari fallback. Pursue licensed Widevine separately.** | Fits the requested dual-engine direction without promising universal streaming compatibility. **Recommendation; service coverage unverified.** |
| **Windows DRM** | **Licensed Widevine in the Chromium host; Edge fallback. Evaluate WebView2 only as a separate compatibility spike.** | Edge’s PlayReady support does not establish equivalent support in a custom Chromium fork or every WebView2 configuration. **Verified distinction; Dunton playback unverified.** |
| **Linux DRM** | **Licensed Widevine, with an external supported-browser fallback until validated.** | Gives a supportable distribution path. Do not make compatibility depend on extracted ChromeOS components or impersonation. **Recommendation.** |
| **iOS DRM** | **WebKit/FairPlay path, tested per service.** | Keeps normal browsing and protected playback within the selected Apple engine. **Recommendation; exact service support unverified.** |
| **Android, later** | **Kotlin/Jetpack Compose around a Chromium Android host.** | Shares contracts while retaining Android’s native UI and engine integration. **Recommendation; defer implementation.** |

**Verified:** Chromium’s `views::WebView` already hosts an existing `WebContents` through `NativeViewHost`. Its input architecture covers platform events, focus, and IME. This is much more relevant than whether a toolkit can display an ordinary system webview. [WebContents hosting](https://raw.githubusercontent.com/chromium/chromium/main/ui/views/controls/webview/webview.h), [input architecture](https://raw.githubusercontent.com/chromium/chromium/main/docs/ui/input_event/index.md).

**Verified:** Helium contains an experimental AppKit native-material bridge. Chromium also has `NSGlassEffectView` integration. **Unverified:** whether that integration delivers Dunton’s particular floating controls within budget. It does not prove one GPU context, free blur, or zero WindowServer overhead. [Helium patch](https://raw.githubusercontent.com/imputnet/helium/main/patches/helium/ui/native-frame-materials.patch), [Chromium implementation](https://chromium.googlesource.com/chromium/src/+/005c6a2094b83a0c665fbcca0d3b40e1d6e45f57/chrome/browser/ui/views/frame/browser_native_widget_mac.mm).

My proposed division is simple: native front ends render snapshots and issue typed commands. Runtime retains storage, grants, and receipts. Browser Core retains browser identity and effects. Existing JavaScript Runtime code cannot simply be shipped as an iOS background sidecar; mobile needs its own supported execution and storage adapter.

For computer use, validate **both the Run Grant and exact Browser Lease at execution time**. Bind element references to the document generation. Reject stale references after navigation. Batch actions only while their authority remains valid. Route agent input to the leased page, so it cannot accidentally invoke privileged browser shortcuts.

“AI off means gone” needs a separate loading boundary. Use an optional native computer-use module and lazy executor/provider loading. A disabled button or dormant thread does not satisfy it. Keep normal browser accessibility available when AI is off.

For WebKit DRM mode, route before navigation, preserve Profile isolation, and expect a separate sign-in. Do not silently copy cookies or replay submitted forms across engines. Its page processes must appear in total browser measurements, even though they are not Dunton UI renderers.

## 2. Weighted scoring matrix

These scores assess suitability **inside the chosen Helium browser**, not general framework quality.

**All scores are unverified engineering judgments.** Five is strongest. One is weakest. “Speed” means confidence in meeting the budget, not a measured result.

| Criterion | Weight |
|---|---:|
| **S:** Golden-rule speed and memory | 25% |
| **G:** GPU rendering/composition capability | 5% |
| **X:** Cross-OS reach, including iOS | 10% |
| **A:** Accessibility and IME | 12% |
| **H:** Hosting the actual Helium/Chromium page | 15% |
| **T:** Agent buildability, debugging, and headless testing | 10% |
| **M:** Maturity and vendor risk | 10% |
| **D:** Liquid Glass and animation fidelity | 5% |
| **C:** Cost for one founder plus agents | 8% |
| **Total** | **100%** |

Weighted result = sum of each score multiplied by its percentage weight.

| Candidate | S | G | X | A | H | T | M | D | C | /5 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Chromium Views/Skia** | 5 | 5 | 3 | 5 | 5 | 3 | 5 | 4 | 4 | **4.47** |
| **AppKit** | 5 | 4 | 1 | 5 | 4 | 3 | 5 | 5 | 2 | **3.96** |
| **Qt Quick** | 4 | 5 | 5 | 4 | 3 | 4 | 4 | 4 | 3 | **3.92** |
| Chromium WebUI | 2 | 4 | 4 | 5 | 4 | 5 | 5 | 4 | 5 | **3.90** |
| GTK 4 | 4 | 4 | 3 | 4 | 2 | 3 | 5 | 2 | 3 | **3.42** |
| React Native family | 3 | 4 | 4 | 4 | 3 | 4 | 3 | 4 | 3 | **3.42** |
| WinUI 3 | 4 | 5 | 1 | 5 | 3 | 3 | 4 | 3 | 2 | **3.41** |
| Slint | 4 | 5 | 4 | 3 | 2 | 4 | 3 | 3 | 3 | **3.40** |
| SwiftUI | 3 | 4 | 2 | 4 | 3 | 4 | 4 | 5 | 3 | **3.37** |
| Flutter | 2 | 5 | 5 | 4 | 2 | 5 | 4 | 4 | 3 | **3.37** |
| GPUI | 4 | 5 | 3 | 3 | 2 | 3 | 3 | 4 | 3 | **3.25** |
| Tauri web UI | 2 | 4 | 5 | 4 | 1 | 4 | 4 | 4 | 3 | **3.07** |
| Compose Multiplatform | 2 | 5 | 5 | 2 | 2 | 4 | 4 | 3 | 3 | **2.98** |
| Xilem | 4 | 5 | 3 | 2 | 1 | 3 | 2 | 3 | 2 | **2.75** |
| Rune | 3 | 5 | 3 | 1 | 1 | 5 | 1 | 4 | 1 | **2.45** |

The scores need four qualifications.

- **Hard requirements override totals.** WebUI and Tauri conflict with the founder’s native-UI boundary. Rune’s missing platform screen-reader support is a blocker. Compose’s documented lack of Linux accessibility is a blocker for the complete desktop plan.
- **Platform-specific frameworks are penalized for portfolio cost.** AppKit is an excellent Mac candidate. Its lower reach and cost scores reflect the additional Windows and Linux implementations.
- **GPU support is common.** It does not establish low memory, low idle CPU, good text input, or cheap page hosting.
- **React Native is scored as a family.** iOS, macOS, and Windows are separate implementations with different release and integration constraints.

My ranking of alternatives is therefore:

**AppKit** is the strongest Mac challenger. **Qt Quick** is the strongest mature cross-platform challenger. **Slint** deserves a small experimental slot because its agent tooling is better than its size suggests. **GPUI** deserves a hosting spike because it has a real desktop product behind it. **Rune and Xilem should not become critical-path dependencies today.**

## 3. The strongest argument against this recommendation

**Views may save browser integration work while making every product feature slower to build.**

Dunton needs rich Project surfaces, transcripts, review flows, and expressive animation. Writing those in Chromium C++ may create a long edit/build/debug cycle. It also places UI work near Chromium’s browser-thread behavior and changing internal APIs.

**Verified:** OpenAI explicitly designed OWL to let its native app develop independently of Chromium and remain responsive while Chromium was busy. That is a serious counterexample to my recommendation. [OWL engineering account](https://openai.com/index/building-chatgpt-atlas/).

**Verified:** Chromium’s own Views introduction acknowledges sparse documentation and a difficult learning/debugging experience. [Views introduction](https://www.chromium.org/chromium-os/developer-library/guides/views/intro/).

**Unverified:** My assumption is that existing hosting code, cross-desktop reuse, and agent-readable tests outweigh that authoring cost for Dunton. The spike must test that assumption.

I would change my recommendation if:

1. **AppKit passes every Mac gate**, while Views fails the latency or design gate after two focused optimization attempts.
2. Agents deliver the same accepted feature in AppKit with **at least twice the throughput**, measured across three comparable changes, without expanding the Chromium integration substantially.
3. Two representative upstream updates each require **more than one founder-day** to repair the Views integration.
4. GPUI, Slint, or Qt Quick proves real Helium hosting on all three desktops, passes accessibility/IME, stays below the memory ceiling, and cuts implementation effort by **at least 30%**.
5. Browser-process stalls repeatedly break the interaction budget. That would justify considering an OWL-like process split, including its extra process, IPC, and maintenance costs.

For a Mac-only product, I would be much closer to choosing AppKit immediately. Dunton’s Windows and Linux commitments change the answer.

## 4. Two-week spike plan with pass/fail numbers

**This is a proposed experiment. No candidate has passed it yet.**

Use one founder and three bounded agent tracks. All variants consume identical fixtures and a fake Runtime first. Integrate the real Runtime only after the UI measurements are reproducible.

Choose the slowest supported Apple Silicon Mac on day one. Use an M1/8 GB machine provisionally if no minimum has been selected. Test its normal refresh rate and a 120 Hz display separately.

| Days | Work | Required output |
|---|---|---|
| **1–2** | Restore a pinned, reproducible Helium release build. Capture the unchanged baseline. Freeze fixtures and instrumentation. | A working baseline by the end of day two. Otherwise report the spike blocked; do not substitute an unrelated webview demo. |
| **3–5** | Build the same sidebar, command box, and live Chromium page in Views and AppKit. Run bounded GPUI/Slint hosting probes. | Real page focus, IME, popup, scrolling, and resizing evidence. Stop a challenger after one day if it cannot host the real page safely. |
| **6–7** | Add representative native Project Home, transcript, review, and settings surfaces. Add one glass control and one designed animation. | Identical content and behavior across the finalists. No empty-window benchmarks. |
| **8–9** | Measure performance, accessibility, AI-off behavior, and native computer use. | Raw traces, process inventories, screen-reader results, and failure reproductions. |
| **10–11** | Run Windows/Linux portability checks and one upstream-update rehearsal. | Build and interaction evidence. Missing hardware or builds remain explicitly unverified. |
| **12–13** | Give agents three equivalent product changes and one seeded regression. | Time, interventions, test quality, and accepted results per stack. |
| **14** | Repeat measurements and write the decision. | Choose only among passing candidates. Record failures and remaining release gates. |

Use fixtures with **1,000 Resources, 200 transcript messages, and 50 review items**. Exercise virtualization. Keep every representative surface instantiated for the memory test.

| Gate | Proposed pass condition |
|---|---|
| **UI memory** | Incremental footprint **below 60 MB** against the matched Helium baseline, with representative surfaces open. Include browser, GPU, and any added processes. Count shared allocations consistently. |
| **Renderer count** | **Zero additional web renderer processes** for Dunton-owned UI. |
| **Idle** | Over five minutes of static content: **zero Dunton-scheduled frames**, no periodic UI polling, and incremental CPU within **0.1% of one core** of baseline measurement noise. |
| **Input latency** | Across 1,000 events: **p99 input-to-presented-frame ≤ one refresh period**—8.33 ms at 120 Hz; 16.67 ms at 60 Hz. Report maximum and miss count too. |
| **Surface opening** | **p99 first useful frame <50 ms**, both first use after browser startup and repeated opening. Measure whole-browser cold startup separately. |
| **Animation** | **<1% missed presentation deadlines** over 100 repetitions; no animation frames after settling. |
| **Memory recovery** | After 1,000 open/close cycles, retained footprint grows by **less than 5 MB** and shows no continuing upward trend. |
| **Page hosting** | **100/100 passes** across focus transfer, IME composition, select popups, drag/drop, fullscreen, resize, and mixed-DPI cases. |
| **Accessibility** | Every interactive control has correct name, role, state, and keyboard access. **Zero blocking failures** in ten flows with VoiceOver; later NVDA and Orca runs are required before those OSes pass. |
| **IME/text** | **100% correct output** for Romanian diacritics, dead keys, Japanese and Chinese composition, emoji, selection, clipboard, and undo cases. |
| **Agent testing** | **100 consecutive automated runs** without manual recovery. Produce UI-tree and image artifacts. Distinguish true offscreen tests from virtual-display and native-session tests. |
| **Computer use** | Browser-side snapshot **p95 ≤50 ms** on a fixed representative-page corpus; action dispatch **p95 ≤20 ms**, excluding model and page-network time. |
| **Authority** | **1,000/1,000 denied cases rejected**, including expired grants, revoked leases, stale documents, cross-Profile targets, and browser-shortcut escape attempts. |
| **AI off** | **Zero AI workers, AI sockets, mapped optional AI modules, or AI timers**, both at cold start and after an on→off transition. |
| **Maintenance** | Upstream update repaired in **≤4 founder-hours**, with no sandbox weakening and no bypassed tests. |
| **Agent productivity** | Each bounded change reaches accepted tests within **four working hours**, with **≤30 minutes** of founder intervention. |

The idle test excludes an active caret, animation, video, and changing page content. Run separate active-content tests. Native glass sampling a changing page is not a static workload.

A screenshot timestamp is not input-to-photon latency. Use presentation instrumentation and spot-check with a high-speed camera. Do not relabel event-handler duration as visible response time.

For DRM, test three target services with legitimate test accounts: login, ten minutes of playback, seek, fullscreen, subtitles, and restart. Record the actual resolution. **One failed advertised service fails that compatibility claim**, not necessarily the UI stack.

These two weeks can reject an architecture. They cannot certify every future surface or complete browser release.

## 5. Sources and verified findings

### Framework evidence

| Candidate | Finding and sources |
|---|---|
| **Views/Skia** | **Verified:** Chromium supplies shared desktop controls, native page hosting, platform input handling, and Kombucha interaction tests. Tests that require actual focus or mouse control need a graphical test session. **Unverified:** Dunton’s eventual footprint and authoring speed. [Views architecture](https://raw.githubusercontent.com/chromium/chromium/main/docs/ui/views/overview.md), [Kombucha](https://raw.githubusercontent.com/chromium/chromium/main/chrome/test/interaction/README.md). |
| **AppKit** | **Verified:** Layer-backed views use Core Animation. Public AppKit APIs provide Liquid Glass, including grouped effects that share sampling work. **Unverified:** the budget of a complete AppKit shell around Helium. [Core Animation support](https://developer.apple.com/documentation/appkit/core-animation-support), [AppKit Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/310/). |
| **SwiftUI** | **Verified:** Apple documents performance problems caused by long or excessive view updates and provides Instruments tooling to diagnose them. **Unverified:** that SwiftUI is inherently too slow for Dunton. Dia’s experience is relevant evidence, not a universal benchmark. [Apple performance guidance](https://developer.apple.com/documentation/Xcode/understanding-and-improving-swiftui-performance). |
| **WinUI 3** | **Verified:** Native Windows framework using XAML and the Composition layer over DirectX. **Unverified:** a low-cost route to embedding Dunton’s existing Chromium host. WebView2 integration does not answer that question. [WinUI](https://learn.microsoft.com/windows/apps/winui), [Composition](https://learn.microsoft.com/en-us/windows/apps/develop/composition/visual-layer). |
| **GTK 4** | **Verified:** Supports accelerated rendering backends and accessible standard controls. **Unverified:** that replacing Chromium’s Linux shell with GTK improves Dunton’s cost or performance. [Rendering backends](https://docs.gtk.org/gtk4/building.html), [accessibility](https://docs.gtk.org/gtk4/section-accessibility.html). |
| **GPUI** | **Verified:** GPU-accelerated Rust toolkit used by Zed; Metal on Mac; Windows and Linux backends; AccessKit dependency. Upstream explicitly warns of frequent pre-1.0 breaking changes. **Unverified:** complete Dunton screen-reader behavior or production Helium hosting. An AccessKit dependency is not an accessibility certificate. [README](https://raw.githubusercontent.com/zed-industries/zed/main/crates/gpui/README.md), [manifest](https://raw.githubusercontent.com/zed-industries/zed/main/crates/gpui/Cargo.toml). |
| **Rune** | **Verified:** Pre-release; headless PNG and scripted input; no pull requests accepted. Its documentation describes platform accessibility hooks as future work. It reports one idle example at roughly 70 MB and 0.85% CPU. **Unverified:** independent reproduction or relevance to Dunton’s incremental budget. That standalone figure neither proves nor disproves the 60 MB requirement. [Repository](https://github.com/anomalyco/rune), [implementation documentation](https://raw.githubusercontent.com/anomalyco/rune/dev/crates/rune/README.md). |
| **Slint** | **Verified:** GPU backends, AccessKit integration, mobile support, and a preliminary agent-oriented testing/MCP backend with headless rendering. iOS currently requires Rust. Its royalty-free license has attribution requirements. **Unverified:** seamless Helium hosting and full mobile quality. [Backends](https://docs.slint.dev/latest/docs/slint/guide/backends-and-renderers/backend_winit/), [testing](https://docs.slint.dev/latest/docs/rust/i_slint_backend_testing/), [mobile](https://docs.slint.dev/latest/docs/slint/guide/platforms/mobile/general/), [license](https://github.com/slint-ui/slint/blob/master/LICENSE.md). |
| **Xilem** | **Verified:** Experimental Rust UI built with Masonry, Vello/WGPU, text libraries, and AccessKit. Includes interaction and image-testing infrastructure. **Unverified:** production browser hosting and complete platform accessibility. [Project](https://github.com/linebender/xilem), [testing architecture](https://github.com/linebender/xilem/blob/main/masonry/ARCHITECTURE.md). |
| **Qt Quick** | **Verified:** Mature scene-graph architecture with Metal, Vulkan, Direct3D, and OpenGL support; offscreen testing; documented foreign-window embedding. **Unverified:** a correct Helium integration across all desktops. Qt WebEngine supplies Qt’s Chromium integration, not Dunton’s Helium host. [Graphics](https://doc.qt.io/qt-6/topics-graphics.html), [embedding](https://www.qt.io/blog/window-embedding-in-qt-quick), [tests](https://doc.qt.io/qt-6/qtquicktest-index.html), [WebEngine](https://doc.qt.io/qt-6.8/qtwebengine-licensing.html). |
| **Flutter** | **Verified:** Broad desktop/mobile support, its own runtime/rendering system, and strong automated UI testing. Current Mac platform views remain incomplete, including missing gesture support. **Unverified:** compliance with Dunton’s memory budget or full desktop Chromium containment. [Architecture](https://docs.flutter.dev/resources/architectural-overview), [Mac platform views](https://docs.flutter.dev/platform-integration/macos/platform-views), [integration tests](https://docs.flutter.dev/testing/integration-tests). |
| **React Native** | **Verified:** iOS is a core platform. Microsoft’s macOS implementation uses AppKit. Windows is Fabric-only from 0.82 and uses native Composition with XAML interop. **Unverified:** uniform native-component behavior across these implementations. No official Microsoft Linux implementation was established. [Core releases](https://reactnative.dev/versions.html), [macOS](https://microsoft.github.io/react-native-macos/), [Windows architecture](https://github.com/microsoft/react-native-windows). |
| **Compose Multiplatform** | **Verified:** Broad platform reach and GPU rendering. Its official desktop accessibility table lists Linux as unsupported and Windows through Java Access Bridge. Its Liquid Glass guidance recommends native Apple interop for the real material. These are material limitations for this brief. [Accessibility](https://kotlinlang.org/docs/multiplatform/compose-desktop-accessibility.html), [Liquid Glass](https://kotlinlang.org/docs/multiplatform/ios-liquid-glass.html), [platform architecture](https://kotlinlang.org/docs/multiplatform/kotlin-multiplatform-flutter.html). |
| **WebUI/Tauri** | **Verified:** Web UI offers mature authoring and testing. Tauri 2 uses OS webviews and a multiprocess model; a small application download does not establish low runtime memory. Tauri 3 alpha also documents a CEF backend, so “Tauri can never use Chromium” is outdated. **Unverified:** that either approach satisfies Dunton’s native-surface contract—it currently does not by design. [Tauri process model](https://v2.tauri.app/concept/process-model/), [webview engines](https://v2.tauri.app/reference/webview-versions/), [Tauri 3 alpha runtimes](https://v3.tauri.app/de/develop/webview-runtime/). |

### What the requested browsers actually demonstrate

| Browser | Verified architecture, and what remains unknown |
|---|---|
| **Chrome desktop** | **Verified:** Views across desktop; Aura on Windows/Linux; MacViews with native Cocoa windows and RemoteCocoa on Mac. It is not an AppKit-only Mac shell. [Current input architecture](https://raw.githubusercontent.com/chromium/chromium/main/docs/ui/input_event/index.md). |
| **Chrome iOS** | **Verified:** WebKit, with UIKit/Objective-C++ as the default UI approach. Current guidelines allow isolated Swift and small, self-contained SwiftUI surfaces. Desktop Views is not reused as the iOS UI. [iOS guidelines](https://chromium.googlesource.com/chromium/src/ios/+/HEAD/best_practices.md), [engine explanation](https://github.com/chromium/chromium/blob/main/docs/security/faq.md). |
| **Edge** | **Verified:** Chromium foundation and substantial WebUI surfaces. Microsoft documents a markup-first WebUI redesign for several browser features. **Unverified:** the toolkit of every shell control. Calling the whole browser WinUI 3 is unsupported. [Engineering report](https://blogs.windows.com/msedgedev/2025/02/18/more-edge-features-get-a-performance-boost/), [WebUI architecture](https://github.com/microsoft/webui/blob/main/docs/guide/why.md). |
| **Brave** | **Verified:** Extends Chromium’s `BrowserView` and Views controls. Separate Brave WebUI uses React/TypeScript. React does not describe its entire shell. [Shell source](https://github.com/brave/brave-core/blob/master/browser/ui/views/frame/brave_browser_view.cc), [WebUI documentation](https://github.com/brave/brave-core/blob/master/docs/webui_frontend.md). |
| **Vivaldi** | **Verified:** Chromium engine, C++ backend, HTML/CSS/JavaScript desktop interface. It demonstrates the productivity of web chrome, not compliance with Dunton’s native-UI constraint. [Vivaldi architecture](https://vivaldi.com/blog/technology/why-isnt-vivaldi-browser-open-source/). |
| **Opera** | **Verified:** Historically replaced Chromium UI with native code; Opera One documents a multithreaded UI compositor. **Unverified:** the precise current toolkit on each OS. Neither “all Views” nor “Qt Quick” is established. [Historical architecture](https://blogs.opera.com/desktop/2013/07/the-vision-behind-opera-15-and-beyond/), [compositor](https://blogs.opera.com/desktop/2023/04/opera-one-multithreaded-compositor/). |
| **Helium** | **Verified:** Chromium/ungoogled-chromium foundation with direct Views modifications and platform packaging. Its native-material bridge is experimental. Svelte onboarding does not make the browser shell Svelte. [Repository](https://github.com/imputnet/helium), [toolbar patch](https://raw.githubusercontent.com/imputnet/helium/main/patches/helium/ui/toolbar.patch), [materials](https://raw.githubusercontent.com/imputnet/helium/main/patches/helium/ui/native-frame-materials.patch). |
| **Arc** | **Verified:** Chromium foundation, Swift Windows application, and published Swift/WinRT bindings. **Verified from the supplied brief:** WinUI 3 and roughly 80% shared code. That percentage was not independently remeasured. Its custom language interop is not a free portability layer. [Arc FAQ](https://arc.net/faq), [Swift/WinRT](https://github.com/thebrowsercompany/swift-winrt), [engineering account](https://www.swift.org/blog/swift-everywhere-windows-interop/). |
| **Dia** | **Verified from the supplied brief:** Mac UI moved to AppKit after company-observed SwiftUI regressions. **Verified inspection:** its installed binary still links both frameworks; linking alone cannot identify active UI usage. **Unverified:** current Windows shell toolkit. [Founder statement](https://x.com/joshm/status/1927466374781079799), [supplied brief](/Users/afurculita/Developer/dunton/docs/research/07-ui-stack/briefs/shared-context.md). |
| **ChatGPT Atlas / OWL** | **Verified:** Native SwiftUI/AppKit/Metal app separated from Chromium’s browser process. Custom Mojo bindings connect them. Remote layers use private `CALayerHost`; geometry, popup, and input handling cross the boundary. Agent input bypasses browser shortcuts. This is a substantial integration architecture, not a toolkit switch. **Verified current status:** OpenAI now lists Atlas as retired; OWL remains a documented implementation precedent. [OWL](https://openai.com/index/building-chatgpt-atlas/), [retirement notice](https://help.openai.com/en/articles/20001371-chatgpt-atlas-retirement). |
| **Perplexity Comet** | **Verified:** Chromium-based. **Unverified:** precise custom shell toolkit. Chromium resources in the installed bundle do not establish whether custom surfaces use Views, AppKit, or web UI. [Perplexity documentation](https://www.perplexity.ai/help-center/en/articles/12781449-comet-for-enterprise). |
| **Aside** | **Verified:** Chromium-based, with separate native/component release streams. Native release notes discuss Liquid Glass processing and UI-update optimization. **Unverified:** exact shell toolkit. [Native releases](https://docs.aside.com/changelog/native), [component releases](https://docs.aside.com/changelog/components). |
| **OpenWork** | **Verified:** Current desktop is Electron + React. Its browser panel uses Electron `WebContentsView` and a CDP bridge. It demonstrates an agent workspace containing a browser, not the selected Helium browser architecture. [Desktop manifest](https://raw.githubusercontent.com/different-ai/openwork/dev/apps/desktop/package.json), [UI manifest](https://raw.githubusercontent.com/different-ai/openwork/dev/apps/app/package.json), [browser implementation](https://github.com/different-ai/openwork/blob/77b80bd2b2a57c08bfe8b0b54253ffe6f4ce726d/apps/desktop/electron/browser-panel.mjs). |
| **Crest** | **Verified:** Swift/SwiftUI shell, C# NativeAOT core, patched Chromium, and WebKit alternative. Its host integration preserves Chromium’s process/run-loop machinery. iOS uses WebKit. This is useful direct-native-hosting evidence. **Unverified:** Dunton-equivalent performance. [Repository](https://github.com/pauljoda/Crest), [Chromium integration](https://github.com/pauljoda/Crest/blob/main/CrestEngines/Chromium/README.md). |
| **Ardia** | **Verified:** Patched Chromium with React Native macOS/Expo, Metal effects, and WebKit streaming mode. Its documented Mac implementation uses legacy RN architecture and records platform-library limitations. **Unverified independently:** its reported idle CPU figure. [Architecture and limitations](https://raw.githubusercontent.com/mantrakp04/ardia/main/README.md). |
| **Orion** | **Verified:** Native Apple UI with WebKit. Kagi ended Windows/Linux development in October 2026 to focus its small team. **Unverified:** exact current AppKit/SwiftUI division. This is direct evidence of platform-maintenance pressure. [Architecture FAQ](https://help.kagi.com/orion/faq/faq.html), [platform decision](https://blog.kagi.com/update-orion-linux-windows). |
| **Ladybird** | **Verified:** Independent browser engine. Current desktop source uses Qt **Widgets**, including `QMainWindow`. This is not evidence that Ladybird uses Qt Quick. [Build instructions](https://raw.githubusercontent.com/LadybirdBrowser/ladybird/master/Documentation/BuildInstructionsLadybird.md), [window source](https://raw.githubusercontent.com/LadybirdBrowser/ladybird/master/UI/Qt/BrowserWindow.h). |
| **Zen** | **Verified:** Firefox fork using Firefox’s browser-chrome architecture, with JavaScript, styles, and XHTML patches. It demonstrates web-defined browser chrome over Gecko, not native Chromium hosting. [Zen structure](https://docs.zen-browser.app/contribute/desktop/code-structure-and-prefs), [Firefox UI architecture](https://firefox-source-docs.mozilla.org/browser/overview.html). |

### iOS and DRM boundaries

**Verified:** Apple’s current rules require WebKit unless an alternative-engine entitlement applies. The rules explicitly cover EU and Japan exceptions. Dedicated browser entitlements can include JIT and multiprocess support; restrictions for embedded alternative engines should not be generalized to every entitled browser. [App Review Guidelines §2.5.6](https://developer.apple.com/app-store/review/guidelines/), [Japan engine program](https://developer.apple.com/support/alternative-browser-engines-jp/).

**Verified:** Widevine supports desktop Mac, Windows, and Linux, but access requires separate agreements. Chromium’s open-source availability does not grant CDM redistribution rights. **Unverified:** Dunton approval, service acceptance, and supported resolutions. [Supported platforms](https://www.widevine.com/supported-platforms/), [agreement process](https://developers.google.com/widevine/access), [CDM license](https://chromium.googlesource.com/chromium/src/third_party/+/master/widevine/LICENSE).

**Verified:** Apple documents FairPlay playback on Apple platforms. Microsoft documents Edge’s PlayReady and Widevine support. **Unverified:** equivalent playback in Dunton’s WKWebView or prospective WebView2 mode. Those claims need actual service tests. [Apple FairPlay guidance](https://developer.apple.com/library/archive/technotes/tn2454/_index.html), [Edge DRM documentation](https://learn.microsoft.com/en-us/legal/microsoft-edge/privacy).