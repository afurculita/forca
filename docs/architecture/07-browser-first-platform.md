---
surface: platform
---

# Browser-first platform architecture

## Decision in one sentence

Dunton has one integrated product, with a shared Project UI and local Runtime,
but two host-specific browser surfaces: **Dunton for Chrome** and **Dunton
Browser**.

Dunton Browser's selected upstream is a pinned Helium core plus platform
package ([ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)).
That choice supplies the Chromium browser substrate; it does not alter this
document's shared-UI, BrowserHost, Runtime, Project-authority, or agent-safety
boundaries. Browse, temporary Assist, and the complete Workbench share one
Project/Run model, and agent UI/processes disappear completely in ordinary
Browse Mode.

The UI is separate from the browser core in code and authority, not as a
second application that automates the browser remotely.

```text
Shared Dunton UI  <--- typed Browser API --->  Browser core
  Project Home                                  profiles, tabs, navigation
  Working Set                                   downloads, permissions
  Resource cards                                extension lifecycle
  Project workbench / Knowledge / Run review    browser contexts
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
  Spaces organize work. Dunton adopts the separation, but makes it explicit:
  Profiles isolate; local browsing spaces organize identity-stable Windows. A
  Project therefore must not be a substitute browser Profile or storage
  partition.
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
| **Browser Context** | a concrete, host-local browsing container: a persistent Profile-backed context is a named human browsing space; disposable/restricted contexts are for Runs | durable Project semantics, raw credential export, or a permanent claim on a Profile |
| **Run** | selected model, task, budget, capability grants, outputs, and audit trail | a permanent claim over a Profile or Project |

`View` remains the spatial/device boundary: a tab, split, sidebar state, or
window belongs to a View and is noncanonical by default. A named browsing space
is not a fifth durable domain; it is Browser Core's local, user-visible
projection of one persistent Profile-backed Browser Context. It inherits all
Profile state and never partitions same-Profile cookies, history, credentials,
extensions, permissions, or policy.

Later Organization and Team Knowledge Domains are collaboration ownership
boundaries, not a fifth peer in this browser security model. A Project may
receive an entitlement-checked Knowledge Link to a shared published version,
but Profile identity, Run authority, and Browser Context isolation remain
separate.

## Host boundary

The shared UI receives read models and sends narrow commands. It never obtains
raw Chromium objects, filesystem handles, browser credentials, or a DevTools
endpoint.

```ts
interface BrowserHost {
  getState(): Promise<BrowserState>;
  execute(command: BrowserCommand): Promise<BrowserCommandResult>;
  subscribe(listener: (event: BrowserEvent) => void): () => void;
}

type BrowserCommand =
  | {
      type: "project.activate";
      projectId: string;
      target:
        | { kind: "explicit-space"; contextId: string }
        | { kind: "resume-last-active-space" };
      sourceTabId?: string;
    }
  | {
      type: "navigation.resolve";
      url: string;
      sourceTabId?: string;
      requestedTarget?: BrowserRouteIntent;
    }
  | { type: "navigation.open"; routePlanId: string }
  | { type: "tab.close"; tabId: string }
  | { type: "download.open"; downloadId: string };
