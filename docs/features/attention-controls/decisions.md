---
title: Dunton — Attention Controls — decisions
type: decisions
app: dunton
feature: attention-controls
---

# Decisions — Attention Controls

Append-only.

## 2026-08-20 — Charter created to own ADR-0030

**Decision**: Create this charter as the accountable owner of
[ADR-0030](../../decisions/ADR-0030-attention-controls-and-quiet-browsing.md).

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — Fail open at v1, and say so

**Decision**: A failed policy evaluation allows the navigation and visibly
reports the control was unavailable.

**Reason**: Failing closed would make this a security control. It is not one,
and it cannot be — another browser, Profile, device, or uninstall bypasses it.
Implying strictness Dunton cannot enforce is worse than stating the limit.

**Evidence basis**: ADR-0030 § "The gate evaluates after RoutePlan is final";
RFC-0012 required behaviour 8.

## 2026-08-20 — No timer before the foreground-time contract

**Decision**: Treat the foreground-time semantic contract as a hard
precondition, not a parallel workstream.

**Reason**: A materially inaccurate timer is an explicit falsifier for the whole
feature. Building the timer first and specifying it afterwards inverts that.

**Evidence basis**: ADR-0030 § "Foreground time needs a semantic contract before
any implementation"; RFC-0012 falsifier 4.

## 2026-08-20 — Profile-wide scope, no space-specific selector

**Decision**: Rules and allowances are Profile-wide, and settings say every
named space backed by the Profile shares them.

**Reason**: A space-specific selector would create false isolation — spaces
organise, Profiles isolate. A person believing a rule was space-scoped would be
wrong in a way that only surfaces after the boundary failed.

**Evidence basis**: ADR-0030 § "Scope is Profile-wide"; the standing
"Profiles isolate; spaces organize" invariant in
[DUNTON.md](../../DUNTON.md).

## 2026-08-20 — No curated category catalogue at v1

**Decision**: User-created groups only.

**Reason**: A category list is a classification authority with provenance,
signing, update, false-positive, override, and offline-evaluation obligations —
and it would put Dunton in the position of deciding what counts as a
distraction.

**Evidence basis**: ADR-0030 § "Rules are Profile-local, deterministic, and
person-created".
