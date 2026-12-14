---
title: Dunton Internal App Platform
type: research-findings
app: dunton
round: "04"
status: awaiting-rfc-review
completed: 2026-08-28
tags: [research, browser, webui, chromium, developer-experience, plugins]
---

# Dunton internal app platform

## Bottom line

Dunton should treat Project Home, Threads and chat, Workbench, Review, and
Dunton Settings as modules in one **first-party internal app platform**. Their
authored UI should be normal TypeScript application code in a Dunton-owned
source tree. Chromium should provide only the browser-native mount, packaged
resources, lifecycle, and a narrow typed bridge to Browser Core and the local
Runtime.

This creates two deliberately different loops:

1. Most product work runs in a standalone development shell with hot reload
   and a contract-faithful mock host. It does not compile Chromium.
2. Native integration work builds the smallest affected WebUI, GRIT, Mojo, or
   browser target, then runs it inside Dunton. A clean packaged build remains a
   release-evidence operation, not the ordinary UI loop.

The production host should be a trusted Chromium WebUI. Untrusted page,
retrieval, file, plugin, or model-derived content must render in a separate
`chrome-untrusted://` surface, or an equivalent sandboxed renderer, without a
privileged bridge.

Dunton-owned modules are the only executable module type now. The architecture
should reserve a small serializable module contract for later signed and
vetted plugins, but it should not build a plugin registry, installer, loader,
store, signing service, or background-worker system yet.

The resulting recommendation is specified for review in
[RFC-0015](../../rfcs/RFC-0015-dunton-internal-app-platform.md).

## Question investigated

How can Dunton add product pages that are not ordinary web pages—especially an
integrated LLM chat—without making every UI change a Chromium patch or a full
browser build, while preserving a credible path to signed plugins later?

The investigation compared:

1. one shared internal WebUI platform with feature modules;
2. one independent WebUI implementation per feature;
3. a bundled component extension or MV3 application; and
4. a local web application as either the production host or a development-only
   harness.

It also examined the current Dunton overlay, Chromium WebUI and Mojo primitives,
Brave's maintained-overlay practice, Helium and ungoogled-chromium patching,
and Chromium's extension and untrusted-renderer security boundaries. Sources
are indexed in [source-index.md](source-index.md).

## Existing Dunton decisions that already constrain the answer

This research does not reopen Dunton's product model.

- [ADR-0010](../../decisions/ADR-0010-browser-core-and-shared-ui.md) requires a
  shared Project UI, a separate Browser Core, a local Runtime, and versioned
  contracts. Dunton Browser embeds the UI as a privileged internal component.
- [Shared platform architecture](../../architecture/02-extension-browser-shared-platform.md)
  says the Browser may use a component extension or an equivalent privileged
  web application, but the UI may receive only `ProjectSurfaceHost` read
  models and semantic commands.
- [Local Runtime architecture](../../architecture/03-local-runtime.md) forbids
  ordinary pages from receiving a Runtime endpoint, token, pipe, BrowserHost,
  executor credential, or event subscription.
- [Browser-first architecture](../../architecture/07-browser-first-platform.md)
  makes Browser Core authoritative for Profile, navigation, target, and
  browser effects. Runtime remains authoritative for durable Project and Run
  work.
- Browse, Assist, and Workbench are presentations over the same Project,
  Thread, Run, receipt, and recovery model. Opening a Dunton surface must not
  start a model, inspect a page, or create a Run.
- The Chrome extension's first shared surface remains deliberately build-free.
  A Browser-only TypeScript/WebUI build pipeline does not silently change that
  accepted extension constraint.

## What “easy to develop” must mean

Ease is not one build command. Dunton needs four explicit loops with different
costs and evidence strength.

| Change | Expected loop | Chromium rebuild? | Proof produced |
| --- | --- | --- | --- |
| Layout, component state, empty/error states, local navigation | Standalone module shell with hot reload and mock fixtures | No | UI unit/component tests |
| Project commands and read-model behavior | Standalone shell against contract fixtures or a development Runtime adapter | No | Contract and integration tests |
| Packaged resources, CSP, Mojo proxy, or a native surface mount | Narrow GN/Ninja target, then reload or restart Dunton | Only affected targets | WebUI, C++, and browser tests |
| Scheme, controller registration, Browser Core behavior, or native lifecycle | Incremental native build and restart | Yes | Browser/interactive tests |
| Release candidate | Clean pinned Helium application pipeline | Full clean build | Existing reproducible application evidence |

