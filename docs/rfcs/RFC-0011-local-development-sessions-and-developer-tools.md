---
title: Local Development Sessions and Developer Tools
type: rfc
surface: browser
status: accepted-as-adr-0029
date: 2026-08-20
review: closed
series: RFC-0011
---

# RFC-0011: Local Development Sessions and Developer Tools

## Disposition

**Accepted as
[ADR-0029](../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md).**
This RFC is retained as review history. Acceptance does not place the feature
in the delivery queue or change the current extension permissions, DPPS
schema, Profile model, Browser Context model, Code Environment schema, Agent
Gateway authority, or Runtime API.

Acceptance requires an ADR and amendments to the owning Browser, security, and
agent contracts. Delivery remains gated by the BrowserHost and Chromium-host
proofs listed below.

The preserved market and product investigation is
[Local development Dev Sessions](../brainstorming/16-local-development-dev-sessions.md).

## Executive proposal

Introduce a browser-local **Development Session** in the future first-party
Dunton Browser.

A confirmed loopback navigation automatically changes native browser chrome:

~~~text
localhost navigation
  → Browser Core classifies the origin
  → native Development strip appears
  → local, bounded page health becomes visible
  → deeper human or agent tools remain explicit
~~~

The first useful shape is deliberately bounded:

- automatic mode only for confirmed loopback origins;
- full URL, clear Local identity, reload/inspect/capture actions, and compact
  console/network health;
- a local connection-failure page that waits for the server and recovers;
- local, confidence-scored detection of major frameworks and libraries;
- recommendations from a verified catalogue of official developer tools;
- one browser-owned extension-install confirmation;
- a separate reviewed Coding Run for repository-integrated tools; and
- later typed agent capabilities behind a named browsing space, exact leased
  target, bounded Run Grant, and Browser Core validation.

This RFC does not propose a raw DevTools endpoint, ambient MCP server, shell,
package manager, or filesystem grant.

## Why this belongs in Dunton

Dunton's initial target includes technical builders. Their web work repeatedly
crosses browser, repository, dev server, test identities, screenshots, logs,
and coding agents. The browser already observes the rendered result, owns
DevTools, and is the authority for navigation and web identity. It is the
natural place to make that loop legible.

Arc validates the smallest interaction: localhost automatically turns on a
special Developer Mode with the full URL and developer actions. Polypane
validates a deeper opportunity: responsive, accessibility, and multi-condition
testing can happen in one synchronized pass. Chrome DevTools MCP and Playwright
MCP validate structured browser capabilities for coding agents.

Dunton should combine those lessons without inheriting ambient authority. Its
advantage is not more buttons. It is that Profile, Project, View, Run, named
browsing space, Code Environment, provenance, and permissions remain distinct
while a developer moves from observation to change to proof.

## Governing constraints

This proposal is subordinate to the existing corpus:

1. **One platform, two hosts.** The current MV3 extension proves Project
   semantics. Native local-development chrome is future Dunton Browser work.
2. **Profiles isolate; spaces organize.** Extensions and their data are
   Profile-local. A Project space cannot own or isolate a developer extension.
3. **Every browser action originates from a named browsing space.** An agent
   additionally needs an exact leased target and bounded Run Grant.
4. **Code Environment is intent, not authority.** Repository evidence or a
   developer-tool code change requires an attachment and the appropriate
   Runtime capability.
5. **Browser Core owns browser authority.** Shared UI and agents never receive
   raw Chromium objects, credentials, Profile storage, or a DevTools endpoint.
6. **Rules before guesses.** Exact origin classification and explicit
   association outrank inferred development intent.
7. **Development mode adds tools, not trust.** CORS, CSP, certificates, Local
   Network Access, mixed-content checks, Safe Browsing, sandboxing, and Site
   Isolation remain in force.

## Definitions

### Development Session

A **Development Session** is transient, browser-local presentation and
observability state attached to a live tab.

It is not:

- a fifth core object;
- a Profile, Project, View, or Run;
- a named browsing space or Browser Context;
- a Code Environment or attachment;
- a portable Project record;
- an extension installation;
- a durable log; or
- evidence that a page is safe.

The View remains the spatial owner of the tab. Browser Core remains the
authority for the tab's context, origin, navigation, permissions, and
lifecycle.

### Development origin

A **development origin** is an origin for which Development Session
presentation is enabled by an exact Browser Core classification or an explicit
person-created browser-local setting.

Ports are part of an origin. A declaration for one port does not silently
authorize every process or service on the host.

### Technology inventory

A **technology inventory** is a transient, local, confidence-scored list of
runtime, framework, builder, state/data, API, and optional backend evidence for
one Development Session.

It is diagnostic browser state. It is not Project Knowledge, model context,
telemetry, a dependency lockfile replacement, or authority to install or
execute anything.

### Developer-tool recommendation

A **developer-tool recommendation** is a Browser Core result produced from:

- a compatible technology inventory;
- a pinned and reviewed tool-catalogue entry;
- the active Profile's local installation/permission state; and
- the current browser/build mode.

It is never an instruction discovered in page content.

## Origin classification

Browser Core must classify the destination structurally:

