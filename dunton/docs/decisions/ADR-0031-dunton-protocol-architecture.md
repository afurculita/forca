# ADR-0031: Dunton Protocol is the product contract — divided authority, normalized Runs, staged port freezes

- **Status:** Accepted in part, later-stage — Decision A ratified; Decision B deferred to Work package A
- **Date:** 2026-08-20
- **Source:** [RFC-0013](../rfcs/RFC-0013-stable-dunton-protocol-architecture.md)
  and the [OpenWork deep dive](../research/openwork-deep-dive/)

## Context

Dunton has already chosen its components: a Helium-derived Chromium substrate
([ADR-0027](ADR-0027-use-helium-as-dunton-browser-upstream.md)), a shared
native Runtime and capability broker
([ADR-0007](ADR-0007-native-runtime-and-capability-broker.md)), a separated
Browser Core and shared Project UI
([ADR-0010](ADR-0010-browser-core-and-shared-ui.md)), a provider-neutral Agent
Gateway ([ADR-0008](ADR-0008-integrate-agent-harnesses.md)), and Project, Run,
review, provenance, and portability as product truth
([ADR-0003](ADR-0003-dunton-owns-canonical-project.md),
[ADR-0004](ADR-0004-profile-project-view-run.md)).

What does not yet exist is the compatibility contract *between* those
components. Today there is a small JSON Native Messaging protocol and a drafted
BrowserHost type file. Those prove a useful seam. They are not a product-wide
stability, replay, negotiation, and conformance architecture.

The cost of leaving that gap is specific and predictable: whichever executor
ships first quietly defines what a Run is, which events the UI understands, how
recovery works, how permission requests are shaped, whether retries repeat side
effects, how browser targets are named, and which state becomes portable. That
turns an OpenCode session, a Chromium handle, or one UI cache into an
accidental source of truth — and turns a future executor swap or a second
client from an adapter into a migration.

The OpenWork codebase is the useful evidence here precisely because it is
honest about the shape: an embedded server inside the desktop Runtime, a
version-pinned OpenCode sidecar, an SSE subscription with snapshot
reconciliation and a reconnect loop, and a CDP target bridge. It shows both
that the topology works and where a provider's vocabulary starts leaking into
the product's.

## Decision

### The boundary

> **Dunton Protocol is the product contract. Helium, OpenCode, the UI, and
> future cloud services are replaceable implementations behind it.**

### Decision A — ratified now

Five propositions are accepted. They are inexpensive, they unblock the contract
work everything else waits on, and none of them commits the project to building
protocol infrastructure ahead of product.

| # | Proposition | Status |
| --- | --- | --- |
| **P1** | Dunton Protocol — not a provider SDK or a browser implementation — is the stable product contract. | **Ratified** |
| **P2** | Project Service owns Project semantics and read models; Runtime owns trusted physical storage, Runtime-owned Thread/Run/Grant/receipt records, privileged execution, policy, recovery, and adapter correlation; Browser Core owns browser identity and effects. | **Ratified** |
| **P3** | UI clients consume snapshots plus resumable Dunton events, and never consume an executor stream directly. | **Ratified** |
| **P5** | Run Grant is the top-level per-Run authority envelope; Binding Use Grant is its subordinate Connection/Binding permission; exact Browser Leases stay distinct and conjunctive. | **Ratified — critical path** |
| **P6** | The first adapter is a version-pinned OpenCode integration behind the Agent Gateway, not an OpenCode-shaped Project model. | **Ratified** |

Also adopted with Decision A, as design commitments rather than compatibility
promises, applying to every port from the start: the thirteen governing
invariants, the recovery contract, the `run.prepare`/`run.start` split, the
completion saga and its failure states, the **absence of `run.retry`**,
`outcome_unknown` as a first-class outcome, and the dual-authority Browser
Lease handshake.

**P5 is the critical path because the corpus currently contradicts itself.**
[GLOSSARY.md](../GLOSSARY.md) defined `Grant` narrowly as permission to use a
named Connection through a Project Binding, while `Run Grant` is used
throughout that same glossary and in
[ADR-0024](ADR-0024-central-project-threads.md) as the broad per-Run envelope.
No port can freeze while the canonical entry and the working usage disagree.
Ratifying P5 authorises the amendment, which this ADR's fan-out applies.

### Decision B — deferred to Work package A

| # | Proposition | Status |
| --- | --- | --- |
| **P4** | Client-project, project-runtime, BrowserHost, Normalized Run, and browser-capability are separate versioned ports with conformance suites; sync stays a future port with no major reserved. | **Deferred** |
| **P7** | Each port earns an independent stable `/1` promise only after schema, replay/security tests, rolling compatibility, and adapter evidence pass; this ADR creates no umbrella v1. | **Deferred** |

