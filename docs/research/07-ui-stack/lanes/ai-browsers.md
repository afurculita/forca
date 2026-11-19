# Lane: how AI-first and agentic browsers are built

Round 07, UI stack. Date: 2026-11-07. Author: research agent (Opus).

Legend. **Verified** = I read the primary source (vendor docs, repo) or
inspected the installed app in `/Applications` myself, read-only.
**Unverified** = secondary press, search excerpts, or my inference.
Bundle facts below come from `Info.plist`, `ls Contents/Frameworks`,
`otool -L` on the main binary, framework `Helpers`, bundled JS and manifests.

## The short answer

1. **No AI browser draws its UI with its own GPU toolkit.** Every product in
   this field picks one of three shapes:
   - **Chromium's own UI** (Views plus WebUI and extension pages): Aside,
     Comet, Opera Neon, BrowserOS, Genspark (likely).
   - **A native Mac app hosting Chromium:** Dia and Arc (AppKit/SwiftUI over
     an in-process Chromium framework called ADK), and the old ChatGPT Atlas
     (SwiftUI/AppKit over an out-of-process Chromium called OWL).
   - **Electron or Electron-shaped:** OpenWork, Strawberry, and now OpenAI's
     own unified ChatGPT app, which runs an Electron-compatible API on top of
     OWL.
   A GPU-drawn custom toolkit (Rune, GPUI) would make Dunton the only one.
   That is a real point of difference, and a real untested risk.
2. **OpenAI went from native to web.** Atlas was "built almost entirely in
   SwiftUI and AppKit". In July 2026 OpenAI retired Atlas and folded the
   browser into one ChatGPT desktop app. That app's bundle is an Electron app
   (`openai-codex-electron`) running on OWL, with a web UI. It keeps a native
   Liquid Glass path inside OWL (`OWL_NATIVE_GLASS_*`). The best-funded team
   chose web UI plus native glass for speed of building across Mac and
   Windows.
3. **Dia already ships the computer-use design ADR-0038 asks for.** Its
   Chromium framework exposes a native accessibility tree
   (`ArcAccessibilityTreeNode`: id, role, name, clickable, editable),
   page capture, and text and key input to the Swift app, in-process. The
   agent reads numbered elements, batches actions, takes screenshots only
   when needed, and hands logins back to the person. The agent harness is a
   bundled Claude Code CLI inside a Seatbelt sandbox.
4. **Everyone else drives pages over CDP.** Comet, Aside and Claude for
   Chrome do it from an extension with `chrome.debugger`. OpenAI, BrowserOS
   and OpenWork do it from a sidecar process. Opera Neon reads the DOM and
   layout and avoids screenshots.
5. **Model turns, not browser latency, set agent speed.** Dia's and OpenAI's
   own agent prompts both push "batch actions into one call" and "send the
   accessibility tree as a diff". No independent speed benchmark of these
   browsers exists.
6. **Every funded Chromium AI browser ships Widevine.** I found the Widevine
   CDM in the user data of Aside, Comet, Dia, Arc, Opera Neon and the ChatGPT
   app. None of them falls back to WebKit for DRM. Only the indie browsers
   Crest and Ardia do that.

## Master table

