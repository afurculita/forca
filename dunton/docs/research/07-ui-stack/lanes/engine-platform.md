# Lane report — engine embedding, DRM, native computer use, mobile, shared logic

Round 07, 2026-11-07. Lane: engine and platform. Author: research agent (Opus).

Every factual claim carries **[V]** (verified: I read the primary source, or I
inspected the installed app) or **[U]** (unverified: secondary source or my
inference). App inspection was read-only: bundle layout, `otool -L`, `nm -gU`,
`strings`, `codesign -d --entitlements`.

## Bottom line

1. **Keep the in-tree Helium fork. Do not use CEF, content shell, WebView2 or
   an OWL-style out-of-process host for the main browser.** Every serious
   Chromium browser I inspected links the full `chrome/` layer, even the ones
   with a custom shell (Dia, Crest, Ardia). The choice that is really open is
   how the Dunton UI attaches to that fork, not which engine package to use.
2. **Copy Crest's patch discipline.** Crest adds only 15 small patches plus
   46 new C++ files in its own overlay folder, and a C interface. Dunton should
   put its native code in new files under one `dunton/` overlay and keep edits
   to Chromium's own files to a short, named list.
3. **DRM on Mac: ship an in-app WebKit view for protected video, as Crest
   does, and apply for Widevine VMP in parallel.** Crest does this with a
   plain `WKWebView` and no special entitlement. Aside, a small startup, ships
   a Widevine VMP signature, so the licence is not out of reach for an indie.
4. **Computer use: an in-process CDP client inside Browser Core.** Crest
   already does exactly this with `DevToolsAgentHost::AttachClient`: no port,
   no extension, no relay. Read pages through Chromium's own accessibility
   snapshot. Chrome's own agent framework (`chrome/browser/actor`) is already
   compiled into Helium and is the best design to copy, but too tied to Gemini
   to depend on.
5. **iOS is a separate Swift + WKWebView app.** No vendor has shipped a
   non-WebKit iOS browser. Chrome, Edge, Brave and Crest all use WebKit there.
   Android means forking Chrome for Android; defer it.
