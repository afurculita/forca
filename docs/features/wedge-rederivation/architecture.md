---
title: Dunton — Wedge re-derivation — architecture
type: architecture
app: dunton
feature: wedge-rederivation
status: completed
date: 2026-08-20
surface: platform
---

# Architecture — Wedge re-derivation

Completed provenance. This charter translated the old research-copilot ideas
into the current platform; it ships nothing and sets no delivery order.

## 1. What was re-derived

```text
Browser Action HUD discovery (2026-08-07)
        │  "Sweep Space -> Notion", local CLI as brain, Notion as truth
        ▼
   re-derivation
        │
        ├──► Project continuity loop      (capture, re-entry, Working Set)
        ├──► Runtime policy and consent   (the authority the wedge assumed away)
        ├──► Project Threads              (conversation, replacing action-as-data)
        └──► Sweep                        (the wedge itself, as a Run kind)
```

The original discovery document is preserved at
[`research/2026-08-07-browser-action-hud-discovery.md`](research/2026-08-07-browser-action-hud-discovery.md)
with a table of what it concluded and what reversed.

## 2. The three reversals

| Original conclusion | Current decision |
| --- | --- |
| Notion is the source of truth | Dunton owns the canonical Project ([ADR-0003](../../decisions/ADR-0003-dunton-owns-canonical-project.md), [ADR-0005](../../decisions/ADR-0005-local-first-portable-folder.md)) |
| A local CLI is the brain | Executors are replaceable adapters behind the Agent Gateway ([ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md)) |
| Personal tool, no auth model | One platform, two surfaces, with a real consent model ([ADR-0002](../../decisions/ADR-0002-one-brand-two-surfaces.md), [ADR-0007](../../decisions/ADR-0007-native-runtime-and-capability-broker.md)) |

Its one undecided constraint — how MV3 reaches a local process — was settled as
the Native Messaging host plus Dunton Desktop pairing
([ADR-0011](../../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md)),
now chartered as [desktop-companion](../desktop-companion/README.md).

## 3. Why this is kept

It records *why* the platform looks the way it does rather than what it does.
A future reader asking "why not just write to Notion?" finds the answer here
instead of re-deriving it.
