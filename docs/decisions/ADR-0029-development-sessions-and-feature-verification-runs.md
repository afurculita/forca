# ADR-0029: Development Sessions and Feature Verification Runs — classified origins, typed browser capabilities, frozen criteria

- **Status:** Accepted, later-stage
- **Date:** 2026-08-20
- **Source:** [RFC-0011](../rfcs/RFC-0011-local-development-sessions-and-developer-tools.md)
  and the [local development brainstorm](../brainstorming/16-local-development-dev-sessions.md)

## Context

Dunton's first audience includes people who build for the web. Their loop
crosses browser, repository, dev server, test identities, screenshots, logs,
and coding agents — and the browser sits in the middle of it, already owning
the rendered result, DevTools, navigation, and web identity. Arc showed that
the smallest version of this is genuinely useful: localhost automatically
reveals the full URL and developer actions. Polypane showed the deeper version.
Chrome DevTools MCP and Playwright MCP showed that agents want structured
browser capabilities.

The failure mode is not building too little. It is that "developer mode"
historically means *ambient elevated authority* — a raw DevTools endpoint, a
standing MCP server, a shell, a filesystem grant. Any of those would collapse
distinctions this project spent twenty-seven decisions establishing: Profile
isolates, spaces organise, Code Environment is intent rather than authority,
Browser Core owns browser authority, and every consequential action is
attributable.

There is a second, subtler failure. Asking an agent to "browse around until it
looks right" produces an unfalsifiable claim. If Dunton is going to let an
agent drive a browser at all, the output has to be a verdict against criteria
that were fixed *before* the agent saw the result.

## Decision

### A Development Session is transient presentation state, not a fifth object

A **Development Session** is browser-local presentation and observability state
attached to a live tab. It is explicitly **not** a Profile, Project, View, Run,
named browsing space, Browser Context, Code Environment, attachment, portable
record, extension installation, durable log, or evidence that a page is safe.

The View remains the spatial owner of the tab. Browser Core remains the
authority for context, origin, navigation, permissions, and lifecycle.
[ADR-0004](ADR-0004-profile-project-view-run.md)'s four objects are unchanged.

**Naming is settled here:** the contract term is *Development Session*. Product
chrome shows the origin-class label — `Local`, `Remote preview`, or
`Development` — rather than a mode name. Dunton ships no surface called
"Dev Mode"; where earlier documents used that phrase informally they mean this
ADR's gate.

### Browser Core classifies the origin structurally, and only loopback is automatic

| Class | Examples | Default |
| --- | --- | --- |
| `confirmed-loopback` | `localhost` and subdomains, IPv4 127/8, IPv6 loopback | Enable automatically |
| `declared-development` | `my-app.test`, hosts-file names, `host.docker.internal` | Explicit person action only |
| `local-network` | `.local` names, RFC 1918, link-local, unique-local | Never automatic |
| `remote-preview` | staging, preview deployments, tunnels | Explicit enable; labelled `Remote preview` |
| `public` | ordinary public origin | Normal browsing; manual enable available |

Classification is performed by Browser Core — never a renderer, page, or model.
Ports are part of an origin: a declaration for one port authorises nothing else
on the host. A hostname containing "local" is insufficient; a public hostname
resolving to loopback once is insufficient; `.local` is multicast-DNS space that
may be a printer or a router; private IP space is not development intent.

Origin-to-space routing rules and Development Session enablement stay separate
decisions, and neither silently creates the other. A remote preview stays
visibly remote even when linked to a Project.

**First confirmed-loopback navigation shows one installation-wide explanation**
before automatic enablement becomes silent. Automatic thereafter.

### Development mode adds tools, not trust

CORS, CSP, certificate validation, Local Network Access, mixed-content checks,
Safe Browsing, sandboxing, and Site Isolation all remain in force. No
Development Session relaxes a security policy, and no page may declare itself a
development origin or declare itself safe for mutation.

