---
title: Project Attention Projection and Observed External Agent Sessions
type: rfc
surface: platform
status: draft
date: 2026-08-17
review: claude-review-requested
series: RFC-0002
---

# RFC-0002: Project Attention Projection and Observed External Agent Sessions

> **Status:** Draft — review requested. This RFC authorizes no new ADR, DPPS
> change, delivery-queue change, or implementation. The Project attention
> presentation baseline it references is now governed by
> [Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md),
> accepted through RFC-0003; this RFC remains draft for observed external-session
> attachment and later delivery choices. Any new durable/portable model or
> authority change still needs its own accepted decision and charter.

> **Reviewer response:** Select one option for each decision below, for example
> **D1-A, D2-A, D3-A, D4-A, D5-A**; or record an objection against a specific
> invariant or acceptance criterion. Recommended options are marked.

> **Review scope after RFC-0003:** D1–D3 remain here as compatibility context
> for a future external-session adapter; they do not reopen the accepted
> attention presentation contract. D4–D5 remain the live decisions in this
> draft.

## Executive proposal

Herdr validates a useful user need: people running parallel agents need to
know what requires attention without abandoning their current tools. Dunton
should apply that insight in its own shape:

> Herdr can coordinate persistent agent sessions. Dunton remains the durable,
> reviewable Project context around them.

This RFC separates two related but independent proposals:

1. A deterministic **Project Attention projection** that makes a Project's
   next meaningful action clear at re-entry.
2. A later, optional **observed external-session attachment** — initially
   Herdr — that can contribute local, provenance-bearing signals to that
   projection.

The recommended direction is to validate the first without depending on the
second, and to defer any Herdr observer until Dunton's existing consent, Run,
review, receipt, and recovery foundations are established.

## Scope

This RFC asks whether Dunton should:

- derive a compact Project Resume and Attention projection from durable
  Project events and receipts;
- keep Project roll-up, Attention items, Dunton Run lifecycle, and observed
  external-session state as distinct layers;
- later support an explicit, device-local, read-only Herdr session attachment;
  and
- preserve the current delivery sequence while identifying the gates for a
  future adapter or compatibility spike.

It deliberately does **not** define or authorize:

- a new core primitive, DPPS schema, portable Attention queue, or migration;
- a generic terminal, session manager, agent fleet dashboard, or agent desk;
- automatic terminal/process discovery, remote/SSH observation, terminal
  control, or session launching;
- automatic Project-context import, browser/file/credential access, egress,
  output merge, or external write;
- the conversion of an already-running external session into a governed
  Dunton Run; or
- an unreviewed plugin marketplace or executable third-party adapter system.

## Context

The research note on Herdr found a strong public response to a narrow value
proposition: identifying which parallel agent is blocked, finished, or waiting
for a person. Its current public metrics are useful top-of-funnel evidence,
not proof of retention, revenue, or enterprise adoption. See
[Herdr analysis and Dunton implications](../research/2026-08-17-herdr-analysis-and-dunton-implications.md).

Dunton already contains the relevant product and architecture direction:

- The Resume answers what changed, what is blocked, what needs attention, and
  the best next action; the Attention Inbox admits only review-worthy events.
- The Agent Gateway reserves a future, explicitly selected Herdr attachment for
  source-labelled status and attention after its compatibility/threat-model
  gate. Raw output remains outside canonical Project state until an ordinary
  explicit capture; no session is treated as a complete Dunton Run.
- The first reviewed Run is intentionally Sweep, not a generic coding-agent
  or terminal platform.

The opportunity is therefore a refinement, not a new product pillar. The fast
Dunton demonstration remains: return to a Project and know what to do. It is
not: watch a grid of agents work.

## Decision options

### D1 — Product direction

| Option | Direction | Benefits | Costs and risks |
| --- | --- | --- | --- |
| **A — recommended** | Preserve the accepted Project Attention presentation contract independently; later add a narrow read-only external-session observer. | Tests the re-entry job directly; preserves Dunton's Project-first differentiation; keeps external agents replaceable. | Less visually dramatic than an agent dashboard; Herdr integration arrives later. |
| B | Preserve Project Attention only and explicitly defer all Herdr work. | Lowest integration and security risk; fastest way to validate whether re-entry alone matters. | Loses an early opportunity to test agent-session signals and cross-tool continuity. |
| C | Make a managed agent desk/session controller a near-term product surface. | Strongest visual similarity to Herdr and potentially fastest agent-centric demo. | Re-centers the product on agent activity; requires much broader authority, recovery, and security contracts. Not recommended. |

### D2 — Read-model persistence and disposition

