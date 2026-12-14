---
surface: browser
status: exploratory
provenance: ChatGPT research and brainstorming session
created: 2026-08-20
---

# Dunton Local Development: research and product proposal

> **Disposition:** dispositioned by [RFC-0011](../rfcs/RFC-0011-local-development-sessions-and-developer-tools.md),
> accepted as [ADR-0029](../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md).
> The ADR controls where they differ — notably, no surface is named "Dev Mode".

> **Created with ChatGPT on 20 August 2026.**
>
> This is a preserved investigation and broad opportunity inventory, not an
> accepted Dunton decision, product contract, permission expansion, or
> implementation plan. It was prepared before the Dunton application corpus
> was available to the research session. The corpus-aligned proposal, current
> authority boundaries, and delivery gates live in
> [RFC-0011](../rfcs/RFC-0011-local-development-sessions-and-developer-tools.md).

> **Follow-up, 20 August 2026:** the agent opportunity was refined into a
> named **Feature Verification Run**. A developer selects a local feature,
> revision, acceptance criteria, test conditions, identity, and side-effect
> policy; a bounded agent executes in a restricted/disposable browser context
> and returns Passed, Failed, or Inconclusive per criterion with replayable,
> redacted evidence. Repository changes remain a separate Coding Run. The
> corpus-aligned contract is in RFC-0011 under Feature Verification Runs.

**Prepared:** 20 August 2026  
**Status:** exploratory brainstorming; no Dunton application source was available in the original project mirror.

## Decision in one sentence

Make every confirmed local project a **Dunton Dev Session**: automatically reveal a compact developer strip, place deeper human tools one click away, and expose the same underlying capabilities to coding agents through a permissioned, project-scoped local MCP endpoint.

Arc establishes the right minimum—localhost should make the browser behave differently. Dunton should go much further: localhost should become a lightweight development environment without making ordinary browsing feel like DevTools.

## What “special” means in Arc today

Arc for macOS automatically enables **Developer Mode** on localhost. In that mode it:

- shows the full URL across the top;
- exposes developer shortcuts and uses a different UI;
- visually marks the focused tab with a yellow-and-black outline;
- installs a JSON formatter;
- includes Portrait Mode for polished screenshots;
- supports subdomains of localhost and lets the user turn the mode off;
- can also be enabled manually for a non-local site.

Arc also promotes Profiles and Spaces as a way for developers to switch between test accounts with separate history, passwords, and browsing data. The important design lesson is not any particular button. It is the **automatic contextual mode switch**: a local URL is evidence that the person is building, so the browser surfaces a different set of affordances without requiring setup.

There are also clear openings for Dunton:

- Arc's documented Developer Mode applies to macOS, not Windows.
- It is primarily a toolbar and presentation change, not a complete test/debug workflow.
- It does not provide a first-class, safely scoped agent contract for the current local project.
- It does not turn connection failures, multiple local services, responsive testing, QA evidence, or local-versus-production comparison into cohesive project workflows.