The standalone shell is a development adapter, not a second product and not a
production localhost dependency. It must implement the same observable host
contract as the native adapter, including unavailable, incompatible,
recovering, refused, and disconnected states.

## Recommended production architecture

```text
Dunton-owned TypeScript modules
  Project Home | Chat/Threads | Workbench | Review | Settings
                         |
            host-neutral module/runtime API
                    /               \
       development shell       packaged WebUI assets
       mock/fixture host        trusted Dunton WebUI
                                      |
                               typed Mojo PageHandler
                                /                 \
                         BrowserHost          Local Runtime
                         navigation           Project/Run truth

Untrusted page/file/retrieval/model/plugin material
                         |
             separate untrusted renderer
                         |
           narrow validated data messages only
```

### Dunton-owned UI modules

A module owns one coherent product capability, its routes, state projection,
commands, and tests. It does not own browser chrome, profiles, storage
partitions, Runtime endpoints, credentials, arbitrary network access, or raw
Chromium objects.

The module contract should support these native presentations:

- a full tab or Project Home;
- a native sidebar or side panel;
- the invoked Workbench; and
- a bounded dialog or review surface where the host explicitly permits it.

The same authored feature can be reused across those presentations, but every
mount is treated as an independent native lifecycle. A WebUI-backed mount has
its own receiver, subscription, teardown, and recovery even if the native host
chooses to reuse a WebContents or controller. Correctness must never depend on
one singleton renderer store spanning all surfaces.

### Trusted internal shell

Chromium's supported shape is `WebUIConfig` plus a `MojoWebUIController` and a
`WebUIDataSource`. It can serve compiled resources, localized strings, feature
values, CSP, and generated Mojo bindings. Dunton should use one shared trusted
shell and PageHandler family by default, with route- or mount-specific context
injected by Browser Core.

A feature gets a separate trusted WebUI host only when it has a genuinely
different authority boundary, enablement rule, or lifecycle—not merely a
different layout.

### Typed host bridge

The browser-side PageHandler is an adapter, not a new product authority. It
maps narrow UI requests to the existing `ProjectSurfaceHost`, `BrowserHost`,
and Runtime boundaries. Its transport metadata requires a versioned evolution
of `ProjectSurfaceHost`: snapshot cursors plus caller-generated operation ids
for consequential commands. The same delivery contract must be available to
the extension and native adapters rather than living only in Mojo. Mojo is the
transport; Browser Core and Runtime remain the authorities.

The bridge must never expose:

- `Profile`, `WebContents`, tab, frame, or BrowserContext objects;
- cookies, credentials, history, extension inventory, or raw storage;
- arbitrary Runtime RPC or a Runtime endpoint;
- file handles or absolute paths;
- DevTools, CDP, or a generic navigation primitive; or
- a direct model or tool invocation.

Every navigation still resolves an opaque RoutePlan before it can open. Every
model-backed conversation still creates or resumes a visible Thread and uses a
bounded Run, grant, egress, review, and receipt path.

### Trusted and untrusted rendering

The trusted shell may render browser-generated chrome and schema-validated
Project read models. It must not interpret page-derived HTML, remote markdown
with active content, arbitrary file previews, retrieved content, plugin UI, or
model output as trusted markup.

Those classes belong in `chrome-untrusted://dunton-*`, or an equivalent
sandboxed origin. The untrusted renderer receives no WebUI bindings and no
capability-bearing API. Messages crossing back are external inputs: validate
their schema, origin, module identity, target, freshness, and size; reject
unknown or malformed input; never let content mint authority.

## Production alternatives

### A. Unified internal WebUI platform — recommended

One shared platform owns resource packaging, navigation, host attachment,
state recovery, error boundaries, and typed native communication. Feature
modules remain independently owned and lazy-loaded.

Strengths:

- one fast development harness and one native adapter contract;
- minimal repeated C++/GN/Mojo registration;
- consistent Project/Thread/Run semantics across surfaces;
- lowest risk of UI and recovery behavior drifting by feature; and
- a clear place to add later capability brokering.

Costs:

- the trusted shell becomes sensitive infrastructure;
- module and PageHandler boundaries must stay narrow; and
- one origin does not provide feature-by-feature security isolation.

The last cost is handled by separate untrusted renderers and by splitting a
feature into its own WebUI only when its authority or lifecycle truly differs.

