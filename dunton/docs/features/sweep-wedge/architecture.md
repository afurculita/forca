---
title: Dunton — Sweep — architecture
type: architecture
app: dunton
feature: sweep-wedge
status: draft
date: 2026-08-20
surface: extension
---

# Architecture — Sweep

Sweep is Dunton's first structured Run kind. The current contract is the
[v2 design spec](../../specs/2026-08-13-sweep-wedge-v2-design.md); the v1
material is archived at
[`archive/research-copilot/sweep-wedge-v1/`](../../archive/research-copilot/sweep-wedge-v1/README.md)
and is superseded.

## 1. A Run kind, invoked from a Thread

Sweep is invoked **from a Project Thread**, not a separate surface. It inherits
[project-threads](../project-threads/README.md)' tier model rather than defining
its own: selecting sources and granting scope is Tier 2, and its egress is
priced exactly as any other provider call.

## 2. Only selected, already-captured Resources enter

```text
captured Resources --[explicit selection]--> Source Tray --> Run Grant --> Run
```

No autonomous web fetch, no ambient tab reading, no capture as a side effect of
running. Sources must already be Project state.

## 3. The extension holds nothing

The extension never holds credentials and never makes a model or provider call.
Egress happens in the Runtime under a reviewable grant naming scope, provider,
model, and budget.

## 4. Citations resolve or are marked

Every factual claim resolves to a Resource, an excerpt, and a capture timestamp,
**or is visibly marked unsupported**. There is no third state — an unmarked
unresolvable claim is the failure this feature exists to avoid.

## 5. Saving is a reviewed local change

A provider cannot mutate a Project. Output becomes a Change Set under
[ADR-0015](../../decisions/ADR-0015-explicit-project-composition.md)'s frozen
contract, which a person reviews and confirms. Restart or cancellation never
repeats egress or applies a Change Set without fresh consent.

## 6. What v2 changed from v1

The archived v1 assumed Notion as the destination and a local CLI as the brain.
Both were reversed: Dunton owns the canonical Project
([ADR-0003](../../decisions/ADR-0003-dunton-owns-canonical-project.md)), and
executors are replaceable adapters behind the Agent Gateway
([ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md)). The v1
issue tree is not an executable backlog.
