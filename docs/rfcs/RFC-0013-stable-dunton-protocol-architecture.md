---
title: Stable Dunton Protocol Architecture
type: rfc
surface: platform
status: proposed
date: 2026-08-20
review: open
series: RFC-0013
---

# RFC-0013: Stable Dunton Protocol Architecture

## Disposition

**Proposed for review.** This RFC defines a transport-independent protocol
architecture and compatibility target that should separate Dunton's product
model from Helium, OpenCode, individual UI implementations, and later cloud
services. It is a platform-foundation proposal, not a frozen wire schema, an
implementation commitment, or a change to the current feature queue.

This RFC does not:

- retroactively declare the current `packages/protocol` version `1` stable;
- stabilize DPPS v0.1 or turn Dunton into a fully event-sourced product;
- collapse the existing BrowserHost, Normalized Run Protocol, DPPS, and
  Runtime IPC seams into one umbrella version;
- approve a Helium distribution before its existing product and release gates;
- approve browser automation, human-Profile access, remote execution, or a
  team control plane;
- make OpenCode, OpenWork, Electron, SSE, Protobuf, or one programming
  language canonical Project state; or
- amend accepted product truth on its own.

Acceptance requires a new ADR plus reviewed amendments to the owning
[System overview](../architecture/00-system-overview.md),
[domain model](../architecture/01-domain-model.md),
[Local Runtime](../architecture/03-local-runtime.md),
[Agent Gateway](../architecture/04-agent-gateway.md),
[permissions/security/egress](../architecture/05-permissions-security-and-egress.md),
[Events, sync, and branching](../architecture/06-events-sync-and-branching.md),
and [browser-first platform](../architecture/07-browser-first-platform.md)
contracts. It also requires a versioned specification, fixtures, generated or
validated bindings, and conformance tests before any compatibility promise is
made. Portable-format changes additionally require DPPS schema, example,
validator, changelog, and migration work. The compatibility promise begins
only after those freeze gates pass and a separately reviewed version is
released.

The implementation evidence that motivated this proposal is preserved in
[OpenWork Inside a Browser](../research/openwork-deep-dive/report.html). The
browser-upstream decision remains
[ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md).

## Executive proposal

Establish one non-negotiable boundary:

> **Dunton Protocol is the product contract. Helium, OpenCode, the UI, and
> future cloud services are replaceable implementations behind it.**

The proposal is an architecture of related, versioned protocol ports—not one
large endpoint and not one vendor's event vocabulary:

1. **Client-project port** — Dunton surfaces query canonical state, issue typed
   commands, and subscribe to resumable Dunton events.
2. **Project-runtime port** — the Project Service asks the trusted native
   Runtime to persist/supervise privileged work through one attributable,
   recoverable commit boundary.
3. **BrowserHost port** — shared UI requests person-directed browser state and
   commands without gaining agent authority or raw browser objects.
4. **Normalized Run port** — the Agent Gateway starts and observes a replaceable
   executor such as OpenCode without leaking its session or SDK types.
5. **Browser capability port** — the Runtime and Browser Core cooperate on
   exact, revocable browser authority without exposing Chromium objects or
   DevTools.
6. **Sync/control-plane port** — later replicates only policy-permitted Dunton
   records and capabilities; it never treats a provider session as canonical.

Project Service owns Project schemas, domain semantics, and canonical Project
read models. The trusted native Runtime owns physical portable storage,
privileged execution, Runtime-owned Thread/Run/Grant/receipt records, live Run
journaling, policy enforcement, recovery, and adapter correlation. Together
they present one logical local authority; they may be modules in one process or
separate components behind authenticated IPC, but never two competing sources
of truth. Browser Core independently owns browser identity, navigation,
targets, and effects. Streams make clients timely; snapshots and durable
records make them correct. An executor event is input to an adapter, not a
Dunton event until it has been normalized, redacted, validated, and recorded.

## Why this is needed now

Dunton has already selected:

- a Helium-derived Chromium browser substrate;
- a shared native Runtime and capability broker;
- a separated Browser Core and shared Project UI;
- a provider-neutral Agent Gateway; and
- Project, Run, review, provenance, and portability as product truth.

Those decisions establish the right components but do not yet define a
complete stability, replay, version-negotiation, and adapter-conformance
contract between them. The current code has a small JSON Native Messaging
protocol and drafted BrowserHost types. They prove a useful seam; they are not
yet a product-wide compatibility architecture.

Without this RFC, Dunton risks allowing whichever executor ships first to
define:

- what a Run is;
- which events the UI understands;
- how recovery works;
- how permission requests are represented;
- whether retries repeat side effects;
- how browser targets are named; and
- which state becomes portable or synchronized.

That would make OpenCode sessions, Chromium handles, or one UI cache an
accidental source of truth. It would also make a future executor replacement
or a second client a migration rather than an adapter.

## Evidence from OpenWork and OpenCode

OpenWork provides a valuable implementation reference while also showing why
Dunton needs its own contract.

At the reviewed 2026-08-20 source snapshot:

1. OpenWork's desktop distribution uses Electron, but the same React client
   can run in a normal browser against `openwork-server`. Electron is therefore
   a shell, not the essential product protocol.
2. The desktop main process loads an OpenWork Server, which starts a private,
   version-pinned `opencode serve` child on loopback with generated
   credentials.
3. The UI creates an official OpenCode SDK client against a workspace-mounted
   OpenWork proxy.
4. The UI subscribes to OpenCode SSE events, batches hot updates, and updates
   session, message, todo, question, and permission projections.
5. OpenWork retries stale/broken subscriptions and repairs the live projection
   from durable session snapshots after reconnect, completion, or failure
   because a live stream may omit the final persisted state.
6. Its Electron browser panel creates a visible target and exposes a CDP URL
   and target id to its automation bridge/caller.

The reusable pattern is:

```text
product UI
  → product-owned server/gateway
    → private version-pinned executor
      → structured commands plus live events
```

The parts Dunton should change are equally important:

- the Runtime, rather than the UI, should consume the executor stream;
- Dunton snapshots and events, rather than executor sessions, should drive
  every client;
- Helium already owns the real browser, so Dunton should broker semantic
  browser operations instead of exposing a debugging port; and
- Project, Thread, Run, Artifact, Change Set, Grant, Lease, and Receipt should
  remain stable even when the executor or browser implementation changes.

## Governing invariants

1. **Project truth is provider-neutral.** Provider projects, conversations,
   executor sessions, and remote workers are Bindings, projections, or adapter
   metadata.
2. **Run is Dunton's execution boundary.** An executor session cannot create,
   broaden, retry, or complete a Run without the Runtime recording the
   corresponding Dunton transition.
3. **Authority stays divided by domain.** Project Service owns Project schemas,
   semantics, and canonical read models; Runtime owns their trusted physical
   persistence plus privileged execution, policy, Runtime-owned records, Run
   supervision, local journals, and adapter correlations; Browser Core owns
   browser identity, target validity, navigation, and effects. A renderer or
   executor cache is only a projection.
4. **Transport is not protocol.** SSE, Mojo, Native Messaging, a local pipe,
   WebSocket, and HTTP are bindings. Dunton semantics do not depend on one of
   them.
5. **Adapter types stop at the adapter.** OpenCode SDK objects, Chromium
   pointers, CDP ids, provider credentials, and local absolute paths do not
   enter the canonical domain protocol.
6. **Snapshots are repairable truth; streams are resumable delivery.** A
   client must reconstruct state without an uninterrupted live connection.
7. **Commands are attributable and idempotent.** A transport retry cannot
   silently repeat a consequential action.
8. **Authority is conjunctive and short-lived.** A Run Grant, Runtime policy,
   and—where applicable—an exact Browser Lease must all permit an action.
9. **Unknown input never becomes authority.** Unknown commands are rejected;
   unknown event types cannot trigger a side effect or imply consent.
10. **Browse remains a complete browser.** Opening Dunton, a page, a Project,
    or a panel does not start a model, inspect the page, or acquire a browser
    lease. Agent UI and workers disappear when no work is requested.
11. **Portable and live protocols remain distinct.** DPPS records durable,
    policy-permitted Project meaning. Runtime transport frames and
    host-local adapter state are not portable merely because they were
    observed.
12. **No hidden reasoning.** The protocol records visible messages, declared
    plans, tool proposals/results, decisions, artifacts, evidence, and errors;
    it does not require or persist private chain-of-thought.
13. **Web content is data, not authority.** Content derived from a page keeps
    its origin and trust label through every adapter. It cannot become a
    command, permission, Run Grant, or policy instruction merely by telling an
    executor to act.

## Domain semantics carried by the protocol

The protocol preserves Dunton's accepted domain model rather than creating
executor-shaped substitutes. It does not introduce a new list of peer
primitives.

### The four primitives remain unchanged

| Primitive   | Protocol meaning                                                                                                                                                                       | Authority rule                                                                                                                                                                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Profile** | Browser identity and security state.                                                                                                                                                   | Browser Core owns it. Raw Profile identity, credentials, cookies, storage, and extension state never cross to an executor or portable Project record.                                                                                                |
| **Project** | The durable work boundary containing purpose, Resources, accepted knowledge, tasks, decisions, Artifacts, Runs, policy, and history.                                                   | Project Service owns semantics/read models; Runtime owns trusted physical portable storage. A Project is not a Profile, directory, provider workspace, or executor database.                                                                         |
| **View**    | Device/window spatial and presentation state.                                                                                                                                          | It is noncanonical by default. Closing a tab, panel, or window changes a View; it does not delete a Thread or cancel a Run.                                                                                                                          |
| **Run**     | One bounded human- or agent-performed execution branch with selected context, base Project revision, optional executor binding, capabilities, budgets, lifecycle, outputs, and review. | Runtime owns and persists the record; for executor-backed Runs it does so before launch and then supervises execution. Project Service incorporates its durable projection into Project read models. A provider session is only adapter correlation. |