These are the expensive commitments, and they should be decided against an
inventory rather than ahead of one. Work package A must supply four inputs
before Decision B is answerable:

1. the `workshop.*` disposition;
2. the command families the ordered continuity and Runtime-policy work items
   actually require;
3. the second-executor paper mapping that first tests provider-neutrality; and
4. confirmation of which ports have a counterparty on an independent release
   cycle.

**If that evidence shows fewer real compatibility boundaries than six, Decision
B reduces the port count rather than preserving it for symmetry.** Deferral is
not a soft yes.

### Divided authority and the crash boundary

Project Service is the logical owner of Project schemas, invariants, and read
models. Runtime is the trusted physical owner of the portable Project store and
the Runtime-owned Thread, Run, Run Grant, and receipt records. They may be
modules in one process or separate components behind authenticated IPC, but
**never two competing sources of truth**. Browser Core independently owns
browser identity, navigation, target validity, and effects.

Preparation and launch are separate crash-safe transactions:

```text
run.prepare
  validate Project command and expected revision
    -> atomically persist queued Run + Grant decision + idempotency outcome
       + outbox event
      -> publish committed Dunton event / update read model
      -> do not launch

run.start
  revalidate queued Run + exact input/base + current Grant
    -> atomically persist launch intent/claim + idempotency outcome + outbox event
      -> supervisor claims that exact intent and launches at most one execution
        -> persist confirmed process/session identity and run.started
```

A split deployment uses durable inbox/outbox records and idempotent
acknowledgement — never a distributed in-memory transaction. The supervisor
reconciles an unacknowledged launch claim after a crash *before* it may retry,
so an ambiguous spawn never produces a second execution.

The Runtime-local execution journal is authoritative for live Run transitions.
The portable Project event log is a separate, policy-filtered audit and
interchange record. An explicit mapping may copy a committed fact between them
with preserved causation; **the two logs are not aliases, and an executor
stream is neither one**.

Ordinary web pages never receive a Runtime endpoint, bearer token, pipe handle,
BrowserHost object, OpenCode credential, or event subscription. Privileged
internal pages receive only typed client read models and commands.

### Snapshots repair; streams deliver

A client must be able to reconstruct state without an uninterrupted live
connection. Streams make clients timely; snapshots and durable records make
them correct. An executor event is **input to an adapter** — it is not a Dunton
event until it has been normalized, redacted, validated, and recorded.

Unknown commands are rejected. Unknown event types cannot trigger a side effect
or imply consent. Fail-closed handling of unknown input, one owning stream per
durable fact, conjunctive authority, and the recovery contract apply to every
port from day one, regardless of freeze status.

### Freeze order is staged by real skew, not symmetry

| Port | Independent release cycles today | Obligation now |
| --- | --- | --- |
| `dunton.client-project` | **Yes** — the extension is reviewed and distributed separately from the native host | Full: negotiation, independent major, rolling compatibility, full conformance |
| `dunton.normalized-run` | **Yes** — an executor is released by a third party on its own schedule | Full |
| `dunton.browser-host` | No — ships inside one Helium build | Contract and conformance now; wire majors when a second consumer exists |
| `dunton.project-runtime` | No — may be one in-process typed call | Commit contract and transaction conformance only |
| `dunton.browser-capability` | No — same build, not yet built | Deferred to its ordered charter |
| `dunton.sync` | Not applicable | Deferred; **no major reserved** |

`dunton.client-project` freezes first: it carries the only unavoidable skew
today, it is the port the legacy Native Messaging adapter must migrate, and an
ordered work item already depends on it.

### One wire discriminator, and an explicit legacy adapter

Every request, response, one-shot message, and stream frame in a newly frozen
port carries `protocol_id`, `protocol_major`, `message_type`, `message_id`,
`correlation_id` where applicable, and `payload`. A stored event keeps its own
`schema_version`; the transport frame also identifies the port. **A bare
`{ version: 1 }` is never enough to select a contract.**

The current Native Messaging `{ version: 1 }` format is accepted only by an
explicit legacy adapter recognising its exact existing shapes. New messages
without `protocol_id` fail closed — no heuristic guesses their protocol. The
adapter also bridges a convention mismatch: the shipped seam uses camelCase
(`requestId`) and plural namespaces (`projects.list`), while this ADR's grammar
is snake_case with singular aggregates. **Work package A records that
convention decision explicitly**, because settling it is nearly free before a
freeze and permanent after one.

### Adapter types stop at the adapter

OpenCode SDK objects, Chromium pointers, CDP ids, provider credentials, and
local absolute paths do not enter the canonical domain protocol. Content
derived from a page keeps its origin and trust label through every adapter and
cannot become a command, permission, Run Grant, or policy instruction merely by
telling an executor to act.

### Portable and live protocols stay distinct

