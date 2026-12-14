---
title: Dunton Internal App Platform
type: rfc
surface: platform
status: proposed
date: 2026-08-28
review: open
series: RFC-0015
---

# RFC-0015: Dunton Internal App Platform

## Status

**Proposed. Open for review.** This RFC changes no accepted product truth,
delivery queue, or implementation commitment on its own.

The founder direction is fixed for this proposal: **Dunton-owned modules are
the only executable modules now; signed and vetted plugins are expected later.**
This RFC decides how the first-party platform can remain compatible with that
future without prematurely building a plugin system.

The supporting comparison and primary-source evidence are in
[Internal App Platform research](../research/04-internal-app-platform/findings.md)
and its [source index](../research/04-internal-app-platform/source-index.md).

## Executive proposal

Build one modular first-party internal app platform for Project Home,
Chat/Threads, Workbench, Review, and Dunton Settings.

- Author product UI as ordinary TypeScript modules in a maintained
  Dunton-owned source tree, not as patch bodies.
- Develop most module behavior in a standalone hot-reload shell against a
  contract-faithful mock host.
- Package production assets as a trusted Chromium WebUI backed by a narrow
  typed Mojo PageHandler.
- Keep Browser Core and the local Runtime authoritative behind the existing
  `BrowserHost` and `ProjectSurfaceHost` boundaries.
- Render page-, file-, retrieval-, plugin-, and model-derived content in a
  separate untrusted renderer without privileged bindings.
- Mount the same module in full-tab, sidebar, or Workbench presentations while
  treating every mount as an independent native lifecycle.
- Keep direct Chromium patches to minimal attach points. Put reusable C++,
  TypeScript, Mojo, resources, tests, and GN targets in the product overlay.
- Freeze a small serializable first-party module descriptor now. Defer signed
  package loading, registry, updates, revocation distribution, and every
  third-party grant to a separate RFC.

## Why this is needed

The browser foundation proved Dunton can own WebUI resources and native
integration on a pinned Helium baseline. That proof is intentionally narrow.
Its patch tail touches enough Chromium subsystems that copying the pattern for
every Project page would make ordinary product work depend on patch editing,
native integration, and long browser builds.

Dunton also needs pages that are applications rather than web destinations:

- a Project-scoped LLM conversation;
- a durable Thread view;
- Run preparation, consent, progress, review, and receipts;
- Project Home and re-entry;
- the complete Workbench;
- Knowledge and file review; and
- Dunton-owned settings and health surfaces.

These pages need browser-native placement without becoming browser authority.
They also need a normal frontend feedback loop without becoming a separate
localhost product that remotely controls Dunton.

## Governing constraints

The following accepted rules are prior and are not reopened here.

1. **One product, two authorities.** Browser Core owns Profile identity,
   navigation, browser contexts, targets, permissions, and effects. Runtime
   owns durable Project, Thread, Run, policy, evidence, and privileged local
   work.
2. **Typed seams only.** Shared UI receives sanitized read models and semantic
   commands. It never receives raw Chromium, Profile, page, credential, file,
   Runtime-endpoint, executor, or DevTools objects.
3. **RoutePlan first.** A UI request cannot open arbitrary navigation directly.
   Browser Core resolves one valid destination before executing it.
4. **No ambient assistant.** Opening Dunton, a tab, a sidebar, a Project, or a
   chat page starts no model, worker, page inspection, lease, or Run.
5. **Model work is a Run.** Scoped chat uses selected Project context, a visible
   Thread, bounded Run Grant, egress policy, review, and a receipt.
6. **Profiles isolate; spaces organize.** A Project or module cannot select a
   raw Profile or turn a Project association into browser storage isolation.
7. **Native parity.** Browser-native presentation may differ from the Chrome
   extension, but durable meaning, authority, recovery, and receipts remain the
   same.
8. **The current Chrome extension remains build-free.** This Browser platform
   does not silently migrate the extension to React or a bundled toolchain.
9. **Release evidence remains clean and pinned.** A fast development loop does
   not replace the reproducible Helium application pipeline.