6. **Shared logic: one small message-shaped core behind a tiny C interface**
   (Crest's `dispatch / query / drain` shape). Dunton Protocol is already
   message-shaped, and the shared JS today is only about 4,300 lines, so the
   language choice is still cheap. Pick the core language together with the
   UI toolkit: Rust if the UI is GPUI or Rune; otherwise keep JS and run it in
   the Runtime process on desktop and in JavaScriptCore on iOS.

## What shipping browsers actually do (inspected on this Mac)

| App (version) | Engine layout | UI host | Widevine VMP `.sig` | Agent / computer use |
| --- | --- | --- | --- | --- |
| **Aside** 1.0.1022.1 | In-tree Chromium fork, `Aside Framework.framework` [V] | Chromium **Views**: `chrome/browser/ui/aside_*_view.cc` (sidebar hover, tab switcher, profile menu) [V] | **Yes** (`Aside Framework.sig`) [V] | MV3 component extension "Aside Browsing Agent" with `debugger` + private `at.studio.Aside.*` APIs; a Node single-executable daemon (159 MB binary) that sends CDP `Input.dispatchMouseEvent/KeyEvent` and `Target.attachToTarget`; a separate Swift "Aside Computer Use.app" for the desktop (ScreenCaptureKit, Vision) [V] |
| **Crest** 0.8.50 | Chromium 155 owns `main` (executable is `Chromium`); Swift framework started via exported `crest_chromium_ui_start` [V] | SwiftUI/AppKit framework; C# NativeAOT core `CrestCore.Native.dylib` with 17 exported C functions (`crest_app_dispatch`, `crest_app_query`, `crest_app_drain`, …) [V] | **No** [V] | MCP helper inside the app; C++ `PageAgent` uses in-process `DevToolsAgentHost::AttachClient` [V] |
| **Ardia** 0.2.44 | Chromium 156 as a library: framework exports `ArdiaCoreMain`, ObjC classes `ArdiaCoreEngine`, `ArdiaCorePageView`, `ArdiaCoreTab` and ~70 `ac_*` C functions (bookmarks, extensions, passwords, tabs) [V] | Main binary links SwiftUI, AppKit, Metal, WebKit, `hermes.framework` (React Native) [V] | **No** [V] | not inspected |
| **Dia** 1.56 | `ArcCore.framework` = Chromium + Browser Company's own `arc/browser/*` layer with its own `arc_content_browser_client.cc`, yet still compiles 431 `chrome/browser/ui` and 191 `chrome/browser/extensions` sources [V] | Swift main binary linking AppKit, SwiftUI, Metal, JavaScriptCore, WebKit [V] | **Yes** (`ArcCore.sig`) [V] | not inspected |
| **Comet** 155 | In-tree fork, `Comet Framework` [V] | Views (by layout) [U] | **Yes** [V] | not inspected |
| **Helium** 0.16.2.1 | In-tree fork [V] | Views | **No** [V] | Compiles `chrome/browser/actor` (30 paths) and `chrome/browser/glic` (61 paths) [V] |
| Brave, Vivaldi, Opera Neon, Chrome, Edge | In-tree | Views (Vivaldi: web UI) [U] | **Yes** [V] | — |
| "ChatGPT.app" here | `com.openai.codex`, Electron (`app.asar`, `Codex Framework`) [V] | — | — | Not Atlas; Atlas is not installed, so OWL could not be inspected |

Two things stand out. The three browsers without a VMP signature (Helium,
Crest, Ardia) are exactly the ones that fall back to WebKit for streaming.
And a small startup (Aside) did get VMP, which weakens the "indies never get
the licence" belief in Dunton's research 05.

## (a) Ways to embed Chromium

| Option | Who uses it | Speed and memory | Patch burden | Extensions | Verdict for Dunton |
| --- | --- | --- | --- | --- | --- |
| **In-tree fork, UI in Views** | Chrome, Brave, Helium, Aside, Comet [V] | One process model, one GPU context, one text stack. Views already does screen readers and input methods on Mac (`ui/accessibility/platform`, `components/remote_cocoa` in Helium) [V] | UI code lives inside Chromium and is touched by every rebase. Brave limits this with `chromium_src` override files that shadow upstream files at compile time, and keeps `.patch` files only for what overrides cannot do [V] | Full | Strongest fit for speed and accessibility. Weakest for "agents write it": C++, 13 GB source, long builds. |
| **In-tree fork + native shell via C ABI, Chromium owns `main`** | Crest [V] | Same processes as Chrome. Native UI is AppKit/SwiftUI composited by Core Animation in the browser process. | Crest: **15 patches** (privacy, `native-host.patch`, MV2, unwind) plus **46 new files** in `Overlay/chrome/browser/ui/crest/` (`crest_engine_page.cc`, `_agent.cc`, `_extensions.cc`, …). A new Chrome stable must apply "every existing Crest hunk without fuzz" or publication stops [V] | Full (Chrome Web Store) [V] | Best model for Dunton's `dunton/` layer. |
| **In-tree fork as a library, shell owns `main`** | Ardia (RN macOS shell), Dia (Swift shell) [V] | Same as above. Dia shows a custom content client still pulls most of `chrome/` [V] | Larger: the library API surface (Ardia's ~70 `ac_*` functions) must be kept in sync with Chromium internals [V] | Full | Fine, but no clear gain over Crest's direction. |
| **Out-of-process engine host (OWL)** | ChatGPT Atlas | Chromium's browser process runs outside the app; Swift client talks Mojo with custom Swift bindings; Chromium boots asynchronously so the app starts faster; a Chromium crash does not take down the UI; engineers rarely build Chromium [U: OpenAI's post returned HTTP 403; claims taken from search summaries of it and ByteByteGo] | High: a Mojo bridge, Swift Mojo bindings, cross-process layer hosting and event translation | Full | Built for a team that wants UI devs never to touch Chromium. It adds a process and a cross-process compositing path. Too much infrastructure for one founder. |
| **CEF** | Spotify, many apps | Extra wrapper layer. The old "Alloy" bootstrap was removed around CEF 128; the Chrome bootstrap is the way forward, with an "Alloy style" for embedded views [U: forum + maintainer posts] | You inherit CEF's release lag on top of Chromium's | Chrome-style windows only [U] | Built for apps that embed a browser, not for a full browser. Reject. |
| **content shell** | Chromium test harness | Lightest | You re-build profiles, extensions, autofill, passwords, downloads yourself | None | Reject. Even Dia's custom content client keeps `chrome/` [V]. |
| **WebView2** (Windows) | Teams, many apps | Shared Edge runtime | None | Limited | Not for main pages (no control of profiles, updates, patches). Useful as a Windows DRM pane: Widevine works "out of the box" because the Edge runtime "already meets the Widevine specifications" (Microsoft staff) [V]. |
| **WKWebView** (Apple) | Crest, Ardia, every iOS browser | Separate WebKit processes | None | None | Mac DRM pane and the iOS engine. |

**What this means for the UI framework spike (ADR-0038).** Whatever toolkit
wins must host Chromium's page view inside its window: an `NSView` on Mac, a
child `HWND` on Windows, a surface on Linux. Views gets this for free. AppKit
gets it as an ordinary subview (Crest, Dia). A Rust GPU toolkit must embed a
foreign native view, which Rune does not document and GPUI does only through
third-party crates on Mac (shared brief). That is the single riskiest
integration point and should be the first thing the spike proves.

## (b) DRM per OS

| OS | Path | Cost | Evidence |
| --- | --- | --- | --- |
| **Mac** | **WKWebView + FairPlay** for protected video, auto-switch per site | Two website data stores per Space (sign-in in Chromium does not sign in WebKit); no extensions in WebKit pages; agents need a WebKit path or are kept out | Crest: "Netflix, Disney+, Max and Prime Video don't accept Chromium's Widevine, so they open in WebKit … with Apple's FairPlay"; the switch checks unsaved work first [V]. Crest's entitlements include no DRM or private entitlement, and its Swift framework uses public `WKWebView` [V]. FairPlay EME is reported missing in Mac Catalyst `WKWebView` (WebKit bug 284841) [U], so use an AppKit `WKWebView`, not Catalyst. |
| **Mac** | **Widevine VMP** (licence + signing) | Free licence that Google may refuse; VMP signing before code signing on Mac, after it on Windows | castLabs EVS docs on signing order [V via search summary, U]. Aside, Comet, Dia, Brave, Vivaldi, Opera Neon ship `.sig` files [V]. |
| **Windows** | **Widevine VMP** | Same licence | as above |
| **Windows** | **PlayReady via Media Foundation** inside Chromium | No Google licence. But Chromium enables PlayReady only on Windows Chrome-branded builds (`playready.gni`, still marked in development), and accepts only hardware-secure robustness `3000`; Microsoft's own string guide says plain `com.microsoft.playready` is deprecated, use `com.microsoft.playready.recommendation.3000` on capable hardware [U: source files and Microsoft Learn via search summary] | Whether Netflix and others accept a non-Edge PlayReady client is unknown [U]. Spike it. |
| **Windows** | **WebView2 pane** (the WKWebView pattern) | Edge runtime dependency, separate storage | "WebView2 … already meets the Widevine specifications" [V]. |
| **Linux** | ChromeOS CDM + ChromeOS user agent, 720p, ToS grey area | Already researched | Dunton research `2026-08-30-drm-without-widevine-license.md` option B. |

Recommendation: on Mac, build the WebKit pane in the first Browser milestone
(it is a known-good pattern) and file the Widevine application early. On
Windows, try PlayReady in a spike; fall back to a WebView2 pane. Never claim
playback a build cannot deliver.

## (c) Native computer use

### The options

| Path | How it works | Speed | Safety | Who does it |
| --- | --- | --- | --- | --- |
| **In-process CDP client** | `DevToolsAgentHost::GetOrCreateFor(web_contents)->AttachClient(this)`, then `DispatchProtocolMessage(this, bytes)`. No socket and no port; the port server is a separate API (`StartRemoteDebuggingServer`) [V] | One JSON encode per command, inside the browser process | Attach only after Run Grant + Browser Lease; never open a port; no "started debugging" bar because no extension is involved [U for the bar] | **Crest**: `crest_engine_agent.cc` uses `Input.dispatchMouseEvent`, `Input.dispatchKeyEvent`, `Input.insertText`, `Runtime.evaluate`, `Network.*`, `Emulation.setFocusEmulationEnabled` [V] |
| **Direct C++ APIs** | Read: `WebContents::RequestAXTreeSnapshot(callback, mode, max_nodes, timeout, policy)` returns a `ui::AXTreeUpdate` and walks into iframes and inner contents [V via test sources]. Act: render-widget input forwarding [U] | Fastest: no JSON | Same gates | Chromium tests |
| **Chrome's actor framework** | `chrome/browser/actor`: `ActorTask` → `ToolController` → tools → `ExecutionEngine`. Tools: click, type, scroll, scroll-to, drag-and-release, select, move mouse, navigate, wait, file upload, tab/window management, plus **page-stability** and **observation-delay** controllers [V]. Pages are read as Annotated Page Content, a structured tree marking buttons, links and fields, with "pre-action verification" [V via search summary of Blink's `content_extraction`] | Designed for this job | Has site policy and enterprise checks [V file names] | Chrome auto browse (launched Jan 2026) [U]. Compiled into Helium already [V] |
| **Extension + relay** | `chrome.debugger` in an extension, a local daemon over WebSocket or native messaging | Two or three hops | Infobar; the relay is an attack surface. OpenCode Browse says its sandbox "is not a security boundary" (shared brief) | Aside today (component extension + Node daemon) [V], OpenCode Browse |
| **OS-level** | Screen capture + synthetic OS events | Slowest, fragile | Needs Accessibility and Screen Recording permission | Aside Computer Use.app, for other apps [V] |

