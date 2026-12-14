# Research 07: the UI and platform stack for Dunton — decision document

Date: 2026-11-07. Written by the final merger (Fable 5.1, fresh context).
Inputs: the shared brief, five lane reports, two blind recommendations
(Opus, Fable), and Astra's adversarial critique. I re-checked every claim
Astra disputed or added against its primary source. Section 5 says what I
found.

**Verified** = someone read the primary source or inspected the app.
**Unverified** = secondary source or a judgment. Every score is a judgment.

---

## 1. The answer

Build Dunton's own surfaces with **Chromium Views**, the toolkit the Helium
fork already draws with, on all three desktops. On the Mac, add a small
AppKit layer for Liquid Glass, menus and window behaviour, and grow it to
real AppKit controls where Views does not feel like a Mac. Run a spike
against one challenger: a full AppKit shell on the Mac. The spike decides.

| Surface | Pick | Why in one line |
| --- | --- | --- |
| **Mac shell** | Chromium Views + Skia, plus a `dunton/` AppKit bridge (`NSGlassEffectView`, native menus, window behaviour). Grow to selected AppKit controls where feel demands it. | Same process, same GPU path, same text and a11y plumbing as the page host. Chromium `main` already has `NSGlassEffectView` frame code behind a flag (verified). |
| **Challenger, Mac** | A full AppKit shell that owns the window (the Crest and Dia shape), Chromium keeps `main`. | Best Mac feel. Proven by Dia and Crest (verified). Costs a second desktop front end. The spike measures the gap. |
| **Windows shell** | Same Views code. Mica or acrylic through DWM for floating controls. | Chrome, Edge, Brave, Comet and Aside ship Views on Windows (verified). WinUI 3 cannot host a child HWND page cleanly (verified docs). |
| **Linux shell** | Same Views code. Ozone Wayland/X11, ATK for screen readers. | The only candidate with a proven Linux page host and a11y path (verified). |
| **iOS app** | Separate Swift app: UIKit for the browser frame and long lists, SwiftUI for forms, `WKWebView` for pages. | Every shipped iOS browser uses WebKit (verified). Chrome iOS is UIKit with small SwiftUI parts (verified). |
| **Chrome extension** | Keep the MV3 web UI (`packages/ui`, plain ES modules). | Chrome offers no other way in. It validates the product. It is not the speed bar (ADR-0038 § 3). |
| **Shared logic** | Keep JS (`protocol`, `domain`, `runtime-core`). Generate Swift and C++ types from the protocol. Put Node-only parts behind host adapters before iOS. | Avoids a rewrite tied to the UI choice. A Rust core stays possible later with bindings (Mozilla does this, verified). |
| **Computer use** | C++ `dunton/agent` in the browser process: read with `WebContents::RequestAXTreeSnapshot`, act with an in-process CDP client (`DevToolsAgentHost::AttachClient`). Thin native broker only; complex tree processing in a sandboxed or memory-safe layer. Separate dynamic library. | Crest ships the in-process CDP half (verified source). Dia ships the AX-tree shape (verified headers). Chromium's own AX security guide says complex processing must be sandboxed or memory-safe (verified). |
| **DRM, Mac** | In-app `WKWebView` pane for protected video, chosen per site before navigation, Profile-isolated. Apply for Widevine VMP now. Safari handoff as last fallback. | Crest and Ardia ship the pane with public API (verified). Aside, a small startup, has a Widevine signature (verified), so the licence is reachable. |
| **DRM, Windows** | Widevine VMP if granted; WebView2 pane until then. PlayReady is a separate spike. | PlayReady in Chromium is gated to Chrome-branded builds (unverified). |
| **DRM, Linux** | Widevine VMP if granted; else hand off to an installed browser. ChromeOS CDM path only behind a consent gate, never by default. | Research 2026-08-30 lesson. |
| **DRM, iOS** | WebKit and FairPlay, tested per service. | It is the engine anyway. |
| **Android** | Defer. | Helium has no Android build. |

### GPU UI and native feel, said plainly

The founder asked for a GPU UI and native feel. They only conflict if "GPU
UI" means "our own renderer". Views paints with Skia into Chromium's GPU
compositor (verified). AppKit views are composited on the GPU by
WindowServer. Both are GPU UIs. A custom GPU toolkit (Rune, GPUI, Slint)
adds a second GPU context and text stack, loses native text, menus and
materials, and no shipped browser uses one (three lanes agree). So the GPU
wish is met by the native path. Native feel decides between Views and
AppKit, not between native and custom.

---