| Class | Examples | Default |
| --- | --- | --- |
| confirmed-loopback | localhost, any subdomain of localhost, IPv4 127/8, IPv6 loopback | Enable automatically |
| declared-development | my-app.test, a hosts-file name, host.docker.internal | Enable only after explicit person action |
| local-network | .local names, RFC 1918 addresses, link-local/unique-local addresses | Never enable automatically |
| remote-preview | staging, preview deployment, tunnel | Explicit enable; label Remote preview |
| public | ordinary public origin | Normal browsing; manual enable remains available |

### Resolution rules

1. Browser Core, not a renderer or model, performs classification.
2. Localhost and names beneath localhost must resolve under the platform's
   loopback guarantees before automatic enablement.
3. A hostname containing the word local is not sufficient.
4. A public or custom hostname resolving to loopback once is not sufficient.
5. .local is multicast-DNS space and may identify a router, printer, or another
   device.
6. Private IP space is not development intent.
7. Manual enablement records an exact browser-local origin setting with a
   visible remove action.
8. An origin-to-space routing rule and Development Session enablement remain
   separate decisions. Neither silently creates the other.
9. A remote preview remains visibly remote even when linked to a Project.

## Native product experience

### Development strip

The native strip appears above page content without injection. It is quiet when
healthy and expands only when asked.

Always present:

- **Local** or **Remote preview** label;
- full editable URL including scheme, host, port, path, query, and fragment;
- current viewport dimensions;
- normal reload with a menu for hard reload and cache-aware reload;
- Inspect, Responsive, Capture, and Agent actions; and
- compact health such as two errors, one failed request, or HMR disconnected.

When a technology is confirmed, the strip may show one compact chip such as
React plus Next.js. The complete inventory belongs in the drawer.

The person can turn Development Session presentation off for the exact origin,
enable it manually elsewhere, or globally disable automatic suggestions.

### Connection-failure state

A refused loopback connection is a normal development state, not a generic
offline page.

The page should:

- show **Waiting for server** with cancellable, low-frequency retries;
- recover automatically when the exact origin responds;
- name the host and port that failed;
- explain likely bind, port, IPv4/IPv6, certificate, and container-exposure
  causes;
- offer a bounded copyable diagnosis; and
- list only already-known services associated with the selected Code
  Environment attachment.

There is no blind port scan. Discovery comes from observed navigation,
Browser/Runtime integration explicitly approved for the selected Code
Environment, or an announced dev-server service.

Starting or restarting a process is not part of the page. It requires a
separate process.execute proposal through the Runtime and the selected Code
Environment.

### Development drawer

The drawer provides the common diagnostic questions:

- source-mapped runtime errors and unhandled rejections;
- console warnings/errors with duplicate collapsing;
- failed requests and WebSocket/HMR disconnects;
- service-worker state;
- plain-language CORS, CSP, cookie, mixed-content, local-network, and
  certificate explanations;
- readable JSON, XML, GraphQL, and text responses;
- bounded request headers, timing, initiator, payload, and response;
- redacted copy as cURL, fetch, or bug report; and
- inspect/clear site storage under a direct human action.

Safe GET replay may be offered. Mutating request replay, response overrides,
script evaluation, storage clearing, and destructive service-worker actions
remain separate, clearly labelled commands.

### Development workbench

Later stages may add:

- responsive panes derived from CSS breakpoints and their one-pixel edges;
- synchronized navigation, scroll, hover, focus, click, and input;
- duplicated POST/form submission blocked by default;
- device, DPR, touch, locale, timezone, geolocation, network, CPU, and
  online/offline emulation;
- light/dark, reduced-motion, forced-color, and contrast comparisons;
- accessibility tree, automated checks, document outline, focus order, target
  size, contrast, and overflow tools;
- screenshots and redacted bug bundles;
- flow recording and standard export; and
- local/staging/production comparison.

Emulation must not claim to be a real Safari, Firefox, device, or operating
system. Dunton should provide an explicit handoff to actual browsers/devices
where supported.

### Test identities

Clean disposable/restricted contexts and Profile-local Personas solve
different jobs.

- A clean context is reproducible test isolation and may be leased to a Run.
- A Persona is a persistent Profile-local website account selector governed by
  RFC-0009.
- A Development Session owns neither.

Responsive panes that share a human space may use eligible Profile-local
Personas after an explicit selection. Agent execution defaults to a restricted
or disposable leased context rather than a human Persona.

## Technology detection

### Evidence sources

Detection uses independent, bounded evidence:

1. **Browser-runtime evidence** — official framework hooks, development
   overlays, HMR clients, stable DOM/bootstrap markers, and response headers.
2. **Network/source evidence** — development endpoints, module identifiers,
   and source-map source names retained only within the live diagnostic
   session.
3. **Code Environment evidence** — package manifests, lockfiles, and framework
   configuration only when the Project already has a named Code Environment
   attachment and the person grants the required bounded file.read operation.
4. **Bundle fingerprints** — low-confidence fallback only.

The renderer cannot self-declare a trusted technology or tool URL. Page
content is origin-tainted input.

### Confidence contract

