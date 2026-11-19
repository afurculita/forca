# Research round 07 — the best UI and platform stack for Dunton (shared brief)

Date: 2026-11-07. Repo: `/Users/afurculita/Developer/dunton`. Every agent in
this round reads this file first. It is the only context you share.

## The question

What is the best technology stack for Dunton's user interface and platform
layer, across Mac, Windows, Linux and, later, iOS? This decision shapes the
product. Compare all serious solutions deeply and honestly. Cite a source for
every factual claim. Mark each claim **verified** (you read the primary
source: repo, official docs, the vendor's own words, or you inspected the
app) or **unverified** (secondary or inferred).

## What Dunton is (read these, scoped)

- `docs/DUNTON.md` lines 36–80 (product surfaces) and the "Product
  principles" section (grep for it). Dunton is a Chromium browser where every
  ongoing effort is a **Project** (its own context, memory, resources,
  agents). Objects: Profile, Project, View, Run (agent work).
- `docs/decisions/ADR-0038-fast-light-gpu-ui-and-native-computer-use.md` —
  the founder's golden rule and the open framework question. Read whole.
- `docs/decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md` — the
  engine base: a fork of Helium (ungoogled-chromium plus patches), macOS
  Apple Silicon first. Read the Decision section.
- `docs/decisions/ADR-0010-browser-core-and-shared-ui.md` — Browser Core,
  Runtime, shared UI, and the Chrome-extension surface. Decision section.
- `docs/decisions/ADR-0031-dunton-protocol-architecture.md` lines 25–75 —
  Dunton Protocol is the contract; OpenCode is a pinned sidecar behind an
  Agent Gateway.
- `docs/research/2026-08-30-drm-without-widevine-license.md` lines 118–150.
- `docs/research/openwork-deep-dive/report.html` (grep it; do not read whole).
- `competitors/competitors.json` — the tracked competitor list.
- `docs/decisions/LOG.md` lines 1–110 — today's learnings, already verified.
- Code: `packages/` (protocol, domain, runtime-core are plain JS ESM with
  JSDoc types; ui and browser-contracts are TS). `apps/browser/README.md`
  (no Chromium checkout exists yet). `apps/extension` (MV3 Chrome extension).

## Founder requirements (all are binding)

1. **Golden rule: extremely fast and light.** Outranks every other product
   principle, never security. Proposed budgets: no frames and no CPU at rest;
   input to pixel within one frame; any Dunton surface's first frame within
   50 ms; Dunton's own UI adds under 60 MB and no extra renderer process.
2. **A GPU UI.** The founder asked for it explicitly.
2a. **Weights, set by the founder on 2026-11-07 during this round:**
    "performance is extremely important. and native feel is also important."
    Score performance (speed, memory, battery) highest. Score **native feel**
    second: the app must feel like it belongs on each OS. That covers
    platform controls and menus, text rendering and selection, scrolling
    physics, keyboard shortcuts, window behaviour, system materials such as
    Liquid Glass on macOS, and accessibility. Every recommendation and score
    matrix must weigh both explicitly. If they conflict with GPU UI, say so
    plainly: native toolkits are composited on the GPU by the OS, which may
    satisfy the GPU requirement.
3. **Cross-platform:** macOS first, then Windows and Linux. **An iOS app
   eventually.** Consider Android too, briefly.
4. **Engine:** Chromium (Helium fork) for pages. WebKit where DRM is needed
   (Mac): two indie browsers, Crest and Ardia, already do this.
5. **Native, fast computer use** inside Browser Core: no extension, no relay.
   Agents read the accessibility tree; screenshots only when needed. Every
   action gated by Run Grant and Browser Lease.
6. **AI off means gone** (ADR-0034): no AI process or code loaded when off.
7. A **Chrome extension** surface (Dunton for Chrome) also exists and is web.
8. The look: Liquid Glass on floating controls, paper for content, designed
   "moments" (small animations). Must fit the budget.
9. Accessibility (VoiceOver, screen readers) and input methods are required.
10. **Who builds it:** one founder plus AI coding agents. Agents write most of
    the code. So: how well agents can write, test (headless) and debug each
    stack matters a lot. A stack that needs a large specialist team is a cost.

## Facts already verified today (do not redo; build on them)

- Dia (The Browser Company) moved its Mac UI to AppKit only: "any use of
  SwiftUI (on Mac specifically) consistently regressed performance."
- Arc for Windows: Swift on WinUI 3 via their open-source swift-winrt; ~80%
  shared code with Mac; they ported SwiftUI to Windows and hire compiler
  engineers. Dia for Windows shipped Oct 2026; its UI stack is not public.
- Crest (MPL-2.0, github.com/pauljoda/Crest): patched Chromium in-process,
  SwiftUI shell, C# NativeAOT core; Chromium keeps the process and run loop,
  Swift hosts the WebContents view via a C ABI; auto-switches to WebKit for
  protected video; iOS uses WebKit.
- Ardia (github.com/mantrakp04/ardia): patched Chromium 156 on Chrome's own
  framework, React Native macOS (Expo) shell with Metal shaders; streaming in
  WebKit; claims under 0.5% idle CPU with a tab open.
- GPUI: Apache-2.0, crates.io 0.2.x, pre-1.0 with frequent breaks; Metal on
  Mac, Win32 + DirectWrite on Windows, Wayland/X11 on Linux; upstream depends
  on AccessKit; iOS only via a community 0.1 crate; third-party crates embed a
  web view on Mac.
- Rune (anomalyco/rune): Rust, own Metal renderer, one draw call per frame,
  draws nothing when idle, winit IME, headless PNG render and scripted input;
  pre-release 0.1.0, one author, no pull requests; no screen reader support
  yet; no documented way to host a foreign view; self-reported idle window
  ~70 MB, 0.85% CPU.
- Rust toolkits failing screen readers in a 2026 survey: Iced, Floem, Makepad.
  Slint (AccessKit since 1.1; free licence requires attribution) and Xilem
  (partial, alpha) pass.
- iOS: browsers must use WebKit except EU and Japan via Apple's
  BrowserEngineKit entitlement; embedded engines get no extensions, no JIT.
- React Native: first-class iOS; react-native-windows (Microsoft) is Fabric-
  only since 0.82 (2026); react-native-macos current status unverified; no
  Linux.
- OpenCode Browse (anomalyco/browse): MCP server + Chromium extension +
  chrome.debugger + local relay; its own docs say the sandbox "is not a
  security boundary".

## Rules for every agent

- Write your report to the path your task names. Plain English, short
  sentences. Tables welcome. A "Sources" list at the end with URLs.
- Prefer primary sources: GitHub repos (README, source tree, build files),
  official engineering blogs, vendor docs, release notes. You may inspect
  installed apps in /Applications read-only (bundle contents, frameworks,
  `otool -L`, Info.plist) to identify stacks — that counts as verified.
- Do not edit any file outside your report path. Never run `git add`,
  `git commit`, `git mv` or `git rm`. Run commands in the foreground under
  `timeout 600`; use `\cp -f`, `\mv -f`, `\rm` in scripts.
- Do not read other agents' reports unless your task says so.