## Decision 1: one platform, independently owned modules

Create one internal app platform with independently owned feature modules.
The platform owns only:

- resource and route registration;
- native mount context;
- module loading and failure containment;
- the typed host client;
- state snapshot/reconnection rules;
- trusted/untrusted content placement;
- common diagnostics; and
- test fixtures and host conformance.

A feature module owns its product read models, commands, routes, states, and
tests. It cannot import Chromium internals or bypass the host client.

One platform does not mean one giant bundle or one global renderer store.
Modules may be lazy-loaded. Every full-tab, sidebar, or Workbench mount is an
independent lifecycle with its own receiver, subscription, teardown, and
recovery. A native implementation may reuse a WebContents or controller, but
correctness cannot depend on shared renderer state.

Split a feature into a separate trusted WebUI host only when it has a distinct
authority boundary, enablement rule, or native lifecycle. A different layout
or navigation entry is not sufficient reason.

## Decision 2: trusted Chromium WebUI is the production host

Use Chromium's supported WebUI stack:

- `WebUIConfig` for host registration and enablement;
- `MojoWebUIController` for the typed browser-side binding;
- `WebUIDataSource` for bundled resources, localization, feature values, and
  CSP; and
- Chromium WebUI build targets plus GRIT/PAK packaging for production assets.

The product-facing `dunton://` route remains an alias resolved by Browser Core
to an explicitly registered internal host. Exact route spellings and navigation
entries belong to the later page/sitemap contracts. A path, query, or renderer
route is presentation state, never authority.

The platform must not use a production localhost origin, remote hosted code,
or an extension page as its privileged shell.

## Decision 3: the PageHandler is a thin adapter

The native PageHandler exposes a small generated interface. It translates
between WebUI requests and the existing product ports; it does not create an
alternative product protocol.

```text
feature module
  -> internal-app client
    -> generated Mojo PageHandler
      -> browser-side adapter
        -> ProjectSurfaceHost / BrowserHost / Runtime client
```

The current `ProjectSurfaceHost` has `getState`, `execute`, and `subscribe`, but
it has no resumable cursor or caller-generated idempotency key. The internal app
platform therefore requires a **versioned evolution** of that shared delivery
contract, not a Mojo-only alternative:

```text
getState(scope) -> sanitized snapshot + cursor
execute(operation id, semantic command) -> typed result + snapshot + receipt
subscribe(scope, after cursor) -> notification stream with snapshot repair
resolveOperation(operation id) -> known outcome/receipt or unknown
```

The Chrome and Browser adapters must pass the same compatibility and
conformance fixtures. Delivery metadata evolves the transport contract; it
does not move Project, Run, browser, or policy authority into the PageHandler.

For a consequential command, the caller creates a stable operation id and
retains it until the outcome is resolved. Browser Core or Runtime records the
id with the canonical command digest and outcome. Repeating the same id and
payload returns the recorded outcome and receipt without repeating the effect.
Repeating the id with another payload is rejected. If execution commits and
the Mojo response is lost, reconnect resolves the operation id before the UI
offers retry.

Commands remain operation-specific. There is no `callRuntime`, `sendMojo`,
`executeJavaScript`, `openRawUrl`, `getTab`, or generic browser-object escape
hatch.

The browser process injects the immutable native mount context. A renderer
cannot claim that it is a sidebar, choose another Window/Context, broaden its
scope, or manufacture a user gesture.

## Decision 4: untrusted content never enters the trusted rendering boundary

The trusted WebUI may render browser-owned chrome and schema-validated Dunton
read models. It must not parse or render active markup derived from:

- visited pages;
- remote retrieval or citations;
- imported or local files;
- model input or output;
- plugin packages or plugin data; or
- remote configuration.

Those inputs render as inert text or inside a distinct
`chrome-untrusted://dunton-*` surface, or an equivalent sandboxed renderer,
with no privileged WebUI bindings.

Any message from that renderer is untrusted external input. The browser-side
broker validates schema, origin, module identity, target scope, freshness,
size, and current policy. Invalid input is rejected without crashing the
browser process. Content may propose an operation; it can never grant one,
select a Profile, mint a lease, create consent, or become a Run instruction
merely by containing imperative text.

