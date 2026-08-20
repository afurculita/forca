---
title: Dunton — Extension HUD — decisions
type: decisions
app: dunton
feature: extension-hud
---

# Decisions — Extension HUD

Append-only.

## 2026-08-20 — Record ADR-0021 ownership

**Decision**: This charter owns
[ADR-0021](../../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md).

**Reason**: The knowledge-aware command surface is expressed here first, and the
coverage audit found ADR-0021 uncited by any charter.

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — The HUD adds no conversation authority

**Decision**: Thread tiers, consent, and grants belong to
[project-threads](../project-threads/README.md); the HUD only presents them.

**Reason**: A presentation surface that could relax a tier would make the tier
model host-dependent, and the Runtime enforces tiers precisely so it is not.

**Evidence basis**: the charter's verification note; ADR-0024's tiered model.

## 2026-08-20 — Site Lenses may enter through the HUD without widening it

**Decision**: A later Site Lens may use the HUD as an explicit entry point, but
does not broaden the HUD's data-access or persistence contract.

**Reason**: Entry point and authority are separable. Conflating them is how an
explicit reader becomes an ambient page-access grant.

**Evidence basis**: the charter's non-goals; ADR-0016's independent gates.