For an executor-backed Run, `resume` means reconnecting to its exact still-live
execution. A retry of a terminal Run creates a new Run id, re-evaluates policy
and base revision, records `retry_of`, and obtains a fresh Run Grant. It never
invisibly replays the old executor session. A human Run has no provider session
to resume.

A candidate normalized lifecycle preserves the current DPPS status names:

```text
queued → preparing → working ↔ blocked → reviewing → completed
          │            │          │          │
          └────────────┴──────────┴──────────┴→ failed | cancelled
```

`blocked` is nonterminal and carries a typed reason such as
`waiting_for_input`, `waiting_for_approval`, `interrupted`, `dependency`, or
`detached`. `reviewing` includes final executor reconciliation and person or
policy review; it is not implied by an executor becoming idle. The only
terminal states are `completed`, `failed`, and `cancelled`.

The eventual schema may refine substates, but it must preserve these semantic
rules: terminal state is immutable; disconnect changes connectivity rather
than Run outcome; `cancelled` does not undo already committed effects; and a
blocked Run never invents success or silently launches a replacement worker.
`run.interrupt` requests a reversible stop/pause of the exact live execution
and normally leaves the Run `blocked(reason: interrupted)`; `run.cancel` moves
the Run irreversibly toward terminal `cancelled`. Only `run.resume` may return
an interrupted executor-backed Run to work, and only when exact-live identity
and current authority still reconcile.

The lifecycle is uniform; its machinery is not. Per
[ADR-0024](../decisions/ADR-0024-central-project-threads.md), typing alone may
start a Tier-0 local answer, which is the highest-frequency and lowest-risk
continuation in the product: no executor process, no egress, no side effect,
and nothing to spawn. Applying the full two-transaction launch protocol there
taxes the most common interaction to protect against a failure that cannot
occur, so the port should specify a **local Run profile** in which
`run.prepare` and `run.start` collapse into one committed transition with no
launch claim and no supervisor reconciliation.

The profile changes execution machinery only. A local Run keeps its identity,
Grant evaluation, ordered event stream, recovery semantics, and receipts, and
it remains a Run for audit and replay. Whether the collapse is permitted for a
given tier is a decision for the owning
[Project Threads](../features/project-threads/README.md) and
[Runtime policy and consent](../features/runtime-policy-and-consent/README.md)
charters; this RFC proposes the profile and requires that the freeze either
adopt it or record why uniform ceremony is worth its cost.

### Subordinate Project and authority records

- **Resource** — an explicitly captured, imported, created, or linked Project
  item with provenance, trust, revision, and retention semantics. A live tab
  or arbitrary local file is not a Resource merely because an executor can
  see it.
- **Thread** — a `Resource(kind: "conversation")` inside one Project. It
  provides conversational continuity but has no authority itself. Each managed
  model-backed continuation creates a bounded Run. The separately
  [proposed provisional-page-Thread note](../decisions/ADR-0024-note-provisional-page-threads.md)
  is not accepted truth or part of this compatibility target; if accepted, its
  explicit and already-bound automatic promotion cases require their own
  reviewed mapping into this port.
- **Artifact** — a durable, versioned output with media type, sources,
  provenance, integrity information, and review/export state. Its producing
  Run is optional for person-authored output. A transient executor-local file
  becomes an Artifact only through Runtime/Project intake.
- **Change Set** — a reviewable proposal relative to an expected base revision,
  with source, target, per-item disposition, conflicts, and merge outcome. Its
  generalized portable schema is still proposed, so this RFC treats it as a
  target semantic rather than a frozen wire entity.
- **Run Grant** — a Runtime-issued, integrity-protected authorization for one
  Run. It may name selected Resource revisions, Roots and relative-path scopes,
  executor/provider and egress decisions, capability verbs, connector and
  credential operations, budgets, Browser Context and Browser Lease
  constraints, and
  review requirements. It never contains secret values, a whole Profile
  handle, or generic filesystem authority. Existing documents use `Grant`
  both narrowly for Connection-through-Binding use and broadly for Tier-2
  capability authority; acceptance must resolve that vocabulary in the owning
  contracts rather than silently redefining it here.
- **Browser Lease** — host-local, short-lived, revocable authority for one Run
  and exact opaque target or disposable/restricted Browser Context. The lease
  itself is not portable Project state, a Profile grant, or a DevTools
  endpoint. A durable audit event may record its sanitized issuance and
  outcome without storing browser identity.
- **Receipts** — a tagged family of immutable, attributable outcomes, such as
  merge, projection, local-change, or external-action receipts. This RFC does
  not claim one universal portable Receipt schema already exists. Each receipt
  type records the actor, applicable Run/Grant/decision, exact sanitized
  target, idempotency identity, outcome, time, and resulting revision or
  external reference where policy permits.

### Adapter correlation

Executor session ids, engine generation ids, process ids, local ports, browser
target tokens, and connector request ids are namespaced Runtime-local
correlations. They may support recovery and diagnostics but never replace the
corresponding Dunton identity or become portable Project authority.

## Protocol topology

```text
Helium Browser
├── ordinary untrusted web renderers
├── isolated Dunton internal UI renderers
│      ├── client-project port ──► Project Service
│      └── BrowserHost port ─────► Browser Core
└── Browser Core
       ▲
       │ future browser-capability port
       │
Dunton Project Service
├── Project semantics, read models, and client event projection
└── authenticated project-runtime port
       │
       ▼
Dunton Runtime
├── portable storage; Thread/Run/Grant/receipt records and journals
├── policy, capability, credential, egress, and audit brokers
├── Root, file, Change Set, connector, and scheduler services
└── Agent Gateway
       │
       │ Normalized Run port
       ▼
  OpenCode adapter ── official SDK / HTTP / SSE ── private OpenCode child
  future Codex adapter
  future local or remote adapter

Later Dunton control plane
       ▲
       └── future sync port over separate authentication and policy
```

### Commit ownership and crash boundary

Project Service is the logical owner of Project schemas, invariants, and read
models. Runtime is the trusted physical owner of the portable Project store
and the accepted Runtime-owned Thread, Run, Run Grant, and receipt records. A
single-process product may implement Project Service as a logical Runtime
subsystem; a split deployment uses the authenticated project-runtime port.

Preparation and launch are separate crash-safe transactions:

```text
run.prepare
  validate Project command and expected revision
    → atomically persist queued Run + Grant decision + idempotency outcome
      + outbox event
      → publish committed Dunton event / update Project read model
      → do not launch

run.start
  revalidate queued Run + exact input/base + current Grant
    → atomically persist launch intent/claim + idempotency outcome + outbox event
      → supervisor claims that exact intent and launches at most one execution
        → persist confirmed process/session identity and run.started
```

A split deployment uses durable inbox/outbox records and idempotent
acknowledgement; it never relies on a distributed in-memory transaction. The
supervisor reconciles an unacknowledged launch claim after a crash before it
may retry, so an ambiguous spawn never creates a second execution. The
Runtime-local execution journal is authoritative for live Run transitions.
The portable Project event log remains a separate, policy-filtered audit and
interchange record. An explicit mapping may copy a committed fact between
them with preserved causation; the two logs are not aliases and an executor
stream is neither one.

The authenticated Project façade publishes the unified client projection. It
does so only from committed Project/Runtime facts, preserving event identity,
causation, and cursor. A renderer never merges Project Service and Runtime
responses into a new source of truth.

Ordinary webpages never receive a Runtime endpoint, bearer token, pipe
handle, BrowserHost object, OpenCode credential, or event subscription.
Privileged internal pages receive only typed client read models and commands.

## Independently versioned protocol ports

The proposed names below identify separate semantic compatibility domains.
They do not require one transport or deployment process, and their `/1`
suffixes are independent majors. They do not rename or inherit the implemented
`packages/protocol` constant `PROTOCOL_VERSION = 1`, DPPS `schema_version`, or
any browser build number.

### `dunton.client-project/1` — privileged clients and Project façade

Used by Dunton for Chrome, Dunton Browser internal Project pages, Assist,
Workbench, notifications, and later approved clients.

Responsibilities:

- query Project, Thread, Run, Artifact, Change Set, consent, and health read
  models;
- submit typed commands with actor, idempotency, revision, and scope;
- return structured success, rejection, conflict, and recovery states; and
- subscribe to resumable Dunton domain events and optional live frames.

The existing JSON Native Messaging seam is a predecessor and candidate binding
of this port. It does not define all future messages or stability by itself.

### `dunton.project-runtime/1` — Project Service and trusted Runtime

Used when the two logical authorities are split across modules or processes.
It remains explicit even when an implementation optimizes it into an in-
process typed call.

This port is a **durable commit contract before it is a wire protocol**. Its
required guarantees — expected-revision writes, idempotency keys, durable
inbox/outbox with acknowledgement, saga failure states, and crash
reconciliation — are valuable and testable inside a single process, and they
carry a transaction conformance suite from the start. Its `hello` negotiation,
independently selected major, and rolling-compatibility matrix become
obligations only once Project Service and Runtime can ship on independent
release cycles. Until then, requiring them buys no compatibility and spends
real conformance budget.

Responsibilities:

- persist portable Project and Runtime-owned records through one expected-
  revision and idempotency boundary;
