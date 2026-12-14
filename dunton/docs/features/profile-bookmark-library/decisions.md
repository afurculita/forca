---
title: Dunton — Bookmarks and the Profile Library — decisions
type: decisions
app: dunton
feature: profile-bookmark-library
---

# Decisions — Bookmarks and the Profile Library

Append-only.

## 2026-08-20 — Replace the phantom dependency

**Decision**: `depends_on` now names
[helium-browser-foundation](../helium-browser-foundation/README.md); ADR-0012
moved to `requires_adr`.

**Reason**: This charter previously declared `depends_on:
[browser-contexts-and-routing]` — a folder that never existed. The harness
could not resolve its first unmet dependency, so it could never be scheduled.
It waits on the browser base; it *implements against* ADR-0012.

**Evidence basis**: founder decision 2026-08-20; the feature index's
`depends_on` versus `owns_adr`/`requires_adr` contract.

## 2026-08-20 — Never a second router

**Decision**: This feature consumes RoutePlan output and never selects a
Profile, named browsing space, Project, or destination.

**Reason**: RoutePlan resolving exactly one destination contextId is what makes
routing explainable. A second component that could influence placement would
make "why did this open here?" unanswerable.

**Evidence basis**: [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
and its 2026-08-20 amendments.

## 2026-08-20 — Durable state is Profile-local browser data

**Decision**: Anything this feature persists follows ADR-0025's isolation terms.

**Reason**: Keeping browser data out of Project and Steward context is what
allows the browser to be genuinely useful without every convenience becoming
model context.

**Evidence basis**: [ADR-0025](../../decisions/ADR-0025-profile-bookmarks-and-library.md).
