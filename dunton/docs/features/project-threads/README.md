---
title: Dunton — Project Threads
type: charter
app: dunton
feature: project-threads
delivery_status: planned
date: 2026-08-17
surface: platform
depends_on: [project-continuity-loop, runtime-policy-and-consent]
owns_adr: [ADR-0018, ADR-0024, ADR-0024-note, ADR-0032]
requires_adr: [ADR-0021, ADR-0031]
tags: [charter, threads, conversation, knowledge, connectors, tiered-authority]
---

<!-- markdownlint-disable MD025 -->

# Project Threads

## Outcome

The Project Thread is Dunton's central surface: a durable, Runtime-owned
conversation inside a Project, powerful from its first release. A person can
ask over explicitly selected Project context and get a local-model answer by
just typing; send selected context to a stronger provider through one visible,
rememberable confirmation; and let the model act — tools, connectors, durable
writes — only through an inline Run Grant that leaves a receipt in the
Thread. The workbench and HUD center on the active Thread, with the Project
read model surrounding the conversation in exactly two clusters: **Context**
(Resources, Working Set, selected Knowledge — what the model may see) and
**Continuity** (objective, re-entry, receipts — what has happened).

This — a floating chat that is powerful from day one yet visibly bounded — is
Dunton's primary selling point per ADR-0024's launch-bundle decision: the
HUD's floating presentation, skills (structured Run kinds), memory, and
connectors launch together, never as a stripped-down subset.

Decision authority: [ADR-0024](../../decisions/ADR-0024-central-project-threads.md).

## Why and constraints

Chat-first browsers ship conversation with ambient context and standing
authority bundled in. Dunton ships the same power unbundled: the conversation
is immediate, the context is visible per message, and consequence is priced at
the moment it occurs — Tier 0 local answers need no ceremony, Tier 1 provider
egress needs a named confirmation, Tier 2 actions need a Grant and produce a
receipt. Page text stays `untrusted_web_content` and enters a Thread only
through explicit capture or selection. Opening a Thread reads no page body and
grants nothing. Threads are Project-scoped; no context or memory crosses
Projects. The Runtime validates every tier independently of UI labels.

## In scope

- **Thread record and lifecycle**: durable Runtime-owned Threads with
  creation, resumption, re-entry summaries, and receipts inline; visible in
  the side panel and HUD (extension) through the host-neutral Project-surface
  seam, ready for the native Browser workbench.
- **Composer with inline source tray**: context chips naming the exact
  selected Resources and Knowledge items each message uses; an empty selection
  is a truthful, visible state, never silently widened.
- **Tiered authority enforcement** (per ADR-0024): Tier-0 local answers with
  no per-message ceremony; Tier-1 provider confirmations recorded as scoped,
  expiring per-Project, per-provider consent; Tier-2 inline Run Grants with
  named capability, target, and egress, receipted in the Thread. Durable
  writes keep Draft → Preview → Commit.
- **Remembered-consent indicator**: whenever a remembered Tier-1 consent
  applies to the active Project + provider pair, the composer shows a
  persistent labelled chip — provider, expiry, inline revoke. This is a named
  UI state with its own tests; a remembered grant must never render the
  composer identically to Tier 0.
- **Provider connections, local first**: local models as the default
  executor; cloud providers as explicit connections used at Tier 1+; no
  provider becomes a canonical Project store.
- **Memory**: Project Knowledge retrieval into Threads — accepted memories,
  sources, and outputs — with the ADR-0018 review path for anything a Thread
  proposes to remember.
- **Connectors**: MCP servers as governed per-Project connections; their
  tools surface as Tier-2 capabilities under the normal Grant model, each use
  receipted.
- **Proof**: unit and Runtime-boundary tests for tier enforcement, consent
  recording/expiry, receipt emission, and Project-scoping; extension E2E for
  the composer, chips, confirmation, and Grant flows.

## Explicit non-goals

- Ambient page, tab, history, account, or provider context; any page-body
  read outside the explicit capture path.
- Background or always-on model sessions; a model call without a message.
- Cross-Project memory or retrieval; a global assistant identity.
- Autonomous browsing, form fill, or navigation (later Browser Run work).
- Provider-side conversation storage as a source of truth; connector
  authority inherited from binding, capture, or an earlier message.
- Any expansion of the extension's permission posture; the composer needs no
  page access.

## Acceptance criteria

- **Tier 0 costs nothing.** A local answer over selected context requires no
  confirmation, no Grant, and no receipt beyond the Thread message itself. A
  Thread that has never left Tier 0 has produced no egress and no receipt.
