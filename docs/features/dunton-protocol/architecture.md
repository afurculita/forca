---
title: Dunton — Dunton Protocol — architecture
type: architecture
app: dunton
feature: dunton-protocol
status: draft
date: 2026-08-20
surface: platform
---

# Architecture — Dunton Protocol

This document specifies the seams
[ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md) ratified,
and marks precisely where Work package A must decide rather than assume. It
does not fork the platform contracts:
[Local Runtime](../../architecture/03-local-runtime.md),
[Agent Gateway](../../architecture/04-agent-gateway.md),
[permissions and egress](../../architecture/05-permissions-security-and-egress.md),
[events and sync](../../architecture/06-events-sync-and-branching.md),
[browser-first platform](../../architecture/07-browser-first-platform.md).

## 1. Authority split

| Owner | Owns | Never owns |
| --- | --- | --- |
| Project Service | Project schemas, invariants, domain semantics, canonical read models | Physical storage, execution, policy |
| Runtime | Trusted physical portable storage; Thread/Run/Grant/receipt records; live Run journaling; policy, capability, credential, egress, audit brokers; recovery; adapter correlation | Project semantics |
| Browser Core | Browser identity, target validity, navigation, effects | Project or Run authority |

One logical local authority, never two competing sources of truth. A renderer
or executor cache is only a projection. UI and executors exercise granted
capabilities; they hold no authority and receive no raw credentials.

## 2. The commit boundary

`run.prepare` and `run.start` are separate crash-safe transactions. Preparation
persists a queued Run, the Grant decision, the idempotency outcome, and an
outbox event atomically, then publishes — and does **not** launch. Launch
revalidates the queued Run, its exact input and base, and the current Grant,
persists a launch intent/claim atomically, and only then may the supervisor
claim that exact intent and start at most one execution.

The rule that makes this safe: **the supervisor reconciles an unacknowledged
launch claim after a crash before it may retry.** Without that, an ambiguous
spawn produces a second execution, which is the failure this whole split exists
to prevent.

Split deployments use durable inbox/outbox records and idempotent
acknowledgement — never a distributed in-memory transaction.

## 3. Two logs

| Log | Authority | Scope |
| --- | --- | --- |
| Runtime-local execution journal | Authoritative for live Run transitions | Host-local, not portable |
| Portable Project event log | Audit and interchange record | Policy-filtered, portable |

An explicit mapping may copy a committed fact between them with preserved
causation. **They are not aliases, and an executor stream is neither one.**

*Open (Work package A):* the exact mapping that records a cross-Run Project
change once in its Project stream while correlating the producing Run event
without dual ownership. This is a precondition for the event-family ownership
table.

## 4. Ports and freeze order

Independent versioning is repaid only where two implementations ship on cycles
that cannot be coordinated:

| Port | Skew today | Obligation now |
| --- | --- | --- |
| `dunton.client-project` | Yes — extension reviewed and distributed separately | Full; **freezes first** |
| `dunton.normalized-run` | Yes — third-party executor release cycle | Full |
| `dunton.browser-host` | No — one Helium build | Contract and conformance; wire majors when a second consumer exists |
| `dunton.project-runtime` | No — may be one in-process call | Commit contract and transaction conformance only |
| `dunton.browser-capability` | No — same build, not yet built | Deferred to its ordered charter |
| `dunton.sync` | N/A | Deferred; no major reserved |

**This table remains a proposal except for the BrowserHost boundary.** Work
package E owns its contract and conformance; an independent stable wire major
waits for a second consumer. Work package A may still reduce the remaining port
set.

## 5. Wire discriminator

Every request, response, one-shot message, and stream frame in a frozen port
carries `protocol_id`, `protocol_major`, `message_type`, `message_id`,
`correlation_id` where applicable, and `payload`. A stored event keeps its own
`schema_version`.

The shipped seam diverges in two ways the legacy adapter must bridge: casing
(`requestId` versus `request_id`) and pluralisation (`projects.list` versus a
singular aggregate). *Open (Work package A):* which convention wins. It is
nearly free to settle before a freeze and permanent after one.

## 6. Authority is conjunctive

Run Grant (parent) ∧ Runtime policy ∧ Browser Lease (where applicable). A
Binding Use Grant is subordinate to its Run Grant. A Run Grant cannot be
silently broadened, extended, or reinterpreted mid-Run.

## 7. Fail-closed rules that apply before any freeze

These are design commitments, not compatibility promises, and they bind every
port from day one regardless of freeze status:

1. Unknown commands are rejected.
2. Unknown event types trigger no side effect and imply no consent.
3. One owning stream per durable fact.
4. Adapter types stop at the adapter.
5. Page-derived content keeps its origin and trust label through every adapter
   and can never become a command, permission, Grant, or policy instruction.
6. There is no `run.retry`; `outcome_unknown` is a first-class outcome.

## 8. Work package sequence

```text
A inventory + authority map   ──►  answers Decision B (may reduce port count)
        │
        ▼
B schema, simulator, conformance  ──►  docs/specs/dunton-protocol/
        │
        ├──► C bind ordered local slices   (client-project freezes first)
        ├──► D qualify executor adapters   (fake executor + pinned OpenCode)
        ├──► E bind Helium host contracts  (browser-host, browser-capability)
        └──► F deferred background/remote ports
```

A is the only package with no gate. Everything else waits on B's foundation.
