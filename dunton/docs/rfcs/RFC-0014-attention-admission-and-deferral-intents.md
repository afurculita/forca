---
title: Attention Admission and Deferral Intents
type: rfc
surface: platform
status: proposed
date: 2026-08-20
review: open
series: RFC-0014
---

# RFC-0014: Attention Admission and Deferral Intents

## Status

**Proposed. Open for review.** This RFC changes no product truth on its own.

It derives from the
[HEY email attention research note](../research/2026-08-20-hey-email-attention-and-dunton.md),
whose evidence table states plainly that its Dunton mappings are product
hypotheses requiring prototype and behavioural validation *before* an ADR or
contract amendment. This RFC exists to carry that validation, not to skip it.

It does not amend [DUNTON.md](../DUNTON.md), any accepted ADR, the DPPS,
the delivery queue, or the current Chrome extension's permission posture.

## Executive proposal

[Product/04](../product/04-reentry-brief-and-attention-inbox.md) defines a
complete vocabulary for **what the system knows** about a source — `quiet`,
`monitoring`, `working`, `decision required`, `result ready` — and a strict
evidence, provenance, and verification contract underneath it.

Two axes are missing beside it, and one existing contract landed unevenly:

1. **Nothing states how a source earns the right to raise an item at all.**
   Product/04 lists nine admissible event kinds. It never says how a monitor,
   Connection, provider source, or agent proposal becomes entitled to produce
   one. Today the implicit answer is "by existing", which is the default every
   attention-respecting product has had to undo.
2. **Nothing expresses what the person intends next.** The five states are
   system knowledge. A person leaving an item alone may mean *keep this*,
   *decide this later*, or *bring this back when something changes* — three
   different futures that currently collapse into `dismiss` or into leaving the
   item to go stale.
3. **[RFC-0003](RFC-0003-project-attention-and-run-review.md)'s review packet
   is per-Run and its vocabulary never reached `product/`.** Reviewing several
   pending items in one deliberate pass has no contract.

A fourth, smaller gap sits in
[Project Knowledge](../product/12-project-knowledge.md): a person may
reasonably want to rename, merge, group, and collect captured material, and
nothing yet says that doing so is a projection over preserved sources rather
than a rewrite of them.

This RFC proposes four decisions covering those gaps. None of them creates a
new core object.

## Governing constraints

These bound every decision below and are not open for negotiation here.

- **[ADR-0004](../decisions/ADR-0004-profile-project-view-run.md).** Profile,
  Project, View, and Run remain the four core objects. Admission records,
  deferral intents, and personal projections are typed facts *within* the
  existing Project model. Anything that would behave like a fifth primitive —
  its own lifecycle, its own authority, its own cross-Project home — is out of
  scope and fails this RFC.
- **[Product/04](../product/04-reentry-brief-and-attention-inbox.md).**
  Attention stays a derived, Project-local read model over named facts. The
  five states, the evidence floor, the provenance tiers, and the
  verification-degradation rule are unchanged and prior.
- **[ADR-0018](../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md)
  and [architecture/10](../architecture/10-context-and-capability-layers.md).**
  Admission is not context. Nothing here widens what a Run receives; that
  remains a Run Grant over a visible selected set.