### Recommendation

Put a C++ `dunton/agent` module in the browser process with one `PageAgent`
per leased tab, like Crest's. Use the **in-process CDP client for actions**:
`Input.*` events are routed by Chromium the same way as DevTools input, are
stable across milestones, and agents and humans can read the commands. Use
**`RequestAXTreeSnapshot` for reading** and turn the tree into the compact
id-tagged list ADR-0038 asks for; fall back to a screenshot only for canvas,
video or maps. **Copy, do not call, Chrome's actor framework**: borrow its
page-stability wait, observation delay and pre-action checks. Its tools are
wired to `GlicActor` feature flags and Google's model contract, and they will
move every milestone.

Safety rules Crest already ships and Dunton should copy [V, Crest docs]:
agents never reach private windows, internal pages or files; password field
values are left out of snapshots; cookies and auth headers are hidden;
running page scripts is a separate opt-in; every agent tab shows a badge and a
coloured pointer; one "Stop" ends it.

**Flag for ADR-0034 ("AI off means gone").** If computer-use code is compiled
into the browser binary, it is mapped into memory even when AI is off, though
never run. A strict "not loaded" reading needs the module in a separate
library loaded on demand. This needs a founder ruling.

## (d) iOS and Android

- **Every shipping iOS browser uses WebKit.** Chrome for iOS uses WebKit
  [U, 2023 coverage]; Google's Blink-on-iOS work was an experimental content
  shell "not … available to users" [U]. Brave for iOS moved to `WKWebView`
  in 2018 and builds from `ios/brave-ios` inside brave-core [U]. Crest on
  iPhone and iPad uses WebKit and embeds the same .NET core [V].
