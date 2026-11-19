# ADR-0038: Fast and light is the golden rule — a GPU-drawn UI and native computer use

- **Status:** Proposed. The direction is a founder decision, 2026-11-07:
  "the dunton ui should be extremely fast and resource low. this is gold
  principle. i would like a gpu ui" and "computer use should be native and
  fast". The UI framework and the budget numbers wait on the spike below.
- **Date:** 2026-11-07

## Context

The founder proposed four parts on 2026-11-07: Rune (a GPU-drawn Rust UI
framework from Anomaly) for the Dunton UI, ungoogled Chromium for pages,
WebKit when DRM is needed, OpenCode Browse for computer use, and an OpenCode
client running in the background.

The review found:

- Ungoogled Chromium is already the base. [ADR-0027](ADR-0027-use-helium-as-dunton-browser-upstream.md)
  forks Helium, which is ungoogled-chromium plus a maintained macOS build.
- Dunton's own surfaces were planned as web UI. [ADR-0032](ADR-0032-build-free-protocol-and-compiled-shared-ui.md)
  compiles `packages/ui` to plain modules, and [ADR-0010](ADR-0010-browser-core-and-shared-ui.md)
  lets the Browser render them through native mounts. Each web surface inside
  Chromium costs a renderer process and its memory.
- OpenCode Browse drives Chromium through an extension, the `chrome.debugger`
  API and a local WebSocket relay. Every agent action crosses three hops, and
  the browser shows its "started debugging" bar.
- No Chromium checkout exists yet ([apps/browser](../../apps/browser/README.md)).
  Choosing the UI technology now costs a spike, not a rewrite.

The founder then made speed and low resource use the golden rule and asked
for a GPU UI and native, fast computer use.

## Decision

### 1. Fast and light is the golden rule

Dunton must feel instant and use as little memory, CPU and battery as
possible. This rule outranks every other product principle in
[DUNTON.md](../DUNTON.md#product-principles) when they conflict. It never
outranks the security principles.

A feature, effect or animation that breaks a budget below is a bug. It is
fixed or removed before it ships, however good it looks.

### 2. Budgets, measured not promised

Proposed numbers. The spike confirms or corrects them, and the founder
approves the final set.

| What | Budget |
| --- | --- |
| Dunton UI at rest | Draws no frames and uses no CPU when nothing changes |
| Key press or click to pixel on a Dunton surface | Within one frame (8 ms at 120 Hz) |
| Opening any Dunton surface | First frame within 50 ms |
| Memory added by Dunton's own UI, all surfaces open | Under 60 MB, and no extra renderer process |
| Processes started by AI when AI is off | None ([ADR-0034](ADR-0034-browser-shape.md)) |

Budgets are checked on the slowest supported Mac, in CI, on every change to a
Dunton surface.

### 3. Dunton Browser draws its own UI on the GPU

Every Dunton-owned surface in the Browser is drawn natively on the GPU:
Project Home, the sidebar, the command box, Threads, review, settings and the
moments. No Dunton surface runs as a web page inside Chromium. Web pages stay
web pages.

Dunton for Chrome keeps the web UI, because Chrome offers no other way in. It
validates the product. It is not the speed bar.

Animations draw only while they run and stop drawing when they end. Glass,
blur and other effects must fit the budget like everything else.

### 4. The framework is chosen by a spike

Three candidates. Each builds the same two screens: the sidebar with a live
Chromium page beside it, and the command box with typing.

| Option | For | Against |
| --- | --- | --- |
| **A. Chromium Views and Skia** | Chromium's own toolkit, already drawn on the GPU. One GPU context, one text stack, screen reader and input methods already work. | C++ inside the fork. Grows the small `dunton/` patch layer ADR-0027 asks for, and every rebase touches it. |
| **B. Rune** | Rust, own Metal renderer, one draw call per frame, draws nothing when idle. Input methods through winit. Agents can render it headless to PNG and drive it with scripted input, which suits how Dunton is built. Has a web target. | Pre-release (0.1.0), pin a git commit, takes no pull requests, one author. No screen reader support yet, only a planned hook. No documented way to host a Chromium page. Adds a second GPU and text stack to the window. |
| **C. GPUI** | Rust, Metal on macOS, used every day in the Zed editor. On crates.io under Apache-2.0, takes pull requests. Screen reader support through AccessKit in upstream. Third-party crates already place a native web view inside a GPUI window on macOS. | Pre-1.0 with frequent breaking changes. Same second-stack cost as Rune. Tests simulate input but have no documented headless PNG rendering. |

A candidate passes only if it:

1. meets every budget in section 2;
2. hosts a Chromium page in the same window with correct focus, keyboard and
   scrolling;
3. is read correctly by VoiceOver;
4. handles input methods, including dead keys and Romanian diacritics;
5. can be rendered and driven headless by an agent.

The founder picks among the candidates that pass.

### 5. Computer use is native and fast

Computer use lives inside Browser Core, in the browser process. There is no
extension, no local relay, no WebSocket hop and no debugging bar.

- **Reading.** An agent reads a page as a compact accessibility tree with
  stable element ids. Screenshots are taken only when the tree is not enough,
  such as canvas, video or maps.
- **Acting.** Actions go through the browser's own input path. An agent can
  send a list of actions in one call.
- **Budgets.** Browser side only, not counting the model: a page snapshot
  within 50 ms on a typical page, and one action within 20 ms.
- **Authority does not change.** Every action needs the Run Grant and an exact
  Browser Lease ([ADR-0031](ADR-0031-dunton-protocol-architecture.md) P5).
  An agent touches only tabs it opened or that the person lent it.
- **Borrowed from Browse.** Logins and two-factor prompts are handed back to
  the person. Secrets are typed into pages without entering the agent's
  transcript. Bot challenges are reported, never solved.
- **Any harness can use it.** The tools are offered as MCP tools behind the
  Runtime, so OpenCode and other harnesses need no browser of their own.
- **Off means gone.** When AI is off under ADR-0034, the computer-use code is
  not loaded.

Dunton for Chrome may offer a slower computer use through `chrome.debugger`.
It is gated the same way and is not the speed bar.

## Consequences

- Each Dunton surface has two front ends: web in Dunton for Chrome, GPU-drawn
  in the Browser. To keep the cost down, logic stays in `packages/domain`,
  `packages/protocol` and the Runtime. Front ends only draw and send typed
  commands.
- [ADR-0032](ADR-0032-build-free-protocol-and-compiled-shared-ui.md)'s
  compiled shared UI now serves Dunton for Chrome only.
- [ADR-0010](ADR-0010-browser-core-and-shared-ui.md)'s parity floor still
  holds. The same outcomes, Runtime requests and recovery states exist in both
  surfaces.
- HTML prototypes and Artifact canvases stay the design source. They are not
  shipped code in the Browser.
- Every effect already chosen for the prototype (the paper boat, the tide, the
  lantern) must fit the budget in the native build.

## Still open

1. Which framework, after the spike.
2. The final budget numbers, and which Mac is the slowest supported one.
3. Whether the accessibility tree alone is enough for computer use on most
   sites, or screenshots are needed more often than planned.

## Revisit when

- The spike reports.
- Rune ships a release, or documents screen reader and foreign-view support.
- A budget is missed in two releases in a row.