## 2. How sure we are, and the biggest risk

**High confidence (all three agents agree, all primary sources checked):**
no custom GPU toolkit; no web UI for Dunton surfaces; Swift on WebKit for
iOS; computer use in-process with no extension and no relay; a WebKit DRM
pane plus a Widevine application; shared logic stays JS for now.

**Medium confidence (about 70%):** Views with a Mac bridge beats a full
AppKit shell for Dunton. Views wins on one desktop codebase, free page
hosting, and no second front end. AppKit wins on Mac feel and probably on
the agent build loop. Nobody has measured either gap. The spike in section
6 measures both, with a fair build comparison. If AppKit wins by the
numbers in section 6, switch; the plan is written for that.

**The one biggest risk (Astra's, and I agree): ownership cost.** Both
recommendations describe native product UI as a thin drawing layer. It is
not. Dunton needs rich surfaces: a virtualised Resource library, streaming
Threads with text selection and code blocks, review flows, moments. On
either toolkit, one founder plus agents must write and keep those controls,
their accessibility semantics, keyboard paths and recovery, while keeping
Chromium current. Views gives plumbing, not finished controls (Chromium's
own a11y guide says new controls need author work, verified). AppKit gives
finished controls but a second front end. The spike must include one rich
Thread surface, not only a sidebar and a command box, or it will not show
this cost.

---

## 3. The full comparison

### Criteria and weights

The founder set the order: performance first, native feel second. GPU is
weighted low on purpose: every serious candidate is GPU-composited, so it
barely separates them.

| Code | Criterion | Weight |
| --- | --- | ---: |
| S | Golden-rule speed and memory: zero idle frames, < 60 MB, no extra renderer | 22 |
| N | Native feel: controls, menus, text, scrolling, shortcuts, windows, materials | 15 |
| H | Hosting the live Helium page: focus, IME, scroll, popups over it | 12 |
| A | Accessibility and input methods | 10 |
| T | Agent buildability: edit-build-run loop, headless tests, training data | 10 |
| X | Cross-OS reach including iOS | 8 |
| M | Maturity and vendor risk | 8 |
| C | Cost for one founder plus agents | 7 |
| D | Design fidelity: Liquid Glass, moments | 5 |
| G | GPU UI | 3 |

### Matrix (1 = worst, 5 = best; total = weighted average out of 5)

Scores adopt Astra's corrections: the AppKit-inside-Views arrangement loses
hosting and maturity points (`NativeViewHostMac` gaps, verified); the Views
bridge loses a design point (glass is a frame primitive, not clipped floating
controls, verified); T is 3 for both Views and AppKit because neither
build-loop claim is measured; Qt rises to a reserve (its warning was
misquoted, verified); Web UI keeps its gate failure but for the right reason
(one *shared* extra renderer, verified, not one per surface).

| # | Stack | S | N | H | A | T | X | M | C | D | G | **Total** | Gate |
| --- | --- | -: | -: | -: | -: | -: | -: | -: | -: | -: | -: | -: | --- |
| 1 | **Views all desktops + Mac AppKit bridge (glass, menus) + Swift iOS** | 5 | 4 | 5 | 5 | 3 | 4 | 5 | 4 | 4 | 5 | **4.45** | passes on paper |
| 2 | **Full AppKit shell owns the Mac window (Crest/Dia) + Views Win/Linux + Swift iOS** | 5 | 5 | 4 | 5 | 3 | 4 | 4 | 2 | 5 | 5 | **4.31** | passes on paper |
| 3 | Views structure + selected AppKit controls (bounded hybrid) + Swift iOS | 5 | 4 | 4 | 5 | 3 | 4 | 4 | 4 | 5 | 5 | **4.30** | passes on paper; same path as #1, grown |
| 4 | Views all desktops, no bridge (Skia-drawn glass) + Swift iOS | 5 | 3 | 5 | 5 | 3 | 4 | 5 | 4 | 3 | 5 | **4.25** | passes |
| 5 | AppKit surfaces hosted *inside* Helium's Views window (Opus's exact shape) + Views Win/Linux + Swift iOS | 5 | 5 | 3 | 4 | 3 | 4 | 4 | 3 | 5 | 5 | **4.16** | hosting primitive has gaps |
| 6 | AppKit Mac + WinUI 3 Windows + GTK 4 Linux + Swift iOS | 5 | 5 | 2 | 4 | 3 | 4 | 4 | 1 | 5 | 5 | **3.90** | GTK hosting unproven; three shells |
| 7 | Web UI in Chromium (Vivaldi style) + Swift iOS | 2 | 2 | 5 | 5 | 5 | 4 | 5 | 5 | 3 | 4 | **3.68** | **fails**: one shared extra renderer |
| 8 | Swift everywhere: AppKit Mac + Swift on WinUI (Arc path) + Swift iOS | 4 | 5 | 3 | 4 | 3 | 4 | 2 | 1 | 5 | 5 | **3.64** | needs a toolchain team |
| 9 | React Native Mac/Win/iOS + Views Linux (Ardia path) | 3 | 4 | 4 | 4 | 4 | 5 | 2 | 3 | 4 | 4 | **3.63** | resident JS VM vs idle budget |
| 10 | OWL style: Chromium out of process + AppKit client | 3 | 5 | 3 | 4 | 4 | 2 | 3 | 1 | 5 | 5 | **3.44** | adds a process |
| 11 | Qt Quick all desktops + iOS | 3 | 2 | 3 | 4 | 4 | 5 | 4 | 3 | 3 | 5 | **3.35** | reserve: Helium hosting unproven |
| 12 | Slint all desktops + iOS | 4 | 2 | 1 | 3 | 4 | 4 | 3 | 3 | 3 | 5 | **3.07** | no native-view embedding |
| 13 | GPUI all desktops + Swift iOS | 4 | 2 | 2 | 3 | 3 | 3 | 2 | 2 | 3 | 5 | **2.86** | Chromium hosting unproven |
| 14 | Flutter everywhere | 2 | 2 | 1 | 3 | 5 | 5 | 3 | 3 | 3 | 5 | **2.81** | `AppKitView` "expensive", no gestures |
| 15 | Rune all desktops + Swift iOS | 4 | 1 | 1 | 1 | 4 | 3 | 1 | 1 | 3 | 5 | **2.34** | **fails**: no screen reader |

