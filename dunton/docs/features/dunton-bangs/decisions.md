---
title: Dunton — Dunton Bangs — decisions
type: decisions
app: dunton
feature: dunton-bangs
---

# Decisions — Dunton Bangs

Append-only.

## 2026-08-20 — Own ADR-0026

**Decision**: This charter owns
[ADR-0026](../../decisions/ADR-0026-browser-local-direct-search-bangs.md).

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — Depend on helium-browser-foundation, not a phantom

**Decision**: `depends_on: [helium-browser-foundation]`, with ADR-0012 moved to
`requires_adr`.

**Reason**: This charter previously declared `browser-contexts-and-routing`, a
folder that never existed, so the harness could not resolve its first unmet
dependency. It waits on the browser base; it *implements against* ADR-0012.

**Evidence basis**: founder decision 2026-08-20; the feature index's
`depends_on` versus `owns_adr`/`requires_adr` contract.

## 2026-08-20 — Adapters nest inside this stage, and do not widen it

**Decision**: [ADR-0028](../../decisions/ADR-0028-platform-navigation-adapters.md)'s
platform adapters are an expansion step inside bang resolution, inheriting its
authority ceiling unchanged.

**Reason**: Keeping them inside the stage means the "chooses only a URL" proof
covers them too, rather than needing a second proof for a parallel stage.

**Evidence basis**: ADR-0028 § "An adapter is a URL builder"; ADR-0012's
2026-08-20 amendment.