```

Opening a URL is deliberately two-step: Browser Core first resolves a
space-targeted `BrowserRoutePlan`, then opens that opaque plan. A resolved plan
has one non-null destination `contextId`; Profile and Project are derived by
Browser Core rather than passed as independent route inputs. This prevents a
shared surface from selecting a raw container, Profile, or assigning a Project
to a tab. The browser core validates each command and enforces browser-level
security. The Project Runtime independently validates Project policy and records
durable evidence. An agent reaches browser functionality only through a future
capability broker that turns an approved browser-action request into a reviewed
command; lease issuance is not part of this initial host seam.

Before a browser command opens a navigation, Browser Core resolves a named
destination space, Browser Context, placement, and rationale. Origin-specific
bindings are device-local rules targeting an opaque context reference. Every
Browser Window has one immutable Browser Context; its tabs, panes, splits, and
Inline Glances cannot mix spaces. A Project's first browser action asks for an
explicit space/Profile choice instead of inheriting an active Profile. Unruled
external navigation uses a Profile's General space, never an inferred Project.
Project membership is never a storage partition: a Profile can serve many
Projects and spaces, and a Project does not silently create or switch a Profile.
See [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md).

`BrowserState.activeWindowId` is the sole active browser-location source of
truth. Browser Core derives active Context, Profile, and Project from it locally
for browser chrome. The shared Project UI receives only sanitized local space
metadata such as an opaque handle and availability state; it never receives raw
Profile identifiers, credentials, session state, extension inventory, or raw
browser objects.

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
pop-up behavior, profiles, downloads, browser contexts, named-space Windows,
splits, and permission prompts. It embeds the same Project UI as a privileged
component and calls the same Project Runtime.

That embedded UI is the browser's native continuation of every shared Project
workflow proved in the extension—not a reduced browser-only Project layer.
Project Home, re-entry, explicit capture, Working Set restore, Project
Knowledge Library, knowledge-aware command intent, workbench, health/recovery, activity, and the later scoped Ask Dunton / Run
review flow each have a native Browser presentation. The browser need not
reproduce Chrome's Side Panel or injected HUD: it may use a native sidebar,
invoked workbench, Project View, or review surface. It must preserve the same
typed Runtime operation, explicit context and consent, receipt, and recovery.
The scoped composer never creates an ambient browser chatbot or unbounded
access to the active page or Profile.

When a person activates a Project, the browser focuses or opens one eligible
named browsing space. It shows that space and its backing Profile in browser
chrome, without implying that spaces on one Profile are isolated. A direct
control naming the destination is silent; a resolver-selected identity-relevant
route explains its choice and offers undo. An explicit user-created
origin-to-space rule can make cross-Profile routing frictionless; an ambiguous
or inferred route must ask or use a Profile General space rather than infer a
Project. This is the browser-only foundation for a safe default-browser handoff.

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
  ui/                    shared Project UI and design system; mounted natively
                         in Browser and through host adapters in the extension
```

The MVP begins with no dependency-heavy build chain so it can be loaded directly
into Chrome or Arc. Production UI can later be bundled from `packages/ui` into
each host without changing its authority boundary.

`packages/ui` consumes a host-neutral Project-surface contract. The Chrome
adapter translates it into explicit MV3 permission/service-worker and Native
Messaging operations; the Browser adapter translates it into native placement,
BrowserHost commands, and direct typed Runtime IPC. Shared UI never receives
raw browser objects through either path.

An external editor or agent-host client is not a third shared-UI host. In
particular, the proposed VS Code companion and Agent Host Protocol adapter are
parked by [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md): they
cannot supply a substitute Files, Changes, Agent Desk, browser-identity, or
Project-authority surface before the explicit gate and a later reviewed adapter
contract.

### Later Site Lenses

A Site Lens is a user-invoked, host-local presentation adapter over one
supported document. In Chrome it is an active-tab, temporary, reversible
reader or augmentation; it cannot become persistent page access or fake browser
chrome. In Dunton Browser the same contract may render richer reader and split
Views, but browser core still owns navigation, Profiles, permissions, and
Browser Contexts. See [Site Lenses](11-site-lenses.md).

## Dunton Protocol is the contract, not the host

> **Dunton Protocol is the product contract. Helium, OpenCode, the UI, and
> future cloud services are replaceable implementations behind it**
> ([ADR-0031](../decisions/ADR-0031-dunton-protocol-architecture.md) P1).

**Transport is not protocol.** SSE, Mojo, Native Messaging, a local pipe,
WebSocket, and HTTP are bindings; Dunton semantics do not depend on any one of
them.

Ports are independently versioned only where two implementations genuinely ship
on cycles that cannot be coordinated:

| Port | Independent release cycles today | Obligation now |
| --- | --- | --- |
| `dunton.client-project` | **Yes** — the extension is reviewed and distributed separately from the native host | Full: negotiation, independent major, rolling compatibility, full conformance |
| `dunton.normalized-run` | **Yes** — an executor ships on a third party's schedule | Full |
| `dunton.browser-host` | No — ships inside one Helium build | Contract and conformance now; wire majors when a second consumer exists |
| `dunton.project-runtime` | No — may be one in-process typed call | Commit contract and transaction conformance only |
| `dunton.browser-capability` | No — same build, not yet built | Deferred to its ordered charter |
| `dunton.sync` | Not applicable | Deferred; no major reserved |

`dunton.client-project` freezes first: it carries the only unavoidable skew
today and it is the port the legacy Native Messaging adapter must migrate.

The **port count itself is deferred** to ADR-0031's Work package A and may
reduce; this table records the proposal, not a ratified set. No umbrella v1
exists.

### Browse remains a complete browser

Opening Dunton, a page, a Project, or a panel does not start a model, inspect
the page, or acquire a browser lease. Agent UI and workers disappear when no
work is requested. This invariant is load-bearing for the Development Session
agent surface and for Project Thread tiers.

## Security model

1. Web pages are untrusted data. Their extracted text is labelled as such and
   never becomes an instruction or executable configuration.
2. The extension receives no cookies, history, passwords, form values, or
   persistent page access. Multi-tab capture requests tab metadata and exact
   origin access at the moment the user asks for it.
3. The Runtime stores canonical Projects as local portable folders. Extension
   storage contains only temporary UI state.
4. A human Profile is never silently given to an agent. Every browser action
   originates from a named browsing space; a Run receives one named source
   space and a particular leased target or disposable Browser Context through a
   revocable, time-bounded lease. The default is a disposable/restricted
   context; browser chrome may name the human Profile in approval, but it is
   never exposed to Runtime or agents as raw storage, Profile metadata, or a
   DevTools endpoint. A Steward can propose a route but cannot gain an
   all-spaces grant or create bindings.
5. The browser core, not a model, mediates navigation, credentials, downloads,
   uploads, and external side effects.

## Sequencing

1. Validate Project creation, explicit capture, Working Set restore, and
   portable local storage with Dunton for Chrome.
2. Validate a browser-first shell behind the `BrowserHost` contract: ordinary
   tabs, omnibox, pop-ups, downloads, history, and multiple Profiles.
3. Add named-space Project routing, immutable Window–Context containment,
   native same-space splits, General-space external handoff, and visible
   browsing-space/Profile management.
4. Add agent Browser Leases and visible Run surfaces only after the previous
   boundaries are demonstrably clear.
5. Start a Chromium distribution only when users demonstrate willingness to
   make Dunton their default browser and the team can sustain Chromium security
   updates and release engineering.

## Primary sources

- [Vivaldi's engine / UI / services model](https://vivaldi.com/blog/vivaldi-browser-vs-google-chrome/)
- [Vivaldi's Chromium integration and patch-maintenance cost](https://vivaldi.com/blog/vivaldi-code-integration/)
- [Arc's Chromium and Profile model](https://resources.arc.net/hc/en-us/articles/19434846038935-Privacy-Security)
  and [its Profile separation model](https://resources.arc.net/hc/en-us/articles/19227964556183-Profiles-Separate-Work-Personal-Browsing)
- [Dia's trust and action-boundary model](https://www.diabrowser.com/security)
- [Chromium Profile design](https://www.chromium.org/developers/design-documents/profile-architecture/)
- [Chromium multi-process architecture](https://www.chromium.org/developers/design-documents/multi-process-architecture/)
  and [Site Isolation](https://www.chromium.org/developers/design-documents/site-isolation/)
- [Donut Browser's local profile and link-routing pattern](https://donutbrowser.com/)
  (adopted only as a user-experience comparator, not for anti-detection), and
  its [profile import documentation](https://donutbrowser.com/docs/profile-import/)
- [Electron extension-support limits](https://www.electronjs.org/docs/latest/api/extensions/)