Observability is bounded by construction: a session-scoped ring buffer for
console and network health, cleared when the tab navigates away or closes,
never promoted to a durable log. The native strip carries counts only — console
errors, console warnings, failed requests, and HMR state. Anything deeper opens
ordinary DevTools.

### Technology detection is diagnostic, and recommendations come from a pinned catalogue

A **technology inventory** is transient, local, and confidence-scored
(`confirmed`, `high`, `possible`, `conflicting`) over official runtime hooks,
stable page markers, network or source-map evidence, Code Environment evidence,
and bundle fingerprints. It is diagnostic browser state — never Project
Knowledge, model context, telemetry, a lockfile replacement, or authority to
install or execute anything.

A **developer-tool recommendation** is a Browser Core result computed from that
inventory, a pinned reviewed catalogue entry, the Profile's local installation
state, and the current build mode. It is never an instruction discovered in
page content.

The tool catalogue follows the same provenance discipline
[ADR-0026](ADR-0026-browser-local-direct-search-bangs.md) set for the bang
catalogue and [ADR-0028](ADR-0028-platform-navigation-adapters.md) set for
adapter descriptors: a pinned, checksummed, versioned, attributed browser
artefact riding the release train, with last-known-good retention on failed
update and an explicit revocation path. It is not a live feed.

### Profile owns extension installs; Project owns code changes

Extension installation is Profile-local browser state behind one
browser-owned human confirmation. A Project space cannot own or isolate a
developer extension.

Repository-integrated tooling is a different authority entirely: it requires a
Code Environment, an attachment, and a bounded reviewed Coding Run under
[ADR-0023](ADR-0023-code-environments-and-bounded-coding-runs.md). A direct
native code edit additionally waits for the Code Root write and reconciliation
contract in
[ADR-0022](ADR-0022-open-project-vaults-and-external-edit-reconciliation.md).

This separation is ratified as correct: a browser affordance never becomes a
repository write.

### Agent access is typed, leased, and default-deny on mutation

Agents reach Development Session functionality only through the Agent Gateway
hierarchy ([ADR-0008](ADR-0008-integrate-agent-harnesses.md)). Every call names
its originating named browsing space, exact leased target, immutable Browser
Context, Project and Code Environment where relevant, bounded Run Grant,
allowed origin set, capability and effect, expiry, and audit identity.

No call ever returns a raw CDP WebSocket URL, Profile directory, cookie jar,
credential, extension inventory, or unrestricted evaluate handle.

| Tier | Examples | Default |
| --- | --- | --- |
| Read | session summary, technology read, accessibility snapshot, console/network read, screenshot, quality run, failure packet, performance trace | Granted with the Run Grant |
| Interaction | navigation open, click, type, select, reload, viewport/emulation set, flow record/replay | Separately granted |
| Mutating | storage clear, page evaluate, DOM/CSS override, network override, mutating request replay, tool install request | **Disabled unless named explicitly** |

`development.tool.install_request` may only open the ordinary human
confirmation; it cannot complete an install or a repository change. Arbitrary
shell execution is not a browser capability and remains a distinct
Runtime/Code Environment grant.

Browser chrome always shows agent connection, Run and executor identity, source
space and target, capability level, elapsed time and expiry, current action,
and a revoke control. Multiple agents get separate restricted or disposable
contexts by default; shared live-tab access requires explicit routing and
visible contention state.

**The first agent stage ships as a native Agent Gateway adapter, not MCP.** A
wire-carried adapter waits for `dunton.normalized-run/1` to freeze under
[ADR-0031](ADR-0031-dunton-protocol-architecture.md); exposing these
capabilities over an unstable wire would fix a contract before it is
understood.

### A Feature Verification Run decides frozen criteria, and cannot move them

A **Feature Verification Run** is an ordinary bounded Run whose purpose is to
decide whether a selected feature satisfies explicit acceptance criteria under
named conditions. It is the primary agentic workflow built on the Development
Session, and it is the answer to "browse around until it looks right."