| Option | Model | Benefits | Costs and risks |
| --- | --- | --- | --- |
| **A — recommended** | A Runtime-derived, materialized Resume/Attention read model over canonical Project facts. Source events and receipts remain canonical; initial seen, snooze, and dismiss effects may remain device-local. | No DPPS schema or migration now; deterministic rebuild after restart; avoids a second Brief or canonical status system. | Initial dispositions do not automatically synchronize across devices. |
| B | Portable Project-owned AttentionItem records with lifecycle and disposition. | Strong future multi-device consistency and explicit history. | Requires DPPS schema, validator, examples, migration, deduplication, stale-item, export/import, and conflict decisions. |
| C | A model-generated Steward decides what needs attention from the start. | Potentially richer synthesis. | Couples the re-entry proof to consent, egress, cost, model error, and opaque classification before deterministic value is proven. |

### D3 — Status taxonomy and layering

| Option | Model | Benefits | Costs and risks |
| --- | --- | --- | --- |
| **A — recommended** | Retain the existing Project roll-up vocabulary: **quiet**, **monitoring**, **working**, **decision required**, and **result ready**. Treat blocked, failed, stale, and permission-needed as a reason or health condition on an item/source, not new Project roll-up states. | Avoids a third competing state machine; matches existing Project Home and switcher work. | Requires an explicit mapping and disciplined wording in all surfaces. |
| B | Adopt a new universal vocabulary such as quiet, working, needs input, result ready, and blocked. | Feels compact and agent-oriented. | Conflicts with existing Project and Run contracts unless several specifications and UI surfaces are changed together. |
| C | Show only a generic attention badge; do not expose a Project roll-up. | Smallest new contract. | Weakens orientation and the one-glance re-entry value Herdr demonstrates. |

### D4 — Delivery placement

| Option | Placement | Benefits | Costs and risks |
| --- | --- | --- | --- |
| **A — recommended** | Preserve the authoritative delivery queue. This RFC schedules nothing. After the trusted Chrome loop, policy/consent, HUD, and Sweep gates, decide through a feature charter whether deterministic Attention is the next narrow slice; Herdr remains a Phase 4 interoperability candidate. | Does not silently reorder the current continuity → policy/consent → HUD → Sweep sequence. | Defers a tempting demo and requires a later explicit scheduling decision. |
| B | Insert deterministic Project Attention directly after the continuity loop. | Fastest direct test of the attention hypothesis. | Explicitly changes the authoritative feature queue and risks delaying Runtime trust foundations. |
| C | Defer both Attention and Herdr work until after a broad agent platform exists. | Minimal immediate planning work. | Delays learning about Dunton's strongest re-entry hypothesis and encourages overbuilding orchestration first. |

### D5 — External-session scope

| Option | Scope | Benefits | Costs and risks |
| --- | --- | --- | --- |
| **A — recommended eventual scope** | A user-selected, local, read-only observed-session attachment after the gates in D4. It imports allow-listed status metadata only. | Tests useful session signals without granting authority or making the session canonical. | Requires adapter compatibility, identity, freshness, and recovery proof. |
| B | A compatibility and threat-model spike only; make no product attachment promise yet. | Produces evidence before choosing an adapter shape. | Delays direct user value and may produce no reusable surface. |
| C | Start, message, pause, approve, interrupt, or otherwise control Herdr sessions from Dunton. | More complete agent-management experience. | Requires a much stronger executor, permission, lifecycle, and recovery contract. It is future work, not an extension of this RFC. |

### Recommended package

Select **D1-A, D2-A, D3-A, D4-A, and D5-A** as the target direction, with a
D5-B compatibility/threat-model spike required before any D5-A product
attachment is chartered. This preserves the existing roadmap while making the
future choice explicit.

## Proposed model and invariants

### The four layers remain distinct

| Layer | Purpose | Authority and durability | Example states |
| --- | --- | --- | --- |
| Project roll-up | One compact answer to “what is the posture of this Project?” | Derived from Project facts; not a new canonical Project field in the recommended option. | quiet, monitoring, working, decision required, result ready |
| Attention item | A reason the person may need to act, with evidence and one safe next action. | Derived from source facts; initial disposition may be Runtime-local. Routine events remain in the timeline. | permission needed, confirmed blocker, review ready, source unavailable |
| Dunton Run | A bounded, granted, reviewable execution branch. | Durable Run lifecycle and audit record under Dunton authority. | queued, preparing, working, blocked, reviewing, completed |
| Observed external session | A read-only local observation of an external process. | Device-local adapter attachment; external process remains outside Dunton authority. | adapter-reported status plus fresh, stale, unavailable, or detached health |

The Project roll-up can summarize the other layers, but it must not flatten
them. In particular:

- A fresh external-session observation may contribute a source-labelled
  **monitoring** presentation, or **decision required** when it names a human
  decision; it never creates Project **working**, which requires a
  Runtime-confirmed Run lifecycle.
