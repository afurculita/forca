---
title: Dunton — Code Environments — architecture
type: architecture
app: dunton
feature: code-environments
status: draft
date: 2026-08-20
surface: platform
---

# Architecture — Code Environments

Specifies the seams accepted in
[ADR-0023](../../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md).

## 1. Two records, one boundary

```text
Code Environment descriptor          Code Environment attachment
(portable Project record)            (Runtime-local realization)
─────────────────────────────        ──────────────────────────────
Project identity                     resolved local paths
name and purpose                     checkout / worktree / container
logical working Root reference   ──► VM / SSH / cloud target details
  or external Binding reference      observed revision
declared read-only auxiliary Roots   local host / endpoint
allowed execution kinds              credential reference
review / ref policy                  opaque executor-discovery state
```

The left column is portable. **The right column never is** — nor are browser
identity, terminal contents, or editor user-data identifiers.

## 2. Intent is not authority

Creating or referencing a descriptor performs no action. Work requires all
three, conjunctively:

1. a descriptor naming the target and permitting the execution kind,
2. a Runtime-local attachment resolving it, and
3. the appropriate Runtime capability under the Run Grant.

## 3. Frozen revision

An attachment's observed revision drifts. A Coding Run **freezes the base
revision it began from**, and its durable record retains that frozen value.

This is what lets [development-sessions](../development-sessions/README.md)
cite a revision as verification evidence without acquiring write authority: the
evidence names a fixed point, not a moving attachment.

## 4. What a durable Coding Run record retains

| Retained | Never retained |
| --- | --- |
| Code Environment | attachment id |
| Logical working target or external Binding | local path |
| Frozen base revision | host-discovery value |
| Isolation mode | credential handle |
| Requested capabilities | terminal contents |
| Validation evidence | editor user-data identifiers |
| Policy-permitted external references | browser identity |

## 5. Roots are shared; policy is not

Several Code Environments may reference one Root. The Environment contributes
purpose and execution policy; it does not own the repository, and one
Environment's policy never applies to another's Run against the same Root.

Declared auxiliary Roots are **read-only at the Runtime**. A write attempt fails
at the boundary, not through caller-side filtering — a compromised caller must
not be able to widen this.

## 6. Output is a Change Set

Code work returns proposals through
[ADR-0015](../../decisions/ADR-0015-explicit-project-composition.md)'s frozen
Change Set contract: base state, selected changes, dispositions, conflicts, and
an idempotent merge receipt. Nothing applies automatically, and a terminal Run
is immutable — re-running is a new bounded proposal.