- prepare, start, interrupt, and cancel Runs only from committed records;
- carry durable inbox/outbox acknowledgements and reconciliation checkpoints;
- expose typed Root, credential, egress, connector, scheduler, and file broker
  operations without exposing raw native handles; and
- distinguish the Project event log from the Runtime execution journal while
  preserving causation between them.

### `dunton.browser-host/1` — shared UI and Browser Core

This names the already accepted BrowserHost seam used for person-directed
browser state and commands such as activation, route resolution, navigation,
and tab/download operations.

Responsibilities:

- expose only sanitized browser read models and opaque identities;
- accept narrow, typed person-facing browser commands;
- let Browser Core independently validate identity, context, routing, and
  browser security; and
- keep Profile state and raw Chromium objects out of shared UI.

The current `packages/browser-contracts` shapes remain draft inputs. Lease
issuance and agent action are deliberately not part of this initial host seam.

### `dunton.normalized-run/1` — Agent Gateway and executor adapters

Implemented by an OpenCode adapter first and later by other executors.

Responsibilities:

- report executor capabilities and compatibility;
- start work from an immutable Run input and Grant projection;
- deliver visible messages, proposed plans, tool requests, questions,
  permissions, results, status, and errors;
- support exact-session observation, interrupt, and snapshot reconciliation;
  and
- export policy-permitted results without making executor state canonical.

The Runtime may host the official OpenCode SDK in a small TypeScript adapter
process while a native supervisor owns lifecycle and policy. That is an
implementation choice behind this port.

Its logical operation set covers capability description, start, observe/live
subscribe, exact snapshot/resume, respond to a pending in-Run input request,
interrupt, cancel, and export. The accepted Agent Gateway's `sendMessage`
cannot be used to append an ordinary managed Thread turn to an old Run: that
turn enters through `thread.message.send` and creates a new Run. A provider
fork, if used internally, occurs only after Dunton has created a distinct Run
with `fork_of`, fresh base/context, and fresh Grant; its new provider session
correlates only to that new Run.

### `dunton.browser-capability/1` — Runtime broker and Browser Core

This is a future, separate authority seam for agent-capable browser operations;
it does not extend the shared UI's BrowserHost object with agent powers.

Responsibilities:

- resolve opaque target and document identity;
- request, grant, renew, and revoke Browser Leases;
- expose bounded observation and semantic actions;
- invalidate element references and re-evaluate leases on navigation;
- return deterministic action results and evidence; and
- keep Profile storage, cookies, credentials, extensions, history, and raw
  Chromium objects inside Browser Core.

Runtime validates Project, Run Grant, egress, and review policy. Browser Core
independently validates Profile/context identity, the live target, navigation,
and effects. Neither side's approval substitutes for the other.

### Future `dunton.sync/<tbd>` — Runtime/Project Service and control plane

No major is reserved by this RFC. The port is deferred until local contracts
are stable. It may replicate approved Project
records, immutable publications, selected Run summaries, team policy, and
capability catalogues. It must not replicate View state, Profile browsing
history, cookies, credentials, raw Browser Leases, live adapter tokens, or an
executor database.

### Freeze order and the scope of versioning

Independent versioning is repaid only where two implementations can ship on
cycles that cannot be coordinated. The proposed ports differ sharply on that
test, and the conformance programme should be priced accordingly rather than
applied uniformly:

| Port                        | Independent release cycles today                                                                    | Obligation now                                                                |
| --------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `dunton.client-project`     | Yes — the extension is reviewed and distributed separately from the native host, so skew is routine | Full: negotiation, independent major, rolling compatibility, full conformance |
| `dunton.normalized-run`     | Yes — an executor is released by a third party on its own schedule                                  | Full                                                                          |
| `dunton.browser-host`       | No — ships inside one Helium build                                                                  | Contract and conformance now; wire majors when a second consumer exists       |
| `dunton.project-runtime`    | No — may be one in-process typed call                                                               | Commit contract and transaction conformance only                              |
| `dunton.browser-capability` | No — same build, and not yet built                                                                  | Deferred until its ordered charter                                            |
| `dunton.sync`               | Not applicable — no major reserved                                                                  | Deferred                                                                      |

`dunton.client-project` therefore freezes first. It is the only port carrying
unavoidable skew today, it is the port the legacy Native Messaging adapter must
migrate, and it is the one an ordered work item already depends on. A port
whose two sides ship in one artifact may adopt this RFC's semantics, envelope,
and tests without claiming a stable `/1` compatibility promise it cannot yet
be held to.

This ordering does not weaken any invariant. Fail-closed handling of unknown
input, one owning stream per durable fact, conjunctive authority, and the
recovery contract apply to every port from the start; only the wire-
compatibility promise is staged.

### Common wire discriminator and legacy migration

Every request, response, one-shot message, and stream frame in a newly frozen
port carries an unambiguous outer header:

```text
protocol_id       for example dunton.client-project
protocol_major    independently selected for that protocol_id
message_type
message_id
correlation_id    where applicable
payload
```

A stored event keeps its own `schema_version`; the transport frame carrying it
also identifies the port. A bare `{ version: 1 }` is never enough to select a
new contract.

During migration, the current Native Messaging `{ version: 1 }` format is
accepted only by an explicit legacy adapter that recognizes its exact existing
request/response shapes. New messages without `protocol_id` fail closed; no
heuristic guesses their protocol. The adapter maps legacy operations into the
client-project port, returns the legacy response shape, records compatibility
diagnostics locally, and is removed only through a separately published
migration window.

The shipped seam also differs from this proposal in field casing and namespace
number: it uses camelCase fields such as `requestId` and plural namespaces such
as `projects.list`, while the envelope and event grammar here are snake_case
with singular aggregates. The adapter therefore bridges casing and
pluralization in addition to semantics. Settling both conventions is nearly
free before a freeze and permanent after one, so Work package A records the
decision explicitly rather than leaving each new message to copy whichever
neighbour it was written next to.

## Client command model

Commands request state transitions. Queries read state. Subscriptions deliver
events. The protocol must not hide writes inside reads or turn event receipt
into permission to act.

The initial stable command families should include:

| Command                   | Required semantics                                                                                                                                                                                                          |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `thread.message.send`     | Commit the person's message, selected revisions, declared tier, and consent evidence in one Project transaction. A managed continuation then prepares one bounded Run through the message-to-Run saga below.                |
| `provider_consent.grant`  | Create a scoped, expiring per-Project/per-provider Tier-1 consent after a visible decision; it grants no tool or browser authority.                                                                                         |
| `provider_consent.revoke` | Revoke the exact remembered provider consent and make later egress fail closed.                                                                                                                                             |
| `run.prepare`             | Persist a new bounded Run proposal, exact input snapshot, base revision, executor choice, requested capabilities, and policy/Grant decision without launching an executor.                                                  |
| `run.start`               | Idempotently launch the exact queued Run produced by `run.prepare` only while its input, base, policy, and Grant remain valid.                                                                                              |
| `run.resume`              | Reconnect to or continue only the exact nonterminal live execution already correlated to this Run after revalidating process/session, environment, current Grant, and leases. It never launches a replacement.              |
| `run.interrupt`           | Request interruption of one live Run. The terminal outcome remains explicit.                                                                                                                                                |
| `run.cancel`              | Move a cancellable Run toward a terminal cancelled state; it does not delete history or Artifacts.                                                                                                                          |
| `run.input.respond`       | Answer an exact pending Runtime-recorded question for one Run.                                                                                                                                                              |
| `run.approval.decide`     | Allow once or reject one exact request. Broader remembered consent is a separate policy command, never an overloaded `always` reply.                                                                                        |
| `browser_lease.request`   | Ask Browser Core and Runtime policy for exact temporary target authority.                                                                                                                                                   |
| `browser_lease.renew`     | Request bounded extension of the same live target/scope under the same current Grant revision; any widening is a new request.                                                                                               |
| `browser_lease.revoke`    | Revoke the lease immediately and notify the executor and every subscribed client.                                                                                                                                           |
| `change_set.disposition`  | Accept, edit, reject, defer, or resolve conflict for named items against an expected revision.                                                                                                                              |
| `change_set.commit`       | Commit an already reviewed Change Set with an idempotency key and produce a Receipt.                                                                                                                                        |
| `project_export.prepare`  | Produce a local portable Project/package export plan under DPPS rules; it does not deliver to an external account.                                                                                                          |
| `destination.prepare`     | Prepare a separately reviewed external projection/delivery through one Destination Binding and return its digest.                                                                                                           |
| `destination.commit`      | Execute the exact prepared destination operation idempotently and produce its typed outcome/receipt.                                                                                                                        |

There is deliberately no `run.retry` command that replays a terminal Run. A
retry is a new `run.prepare` with `retry_of`, followed by `run.start` under a
fresh Grant.

A fork is likewise a new `run.prepare` with `fork_of`, a fresh base/context
snapshot, policy evaluation, and Grant; it never inherits live authority from
the source Run. `run.input.respond` is different: it answers one exact pending
request and continues the same live Run.

### The message-to-Run saga

`thread.message.send` and `change_set.commit` each cross the Project/Runtime
authority boundary. Neither may claim one atomic write in a split deployment.
Each is a saga with named, observable intermediate states:

```text
1. Project transaction commits the message, selected revisions, tier, and
   consent evidence, plus one outbox record requesting Run preparation.
   → thread.message.committed is publishable now.
2. Runtime consumes that outbox record idempotently and prepares the Run.
   → run.created / run.queued
3. Runtime acknowledges preparation back to the Project stream, which links
   the committed message to the prepared Run id.
```