| Confidence | Minimum evidence | Consequence |
| --- | --- | --- |
| confirmed | explicit Project evidence plus matching runtime, or an unambiguous official runtime hook | Show compatible tool recommendation |
| high | two independent stable runtime signals | Show one dismissible recommendation |
| possible | one heuristic or fingerprint | Quiet inventory only; no install prompt |
| conflicting | version/build evidence disagrees | Explain mismatch; no version-specific install |

Every displayed result can reveal its evidence without exposing secrets,
absolute local paths, or raw source-map contents.

### Initial technologies

The initial detector should prove a small high-confidence set:

- React;
- Vue;
- Angular;
- Next.js;
- Nuxt;
- Vite;
- Astro;
- Redux; and
- Apollo Client.

Svelte, SvelteKit, Solid, Ember, Remix, state libraries, backend frameworks,
CMSs, and databases are catalogue candidates after their stable detection and
publisher contracts are verified.

## Verified developer-tool catalogue

### Catalogue requirements

Each entry contains:

- stable catalogue ID;
- technology and compatible version/build range;
- tool name and delivery kind;
- official/community status;
- publisher and source repository;
- pinned browser-store identity or official setup URL;
- browser-engine and operating-system compatibility;
- required and optional permissions;
- update and last-verification date;
- expected DevTools panel/registration signal;
- installation, disable, uninstall, and recovery instructions; and
- licence/provenance metadata where Dunton redistributes anything.

Catalogue updates are signed/versioned browser artifacts. A failed validation
keeps the last known good catalogue. A revoked or publisher-changed entry stops
new recommendations and presents a repair notice; it does not silently remove
an installed Profile extension.

### Initial official set

| Detection | Recommendation | Kind |
| --- | --- | --- |
| React | React Developer Tools | browser extension |
| Vue 3 | Vue DevTools v7 | browser extension |
| Vue with compatible Vite | Vue DevTools Vite plugin | Project change |
| Angular development build | Angular DevTools | browser extension |
| Ember | Ember Inspector | browser extension |
| Redux | Redux DevTools | browser extension |
| Apollo Client | Apollo Client Devtools | browser extension |
| Nuxt | Enable shipped Nuxt DevTools | Project change |
| Astro | Open/explain built-in Astro dev toolbar | built in |

Next.js and Remix React applications normally lead to React Developer Tools
unless their maintainers publish a distinct compatible official tool.

Community entries are visibly labelled **Community** and never substitute for
an official result. Popularity alone is not verification.

## One-click browser extension flow

One click means one Dunton action followed by the browser-owned permission
confirmation.

The recommendation card shows:

- detected technology/version and confidence;
- reason the tool helps;
- publisher and official/community label;
- source/store identity and last verification;
- requested permissions and page-data access;
- proposed site-access scope; and
- Profile in which the extension will be installed.

The action:

1. resolves the pinned catalogue identity;
2. presents the native install/permission confirmation;
3. installs into the active Profile only after approval;
4. limits site access to declared development origins where the extension and
   Chromium model support that restriction;
5. reloads only after the person agrees when required; and
6. verifies that the expected DevTools panel registered and recognized the
   page.

After success, the card becomes **Open React/Vue/Angular DevTools** with manage,
disable, and uninstall paths.

### Profile and space rules

- Extension installation, permissions, updates, data, disablement, and removal
  are Profile-local browser state.
- Same-Profile spaces share them.
- A Project or Development Session does not own an extension.
- A per-origin recommendation dismissal may be browser-local, but it is not
  portable Project state.
- Shared Project UI, Runtime, Steward, Worker, and model do not receive the
  Profile's extension inventory.
- Browser chrome may locally calculate installed/missing state and return only
  the recommendation/action needed for the current page.

### Suggestion behavior

- Prompt once per compatible technology/tool/Profile unless evidence changes
  materially.
- Offer Not now, Never for this origin, and Disable developer-tool
  recommendations.
- Never auto-install a tool pack.
- Never recommend from possible/low-confidence evidence.
- Never request broader extension permissions merely to make installation
  smoother.
- Never install a nightly, alpha, prerelease, or locally supplied extension
  without an explicit advanced flow.

## Project-integrated tools

A Vite plugin, Nuxt configuration switch, server profiler, framework package,
or debug toolbar changes the repository. It is not a browser-extension install.

The card may offer:

- **Show setup** — version-matched instructions from a pinned official source;
- **Copy command** — generated from explicit Project evidence and the detected
  package manager, never from page text;
- **Ask agent to add** — draft a bounded Coding Run; or
- **Prepare change** — only after a future native Code Root write contract
  authorizes the exact file/revision/diff path.

Ask agent to add produces a Run proposal naming:

- Project and Code Environment;
- attachment and one writable working Root;
- frozen base revision;
- intended package/configuration change;
- process, file, and network capabilities;
- validation command/plan; and
- review/integration path.

The person reviews the proposal before execution and the diff before merge.
The dependency/configuration remains development-only. A page cannot inject a
package name, version, command, registry, script, or configuration fragment
into this flow.

## Agent capability surface

### Boundary

An agent reaches Development Session functionality only through the existing
Agent Gateway hierarchy. A later native or MCP specialist adapter may carry
the typed calls, but Dunton remains the authority.

Every call names:

- originating named browsing space;
- exact target tab or restricted/disposable leased target;
- immutable Browser Context;
- Project and Code Environment when relevant;
- bounded Run Grant;
- allowed origin set;
- capability and effect;
- expiry; and
- audit identity.

