---
title: Herdr — product analysis and implications for Dunton
type: strategic-research-note
app: dunton
status: graduated-to-rfc-0002
completed: 2026-08-17
tags: [research, agents, re-entry, attention, herdr]
---

# Herdr — product analysis and implications for Dunton

## Executive call

Herdr validates an important Dunton thesis: once people run more than one
agent, the scarce resource is not another chat surface or terminal; it is
knowing **what needs human attention now, why, and what to do next**.

Dunton should adopt that attention-control-plane insight, but should **not**
reposition itself as a generic terminal or multi-agent fleet dashboard. Its
stronger position is already present in the product architecture:

> Herdr coordinates persistent agent sessions. Dunton coordinates the durable
> Project around them — objective, sources, files, decisions, permissions,
> agent outputs, review, and re-entry.

The appropriate product move is therefore: make Project re-entry and
attention exceptionally clear. The accepted direction preserves Dunton's
existing delivery queue; only a later, bounded compatibility/threat-model
spike can produce evidence for a separate charter to consider Herdr as a
narrow external-session source. This is an extension of the existing plan, not
a change of direction.

## What Herdr is and the evidence of momentum

Herdr is a local, open-source agent runtime for running and supervising
terminal-based AI agents in parallel. It turns agent-specific output into a
common status view, keeps terminal sessions alive across UI closure, and
offers a terminal UI, browser dashboard, socket API, and plugin ecosystem.
It aims to work alongside the agent CLIs and terminal habits developers
already have rather than replace them.

As captured on 2026-08-17, Herdr's own homepage displayed approximately
**28.9k GitHub stars**, **432.8k installs to date**, **636 community
plugins**, and detection for **20 agent CLIs**. Its initial v0.1 release was
on 2026-03-27. A launch post on Hacker News received 404 points and 178
comments. These are strong awareness and early-adopter signals, especially
for a young developer tool, but they do **not** establish active retention,
revenue, willingness to pay, or enterprise adoption.

