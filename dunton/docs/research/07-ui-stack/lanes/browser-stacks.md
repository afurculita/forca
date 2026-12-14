# Lane: how established and indie browsers build their UI

Research round 07, 2026-11-07. Author: Fable 5.1 agent (browser-stacks lane).
Brief: `../briefs/shared-context.md`.

Every claim is marked **verified** (I read the primary source or inspected
the app bundle on this Mac, read-only) or **unverified** (secondary source or
inference). "Inspected" means `/Applications/<app>.app`: Info.plist,
Frameworks folder, `otool -L` / `dyld_info`, resource files, and symbol
strings.

## 1. Short answer

1. **Every Chromium browser on this Mac draws its top chrome with Chromium's
   own Views toolkit, unless it bolts a second toolkit on top.** Chrome,
   Edge, Brave, Opera, Opera Neon, Helium, Comet and Aside all ship the
   standard Chromium layout (one `<Name> Framework.framework`, Chromium helper
   processes, `chrome_100_percent.pak`). None of them carries a web UI
   framework for the tab strip, toolbar or omnibox. Vivaldi is the exception:
   its whole UI is a React app (a 54 MB `Resources/vivaldi` folder). Crest adds
   a SwiftUI shell and Ardia adds a React Native shell on top of Chromium.
   (verified, inspection)