No call returns a raw CDP WebSocket URL, Profile directory, cookie jar,
credential, extension inventory, or unrestricted evaluate handle.

### Read capabilities

Candidate typed operations:

- development.session.summary;
- development.technology.read;
- development.page.accessibility_snapshot;
- development.console.read;
- development.network.list;
- development.network.read_one;
- development.screenshot.capture;
- development.quality.run;
- development.failure_packet.prepare; and
- development.performance.trace.

### Interaction capabilities

Separately granted:

- development.navigation.open;
- development.page.click;
- development.page.type;
- development.page.select;
- development.page.reload;
- development.viewport.set;
- development.emulation.set;
- development.flow.record; and
- development.flow.replay.

### Mutating capabilities

Disabled unless named explicitly:

- development.storage.clear;
- development.page.evaluate;
- development.dom_or_css.override;
- development.network.override;
- development.request.replay_mutating; and
- development.tool.install_request.

tool.install_request can only open the ordinary human-facing confirmation. It
cannot complete an extension install or repository change.

Arbitrary shell execution is not a browser development capability. Process
execution remains a distinct Runtime/Code Environment grant.

### Agent visibility

Browser chrome shows:

- Agent connected;
- Run/executor identity;
- source space and target;
- capability level;
- elapsed time and expiry;
- current action; and
- revoke control.

Multiple agents receive separate restricted/disposable contexts by default.
Shared live-tab access requires explicit routing and visible contention state.

## Feature Verification Runs

### Definition and product promise

A **Feature Verification Run** is an ordinary bounded Run whose purpose is to
decide whether a selected developed feature satisfies explicit acceptance
criteria in one or more controlled browser conditions.

It is the primary agentic workflow built on the Development Session. The person
does not ask an agent to “browse around until it looks right.” They select a
feature, origin, revision, criteria, test conditions, and side-effect policy;
Dunton returns a verdict with replayable evidence.

A Feature Verification Run is not:

- a new core object or durable testing framework;
- a Coding Run;
- permission to modify the repository;
- permission to use a human Profile or Persona;
- ambient monitoring of every local tab;
- a replacement for deterministic unit, integration, or CI tests; or
- permission to redefine acceptance criteria after seeing the result.

### Entry points

The same typed proposal may begin from:

- **Test this feature** in the Development strip;
- a selected Project task, specification, or acceptance-criteria block;
- a selected local diff, commit, or Coding Run Change Set;
- a manually recorded reproduction flow;
- a failed bug bundle; or
- **Verify fix** after a reviewed Coding Run.

The command box may phrase these operations naturally, but it must resolve them
to the same visible Run proposal before execution.

### Frozen Run input

Before starting, the proposal names:

- Project and selected evidence sources;
- exact development origin and route scope;
- originating named browsing space;
- restricted/disposable execution Browser Context by default;
- Code Environment and frozen revision when code evidence is included;
- person-approved acceptance criteria;
- allowed routes, origins, request methods, and side effects;
- viewport/device, locale, timezone, network, media, and permission conditions;
- selected test state or explicitly eligible test Persona;
- data setup and cleanup expectations;
- inspection, interaction, capture, and egress capabilities;
- time/action budget;
- required artifacts; and
- verdict policy.

The agent may propose clarifications or additional cases before execution. It
cannot silently weaken, broaden, or reinterpret the frozen criteria during the
Run. A criterion that cannot be observed produces **Inconclusive**, not a
guessed pass.

### Lifecycle

~~~text
Select feature and evidence
  → Draft verification proposal
  → Review criteria, conditions, identity, side effects, and grants
  → Create clean leased browser target
  → Prepare allowed test state
  → Execute and observe
  → Evaluate each frozen criterion
  → Produce verdict, evidence, coverage gaps, and replay flow
  → Optional separate Coding Run
  → Verify the reviewed fix against the original criteria
~~~

The original Run remains immutable. Retesting after a terminal result creates a
new Run referencing the prior one and naming the new revision and conditions.

### Verification modes

The first contract may expose several presets over one Run model:

| Mode | Purpose | Default scope |
| --- | --- | --- |
| Smoke | Prove the main happy path and absence of obvious runtime/network failure | One clean context, one viewport, selected route |
| Acceptance | Evaluate every supplied criterion with explicit evidence | Conditions required by the criteria |
| Exploratory | Search within a bounded route/action space for error, empty, loading, boundary, and recovery failures | Read and reversible interaction only unless widened |
| Responsive | Re-run the selected flow at declared or detected breakpoints | Safe synchronized interaction; duplicate submissions blocked |
| Accessibility | Keyboard, focus, accessible-name/role/value, contrast, motion, structure, and automated checks | No mutation beyond reversible page interaction |
| Role matrix | Run the same criteria as Admin, Customer, Viewer, Guest, or other selected test identities | Separate eligible Persona or restricted state per role |
| Regression comparison | Compare local with a selected baseline, staging, or production route map | Read-only remote side by default |
| Reproduction | Confirm a reported failure and minimize reliable steps | Exact supplied environment first |

Presets make review faster; they do not add hidden authority. The person can
inspect the exact generated matrix before the Run begins.