Sources: [Arc Developer Mode](https://resources.arc.net/hc/en-us/articles/20468488031511-Developer-Mode-Instant-Dev-Tools), [Arc for Developers](https://arc.net/developers), [Arc 2022 release notes](https://resources.arc.net/hc/en-us/articles/20498417809815-Arc-for-macOS-2022-Release-Notes), and [Arc 2023 release notes](https://resources.arc.net/hc/en-us/articles/20498377604887-Arc-for-macOS-2023-Release-Notes).

## Competitive patterns worth adopting

### Polypane: test many conditions at once

Polypane is the strongest reference for making repetitive visual QA cheap:

- multiple responsive panes can show the same page simultaneously;
- navigation, scrolling, hover, clicks, typing, form changes, and optionally focus can be synchronized;
- panes can be generated from the CSS breakpoints detected on the page, including one-pixel breakpoint-edge tests;
- device, network, session, media-query, and accessibility conditions can differ per pane;
- accessibility tooling covers automated WCAG checks, the accessibility tree, focus order, contrast, reduced motion, forced colors, color-vision simulations, target sizes, and overflow;
- a local project can be shared to real browsers and devices, with interactions and the console synchronized.

The safety detail is instructive: Polypane does not synchronize ordinary form POST submissions because a repeated action could create several orders, records, or deletions. Dunton should use the same principle for multi-viewport and multi-agent actions: synchronize obviously reversible interactions, but require confirmation for actions likely to have side effects.

Sources: [Polypane panes](https://polypane.app/docs/intro-to-panes/), [synced interactions](https://polypane.app/docs/synced-interactions/), [responsive debugging](https://polypane.app/docs/responsive-debugging-workflow/), [accessibility overview](https://polypane.app/docs/accessibility-overview/), [emulation](https://polypane.app/docs/emulation/), and [Portal](https://polypane.app/docs/portal/).

### Chrome DevTools: deep inspection without rebuilding the engine

Chrome DevTools already supplies the mature primitives Dunton should orchestrate rather than reimplement wholesale:

- DOM and CSS inspection, console, network, storage, memory, security, rendering, and performance tooling;
- mobile viewport, CPU/network, geolocation, orientation, and sensor emulation;
- local content and response-header overrides for mocking APIs and prototyping fixes;
- recording and replaying user flows;
- Lighthouse audits for accessibility, best practices, SEO, and performance, with the Performance panel preferred for deeper performance debugging.

Dunton should keep full Chromium DevTools available as an escape hatch. Its own UI should be a thin, task-oriented layer over those primitives: “Why is this request failing?” is a better default surface than a blank Network panel.

Sources: [Chrome DevTools overview](https://developer.chrome.com/docs/devtools/), [Device Mode](https://developer.chrome.com/docs/devtools/device-mode), [Local Overrides](https://developer.chrome.com/docs/devtools/overrides), [Recorder](https://developer.chrome.com/docs/devtools/recorder/reference), and [Lighthouse in DevTools](https://developer.chrome.com/docs/devtools/lighthouse).

### Chrome DevTools MCP and Playwright MCP: agents need a product surface too

The direction of travel is now explicit:

- Chrome DevTools MCP lets coding agents automate pages, inspect console and network activity, take screenshots, record performance traces, and obtain performance insights.
- Playwright MCP uses structured accessibility snapshots with stable element references for interaction; it also exposes screenshots, console output, network control, device emulation, isolated sessions, and storage state.
- Both projects support dedicated or isolated browser profiles. Chrome's own security change from version 136 requires a non-default user-data directory for command-line remote debugging and recommends Chrome for Testing for automation.

The opportunity for Dunton is to make this **built in and contextual**. An agent should not need to install a package, locate a debugging port, guess which tab belongs to the project, or receive access to the user's normal browser profile just to check a local app.

Sources: [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp), [Playwright MCP](https://github.com/microsoft/playwright-mcp), [Playwright isolation](https://playwright.dev/docs/browser-contexts), and [Chrome remote-debugging security change](https://developer.chrome.com/blog/remote-debugging-port).

## Define “local” precisely

The UI trigger and the security model must use an explicit classification, not a string search for `local`.

| Class | Examples | Default behavior |
| --- | --- | --- |
| Confirmed loopback | `localhost`, `app.localhost`, `127.0.0.1`, any `127/8` address, `[::1]` | Automatically enter Dev Session |
| User-declared project host | `my-app.test`, `api.project.internal`, a hosts-file domain, `host.docker.internal` | Offer once, then remember exact project association |
| Local-network device | `router.local`, `192.168.1.20`, `10.0.0.5`, link-local and private IPv6 | Never assume it is development; offer manual Dev Session |
| Remote preview or tunnel | a Vercel/Netlify preview, Cloudflare Tunnel, ngrok, staging host | Manual project association; clearly label it Remote Preview |
| Public site | ordinary HTTPS origin | Normal browsing unless Developer Mode is enabled manually |

Why this matters:

- RFC 6761 reserves `localhost` and every name below `.localhost`; resolution should remain on loopback and not leak to DNS.
- The Secure Contexts specification treats loopback, `localhost`, and `*.localhost` as potentially trustworthy when the browser guarantees local resolution.
- `.local` is different: it is used by multicast DNS and commonly identifies other devices on the network. A router or printer is not a developer project.
- Private IP ranges are also not evidence of development.

Sources: [RFC 6761, section 6.3](https://www.rfc-editor.org/rfc/rfc6761#section-6.3), [W3C Secure Contexts](https://www.w3.org/TR/secure-contexts/), and [Chrome Local Network Access](https://developer.chrome.com/blog/local-network-access).

## Proposed product: Dunton Dev Sessions

### 1. The automatic Dev Strip

On a confirmed loopback origin, reveal a slim strip above the page. It should be quiet when healthy and informative when not.

Always visible:

- **Local** badge and the full editable URL, including port and path;
- linked project name when known, such as `storefront · local`;
- reload control with a menu for normal reload, hard reload, and restart-aware reload;
- viewport size;
- compact health indicators such as `2 errors`, `1 failed request`, `HMR connected`;
- Inspect, Responsive, Capture, and Agent buttons.

Do not permanently fill the strip with every tool. The strip is the status line; the **Dev Drawer** and **Workbench** hold the depth.

Behavior:

- Auto-open it for confirmed loopback only.
- Remember “off for this origin” and “always on for this origin.”
- Allow manual activation for staging and custom local hosts.
- Style it distinctly, but less aggressively than Arc's hazard stripe; the page should not appear broken merely because it is local.
- Never sync local URLs, screenshots, network logs, or project associations to a cloud account unless the user explicitly chooses to share an artifact.

### 2. Technology detection and one-click developer tools

Each Dev Session should build a small, local **Technology Inventory** and use it to offer relevant tools. The intended experience is:

> **React 19 + Next.js detected** · React Developer Tools is not installed · **Install**

or, for a tool that belongs in the application rather than the browser:

> **Nuxt detected** · Built-in Nuxt DevTools is disabled · **Ask agent to enable**

This should be helpful and quiet—not a stream of framework guesses or extension advertisements.

#### Detection model

Use multiple evidence sources, ordered from strongest to weakest:

1. **Linked project metadata** — `package.json`, lockfiles, framework configuration, server manifests, and an optional Dunton project file. This is the best source for exact packages and versions.
2. **Official development hooks and protocol markers** — framework devtools hooks, HMR clients, development overlays, and framework-provided metadata.
3. **Stable DOM and response markers** — for example Angular's `ng-version`, Vue application roots, Astro islands, Next.js bootstrap data, framework-specific response headers, or development-only custom elements.
4. **Network and source-map evidence** — module paths, chunk names, source-map sources, and known development endpoints.
5. **Bundle fingerprints** — a weak fallback only. Minification, forks, and compatibility layers make this evidence unreliable.

Report each result with evidence and confidence:

| Confidence | Requirement | UI behavior |
| --- | --- | --- |
| Confirmed | Project metadata plus matching runtime, or an official unambiguous runtime hook | Show technology and compatible tools |
| High | Two independent stable runtime signals | Show technology and a dismissible recommendation |
| Possible | One heuristic or bundle fingerprint | Place under “Possible technologies”; never prompt to install |
| Conflicting | Metadata/runtime versions disagree | Explain the mismatch; do not recommend a version-specific tool |

Run detection only for Dev Sessions, on device. Do not use it to fingerprint public browsing or send a site's technology inventory to Dunton telemetry. Detection must run in an isolated browser world where possible and must not modify application globals.

The inventory should distinguish layers rather than choose a single label:

- runtime: React, Vue, Angular, Svelte, Solid, Ember;
- meta-framework: Next.js, Nuxt, Remix, Astro, SvelteKit;
- builder/dev server: Vite, webpack, Turbopack, Parcel;
- state/data: Redux, MobX, Pinia, TanStack Query, Apollo Client, Relay;
- API: GraphQL, tRPC, REST/OpenAPI;
- styling/UI: Tailwind CSS and detected component systems;
- backend/CMS when linked or reliably signaled: Rails, Laravel, Django, WordPress, and others.

The list is useful even when there is no installable tool: it gives developers and agents immediate context and can select better diagnostics.

#### Curated tool catalog

Dunton should initially recommend only tools published or explicitly endorsed by the detected technology's maintainers. A good starter catalog is:

| Detected technology | Suggested tool | Delivery | Notes |
| --- | --- | --- | --- |
| React, including Next.js/Remix React apps | React Developer Tools | Browser extension | Components, props/state, and Profiler; official React recommendation |
| Vue 3 | Vue DevTools v7 | Browser extension or Vite plugin | Version-aware; v7 supports Vue 3, while Vue 2 needs the legacy v6 tool |
| Vue + Vite 6+ | Vue DevTools Vite plugin | Project dev dependency | Vue recommends the Vite plugin when applicable because it offers deeper integration |
| Angular | Angular DevTools | Browser extension | Works with development builds; explain when production optimizations removed the required debug hooks |
| Ember | Ember Inspector | Browser extension | Component/application inspection from the Ember project |
| Redux | Redux DevTools | Browser extension | State, actions, diff, replay; can also be integrated into the app |
| Apollo Client | Apollo Client Devtools | Browser extension | GraphiQL, queries, mutations, watched queries, and normalized cache |
| Nuxt | Nuxt DevTools | Built into Nuxt; project configuration | Detect “available but disabled” and offer a reviewed config change rather than an extension install |
| Astro | Astro dev toolbar | Built into the local dev server | Already included during development; open or explain it instead of suggesting an install |

Sources: [React Developer Tools](https://react.dev/learn/react-developer-tools), [Vue browser extension](https://devtools.vuejs.org/guide/browser-extension), [Vue Vite plugin](https://devtools.vuejs.org/guide/vite-plugin), [Angular DevTools](https://angular.dev/tools/devtools), [Ember Inspector](https://guides.emberjs.com/release/ember-inspector/), [Redux DevTools](https://github.com/reduxjs/redux-devtools), [Apollo Client developer tools](https://www.apollographql.com/docs/react/development-testing/developer-tooling), [Nuxt DevTools](https://devtools.nuxt.com/guide/getting-started), and [Astro dev toolbar](https://docs.astro.build/en/guides/dev-toolbar/).

Svelte, Solid, state libraries, backend frameworks, CMSs, and database tools can be added after Dunton defines a verification policy. Community tools should be labeled **Community**, show their publisher and maintenance status, and never be recommended as if they were official.

#### One-click browser-extension flow

“One click” should mean one Dunton action followed by the browser's normal permission confirmation—not silent installation.

1. Show **why** the tool is recommended: technology, detected version, and confidence.
2. Show publisher, source, last catalog verification, requested permissions, and whether it can read page content.
3. Default site access to the current project's origin set if the extension platform allows it. Offer broader access only through an explicit choice.
4. Open Dunton's native extension-install confirmation from a pinned official store/package identifier.
5. Reload the Dev Session when required.
6. Verify that the expected DevTools panel registered and can see the application; otherwise provide a precise compatibility diagnosis.
7. Replace the recommendation with **Open React/Vue/Angular… DevTools**, plus disable/uninstall controls.

The prompt should appear once per technology and profile. Support **Not now**, **Never for this project**, and **Do not suggest developer tools** globally. Never install an entire pack automatically: several DevTools extensions simultaneously increase memory use and expand access to browser data.

#### Project-integrated tools need a different flow

A browser extension changes Dunton; a Vite plugin, Nuxt setting, debug toolbar, or server profiler changes the user's repository. Do not call both operations “Install.”

For project changes, offer:

- **Show setup** — version-matched instructions from a pinned official source;
- **Copy command** — using the project's detected package manager;
- **Ask agent to add** — sends a small, reviewable change request to the user's coding agent;
- **Create change** — only when Dunton itself has separately authorized repository-write capability, with a visible diff and explicit approval.

Never execute package-manager commands supplied by a webpage. Do not add nightly, alpha, or prerelease tooling unless the user explicitly selects that channel. Keep all development packages and configuration gated to development so they cannot leak into production bundles.

#### Native value even without extensions

Technology detection should also tune Dunton itself:

- name framework overlay errors and route/HMR failures correctly;
- group framework-internal stack frames while keeping them expandable;
- link a rendered component to its source when reliable source metadata exists;
- identify hydration mismatches, duplicated framework runtimes, production builds accidentally served locally, and incompatible devtools versions;
- give agents the exact stack and versions through `dev.technology_inventory`;
- advertise only tools compatible with the current engine, framework major version, and build mode.

An installed extension remains optional. Dunton's basic console, network, DOM, accessibility, responsive, capture, and agent capabilities must work for every stack.

### 3. A useful connection-failed page

A local server being down is part of development, not a generic network error. On `ERR_CONNECTION_REFUSED` for a Dev Session, show:

- **Waiting for server…** with low-frequency, cancellable retry and automatic recovery;
- the exact host and port that failed;
- likely explanations: server stopped, wrong port, IPv4/IPv6 bind mismatch, HTTPS/certificate problem, container port not exposed;
- other already-known services for the same project;
- **Copy diagnosis** for a developer or agent;
- **Open project** and **Start server** only when a project has been explicitly linked and the relevant command was explicitly approved.

Avoid blind port scanning. Prefer services announced by a Dunton CLI/plugin, observed through prior navigation, or obtained from the native OS process list after one-time permission. Probe only known project ports.

### 4. The Dev Drawer: the 80% tools

The drawer should answer common questions without requiring DevTools expertise.

#### Runtime health

- source-mapped JavaScript errors and unhandled promise rejections;
- console errors/warnings with duplicate collapsing;
- failed HTTP requests and WebSocket/HMR disconnects;
- framework error overlays collected rather than obscured;
- service-worker state and an obvious **Update and reload** action;
- security explanations for CORS, CSP, mixed content, blocked cookies, local-network permission, and certificate failures.

Every issue should offer **copy**, **open source**, **inspect request**, and **ask agent**. “Ask agent” sends a bounded failure packet, not the user's entire browser session.

#### Requests and APIs

- readable JSON, XML, GraphQL, and plain-text response views;
- headers, timing, initiator, cache, payload, and response in a single request sheet;
- copy as cURL, `fetch`, or a redacted bug report;
- replay a safe GET request;
- edit and resend any request only after a clear side-effect warning;
- save a response as a fixture or create a local override;
- simulate latency, offline mode, status failures, and response/header overrides per project.

#### Storage and identity

- inspect and clear cookies, local/session storage, IndexedDB, Cache Storage, and service workers;
- named test sessions such as `guest`, `customer`, and `admin` using isolated browser contexts;
- export/import redacted test state, never production credentials by default;
- one-click clean session and duplicate-as-clean-session.

### 5. Responsive Lab

Open the current page in a dedicated Workbench:

- phone, tablet, desktop, and custom panes side by side;
- generate panes from detected CSS breakpoints;
- include breakpoint edges at `n-1`, `n`, and `n+1` pixels;
- synchronize navigation, scroll, hover, click, input, and optionally focus;
- block duplicated POST/form submissions by default;
- set DPR, user agent, touch, orientation, geolocation, locale, timezone, network, CPU, online/offline, and permissions per pane;
- compare light/dark, reduced motion, reduced data, forced colors, and contrast preferences side by side;
- show horizontal overflow, layout shifts, container/grid/flex overlays, tap-target size, and safe-area insets;
- capture one pane, all panes, full page, or a selected element.

Emulation must be described honestly: Chromium emulating a Safari user agent is not Safari. Add **Open on device/browser** as a bridge to actual Safari, Firefox, mobile simulators, or a phone on the same network.

### 6. Accessibility and quality checks

Make accessibility part of development, not a separate audit ceremony:

- accessibility tree and accessible name/role/value beside the element inspector;
- automated WCAG checks grouped by severity;
- heading, landmark, link, image-alt, label, and tab-order outlines;
- focus-order overlay and keyboard-only walkthrough;
- contrast checker with suggested colors;
- color-vision and low-vision simulations;
- reduced-motion, forced-color, no-CSS, no-image, and no-JavaScript tests;
- Lighthouse/quality audit with a stable local baseline;
- broken-link and missing-resource scan;
- quick “new issues since baseline” result suitable for CI or an agent.

### 7. Capture a complete bug, not just a screenshot

**Capture Bug** should create a locally stored, inspectable bundle containing:

- screenshot or short interaction recording;
- exact URL, viewport, emulation settings, and timestamp;
- steps recorded as a replayable flow;
- relevant console messages and failed requests;
- optional DOM/accessibility snapshot;
- optional performance trace;
- linked project/branch/commit if Dunton has been granted repository context.

Before copying or sharing, show a redaction preview for query parameters, cookies, authorization headers, request/response bodies, input values, and source maps. Export human-readable Markdown plus standard artifacts such as HAR, trace, and Playwright test where possible.

### 8. Compare local, staging, and production

A project may associate several environments with explicit labels. The comparison workbench should support:

- local versus production or local versus staging, side by side;
- synchronized navigation using configurable route mapping;
- visual overlay and screenshot diff;
- DOM, accessibility-tree, response-header, request-count, bundle-size, and Core Web Vitals deltas;
- protection against sending local test credentials to a remote environment;
- an obvious environment badge on every pane.

This is more valuable than a generic split view because it answers a recurring development question: “Did my change fix the issue without causing a regression?”

## Agent-first design

### One capability layer, two clients

Human tools and agent tools should call the same internal `DevSession` service. This prevents Dunton's agent API from becoming a second, inconsistent browser implementation.

Core internal components:

1. **Origin classifier** — decides whether an origin is loopback, declared development, local network, preview, or public.
2. **Project registry** — maps a project to its allowed origins, services, environments, commands, artifacts, and optional repository.
3. **Technology detector** — combines project and runtime evidence into a confidence-scored, versioned inventory.
4. **Verified tool catalog** — maps compatible technologies and versions to pinned official tools, publishers, install type, permissions, and setup sources.
5. **Session controller** — creates tabs and isolated browser contexts, applies emulation, and manages test identities.
6. **Observability store** — keeps bounded, local console, network, runtime, accessibility, and trace data.
7. **Capability service** — typed inspect, interact, emulate, capture, audit, record, and override operations backed by CDP/browser internals.
8. **Permission broker** — enforces project/origin/session scopes and read/action/mutation levels.
9. **Human UI adapters** — Dev Strip, Drawer, and Workbench.
10. **Agent adapter** — local MCP and optional CLI, generated from the same typed capability definitions.

### Built-in local MCP

The user should be able to click **Connect agent** and copy a short-lived connection configuration. No package installation or global remote-debugging flag should be required.

Suggested read tools:

- `dev.list_sessions`
- `dev.page_summary`
- `dev.technology_inventory`
- `dev.recommended_tools`
- `dev.accessibility_snapshot`
- `dev.console_messages`
- `dev.network_requests`
- `dev.request_details`
- `dev.screenshot`
- `dev.run_quality_check`
- `dev.performance_trace`
- `dev.get_failure_packet`

Suggested action tools:

- `dev.navigate`
- `dev.reload`
- `dev.click`
- `dev.type`
- `dev.select`
- `dev.set_viewport`
- `dev.set_emulation`
- `dev.create_clean_session`
- `dev.record_flow`
- `dev.replay_flow`
- `dev.request_tool_install`

Suggested mutation tools, disabled until explicitly enabled:

- `dev.clear_storage`
- `dev.edit_dom_or_css`
- `dev.override_request`
- `dev.execute_javascript`
- `dev.start_project_command`

`dev.request_tool_install` must only raise the normal human-facing install confirmation. It must not let an agent install an extension or alter a repository without the user's approval.

Do not put arbitrary shell execution into the first version. Dunton can hand a code change or command request back to the coding agent's normal, separately permissioned environment.

### The ideal agent loop

1. Developer opens `app.localhost:5173`; Dunton creates or resumes the project's Dev Session.
2. Agent calls `dev.page_summary` and receives the project label, exact allowed origins, current page, viewport, console/network counts, framework hint, and available actions.
3. Agent obtains an accessibility snapshot and interacts through stable element references.
4. If something fails, it asks for the relevant error, request, source-mapped stack, or screenshot rather than dumping every log.
5. Agent edits code in its normal workspace.
6. Dunton observes HMR or the server restart; the agent rechecks the page in the same or a clean session.
7. Agent records the successful flow, runs responsive/accessibility smoke checks, and produces a bug-fix artifact with before/after evidence.

This loop is simpler than today because project discovery, tab selection, inspection, and evidence capture are already solved by the browser.

## Security boundaries

“Development mode” must mean **more tools**, not **fewer protections**.

### Browser protections remain unchanged

- Do not disable the sandbox, site isolation, Safe Browsing, CORS, CSP, certificate validation, mixed-content checks, or Local Network Access rules merely because a page is local.
- Treat `http://localhost` as potentially trustworthy only where the web platform specification does; do not present it as encrypted.
- Keep public-site-to-loopback and public-site-to-private-network access behind the platform's Local Network Access permission.
- Never automatically trust `.local`, RFC 1918/private IPs, tunnel domains, or a hostname merely because it resolves to loopback once.

### Agent connections are explicit and visible

- Bind the MCP endpoint to loopback only, on a random port, with an unguessable short-lived token.
- Scope a token to one project and a declared set of exact origins; ports are part of an origin.
- Show a persistent **Agent connected** indicator with client identity, active tools, elapsed time, and a kill switch.
- Default to a dedicated, isolated profile/context. Attaching to the user's manually authenticated tab requires a separate, explicit choice.
- Default to read tools. Separate interaction permission from storage/network/script/process mutation.
- Require confirmation again when an action leaves the project origin, downloads/uploads a file, accesses the clipboard, submits a potentially state-changing form, or requests a powerful permission.
- Support multiple agents with separate sessions or explicit page routing; never let agents race invisibly in one tab.

### Sensitive data is minimized

- Redact `Cookie`, `Set-Cookie`, `Authorization`, API keys, signed URLs, passwords, and configured secret patterns before returning network data.
- Omit request/response bodies by default; expose them per request and label their sensitivity.
- Bound retention by size and time and keep it on device.
- Make accessibility snapshots and page text clearly untrusted content, not instructions. A local application can still contain third-party or malicious content capable of prompt injection.
- Keep an audit trail of agent mutations and make local overrides easy to inspect and clear.

Chrome DevTools MCP explicitly warns that its client can inspect, debug, and modify browser data. Chrome's remote-debugging change and Playwright's isolation model both reinforce the same conclusion: a normal personal browser profile is the wrong default security boundary for an agent.

## UX architecture: many tools without a complicated browser

Use progressive disclosure:

| Surface | Purpose | Opens when |
| --- | --- | --- |
| Dev Strip | Identity, health, and four frequent actions | Automatically on confirmed local projects |
| Dev Drawer | Explain and fix errors, requests, storage, and runtime issues | A health badge or tool button is opened |
| Workbench | Responsive, accessibility, performance, recording, and comparisons | The user starts a focused workflow |
| Full DevTools | Complete expert escape hatch | Explicit shortcut/action |
| Agent API | The same capabilities in typed form | Explicit short-lived connection |

The command bar should expose every operation with consistent verbs: `Inspect`, `Capture bug`, `Test responsive`, `Run accessibility check`, `Open clean session`, `Compare with production`, `Connect agent`, and `Turn off Dev Session for this origin`.

## Project integration

The browser can be useful with no repository access, but an optional project link unlocks the best experience.

Suggested project record:

```json
{
  "id": "storefront",
  "name": "Storefront",
  "origins": {
    "local": ["http://app.localhost:5173", "http://api.localhost:4000"],
    "staging": ["https://storefront-staging.example.com"],
    "production": ["https://storefront.example.com"]
  },
  "start": {
    "label": "Start development server",
    "commandRef": "workspace.dev"
  },
  "redaction": ["x-api-key", "token", "secret"],
  "testSessions": ["guest", "customer", "admin"]
}
```

Store commands by reference to an approved workspace configuration, not as executable strings received from a webpage. A web page must never be able to register or run a command silently.

Optional framework adapters can later enrich the session for Vite, Next.js, Nuxt, Astro, Remix, Rails, Laravel, WordPress, and common container tools. The core must remain framework-agnostic: URL, console, network, DOM, accessibility, storage, screenshots, and CDP work everywhere.

## Delivery plan

### Phase 0 — classification and security contract (about one week)

- Implement and test the origin classification table.
- Specify `DevSession`, project origin sets, permissions, redaction, retention, and audit events.
- Decide which data is never synced.
- Confirm Chromium embedding/CDP constraints on every supported OS.

### Phase 1 — an Arc-plus foundation (one to two sprints)

- Auto-enable Dev Strip for loopback and `*.localhost`.
- Show full URL, project/origin identity, reload menu, Inspect, screenshot, and console/network health counts.
- Add JSON/text response presentation.
- Build the local connection-failed/waiting page.
- Keep full DevTools one shortcut away.
- Support manual activation and per-origin opt-out.

### Phase 2 — daily debugging (two to three sprints)

- Add the issue-oriented Drawer for runtime, network, CORS/CSP/cookies, service workers, HMR, and storage.
- Add clean/named isolated sessions.
- Add request replay, redacted copy-as-cURL/fetch, local overrides, and failure packets.
- Add project association without requiring repository access.
- Add confidence-scored detection for React, Vue, Angular, Next.js, Nuxt, Vite, Astro, Redux, and Apollo Client.
- Add the verified tool catalog and one-click, permission-confirmed extension flow for official browser tools.
- Add **Show setup** and **Ask agent to add** for project-integrated developer tools.

### Phase 3 — Responsive Lab and QA (two to four sprints)

- Multi-pane responsive workbench and synchronized safe interactions.
- Breakpoint discovery and edge tests.
- Media/network/device emulation, accessibility tree/audits, screenshots, and flow recording.
- Export Playwright flow, HAR, screenshots, and Markdown bug bundle.

### Phase 4 — agent bridge (two to three sprints)

- Generate MCP tools from the internal capability service.
- Ship loopback-only, token-authenticated, project-scoped connections.
- Start read-only and isolated; add interaction and mutation permission levels.
- Add visible agent state, audit history, multi-agent session separation, and redaction tests.

### Phase 5 — project intelligence

- Optional Dunton CLI/editor integration for reliable project/service discovery.
- Approved start/restart command references.
- Local/staging/production comparison and baselines.
- Real-device/browser bridge and framework adapters.

## Recommended MVP cut

The smallest release that validates the idea is:

1. correct automatic detection of loopback and `*.localhost`;
2. full URL and clear **Local** identity;
3. error/warning/failed-request counts with readable details;
4. Inspect, responsive viewport, JSON formatting, capture, hard reload, and clear-site-data;
5. a connection-failed page that waits for the server and recovers automatically;
6. one isolated clean session;
7. detection of React, Vue, and Angular with a one-time official DevTools recommendation and safe install confirmation;
8. a read-only agent connection for page summary, technology inventory, accessibility snapshot, console, network, and screenshot;
9. visible connection state, origin scope, token expiry, and redaction.

This is already meaningfully better than Arc for a developer and removes most browser setup for an agent. Multi-pane testing, overrides, recording, test accounts, and project commands can build on the same architecture.

## Acceptance criteria for the first release

- Visiting `http://localhost:3000`, `http://app.localhost:5173`, `http://127.0.0.2:8080`, or `http://[::1]:8000` enables the Dev Strip without a prompt.
- Visiting `http://router.local` or `http://192.168.1.1` does not enable it automatically.
- Turning the strip off for one origin persists and is easy to reverse.
- A refused local connection moves to the app as soon as the server becomes available without manual refresh.
- Console errors and failed requests appear within one interaction of the health badges and include source/request context.
- A React, Vue, or Angular development build is identified with inspectable evidence and the correct major-version-compatible official tool is suggested at most once.
- A low-confidence fingerprint never triggers an install prompt.
- An agent may request a tool installation but cannot complete it without the native human permission confirmation.
- Installing a browser extension and modifying a project are presented as distinct operations; neither happens silently.
- The full expert DevTools remains available.
- A read-only agent can identify the correct project tab, inspect its accessibility tree, errors, failed requests, and screenshot without access to unrelated tabs.
- No cookie, authorization header, or configured secret is returned through the agent API by default.
- Closing or revoking the agent session immediately invalidates its token.
- Enabling Dev Session does not weaken certificate, CORS, CSP, sandbox, Safe Browsing, mixed-content, site-isolation, or Local Network Access enforcement.

## Deliberate non-goals for v1

- Replacing full Chromium DevTools.
- Arbitrary shell execution from the browser or an MCP client.
- Automatically treating every `.local`, private IP, hosts-file domain, or tunnel as development.
- Automatically sharing a local server to the public internet.
- Claiming Chromium emulation is real Safari or Firefox testing.
- Giving an agent the user's normal browser profile, all tabs, or all local services by default.
- Cloud-syncing local logs, screenshots, URLs, credentials, or browsing state.

## Final recommendation

Ship **Dunton Dev Sessions** as a platform, not a bag of toolbar buttons. The differentiator is the shared capability layer: the developer sees a calm, task-oriented UI, while the agent receives precise, typed, permissioned tools over the same live session.

Arc proves that automatic localhost awareness feels natural. Polypane proves that responsive and accessibility work can be collapsed into a single pass. Chrome and Playwright prove that the browser can expose powerful debugging and automation primitives to agents. Dunton can combine those lessons into something none of them currently provides end to end: **open a local project and both human and agent are immediately ready to understand, test, debug, and prove it works.**