It is not a new core object, a durable testing framework, a Coding Run,
permission to modify a repository, permission to use a human Profile or
Persona, ambient monitoring, a replacement for unit/integration/CI tests, or
permission to redefine criteria after seeing the result.

The Run input is **frozen before execution** — Project and evidence sources,
exact development origin and route scope, originating space, restricted or
disposable execution context by default, Code Environment and frozen revision,
person-approved acceptance criteria, allowed routes/origins/methods/side
effects, viewport and environment conditions, test state or eligible test
Persona, data setup and cleanup, capabilities, budget, required artifacts, and
verdict policy.

The agent may propose clarifications *before* execution. It cannot weaken,
broaden, or reinterpret criteria during the Run.

**Verdict aggregation is deterministic.** Each criterion is `Passed`, `Failed`,
`Inconclusive`, or `Not run`. A criterion that cannot be observed is
`Inconclusive` — never a guessed pass. **The Run cannot be `Passed` while any
required criterion is `Failed`, `Inconclusive`, or `Not run`.** Exploratory
findings are reported separately from the required verdict, and source
correlation is labelled as inference.

The original Run is immutable. Retesting after a terminal result creates a new
Run referencing the prior one and naming the new revision and conditions.
**Fix and verify** is a separate reviewed Coding Run composed with a fresh
verification against the original criteria — never one blended Run.

### Side effects are default-blocked

The default Run permits navigation, reading, screenshots, focus, scrolling,
typing into non-sensitive fields, and reversible interaction inside declared
development origins.

It blocks or asks before durable-state form submission, mutation requests,
account/sign-in/credential/MFA actions, purchases, payments, invitations,
messages, publishing, deletion, file upload or download, clipboard, camera,
microphone, geolocation, notification, or local-network permission use,
navigation outside the allowed set, and any non-read-only staging or production
interaction.

A test fixture or local test API may hold a narrowly declared recurring
mutation grant naming setup, cleanup, data namespace, method, route, and
expiry. The page never declares itself eligible.

### Browser Core state is not shared-UI state

The `DevelopmentSessionSummary` shape — tab, context, origin, origin class,
enablement, label, technologies, health — is Browser Core local host state. It
is **not** automatically exposed to shared Project UI, Runtime, DPPS, Steward,
Worker, telemetry, or sync. Any shared-UI read model must be narrower and
purpose-specific, and any agent result must additionally pass Run Grant,
redaction, retention, and origin-taint rules.

### RFC-0011 decision dispositions

| # | Decision requested | Disposition |
| --- | --- | --- |
| 1 | Should confirmed loopback auto-create a native Development Session? | **Yes**, for `confirmed-loopback` only, after one installation-wide first-run explanation. |
| 2 | Do technology detection and verified tool recommendations belong there? | **Yes**, bounded — local, confidence-scored, diagnostic, with no execution or install authority. |
| 3 | Are Profile-owned extension installs and Project-owned Coding Run changes correctly separated? | **Yes.** Ratified as the correct boundary; a browser affordance never becomes a repository write. |
| 4 | Is the Browser Core / Agent Gateway boundary narrow enough? | **Yes, with the mutation tier default-denied** and no raw CDP handle, Profile directory, cookie jar, or credential ever returned. |
| 5 | Are the seven delivery gates the right prerequisites? | **Yes.** Gates 0–6 are binding preconditions for any queue placement; none may be waived by acceptance of this ADR. |
| 6 | Is Feature Verification Run the correct named workflow? | **Yes**, including the separate `Fix and verify` composition. |

### RFC-0011 open-question dispositions