- A Run's **blocked** lifecycle state may create a Project **decision required**
  attention item with the concrete block reason.
- **Result ready** requires Runtime-confirmed Run termination plus an
  addressable Change Set or Artifact receipt validated against the expected
  revision and policy. An agent-reported completion is an unverified claim,
  not **result ready**.
- If a source fact can no longer be verified, its presentation becomes
  **decision required — unverified since <time>**. It may not persist as
  confident **monitoring**, **working**, or **result ready**.
- No item is admitted only because background activity exists. It must name
  why the person needs to act.

### Project Attention projection

Under D2-A, the Runtime derives the Resume and attention candidates from
canonical Project events, receipts, and known bounded Run state. The
projection must not create a second Project Brief or hide the sources on which
it relies.

Every surfaced item needs:

- a source reference and source kind;
- a last verified time, plus freshness/health;
- a concise reason it matters;
- evidence or a safe route to inspect the underlying source; and
- one safe recommended next action.

Facts resolve by the product attention contract's provenance tiers: a lower
tier never overrides a higher one, and genuine conflicts remain visible as
discrepancies with their sources and timestamps. The Runtime may add
deterministic tie-breaking only after applying that rule. Routine activity
remains visible only in the timeline. Snooze or dismiss affects the local
projection and never erases a source event, pauses a Run, approves a request,
or changes an external agent.

Calculating or opening the projection performs no model call, cloud egress,
browser read, process control, or implicit Project-context capture.

### Observed external-session attachment

Under D5-A, an observed session is a device-local attachment, not a new core
primitive, portable Binding, Project, View, or Run.

The first supported attachment would be Herdr only when a compatibility spike
establishes a documented, authenticated local observation path. The user must
explicitly select both the local Herdr source and the session to associate
with one Project. Dunton must not scan terminals, start Herdr, infer a Project
from a directory, or attach a session automatically.

Allowed observation fields in the first product attachment are limited to:

- an opaque local source/session reference;
- a user-visible external-session label;
- adapter and source compatibility version;
- adapter-reported status and a bounded attention reason;
- last-verified time, freshness/health, and confidence; and
- a safe external route that opens the source in Herdr, if the user requests
  it.

The initial attachment excludes raw terminal text, commands, paths, process
identifiers, credentials, browser state, and arbitrary output. Those may not
enter canonical Project state, an export, model context, or a Run Grant by
default. A later, separately specified user action may explicitly capture a
selected result as a Resource or Artifact through normal provenance, consent,
and review policy.

An external session can never be retroactively upgraded into a Dunton Run. A
Run Grant can govern only a new Dunton-executed Run. If a person wants governed
work, they start a new bounded Run with explicit selected context, capabilities,
and review — potentially informed by the observed session, but never
inheriting its authority.

### Attachment recovery, boundaries, and portability

- Source endpoint, session identifier, terminal details, output cursor, host,
  and discovery data remain device-local. They are omitted from portable
  Project state and require explicit reattachment after import or relocation.
- Session disappearance, incompatible adapter/source version, malformed or
  unauthenticated data, ID reuse, and endpoint loss fail closed to a visible
  unavailable or detached condition. No attachment may silently retarget.
- Detaching removes only Dunton's local association. It never kills, pauses,
  approves, sends to, or deletes work in Herdr.
- The first attachment is local-only. SSH, tunnels, remote hosts, and
  automatic discovery are excluded pending a separate threat model.
- Herdr/plugin-reported information is untrusted observation data. It must be
  visibly attributed to its adapter/source and carry freshness and confidence.

## Consequences

### Benefits

- Strengthens Dunton's most legible job: returning to a Project and knowing
  what matters next.
- Makes parallel work visible without making agent activity the product's
  center of gravity.
- Preserves Dunton's canonical Project, Run Grant, review, receipt, consent,
  and local-first boundaries.
- Lets users retain existing terminal-agent habits while Dunton remains
  provider-neutral.
- Provides a path to validate the Herdr insight with a narrow, reversible
  attachment rather than a broad executor platform.

### Costs and proof debt

- A deterministic projection needs documented candidate tie-breaking after the
  accepted provenance precedence, freshness thresholds, source-health
  semantics, local disposition retention, and false-positive measurement.
- A Herdr observer needs an API/version compatibility matrix, local pairing
  model, session identity/reuse proof, polling/subscription behavior, recovery
  rules, fixtures, and clear person-facing limitations.
- Status labels from external tools may be incomplete or misleading; no
  external status can become a security claim or a substitute for Dunton
  review.
- A portable AttentionItem or external-session Binding would add schema and
  synchronization work; neither should be smuggled into the first slice.