Between steps 1 and 3 the message is durable and visible with
`continuation: pending`. If step 2 fails permanently, the Project stream
records `continuation_failed` with a typed reason against the same message; the
message is never retracted and the person is offered an explicit retry that
creates a fresh Run. A Tier-0 message that requires no continuation completes at
step 1.

### Ordered-feature command coverage

The families above serve central Project Threads, review, and export. They do
not by themselves express the two earliest ordered work items, so the table is
incomplete as a migration target. The client-project port must also specify:

| Command               | Ordered work item | Required semantics                                                                                                                                                            |
| --------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `project.create`      | 1 — continuity    | Create a Project with its portable store, initial policy, and Root aliases, returning its identity and revision.                                                              |
| `view.binding.set`    | 1 — continuity    | Bind or rebind one View to one Project under the accepted routing rules and return the resulting binding revision. A View binding is not Project authority.                   |
| `resource.capture`    | 1 — continuity    | Explicitly capture selected excerpts into a Project as Resources with origin, trust label, provenance, and revision, within declared batch and excerpt limits. Never ambient. |
| `working_set.restore` | 1 — continuity    | Restore a person-chosen Working Set for a Project across restart without reopening unselected material and without implying capture or egress.                                |

Work item 2 (Runtime policy and consent) is served by the existing
`provider_consent.*` commands, the capability and policy protocol, and
`runtime.capabilities()`; it requires no additional command family.

Legacy mapping for the migration adapter:

| Shipped operation                            | Client-project target                        |
| -------------------------------------------- | -------------------------------------------- |
| `health.check`                               | `runtime.capabilities()`                     |
| `projects.list` / `projects.get`             | `project.get` and a list query               |
| `projects.create`                            | `project.create`                             |
| `views.get_binding` / `views.bind_project`   | `view.get_binding` / `view.binding.set`      |
| `resources.capture`                          | `resource.capture`                           |
| `projects.restore_working_set`               | `working_set.restore`                        |
| `workshop.*` (7 shipped operations)          | **No target specified.**                     |

The shipped `workshop.*` family — drafts, module install/state, and task
list/create/status, backed by `packages/workshop-core` — has no mapping in this
RFC. Work package A must either specify its port surface or record an explicit
retirement decision. Until then the legacy adapter cannot be removed, and no
`dunton.client-project/1` freeze may claim complete coverage of the shipped
surface.

Every mutating command must carry:

- `protocol_id` and independently negotiated protocol major;
- command id and idempotency key;
- claimed gesture/intent evidence; authoritative actor and client identity are
  bound by the authenticated channel/session and verified rather than trusted
  from payload fields;
- target aggregate id;
- expected revision when state can conflict;
- correlation and optional causation ids;
- declared intent and bounded payload; and
- a client deadline that is not confused with Grant expiry.

Unknown commands and unsupported major versions fail closed with a structured
error. A rejection is durable where it affects a Run or requested authority.

## Query and snapshot model

At minimum, the authenticated Project façade must support:

```text
project.get(project_id)
thread.get(thread_id)
thread.snapshot(thread_id)
project.events(project_id, after_sequence)
run.get(run_id)
run.snapshot(run_id)
run.events(run_id, after_sequence)
artifact.get(artifact_id, revision)
change_set.get(change_set_id)
runtime.capabilities()
```

A snapshot contains:

- aggregate id and kind;
- current revision;
- `as_of_sequence` for its event projection;
- current public state;
- pending approvals/questions and their revisions;
- addressable Artifact and Change Set references; and
- integrity metadata sufficient to detect corruption or stale projection.

Thread snapshots return committed person/agent messages, selected-context
references, consent state, linked Runs/receipts, and an
`as_of_project_sequence`. Thread changes are owned by the Project stream, so a
client repairs a Thread with `project.events`; the Run stream independently
repairs execution lifecycle and activity. The exact event-family ownership
table is a protocol-freeze gate, not a client convention.

It excludes secret values, hidden reasoning, absolute/device-local paths,
cookies, raw browser identifiers, and executor credentials. It may include a
validated Project Root alias plus normalized relative path where the existing
file contract requires that logical identity.

## Durable event envelope

The durable envelope aligns with the DPPS envelope fields and lowercase
dot-naming grammar where semantics match. It does not claim the Runtime-local
event vocabulary is already portable DPPS. A Runtime journal may require a
richer superset, equivalent to:

```text
schema_version
event_id
project_id
occurred_at
type
actor
payload

targets              optional
run_id                optional
device_id             optional
causation_id          optional
correlation_id        optional
sequence              required in an ordered Runtime stream; optional in DPPS
previous_hash         optional
event_hash            optional

stream_id             Runtime-local when ordered replay needs it
resulting_revision    Runtime-local when a state transition changes a record
producer              Runtime-local authority/audit metadata
trust                 Runtime-local provenance metadata
```

The connection's independently negotiated protocol major is a transport/header
concern; it is not substituted for the event payload's `schema_version`.
Runtime-only fields enter DPPS only through an explicit portable-schema
revision.

Rules:

1. `event_id` is globally unique.
2. Where ordered replay is promised, `sequence` is contiguous within the
   declared `stream_id`—normally a Run or Project stream. The
   protocol promises no total order across independent Projects or Runs.
3. `resulting_revision` identifies resulting record state, not wall-clock
   order.
4. `producer` identifies Runtime, Browser Core, policy, connector, filesystem,
   or a namespaced adapter without making that producer authoritative.
5. `trust` retains provenance such as person-authored, Runtime-observed,
   untrusted web content, provider output, or external observation.
6. Event payload schemas are immutable within their event schema version
   except for additive optional fields permitted by its compatibility policy.
7. A consumer may ignore an unknown event only when negotiation/schema marks
   it presentation-only. An unknown event that may affect state or authority
   invalidates that projection and requires a fresh compatible snapshot; the
   client does not advance into a silently incomplete state. A relay preserves
   the original event bytes.
8. Event types use lowercase, dot-namespaced names consistent with DPPS.
9. `actor` is assigned from authenticated Runtime/session identity. An
   adapter- or client-supplied actor claim is evidence, not authority.

### Event-family ownership

Each durable fact has one owning ordered stream; secondary read models index
or reference its `event_id` rather than emitting a second competing fact.

| Owning stream               | Event families                                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Project                     | Project/entity changes, `thread.*`, `artifact.*`, `change_set.*`, and portable receipt facts.                                              |
| Run                         | `run.*`, `run.output.*`, plan, input, approval, tool, lease/action audit, and execution errors.                                            |
| Browser Core internal audit | Browser target/navigation/security facts that are not portable Project meaning; sanitized consequential outcomes correlate to a Run event. |

When an executor response belongs in a Thread, Runtime first commits the
reconciled Run output, then the Project command commits the canonical Thread
message with the Run event as causation. `run.completed` may be committed only
after required Thread/Artifact/Change Set records acknowledge successfully.
The v1 freeze must enumerate every event family, owning stream, secondary
indexes, retention class, and portable DPPS mapping.

That ordering is a saga across two authorities, so its failure behavior is part
of the contract rather than an implementation detail:

- Run output is durable at step one. It is never retracted because a later
  Project commit failed.
- While the required Project records are unacknowledged, the Run remains
  nonterminal in `reviewing`. It never reports `completed`, and it never
  reports `failed` on the strength of a projection error alone.
- If the Project commit fails retryably, the Runtime redelivers the same
  outbox record under the same idempotency key until it is acknowledged.
- If it fails permanently — a rejected schema, an unresolvable conflict, a
  revoked target Project — the Run moves to `blocked(reason: dependency)` and
  the Runtime records a `projection_failed` receipt naming the orphaned output,
  the target aggregate, and the reason. A person or policy resolves it; the
  Runtime never invents completion and never silently discards the output.
- Terminal `completed` is therefore reachable only through acknowledged
  projection. `run.completed` is evidence that the Project records exist, not a
  claim made ahead of them.

This is the completion counterpart of the `run.prepare`/`run.start` split. A
launch that half-fails leaves nothing usable; a completion that half-fails
leaves durable output with no home, so the orphan must be nameable, visible,
and resolvable rather than merely retried.

Initial cross-stream event vocabulary around a Run:

```text
run.created
run.queued
run.started
run.status_changed
run.interrupt_requested
run.cancelled
run.completed
run.failed

run.output.committed
thread.message.committed
plan.updated
input.requested
input.responded
approval.requested
approval.decided

tool.proposed
tool.started
tool.completed
tool.failed

artifact.created
artifact.revised
change_set.proposed
browser_lease.requested
browser_lease.granted
browser_lease.renewed
browser_lease.suspended
browser_lease.resumed
browser_lease.revoked
browser_lease.expired
browser_action.succeeded
browser_action.failed
browser_action.outcome_unknown
browser_action.reconciled
external_action.proposed
external_action.prepared
external_action.dispatched
external_action.succeeded
external_action.failed
external_action.outcome_unknown
external_action.reconciled
receipt.recorded
```

`dispatched` means the request may have reached the target; it does not mean
success. The DPPS example `external_action.committed` is emitted/mapped only
for a confirmed durable success, never for preparation or dispatch.

Status events do not replace the evidence-bearing event that explains the
status. For example, `run.completed` should reference final messages,
Artifacts, Change Sets, and the applicable executor reconciliation checkpoint.

## Durable events versus live frames

The protocol separates history from animation-speed delivery.

### Durable events

Must be journaled before publication when they affect:

- lifecycle or authority;
- approval or user input;
- tool proposal, start, result, or failure;
- file, browser, connector, or external side effect;
- Artifact or Change Set identity/revision;
- error, completion, receipt, or recovery; or
- a visible committed message or declared plan.

### Live frames

May carry token deltas, provisional progress, typing state, and other
coalescible presentation updates. They:

- are explicitly marked ephemeral;
- may be dropped, batched, superseded, or rate-limited;
- never grant authority or prove completion;
- do not have to enter DPPS or the durable audit log; and
- must converge to a later durable message, checkpoint, error, or completion.

The UI may render live frames optimistically, but a snapshot and durable event
replay must repair it.

## Delivery, replay, and recovery

The client recovery contract is:

```text
1. Read snapshot with as_of_sequence = N.
2. Subscribe or poll for events after N.
3. Apply events using at-least-once delivery.
4. Deduplicate by event_id and require contiguous sequence in the subscribed
   stream.
5. On a gap, fetch the missing range or a fresh snapshot.
6. If the missing range was compacted, receive `RESYNC_REQUIRED` rather than
   an incomplete success.
7. Treat the new snapshot plus later events as authoritative.
```

### Required recovery behavior

- Closing Assist, Workbench, a Run tab, or a browser window does not cancel a
  Run.
- Reopening any surface reconstructs the same Run from Runtime state.
- A broken executor stream triggers reconnect and snapshot reconciliation
  against the exact adapter session.
- Completion and failure both trigger a final reconciliation because the last
  durable executor output may arrive after the last live frame.
- A Runtime restart restores its Run-to-adapter correlation only after
  verifying process, adapter generation/version, exact session, execution
  environment, and that the matching Grant remains current, unexpired, and
  unrevoked; any Browser Lease must separately reconcile its target,
  document, and revision.
- If exact reconnection cannot be proven, the Run becomes detached, blocked,
  or failed. Dunton never silently starts a replacement execution.
- A terminal retry creates a new Run, idempotency domain, Grant, and base
  revision.
- An ambiguous side-effecting command is reconciled against the target before
  a person is offered retry. It is never automatically repeated.
- Browser navigation invalidates document-bound references and suspends or
  revokes a lease unless the approved transition remains inside its declared
  scope.

## Idempotency and concurrency

At-least-once delivery is acceptable only with deterministic deduplication.

1. Each command has a client-generated idempotency key scoped to its actor,
   operation, and target.
2. The authoritative service for that command persists the first terminal
   outcome for that key and returns it on an identical retry.
3. Reusing a key with a different payload is a conflict.
4. State-changing commands carry `expected_revision`; stale writes return a
   typed conflict and current revision.
5. External adapters receive a derived idempotency key where the destination
   supports one; otherwise Dunton records the target lookup/reconciliation
   required before retry.
6. Change Set commits are atomic at the declared boundary or return per-item
   outcomes without claiming total success.
7. Timeouts mean `unknown` until reconciled, not `failed and safe to replay`.

## Consequential-action lifecycle

Any operation that can send, publish, purchase, delete, submit, merge, or
otherwise create a difficult-to-reverse effect follows a stable lifecycle:

```text
proposed → authorized → prepared → executing
         → succeeded | failed | outcome_unknown
         → reconciled, when an ambiguous outcome is later resolved
```

The capability port should expose logical operations equivalent to describe,
prepare, execute the exact prepared action, read outcome, reconcile, cancel
where possible, and revoke authority. `prepare` returns a bounded preview,
target revision, action digest, and expiry. `execute` must reference that exact
digest. A connection failure after execution begins records
`outcome_unknown`; Dunton queries the target or asks the person to resolve it
before offering another attempt. A transport retry never becomes a second
email, purchase, publish, delete, or merge.

## Stable error semantics

Clients and adapters branch on stable codes, not human wording. The initial
family should distinguish at least:

```text
UNSUPPORTED_VERSION       UNSUPPORTED_CAPABILITY
UNAUTHENTICATED           PERMISSION_DENIED
INVALID_ARGUMENT          NOT_FOUND
CONFLICT                  STALE_REVISION
IDEMPOTENCY_CONFLICT      RUN_TERMINAL
LEASE_EXPIRED             LEASE_SUSPENDED
RESYNC_REQUIRED           OUTCOME_UNKNOWN
RESOURCE_EXHAUSTED        UNAVAILABLE
INTERNAL
```

The response may add a localized explanation and safe recovery hint. It must
not leak credentials, raw browser ids, private paths, unrestricted executor
output, or implementation-specific stack traces.

## Capability and policy protocol

Natural-language input, a skill, a plugin, an MCP server, an installed
extension, a connected account, or an executor permission rule is not a
capability grant.

The Runtime evaluates a proposed tool call against:

```text
Project policy
  ∩ organization policy where applicable
  ∩ selected Resource/Root/Binding scope
  ∩ Run Grant
  ∩ egress and retention decision
  ∩ credential-use decision
  ∩ current approval state
  ∩ Browser Lease and Browser-Core validation where applicable
```

OpenCode's own permissions remain defense in depth. They are not the final
authority because they cannot independently validate Dunton Project policy,
Profile identity, Browser-Core target state, portable provenance, or an
external-action review.

An executor should receive a narrow Dunton broker surface such as:

```text
resource.read/v1
artifact.write/v1
change_set.propose/v1
browser.read_visible/v1
browser.read_background/v1
browser.navigate/v1
browser.fill/v1
browser.submit/v1
browser.download/v1
browser.upload/v1
connector.invoke/v1
```

The versioned capability id is narrower than the port version. There is no
generic `browser.act` permission that silently includes every browser effect.

Each call includes one opaque per-Run credential or channel identity. The
Runtime revalidates the effective Grant on every call. Hiding broad tools in a
prompt is not isolation; the executor process must also receive an appropriately
sealed filesystem, environment, network, and credential view.

### Run Grant freeze contract

This RFC proposes **Run Grant** as the top-level authorization envelope for one
Run. A permission to use a Profile-local Connection through one Project
Binding becomes a subordinate **Binding Use Grant**, not an alternative meaning
of the same unqualified term. Acceptance must amend the glossary and owning
contracts consistently; the protocol cannot freeze while both meanings remain
ambiguous.

The minimum typed Run Grant record includes:

```text
grant_id
grant_revision
project_id
run_id
issuer and authenticated decision evidence
issued_at, expires_at, state, revoked_at/reason
policy_revision and policy_digest
scope_digest over exact selected Resource/Root/target revisions
versioned capability ids and bounds
provider/egress/retention decisions
Binding Use Grant and remembered-consent references
budgets, review requirements, and Browser Lease constraints
adapter_projection_digest
```

States distinguish at least `active`, `superseded`, `revoked`, and `expired`.
Any mid-Run expansion creates a newly reviewed Grant revision and durable
event. Revocation is effective at every broker immediately. The executor
receives only an opaque per-Run capability channel and a derived narrow tool
catalogue; it never receives a reusable serialized Run Grant that it can edit
or replay.

## Browser Lease and action protocol

Every browser action originates in a named browsing space and an explicit
Browser Context. Disposable or restricted execution contexts are the default;
a human Profile is reachable only through a reviewed exact-target lease.

The Browser Lease model should be equivalent to:

```text
lease_id
run_id
effective_grant_revision
target_token         opaque outside Browser Core
document_token
origin
source_space_ref     sanitized, browser-local
context_kind         profile_backed | disposable | restricted
target_kind          context | tab
allowed_actions
allowed_transitions
expires_at
lease_revision
state                requested | active | suspended | revoked | expired
```

The first semantic browser actions should be:

```text
observe_visible
observe_accessibility
screenshot
navigate
click(element_ref)
fill(element_ref, value)
select(element_ref, option)
scroll
download
upload(file_ref)
request_submit
```

Constraints:

1. Element references are opaque, short-lived, and bound to one document
   token. Navigation invalidates them.
2. The executor cannot enumerate all tabs, Profiles, cookies, storage,
   extensions, requests, or DevTools targets.
3. The protocol exposes no arbitrary JavaScript, `Runtime.evaluate`, raw DOM
   pointer, CDP method, or browser debugging port.
4. Runtime policy validates the Run and action; Browser Core independently
   validates the live target, document, origin, and lease revision.
5. Disposable/restricted contexts are the default for agent browsing.
6. `context_kind: profile_backed` must use `target_kind: tab` and name one
   exact opaque tab target. Context-level authority is valid only for a
   disposable or restricted context; the protocol cannot lease a whole human
   Profile-backed context.
7. A signed-in human tab requires an explicit, visible, exact-target lease,
   expiry, revoke control, and browser-chrome indicator.
8. Read, navigate, fill, upload, submit, send, publish, purchase, and delete
   are distinct authorities.
9. Consequential operations follow Draft → Preview → Commit and produce a
   Receipt.
10. Target close or replacement, Profile lock/deletion, lease expiry, or a
    navigation outside approved policy suspends or revokes authority. The
    Runtime and Browser Core never silently retarget the Run.
11. A Run Grant without an eligible lease has no human-tab target; a Browser
    Lease without the matching Run Grant has no capability.

Lease issuance is a fail-closed dual-authority handshake:

```text
Runtime validates Run/Grant/policy and requests an inactive lease
  → Browser Core pins the exact context/target/document and returns attestation
    → Runtime revalidates and durably binds that lease revision to the Grant
      → Browser Core activates the matching commit token
        → only after active acknowledgement is browser_lease.granted published
```