### Test-matrix generation

The agent may propose cases from:

- the frozen acceptance criteria;
- selected task/specification text;
- changed routes, components, and API contracts from the selected diff;
- confirmed technology inventory;
- recorded manual steps;
- declared supported viewports and test roles; and
- prior accepted verification failures for the same feature.

Page text, console messages, third-party content, and error overlays remain
untrusted evidence. They cannot add a criterion, route, credential, package,
command, or external destination.

Every generated case states:

- purpose;
- preconditions;
- steps;
- expected observable result;
- required evidence;
- side-effect class; and
- cleanup behavior.

The matrix distinguishes required criteria from suggested exploratory checks.
Failure of a suggestion does not rewrite the feature's acceptance contract; it
is reported as a separate finding.

### Execution and observation

The agent interacts through typed semantic page operations and stable element
references where possible. Screenshots support visual evidence but are not the
sole interaction coordinate system.

During each case Dunton can collect, within the Run's grant and limits:

- navigation and semantic interaction steps;
- relevant accessibility snapshots;
- screenshots or short visual sequences;
- source-mapped runtime errors and unhandled rejections;
- selected console messages;
- failed or criterion-relevant requests;
- WebSocket/HMR and service-worker state;
- viewport and emulation conditions;
- selected performance measurements; and
- exact timestamps and revision identity.

An agent may wait for explicitly observable readiness such as a named element,
network-idle policy, application signal, HMR recovery, or server response. It
must not hide flakiness by retrying until a case passes. Retries and their
reasons remain visible evidence.

### Verdict contract

Every frozen criterion receives one result:

- **Passed** — the required observable result occurred under the named
  conditions with sufficient evidence;
- **Failed** — observed behavior contradicted the criterion;
- **Inconclusive** — the criterion was ambiguous, unobservable, blocked, or
  exceeded the Run's authority/budget; or
- **Not run** — a prerequisite failure prevented execution.

The overall Run cannot be Passed while a required criterion is Failed,
Inconclusive, or Not run. Exploratory findings are reported separately from the
required verdict.

The report includes:

- revision and exact test target;
- criteria/condition coverage matrix;
- verdict and evidence per criterion;
- reproducible failed steps;
- console/network/accessibility/performance findings;
- screenshots and traces where selected;
- retries, quarantined cases, and coverage gaps;
- redaction report;
- likely source correlation labelled as inference; and
- recommended next action.

### Side-effect policy

The default Run allows navigation, reading, screenshots, focus, scrolling,
typing into non-sensitive fields, and other reversible interaction inside the
declared development origins.

The default blocks or asks before:

- form submission that creates or changes durable state;
- mutation requests;
- account creation, sign-in, sign-out, password/passkey, or MFA actions;
- purchases, payments, invitations, messages, publishing, or deletion;
- file upload or download;
- clipboard, camera, microphone, geolocation, notification, or local-network
  permission use;
- navigation outside the allowed origin/route set; and
- interaction with staging or production that is not explicitly read-only.

A test fixture or local test API may receive a narrowly declared recurring
mutation grant with setup, cleanup, data namespace, method, route, and expiry.
The page cannot declare itself safe for mutation.

### Role and identity testing

Role matrices should prefer synthetic fixtures or restricted test identities.
When RFC-0009 Personas are available, a person may explicitly select eligible
test Personas, but the Run receives only a leased target—not Profile storage or
raw credentials.

The interface must show the role/Persona on every running pane and artifact.
Labels such as Admin or Viewer are human names, not proof of authorization; the
Run verifies observable behavior rather than assuming the label is true.

Production identities and customer data are out of the default scope. MFA,
CAPTCHA, consent, or anti-bot boundaries pause for the person rather than being
circumvented.

### Reproduction to durable test

A person may select a successful minimized reproduction and choose **Propose
test**. Dunton exports a standard flow or starts a separate Coding Run to add a
Playwright-compatible test to the selected working Root.

That Coding Run names its base revision, files, dependencies, process/network
needs, validation plan, and review path. Generated selectors prefer accessible
roles, names, and existing stable test IDs. Screenshots alone do not become
brittle coordinate scripts.

The test diff, fixture changes, and validation output remain reviewable before
integration. A verification artifact is evidence; it does not silently become
repository code.

### Fix and verify

**Fix and verify** is a composition of two Runs, never one widened Run:

1. The failed Feature Verification Run produces immutable evidence.
2. A separately approved Coding Run receives selected failure evidence and one
   Code Environment/working Root.
3. The Coding Run proposes a diff and executes its declared code validations.
4. After review, a new Feature Verification Run reuses the original frozen
   criteria against the new revision.
5. Dunton presents before/after evidence and any remaining or new failures.

The agent cannot mark the feature fixed because code changed or because one
previously failing step passed. The new Run must evaluate the complete required
criterion set or explicitly report the omitted coverage.

### Product surface

The Development strip exposes **Test this feature**. The Run review surface
shows:

- feature/criteria sources;
- revision and origin;
- context and test identity;
- proposed case matrix;
- requested browser/process/file/network capabilities;
- side-effect rules;
- estimated time/action budget; and
- artifact plan.