Sources: [Herdr homepage](https://herdr.dev/), [Herdr changelog](https://github.com/herdrdev/herdr/blob/master/CHANGELOG.md), and [Hacker News launch discussion](https://news.ycombinator.com/item?id=48756578).

## Why it resonated

### 1. It names a high-frequency pain in one sentence

The job is not “run agents.” Users can already do that. The job is “I started
several agents; which one is blocked, finished, or waiting for me?” That is a
pain people feel repeatedly during a workday, which makes the value
demonstrable in seconds.

Herdr normalizes agents into legible states such as working, blocked, and
done. The abstraction is intentionally small: status, attention, and
continuity rather than a new coding environment. Its agent documentation
also makes clear that status fidelity varies by integration, which is an
important design constraint rather than a footnote.

Source: [Herdr agent integrations](https://herdr.dev/docs/agents/).

### 2. It is additive, not migratory

Herdr preserves real terminal sessions, existing command-line agents, SSH
workflows, and developer muscle memory. It can be adopted as an additional
view of work already underway. That lowers the social and operational cost of
trying it: users do not have to move repositories, change agent vendors, or
commit their team to a new platform before getting value.

This is especially powerful in an early developer-tool market. A user can
install it, point it at work already running, and immediately see whether it
reduces context switching.

### 3. Its value is visible before its full system is understood

A grid of live sessions with clear “needs you” signals is a compelling
instant demo. The product makes invisible, parallel background work visible
without asking the user to understand orchestration internals. That creates a
strong top-of-funnel loop through screenshots, short videos, and peer
recommendations.

### 4. It is vendor-neutral at a moment of agent fragmentation

Developers increasingly mix Codex, Claude Code, Gemini CLI, OpenCode, and
other tools. A neutral coordination layer avoids demanding a bet on one
provider. Herdr's support matrix and extensibility make the product more
useful as that toolchain becomes more fragmented.

### 5. The distribution model matches its audience

Open source, local installation, a simple terminal-first mental model, and
an ecosystem of integrations all fit how technical early adopters discover
and share tools. The marketplace makes it easy for the community to extend
coverage, but it is explicitly automatic and unreviewed; that improves
distribution while increasing the trust burden.

Source: [Herdr marketplace documentation](https://herdr.dev/docs/marketplace/).

## What the traction does — and does not — prove

| Signal | Reasonable inference | Not yet proven |
| --- | --- | --- |
| GitHub stars, launch discussion, downloads | The problem statement and demo travel well among technical early adopters. | Sustained weekly use, retention, or revenue. |
| Broad agent integration list | Vendor-neutral supervision is attractive amid tool fragmentation. | Equal depth, reliability, or security across every integration. |
| Plugin count | There is ecosystem energy and a long tail of integration demand. | Marketplace quality, safety, maintenance, or enterprise readiness. |
| Persistent sessions | Continuity matters when agents run asynchronously. | That users want Herdr to own their project context or approval flow. |

The strategic lesson for Dunton is to borrow the validated job and
adoption shape, not to copy the surface area.

## The Dunton opportunity

Dunton's stated promise is more durable than Herdr's session view: a Project
is the user-owned, portable record of work; browser tabs and provider chats
are temporary Views or bindings, while agent sessions are either governed Run
execution or separately attached device-local observations. Its central
re-entry question is already the same human question Herdr answers at session
level:

> What changed, what is blocked, what needs a decision, and what is the best
> next action?

The difference is scope:

| Herdr | Dunton |
| --- | --- |
| “Which live agent session needs me?” | “What does this Project need from me, across sources, sessions, decisions, and review?” |
| Optimizes terminal-agent continuity. | Optimizes durable Project continuity and recovery of orientation. |
| Treats agent state as the primary object. | Treats the Project as canonical; providers are bindings/projections/executors, while an independently running session can only be a device-local observation. |
| Can be a useful signal source. | Can explain the signal, preserve its provenance, and turn a chosen result into a bounded, reviewable action. |

This is consistent with Dunton's [product constitution](../DUNTON.md),
[Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md),
and [Run review model](../product/05-runs-review-and-merge.md). It also
matches the existing architecture: the
[Agent Gateway](../architecture/04-agent-gateway.md) reserves a future,
explicitly selected Herdr attachment for source-labelled status and attention.
It remains contingent on RFC-0002's bounded compatibility/threat-model spike
and a later feature charter. Raw output remains external until a separately
specified person-initiated capture action follows the ordinary provenance path;
the session is never treated as a Dunton Run.

## What to apply to Dunton

### 1. Make “needs me now” the clearest outcome of re-entry

The most transferable Herdr lesson is an interaction rule:

> Every attention item should make the user able to answer: what changed,
> why it matters, what evidence supports it, and what single action is
> available now?

For Dunton, that belongs first at the Project level. The accepted attention
contract uses five states derived from deterministic local facts before any
model is required:

- **quiet** — no action is needed;
- **monitoring** — a named source is being observed without a current action;
- **working** — a Runtime-confirmed Run lifecycle is active;
- **decision required** — an action cannot advance, needs review, or its source
  is no longer verifiable; `blocked` is a concrete reason in this state, not a
  peer state; and
- **result ready** — a reviewable outcome has passed the required Runtime,
  revision, policy, Change Set/Artifact, and receipt checks.

Each presentation carries an evidence link, last verified time, and one safe
recommended action. A source that can no longer be verified visibly degrades
to `decision required — unverified since <time>`; an agent-reported completion
is an unverified claim, never `result ready`. Routine updates stay in the
timeline; only action-worthy items enter the attention surface. Snooze/dismiss
should be possible so “attention” does not become another noisy inbox.

This directly advances Dunton's north-star measure: median time from entering
a dormant Project to a first meaningful user action. See
[success metrics](../roadmap/01-success-metrics.md).

### 2. Preserve two levels of state instead of flattening them

Herdr's status is useful but incomplete. Dunton should keep both:

- **Project attention presentation:** what the human is trying to accomplish,
  the meaningful changes, decisions, concrete blocker reasons, and next
  action.
- **Run/observation state:** whether a particular bounded Run has a
  Runtime-confirmed lifecycle, or a separately attached external session has
  adapter-reported status plus freshness/health.

If a later charter follows the required compatibility/threat-model spike, a
Herdr attachment may retain only an opaque local source/session reference,
user-visible label, adapter/source compatibility version, adapter-reported
status, bounded attention reason, last-verified time, freshness/health,
confidence, and a user-requested safe route back to Herdr. Labels and reasons
are untrusted, length-capped plain text attributed to their adapter source;
the typed item kind fixes `Inspect` or `Open in Herdr` as the action. The
attachment cannot silently gain Dunton authority, browser context, filesystem
access, raw output, or the semantic status of a fully declared Run. It may
contribute a source-labelled `monitoring` or `decision required` presentation;
it cannot itself establish `working` or `result ready`.

This preserves Dunton's canonical Project boundary and makes status
explainable when different providers report different levels of detail.

### 3. Offer a fast, calm, user-verifiable demonstration

Herdr's instant demo is a useful growth lesson. Dunton's equivalent is not a
wall of agents; it is a fast re-entry loop:

1. Bind a browser window to a Project.
2. Explicitly retain the few pages that matter.
3. Leave work and return later.
4. See the small working set, what changed or is blocked, and one meaningful
   next action.

That proves Dunton's core value before Browser Core or general agent
orchestration exists. It should remain calm and quiet by default, consistent
with the product principle that agents surface actionable change or
uncertainty rather than activity for its own sake.

### 4. Be additive across tools, but opinionated about trust

Herdr demonstrates the appeal of “works with the tools I already use.”
Dunton can apply this through provider-neutral bindings and adapters while
remaining more rigorous about context and authority:

- attach, observe, and explain before attempting to control;
- use structured integration protocols where available;
- treat terminal parsing as a fallback and label its confidence;
- a Run Grant can govern only a new Dunton-executed Run; it cannot convert an
  already-running external session into a Run;
- keep consequential changes reviewable and auditable;
- keep Project state portable and provider-independent.

This is a better fit for Dunton than an unbounded terminal scraper or a
generic autonomous coding platform.

### 5. Borrow ecosystem discipline, not an unreviewed marketplace

Herdr's plugin ecosystem is evidence that long-tail integrations matter, but
it is not a safety template. Dunton's [Workshop charter](../features/workshop/README.md)
already has the more appropriate direction: declarative blueprints, capability
preview, explicit install, enable/disable control, validation, and restricted
egress. Future adapters and Crafts should stay versioned and
capability-scoped rather than loading arbitrary community code into a trusted
Project environment.

## Delivery discipline

The existing sequence remains sound. Herdr strengthens it; it does not justify
skipping it or changing the authoritative queue.

| Decision | Accepted discipline |
| --- | --- |
| Existing product work | Keep the established continuity → policy/consent → HUD → Sweep sequence. The [implementation sequence](../roadmap/00-implementation-sequence.md) remains the authority and explicitly avoids a generic agent platform first. |
| Project Attention | The accepted deterministic projection is a later charter decision, not a new queue item in this research note. It can be evaluated independently of Herdr. |
| Herdr evidence | A future authorization may run RFC-0002's D5-B compatibility/threat-model spike: no more than five working days (40 person-hours), no product code, persistent adapter state, user-facing observer, or queue entry. It must close with exactly one written result: evidence to proceed to a later charter, remain parked, or abandon. |
| Herdr product attachment | Only a later feature charter, informed by a successful D5-B result and existing consent, Run, review, receipt, and recovery foundations, may consider a user-selected, local, read-only observation. It is not a portable Session Binding or a Run adoption path. |

## Guardrails: what not to copy

- Do not pivot to a multi-agent fleet dashboard. It would make agent activity,
  rather than durable human work, the product's center of gravity.
- Do not infer full Run semantics from terminal text. Status must retain
  adapter source, evidence, freshness, and confidence.
- Do not auto-import provider context, permissions, or agent output into a
  Project without an explicit user action.
- Do not allow attached sessions to write, merge, send, or browse merely
  because they are visible in the UI.
- Do not launch a broad unreviewed plugin marketplace ahead of the Workshop,
  capability, consent, audit, and egress foundations.
- Do not equate public adoption signals with validated Dunton product-market
  fit. Dunton should measure its own re-entry speed, attention usefulness, and
  trusted action completion.

## What to validate with early users

The next research should be qualitative and behavioral, not a bigger
integration list. With technical builders who use more than one agent or
browser Project, test:

1. On returning after a day away, can they take a meaningful action in under
   15 seconds without reconstructing context?
2. Do they trust the attention reason and provenance enough to act on it?
3. Which external session signals are truly useful: blocked, approval needed,
   an unverified completion claim, failure, or stale work?
4. If a later charter is justified, does a narrow Herdr observation reduce
   switching without causing users to confuse an external session with a
   governed Dunton Run?
5. Does quiet/snooze keep the attention surface useful over repeated days?

Useful Dunton measures are the existing dormant-Project re-entry time,
attention-item acceptance versus dismissal, false-positive rate, time to
unblock, and time from a Runtime-confirmed `result ready` presentation to a
human decision. Public stars,
downloads, and plugin counts are market context only.

## Source and confidence notes

- **High confidence:** Herdr's stated product shape, integration model,
  marketplace policy, and public top-of-funnel signals, based on first-party
  documentation and the public launch discussion linked above.
- **Medium confidence:** the causal interpretation that attention management
  is the primary driver of popularity. It is strongly consistent with the
  product and public response, but no cohort or retention data is public.
- **High confidence:** Dunton alignment and sequencing, because they are
  grounded in the current product constitution, architecture, roadmap, and
  feature charters linked throughout this note.
- **Important limitation:** external products change quickly. Revalidate
  availability, integration behavior, security boundaries, licensing, and
  current terms before implementation, per Dunton's
  [research revalidation policy](REVALIDATION.md).