## Decision 5: separate the fast development lane from native and release lanes

### UI lane

Run modules in a standalone development shell with hot reload. The shell uses
deterministic fixtures and a mock host that passes the same observable
conformance suite as the native adapter.

This lane covers layout, navigation, state transitions, error states, Project
commands, chat presentation, and most accessibility work. It starts no browser
build and is never shipped as a localhost dependency.

### Native integration lane

Build only the affected WebUI resource, GRIT, Mojo, C++, or browser target with
the pinned checkout's incremental build tooling. Reload or restart Dunton to
validate the real internal origin, CSP, native lifecycle, and Browser/Runtime
integration.

There is no requirement to provide production WebUI hot reload. The fast loop
is the contract-faithful development shell.

### Release lane

Run the existing clean, pinned, reproducible Helium application pipeline. It
remains the only lane that produces release evidence.

## Decision 6: adopt a maintained product overlay

Keep reusable Dunton product implementation outside patch bodies:

- authored TypeScript and assets;
- WebUI and untrusted-content components;
- Mojo definitions and browser-side adapters;
- Dunton-owned C++ services and handlers;
- GN targets and resource declarations; and
- unit, WebUI, browser, and security tests.

Attach this tree through the smallest supported Chromium/Helium seam. A
Brave-style `chromium_src` override is acceptable only when Dunton must
intercept an existing upstream path; the override stays thin and delegates to
a Dunton-owned target.

Direct patches remain appropriate for inherited Helium deltas, identity,
service removal, and unavoidable registration/startup seams. A new feature
patch requires evidence that neither an owned target nor a thin override can
provide the seam.

This RFC recommends migrating before adding the second privileged product
surface. The current onboarding integration already crosses multiple upstream
subsystems and is the warning threshold; Browse/Assist/Workbench must not be
added as repeated copies of that patch shape.

## Decision 7: reserve a module seam, not a plugin runtime

The first implementation may define a serializable descriptor with this
conceptual shape:

```ts
interface DuntonModuleDescriptor {
  schemaVersion: 1;
  moduleId: string;
  moduleVersion: string;
  hostApi: { min: number; max: number };
  routes: readonly string[];
  surfaces: readonly ("tab" | "sidebar" | "workbench" | "dialog")[];
  requestedCapabilities: readonly DuntonModuleCapability[];
  contentHandling: "trusted-structured-only" | "untrusted-content";
  healthId: string;
}
```

This is a design contract, not final TypeScript and not permission to add a
loader. Exact schemas belong to the implementation plan and contract review.

The initial capability classes are intentionally semantic:

- `ui.surface.render`;
- `project.read`;
- `project.proposeMutation`;
- `browser.proposeAction`;
- `run.propose`;
- `content.renderUntrusted`; and
- `diagnostics.report`.

Unknown required versions or capabilities fail closed. Every capability has a
separate parameter schema and policy path. No capability is a wildcard or a
raw host API.

When signed plugins become scheduled, a separate package envelope may add:

- immutable publisher and module identity;
- artifact version and digest;
- signature and signing-key identity;
- compatible host and protocol ranges;
- update channel; and
- revocation state.

The likely future shape is signed extension-like packages for identity and
updates, a narrow private `dunton.*` API that submits brokered requests, and an
untrusted renderer for plugin UI/content. Chromium component extensions remain
first-party-only because they are privileged browser features and may receive
automatically granted permissions.

## Explicitly deferred plugin work

This RFC does not create:

- a registry, store, discovery flow, installer, or publisher program;
- signing infrastructure, key custody, rotation, recovery, or transparency;
- package download, update scheduling, rollback, or revocation distribution;
- dynamic or remote code policy;
- Wasm, native process, background worker, or service-worker execution;
- persistent plugin storage, dependencies, or cross-plugin RPC;
- plugin network, filesystem, model, tool, Native Messaging, DevTools, raw
  browser, Profile, credential, cookie, history, or extension access;