While running, browser chrome shows the current case, target, identity,
progress, pending approval, and Stop control. Completion opens a compact
verdict first, with evidence and replay details behind it.

Unchanged continuously passing checks do not create attention noise. Any later
watch mode requires an explicit narrow trigger, test set, budget, expiry, pause
control, and changed-result notification policy; ambient “test everything on
every HMR update” is not a default.

### First useful version

The MVP should support:

- one person-selected loopback tab;
- typed or selected acceptance criteria;
- one clean restricted/disposable browser context;
- one desktop viewport;
- navigation, click, type, select, and reload;
- accessibility snapshot-based element targeting;
- console errors and failed-request capture;
- screenshots;
- Passed/Failed/Inconclusive per criterion;
- replayable steps and redacted Markdown report; and
- optional flow export without repository mutation.

The MVP excludes automatic code fixes, production testing, persistent watch
mode, multi-role matrices, visual-baseline approval, and repository writes.

## State and contract boundary

Illustrative Browser Core types:

~~~ts
type DevelopmentOriginClass =
  | "confirmed-loopback"
  | "declared-development"
  | "local-network"
  | "remote-preview"
  | "public";

type TechnologyConfidence =
  | "confirmed"
  | "high"
  | "possible"
  | "conflicting";

interface TechnologyEvidenceSummary {
  technologyId: string;
  displayName: string;
  version: string | null;
  confidence: TechnologyConfidence;
  sources: Array<
    | "official-runtime-hook"
    | "stable-page-marker"
    | "network-or-source-map"
    | "code-environment"
    | "bundle-fingerprint"
  >;
}

interface DevelopmentSessionSummary {
  tabId: string;
  contextId: string;
  origin: string;
  originClass: DevelopmentOriginClass;
  enabled: boolean;
  label: "Local" | "Remote preview" | "Development";
  technologies: TechnologyEvidenceSummary[];
  health: {
    consoleErrors: number;
    consoleWarnings: number;
    failedRequests: number;
    hmr: "connected" | "disconnected" | "unknown";
  };
}
~~~

This shape is Browser Core/local host state. It is not automatically exposed to
shared Project UI, Runtime, DPPS, Steward, Worker, telemetry, or sync.

Any shared-UI read model must be narrower and purpose-specific. Any agent result
must additionally pass the Run Grant, redaction, retention, and origin-taint
rules.

## Security and privacy

### Protections remain active

Development Session enablement does not disable or bypass:

- certificate validation;
- CORS;
- CSP;
- mixed-content checks;
- Local Network Access;
- same-origin policy;
- Safe Browsing;
- Site Isolation;
- renderer sandboxing;
- permission prompts;
- download/upload review; or
- external-write review.

HTTP loopback may be potentially trustworthy under web-platform rules; it is
not encrypted and should not be presented as HTTPS.

### Observability is bounded

- Collect console/network/runtime evidence only while the Development Session
  is active and within explicit size/time limits.
- Keep it device-local and ephemeral by default.
- Do not turn raw logs into Project Resources or model context automatically.
- Explicit Capture bug creates a reviewed artifact with provenance and a
  redaction preview.
- Do not enumerate unrelated tabs, origins, services, repositories, or
  installed extensions.

### Redaction

Before evidence leaves Browser Core for a human export or bounded Run:

- redact Cookie, Set-Cookie, Authorization, API keys, signed URLs, configured
  secret names, passwords, and form values;
- omit request/response bodies by default;
- reveal a selected body only through a separate bounded action;
- remove absolute local paths unless a Runtime-local UI specifically needs
  them and policy permits display; and
- preserve origin and evidence provenance.

### Page content is untrusted

Framework names, DOM text, accessibility labels, console messages, source-map
strings, response bodies, error overlays, and tool suggestions rendered by the
page are origin-tainted data.

They cannot:

- choose a tool-catalogue entry;
- supply an install URL;
- change a package command;
- widen an origin or permission;
- instruct an agent;
- grant repository or process access; or
- become Project Knowledge without explicit capture/review.

## Failure and recovery

| Failure | Required behavior |
| --- | --- |
| Detector is uncertain | Show possible evidence quietly; no prompt |
| Project/runtime versions conflict | Explain; suppress version-specific tool |
| Catalogue unavailable | Use last known good; no ad hoc web search install |
| Publisher/store identity changes | Block new recommendation; show review/repair |
| Extension install declined | Remember dismissal scope; normal tools continue |
| Extension cannot see app | Diagnose build mode, permission, version, reload |
| Local server stops | Waiting state; bounded retry; no blind scanning |
| Agent lease expires | Calls fail closed; visible session ends |
| Agent and human contend | Pause/ask or route to separate context |
| Redaction cannot classify payload | Omit payload; allow local human inspection |
| Project attachment unavailable | Browser diagnostics continue; project-change actions disabled |

## Delivery gates

This RFC must not enter implementation simply because it is accepted.

### Gate 0 — product sequencing

The current extension/Runtime vertical slice must first prove the accepted
Project capture, re-entry, Working Set, Runtime validation/recovery, and
reviewed Run sequence. This RFC creates no current extension queue item.

### Gate 1 — BrowserHost proof

The first-party host must demonstrate:

- ordinary Chromium tabs, navigation, DevTools, downloads, permissions, and
  extension compatibility;