- **BrowserEngineKit (EU)** [V, Apple]: a browser app needs the Web Browser
  Engine Entitlement, EU-only distribution, iOS 17.4 or iPadOS 18, 90% of Web
  Platform Tests and 80% of Test262 even without JIT, memory-safe languages
  "at a minimum for all code that processes web content", process separation
  with validated IPC, most vulnerabilities fixed within 30 days, and it must
  "not sync any state (including cookies)" with any other app. So an EU Blink
  build is a **separate app** with a memory-safety bar Chromium's C++ does
  not obviously meet. Japan allows it from iOS 26.2 with Memory Integrity
  Enforcement [U]. No vendor had shipped one by June 2026 [U].
- **So Dunton for iOS is Swift + SwiftUI/UIKit + WKWebView**, sharing only
  the core logic and protocol. Computer use there means `evaluateJavaScript`
  in an isolated `WKContentWorld`; there is no CDP [U].
- **Android**: Chromium runs natively, so a real Dunton for Android is a fork
  of Chrome for Android with a Java/Kotlin UI, a second large patch layer.
  Helium has no Android build [U]. Defer; if needed early, a thin client over
  the system WebView is the cheap path.

## (e) Shared logic across shells

Today's code [V]: `protocol` (657 lines) and `browser-contracts` (332) use no
Node APIs; `runtime-core` (1,482) and `project-store` (1,140) do. The Runtime
is a Node process started as a native-messaging host. `domain` is a README
only. About 4,300 lines in total, so a port now is days, not months.