- **Tier 1 is never silent.** Provider egress requires a confirmation naming
  the provider, the exact selected context, and the scope's expiry. Where a
  remembered consent applies, the composer renders the labelled chip — provider,
  expiry, inline revoke — and **never renders identically to Tier 0**. This is a
  distinct, separately tested UI state.
- **Tier 2 leaves a receipt.** Every tool, connector, or durable-write action
  runs under a Run Grant, and its use appears inline in the Thread with
  capability, target, and effect. A Tier-2 action with no receipt is a defect,
  not a fast path.
- **The Runtime enforces the tier, not the UI.** A host that mislabels a
  request is rejected at the Runtime boundary. Tier enforcement passes its tests
  with the UI removed.
- **Selection is truthful.** Context chips name the exact Resources and
  Knowledge items a message carries. An empty selection renders as empty and is
  never silently widened to "the Project".
- **Opening a Thread reads nothing.** No page body, tab inventory, history,
  account state, or provider session is read by opening, resuming, or scrolling
  a Thread.
- **Projects do not leak.** Retrieval, memory, and connector authority are
  Project-scoped. No Thread reaches another Project's context, and no provider
  conversation becomes a canonical store.
- **Durable writes keep Draft → Preview → Commit.** A model proposal never
  becomes Project state without a reviewed local change.
- **Restart is safe.** Recovering a Thread after a Runtime restart repeats no
  egress, no tool call, and no consent prompt already answered.

## Verification and handoff

Run `npm run check`, `npm test`, and `npm run selftest:runtime`. Tier
enforcement, consent recording and expiry, receipt emission, and Project
scoping need Runtime-boundary tests that pass with no UI attached. Extension
E2E covers the composer, context chips, the Tier-1 confirmation, the
remembered-consent chip, and the Tier-2 Grant flow. Record manual
unpacked-Chrome results in `qa/`.

This feature is the hard gate for [Sweep](../sweep-wedge/README.md): a
structured Run kind is invoked *from* a Thread and inherits this charter's tier
model rather than defining its own.

### Staging: provisional page Threads

[ADR-0024-note](../../decisions/ADR-0024-note-provisional-page-threads.md) was
accepted on 2026-08-20 and is owned by this charter as **stage 2**, after the
base Thread model ships. A provisional Thread is a *state* of the Thread
object, so it cannot be built before that object exists.

Stage 2 adds:

- a `provisional` Thread state — page-local, View-owned, no Project id, no
  receipt, absent from Knowledge, activity, and audit, not surviving the
  session;
- a `pending capture` chip carrying **only tab metadata** (title and
  canonical-safe URL) before the first send. **Opening a page chat reads no
  document body**; the excerpt is taken at first send, which keeps this
  charter's "opening a Thread reads nothing" criterion intact and keeps excerpt
  and message captured in one moment;
- one atomic, receipted promotion command carrying an idempotency key under
  [ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md)'s commit
  boundary — capture the page, create the Thread, file the first message, or
  write nothing and keep the draft;
- automatic promotion on first send when the window or named space is already
  bound, explicit `Keep in a project…` otherwise; and
- **no remembered consent while provisional** — Tier-1 consent is scoped to
  Project + provider and cannot exist before a Project does, so Tier-1
  confirmation applies per send until promotion.

The contract page is
[06b — Page chat and promotion](../../sitemap/extension/06b-page-chat-and-promotion.md);
[33 — Ask this page](../../sitemap/extension/33-ask-this-page.md) is superseded.

## Contract links

- [ADR-0024 — central Project Threads](../../decisions/ADR-0024-central-project-threads.md) — decision authority
- [ADR-0024-note — provisional page Threads](../../decisions/ADR-0024-note-provisional-page-threads.md) — stage 2, accepted 2026-08-20
- [ADR-0018 — Project Knowledge and reviewable automation](../../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md)
- [ADR-0021 — knowledge-aware command box](../../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md)
- [ADR-0031 — Dunton Protocol](../../decisions/ADR-0031-dunton-protocol-architecture.md) — Grant family and event ownership
- [Project Knowledge](../../product/12-project-knowledge.md)
- [permissions, security, and egress](../../architecture/05-permissions-security-and-egress.md)
- [Agent Gateway](../../architecture/04-agent-gateway.md)
- [Runtime policy and consent](../runtime-policy-and-consent/README.md)
- [Extension HUD](../extension-hud/README.md)