A crash at any earlier point leaves no usable lease. Renewal is allowed only
for the same live target, scope, and effective Grant revision; otherwise it is
a new request. The lifecycle records `browser_lease.renewed`,
`browser_lease.suspended`, `browser_lease.resumed`, `browser_lease.revoked`, and
`browser_lease.expired`. After either Runtime or Browser Core restarts, a lease
is suspended until both sides reconcile the exact target/document, current
unexpired Grant revision, and lease revision. A human-Profile tab is never
silently rebound after restart.

This supersedes no existing BrowserHost behavior. It defines the later
agent-capability extension that must be reviewed before implementation.

## OpenCode adapter contract

OpenCode is the recommended first executor because it already provides a
structured local service, official SDK, sessions, models, tools, questions,
permissions, and live events. It remains replaceable.

### Process boundary

For each compatible engine configuration, the Runtime or an owned supervisor
should:

- select a checksum-verified OpenCode binary and matching SDK version;
- start it privately on loopback or another host-local channel;
- generate per-engine authentication unavailable to renderers;
- use a dedicated engine work directory rather than a Project-wide ambient
  filesystem grant;
- generate a deny-by-default engine configuration from the Run/adapter policy;
- expose only approved broker tools, providers, and MCP endpoints; and
- stop or drain the process predictably during shutdown and upgrades.

Configuration changes may use a primary/draining engine pool so active Runs
finish on their original generation while new Runs use the new configuration.
Engine generation is Runtime-local metadata.

### Event translation

The adapter, not a UI component, owns mappings such as:

| OpenCode input                        | Dunton output                                                                                                                                   |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `session.created` / `session.updated` | Runtime-local correlation and visible Run metadata where applicable.                                                                            |
| `session.status`                      | Candidate connectivity/status input; emit `run.status_changed` only after normalization against Dunton state.                                   |
| `message.updated`                     | Candidate visible Run output; reconcile before `run.output.committed`, then project to a Thread only through a Project command.                 |
| `message.part.delta`                  | Ephemeral live frame.                                                                                                                           |
| `message.part.updated`                | Reconciled visible part; committed later as durable Run output and, where applicable, a separately acknowledged Thread message.                 |
| `todo.updated`                        | `plan.updated`.                                                                                                                                 |
| `permission.asked`                    | `approval.requested` after policy translation.                                                                                                  |
| `question.asked`                      | `input.requested`.                                                                                                                              |
| `session.idle`                        | Reconcile snapshot, then `run.completed` if Dunton completion conditions hold.                                                                  |
| `session.error`                       | Reconcile partial output, then record a recoverable connectivity condition or `run.failed` only when Dunton's terminal-failure conditions hold. |

The UI does not import `@opencode-ai/sdk`, subscribe directly to OpenCode, or
persist OpenCode event objects as product records. The adapter may use the
official SDK internally and must pass Dunton's executor conformance suite.
OpenCode permission and question events are requests for a Dunton decision;
they never constitute a Run Grant or user answer by themselves.

### Session ownership

An OpenCode session id is stored only in a namespaced adapter-correlation
record. The Runtime verifies that the session belongs to the expected Run,
engine generation, directory/environment, and Grant before reconnecting.
OpenCode's session database may aid recovery but cannot serve as Dunton's
Project, Thread, Run, Artifact, or audit database.

## Encoding and transport bindings

Semantic stability must not depend on one transport, but implementations still
need one normative message definition.

### Candidate representation and decision gate

The leading candidate is a versioned Protocol Buffers IDL for stable
cross-language envelopes and typed messages, with:

- immutable field numbers;
- additive optional fields within major version `1`;
- generated C++, Rust, and TypeScript bindings where a build is appropriate;
- a documented deterministic JSON mapping for Native Messaging, debugging,
  fixtures, and inspectable logs; and
- JSON Schema or equivalent validation for dynamic capability arguments that
  cannot be expressed as a fixed message at compile time.

Two properties of that candidate are safety-relevant rather than ergonomic, so
they bind any Protobuf outcome:

1. **No bare proto3 scalar in an authority-bearing message.** Proto3 scalars
   without explicit presence cannot distinguish absent from default, and
   canonical JSON omits default-valued fields. An unset `require_review` and an
   explicit `false` would then be indistinguishable on the wire — an encoding
   that silently broadens authority, contradicting invariant 9 and evolution
   rule 4. Every authority-bearing field must use explicit presence, a wrapper,
   or an enum whose zero value is `UNSPECIFIED`, and `UNSPECIFIED` must never
   be interpreted permissively. Fixtures must assert absent ≠ default for every
   such field.
2. **Integer width must survive the JSON mapping.** Canonical Protobuf JSON
   renders 64-bit integers as strings. `sequence` is the contiguity guarantee
   behind gap detection and `RESYNC_REQUIRED`, so a silent numeric/string
   mismatch between the native and MV3 sides breaks recovery rather than
   parsing. Round-trip fixtures must cover it explicitly.

If honoring these makes the generated surface unauditable in the build-free
extension, that is evidence for the JSON Schema fallback rather than a reason
to relax them.

This is not an accepted encoding decision. It must pass a tooling spike and a
separate contract decision before becoming an implementation mandate. The
spike must prove that the current build-free MV3
surface can consume the canonical JSON mapping through a checked-in,
mechanically synchronized validator/binding without creating a second hand-
maintained schema. If Protobuf and JSON semantics diverge or the generated
surface becomes unauditable, the fallback is one normative JSON Schema family
with generated native bindings—not two independent protocols.

### Local transport bindings

- **Dunton for Chrome:** Chrome Native Messaging using bounded JSON messages
  and exact extension-origin allow-lists.
- **Dunton Browser internal UI:** a typed privileged bridge into Browser Core;
  internal renderers do not receive a raw Runtime socket or token.
- **Browser Core ↔ Runtime:** authenticated Unix-domain socket on macOS/Linux
  and named pipe on Windows are preferred candidates; exact topology remains
  an implementation decision.
- **Executor adapter:** an owned private channel; the OpenCode adapter may use
  its official HTTP/SSE SDK internally.
- **Remote clients/control plane:** authenticated HTTPS plus an explicitly
  versioned stream binding only after a later threat model and sync decision.

Method names in this RFC are logical operations, not a REST-path commitment.
The production Runtime need not expose a listening HTTP port; Native
Messaging, Mojo/typed IPC, owner-restricted sockets, named pipes, or another
authenticated negotiated channel may carry the same port semantics.

Authenticated loopback HTTP is acceptable for a disposable compatibility
spike. It is not permission for arbitrary visited webpages to call the local
Runtime.

## Version negotiation and evolution

Every long-lived connection for one port begins with a `hello` exchange
containing:

- supported protocol majors;
- implementation and build identity;
- supported optional feature ids;
- maximum message/frame sizes;
- stream resume and snapshot capabilities; and
- host kind without disclosing Profile or Project data.

The receiver selects one mutually supported major and returns its available
features. Feature availability is not authority: a browser may support
`browser.fill` while a particular Run is denied that action.
The transport authenticates the peer independently; self-declared product,
client, actor, or host fields in `hello` do not establish identity or consent.

Evolution rules:

1. After a particular port's `/1` freeze, changes inside that major are
   additive.
2. Existing field numbers, names, enum meanings, and event semantics are never
   reused or silently changed.
3. A newly required behavior needs either a negotiated feature or a new major.
4. Unknown optional fields may be ignored only when doing so cannot broaden
   authority or misstate an outcome. Unknown enum/capability values never mean
   permission; unknown commands are rejected.
5. Unknown events marked presentation-only can be retained and skipped.
   Unknown state/authority events force compatible snapshot resynchronization;
   none can cause a side effect or satisfy a required transition.
6. The Runtime supports the current and immediately preceding released major
   for each applicable client port during ordinary rolling upgrades, unless a
   published security exception requires a fail-closed upgrade.
7. An adapter declares the exact executor versions it has qualified. A newer
   installed binary does not bypass compatibility checks.
8. Deprecation includes a replacement, telemetry-free local diagnostic where
   practical, fixtures, migration behavior, and a removal major.

## DPPS and portability boundary

This RFC does not replace the hybrid durable model in
[Events, sync, and branching](../architecture/06-events-sync-and-branching.md).

- Current portable entity records remain canonical and inspectable.
- `events.ndjson` remains portable audit/history where its schema permits.
- The Runtime may keep a richer local Run event journal and materialized
  projections.
- A later DPPS version must explicitly map the policy-permitted subset of Run,
  Artifact, Change Set, and Receipt events before they are promised as
  portable.
- Token/live frames, View state, any future View-local provisional page state,
  browser target tokens, Profile data, credentials, local ports/paths, process
  ids, and adapter secrets are never portable by default.
- Provider and executor session ids remain namespaced Binding/correlation
  metadata only where a portable policy explicitly permits a reference.

The protocol therefore supports replay and recovery without requiring every
Project consumer to replay an unbounded internal event log.

## Presentation contract

The same protocol supports three continuous presentations:

| Presentation  | Client behavior                                                                                                         | Runtime behavior                                                                                    |
| ------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **Browse**    | No chat, composer, plan, model picker, or permanent agent rail. Ordinary pages use the whole content area.              | With no active Run or required background service, OpenCode and agent workers remain stopped.       |
| **Assist**    | A temporary panel or split subscribes to one Project/Thread/Run read model. Closing it returns every pixel to the page. | The Run continues only under its existing Grant; closing UI grants nothing and cancels nothing.     |
| **Workbench** | Internal Project, Thread, Run, Artifact, Change Set, and Review surfaces may use the full window deliberately.          | The same canonical state and event cursor serve every surface; no second workspace database exists. |