- plugin-issued Browser Leases, Run Grants, consent, or user gestures; or
- entitlement, payment, organization, or administrator policy.

Each requires a later RFC, threat model, owner, and concrete use case.

## Chat/Thread data flow

An integrated chat page demonstrates the whole boundary:

1. The trusted shell opens with no model, worker, page inspection, or Run.
2. It obtains a sanitized Project/Thread snapshot through the host client.
3. The person selects or confirms Project context and any sources.
4. Submitting a model-backed intent issues `run.propose`; it does not call a
   model directly.
5. Runtime validates Project policy, egress, provider, budget, and Run Grant,
   then creates or resumes the visible Thread and bounded Run.
6. The shell receives normalized Dunton state and resumable progress. Executor
   events remain adapter input, not UI authority.
7. Model text, citations, retrieved content, and previews render as inert text
   or in the untrusted surface.
8. Consequential outputs remain drafts until the existing review/commit path
   accepts them and records a receipt.
9. Closing the page changes a View. It does not delete the Thread or silently
   cancel, complete, retry, or replace the Run.

## Failure and recovery

- A missing or incompatible Runtime renders an explicit unavailable or
  incompatible state. The WebUI creates no alternate store.
- Unknown modules, routes, commands, capability versions, or required fields
  fail closed.
- On Mojo disconnect, the projection becomes stale. Reconnection fetches a
  fresh snapshot and resolves every pending operation id before continuing; no
  consequential command replays automatically.
- Native surface destruction cancels that receiver and subscription. Durable
  Project/Thread/Run state remains owned by Runtime.
- An untrusted renderer crash removes and may recreate only that content
  surface. It cannot terminate Browser Core or imply action success.
- A future plugin crash, disable, incompatibility, update, or revocation stops
  new grants, invalidates its tokens and leases, detaches its surfaces, and
  preserves existing Project evidence.
- A consequential action is idempotent and attributable. The same operation id
  and payload returns its prior outcome; the same id with another payload is
  rejected. Transport retry never silently repeats the effect.

## Testing requirements

### Contract and module tests

- deterministic module state and route tests;
- fixture tests for ready, empty, loading, unavailable, incompatible,
  recovering, refused, stale, and disconnected states;
- shared conformance tests for mock and native host adapters;
- version/cursor compatibility, operation deduplication, and
  disconnect-after-commit recovery tests; and
- tests proving opening any surface has zero model/Run/browser-lease footprint.

### Native tests

- PageHandler command and mount-context validation;
- RoutePlan resolution/refusal and Runtime policy refusal;
- receiver/subscription teardown and snapshot recovery;
- execution commits followed by a lost Mojo response, same-id retry, renderer
  restart, and receipt resolution without a duplicate effect;
- WebUI resource, CSP, localization, route, and Mojo proxy tests; and
- browser tests for independent full-tab, sidebar, and Workbench lifecycles,
  including lost-response recovery across renderer restart.

### Security tests

- trusted/untrusted origin isolation;
- malformed, oversized, stale, wrong-origin, and unknown-version messages;
- injected page/model text that attempts to grant or execute commands;
- cross-origin navigation and arbitrary-network refusal;
- no raw Profile, WebContents, Runtime, DevTools, filesystem, or credential
  objects in renderer-visible interfaces; and
- future token epoch/expiry/revocation tests before any plugin executes.

### Build and upgrade tests

- narrow owned-target compilation;
- resource id and packaging validation;
- a guard against new large product patches;
- replay against the next pinned Helium baseline; and
- the complete clean release-evidence build.

## Alternatives considered

### Separate WebUI per feature

Rejected as the default. It offers origin and lifecycle separation but repeats
registration, resources, Mojo, recovery, telemetry, and tests for every page.
Use it only for a real authority or lifecycle boundary.

### Component extension as the main shell

Rejected. It adds an extension permission/lifecycle system beside BrowserHost
and Runtime, complicates native mounting, and is the wrong security precedent
for future plugins. It remains available for a removable first-party
experiment if separately justified.

### Production localhost application