2. **Where browsers use web UI for their own surfaces, the vendors themselves
   report it was slow and spent years fixing it.** Microsoft: Edge's React web
   UIs had bundles that were "too large", and the markup-first rewrite made
   Browser Essentials 42% faster (76% on low-end machines) and 14 surfaces 40%
   faster on average (verified, Microsoft's blog). Vivaldi needed "Portal
   Windows" to share one React script context per profile to make new windows
   open 37% faster (unverified, press coverage of Vivaldi's announcement).
   Chromium creates a renderer process to load a WebUI page and now preloads
   top-chrome WebUIs to hide the delay (verified, Chromium docs and commit).
3. **Memory is decided by the page process model and content blocking, not by
   the UI toolkit.** In the only methodical independent test I found
   (Notebookcheck, Windows 10, 4 tabs, March 2025), Brave was 860 MB, Firefox
   1327 MB, Edge 1486 MB, Chrome 1516 MB, Opera 1523 MB, Vivaldi 1536 MB,
   Opera GX 1586 MB. Firefox, whose whole UI is HTML in the parent process,
   beat Chrome. Brave, a Views browser with a built-in blocker, beat everyone.
   (verified, Notebookcheck)
4. **Nobody ships a browser whose chrome is drawn by a custom GPU UI
   framework** (Rune, GPUI, Slint and the like). Dunton would be the first.
   The nearest precedent is Chromium Views itself, which is GPU-composited
   through Chromium's compositor and Skia, and Opera One's "multithreaded
   compositor" for its UI (unverified, Opera's own claim).
5. **Native shells that regressed speed were SwiftUI, not AppKit or Views.**
   The Browser Company's letter (already verified in the brief) is the
   clearest statement. Dia's and Arc's main binaries still link SwiftUI
   (verified, inspection), so "AppKit only" means hot paths, not zero use.
6. **Team size tracks the number of toolkits, not the engine.** Orion is six
   developers on WebKit plus native Mac. Helium is two people on plain
   Chromium Views. Crest is one person, but he carries Chromium plus SwiftUI
   plus a C# core. Vivaldi is 60 people and still needed a multi-year UI
   refactor. The Browser Company pays compiler engineers to keep Swift on
   Windows alive.

## 2. Per-browser table

Columns: UI toolkit per OS; how much of the browser's own UI is native vs web;
how the engine is embedded; iOS and Android; DRM; measured speed/memory; team.

### 2.1 Chromium family

| Browser | Desktop UI toolkit | Native vs web UI | Engine embedding | iOS / Android | DRM | Speed / memory | Team |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Chrome** 156 (inspected: `com.google.Chrome`, 1.4 GB bundle, framework binary 502 MB, `resources.pak` 21 MB) | Views (C++, Skia) on Windows, Mac, Linux, ChromeOS; on Mac a Views Widget sits in an NSWindow. (verified: Chromium Views docs; inspection shows standard layout) | Top chrome (tab strip, toolbar, omnibox, bubbles, menus) native Views. Settings, History, Downloads, New Tab, side panels are WebUI: "parts of Chrome's UI implemented with web technologies" and "a new renderer is created to load the URL". Chrome preloads top-chrome WebUIs (`WebUIContentsPreloadManager`, M138 commit). (verified) | It is Chromium. | iOS: separate `ios/chrome` tree, Objective-C++ UIKit with Swift and SwiftUI parts (overflow menu is SwiftUI, Chromium commit "Fix SwiftUI + Dark Mode bug on overflow menu"; `OverflowMenuModel` is Swift). WebKit engine. Android: Java UI in `chrome/android`, tab UI on RecyclerView, tablet tab strip and toolbar drawn as compositor scene layers. (verified, Chromium source) | Widevine bundled (unverified for this build; standard Chrome) | Notebookcheck: 1516 MB, 4 tabs. (verified) | Google; thousands (unverified) |
| **Edge** 157 (inspected: `com.microsoft.edgemac`, 1.1 GB, framework 265 MB, `resources.pak` 32 MB, the largest after Comet) | Views for top chrome, plus many web surfaces. (verified: standard Chromium layout; Microsoft blog) | Microsoft moved 14+ surfaces (Browser Essentials, Favorites, Downloads, Drop, History, InPrivate NTP) from React to "WebUI 2.0", a "markup-first architecture" with web components. Reason: "the bundles of code that many of our components used were too large". Result: Browser Essentials "42% faster … 76% faster" on low-end; 14 areas "40% faster than before, on average" (Edge 132). Settings not yet converted at that report. (verified, blogs.windows.com) | Chromium. | Android: Chromium. iOS: WebKit. (unverified) | Widevine + PlayReady (unverified) | Notebookcheck: 1486 MB. (verified) | Microsoft; unknown |
| **Brave** 152 (inspected: `com.brave.Browser`, 448 MB, framework 251 MB, six `.pak` files) | Views for top chrome. `brave://` pages are React: `package.json` lists react, react-dom, styled-components, redux, react-router, `@brave/leo`, webpack, Storybook. (verified) | Native chrome; web for Rewards, Wallet, NTP, AI chat (`components/ai_chat/resources`). (verified) | Chromium via `brave-core`. | iOS: Swift in `src/brave/ios/brave-ios`, "only Swift code that is built with Xcode"; WKWebView engine; lineage from Firefox iOS. Android: Chromium Java. (verified, Brave wiki; Android unverified) | Widevine on request (unverified) | Notebookcheck: 860 MB (built-in ad blocking lowers page memory). (verified) | ~150–200 after Aug 2024 layoffs (unverified, PitchBook estimate 191) |
| **Vivaldi** 8.2 (inspected: `com.vivaldi.Vivaldi`, 693 MB, Sparkle updater, `Resources/vivaldi/` = 54 MB with `bundle.js`, `background-bundle.js`, mail worker bundles) | The browser UI is a React web app rendered by Chromium. (verified: inspection; Vivaldi has said this since 2016) | Almost all web. "Portal Windows" (6.2, 2023): one script context per profile, React portals per window; vendor says windows open 37% faster than before and 64% faster than 2018. (unverified, press) | Chromium. | iOS: WebKit (Sept 2023; Vivaldi: "all iOS browsers must use WebKit rendering engine"). Android: Chromium (2019 beta). (unverified, press) | Widevine (unverified) | Notebookcheck: 1536 MB, highest among the mainstream Chromium browsers. (verified) | 60 employees, April 2025 (unverified, Wikipedia) |
| **Opera** 139 / **Opera Neon** 138 (inspected: `com.operasoftware.Opera` 636 MB; Neon 302 MB; both ship `opera.pak`, `opera_100_percent.pak` and a `browser.js`) | Views for top chrome, plus web surfaces (sidebar panels, start page). The split is not public. (inspection verified the files; split unverified) | Opera One (2023) claims "a multithreaded compositor, which brings its UI to life"; no detail. (unverified, Opera marketing) | Chromium. | Android: Chromium. iOS: WebKit. (unverified) | Widevine (unverified) | Notebookcheck: Opera 1523 MB, Opera GX 1586 MB, Opera Air 1697 MB. (verified) | ~570–600 (unverified, Revelio/stockanalysis estimates) |
| **Helium** 0.16.2.1 on Chromium 152.0.7977.64 (inspected: `net.imput.helium`, 342 MB, framework 225 MB, `resources.pak` 27 MB, `chrome_100_percent.pak`) | Plain Chromium Views. No extra UI framework in the bundle. Patches from ungoogled-chromium, Inox, Debian, Bromite, Iridium, Brave. "Helium Prism" (Svelte) is only for onboarding and the website. (verified, repo + inspection) | Native, same as Chromium. | ungoogled-chromium fork. | None. | No Widevine (ungoogled-chromium drops Google binaries; unverified for Helium) | No benchmark. Tagline "Private, fast, and honest". (verified) | imput: two people ("two guys behind @heliumbrowser, @justusecobalt"). (unverified, their own social bio via mirror) |
| **Aside** 1.0.1022.1 on Chromium 154.0.8037.100 (inspected: `at.studio.AsideBrowser`, 1.6 GB because two framework versions are kept, framework 239 MB, `resources.pak` 19 MB) | **Chromium fork with native Views chrome plus Swift.** Evidence: Chromium helper processes (`Aside Helper (GPU/Renderer/Alerts)` and a second set named "Aperitif"), `chrome_crashpad_handler`, `aside_resources.pak`, internal URLs `chrome://aside-adblock`, `chrome://aside-import-data`; framework links AppKit, Metal, MetalKit and `libswiftCore` but not SwiftUI; class names `AsideAiTabsViewport`, `AsideAgentTabsButton`, `AsideTabSwitcherView`, `AsideTaskPopoverCloseButton`. No React, Hermes, Electron or web bundle markers. Geist font bundled. (verified, inspection) | Native. Its AI surfaces are Views classes, not web pages, judging by the symbol names. (verified inspection; "no web UI at all" unverified because strings only) | Chromium fork, standard process model. | Unknown. | Unknown. | No published numbers. | Unknown ("at.studio") |
| **Comet** 155 (inspected: `ai.perplexity.comet`, 1.4 GB, framework 503 MB, `resources.pak` 55 MB, the largest of all) | Views chrome. The 55 MB resources pak suggests heavy WebUI for its AI surfaces. (inspection verified; web share inferred) | Mixed. | Chromium fork. | Unknown. | Unknown. | None. | Perplexity; unknown |
| **Crest** 0.8.50 on Chromium 155.0.8059.84 (inspected: `com.pauldavis.crest`, 480 MB, minOS 26.1; frameworks `Chromium Framework`, `CrestChromiumUIProduct.framework`, `CrestCore.Native.dylib`, Sparkle; main executable is literally named `Chromium`) | SwiftUI shell: `CrestChromiumUIProduct` links SwiftUI, AppKit, WebKit, Metal. `CrestCore.Native.dylib` is the C# NativeAOT core. (verified, inspection; C# per the brief) | Native (SwiftUI). Chromium keeps the process and run loop (brief). | Patched Chromium in-process, Swift hosts WebContents via a C ABI (brief). WebKit view for protected video (brief). | iOS: WebKit (brief). | WebKit for DRM sites (brief) | No independent numbers. On this Mac right now, Crest is the daily-driver browser: 106 processes, 14 GB summed RSS (uncontrolled snapshot, shared pages double-counted; not a benchmark). | One person (brief) |
| **Ardia** 0.2.44 on Chromium 156.0.8078.79 (inspected: `com.ardia.browser`, 370 MB, minOS 14; `hermes.framework`, `main.jsbundle`, Expo and React-Core privacy bundles, `page_script.js`, Sparkle; main binary links SwiftUI, WebKit, Metal, MetalKit, JavaScriptCore, CoreML, Translation) | React Native macOS (Expo) with Hermes JS engine, plus Metal shaders and some SwiftUI. (verified, inspection) | Native-ish: RN views, not a web page, but a JS VM (Hermes) runs in the browser process. | Patched Chromium on Chrome's own framework (brief). WebKit for streaming (brief). | RN is iOS-first (brief). | WebKit (brief) | Vendor claim: under 0.5% idle CPU with a tab open (brief). | 1–2 (unverified) |
| **Min** 1.35.7 | Electron 45.2.1; UI is HTML/CSS/JS (`index.html`, `js/`, `css/`). (verified, package.json + README) | All web. | Electron (Chromium). | None. | Electron needs a castLabs build for Widevine (unverified) | None published. | One main author (PalmerAL) plus contributors (verified: package.json author) |
| **OpenWork** 0.18.63 (inspected: `com.differentai.openwork`, 913 MB; `Electron Framework`, `app.asar`, Squirrel, `sidecars/`, `opencode-plugins/pdfium.wasm`) | Electron + React. Not a browser: an agent desktop app over the OpenCode SDK. "The same React application can run in Electron or in a browser against a local OpenWork server." (verified, inspection + Dunton's own OpenWork report) | All web. | n/a | n/a | n/a | None. | Unknown |

### 2.2 WebKit, Gecko and new engines

| Browser | Desktop UI toolkit | Native vs web UI | Engine embedding | iOS / Android | DRM | Speed / memory | Team |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Safari** 27.2 (inspected: app lives in the cryptex; `Safari.framework` links AppKit, SwiftUI, Combine, WebKit, SafariSharedUI, Metal, Swift runtime) | AppKit with SwiftUI parts. (verified, `dyld_info`) | Native. | WebKit, Apple's own; WebContent, GPU and Networking XPC processes. (verified, process list) | iOS: UIKit/SwiftUI (unverified). | FairPlay (unverified) | Snapshot on this Mac: 79 MB summed across 6 Safari processes while idle; a WebContent process with a page is 178–218 MB. (verified snapshot, not a benchmark) | Apple; unknown |
| **Orion** 1.0 (not installed) | "Built natively for Mac", Kagi defines native as platform APIs and UI components; toolkit not named. (verified, Kagi blog; AppKit unverified) | Native. | WebKit, "the open-source engine at the heart of Safari". (verified) | iOS/iPadOS app exists. Linux: GTK4/libadwaita + WebKitGTK, beta 0.4.1 (unverified, OMG Ubuntu). Windows: started, target late 2026 (verified, Kagi). | FairPlay through WebKit; Netflix over-claim was a lesson (brief) | Vendor claims only ("fast by nature"). (verified as a claim) | "a team of just six developers", "roughly 10% of the size of the 'small' browser teams at larger companies". (verified, Kagi) |
| **SigmaOS** | SwiftUI. (unverified, TechCrunch 2022) | Native. | WebKit. (unverified) | macOS only. | FairPlay via WebKit (unverified) | None. | ~5 (unverified, YC page) |
| **Firefox** | The browser UI is HTML/CSS/JS rendered by Gecko in the parent process: "Gecko is used to render both web content as well as the UI of the browser"; `chrome://browser/content/browser.xhtml` "is the markup for a single Firefox browser window"; XUL "is not strictly necessary for most use-cases". (verified, Mozilla docs) | All web, but in the parent process, not a renderer. Mozilla's own guidance: "most of our JavaScript runs on the main thread, so it's easy for script to cause delays in event processing or painting"; "Uninterruptible reflow is what we want to avoid at all costs". (verified) | Gecko. | iOS: Swift shell around WKWebView (unverified). Android: Kotlin app on GeckoView, which "powers all currently active Mozilla browsers on Android". (verified, Mozilla docs) | Widevine downloaded as a GMP plugin (unverified) | Notebookcheck: Firefox 136, 1327 MB, lower than Chrome and Edge. (verified) | Mozilla ~2,300 (unverified, Revelio; mixes Foundation and Corporation) |
| **Zen** 1.22b (inspected: `app.zen-browser.zen`, 573 MB, `omni.ja`, `application.ini` Vendor=Mozilla, BuildID 20260904, `gmp-clearkey` only, `ChannelPrefs.framework`) | Firefox fork; UI changes are CSS/JS inside the same HTML chrome. (verified base; CSS/JS extent unverified) | Same as Firefox. | Gecko. | None. | Same as Firefox (unverified) | Anecdotes both ways; no controlled test. (unverified) | "Mauro V. — Creator, Main Developer" plus 9 listed on the browser team and 6 on site/branding. (verified, zen-browser.app/about) |
| **Ladybird** (pre-alpha) | C++ ("adopted Rust as our C++ successor"); two UIs: cross-platform Qt6 and a macOS AppKit UI (mirrors show AppKit commits through Nov 2025: dead keys, Tahoe, macOS <15 build fix). (verified repo + ladybird.org; AppKit status via mirrors, unverified) | Native. | Own engine LibWeb; "main UI process, WebContent renderer processes", helper processes for networking, images, compositing, media. (verified) | None planned ("Mobile is not a current focus"). | None. | None. | "a small full-time engineering team"; 4 FTE at launch 2024, ~8 by 2026. (ladybird.org verified; counts unverified) |

### 2.3 Swift-shell Chromium browsers (already verified in the brief)

| Browser | Desktop UI | Note from inspection |
| --- | --- | --- |
| **Arc** 1.171 (`company.thebrowser.Browser`, 871 MB) | Swift, AppKit; main binary also links SwiftUI, WebKit, Lottie, Metal. `ArcCore.framework` links AppKit and Metal only. No separate `Chromium Framework`, so Chromium is inside ArcCore (inference). | verified linkage; Chromium location unverified |
| **Dia** 1.56 (`company.thebrowser.dia`, 1.2 GB) | Same shape as Arc: AppKit, plus SwiftUI still linked, plus GRDB, CoreML, `libAIInfra.dylib`. | verified linkage |

## 3. Mobile summary

- **iOS** is WebKit for everyone: Chrome (own UIKit app with Swift/SwiftUI parts), Edge, Brave (Swift, WKWebView), Firefox (Swift, WKWebView), Vivaldi, Orion, Crest. No vendor shares desktop UI code with iOS except through logic layers. (Chrome and Brave verified; the rest unverified or from the brief)
- **Android**: Chromium browsers reuse Chromium's Java UI (Chrome, Edge, Brave, Vivaldi, Opera); Firefox uses Kotlin on GeckoView. (Chrome and Firefox verified)
- Nobody runs Chromium Views, React web chrome, SwiftUI or GPUI on both desktop and phone. Shared code is always the model layer, which matches the brief's finding that Dunton's iOS app is a separate WebKit shell.

## 4. Evidence on which UI approach gives low memory and a fast UI

### 4.1 What the vendors say about their own web UI

- **Edge (Microsoft, 2024–2025, verified):** "the bundles of code that many of our components used were too large"; WebUI 2.0 "minimizes the size of our bundles of code, and the amount of JavaScript code that runs during the initialization path of the UI"; Browser Essentials "42% faster … 76% faster for those of you on a device without an SSD or with less than 8GB RAM"; "no less than 14 different areas of the user interface … are now 40% faster than before, on average". Read: a web surface's first frame is dominated by JS start-up, and it hurts most on slow machines, which is exactly where Dunton's "slowest supported Mac" budget is checked.
- **Chromium (verified):** a WebUI page needs a renderer: "a new renderer is created to load the URL". Chrome hides the cost by preloading top-chrome WebUIs in the background (M138 commit adds a strategy to avoid preloading more than one). Read: Chrome itself treats WebUI open latency as a problem worth a preload manager, at the price of an idle renderer process. That directly conflicts with Dunton's "no extra renderer process" budget.
- **Vivaldi (unverified, press of the vendor's own numbers):** a React UI meant each window had its own script context; sharing it made new windows open 37% faster. Read: a web chrome costs per window, and the fix took a multi-year refactor by a 60-person company.
- **Firefox (verified):** the whole chrome is HTML in the parent process. It works and its memory is competitive, but Mozilla's own performance guide warns that UI JavaScript shares the main thread with event handling and painting. Read: web chrome can be light when it lives in the browser process rather than a renderer, but every UI script competes with input.

### 4.2 What the vendors say about native shells

- **Dia (verified in the brief):** "any use of SwiftUI (on Mac specifically) consistently regressed performance"; they moved to AppKit. Both apps still link SwiftUI (verified), so the move is about hot paths.
- **Chromium Views (verified):** "A View is a UI element, similar to an HTML DOM element"; "A Widget is the bridge between a tree of Views and a native window". Views paints through Skia and the Chromium compositor, in the browser process, with accessibility and IME already wired, which is why Chrome, Edge, Brave, Opera, Helium, Aside and Comet keep it for the top chrome.
- **Opera One (unverified, vendor):** added "a multithreaded compositor" for its UI. The only browser-vendor claim I found about moving UI drawing off the main thread.

### 4.3 Independent memory numbers (Notebookcheck, verified)

Windows 10, Core i7-1195G7, 16 GB, 4 tabs (two Notebookcheck pages, YouTube, the About page), Task Manager sum of all browser processes, March 2025:

| Browser | Chromium | MB |
| --- | --- | --- |
| Brave | 134 | 860 |
| Firefox | 136 | 1327 |
| Edge | 134 | 1486 |
| Chrome | 134 | 1516 |
| Opera | 132 | 1523 |
| Vivaldi | 132 | 1536 |
| Opera GX | 132 | 1586 |
| Opera Air | 131 | 1697 |

What it shows: the four Views-chrome browsers without a blocker (Edge, Chrome, Opera, Vivaldi) sit within 50 MB of each other, and Vivaldi's React chrome does not stand out at 4 tabs. The 650 MB gap to Brave is content blocking. Firefox beats Chrome because of its process model, not its toolkit. So: **toolkit choice is not what decides total memory; it decides Dunton's own slice (the 60 MB budget), first-frame latency and idle CPU.**

### 4.4 Snapshot on this Mac (verified but uncontrolled)

- Safari idle: 79 MB summed over 6 processes.
- Crest, the daily driver with many tabs: 106 processes, 14 GB summed RSS. Shared pages are counted once per process, so the true figure is lower. Not comparable to Safari.

### 4.5 On-disk size of each browser's own UI resources (verified inspection)

`resources.pak` holds WebUI HTML/JS and other resources: Aside 19 MB, Brave 20 MB, Chrome 21 MB, Helium 27 MB, Edge 32 MB, Comet 55 MB. Vivaldi's React UI folder is 54 MB. Dunton's "under 60 MB" budget is for memory, not disk, but these numbers show how much web UI each fork drags along: Edge and Comet carry 1.5–2.6× Chrome's.

### 4.6 What the evidence says for Dunton

1. The approach that every Chromium fork with a native chrome uses, and that already meets "no extra renderer process, GPU-composited, VoiceOver and IME working", is **Chromium Views** (ADR-0038 option A). It is also the one with the most agent-readable precedent: Chrome, Edge, Brave and Aside all show how to add surfaces to it.
2. Adding a second toolkit works for one-person teams (Crest with SwiftUI, Ardia with React Native) but each adds a runtime in the browser process (Swift runtime, or Hermes JS VM) and a hosting seam. The only vendor data on second toolkits is negative (Dia on SwiftUI).
3. Web UI for Dunton's surfaces is the path Edge and Vivaldi spent years making fast and that Chrome has to preload. It fails the "no extra renderer process" budget by construction unless the page runs in the browser process like Firefox's, which Chromium does not do.
4. No browser ships a custom GPU framework for chrome. Rune/GPUI would be a first, with no precedent for hosting a Chromium WebContents, screen readers and IME together in a shipping browser.

## 5. Team sizes (for the "who builds it" requirement)

| Browser | People | Status |
| --- | --- | --- |
| Helium | 2 (imput) | unverified (their own bio via mirror) |
| Crest | 1 | brief |
| Ardia | 1–2 | unverified |
| Min | 1 main author | verified (package.json) |
| SigmaOS | ~5 | unverified |
| Orion | 6 developers | verified (Kagi) |
| Ladybird | "small full-time" team, ~8 | ladybird.org verified; number unverified |
| Zen | 1 main developer + ~9 browser team | verified (about page) |
| Vivaldi | 60 | unverified (Wikipedia, Apr 2025) |
| The Browser Company | ~97 | unverified (aggregator); acquired by Atlassian Oct 2025 for $610M (verified press) |
| Brave | ~150–200 | unverified |
| Opera | ~570–600 | unverified |
| Mozilla | ~2,300 | unverified |
| Chrome, Edge, Safari | not public | — |

Pattern: a 1–6 person team ships a browser only when it takes the engine's own UI as-is (Helium, Min) or writes one native shell on one OS (Orion, SigmaOS, Crest, Ardia). Every team that owns a web UI layer over Chromium (Vivaldi, Edge, Brave's pages) is 60 people or more.

## 6. Gaps and what I could not verify

- Opera's exact native/web split; Opera, Brave, Mozilla and TBC headcounts.
- Whether Aside has any WebUI surfaces of its own (symbols say Views; strings are not proof of absence).
- Where Chromium lives inside Arc/Dia (`ArcCore.framework`, inferred).
- Chrome Android's current Compose use; Edge and Vivaldi mobile stacks beyond "Chromium on Android, WebKit on iOS".
- No independent benchmark of UI latency (click-to-pixel, first frame) exists for any browser. Only vendor numbers (Edge, Vivaldi) and one memory test (Notebookcheck).

## Sources

Inspected on this Mac, read-only (verified): `/Applications/{Google Chrome, Microsoft Edge, Brave Browser, Vivaldi, Opera, Opera Neon, Helium, Crest, Ardia, Aside, Comet, Arc, Dia, Zen, OpenWork, Safari}.app` and `/System/Library/PrivateFrameworks/Safari.framework`.

- Chromium WebUI explainer: https://chromium.googlesource.com/chromium/src/+/main/docs/webui/webui_explainer.md
- Chromium Views overview: https://chromium.googlesource.com/chromium/src/+/main/docs/ui/views/overview.md
- Chromium Views design doc (Skia): https://www.chromium.org/developers/design-documents/chromeviews/
- Chromium top-chrome WebUI preload commit (M138): https://chromium.googlesource.com/chromium/src/+/3f93e353f964efad0d13081fee740f355bba57d7
- Chromium `log_web_ui_url.cc` (WebUIContentsPreloadManager): https://chromium.googlesource.com/chromium/src.git/+/lkgr-android-internal/chrome/browser/ui/webui/log_web_ui_url.cc
- Chromium iOS SwiftUI overflow menu commit: https://chromium.googlesource.com/chromium/src/+/092452d7da6fd92b7fce6ae8a7ef32b3d651338d
- Chromium iOS OverflowMenuModel in Swift: https://chromium.googlesource.com/chromium/src/+/376de757734a9a72e920dc574f5632ad9fb42e18
- Chromium Android tab UI README: https://chromium.googlesource.com/chromium/src/+/main/chrome/android/features/tab_ui
- Chromium Android compositor view: https://chromium.googlesource.com/chromium/src.git/+/HEAD/chrome/browser/android/compositor/compositor_view.cc
- Chrome for iOS open-sourced: https://blog.chromium.org/2017/01/open-sourcing-chrome-on-ios.html
- Microsoft, "An even faster Microsoft Edge" (WebUI 2.0): https://blogs.windows.com/msedgedev/2024/05/28/an-even-faster-microsoft-edge/
- Microsoft, "More Edge features get a performance boost": https://blogs.windows.com/msedgedev/2025/02/18/more-edge-features-get-a-performance-boost/
- The New Stack on Edge WebUI 2.0: https://thenewstack.io/from-react-to-html-first-microsoft-edge-debuts-webui-2-0/
- Brave `package.json`: https://raw.githubusercontent.com/brave/brave-core/master/package.json
- Brave iOS development wiki: https://github.com/brave/brave-browser/wiki/iOS-Development-Environment
- Brave 1.7 on iOS (WKWebView): https://brave.com/blog/brave-1-7-on-ios/
- Brave layoffs 2024: https://decrypt.co/246805/brave-browser-lays-off-27-employees-report
- Vivaldi Portal Windows coverage: https://www.thurrott.com/?p=287859 ; https://www.neowin.net/news/vivaldi-62-revamps-its-code-for-much-faster-ui-and-reduced-memory-usage/
- Vivaldi React UI (2016): https://www.infoq.com/news/2016/04/vivaldi-1/
- Vivaldi iOS on WebKit: https://www.theregister.com/2023/09/28/vivaldi_browser_ios/
- Vivaldi Technologies (employees): https://en.wikipedia.org/wiki/Vivaldi_Technologies
- Opera One announcement: https://www.techpowerup.com/307749/opera-unveils-opera-one-an-entirely-redesigned-browser
- Opera employees (estimates): https://www.reveliolabs.com/companies/opera/employees/ ; https://stockanalysis.com/quote/fra/2V8/employees/
- Helium repo: https://github.com/imputnet/helium
- Helium by imput (two people): https://discuss.privacyguides.net/t/helium-chromium-based-browser/29225 ; https://nitter.kareem.one/imputnet
- Min repo and package.json: https://github.com/minbrowser/min ; https://raw.githubusercontent.com/minbrowser/min/master/package.json
- Notebookcheck RAM test: https://www.notebookcheck.net/Checking-how-much-RAM-popular-Web-browsers-use.975889.0.html
- Firefox desktop overview: https://firefox-source-docs.mozilla.org/browser/overview.html
- Firefox performance best practices: https://firefox-source-docs.mozilla.org/performance/bestpractices.html
- GeckoView architecture: https://firefox-source-docs.mozilla.org/mobile/android/geckoview/contributor/geckoview-architecture.html
- Mozilla employees (estimate): https://www.reveliolabs.com/companies/mozilla/employees/
- Zen about page: https://zen-browser.app/about/
- Ladybird repo and site: https://github.com/LadybirdBrowser/ladybird ; https://ladybird.org/
- Ladybird AppKit UI commit mirror: https://remotebranch.eu/Stowage/ladybird/commits/commit/bf75f52ce0b39443701fe6a762da916e09aebc81/UI/AppKit
- Ladybird team size reports: https://gigazine.net/gsc_news/en/20240703-ladybird ; https://urandom.io/blog/2026-05-09-the-browser-with-no-ad-sales-department
- Orion 1.0 (Kagi): https://blog.kagi.com/orion
- Orion for Linux (WebKitGTK, GTK4): https://www.omgubuntu.co.uk/2026/08/orion-for-linux-0-4-1-beta
- SigmaOS (WebKit, SwiftUI): https://techcrunch.com/2022/11/16/sigmaos-raises-4-million-to-build-a-browser-for-productivity-nerds/ ; https://www.ycombinator.com/companies/sigmaos
- Atlassian acquires The Browser Company: https://www.engadget.com/big-tech/atlassian-is-buying-arc-maker-the-browser-company-for-610-million-145236236.html
- Dunton OpenWork report: `docs/research/openwork-deep-dive/report.html`
