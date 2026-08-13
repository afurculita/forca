---
surface: platform
---

# Browser-first platform architecture

## Decision in one sentence

Dunton has one integrated product, with a shared Project UI and local Runtime,
but two host-specific browser surfaces: **Dunton for Chrome** and **Dunton
Browser**.

The UI is separate from the browser core in code and authority, not as a
second application that automates the browser remotely.

```text
Shared Dunton UI  <--- typed Browser API --->  Browser core
  Project Home                                  profiles, tabs, navigation
  Working Set                                   downloads, permissions
  Resource cards                                extension lifecycle
  Run review                                    browser contexts
        |                                                ^
        | typed Project / Run API                         |
        v                                                |
Local Project Runtime  <--- scoped capability broker ----+
  portable Project store
  files, models, agent gateway
  policy, evidence, import/export
```

## Why this shape

Three successful Chromium-browser patterns converge on this boundary:

- **Vivaldi** describes its product as a Chromium engine, a custom UI, and
  independent services. Its UI is written in web technologies, which preserves
  product velocity without making the rendering engine a product-state store.
- **Arc** uses Profiles for identities, cookies, history, and extensions while
  Spaces organize work. A Project therefore must not be a substitute browser
  Profile.
- **Dia** keeps familiar tabs and tab groups as the user-facing context model,
  but requires a user grant before its assistant can reach beyond the immediate
  conversation or take consequential action.

This is the right synthesis for Dunton: normal browsing stays normal; Projects
are durable work graphs; agent authority is a bounded Run, never ambient
access to a person's browser.

## Four separate domains

| Domain | Owns | Must not own |
| --- | --- | --- |
| **Profile** | browser identity, cookies, passkeys, extensions, history, browser policy | Project contents or agent memory |
| **Project** | portable resources, files, artifacts, decisions, tasks, evidence, local policy | raw cookies, passwords, device window geometry |
| **Browser Context** | a concrete human, Project, or disposable Run browsing container | durable Project semantics |
| **Run** | selected model, task, budget, capability grants, outputs, and audit trail | a permanent claim over a Profile or Project |

`View` remains the spatial/device boundary: a tab, split, sidebar state, or
window belongs to a View and is noncanonical by default.

## Host boundary

The shared UI receives read models and sends narrow commands. It never obtains
raw Chromium objects, filesystem handles, browser credentials, or a DevTools
endpoint.

```ts
interface BrowserHost {
  getState(): Promise<BrowserState>;
  execute(command: BrowserCommand): Promise<BrowserCommandResult>;
  subscribe(listener: (event: BrowserEvent) => void): Unsubscribe;
}

type BrowserCommand =
  | { type: "tab.open"; contextId: string; url: string; disposition: "current" | "new" | "split" }
  | { type: "tab.close"; tabId: string }
  | { type: "tab.assign_project"; tabId: string; projectId: string }
  | { type: "download.open"; downloadId: string }
  | { type: "run.grant_browser_lease"; runId: string; targetIds: string[]; expiresAt: string };
```

The browser core validates each command and enforces browser-level security.
The Project Runtime independently validates Project policy and records durable
evidence. An agent reaches browser functionality only through a capability
broker that turns intent into a reviewed command.

## Two hosts, one platform

### Dunton for Chrome — adoption and Project layer

Chrome owns browser chrome, profiles, tab lifecycle, downloads, and extension
permissions. The extension contributes a user-summoned HUD overlay (the primary surface),
a calm side panel, a New Tab Project Home, explicit web-resource capture,
Project re-entry, and a Native Messaging bridge to the local Runtime. Chrome is the first supported host; Arc Native
Messaging passed a transport spike, but its Side Panel behavior remains a
separate compatibility gate.

It must never imitate a tab strip or omnibox inside Chrome. It must not provide
ambient agent control of logged-in user tabs.

### Companion installation, not extension self-installation

The extension cannot install its native host. Dunton Desktop is the product
installer for the external-browser path: it installs and updates the local
Runtime, lets the user opt into recognized browser registrations, then guides
the user through the browser's own extension-install confirmation. On pairing,
the extension sends a versioned health check and makes its connection state
legible.

