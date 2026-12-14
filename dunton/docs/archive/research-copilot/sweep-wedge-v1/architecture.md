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

Sweep is Dunton's first structured Run kind. The approved contract is the
[v2 design spec](../../../specs/2026-08-13-sweep-wedge-v2-design.md); this document
records the seams against current platform decisions.

## 1. A Run kind, invoked from a Thread

Sweep is invoked **from a Project Thread**, not from a separate surface. It
inherits [project-threads](../../../features/project-threads/README.md)' tier model rather than
defining its own: selecting sources and granting scope is Tier 2, and its egress
is priced exactly as any other provider call.

## 2. Only selected, already-captured Resources enter

```text
captured Resources ──[explicit selection]──► Source Tray ──► Run Grant ──► Run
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
[ADR-0015](../../../decisions/ADR-0015-explicit-project-composition.md)'s contract,
which a person reviews and confirms. Restart or cancellation never repeats
egress or a merge without consent.

## 6. Historical material

[PRD.md](PRD.md), [decisions.md](decisions.md), and `issues/` are wedge-era
research, not an executable backlog. The v2 design and this charter are the
entry point when the dependency gate opens.
