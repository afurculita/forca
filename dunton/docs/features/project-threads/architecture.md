---
title: Dunton — Project Threads — architecture
type: architecture
app: dunton
feature: project-threads
status: draft
date: 2026-08-20
surface: platform
---

# Architecture — Project Threads

Specifies the seams accepted in
[ADR-0024](../../decisions/ADR-0024-central-project-threads.md) and its
[provisional-Thread note](../../decisions/ADR-0024-note-provisional-page-threads.md).

## 1. Tiers and what each costs

| Tier | Action | Authority member | Ceremony | Receipt |
| --- | --- | --- | --- | --- |
| **0** | Local-model answer over selected context | none | none | none beyond the message |
| **1** | Provider egress | scoped **consent** (Project + provider, expiring) | named confirmation, or the remembered-consent chip | consent record |
| **2** | Tool, connector, durable write | **Run Grant** (+ **Binding Use Grant** for a connector) | inline grant naming capability, target, effect | inline Thread receipt |

Tier 1 takes a *consent*, not a Grant: egress permission is not capability
authority. Tier 2 takes a Run Grant, and a connector additionally takes a
subordinate Binding Use Grant — the vocabulary
[ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md) P5 fixed.

**The Runtime enforces the tier, not the UI.** A host that mislabels a request
is rejected at the boundary, and tier tests pass with no UI attached.

## 2. Selection is explicit and truthful

Context chips name the exact Resources and Knowledge items each message carries.
An empty selection renders as empty. It is never silently widened to "the
Project", because a widened selection changes what egresses at Tier 1.

Opening, resuming, or scrolling a Thread reads no page body, tab inventory,
history, account state, or provider session.

## 3. Remembered consent is a distinct visual state

When a remembered Tier-1 consent applies to the active Project + provider pair,
the composer shows a persistent labelled chip: provider, expiry, inline revoke.

**It must never render identically to Tier 0.** This is a named UI state with
its own tests — the failure it prevents is a person believing they are local
when they are not.

## 4. Provisional Threads (stage 2)

Per the accepted note, `provisional` is a Thread *state*, not a second object:
page-local, View-owned, no Project id, no receipt, absent from Knowledge,
activity, and audit, not surviving the session.

```text
open page chat        → pending capture chip = tab metadata only (title, canonical URL)
                        NO document body read
first send            → excerpt taken here
   bound   → promotes automatically  ┐
   unbound → held View-local         ┘ one atomic receipted promotion
promotion             → capture page + create Thread + file first message,
                        or write nothing and keep the draft
```

Promotion carries an idempotency key under ADR-0031's commit boundary, so a
transport retry cannot produce a second Thread, a duplicate Resource, or a
repeated first message.

**No remembered consent while provisional** — Tier-1 consent is scoped to
Project + provider and cannot exist before a Project does.

## 5. Boundaries

- Page text stays `untrusted_web_content` and enters only through explicit
  capture or selection.
- Threads are Project-scoped: no context or memory crosses Projects.
- No provider becomes a canonical Project store.
- Durable writes keep Draft → Preview → Commit.
- Connectors are per-Project MCP connections whose tools are Tier-2
  capabilities under the ordinary Grant model, each use receipted.