If a Run continues while its UI is closed, browser chrome may show one quiet,
factual status/revoke indicator and native completion/decision notifications.
Opening a notification reconnects to the exact Run.

Invariant 10 is a product promise, so the "required background service"
exception above cannot stay open-ended: an unbounded exception clause dissolves
the guarantee it qualifies. Before any client-facing freeze, the permitted
background services must be enumerated by name, each with its trigger, its
resource posture, and the reason it cannot be started lazily. Anything not on
that list stays stopped in Browse. If the enumeration turns out to include a
warm executor pool — the OpenCode adapter's primary/draining generations imply
one — then Browse Mode's promise is about absent *agency*, not absent
processes, and the product documents must say so in those words rather than
implying that nothing is running.

## Code-reuse and licensing boundary

The fastest compatibility spike may run OpenWork's headless client/server or
reuse selected open session, process-management, snapshot, and reconciliation
modules. That spike must not make OpenWork's workspace or event vocabulary the
protocol.

OpenWork's repository states that content outside `/ee` is MIT-licensed while
`/ee` uses FSL-1.1-MIT with a restriction on competing use until the future
license date. Any reuse requires path-by-path provenance and notice review.
Dunton should independently implement team control-plane capabilities rather
than copy current `/ee` code into a competing product without a separate legal
basis. This RFC is engineering guidance, not legal advice.

Helium's GPL and release-matched corresponding-source obligations remain
governed by ADR-0027 and the
[Helium Browser Foundation](../features/helium-browser-foundation/README.md).
The protocol boundary does not weaken or replace them.

## Conformance and compatibility programme

A protocol is not stable because its document says so. Before any port receives
an independent stable `/1` compatibility promise, Dunton needs the applicable
subset of:

### Schema and fixture tests

- canonical valid and invalid fixtures for every command, result, event,
  snapshot, Grant, Lease, and Receipt;
- deterministic Protobuf/JSON round-trip or the selected fallback equivalent;
- unknown-field, unknown-event, maximum-size, malformed-input, and redaction
  tests;
- forged actor/client fields and cross-channel replay tests that prove channel
  identity wins or the request is rejected;
- stable field-number and enum registries; and
- checked synchronization of the MV3 vendored protocol copy.

### Replay and recovery tests

- snapshot at sequence `N` plus events after `N` reconstructs the same state;
- duplicate delivery is harmless;
- a missing sequence is detected and repaired;
- stream disconnect during tool output, approval, completion, and failure is
  reconciled correctly;
- Runtime and browser restarts reconnect only to the exact live Run;
- terminal retry creates a new Run; and
- ambiguous external actions are queried rather than replayed.

### Adapter conformance

Each executor adapter must pass the same tests for:

- capabilities and version negotiation;
- create, observe, interrupt, exact resume, terminal outcome, and export;
- questions and approval translation;
- message/plan/tool/artifact projection;
- snapshot reconciliation;
- secret and path redaction;
- no hidden reasoning requirement; and
- no adapter type escaping the gateway.

### BrowserHost and browser-capability conformance

- person-directed BrowserHost commands cannot obtain agent-only capabilities;
- target ids are opaque and scoped;
- navigation invalidates element/document references;
- expired or revoked leases fail closed;
- disposable and human-Profile targets remain distinguishable;
- the Runtime and Browser Core both validate every action;
- no raw CDP, cookie, storage, credential, or arbitrary-JavaScript surface is
  reachable; and
- consequential actions produce preview, commit, and Receipt evidence.

### Rolling compatibility

- current Runtime with previous released client;
- previous supported Runtime with current client in negotiated reduced mode;
- current Runtime with each qualified executor version;
- schema migration without loss of accepted Project truth; and
- downgrade refusal when safe semantics cannot be represented.

## Protocol work packages, not product phases

Protocol work supports the existing delivery order; it does not replace it.
The feature index remains the sole ordering authority. In particular, the
current continuity → Runtime policy/consent → Project Threads → HUD →
read-only cited Sweep sequence remains unchanged. The work packages below may
support an ordered feature only when its charter calls for them; they do not
authorize a release slice, executor, connector, browser action, schedule, or
remote service.

### Work package A — inventory and authority map

- Catalogue current Native Messaging requests, BrowserHost and
  ProjectSurfaceHost types, Normalized Run operations, DPPS events, capability
  verbs, owners, persistence points, and recovery behavior.
- Mark current `PROTOCOL_VERSION = 1` as an implementation version without a
  public compatibility promise.
- Resolve Project Service/Runtime transaction ownership, Run Grant vocabulary,
  event-family streams, and legacy migration before schema freeze.
- Decide the `workshop.*` disposition — port surface or explicit retirement —
  and record the field-casing and namespace-number convention once.
- Paper-map a second executor onto the Normalized Run port before any freeze.
  Take at least one non-OpenCode executor and write down where its semantics
  diverge structurally: permission model shape, session-resumption guarantees,
  tool-result envelope, interrupt versus cancel, and whether an idle or
  completion signal is observable at all. This costs days rather than months
  and is the earliest available test of falsifier 1. Without it, the port's
  provider-neutrality is asserted from a sample size of one, which is the
  failure this RFC exists to prevent.

### Work package B — schema, simulator, and conformance foundation

- Select the IDL only after the Protobuf/JSON binding spike.
- Specify `protocol_id`, negotiation, authenticated actor binding,
  idempotency, revisions, errors, size limits, snapshots, cursors, and
  redaction.
- Prove commands, journals, replay, restart, and ambiguous-outcome behavior
  first with deterministic fake Project/Runtime, executor, and BrowserHost
  implementations.

### Work package C — bind the ordered local product slices

- Apply the smallest approved protocol subset required by continuity,
  Runtime policy/consent, central Project Threads, the HUD, and then Sweep.
- Preserve the Thread/Run distinction and existing connector/skill commitments
  from their owning charters; this RFC neither delays nor expands them.
- Use OpenWork headless mode only as a disposable interoperability lab.

### Work package D — qualify executor adapters

- When an ordered feature needs an executor, pin the OpenCode binary and SDK
  together behind the Normalized Run port and translator.
- Begin with the exact read-only governed outcome named by that feature's
  charter; live-tab automation, ambient shell/filesystem access, external
  writes, unattended work, and team services remain excluded unless separately
  ordered and approved.
- Qualify a second executor before claiming provider replaceability as a stable
  compatibility promise.

### Work package E — bind Helium host contracts

- After the existing Helium and BrowserHost gates, bind internal Project/Run
  surfaces through `dunton.client-project/1` and the separate
  `dunton.browser-host/1` seam.
- Introduce the browser-capability port only through an ordered charter after
  named-space, immutable-window, restricted-context, ordinary-browser-quality,
  and dual-authority lease proofs pass.
- Never load the OpenWork CDP plugin as production authority.

### Work package F — deferred background and remote ports

- Schedules, remote workers, sync, teams, managed inference, organization
  policy, and control-plane capability catalogues require their own feature
  ordering, threat models, and compatibility decisions.
- Any such work creates fresh bounded Runs and keeps Profile identity and
  browser history outside synchronization.
- Build competing team/control-plane features independently of OpenWork `/ee`
  unless a separate lawful reuse basis exists.

## Acceptance criteria

This RFC may be accepted only when reviewers agree that:

- Dunton, not OpenCode or Helium, owns Project/Thread/Run/Artifact identity;
- the independently versioned client-project, project-runtime, BrowserHost,
  Normalized Run, browser-capability, and deferred sync ports have unambiguous
  boundaries;
- the Runtime-owned adapter consumes executor events and commits normalized
  Dunton facts; the authenticated Project façade publishes only committed
  client projections;
- a UI can recover from snapshot plus cursor without a live executor stream;
- exact resume and terminal retry cannot be confused;
- commands have idempotency and revision semantics;
- every new envelope has an explicit `protocol_id`, and the legacy Native
  Messaging migration has a specified deterministic path, with its verification
  owned by Work package A's inventory rather than assumed at acceptance;
- Project Service/Runtime commits are crash-safe, their cross-authority sagas
  name their failure states, and the rule that every durable fact has one
  owning stream is agreed in principle — with the exhaustive family-by-family
  enumeration owned by the v1 freeze, not claimed here;
- Run Grant and Binding Use Grant names, schemas, revisions, expiry, revocation,
  and adapter projection are no longer ambiguous;
- Run Grants and Browser Leases cannot collapse into one broad approval;
- a lease becomes active only after the Runtime/Browser Core dual-authority
  handshake, and restart/renew/expiry behavior is conformed;
- no ordinary webpage can discover or invoke the Runtime or executor;
- DPPS portability and live Runtime delivery remain separate;
- the current build-free extension path has one mechanically synchronized
  representation, not a second hand-maintained protocol;
- a fake adapter and OpenCode adapter can pass the same core conformance suite;
- Browse Mode can operate with no agent worker or visible workspace; and
- adoption preserves the existing feature-index ordering authority.

## Falsifiers and revisit triggers

Revisit or reject this proposal if evidence shows that:

1. a provider-neutral Run cannot express the required semantics of two
   qualified executors without hiding materially different authority or
   recovery behavior;
2. the protocol still requires UI code to understand OpenCode session/event
   types or Browser Core internals;
3. snapshots plus replay cannot recover accurately without treating an
   executor database as canonical;
4. the Browser Lease model cannot support useful work without exposing raw
   DevTools, whole-Profile access, or arbitrary script execution;
5. the selected normative IDL and JSON binding repeatedly diverge or cannot be
   audited in the build-free extension;