- **[ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
  and [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md).**
  RoutePlan remains the sole router and the Attention Gate remains the sole
  post-RoutePlan navigation gate. Nothing in this RFC evaluates, delays, or
  redirects a navigation.
- **[ADR-0006](../decisions/ADR-0006-steward-and-isolated-workers.md).** The
  Steward proposes. It never admits a source and never applies a deferral.

## Definitions

### Attention claim

A request by a named source to place items in a Project's Attention Inbox. A
claim is a property of the *source*, not of any single item.

### Admission

A recorded person decision about whether a named source may raise attention
items in one named Project. Admission is not a capability grant, a permission,
a Run Grant, a Binding, or a Connection — it decides only whether a source's
events may become person-facing.

### Deferral intent

A recorded person decision about what should happen to an attention item next.
It is the person-intent axis, orthogonal to the five system states.

### Review session

A bounded, temporary View over an explicitly selected, finite set of items that
already carry a [RFC-0003 §2](RFC-0003-project-attention-and-run-review.md)
review packet. It ends; it has no durable home.

### Personal projection

A person-authored naming, grouping, merging, or annotation layer over captured
records that preserves every underlying source record and receipt.

## Decision 1 — A source is admitted before it may claim attention

### What requires admission

| Source | Requires admission | Why |
| --- | --- | --- |
| A newly monitored source | Yes | It is a standing claim on future attention. |
| A Connection or provider account/source | Yes | Its event volume is not the person's to predict. |
| A Craft or Automation able to raise items | Yes | Capability to run is not entitlement to interrupt. |
| An adapter-supplied observed external session | Yes | Its labels are untrusted display text under product/04. |
| A notification permission on an origin bound to a Project | Yes | This is the browser's own attention claim. |
| A Run the person started or granted | **No** | The person's own request is its own consent. |
| A permission request, policy flow, or recovery flow | **No** | Safety and consent events are prior and never gated by admission. |
| A verification failure or degradation under product/04 | **No** | Suppressing these would hide loss of confidence. |

The exemptions are the load-bearing half of this decision. Admission must never
become a mechanism that can silence a safety, consent, or verification event.

### Three outcomes

| Outcome | Effect |
| --- | --- |
| `admitted` | May raise attention items of its declared kinds in this Project. |
| `reference only` | Remains observable and searchable; may never raise an item. |
| `refused` | Produces nothing person-facing. Withdrawal is silent and durable. |

### Rules

- **Per Project, never global.** Admitting a source in one Project never admits
  it in another. There is no account-level or Profile-level admission.
- **Admission grants no context.** An admitted source may raise an item. The
  item's content still enters a Run only through a Run Grant over a visible
  selected set. Admission never adds to ambient context, model context, or a
  Knowledge Domain.
- **Scope changes revoke.** An admitted source whose origin, identity, or
  declared item kinds change returns to pending and its existing presentations
  degrade to `decision required — unverified since <time>` under product/04's
  existing rule. It does not silently continue under the old admission.
- **Refusal is durable and rate-limited.** A refused source may not re-ask on
  each navigation, session, or event. The re-proposal interval is a required
  contract, not an implementation choice.
- **The Steward proposes; the person decides.** A proposal must state the
  source, the claim, its declared item kinds, and why it is being proposed. A
  Steward may never self-admit, and an agent's own source is itself subject to
  admission.
- **Reversible without loss.** Withdrawing admission stops future items and
  never deletes the underlying source records or their history.

### What this deliberately is not

This is not HEY's Screener, and the sender metaphor does not survive the port.
A web source has an origin, embedded parties, redirect chain, Profile, Browser
Context, and capability scope. Admission decides one narrow thing —
*may this source interrupt me in this Project* — and infers nothing about
identity, trust, safety, or Project membership.

## Decision 2 — Three deferral intents, each a typed Project fact

Exactly three, each mapping to a record that already exists:

| Intent | Person's meaning | Maps to | Inbox effect |
| --- | --- | --- | --- |
| `keep as reference` | Valuable; never prompt me about it. | A Project Knowledge Resource with its capture receipt | Leaves the inbox. Searchable. Never re-raises. |
| `review later` | Needs a decision, not now. | An open Project item referencing the source fact | Leaves the inbox, stays visible in the Resume. No schedule, no snooze timer. |
| `return when <condition>` | Bring this back when something named changes. | A watch on a named source fact plus a deterministic condition | Leaves the inbox. Re-raises only on the condition, with original evidence and fresh verification. |

`dismiss` is retained and is **not** a fourth intent. It means *this was not a
reason to act*, and it records a dismissal against the source so product/04's
existing false-positive and accepted-versus-dismissed measures stay meaningful.

### Rules

- **Person-only.** The Steward may propose an intent with its reason. It never
  applies one. There is no automatic deferral, no auto-snooze, and no learned
  default.
- **Conditions are deterministic and locally evaluable.** A named source
  revision change, a named source fact change, a date or local time, or a Run
  terminal state. Model judgment, similarity, relevance, and "when it seems
  useful" are prohibited condition types.
- **Deferral never weakens verification.** A deferred item whose source can no
  longer be re-resolved re-raises as `decision required — unverified since
  <time>`. It never expires quietly.
- **No bulk deferral of consequential items.** An item whose source fact is a
  permission request, a policy or recovery flow, or a `result ready` Change Set
  requires a per-item decision. Bulk deferral is available only for
  `monitoring`-class items.
- **No hidden attention object.** If an intent cannot be expressed as one of
  the three typed records above, it does not ship. Inventing a private
  attention store to hold it fails this RFC.

## Decision 3 — A review session is bounded, and never approves in bulk

This extends [RFC-0003 §2](RFC-0003-project-attention-and-run-review.md)'s
per-item review packet to a deliberate multi-item pass. The packet contract —
intent and scope, outcome, evidence, uncertainty, next decision — is unchanged
and applies per item.

- **Explicit, finite selection.** A person selects the set. A session never
  auto-refills, never streams, and never grows while open.
- **It ends.** No persistent home, no badge, no default entry point on Project
  Home, no cross-Project fleet grid. RFC-0003 alternative C stays rejected.
- **One decision per item.** A control may advance to the next item. It may
  never apply one decision to many. There is no `Approve all`.
- **Kinds never merge.** A mixed session groups by decision kind and never
  presents a single confirmation spanning kinds.
- **Uncertainty is never collapsed.** An item that has not met product/04's
  evidence floor cannot be presented as ready inside a session, and a session
  never reorders items to make a run of approvals easier.
- **Abandonment is safe.** Leaving mid-session leaves every undecided item
  exactly as it was, in the inbox, with its state intact.

The measure that matters is time from result ready to human decision, *without*
a rise in decision reversals. A session that speeds up approval by reducing
scrutiny has failed, not succeeded.

## Decision 4 — Personal shape, preserved source

A person may rename, group, merge, annotate, and collect captured Resources,
Threads, excerpts, and Artifacts. Every such act is a projection:

- the original title, URL, capture receipt, timestamp, and content hash remain
  intact and visible on inspection;
- a merge preserves every constituent record and receipt and is reversible;
- a personal name never replaces source identity in provenance, in export, or
  in a Run Grant's visible selected set;
- **a projection is never evidence.** A renamed or merged record cannot satisfy
  an evidence floor under its personal name; the evidence is the source record
  beneath it; and
- DPPS export carries both layers, and an import lacking the projection layer
  degrades to intact source records rather than failing.

This is the one decision here that is close to already-implied: product/12's
"Evidence, not authority" and "Rebuildable index, portable records" boundaries
point at it without stating it. The proposal is to state it.

## Non-goals

Taken directly from the research note's *What not to copy*, and binding:

- three durable buckets as Dunton primitives, or any fifth core object;
- inferring Project membership, identity, or authority from browsing;
- an agent silently learning a permanent admission, routing, or deferral rule;
- a persistent cross-Project agent or task dashboard;
- letting consequential material flow away — decisions, permissions, safety
  issues, deadlines, blocked work, and reviewable results keep the existing
  evidence, freshness, recovery, and escalation rules;
- replacing clear vocabulary with personality at permission, review, failure,
  and recovery moments; and
- any admission, deferral, or session mechanism that can suppress a safety,
  consent, or verification event.

## Delivery sequence

### Phase 0 — validation before anything is built

The research note's five candidate questions become the gate. No
implementation may begin until Phase 0 reports:

1. whether returning users can explain why each item is present — source,
   freshness, one safe next action — without opening a transcript;
2. whether people actually distinguish the three deferral intents, or collapse
   them to one save;
3. which jobs a bounded review session helps, and whether it raises decision
   reversals;
4. whether admission reads as control or as another permission prompt stream;
   and
5. whether quiet suppression improves time to first meaningful action without
   raising missed-decision or stale-item rates.

### Phase 1 — admission for monitored sources only

The narrowest useful slice: admission for newly monitored sources, three
outcomes, per Project, with the exemption list enforced and tested.

### Phase 2 — deferral intents

All three, mapped to existing typed records, person-applied only.

### Phase 3 — review sessions

Multi-item selection over existing packets, with the bulk-approval prohibition
tested rather than merely documented.

### Phase 4 — personal projections

Rename, group, merge, collect, with source preservation and export fidelity.

## Success measures

Reuse product/04's existing attention-quality measures; add none that require
new collection:

- time to first meaningful action on re-entry;
- accepted versus dismissed interventions, per source;
- stale attention items;
- false-positive source changes;
- time from result ready to human decision;
- decision reversals after a review session; and
- refused-source re-proposal frequency.

## Falsifiers

Park or redesign the proposal if:

- people cannot explain why an item is present without opening a transcript;
- the three deferral intents do not survive testing and collapse to one save;
- admission is experienced as permission fatigue and is clicked through;
- review sessions raise decision reversals or bulk-approval behaviour;
- the conditions people actually want for `return when` cannot be expressed
  deterministically without model judgment;
- quiet suppression raises missed-decision or stale-item rates;
- admission records, deferral intents, or projections cannot be expressed as
  typed facts inside the existing Project model without behaving like a fifth
  primitive; or
- any part of the design can suppress a safety, consent, or verification event.

## Required contract work if accepted

- an ADR covering attention admission and deferral intents;
- amendments to
  [Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md)
  for the admission policy, the intent axis, and the flow-and-recovery rule;
- an amendment to [Runs, review, and merge](../product/05-runs-review-and-merge.md)
  adopting RFC-0003's review-packet vocabulary, which never reached `product/`,
  before adding the session layer above it;
- an amendment to [Project Knowledge](../product/12-project-knowledge.md) for
  personal projections;
- a DPPS field review for admission records, deferral intents, watch
  conditions, and projection layers;
- an [architecture/10](../architecture/10-context-and-capability-layers.md)
  amendment stating that admission grants no context;
- an [architecture/05](../architecture/05-permissions-security-and-egress.md)
  amendment stating that admission is not a capability grant and cannot gate a
  consent or safety event;
- a re-proposal rate-limit contract for refused sources; and
- sitemap contracts for the admission proposal and the review session.

## Review questions

| # | Question |
| --- | --- |
| Q1 | Is admission per Project the right scope, or does a person expect one decision per source across their Projects? Per-Project is proposed because cross-Project admission is a standing claim nobody scoped. |
| Q2 | Does `reference only` earn its place as a third outcome, or is it `refused` plus ordinary search? |
| Q3 | Should `review later` appear in the Resume, or only in the review queue? Appearing in both risks re-creating the inbox it left. |
| Q4 | Is a browser notification permission on a Project-bound origin genuinely an attention claim under this RFC, or does it stay entirely a Browser Context concern under ADR-0012? |
| Q5 | What is the minimum re-proposal interval for a refused source, and is it per source, per origin, or per Project? |
| Q6 | Does a review session need its own sitemap page, or is it a mode of the existing review surface? |

## Related

- [HEY email attention research note](../research/2026-08-20-hey-email-attention-and-dunton.md)
- [RFC-0002](RFC-0002-project-attention-and-external-agent-sessions.md) — attention projection and observed external sessions
- [RFC-0003](RFC-0003-project-attention-and-run-review.md) — the review packet this extends
- [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md) — the outbound half of attention; this RFC is the inbound half
- [Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md)
- [Project Knowledge](../product/12-project-knowledge.md)