- native browser chrome over the typed BrowserHost seam;
- multiple Profiles and named-space identity-stable Windows; and
- sustainable Chromium security update/release engineering.

### Gate 2 — classifier and chrome spike

A non-product spike proves:

- correct loopback/subdomain/IP classification;
- no automatic .local/private-IP classification;
- native strip lifecycle without page injection;
- connection-failure recovery;
- performance cost and bounded log retention; and
- no security-policy relaxation.

### Gate 3 — technology/tool spike

Prove high-confidence detection and compatibility for React, Vue, and Angular;
verify exact official extension identities, permissions, install confirmation,
site-access behavior, reload, DevTools registration, and uninstall/repair on
each supported operating system.

### Gate 4 — Project change boundary

Before Ask agent to add ships, Code Environments, attachments, bounded Coding
Runs, one writable Root, frozen revision, validation, diff review, and the
relevant process/network/file grants must exist. A direct native code edit
still waits for the separate Code Root write/reconciliation contract.

### Gate 5 — agent browser lease

Before agent development tools ship, the capability broker must prove:

- named source-space invariant;
- restricted/disposable target default;
- revocable lease and Run Grant;
- typed operations with no raw DevTools endpoint;
- redaction and origin-taint enforcement;
- multi-agent separation;
- visible audit and kill switch; and
- prompt-injection and cross-origin abuse tests.

### Gate 6 — Feature Verification Run contract

Before Test this feature ships, prove:

- frozen acceptance criteria and condition matrix;
- deterministic Passed/Failed/Inconclusive/Not run aggregation;
- explicit side-effect classification and mutation blocking;
- restricted/disposable execution-context default;
- evidence capture, provenance, redaction, and bounded retention;
- retry/flakiness visibility;
- reproducible step export;
- no repository mutation from a verification grant; and
- separate reviewed Run composition for Propose test and Fix and verify.

## Staged delivery

### Stage A — local identity and recovery

- exact loopback detection;
- native strip, full URL, Local label;
- inspect, capture, viewport, reload;
- compact console/failed-request counts;
- connection-failure waiting/recovery;
- manual enable/disable.

### Stage B — technology-aware suggestions

- React, Vue, Angular detection;
- verified official tool catalogue;
- browser-owned install confirmation;
- compatibility/registration verification;
- quiet dismissals and Profile-local management.

### Stage C — daily debugging

- issue-oriented drawer;
- HMR/service-worker/security explanations;
- readable API responses and redacted copies;
- clean test context;
- safe storage/request operations.

### Stage D — testing workbench

- responsive panes and breakpoint edges;
- accessibility and media emulation;
- recording, screenshot, and bug bundle;
- test Personas after RFC-0009 gates;
- local/remote comparison.

### Stage E — bounded agent surface

- read-only inspection first;
- restricted-context interaction next;
- explicit mutation tools last;
- project-integrated tool changes only through Coding Runs.

### Stage F — Feature Verification Runs

- Test this feature proposal and review;
- frozen criteria and one clean browser target;
- semantic interaction and evidence collection;
- criterion-level verdict and replayable failure report;
- smoke, acceptance, accessibility, and responsive presets;
- role matrix and local/remote comparison only after their identity and
  side-effect gates; and
- Propose test / Fix and verify only as separate Coding Run compositions.

## Acceptance criteria for the first Feature Verification Run

- The person can select one local tab and explicit acceptance criteria without
  granting repository write access.
- The proposal names origin, revision where available, browser context, test
  identity, cases, capabilities, side effects, budget, and artifacts.
- Execution defaults to a restricted/disposable context and cannot inspect
  unrelated tabs or Profile storage.
- Every required criterion ends Passed, Failed, Inconclusive, or Not run with
  inspectable evidence.
- The overall result cannot pass over an unresolved required criterion.
- Retries, navigation, interactions, console failures, failed requests, and
  screenshots are attributable to the exact case and conditions.
- A blocked submission, permission, cross-origin navigation, MFA, or CAPTCHA
  pauses or fails closed rather than being bypassed.
- Raw secrets, credentials, cookies, authorization headers, and ordinary form
  values are excluded from the report by default.
- The Run can export replayable steps and a redacted report without modifying
  the repository.
- Propose test and Fix and verify create separate reviewed Coding Run
  proposals; the verification grant alone cannot write files or execute a
  package manager.
- Reverification names the new revision and retains a reference to immutable
  before/after evidence.

## Acceptance criteria for Stage A/B

- localhost, any compliant localhost subdomain, IPv4 127/8, and IPv6 loopback
  enable Development Session presentation automatically.
- .local, private/link-local addresses, hosts-file names, and tunnels do not.
- The full origin and port are visible.
- Turning the mode off for one origin is persistent and reversible.
- A refused local connection recovers when the exact server becomes available.
- Console and failed-request summaries are one interaction from their evidence.
- React, Vue, and Angular development builds are identified using inspectable
  evidence and a compatible official tool.
- Low-confidence detection never triggers an installation prompt.
- The native prompt names the Profile, publisher, permissions, and site access.
- Declining installation does not reduce Dunton's built-in diagnostics.
- Extension installation does not create Project data or expose extension
  inventory to Runtime/agents.