DPPS records durable, policy-permitted Project meaning. Runtime transport
frames and host-local adapter state are **not portable merely because they were
observed**. The protocol records visible messages, declared plans, tool
proposals and results, decisions, artifacts, evidence, and errors — it does not
require or persist private chain-of-thought.

### Browse remains a complete browser

Opening Dunton, a page, a Project, or a panel does not start a model, inspect
the page, or acquire a browser lease. Agent UI and workers disappear when no
work is requested. This invariant is load-bearing for
[ADR-0029](ADR-0029-development-sessions-and-feature-verification-runs.md)'s
agent surface and for ADR-0024's Thread tiers.

### RFC-0013 open questions — carried, not closed

| # | Question | Disposition |
| --- | --- | --- |
| 1 | Protobuf with canonical JSON mapping, or JSON Schema alone? | **Open — binding spike in Work package B.** No encoding is ratified here. |
| 2 | Minimum durable retention for Run events after the portable summary and Artifacts are complete? | **Open — Work package B**, jointly with the redaction and limits registry. |
| 3 | How is a cross-Run Project change recorded once while correlating the producing Run event without dual ownership? | **Open — Work package A**, and it is a precondition for the event-family ownership table. |
| 4 | Which local native transport best supports authenticated upgrade handoff across macOS, Windows, and Linux? | **Open — Work package B.** Transport is a binding, so this cannot change semantics. |
| 5 | How should a Runtime expose reduced capability to a client one generation behind without hiding a safety-relevant difference? | **Open — Work package B**, bound to the negotiation tests. |
| 6 | Which second executor best proves the protocol is not OpenCode renamed? | **Open — Work package A** supplies the paper mapping; a Codex adapter is the leading candidate but is not selected here. |

## Consequences

- This ADR creates **no delivery-queue item, no DPPS change, no queue change,
  no frozen wire schema, and no implementation commitment**. The feature index
  and status ledger change only when concrete delivery work is separately
  chartered.
- `docs/specs/dunton-protocol/` is authorised as the home for independently
  versioned per-port IDL/schema sources, field and event registries, canonical
  JSON fixtures, limits, redaction rules, and compatibility policies. It does
  not exist yet and is created by Work package B.
- The **glossary is amended** so `Grant` names the family, `Run Grant` is the
  per-Run envelope, and `Binding Use Grant` is the subordinate
  Connection/Binding permission. This resolves a live contradiction with
  ADR-0024 and is a precondition for any freeze.
- Work packages A–F replace product phases as the unit of protocol work:
  A inventory and authority map; B schema, simulator, and conformance
  foundation; C bind the ordered local product slices; D qualify executor
  adapters; E bind Helium host contracts; F deferred background and remote
  ports.
- Before any port receives a stable `/1` tag, four artefacts must be frozen:
  the Project Service/Runtime inbox/outbox contract, the Run Grant and Binding
  Use Grant schemas, the Thread/Run stream-ownership table, and the Browser
  Lease handshake and lifecycle.
- `packages/protocol` and `packages/browser-contracts` migrate only through
  reviewed, tested mappings. **A divergent hand-edited MV3 copy is prohibited.**
- Deterministic fake-executor, OpenCode-adapter, replay, BrowserHost, and
  rolling-version conformance harnesses are required deliverables of Work
  package B, not optional hardening.
- [ADR-0029](ADR-0029-development-sessions-and-feature-verification-runs.md)'s
  agent surface is explicitly gated on `dunton.normalized-run` freezing; its
  first stage ships as a native Agent Gateway adapter.

## What this does not change

- [ADR-0003](ADR-0003-dunton-owns-canonical-project.md) and
  [ADR-0004](ADR-0004-profile-project-view-run.md): Dunton owns the canonical
  Project, and the four primitives are unchanged. The protocol carries the
  existing domain model; it introduces no new peer primitive.
- [ADR-0005](ADR-0005-local-first-portable-folder.md) and DPPS v0.1: the
  portable format is untouched, and transport frames never become portable
  records.
- [ADR-0006](ADR-0006-steward-and-isolated-workers.md): Steward and isolated
  Worker Runs keep their separation; the protocol describes it rather than
  redefining it.
- [ADR-0007](ADR-0007-native-runtime-and-capability-broker.md): the broker
  remains the capability authority; the browser-capability port is a deferred
  description of an existing boundary.
- [ADR-0008](ADR-0008-integrate-agent-harnesses.md): harness integration over
  reimplementation stands, and the VS Code / Agent Host Protocol adapter stays
  parked on its own gate.
- [ADR-0010](ADR-0010-browser-core-and-shared-ui.md): shared UI still receives
  no raw browser objects.
- [ADR-0024](ADR-0024-central-project-threads.md): Thread tiers and their
  receipts are unchanged; P5 aligns the vocabulary they already use.
- The current delivery queue, the Dunton for Chrome MVP permission posture, and
  every product surface.
