---
title: Dunton — Code Environments — decisions
type: decisions
app: dunton
feature: code-environments
---

# Decisions — Code Environments

Append-only.

## 2026-08-20 — Charter created to own ADR-0023

**Decision**: Create this charter as the accountable owner of
[ADR-0023](../../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md).

**Reason**: ADR-0023 was accepted with no owning charter, and
[ADR-0029](../../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md)
then named it a dependency — an unowned decision cannot be depended upon.

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md);
ADR-0029 § Gate 4 ("Code Environments, attachments, bounded Coding Runs, one
writable Root, frozen revision, validation, diff review … must exist").

## 2026-08-20 — Depend on runtime-policy-and-consent, not the continuity loop alone

**Decision**: `depends_on: [runtime-policy-and-consent]`.

**Reason**: Execution-kind enforcement and read-only auxiliary Roots must be
enforced at the Runtime independently of any caller. That machinery is the
policy-and-consent charter's exit gate, not the continuity loop's.

**Evidence basis**: the runtime-policy charter's exit gate — "Runtime
independently validates scope, consent, audit, and egress".

## 2026-08-20 — Enforce auxiliary-Root read-only at the Runtime boundary

**Decision**: A write against a declared read-only auxiliary Root fails at the
Runtime, never through caller-side filtering.

**Reason**: Caller-side filtering is defeated by a compromised or buggy caller,
and the whole point of the auxiliary-Root declaration is that it holds when the
caller misbehaves.

**Evidence basis**: ADR-0023 § "separate portable intent from Runtime-local
realization"; the standing rule that the Runtime enforces sensitive rules even
if an extension caller is compromised.

## 2026-08-20 — Keep direct human code editing out of scope

**Decision**: This charter does not make a Code Root writable in native UI.

**Reason**: ADR-0023 defers a direct human code edit to a separate, separately
reviewed Code Root write and reconciliation contract, which belongs with
[open-project-vaults](../open-project-vaults/README.md).

**Evidence basis**: ADR-0023 and RFC-0001b's first-slice boundaries — "a later
direct human code edit follows ADR-0023 only after a Code Root
write/reconciliation contract has been separately reviewed".