### B. One WebUI per feature

Each feature owns a separate config, controller, resources, Mojo handlers,
tests, and URL.

Strengths:

- clear enablement and native lifecycle boundaries;
- smaller individual interfaces; and
- origin-level separation between trusted features.

Costs:

- repeated browser registration and build wiring;
- duplicated state, recovery, telemetry, and host bridges;
- slower creation of every new page; and
- higher risk that Project workflows diverge between Chat, Workbench, Review,
  and Project Home.

This should be an exception mechanism, not the default module model.

### C. Component extension or MV3 application

A bundled extension can host HTML/TypeScript and use an extension-style
lifecycle. It is attractive because Dunton already has an extension surface.

Strengths:

- familiar web-extension development and packaging;
- convenient unpacked-extension iteration for experiments; and
- mature package identity and update mechanisms that may inform future signed
  plugins.

Costs:

- extension permissions and private APIs become an additional authority
  system beside BrowserHost and Runtime;
- browser-native surface mounting and Profile/context semantics become less
  direct;
- a production component extension still ships with the browser and is not a
  free hot-reload path; and
- Chromium treats component extensions as privileged, fundamental browser
  features, sometimes with automatically granted permissions. That is the
  wrong trust model for future third-party plugins.

A component extension may remain useful for a removable experiment or tool.
It should not be Dunton's main Project shell or future plugin sandbox.

### D. Local web application

A localhost UI gives excellent hot reload and can speak to mock or development
services. As a production host it creates a second origin, authentication and
endpoint distribution problem, and an avoidable split between browser and
Project authority.

Use it only as the development shell. Production must serve bundled,
version-matched resources from the browser.

## Source ownership and Chromium upgrade cost

Dunton currently combines owned source with a small ordered patch tail. That
was sufficient to prove onboarding, but the onboarding integration already
touches URL handling, renderer schemes, navigation, WebUI registration,
resources, browser targets, and native handlers. Repeating that shape for every
Project surface would turn product development into patch maintenance.

The scalable rule is:

1. Keep Dunton TypeScript, C++, Mojo, resources, tests, and GN targets in a
   maintained Dunton-owned product tree.
2. Attach that tree to Chromium through the smallest supported target or
   overlay seam.
3. Use a Brave-style `chromium_src` override only when an existing Chromium
   seam must be intercepted, with almost all behavior delegated to a new
   Dunton target.
4. Keep direct patches for narrow attach points and inherited Helium/product
   deltas with no supported seam.
5. Reject a new product patch when ordinary owned source plus a small
   registration shim can implement the feature.

This does not remove the clean release pipeline. It moves everyday feature
work out of the patch representation while the release build still applies,
hashes, builds, and verifies the pinned product overlay.

## First-party modules now; signed plugins later

The founder selected first-party-only execution now, with signed and vetted
plugins expected later. The clean seam is a **module descriptor** separated
from a future **signed package envelope**.

### Reserve now

The first-party module descriptor needs only:

- schema version and stable module id;
- module version and supported host API range;
- declared routes and supported surface kinds;
- narrow requested capability classes;
- trusted-structured-only or untrusted-content handling; and
- test/health identity.

The initial capability vocabulary should describe requests, never raw access:

- `ui.surface.render`;
- `project.read`;
- `project.proposeMutation`;
- `browser.proposeAction`;
- `run.propose`;
- `content.renderUntrusted`; and
- `diagnostics.report`.

Each class still needs an operation-specific schema and policy check. For
example, `browser.proposeAction` cannot accept a Profile, raw context, tab
object, DevTools command, or arbitrary URL proxy; Browser Core must resolve
and validate the semantic request.

### Add only when signed plugins become scheduled work

A future package envelope may add immutable publisher identity, package
digest, signature and signing-key identity, compatible host/protocol ranges,
update channel, and revocation state. Signed extension-like packages plus a
narrow private `dunton.*` request API are a plausible distribution seam, while
plugin UI/content runs in an untrusted renderer behind the capability broker.

That later system requires its own RFC and threat model. Explicitly defer:

- plugin registry, discovery, store, and installation UX;
- publisher enrollment, key custody, rotation, and recovery;
- package fetching, updates, rollback, and revocation distribution;
- dynamic code, Wasm, worker, native-process, and background execution policy;
- persistent plugin storage and cross-plugin dependencies or RPC;
- payment, entitlement, and organization policy; and
- every capability beyond the narrow request classes above.