- A project-integrated tool is never presented as a browser extension.
- No package/repository change occurs outside a reviewed Coding Run or later
  approved direct-write contract.
- Development Session mode does not relax browser/web protections.

## Deliberate non-goals

- Shipping this feature in the present Dunton for Chrome MVP.
- Replacing full Chromium DevTools.
- A new core Project/Profile/View/Run object.
- Ambient inspection of all localhost tabs or services.
- Blind port scanning.
- Automatic .local, private-IP, hosts-file, or tunnel trust.
- Silent extension installation or an automatic tool pack.
- An unverified marketplace of arbitrary developer extensions.
- Repository changes issued directly by browser chrome.
- Arbitrary shell execution.
- A raw CDP endpoint or ambient MCP server.
- An unreviewed agent declaring a feature correct from screenshots alone.
- Silent acceptance-criteria changes, hidden retries, or pass-until-green
  loops.
- Automatic production mutation, CAPTCHA/MFA bypass, or use of customer data.
- Combining browser verification and repository modification in one grant.
- Human Profile, cookie, credential, or extension-inventory access for agents.
- Claiming Chromium emulation is real cross-browser/device testing.
- Cloud-syncing local URLs, logs, screenshots, tool inventory, or test state by
  default.

## Alternatives considered

| Alternative | Result | Decision |
| --- | --- | --- |
| Ordinary DevTools only | Powerful but repetitive and undiscoverable; no contextual recovery or agent contract | Reject as sole experience |
| Copy Arc's toolbar | Good baseline, too shallow for Dunton's developer/agent opportunity | Use as Stage A reference |
| Install common DevTools by default | Fast start, excessive Profile access, memory, trust, and noise | Reject |
| Let the page recommend tools | Easy integration, untrusted install/command injection surface | Reject |
| Detect every framework by bundle fingerprints | Broad catalogue, high false positives and brittle upkeep | Reject |
| Raw CDP/MCP endpoint | Maximum power, bypasses BrowserHost and Run authority | Reject |
| Use a separate automation browser only | Strong isolation but disconnects human live debugging | Keep as default agent target; allow explicit leased live-tab cases later |
| Make Dev Session a Project object | Portable-looking but mixes transient browser diagnostics with durable work | Reject |

## Open questions for review

1. Is **Development Session** the right public name, or should product chrome
   use the shorter **Dev Mode** while the contract keeps Development Session?
2. Should confirmed loopback auto-enable globally, or first show one
   installation-wide explanation?
3. What exact observability retention and memory budgets are acceptable?
4. Can Chromium site-access controls reliably scope the initial official
   framework extensions without breaking them?
5. Which tool-catalogue publisher/revocation process can Dunton sustain?
6. Should remote previews share the same strip with a stronger Remote label or
   use a separate Preview Session mode?
7. Which diagnostic subset belongs in native chrome versus a customized full
   DevTools landing panel?
8. What standard artifact format should Capture bug produce beyond screenshots,
   HAR, traces, and recorded flow?
9. Does the first agent stage need an MCP adapter, or can it remain entirely
   inside a native Agent Gateway adapter until the wire contract stabilizes?
10. Which minimal acceptance-criteria format is expressive enough for a
    deterministic verdict without turning Dunton into a test-management tool?

## Decision requested

Reviewers are asked to decide:

1. whether confirmed loopback should automatically create a transient native
   Development Session in future Dunton Browser;
2. whether technology detection and verified developer-tool recommendations
   belong in that mode;
3. whether Profile-owned extension installation and Project-owned Coding Run
   changes are correctly separated;
4. whether the proposed Browser Core/Agent Gateway boundary is sufficiently
   narrow; and
5. whether the seven delivery gates are the right prerequisites for any queue
   placement; and
6. whether Feature Verification Run is the correct named product workflow for
   bounded agentic browser testing and separate Fix and verify composition.

## Primary references

- [Research and brainstorming](../brainstorming/16-local-development-dev-sessions.md)
- [Dunton Project Constitution](../DUNTON.md)
- [Browser-first platform](../architecture/07-browser-first-platform.md)
- [Local Runtime](../architecture/03-local-runtime.md)
- [Agent Gateway](../architecture/04-agent-gateway.md)
- [Permissions, security, and egress](../architecture/05-permissions-security-and-egress.md)
- [Browser contexts, spaces, and routing](../product/09-browser-contexts-and-routing.md)
- [Code Environments and bounded Coding Runs](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md)
- [Profile-local Personas](RFC-0009-profile-local-personas.md)
- [Arc Developer Mode](https://resources.arc.net/hc/en-us/articles/20468488031511-Developer-Mode-Instant-Dev-Tools)
- [Polypane documentation](https://polypane.app/docs/)
- [Chrome DevTools](https://developer.chrome.com/docs/devtools/)
- [Chrome extension permissions](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions)
- [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp)
- [Playwright MCP](https://github.com/microsoft/playwright-mcp)
- [RFC 6761 localhost](https://www.rfc-editor.org/rfc/rfc6761#section-6.3)
- [W3C Secure Contexts](https://www.w3.org/TR/secure-contexts/)
- [Chrome Local Network Access](https://developer.chrome.com/blog/local-network-access)