| # | Question | Disposition |
| --- | --- | --- |
| 1 | `Development Session` or `Dev Mode` in chrome? | Contract term is **Development Session**; chrome shows the origin-class label. No surface is named "Dev Mode". |
| 2 | Auto-enable globally, or explain first? | One installation-wide explanation on first confirmed loopback, automatic thereafter. |
| 3 | Observability retention and memory budgets? | Shape fixed here — session-scoped ring buffer, cleared on navigate-away or close, never durable. Exact budgets are Gate 2 measurements. |
| 4 | Can Chromium site-access controls scope framework extensions safely? | **Open — requires the Gate 3 spike.** Carried to the charter's research queue; no encoded assumption. |
| 5 | Which tool-catalogue publisher/revocation process is sustainable? | The pinned, checksummed, versioned, release-train artefact discipline of ADR-0026/ADR-0028, plus an explicit revocation list. |
| 6 | Remote previews — same strip or separate mode? | Same strip, `Remote preview` label, never automatic. |
| 7 | Which diagnostics are native versus full DevTools? | Native strip carries counts only; anything deeper opens ordinary DevTools. Panel scope is charter work. |
| 8 | What artifact format should `Capture bug` produce? | **Open — Gate 6.** Must be replayable and redacted; format is charter work. |
| 9 | Does the first agent stage need MCP? | **No.** Native Agent Gateway adapter until `dunton.normalized-run/1` freezes under ADR-0031. |
| 10 | Which acceptance-criteria format is minimal but deterministic? | **Open — Gate 6.** Must yield a deterministic verdict without turning Dunton into a test-management tool. |

## Consequences

- This is an accepted later-stage model. It creates **no current extension
  queue item**, requests no new extension permission, and changes no DPPS
  schema, Profile schema, Browser Context model, Code Environment schema,
  Agent Gateway authority, or Runtime API.
- All seven delivery gates carry into the feature charter as its gate sequence.
  Gate 0 (the extension/Runtime vertical slice proving capture, re-entry,
  Working Set, Runtime validation, and reviewed Runs) and Gate 1 (the
  BrowserHost proof) precede everything else.
- Staged delivery A→F — local identity and recovery, technology-aware
  suggestions, daily debugging, testing workbench, bounded agent surface,
  Feature Verification Runs — is the charter's staging, and no stage may be
  reordered ahead of its gate.
- Three questions are carried as live research rather than closed by default:
  Chromium site-access scoping for framework extensions (Q4/Gate 3), the bug
  artifact format (Q8/Gate 6), and the acceptance-criteria format (Q10/Gate 6).
- ADR-0023's Code Environments gain a consumer: a Feature Verification Run may
  name a frozen revision as evidence without acquiring write authority over it.
- The falsifier stands: if typed browser capabilities cannot be delivered
  without a raw DevTools endpoint, an ambient MCP server, or a standing
  filesystem grant, Dunton does not ship the agent surface.

## What this does not change

- [ADR-0004](ADR-0004-profile-project-view-run.md): four core objects. A
  Development Session is transient View-attached presentation state.
- [ADR-0007](ADR-0007-native-runtime-and-capability-broker.md): the capability
  broker remains the gate; browser capabilities do not become process grants.
- [ADR-0008](ADR-0008-integrate-agent-harnesses.md): the Agent Gateway
  hierarchy is unchanged, and the VS Code / Agent Host Protocol adapter stays
  parked on its own bounded research and stability gate.
- [ADR-0010](ADR-0010-browser-core-and-shared-ui.md): shared UI never receives
  raw Chromium objects; Browser Core state is not shared-UI state.
- [ADR-0012](ADR-0012-profile-bound-browser-contexts-and-routing.md): named
  spaces, Window containment, and RoutePlan are untouched; enabling a
  Development Session is never a routing decision.
- [ADR-0022](ADR-0022-open-project-vaults-and-external-edit-reconciliation.md)
  and [ADR-0023](ADR-0023-code-environments-and-bounded-coding-runs.md):
  repository writes keep their own attachment, revision, validation, diff
  review, and reconciliation contracts.
- [ADR-0026](ADR-0026-browser-local-direct-search-bangs.md): loopback
  development targets are governed here, not by a bang HTTPS exception.
- DPPS v0.1, the delivery queue, and the Dunton for Chrome MVP permission
  posture.
