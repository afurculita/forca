---
title: Dunton — Site Lens foundation — decisions
type: decisions
app: dunton
feature: site-lens-foundation
---

# Decisions — Site Lens foundation

Append-only.

## 2026-08-20 — Record ADR-0016 ownership

**Decision**: This charter owns [ADR-0016](../../decisions/ADR-0016-site-lenses.md).

**Reason**: The audit found this charter cited **no ADR at all**, despite
existing to implement ADR-0016. Ownership is now structural via `owns_adr`.

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md);
the feature contract check.

## 2026-08-20 — The Runtime authorizes, not the descriptor

**Decision**: `browser.read_visible` is authorized by the Runtime for one exact
active document, with receipts for allow **and** deny.

**Reason**: A descriptor that could authorize its own read would make a data
file into a permission, which is the ambient-plugin failure this foundation
exists to avoid.

**Evidence basis**: the charter's acceptance criteria; ADR-0016's host-local,
source-anchored model.

## 2026-08-20 — Keep attention-controls out of page surfaces

**Decision**: Persistent ambient surface removal (feeds, Shorts, comments) is
**not** in scope here and requires its own RFC or ADR amendment.

**Reason**: [ADR-0030](../../decisions/ADR-0030-attention-controls-and-quiet-browsing.md)
explicitly routes that demand to Site Lenses rather than granting it, and Site
Lenses must not silently absorb it as a "presentation adapter".

**Evidence basis**: ADR-0030 § "No ambient page authority — that is Site Lens
territory".