**Sensitivity.** #1 and #2 are 0.14 apart. If the spike shows AppKit's
agent loop is twice as fast (T: 5 vs 3), #2 moves to 4.51 and wins. If the
spike shows Views feel on the Mac is not enough (#1 N drops to 3), #2 wins.
Nothing else in the matrix is close. **So the spike decides between #1 and
#2, on two measured numbers: agent throughput and Mac feel.**

### One paragraph per serious option

**#1 Views + Mac bridge.** The toolkit Helium already uses. Pages are
hosted by `views::WebView`, the way Chrome shows every tab. Screen readers,
IME and GPU compositing are wired. Glass comes from Chromium's own
`GlassFrameBackgroundView : NSGlassEffectView`, present on `main` behind
`features::IsGlassFrameEnabled()` on macOS 26 (verified). Two known traps,
both documented in that file (verified): the glass view intercepts hit
testing even when placed below, and a fully transparent window background
makes AppKit invalidate every frame, which Chromium works around with alpha
0.001. The cost is C++ inside the fork, every rebase touching `dunton/`,
and Views feel being Chrome feel, not Mac feel, outside the bridge.

**#2 Full AppKit shell (Crest/Dia shape).** Chromium keeps `main` and the
run loop; Swift hosts the page `NSView` through a C ABI. Crest proves one
person can do it with 15 patches and 46 overlay files (verified). Dia, the
best-funded native Mac browser, chose AppKit over SwiftUI for speed
(verified). Native text, menus, glass, Writing Tools and VoiceOver come
free. The cost: a second desktop front end for Windows and Linux (Kagi
with six people just gave up two OSes on the per-OS native path, verified),
and Dunton must redraw Chromium's own prompts. Important: if the Mac goes
AppKit, own the window. Do not host AppKit surfaces inside the Views window
(#5): `NativeViewHostMac` has no child widgets, `NOTIMPLEMENTED` clipping,
no fast resize and a hard accessibility-parent problem (verified source).

**#3 Bounded hybrid.** Astra's ask: Views for structure, AppKit controls
where native behaviour matters (text editing, long lists). This is #1 grown
as needed, not a separate candidate. The spike prices it by adding one
AppKit control to #1.

**#7 Web UI.** Agents build it fastest and the lanes show it works
(Vivaldi, Firefox, Edge's WebUI 2.0). It fails the founder's binding rule.
Correction to both syntheses: Chromium runs Top Chrome WebUIs in one
*dedicated shared* renderer process, not one per surface (verified). That is
still one extra renderer, still preloaded to hide latency, still forbidden.

**#9 React Native.** Ardia proves it works on the Mac with native AppKit
views. Hermes stays resident (verified bundle), Ardia is on the legacy RN
architecture (verified), and there is no Linux. The idle budget and vendor
risk rank it below native.

**#10 OWL.** OpenAI designed OWL so the app never builds Chromium and never
freezes when Chromium does (verified post). OpenAI then retired Atlas and
moved to a web UI on OWL (verified bundle). A Mojo bridge plus Swift
bindings is too much infrastructure for one founder. Keep one lesson: a UI
build target that does not rebuild Chromium.

**#11 Qt Quick.** Both syntheses dismissed Qt with a misquote. Qt's
`QWindow::fromWinId` documents embedding a native window; the "untested"
warning is about manipulating or observing that window beyond reparenting
(verified docs). Qt 6.7's `WindowContainer` shows native web views with
overlays (verified blog, tech preview; Wayland not mentioned). Qt deserves a
reserve seat with explicit hosting risk. It does not pass native feel and it
has no Helium hosting evidence.

**#13 GPUI, #15 Rune, #12 Slint.** No browser uses them. GPUI's
`gpui-webview` now overlays above a WKWebView on macOS with `gpui-fast`,
not on Windows or Wayland, and that is wry's view, not Chromium's (verified
docs.rs). Rune has no AccessKit in its `Cargo.toml` (verified). Slint has
no native-view embedding. All three add a second GPU and text stack. Reopen
only if one shows Chromium's page view hosted with popups above it and
VoiceOver passing.

---

## 4. What shipped browsers use

From the lanes (verified by bundle inspection unless marked).

| Browser | Engine | UI toolkit (Mac / Windows / Linux) | iOS | Computer use | DRM |
| --- | --- | --- | --- | --- | --- |
| Chrome 156 | Chromium | Views everywhere; Mac Views Widget in an NSWindow; WebUI for settings etc. | `ios/chrome`, UIKit + SwiftUI parts, WebKit | Gemini auto-browse (unverified detail) | Widevine |
| Edge 157 | Chromium | Views + many web surfaces ("WebUI 2.0", 14+ surfaces moved off React for speed) | WebKit (unverified) | Copilot Mode | Widevine + PlayReady (unverified) |
| Brave 152 | Chromium | Views; `brave://` pages React | Swift, WKWebView | none | Widevine on request (unverified) |
| Vivaldi 8.2 | Chromium | React web app for the whole chrome | WebKit | none | Widevine (unverified) |
| Opera / Neon | Chromium | Views + web panels | WebKit (unverified) | Neon Do on DOM data; Neon Make in cloud VMs (unverified) | Widevine |
| Helium 0.16 | Chromium 152 | Plain Views, no extra framework; 2 people | none | none | no Widevine |
| **Aside** 1.0 | Chromium 154 | Views classes (`aside_tab_switcher_view.cc` etc.) **plus** a web side panel in a built-in extension, plus a 159 MB Node daemon; Mac + Windows | none | MV3 extension + `chrome.debugger` + native messaging; separate Swift app for desktop | Widevine `.sig` present |
| Comet 155 | Chromium | Views + bundled extensions (`perplexity.crx`, `agents.crx`) | iOS Mar 2026 (engine not public) | `comet-agent` MV3 + `debugger` | Widevine |
| Dia 1.56 | Chromium 157 in `ArcCore.framework` | AppKit (SwiftUI dropped on Mac for speed; still linked); Windows stack not public | none | native ADK: typed AX nodes, capture, input, in-process | Widevine |
| Arc | Chromium 156 in `ArcCore` | Swift/AppKit Mac; Swift on WinUI 3 Windows (`swift-winrt`) | Arc Search (not a full browser) | none | Widevine |
| Crest 0.8 | Chromium 155 in-process + WebKit for DRM | SwiftUI shell, C# NativeAOT core, C ABI; Mac only | WebKit | in-process CDP client, no port | WebKit pane (FairPlay) |
| Ardia 0.2 | Chromium 156 + WebKit for streaming | React Native macOS (Expo, Hermes, legacy arch) + Metal shaders | RN is iOS-first | unknown | WebKit pane |
| ChatGPT app (ex-Atlas) | OWL: Chromium 156 out of process | Web UI (Electron API compiled into OWL) + native glass in compositor | ChatGPT mobile apps, no browser | Node sidecar, Playwright + raw CDP (`Accessibility.getFullAXTree`) | n/a |
| **OpenWork** 0.18 | Electron | Electron + React (same React app runs in a browser); not a browser | n/a | Electron `WebContentsView` + CDP target to an OpenCode plugin | none unless licensed (unverified) |
| BrowserOS | Chromium fork | Views; dashboard WXT + React extension | none | Rust `claw-server` with MCP + Rust CDP crate | unknown |
| Claude for Chrome | Google Chrome | side panel (web) | no | `scripting` + `debugger` | Chrome's own |
| Firefox / Zen | Gecko | HTML/CSS/JS chrome in the parent process | Swift shell on WKWebView (unverified) | none | Widevine as GMP plugin (unverified) |
| Safari 27 | WebKit | AppKit + SwiftUI parts | UIKit/SwiftUI (unverified) | none | FairPlay |
| Orion | WebKit | native Mac (toolkit not named); **Linux and Windows ended 2026-10-02** (verified) | iOS app | none | FairPlay via WebKit |
| Min | Electron | HTML/CSS/JS; one author | none | none | castLabs build needed (unverified) |

What this table teaches: nobody ships a custom GPU toolkit for browser
chrome; every small team either takes the engine's own UI (Helium) or
writes one native shell on one OS (Crest, Orion); every team with a web UI
layer over Chromium is 60 people or more; every funded AI browser ships
Widevine; the fast computer-use path (Dia, Crest) is in-process with no
extension and no debug bar.

---

## 5. Where Opus, Fable and Astra agreed and disagreed

### Agreed (all three, and I adopt)

- No custom GPU toolkit. Rune fails the screen-reader gate. Slint has no
  native-view embedding. GPUI hosting Chromium's view is **unproven, not
  impossible**: `gpui-webview` already draws GPUI popups above a native web
  view on macOS (WKWebView, `gpui-fast`), and popups as child windows are a
  second known way (corrected 2026-11-12). **Probe result, 2026-11-12:
  GPUI hosts CEF's live page with a GPUI popup above it**, on both routes;
  focus needs two small fixes; at-rest cost matches CEF alone; edit loop
  1.4 s. VoiceOver and real input are not tested yet.
  See `.work/ui-spike/REPORT-gpui-probe.md`.
- No web UI for Dunton surfaces.
- iOS: separate Swift app on WebKit.
- Computer use: in-process, AX tree first, CDP `Input.*` to act, no
  extension, no relay, gated by Run Grant and Browser Lease.
- DRM: WebKit pane on the Mac now, Widevine VMP application now.
- Shared logic stays JS.
- The spike decides between Views and AppKit.

### Disagreed, and how each was settled

| Question | Opus | Fable | Astra (blind lane) | Astra (critique) | Settled |
| --- | --- | --- | --- | --- | --- |
| Mac default | AppKit surfaces inside the Helium Views window | Views + Mac bridge | Views + Mac bridge | Views is the lower-risk default; AppKit a credible challenger | **Views + bridge as default, AppKit shell as the spike challenger.** Two of three blind voices plus the critic chose Views. Opus's lead rested on an unmeasured build-speed gap (see next row). |
| If AppKit on Mac, host it inside the Views window or own the window? | Inside the Views window (`NativeViewHostMac`) | n/a | n/a | `NativeViewHostMac` has gaps | **Own the window (Crest/Dia shape).** I read `native_view_host_mac.mm`: "no support for hosting its own child widgets", `InstallClip` and `UninstallClip` are `NOTIMPLEMENTED`, `fast_resize` is a TODO, accessibility parent "not easy". Verified. Opus's exact shape is #5, below the full shell. |
| Agent build loop | Swift rebuilds in seconds; a Views change relinks a 250 MB framework (decisive) | Views build is hours but cacheable | Views authoring may be slower; must be measured | Opus compared against a non-component build | **Astra is right.** Chromium's Mac build docs: `is_component_build = true` "makes incremental builds much faster", at the cost of a binary that opens less quickly. Verified. The spike uses component builds for the loop measurement and a release build for performance. T = 3 for both until measured. |
| Native feel score for AppKit vs Views + bridge | AppKit 5, Views 4 | AppKit 4, Views + bridge 4 | n/a | Fable's matrix hid its own claimed AppKit advantage | **AppKit 5, Views + bridge 4.** Fable's 4/4 was inconsistent with its own text. |
| "Meets the golden rule by construction" | n/a | Yes, for Views | Foundation verified, Dunton performance unverified | False confidence | **Astra is right.** No extra renderer follows from the design. 60 MB, 50 ms and one-frame latency do not. `browser_native_widget_mac.mm` documents a transparent background causing continuous invalidation and high CPU, worked around with alpha 0.001. Verified. Views can still be misused. |
| Qt Quick | Dismissed: foreign windows "untested" | Dismissed, same quote | Scored 3.92, third | Misquoted; Qt documents embedding | **Astra is right.** `QWindow::fromWinId` docs: embedding is supported "on platforms which support it"; "untested" refers to manipulating or observing the native window beyond reparenting. Verified. Qt is a reserve with explicit hosting risk, not dismissed. |
| Web UI renderer cost | "renderer per surface" | "renderer per surface" | n/a | Wrong: shared Top Chrome renderer | **Astra is right.** `chrome_content_browser_client.cc`: "Top Chrome WebUIs run in a dedicated shared WebUI renderer process". Verified. Still one extra renderer; the gate failure stands for the right reason. |
| "AI off means gone" by separate library | Separate library is the only honest reading | Separate library from the start | Needs a separate loading boundary; a dormant thread does not count | A library does not settle it: `dlclose` often cannot unload; the Runtime eagerly imports provider and Thread code; ADR-0034 is per Profile and Project | **Astra is right on all three.** Apple DTS (Quinn): "In many cases [dlclose is] unable to actually unload the library. This limitation is fundamental to the system." Verified. `runtime-service.js` imports `ProviderRegistry` and `ThreadService` at module load (verified, lines 10–11). ADR-0034 item 3: Profile sets the limit, Project can be stricter; item 6 says no model downloaded or started, no provider connection opened. So: a separate library gives cold-start absence; after use, the honest promise is "no AI process, no connection, no timer", not "unmapped". Per-space off is a refusal gate in the Runtime, not an unload. Both promises go in the spike gate as written. |
| AX processing in privileged C++ | Yes | Yes | Narrow native adapter | Chromium says complex processing must be sandboxed or memory-safe | **Astra is right.** Chromium's AX security guide: "Object ids in snapshots can be faked or duplicated", "The only safe way to process this information is in a sandboxed environment or memory-safe language." Verified. The broker in C++ stays thin: snapshot, forward, act. Compaction, redaction and diffing go in a sandboxed utility process or in the Runtime. Security is the one rule above the golden rule, so this costs latency on purpose. |
| iOS port cost | "about 4,300 lines, days" | same | Mobile needs its own execution and storage | Line count does not price it | **Astra is right.** `packages/domain/README.md` calls itself "the future home" (verified). `portable-project-store.js` imports `node:crypto`, `node:fs/promises`, `node:os`, `node:path` (verified). My own count of non-test JS in `protocol`, `domain`, `runtime-core` is 2,139 lines, not 4,300; either way the cost is host adapters, storage durability, suspension and recovery, not lines. iOS is "later"; the number is unknown and is not a toolkit input. |
| DRM failure in the spike | Removes that claim, not the stack | Every gate must pass | Separate track | Opus is right | **Opus is right.** DRM and AI-off are separate tracks. A streaming failure cannot reject a toolkit. |
| Computer-use tests | Timing only | Timing plus 1,000 denied cases | Validate grant and lease at execution time, bind targets to document generation | Fable's is stronger; both lack target lifetime | **Fable plus Astra.** Denied cases stay. Add: element refs bound to document generation, revalidated per action in a batch, batch stops when authority lapses. |
| Spike length | 2 weeks | 4 weeks | 2 weeks | Fewer ambitions, better representative work | **3 weeks**, with the Thread surface and one real Project workflow added, and DRM/AI-off as side tracks that do not gate the toolkit pick. |
| Rust core | Only if the UI is Rust | Only if the UI is Rust | n/a | Wrong link: Mozilla shares Rust via bindings | **Astra is right on the reason.** `mozilla/application-services`: "a core of shared code written in Rust, wrapped with native language bindings" via UniFFI for Kotlin and Swift. Verified. Keep JS because a rewrite is unneeded now, not because the UI language forbids Rust. |

---

## 6. The spike

**Three weeks. One founder, agents in parallel tracks. Slowest supported
Mac (decision D7), at 60 Hz and 120 Hz.**

**Candidates.**
- **A = Views + Mac bridge** (#1). Glass from Chromium's `GlassFrame` code.
  One AppKit control added mid-spike to price the hybrid (#3).
- **B = Full AppKit shell owning the window** (#2, Crest/Dia shape).
  Chromium keeps `main`; Swift framework built outside the Chromium build;
  `dunton/` C interface (dispatch, query, drain, view handles).
- **C = GPUI**, one-day hosting probe only: can Chromium's page `NSView`
  sit in a GPUI window with focus and a popup over it. Stop on failure.
- **Q = Qt Quick**, one-day hosting probe only, same test. Reserve.
- Rune: one hour on paper (has AccessKit landed?). Not built.

**Same work in A and B.** Sidebar with 1,000 Resources (virtualised);
command box with typing; a live Helium page beside them; one glass floating
control; one moment (the paper boat); **one Thread with 200 messages
including text selection, links and code blocks**; **one real Project
workflow including Runtime disconnection and recovery**.

| Week | Work | Output |
| --- | --- | --- |
| 1 | Pinned, reproducible Helium build: release build for measurement, component build for the agent loop. Baseline idle CPU, RSS, process list, first frame for plain Helium. Presentation-timestamp hooks. Day 3: GPUI and Qt probes. | Baseline table or the spike stops. Probe verdicts. |
| 2 | Build A and B with the full surface list above. `dunton/agent` read and act calls behind a thin broker. | Two working builds. |
| 3 | Measure everything below. VoiceOver by hand, ten flows. Agents make three equal product changes in A and in B, timed, with the same component build for A. One rebase rehearsal onto the next Helium tag. Side tracks: WKWebView DRM pane on two services; AI-off process inventory. | The decision, with raw traces attached. |

**Gates. Toolkit gates must all pass. Side-track gates report but do not
reject a toolkit.**

| Gate | Pass | Kind |
| --- | --- | --- |
| UI memory | < **60 MB** added over plain Helium, all surfaces open; browser + GPU + any added process counted; WebKit pane processes counted in the total when open | toolkit |
| Renderers | **Zero** extra renderer processes for Dunton UI | toolkit |
| Idle | Five minutes static: **zero** Dunton frames; CPU within **0.1% of one core** of baseline; glass visible: still zero | toolkit |
| Input latency | p99 key-to-presented-frame **≤ 8.3 ms at 120 Hz, ≤ 16.7 ms at 60 Hz**, over 1,000 events, release build | toolkit |
| Open a surface | p99 first useful frame **< 50 ms**, cold and warm | toolkit |
| Animation | **< 1%** missed frames over 100 runs; zero frames after settle; glass over a scrolling page < 1% missed | toolkit |
| Page hosting | **100/100** on focus hand-off, IME in page and command box, `<select>` popup, Dunton popup over the page, drag-drop, fullscreen, resize, mixed DPI | toolkit |
| Thread surface | Text selection, copy, link activation, code block scroll all work with keyboard and VoiceOver; no dropped frames while streaming 200 messages | toolkit |
| VoiceOver | **Zero** blocking failures in ten flows; every control has name, role, state, keyboard path | toolkit |
| Input methods | **100%** correct: Romanian diacritics, dead keys, Japanese and Chinese composition, emoji, undo | toolkit |
| Agent loop | Median edit-to-running UI change, **component build for A**, Swift framework for B. Report both. **Proposed hard limit (Claude, 2026-11-07; founder has not decided): median ≤ 60 s** on the founder's Mac, with no full engine build in the loop; a candidate over it would fail. Below the limit, B counts as "much faster" only at **≥ 2x** | toolkit (ratio decides #1 vs #2; limit proposed) |
| Agent throughput | Three equal changes each accepted in **≤ 4 h** with **≤ 30 min** founder help; report A and B. B wins the point only at **≥ 1.5x** | toolkit (decides #1 vs #2) |
| Headless tests | **100** consecutive runs, no manual recovery, UI-tree dump and image per run | toolkit |
| Rebase | Next Helium tag applied and green in **≤ 4 founder-hours** | toolkit |
| Computer use | AX snapshot p95 **≤ 50 ms**, one action p95 **≤ 20 ms** on a fixed 50-page set, through the thin broker; **1,000/1,000** denied cases rejected (expired grant, wrong lease, stale document generation, cross-Profile, browser-shortcut escape); a batch stops when a grant is revoked mid-batch | side track |
| AI off, global | **Zero** AI processes, sockets, timers, provider connections at cold start; after on→off the same, plus the agent library not re-entered. Report whether it unmapped; do not require it | side track |
| AI off, per space | An AI-off Project inside an AI-on Profile: every model call and agent action refused by the Runtime, **100/100** | side track |
| DRM pane | Two services: log in, ten minutes, seek, fullscreen, subtitles; record resolution. A failure removes that service's claim, nothing else | side track |

**Decision rule.** Pick among toolkit candidates that pass every toolkit
gate. If both A and B pass: A wins unless B hits **both** the 2x loop and
1.5x throughput marks, or the founder judges A's Mac screens "not Mac" with
the bridge and one AppKit control in place. If only B passes, take #2. If
neither passes, do not change the budgets; re-measure Chrome itself on the
same machine and find out what was wrong, then bring the result to the
founder as a separate decision.

---

## 7. Decisions for the founder

**D1. Mac shell.**
- **A. Views + Mac AppKit bridge, grown to AppKit controls where needed (recommended).** One desktop codebase; the spike must prove feel.
- B. Full AppKit shell that owns the window (Crest/Dia). Best Mac feel; second desktop front end later.
- C. Let the spike decide between A and B on the two measured numbers. (This is what section 6 does; A is the default if both pass.)

**D2. Spike candidates (amends ADR-0038 § 4, which lists Views, Rune, GPUI).**
- **A. Views + bridge and full AppKit shell built fully; GPUI and Qt one-day probes; Rune on paper (recommended).**
- B. Keep ADR-0038's three and add AppKit.
- C. Views and AppKit only, no probes.

**D3. Windows and Linux toolkit, when they come.**
- **A. Chromium Views (recommended).** Same code under D1-A; second front end under D1-B.
- B. WinUI 3 and GTK 4. Orion just quit this path.
- C. Decide when Windows is scheduled.

**D4. Linux at launch.**
- A. Yes, with Windows.
- **B. After Windows (recommended).** Rules nothing out under D3-A.

**D5. Mac DRM.**
- **A. WebKit pane now, Widevine VMP application now (recommended).**
- B. WebKit pane only.
- C. Safari handoff only.

**D6. "AI off means gone", the honest reading.**
- **A. Separate agent library loaded on first Run Grant; after off, zero processes, connections, timers; unmapping reported, not promised; per-space off is a Runtime refusal gate (recommended).**
- B. Require true unmapping. Apple says `dlclose` often cannot do this; this option may be impossible to keep.
- C. Compiled in, never run when off. Mapped always.

**D7. Slowest supported Mac (sets every budget).**
- **A. M1, 8 GB (recommended).**
- B. M2, 8 GB.
- C. Intel too. Not recommended; Helium is Apple Silicon first.

**D8. Computer-use processing.**
- **A. Thin C++ broker; compaction, redaction and diffing in a sandboxed utility process or the Runtime (recommended).** Costs some latency; security outranks the golden rule.
- B. All in the browser process in C++. Faster; against Chromium's own AX security guide.

**D9. Shared logic language.**
- **A. Keep JS; generate Swift and C++ types from the protocol; host adapters before iOS (recommended).**
- B. Rust core with UniFFI bindings now. Possible without a Rust UI; not needed yet.

**D10. iOS shell.**
- **A. UIKit frame, SwiftUI forms, WKWebView (recommended).**
- B. All SwiftUI. Dia's Mac experience warns about long lists.

---

## 8. Links

Lane reports:
- [AI-first and agentic browsers](lanes/ai-browsers.md)
- [Established and indie browser stacks](lanes/browser-stacks.md)
- [UI toolkits](lanes/toolkits.md)
- [Engine and platform](lanes/engine-platform.md)
- [Astra blind lane](lanes/astra-blind.md)

Recommendations and critique:
- [Opus synthesis](synthesis-opus.md)
- [Fable synthesis](synthesis-fable.md)
- [Astra critique](critique-astra.md)

Briefs: [shared context](briefs/shared-context.md), [astra-blind](briefs/astra-blind.md), [astra-critic](briefs/astra-critic.md).

Primary sources I re-checked on 2026-11-07 for section 5:
- Chromium Mac build instructions (component builds): https://raw.githubusercontent.com/chromium/chromium/main/docs/mac_build_instructions.md
- `NativeViewHostMac`: https://raw.githubusercontent.com/chromium/chromium/main/ui/views/controls/native/native_view_host_mac.mm
- Chromium Mac glass frame: https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/ui/views/frame/browser_native_widget_mac.mm
- Top Chrome shared WebUI renderer: https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/chrome_content_browser_client.cc
- Chromium AX tree security guidelines: https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/security/ax-tree-security-guidelines.md
- Qt `QWindow::fromWinId`: https://doc.qt.io/qt-6/qwindow.html#fromWinId ; Qt Quick window embedding: https://www.qt.io/blog/window-embedding-in-qt-quick
- Apple DTS on `dlclose`: https://developer.apple.com/forums/thread/806035
- Mozilla application-services (Rust via UniFFI): https://github.com/mozilla/application-services
- Repo: `packages/runtime-core/src/runtime-service.js`, `packages/project-store/src/portable-project-store.js`, `packages/domain/README.md`, `docs/decisions/ADR-0034`, `docs/decisions/ADR-0038`.