| Option | Precedent | Desktop | iOS | Fits Chromium build | Agents can write and test it | Cost |
| --- | --- | --- | --- | --- | --- | --- |
| **JS in the Runtime process; shells are thin protocol clients** | Dunton today; Aside's Node daemon [V] | Yes | No background process on iOS, so JS must run in-app (JavaScriptCore) and Node APIs need ports | Not inside it; IPC hop | Best | A Node runtime per user; Aside's single binary is 159 MB on disk [V] |
| **Plain JS on JavaScriptCore / Hermes in each shell** | Ardia ships `hermes.framework` [V]; Dia links JavaScriptCore [V] | Yes | Yes (JSC is public) | Possible (V8 is already in the binary) [U] | Good | JIT limits on iOS for third-party JSC [U] |
| **Rust core + UniFFI** | Firefox `application-services`: Rust components with Kotlin and Swift bindings [V via repo summary] | Yes | Yes | Yes, Chromium builds Rust in-tree [U] | Good | UniFFI "changing rapidly" with sharp edges [V summary]; natural if UI is GPUI or Rune |
| **C# NativeAOT core** | Crest: 17-function C ABI, no .NET runtime dependency [V] | Yes | Yes, since .NET 9 [V via Learn summary] | Separate toolchain | Fair | Adds .NET to a C++ + JS repo |
| **Swift everywhere** | Arc for Windows on swift-winrt (shared brief) | Mac strong, Windows needs a toolchain team | Native | Via C ABI | Fair | The Browser Company hires compiler engineers for it |
| **Kotlin Multiplatform** | Compose for iOS stable in 1.8.0 (May 2025) [U] | Weak on desktop native | Yes | Poor fit | Fair | Swift export not GA [U] |

**Recommendation.** Whatever the language, use Crest's boundary: one core
with a tiny C interface — dispatch an intent, query a read model, drain
events, register an engine — and keep shells as pure drawing and input.
Dunton Protocol already speaks in snapshots and events (ADR-0031 P3), so the
interface can carry protocol messages. Then:

- If the UI spike picks **GPUI or Rune**, write the core in **Rust** and bind
  it with UniFFI for Swift (iOS) and Kotlin (Android). One language for UI
  and core on desktop.
- If it picks **Views or AppKit**, keep the core in **JS**: on desktop it
  stays in the Runtime process; on iOS it runs in JavaScriptCore. Move the
  Node-only parts of `runtime-core` behind small host adapters now.
- Avoid C#, Swift-on-Windows and KMP: each adds a toolchain that neither
  Chromium nor the existing packages use.

## What the spike should measure (this lane)

1. Host a Helium page view inside the candidate UI on Mac: focus, keyboard,
   IME, scroll, VoiceOver across the boundary.
2. In-process CDP + `RequestAXTreeSnapshot`: time to snapshot a typical page
   (budget 50 ms) and one click (budget 20 ms).
3. WKWebView FairPlay on Netflix inside the Dunton window, and the
   auto-switch.
4. Windows: PlayReady key-system support in a Helium Windows build.
5. Idle CPU and memory of Helium vs Crest vs Ardia vs Aside with one tab, as
   the baseline any Dunton UI must beat.

## Open questions

- Does strict ADR-0034 require computer-use code in a separately loaded
  library?
- Will Dunton apply for Widevine VMP now, given Aside got it?
- Is an EU-only Blink iOS app ever worth a separate binary and Apple's
  memory-safety bar? (Lane view: no.)
- What does Chromium's "Aperitif" helper (present in Crest, Ardia, Comet,
  Aside, Dia builds, absent in Helium 152) do? Not found in any source [V
  absence, U meaning].