No browser profile, history, cookies, or extension inventory is used for
discovery. `auto` installation means a maintained list of recognized browser
applications, never a claim to cover arbitrary Chromium forks. Each host
manifest has an exact extension-origin allow-list. The current command-line
tool is a development implementation of this future Dunton Desktop onboarding;
it is not the intended consumer setup flow. See
[ADR-0011](../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md).

### Dunton Browser — full browser experience

The first-party browser owns its tab strip, omnibox, sidebar, link routing,
pop-up behavior, profiles, downloads, browser contexts, splits, and permission
prompts. It embeds the same Project UI as a privileged component and calls the
same Project Runtime.

The browser's long-term base is Chromium, not an Electron shell. Electron is
valid for a disposable browser-host prototype, but Electron documents only a
subset of Chrome extension APIs and does not aim to run arbitrary Chrome Web
Store extensions. It cannot support Dunton's eventual default-browser and
extension-compatibility promise by itself.

## Recommended implementation structure

```text
apps/
  extension/             MV3 UI and Chrome adapter; loadable without a build
  runtime/               native-messaging host and local installation tooling
  browser/               future Chromium host, browser-only services, UI embedding

packages/
  protocol/              versioned Runtime messages; no Chrome or Node imports
  project-store/         DPPS-backed portable Project persistence
  runtime-core/          policy-aware local Runtime service
  browser-contracts/     typed host API for the future browser UI/core boundary
  domain/                future Profile / Project / View / Run use cases
  ui/                    future shared Project UI and design system
```

The MVP begins with no dependency-heavy build chain so it can be loaded directly
into Chrome or Arc. Production UI can later be bundled from `packages/ui` into
each host without changing its authority boundary.

## Security model

1. Web pages are untrusted data. Their extracted text is labelled as such and
   never becomes an instruction or executable configuration.
2. The extension receives no cookies, history, passwords, form values, or
   persistent page access. Multi-tab capture requests tab metadata and exact
   origin access at the moment the user asks for it.
3. The Runtime stores canonical Projects as local portable folders. Extension
   storage contains only temporary UI state.
4. A human Profile is never silently given to an agent. A Run receives a
   particular tab, group, or disposable Browser Context through a revocable,
   time-bounded lease.
5. The browser core, not a model, mediates navigation, credentials, downloads,
   uploads, and external side effects.

## Sequencing

1. Validate Project creation, explicit capture, Working Set restore, and
   portable local storage with Dunton for Chrome.
2. Validate a browser-first shell behind the `BrowserHost` contract: ordinary
   tabs, omnibox, pop-ups, downloads, history, and multiple Profiles.
3. Add Project-aware routing, native splits, and browser-context isolation.
4. Add agent Browser Leases and visible Run surfaces only after the previous
   boundaries are demonstrably clear.
5. Start a Chromium distribution only when users demonstrate willingness to
   make Dunton their default browser and the team can sustain Chromium security
   updates and release engineering.

## Primary sources

- Vivaldi's engine / UI / services model:
  https://vivaldi.com/blog/vivaldi-browser-vs-google-chrome/
- Vivaldi's Chromium integration and patch-maintenance cost:
  https://vivaldi.com/blog/vivaldi-code-integration/
- Arc's Chromium and Profile model:
  https://resources.arc.net/hc/en-us/articles/19434846038935-Privacy-Security
  and https://resources.arc.net/hc/en-us/articles/19227964556183-Profiles-Separate-Work-Personal-Browsing
- Dia's trust and action-boundary model: https://www.diabrowser.com/security
- Chromium Profile design: https://www.chromium.org/developers/design-documents/profile-architecture/
- Chromium multi-process architecture and Site Isolation:
  https://www.chromium.org/developers/design-documents/multi-process-architecture/
  and https://www.chromium.org/developers/design-documents/site-isolation/
- Electron extension-support limits: https://www.electronjs.org/docs/latest/api/extensions/