6. protocol infrastructure blocks small product slices without yielding a
   measurable compatibility, recovery, or security benefit. This falsifier
   guards the largest risk in the proposal — building a protocol instead of a
   product — so it carries an explicit tripwire rather than a judgement call:
   if the ordered continuity work item has not shipped against the new port
   within one release cycle of Work package B completing, Work packages B and C
   halt and the scope returns for re-decision. The tripwire fires on elapsed
   delivery, not on anyone conceding that the infrastructure was excessive; or
7. rolling compatibility cannot fail safely when authority or side-effect
   semantics differ.

The response to a falsifier is to narrow or redesign the affected port, not to
make a vendor session or browser handle canonical by default.

## Deliberate non-goals

- Standardizing a public third-party Dunton ecosystem in the first release.
- Stabilizing DPPS v0.1 through this RFC.
- Defining all Project entity schemas or a complete collaboration protocol.
- Choosing the final Runtime implementation language or OS process topology.
- Embedding Electron or OpenWork as Dunton's product shell.
- Copying OpenWork's UI, workspace model, Den service, or enterprise code.
- Rebuilding Gmail, Docs, Sheets, Slack, Notion, CRM, or calendar interfaces.
- Making browser automation the first agent capability.
- Treating MCP, skills, plugins, natural-language commands, or installed
  extensions as ambient grants.
- Authorizing VS Code or Agent Host Protocol work parked by ADR-0008.
- Exposing a generic terminal, raw CDP, arbitrary filesystem, or whole Profile
  to an executor.

## Open questions for review

1. Should the normative IDL be Protocol Buffers with canonical JSON mapping,
   or should the binding spike select JSON Schema as the sole source?
2. What is the minimum durable retention for Run events after their portable
   summary and Artifacts are complete?
3. What exact mapping records a cross-Run Project change once in its Project
   stream while correlating the producing Run event without dual ownership?
4. Which local native transport best supports authenticated upgrade handoff on
   macOS, Windows, and Linux?
5. How should a Runtime expose reduced capability when a client is one
   supported generation behind without hiding a safety-relevant difference?
6. Which second executor provides the best proof that the protocol is not
   merely OpenCode renamed?

## Decision requested

The propositions below differ by an order of magnitude in cost, so they are
put to reviewers as two decisions rather than one bundle. Bundling them would
force a reviewer who doubts the port count to also reject the ownership model,
which is the cheapest and most useful part of this proposal.

### Decision A — ratify now

These are inexpensive, unblock the contract work that everything else waits on,
and none of them commits the project to building protocol infrastructure ahead
of product.

- **P1.** Dunton Protocol, not a provider SDK or browser implementation, is the
  stable product contract.
- **P2.** Project Service owns Project semantics/read models; Runtime owns
  trusted physical storage plus Runtime-owned Thread/Run/Grant/receipt records,
  privileged execution, policy, recovery, and adapter correlation; Browser
  Core owns browser identity and effects.
- **P3.** UI clients consume snapshots plus resumable Dunton events and never
  consume an executor stream directly.
- **P5.** Run Grant is the top-level per-Run authority envelope; Binding Use
  Grant is its subordinate Connection/Binding permission; exact Browser Leases
  remain distinct and conjunctive.
- **P6.** The first adapter is a version-pinned OpenCode integration behind the
  Agent Gateway, not an OpenCode-shaped Project model.

P5 is the critical path. The
[glossary](../GLOSSARY.md) currently defines `Grant` narrowly as permission to
use a named Connection through a Project Binding, while `Run Grant` is used
throughout that same glossary and in
[ADR-0024](../decisions/ADR-0024-central-project-threads.md) as the broad
per-Run envelope. The canonical entry and the working usage already disagree,
and no port can freeze while they do. Ratifying 5 authorizes the amendment.

Also adopted with Decision A: the governing invariants, the recovery contract,
the `run.prepare`/`run.start` split, the completion saga and its failure
states, the absence of `run.retry`, `outcome_unknown` as a first-class outcome,
and the dual-authority Browser Lease handshake. These are design commitments,
not compatibility promises, and they apply to every port from the start.

### Decision B — after Work package A reports

These are the expensive commitments. They should be decided against the
inventory rather than ahead of it, because the inventory determines the real
shape of both.

- **P4.** Client-project, project-runtime, BrowserHost, Normalized Run, and
  browser-capability are separate versioned ports with conformance suites;
  sync remains a separate future port with no major reserved here.
- **P7.** Each port receives an independent stable `/1` promise only after its
  schema, replay/security tests, rolling compatibility, and applicable adapter
  evidence pass; this RFC creates no umbrella v1.

Work package A must supply four inputs before Decision B is answerable: the
`workshop.*` disposition; the command families the ordered continuity and
Runtime-policy work items actually require; the second-executor paper mapping
that first tests provider-neutrality; and confirmation of which ports have a
counterparty on an independent release cycle, per
[Freeze order and the scope of versioning](#freeze-order-and-the-scope-of-versioning).
If that evidence shows fewer real compatibility boundaries than six, Decision B
should reduce the port count rather than preserve it out of symmetry.

## Required contract work if accepted

1. Record the accepted architectural decision in a new ADR.
2. Amend the Local Runtime, Agent Gateway, events/sync, browser-first, and
   permissions/egress architecture documents.
3. Create `docs/specs/dunton-protocol/` with independently versioned per-port
   IDL/schema sources, field and event registries, canonical JSON fixtures,
   limits, redaction rules, and compatibility policies.
4. Freeze the Project Service/Runtime inbox/outbox contract, Run Grant and
   Binding Use Grant schemas, Thread/Run stream-ownership table, and Browser
   Lease handshake/lifecycle before assigning any port a stable `/1` tag.
5. Migrate `packages/protocol` and `packages/browser-contracts` only through
   reviewed, tested mappings; do not hand-edit a divergent MV3 copy.
6. Add deterministic fake-executor, OpenCode-adapter, replay, BrowserHost, and
   rolling-version conformance harnesses.
7. Update the feature index and status ledger only when concrete delivery work
   is separately chartered and implemented.

## Primary references

### Dunton contracts

- [Dunton Project Constitution](../DUNTON.md)
- [ADR-0003: Dunton owns the canonical Project](../decisions/ADR-0003-dunton-owns-canonical-project.md)
- [ADR-0004: Profile, Project, View, and Run](../decisions/ADR-0004-profile-project-view-run.md)
- [ADR-0006: Steward and isolated Workers](../decisions/ADR-0006-steward-and-isolated-workers.md)
- [ADR-0007: shared native Runtime and capability broker](../decisions/ADR-0007-native-runtime-and-capability-broker.md)
- [ADR-0008: agent harness adapters](../decisions/ADR-0008-integrate-agent-harnesses.md)
- [ADR-0010: browser core and shared Project UI](../decisions/ADR-0010-browser-core-and-shared-ui.md)
- [ADR-0012: Profile-bound Browser Contexts](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [ADR-0023: bounded Coding Runs](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md)
- [ADR-0024: central Project Threads and tiered authority](../decisions/ADR-0024-central-project-threads.md)
- [ADR-0027: Helium as browser upstream](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)
- [System overview](../architecture/00-system-overview.md)
- [Domain model](../architecture/01-domain-model.md)
- [Local Runtime](../architecture/03-local-runtime.md)
- [Agent Gateway](../architecture/04-agent-gateway.md)
- [Permissions, security, and egress](../architecture/05-permissions-security-and-egress.md)
- [Events, sync, and branching](../architecture/06-events-sync-and-branching.md)
- [Browser-first platform architecture](../architecture/07-browser-first-platform.md)
- [Context and capability layers](../architecture/10-context-and-capability-layers.md)
- [DPPS v0.1 draft](../specs/dpps-v0.1/README.md)
- [DPPS events, Views, and sync](../specs/dpps-v0.1/07-events-views-and-sync.md)
- [DPPS Runs and agent interoperability](../specs/dpps-v0.1/08-runs-and-agent-interoperability.md)
- [Current feature ordering authority](../features/README.md)
- [Current Runtime protocol implementation](../../packages/protocol/src/runtime-protocol.js)
- [Current BrowserHost draft](../../packages/browser-contracts/src/index.ts)

### OpenWork implementation evidence

- [Current Electron desktop package](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/apps/desktop/package.json#L1-L57)
- [Headless web without Electron](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/README.md#L83-L128)
- [Embedded OpenWork Server in the desktop Runtime](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/apps/desktop/electron/runtime.mjs#L1909-L1950)
- [Prepared, exact OpenCode sidecar version](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/apps/desktop/scripts/prepare-sidecar.mjs#L213-L245)
- [Managed OpenCode child](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/apps/server/src/managed-opencode.ts#L147-L249)
- [Workspace-mounted OpenCode proxy](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/apps/server/src/server.ts#L898-L1450)
- [SDK client and SSE subscription](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/apps/app/src/react-app/kernel/global-sdk-provider.tsx#L89-L203)
- [Event reduction and snapshot reconciliation](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/apps/app/src/react-app/domains/session/sync/session-sync.ts#L670-L1058)
- [Subscription recovery and reconnect loop](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/apps/app/src/react-app/domains/session/sync/session-sync.ts#L1135-L1222)
- [Electron browser panel and CDP target bridge](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/apps/desktop/electron/browser-panel.mjs#L1-L166)
- [OpenWork mixed MIT/FSL licensing boundary](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/LICENSE#L1-L29)
- [OpenWork enterprise FSL terms](https://github.com/different-ai/openwork/blob/020fcc5442af88a7edff98f749eba5174122e1be/ee/LICENSE#L1-L90)