## Sources

Installed apps inspected read-only: `/Applications/{Aside,Crest,Ardia,Comet,Dia,Arc,Helium,Brave Browser,Google Chrome,Microsoft Edge,Vivaldi,Opera Neon,ChatGPT}.app` (2026-11-07).

- Crest README and tree — https://github.com/pauljoda/Crest
- Crest Chromium engine README — https://github.com/pauljoda/Crest/blob/main/CrestEngines/Chromium/README.md
- Crest architecture — https://github.com/pauljoda/Crest/blob/main/Documentation/ARCHITECTURE.md
- Crest engines and DRM guide — https://github.com/pauljoda/Crest/blob/main/HelpCenter/docs/browsing/engines.md
- Crest coding agents guide — https://github.com/pauljoda/Crest/blob/main/HelpCenter/docs/browsing/coding-agents.md
- Crest in-process CDP agent — https://github.com/pauljoda/Crest/blob/main/CrestEngines/Chromium/Overlay/chrome/browser/ui/crest/crest_engine_agent.cc
- Helium patch tree (345 patches: 257 Helium, 70 ungoogled-chromium) — https://github.com/imputnet/helium (GitHub API, 2026-11-07)
- Brave, Patching Chromium — https://github.com/brave/brave-browser/wiki/Patching-Chromium
- Chromium `devtools_agent_host.h` — https://chromium.googlesource.com/chromium/src/+/main/content/public/browser/devtools_agent_host.h
- Chromium actor framework — https://chromium.googlesource.com/chromium/src/+/main/chrome/browser/actor/ and `/tools/`
- `RequestAXTreeSnapshot` tests — https://chromium.googlesource.com/chromium/src/+/HEAD/content/browser/accessibility/snapshot_ax_tree_browsertest.cc
- Annotated Page Content — https://chromium.googlesource.com/chromium/src/+/00b1750b7cc977e46ff486e2543f45dc706040a6/third_party/blink/renderer/modules/content_extraction
- Chromium PlayReady — https://chromium.googlesource.com/chromium/src/+/lkgr/components/cdm/renderer/playready_key_system_info.cc ; https://learn.microsoft.com/playready/overview/key-system-strings
- WebView2 Widevine — https://github.com/microsoft/live-share-sdk/issues/14
- castLabs EVS (VMP signing) — https://github.com/castlabs/electron-releases/wiki/EVS
- WebKit bug, FairPlay in Catalyst WKWebView — https://bugs.webkit.org/show_bug.cgi?id=284841
- OpenAI, Building ChatGPT Atlas (OWL) — https://openai.com/index/building-chatgpt-atlas/ (403 to fetch); https://blog.bytebytego.com/p/the-architecture-behind-atlas-openais
- CEF architecture and Alloy removal — https://bitbucket.org/chromiumembedded/cef/wiki/Architecture.md ; https://www.briskbard.com/forum/viewtopic.php?p=9733
- Apple, alternative browser engines (EU) — https://developer.apple.com/support/alternative-browser-engines/
- Japan non-WebKit browsers — https://www.macrumors.com/2025/08/07/japan-non-webkit-browsers-on-iphone/
- Blink on iOS experiment — https://9to5google.com/2023/02/06/google-chrome-blink-ios-webkit/
- Brave iOS on WKWebView — https://brave.com/blog/brave-1-7-on-ios/ ; brave-core README https://github.com/brave/brave-core
- Chrome auto browse launch — https://creati.ai/ai-news/2026-01-29/google-gemini-ai-auto-browse-chrome-launch
- Mozilla application-services — https://github.com/mozilla/application-services ; UniFFI https://github.com/mozilla/uniffi-rs
- .NET Native AOT on iOS — https://learn.microsoft.com/dotnet/core/deploying/native-aot/ios-like-platforms
- Compose Multiplatform 1.8.0 — https://blog.jetbrains.com/kotlin/2025/05/compose-multiplatform-1-8-0-released-compose-multiplatform-for-ios-is-stable-and-production-ready/
- Dunton: ADR-0027, ADR-0031, ADR-0038, `docs/research/2026-08-30-drm-without-widevine-license.md`, `docs/decisions/LOG.md`