There is no direct plugin access to Profiles, cookies, credentials, history,
extensions, raw tabs/DOM, DevTools, filesystem, generic network, Native
Messaging, model endpoints, tools, Browser Leases, or Runtime endpoints.

## Failure and recovery contract

- Unknown module ids, routes, required capabilities, or schema versions fail
  closed and show an actionable unavailable state.
- Runtime unavailability is a visible module state. The shell must not replace
  it with cached success or a second store.
- A consequential request carries a caller-generated operation id. Retrying
  the same id and payload returns the already-recorded outcome and receipt;
  reusing the id with another payload is rejected.
- A Mojo disconnect invalidates the renderer projection. Recovery obtains a
  fresh snapshot and resolves any pending operation ids before allowing a
  person to retry. No consequential command replays automatically.
- Destroying a tab, side panel, or Workbench mount cancels its receiver and
  subscription without deleting a Thread or cancelling an active Run.
- An untrusted-renderer crash removes only that content surface. It cannot
  crash the browser process or silently repeat a consequential action.
- A future plugin disable, incompatibility, update, or revocation must stop new
  grants, invalidate tokens/leases, detach its surfaces, and retain existing
  Project evidence.

## Testing strategy

1. **Module tests:** reducers, routes, states, and commands against deterministic
   fixtures in the standalone shell.
2. **Host conformance:** the mock and native adapters must pass the same
   versioned `ProjectSurfaceHost` contract suite, including snapshot cursors,
   operation deduplication, and ambiguous commit recovery.
3. **WebUI tests:** resource loading, CSP, localization, Mojo proxies, routing,
   and failure states through Chromium's WebUI test infrastructure.
4. **Broker tests:** C++ tests for command validation, mount context, RoutePlan
   enforcement, Runtime refusal, operation-id deduplication, ambiguous-outcome
   resolution, disconnect, and teardown.
5. **Browser tests:** full-tab, sidebar, and Workbench mounts; independent
   lifecycle; state reconciliation; a committed command whose Mojo response is
   lost followed by renderer restart; keyboard/accessibility integration; and
   Browse Mode zero-footprint behavior.
6. **Security tests:** trusted-to-untrusted isolation, malformed messages,
   cross-origin navigation, CSP, capability refusal, stale token/receiver, and
   model/page content that attempts to issue commands.
7. **Upgrade tests:** owned-target compilation, patch/override minimization,
   resource id collision checks, and a clean pinned release build.

## Recommended sequence

1. Move the reusable browser product surface toward a maintained overlay and
   define the one narrow Chromium attach point.
2. Freeze the module descriptor, surface context, versioned snapshots,
   operation-id/deduplication rules, and typed host contract in fixtures before
   building a real page.
3. Build the standalone development shell and host-conformance suite.
4. Build the trusted WebUI shell, packaged resource target, and PageHandler.
5. Add the separate untrusted content renderer and security tests.
6. Deliver one thin Chat/Thread vertical slice in a full tab, then mount the
   same module in the native sidebar or Workbench.
7. Measure edit-to-feedback time and Chromium-upgrade conflict surface before
   adding the next internal module.
8. Start a separate signed-plugin RFC only when a real plugin use case and
   publisher/update owner exist.

## Resolved tensions

| Existing ambiguity | Resolution |
| --- | --- |
| “Component extension or equivalent privileged web app” | Use a first-party WebUI platform. Component extensions are not the plugin sandbox. |
| Shared UI versus the extension's build-free constraint | Share product semantics and contracts now. Browser modules may use a build chain; the extension remains build-free until a separate roadmap decision. |
| One shell versus security isolation | Share trusted platform plumbing, but use independent native lifecycles and separate untrusted origins. Split trusted hosts only for a real authority/lifecycle boundary. |
| Plugin-ready versus building plugins now | Freeze a small serializable module seam. Defer executable loading, signing operations, registry, updates, and all grants. |
| Fast UI work versus reproducible releases | Use a mock/HMR loop for product work and narrow incremental native builds for integration. Keep the clean pinned build as the release-evidence lane. |

## Conclusion

The simplest durable design is one modular, first-party Dunton internal app
platform backed by Chromium WebUI and a narrow typed broker. It gives UI work a
normal frontend development loop, keeps browser authority native, contains
untrusted LLM and web content, and creates a real—but deliberately dormant—path
to signed plugins.