Rejected. It creates a second origin, endpoint/authentication distribution,
and version-skew problem. Localhost remains useful only for the development
shell.

### Build the signed-plugin system now

Rejected. No registry, publisher, distribution, update, or revocation owner is
currently in scope. A descriptor reservation preserves the seam without
creating speculative infrastructure.

### Put all product code in patches

Rejected. It turns feature code into rebase material and makes every new page
repeat native patch wiring. Patches remain the last-mile attachment tool.

## Delivery sequence and gates

This RFC does not authorize implementation. If accepted, the implementation
plan must preserve this order:

1. **Overlay gate:** prove a maintained Dunton target can attach to the pinned
   Helium source through a bounded, auditable seam.
2. **Contract gate:** freeze descriptor, mount context, versioned snapshots and
   cursors, operation ids, deduplication/receipt resolution, commands, errors,
   and mock/native conformance fixtures.
3. **Development-shell gate:** demonstrate hot reload and representative
   Project/Thread states without Chromium.
4. **Native-shell gate:** load the packaged trusted WebUI through the real
   PageHandler and Runtime/Browser adapters.
5. **Isolation gate:** prove untrusted content cannot access privileged
   bindings or turn data into authority.
6. **Vertical-slice gate:** deliver one thin Chat/Thread page in a full tab,
   with no ambient model behavior and with complete disconnect/recovery states.
7. **Multi-surface gate:** mount the same module in a native sidebar or
   Workbench and prove independent lifecycle plus shared durable state.
8. **Upgrade gate:** replay against a newer pinned baseline and measure patch
   conflicts and edit-to-feedback time before adding the next module.
9. **Plugin gate:** no signed plugin executes until a separate accepted RFC
   covers package identity, distribution, grants, updates, revocation, crash
   behavior, and threat model.

## Success measures

The foundation is successful when:

- a UI-only Chat change can be developed and tested without compiling Chromium;
- the same committed UI source is packaged into Dunton without a production
  localhost dependency;
- native changes build through bounded targets rather than a clean browser
  rebuild during normal development;
- full-tab and sidebar/Workbench mounts show the same durable Thread/Run state
  after independent teardown and recreation;
- a command that commits before its response is lost resolves to the same
  receipt after reconnect or renderer restart without repeating its effect;
- model/page/plugin-derived content has no privileged WebUI binding;
- BrowserHost and Runtime refuse out-of-scope requests with typed, visible
  recovery states;
- adding a second first-party module does not require duplicating controller,
  bridge, and lifecycle infrastructure; and
- a Chromium upgrade changes narrow attach points rather than feature bodies.

## Consequences

### Positive

- Most product development becomes normal frontend work.
- Chromium remains the native lifecycle and security host without becoming the
  Project application's source tree.
- Browser, Runtime, and Project authority remain explicit and testable.
- Chat and future modules reuse one platform without becoming one monolith.
- Untrusted LLM and web content receives a concrete process/origin boundary.
- Signed plugins retain a credible future path without speculative runtime
  infrastructure now.

### Negative

- Dunton must own a WebUI build/resource pipeline and a native PageHandler.
- Mock/native conformance and multi-WebContents recovery require deliberate
  testing.
- The trusted shell is sensitive infrastructure and must remain small.
- Some native integration and every release still require Chromium builds.
- A later plugin system remains substantial work; this RFC only prevents the
  first-party architecture from blocking it.

## Required disposition if accepted

Acceptance should create a dedicated ADR rather than overload ADR-0010. The ADR
must then drive narrow amendments to:

- [Shared platform architecture](../architecture/02-extension-browser-shared-platform.md);
- [Browser-first architecture](../architecture/07-browser-first-platform.md);
- [Helium Browser Foundation](../features/helium-browser-foundation/README.md)
  and its architecture;
- `packages/ui` and `packages/browser-contracts` documentation; and
- the browser product overlay contract and implementation plan.

No sitemap or visual-design contract changes in this RFC. It selects the host,
authority, development, and trust architecture. Each page still requires its
own behavioral sitemap/spec and Claude Design pass before visual implementation.