## Acceptance criteria for a later charter

### Project Attention / Resume

1. Given the same Project events and receipts, the Runtime produces the same
   projected Resume after restart and rebuild.
2. Each surfaced item contains source, time, freshness, reason, evidence
   route, and one safe next action.
3. Multiple candidates apply provenance precedence before deterministic
   tie-breaking: a lower tier never overrides a higher one, and genuine
   conflicts remain visible as discrepancies. Routine activity does not enter
   the Attention surface.
4. Snooze/dismiss has a defined local effect and expiry without deleting or
   mutating the underlying source.
5. A stale, unavailable, or unknown source visibly degrades to `decision
   required — unverified since <time>`; it never appears silently current,
   `monitoring`, `working`, or `result ready`.
6. The feature records only local product-quality measures: time to first
   meaningful action, accepted/snoozed/dismissed items, stale items, and
   false positives. It does not imply default content telemetry.

### Herdr observer

1. A person explicitly selects the local source and session; no terminal
   scanning, directory inference, or session launch occurs.
2. Unsupported, malformed, unauthenticated, stale, disconnected, or
   session-reused observations fail closed with a recoverable state.
3. The adapter accepts only an allow-listed observation payload and cannot
   send messages, approve, pause, interrupt, browse, write files, use
   credentials, or inherit a Dunton Run Grant.
4. No raw terminal output, path, secret, or external-agent artifact reaches
   canonical Project state, export, or model context by default.
5. Detach and recovery are explicit, traceable, and never affect the external
   Herdr session.
6. Fixture tests cover fresh monitoring, a decision-required blocked claim,
   an unverified completion claim, stale/unverified, incompatible, malformed,
   disconnected, and session-reuse cases.

## Changes required only after an accepted direction

This RFC changes no document or implementation contract by itself. If the
recommended package is accepted, the next artifacts should be deliberately
separate:

1. A feature charter decides whether and when to implement the deterministic
   Attention projection without silently changing the feature queue.
2. An ADR decides any durable or portable attention/disposition model only if
   evidence shows the derived local projection is insufficient.
3. A Herdr compatibility/threat-model spike establishes pairing, API/version,
   session identity, payload allow-list, source-health, and recovery facts.
4. A later Agent Gateway/feature charter can authorize a read-only attachment
   only after the spike and the existing policy, Run, receipt, and recovery
   gates are proven.
5. Any session control, raw-output retention, remote observation, or
   external-session-to-Run relationship requires a separate proposal.

## Questions for review

1. Is D1-A sufficiently differentiated from an agent fleet dashboard, or
   should D1-B defer Herdr entirely until more re-entry evidence exists?
2. Does D2-A correctly keep attention as a deterministic read model rather
   than a second canonical Brief or Project status system?
3. Is D3-A's mapping clear enough to prevent Project posture, attention
   reasons, Run lifecycle, and external-source health from becoming competing
   state machines?
4. Is the D4-A delivery gate conservative enough, especially the requirement
   not to advance Herdr ahead of the trusted Chrome loop, policy/consent, HUD,
   and Sweep?
5. Is D5-A's local read-only allow-list narrow enough? What additional
   pairing, authentication, compatibility, or prompt-injection evidence would
   be required before it is safe to charter?
6. Should an external session attach to only one Project at a time in the
   initial design, or may a user explicitly associate it with multiple
   Projects while retaining separate provenance?
7. Are local snooze/dismiss semantics adequate before cross-device Project
   collaboration exists, or is portable disposition an immediate product need?

## Related

- [Herdr analysis and Dunton implications](../research/2026-08-17-herdr-analysis-and-dunton-implications.md)
- [Requests for comments](README.md)
- [RFC-0003: Project Attention and Review Packets](RFC-0003-project-attention-and-run-review.md)
- [ADR-0003: Dunton owns canonical Project state](../decisions/ADR-0003-dunton-owns-canonical-project.md)
- [ADR-0004: Separate Profile, Project, View, and Run](../decisions/ADR-0004-profile-project-view-run.md)
- [ADR-0006: Steward and isolated Workers](../decisions/ADR-0006-steward-and-isolated-workers.md)
- [ADR-0007: Native Runtime and capability broker](../decisions/ADR-0007-native-runtime-and-capability-broker.md)
- [ADR-0008: Integrate agent harnesses](../decisions/ADR-0008-integrate-agent-harnesses.md)
- [ADR-0013: Workshop capabilities are declarative and Project-local](../decisions/ADR-0013-declarative-project-workshop.md)
- [Agent Gateway](../architecture/04-agent-gateway.md)
- [Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md)
- [Runs, review, and merge](../product/05-runs-review-and-merge.md)
- [Implementation sequence](../roadmap/00-implementation-sequence.md)