| Product | Engine and embedding | Desktop UI toolkit | iOS / Android | Computer use | DRM | Open source |
| --- | --- | --- | --- | --- | --- | --- |
| **Aside** | Chromium 154 fork, standard Chrome layout (`Aside Framework`, `BrowserCrApplication`) **verified** | Chromium Views; agent UI is web pages in a built-in MV3 extension (side panel, new tab) **verified** | None listed; Mac and Windows only **verified** | Extension with `chrome.debugger` and private APIs, native messaging to a daemon; separate Swift app for desktop computer use **verified** | Widevine CDM present **verified** | No |
| **OpenWork** | Electron (`Electron Framework`, `AtomApplication`) **verified** | React in Electron **verified** (report + bundle) | None found | Electron `WebContentsView` plus an exact CDP target handed to an OpenCode plugin **verified** (report) | Electron default (no Widevine unless licensed) **unverified** | Mostly MIT, `/ee` FSL **verified** (report) |
| **ChatGPT Atlas** (retired 2026-08-09) | OWL: Chromium browser process run out of process, talks to the app over Mojo **unverified** (OpenAI post, read via summary) | SwiftUI and AppKit **unverified** (same) | Promised, never shipped **unverified** | Agent mode in the browser; isolated in-memory storage partitions **unverified** | n/a | No |
| **ChatGPT desktop app** (Atlas's successor) | OWL, Chromium 156 (`Codex Framework`), with Electron's JS API compiled in **verified** | Web UI (Electron app `openai-codex-electron`, `app.asar`) plus native glass compositing in OWL **verified** | ChatGPT mobile apps exist; no mobile browser found | Node REPL sidecar runs JS; Playwright plus raw CDP (`Accessibility.getFullAXTree`, `Input.dispatchMouseEvent`); AX tree sent as diffs; screenshots on demand; also drives Chrome through an extension **verified** | Widevine CDM present **verified** | No |
| **Perplexity Comet** | Chromium 155 fork, standard Chrome layout **verified** | Chromium Views plus bundled extensions (`perplexity.crx`, `agents.crx`) **verified** | Android Nov 2025, iOS Mar 2026; engines not public **unverified** | `comet-agent` MV3 extension with `debugger`, `<all_urls>`, native messaging **verified** | Widevine CDM present **verified** | No |
| **Dia** | Chromium 157 inside `ArcCore.framework` (ADK), in-process, Objective-C API with 205 headers **verified** | AppKit (SwiftUI dropped on Mac for speed); binary still links SwiftUI **verified** | None found | Native: ADK accessibility tree, capture, text and key input; sandboxed agent server with bundled Claude Code CLI **verified** | Widevine CDM present **verified** | No |
| **Arc** (sunsetting) | Chromium 156 in `ArcCore.framework` (ADK) **verified** | Swift, SwiftUI and AppKit on Mac; Swift on WinUI 3 on Windows (already verified today) | Arc Search on iOS (not a full browser) **unverified** | None beyond Ask Arc features | Widevine CDM present **verified** | Only `swift-winrt` |
| **Opera Neon** | Chromium 154 (Opera's own version 138), standard Opera layout **verified** | Chromium Views (`OperaCrApplication`, `MainMenu.nib`) **verified** | None found | Neon Do runs locally on DOM and layout data, plans in the cloud; Neon Make runs in cloud VMs **unverified** (Opera FAQ via search excerpt) | Widevine CDM present **verified** | No |
| **Fellou** | Chromium-based **unverified** | Unknown | Unknown | Eko framework (open source JS) with planning and execution layers; separate agent workspace **unverified** | Unknown | Eko framework only |
| **Genspark Browser** | Chromium fork **unverified** | Unknown | Unknown | "Autopilot" agent; 169 on-device models offered **unverified** | Unknown | No |
| **BrowserOS** | Chromium fork with some ungoogled-chromium patches **verified** | Chromium Views; dashboard is a WXT + React extension **verified** | None | Rust local server (`claw-server`) with MCP endpoint and a Rust CDP crate **verified** | Unknown | AGPL-3.0 **verified** |
| **Claude for Chrome** | Extension in Google Chrome only **verified** | Chrome side panel (web) **verified** | No mobile **verified** | `scripting` to read text, `debugger` to click, type and screenshot **verified** | Chrome's own | No |
| **Gemini in Chrome** (auto browse) | Chrome itself | Chrome Views and WebUI | Chrome mobile; agent status unknown | Actions run on device, Gemini 3 in the cloud; confirms before purchases and posts **unverified** | Chrome's own | No |
| **Strawberry** | Electron **verified** | Electron web UI **verified** | None found | "AI companions" automate workflows **unverified** | Unknown | No |

Team size is rarely public. Known: The Browser Company was bought by
Atlassian for about $610 million in September 2025 **unverified** (Engadget,
heise). Aside is backed by Y Combinator **verified** (aside.com). BrowserOS
is by Felafax, Inc., authors Nithin and Nikhil Sonti **verified** (README).

## Product notes

### Aside (Dunton's declared parity floor)

What the bundle shows (all **verified**, read-only inspection):

- A Chromium 154 fork with the stock Chrome Mac layout: a 72 KB launcher,
  `Aside Framework.framework` (250 MB binary), helpers named like Chrome's.
  The principal class is Chromium's `BrowserCrApplication`. So the window,
  tabs and toolbar are Chromium Views.
- Aside's own product UI is web. `Libraries/AsideAgentManager` is an MV3
  extension named "Aside Browsing Agent". It owns the side panel
  (`sidepanel.html`), the new tab page, tab search, notifications and mini
  popups. Its permissions include `debugger`, `nativeMessaging`,
  `userScripts`, `<all_urls>`, `https://api.anthropic.com/*`, and private
  ones such as `at.studio.Aside.blink.expose-wv` and
  `capture-tab-without-userinteraction`. The JS calls `chrome.debugger` 18
  times. It ships an `aria-snapshot-fallback.js` (a Playwright-style ARIA
  snapshot).
- The extension updates on its own: a newer copy (1.26.1104.1815) lives in
  the user data folder. So Aside ships agent fixes without a browser update.
- `Libraries/AsideDaemon` holds two apps. `Aside Daemon.app` is a 159 MB
  single-file JS runtime with a Rust native addon (`aside-native.node`) and
  `node-pty`. `Aside Computer Use.app` is a Swift app linking
  `ApplicationServices` (AXUIElement), `ScreenCaptureKit`, `Vision` and
  `Contacts`: desktop computer use outside the browser.
- A separate 148 MB `aside` CLI lives in `~/.aside/cli`. The browser keeps a
  `DevToolsActivePort` file, so CDP is open locally.
- Website: Mac (macOS 15+) and Windows 10/11 (x64, ARM64). No mobile. Agent
  sees no passwords; payments, posts and messages wait for confirmation.

Lesson: Aside wins on agent features with a plain Chromium fork plus a
privileged extension. It pays a renderer process for its side panel, which is
exactly what ADR-0038 forbids for Dunton.

### OpenWork

- Installed bundle: Electron (`Electron Framework`, `AtomApplication`,
  Squirrel updater), version 0.18.63 **verified**.
- From the OpenWork deep-dive report **verified**: a React UI runs in
  Electron or in a browser against a local OpenWork server, drives a pinned
  OpenCode through its SDK and event stream. For browser work it inserts a
  sandboxed Electron `WebContentsView`, opens a local remote-debugging port,
  resolves the exact CDP target and hands it to an OpenCode browser plugin.
- The report already concluded: Electron is fine for a prototype, not for
  Dunton's default-browser base.

### ChatGPT Atlas, OWL, and the ChatGPT desktop app

- OpenAI's engineering post (Oct 2025) describes OWL, "OpenAI's Web Layer".
  Atlas is the OWL Client; the Chromium browser process is the OWL Host, run
  in a hidden separate process. They talk over Mojo with custom Swift and
  TypeScript bindings. Pixels cross the process line by layer hosting. The
  Swift client translates input events itself. If Chromium hangs or crashes,
  the app stays up. Pixels show "within milliseconds" while the engine is
  still starting. The app builds "in minutes rather than hours" because
  engineers do not build Chromium. Agent mode composites popups back into the
  page image and uses isolated in-memory storage partitions. **Unverified**:
  openai.com returned 403 to me; I read it through ByteByteGo's summary.
- Atlas was announced for retirement on 2026-07-09 and shut down 2026-08-09.
  Its browser moved into one ChatGPT desktop app (ChatGPT, Codex, Work), with
  a built-in browser, a cloud browser and a Chrome extension **unverified**
  (The Next Web, Dataconomy, Wikipedia).
- The installed `ChatGPT.app` confirms the move **verified**:
  - Bundle id `com.openai.codex`, principal class `BrowserCrApplication`,
    `Codex Framework.framework` is Chromium 156.
  - `owl-electron-app.json` says `"runtimeName": "owl"` and was packaged from
    `codex-apps/electron`. `app.asar` holds `openai-codex-electron`; its
    `webview/index.html` is the UI.
  - The framework contains Electron's own JS API bundle
    (`lib/browser/api/app.ts`, `process._linkedBinding("electron_browser_app")`)
    and symbols such as `owl::e::api::Menu` and
    `electron_api_owl_update_policies.cc`. So OWL now offers an
    Electron-compatible API on OpenAI's Chromium fork.
  - Native glass is drawn by OWL itself: dozens of `OWL_NATIVE_GLASS_*`
    states (geometry, linear mask, opacity frame, presentation gate).
- Computer use in the app **verified** (bundled plugin docs and code):
  - Agents write JavaScript in a Node REPL (`cua_node`, Node 24.22.1-cua.1,
    vendored `playwright-core`, `sharp`, `pixelmatch`).
  - `browser-service.mjs` (1.6 MB) speaks raw CDP:
    `Accessibility.getFullAXTree`, `Input.dispatchMouseEvent`,
    `Page.captureScreenshot`.
  - The docs tell the agent: use `tab.ax` (the accessibility tree) first;
    the tree "will be returned as a diff from the previous accessibility
    tree"; "Batch as many actions as possible ... into one Node REPL `js`
    call"; screenshots only when the tree lacks context.
  - Tabs are claimed: "Only one caller can control a tab at a time. Claims
    release when the turn ends." Agent-made tabs close at turn end unless
    marked deliverable or handoff.
  - The same API drives three backends: the in-app browser, the user's
    Chrome through an extension, and a cloud browser.
- Official docs **verified** (learn.chatgpt.com): the in-app browser uses a
  separate profile; full CDP inspection needs explicit approval in Developer
  mode; admins can restrict origins, uploads and downloads.
- Observation, not a benchmark: on this Mac right now the ChatGPT app runs
  30 processes using about 1.8 GB resident memory.

### Perplexity Comet

- Chromium 155 fork, stock Chrome layout, 1.4 GB bundle (two framework
  versions side by side during update) **verified**.
- `Default Apps` ships three extensions **verified**:
  - `perplexity.crx` ("Comet" 1.0.83): `debugger`, `processes`, `proxy`,
    `settingsPrivate`, `management`, `*://*/*`.
  - `agents.crx` ("comet-agent" 0.0.232): `debugger`, `nativeMessaging`,
    `<all_urls>`, `file://*/`, clipboard.
  - `comet_web_resources.crx`: UI resources.
- So the assistant and agent are web code in extensions, driving pages with
  `chrome.debugger`.
- Mobile: Android in Nov 2025, iOS in Mar 2026; iOS lacks extensions
  **unverified** (press). On iOS it must be WebKit outside the EU and Japan.

### Dia (The Browser Company)

All **verified** from the bundle unless marked:

- `ArcCore.framework` is the ADK, an Objective-C wrapper over Chromium 157
  with 205 public headers. It runs in-process. Dia's ArcCore binary is
  242 MB; Arc's is 502 MB, so Dia's engine layer is much leaner.
- The app links AppKit, Metal, MetalKit, Lottie, GRDB (SQLite), Sparkle,
  ScreenCaptureKit, Vision, CoreML and WebKit. It still links SwiftUI,
  though the company says its Mac UI is now AppKit only.
- Computer-use APIs in the ADK headers:
  - `ArcWebContentsAIAgent`: `sendTextInput:`, `sendKeyPress:`.
  - `ArcAccessibilityTreeNode`: `nodeId`, `role`, `name`, `value`,
    `isClickable`, `isEditable`, `isFocusable`, `childTreeId`, `children`.
  - `accessibilityTreeForTreeId:`, `captureViewport:`, `captureFullPage:`,
    `captureRegion:`, `executeJavascript:`.
  - `ArcDevToolsProtocolCommand.h` and `ArcDevToolsProtocolEvent.h`: CDP is
    also reachable in-process, without a port.
- The agent runs in `agent-server-resources` (441 MB): a Bun-compiled
  `agent-server` and `handler`, plus a 274 MB `claude` binary.
  `info.json` says `"claudeCodeVersion": "2.1.310 (Claude Code)"`. It runs
  under `sandbox-exec` with `agent.sb`, which starts with `(deny default)`
  and stops the process from editing its own profile.
- About 45 agent specs in YAML (`harness: claude-sdk`). The browser agent
  `browser-use-home` may only call `tool:dia:browser_use`, and its model is
  set to `gpt-6.1-sol`. So the harness is Claude Code; the model is chosen
  per agent.
- The browser-use prompt matches ADR-0038 almost line by line:
  - "Target elements by their numbers in the latest snapshot."
  - "Every call costs a full model turn, so put all the actions you can
    already target into one call."
  - "Element numbers do not change when an element's name does."
  - "Take a screenshot when the task depends on appearance, images,
    canvas ... Do not take one after every action."
  - Results mark each step ✓ (done), ✗ (failed) or ? (unknown); "Never
    replay a whole call after a partial failure."
  - Login and private input go to a handoff page, back to the person.
- Dia for Windows shipped in October 2026; its UI stack is not public
  (verified earlier today).

### Arc

- Chromium 156 in `ArcCore.framework`, Swift app, links SwiftUI, AppKit,
  SceneKit, SpriteKit, WebKit and Firebase/gRPC **verified**.
- Windows: Swift on WinUI 3 through swift-winrt (verified earlier today).
- Marked sunsetting in `competitors.json`.

### Opera Neon

- Chromium 154 (Opera's own version 138.0.6044.55), stock Opera layout,
  only 302 MB bundle (one framework version) **verified**.
- Resources include `headless_command_resources.pak` and
  `headless_lib_*.pak`: headless Chromium is compiled in **verified**. Its
  use by the agent is my inference **unverified**.
- Opera's FAQ: Neon Do "avoids as much as possible using screenshots ... and
  instead utilizes the webpage's structure (DOM tree and layout data)"; it
  "runs locally within your browser" with cloud models for planning. Neon
  Make runs agents in a virtual machine on Opera's European servers
  **unverified** (search excerpts of Opera's FAQ and launch post).

### Fellou

- Built on Eko, Fellou's open-source JS agent framework. Eko separates a
  planning layer (natural language to workflow) from execution, and runs in
  browser-extension and Node.js environments. Fellou says Eko can do both
  browser use and computer use in its own browser, but only browser use as a
  plugin in Chrome. It separates the human's and the agent's workspaces
  **unverified** (Eko docs via search; the docs page returned 503).

### Genspark Browser

- Launched Sept 2025 with 169 open-weight on-device models and an
  "Autopilot" mode. Reported as a Chromium fork **unverified**. A hands-on
  review reported bugs **unverified**.

### BrowserOS

- `packages/browseros`: Chromium fork, patches in `chromium_patches/`, some
  from ungoogled-chromium, C++ and Python. `packages/browseros-agent`: Rust
  `claw-server` (MCP endpoint and JSON API on 127.0.0.1), Rust crates
  `browseros-cdp`, `browseros-mcp`, `browseros-core`, and a WXT + React
  dashboard extension. Mac, Windows, Linux x64. AGPL-3.0. About 14k stars
  **verified** (README). Earlier versions used a Bun server **unverified**.
- It claims fewer tokens per task than Claude's extension and the Codex
  browser, with no data **verified as a claim, unverified as a fact**.

### Claude for Chrome

- An extension for Google Chrome only, "not supported on other
  Chromium-based web browsers or mobile devices". `scripting` reads page
  text; `debugger` clicks, types and takes screenshots. It can read console
  output, network requests and DOM state. Sites can be allow- or
  block-listed. Default mode reviews each action and pauses for approval
  when needed **verified** (support.claude.com).
- Reverse-engineering notes say `read_page` injects a DOM walker that builds
  an ARIA-role tree up to 50,000 characters **unverified** (gist).

### Gemini in Chrome and Edge Copilot Mode

- Chrome "auto browse" launched 2026-01-28 on Gemini 3 for paid US users;
  it scrolls, clicks and types on device with a cloud model, and pauses for
  purchases and posts **unverified** (9to5Google and others).
- Edge Copilot Mode can see open tabs with permission and run "Actions"
  **unverified**. No architecture is public for either.

## Computer use: the four patterns

| Pattern | Who | Hops per action | Notes |
| --- | --- | --- | --- |
| **Native API in the browser process** | Dia (ADK) | App → engine, in-process | AX tree as typed objects; capture and input calls; CDP in-process too. Fastest possible path. No debug bar. |
| **CDP from a sidecar process** | ChatGPT app (Node REPL), BrowserOS (Rust), OpenWork (OpenCode plugin), Aside CLI | Model → sidecar → CDP socket or pipe → engine | Fast enough; exposes a debugging port unless piped. OpenAI adds AX diffs and code-mode batching. |
| **Extension with `chrome.debugger`** | Comet, Aside, Claude for Chrome, Dunton for Chrome | Model → service → extension → debugger → engine | Shows the "started debugging" bar unless the fork patches it. Works in stock Chrome. |
| **Cloud browser or VM** | ChatGPT Work cloud browser, Opera Neon Make | Remote | No access to the user's logged-in state unless they sign in there. |

What all of them agree on (each **verified** in at least Dia's and OpenAI's
shipped prompts):

- Read a compact accessibility tree with numbered elements first.
- Screenshot only for visual or unclear cases.
- Batch many actions into one model call. "Every call costs a full model
  turn."
- Send the tree as a diff after actions (OpenAI).
- Hand logins, payments and private input back to the person.
- Treat page content as untrusted; confirm before sending data.
- One agent controls a tab at a time; claims end with the turn (OpenAI).

## Speed and memory data

No independent benchmark compares these browsers' speed or memory. The
benchmarks that exist (Browser Use, Skyvern Web Bench, ClawBench) compare
agents or models, not browsers **unverified**. What I measured, read-only:

| App | Bundle on disk | Chromium | Notes |
| --- | --- | --- | --- |
| Aside | 1.6 GB | 154 | Two framework versions present (update in progress) |
| Comet | 1.4 GB | 155 | Two framework versions present |
| Dia | 1.2 GB | 157 | 441 MB of it is the agent server and Claude Code |
| Arc | 871 MB | 156 | |
| Opera Neon | 302 MB | 154 | Leanest bundle |
| ChatGPT app | 1.8 GB | 156 | Includes Node, Codex CLI, LaTeX (`tectonic`), skills |
| OpenWork | 913 MB | Electron | |

Dia ships its whole agent stack (441 MB) inside the app. "AI off means gone"
in ADR-0034 is about loading, not installing, so this pattern is allowed,
but it costs download size.

## What this teaches Dunton

### UI stack

1. **The GPU-toolkit route has no precedent in this market.** Every shipped
   AI browser uses Chromium Views, a native OS toolkit over an embedded
   Chromium, or Electron. That does not make Rune or GPUI wrong. It means
   Dunton carries all the integration risk alone: hosting a Chromium page,
   focus, IME, VoiceOver. ADR-0038's spike gates are the right gates.
2. **Option A (Chromium Views and Skia) is what the fork-based products do,**
   but they do it badly for speed: Aside, Comet and BrowserOS put their own
   UI in extension pages, which cost a renderer each. Views-only (no WebUI,
   no extension pages) would be new among them and fits the budget.
3. **The two best-engineered native hosts split on process model.** Dia keeps
   Chromium in-process behind an Objective-C API (ADK), like Crest. Atlas
   ran Chromium out of process behind Mojo (OWL), so a Chromium hang never
   froze the UI and the app built in minutes. For a solo founder with agents,
   OWL's "build the UI without building Chromium" is the most important
   speed lever in this whole lane. Dunton can copy it in any toolkit: keep
   Dunton's UI in a separate build target that talks to a prebuilt
   Helium-based host over a narrow IPC.
4. **OpenAI's retreat to web UI is a warning about cost, not about speed.**
   They kept native glass in the compositor and moved everything else to
   web, to ship Mac and Windows from one code base. Dunton's golden rule
   forbids the renderer that path needs. If the spike's native option proves
   too slow to build, the OWL pattern (web UI, native glass in the
   compositor) is the proven fallback, and it breaks the "no extra renderer"
   budget.
5. **Liquid Glass is done in the compositor, not in the toolkit.** OWL draws
   glass natively under a web UI. Dunton's glass on floating controls can
   follow the same idea whatever toolkit wins.
6. **iOS is a separate WebKit app for everyone.** Comet shipped iOS 4 months
   after Android; Atlas never shipped mobile; Aside, Dia and Neon have none.
   Dunton should not let iOS steer the desktop toolkit choice.

### Computer use

1. **Copy Dia's ADK shape.** A native in-process API that returns typed
   accessibility nodes (id, role, name, value, clickable, editable,
   focusable, children), capture calls, and input calls. Offer it to the
   Runtime over Dunton's typed IPC, then as MCP tools. This meets ADR-0038
   § 5 and is proven in a shipping browser.
2. **Copy OpenAI's token tricks.** AX diffs after actions, code-mode batching
   (many actions in one call), and per-turn tab claims that release
   automatically. These match Run Grant and Browser Lease well: a lease is a
   claim with an end.
3. **Copy Dia's failure report.** Mark each batched step ✓, ✗ or ?, and never
   replay a whole batch.
4. **Sandbox the agent process.** Dia runs its agent server under Seatbelt
   with deny-by-default and protects its own profile. Dunton's OpenCode
   sidecar should get the same.
5. **Keep CDP out of the hot path, but keep it in-process if used.** Dia
   reaches CDP through the ADK with no port. That avoids the debug bar and
   the open port that Aside and the ChatGPT app have.
6. **Budget turns, not milliseconds.** Browser-side latency (ADR-0038's 50 ms
   snapshot, 20 ms action) is small next to a model turn. Add a budget for
   tokens per snapshot and actions per call.

### Speed

1. Opera Neon's 302 MB bundle shows a full agentic browser can stay small.
2. Dia's leaner ArcCore (242 MB vs Arc's 502 MB) shows the engine layer can
   shrink when the product owns the Chromium build.
3. Nobody publishes idle CPU or memory for their UI. Dunton's measured
   budgets in CI would be unique and marketable.

### DRM

Every funded Chromium AI browser ships Google's Widevine. The WebKit
fallback is an indie answer (Crest, Ardia). If Dunton grows, a Widevine
licence removes the second engine; until then, WebKit for protected video
stays the cheaper path.

## Open questions

- What OWL's Windows build uses for glass and input, and whether the
  ChatGPT app ships on Windows on OWL.
- Whether Dia's `browser_use` tool uses only the ADK accessibility tree or
  also CDP. Its agent server contains `Input.dispatchMouseEvent` strings.
- What Chromium's new "Aperitif" helper processes are. They appear in
  Chrome, Aside, Comet, Dia, Arc and the ChatGPT app, not in Helium or Opera
  Neon. If it is a new process type, Helium will inherit it.
- Comet's and Fellou's iOS and Android engines and UI stacks.
- Real idle memory and CPU of each browser under one controlled test.

## Sources

Local inspection (read-only, 2026-11-07): `/Applications/Aside.app`,
`Comet.app`, `Dia.app`, `Arc.app`, `Opera Neon.app`, `ChatGPT.app`,
`OpenWork.app`, `Strawberry.app`, `Claude.app`, `Google Chrome.app`,
`Helium.app`; `~/Library/Application Support/{Aside,Comet,Dia,Arc,Codex,com.operasoftware.OperaNeon}`;
`~/.aside/cli`.

Repo: `docs/research/openwork-deep-dive/report.html`,
`docs/decisions/ADR-0038-fast-light-gpu-ui-and-native-computer-use.md`,
`docs/decisions/LOG.md`, `competitors/competitors.json`.

Web:
- OpenAI, "Building ChatGPT Atlas" (OWL): https://openai.com/index/building-chatgpt-atlas/ (403 to me)
- ByteByteGo summary of OWL: https://blog.bytebytego.com/p/the-architecture-behind-atlas-openais
- ChatGPT browser docs: https://learn.chatgpt.com/docs/browser?surface=app
- Codex Chrome extension docs: https://developers.openai.com/codex/app/chrome-extension.md
- Atlas retirement: https://thenextweb.com/news/openai-chatgpt-atlas-browser-shutdown-superapp , https://dataconomy.com/2026/07/14/openai-retires-atlas-browser-chatgpt-superapp/ , https://en.wikipedia.org/wiki/ChatGPT_Atlas
- Aside: https://aside.com
- BrowserOS: https://github.com/browseros-ai/BrowserOS , https://raw.githubusercontent.com/browseros-ai/BrowserOS/main/README.md
- Claude in Chrome: https://support.claude.com/en/articles/12012173-getting-started-with-claude-in-chrome
- Claude in Chrome teardown (unofficial): https://gist.github.com/sshh12/e352c053627ccbe1636781f73d6d715b
- Opera Neon FAQ: https://help.opera.com/en/?p=83328 ; launch coverage: https://www.heise.de/en/news/Opera-launches-Neon-an-AI-browser-on-the-market-10418453.html
- Fellou / Eko: https://fellou.ai/blog/fellou-first-launch/ , https://eko.fellou.ai/docs/architecture
- Genspark: https://www.testingcatalog.com/genspark-launches-ai-browser-with-free-on-device-models-for-windows-and-mac.md
- Comet mobile: https://www.pymnts.com/artificial-intelligence-2/2025/perplexity-releases-android-version-of-comet-browser-says-ios-version-coming-soon/ , https://www.iphoneincanada.ca/2026/03/19/perplexity-launches-comet-browser-for-ios/
- Gemini auto browse: https://9to5google.com/2026/01/28/chrome-gemini-auto-browse/
- Atlassian buys The Browser Company: https://www.engadget.com/big-tech/atlassian-is-buying-arc-maker-the-browser-company-for-610-million-145236236.html
- Agent benchmarks: https://browser-use.com/posts/ai-browser-agent-benchmark , https://www.skyvern.com/blog/web-bench-a-new-way-to-compare-ai-browser-agents
