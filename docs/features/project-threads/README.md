---
title: Dunton — Project Threads
type: charter
app: dunton
feature: project-threads
delivery_status: planned
date: 2026-08-17
surface: platform
depends_on: [project-continuity-loop, runtime-policy-and-consent]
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
