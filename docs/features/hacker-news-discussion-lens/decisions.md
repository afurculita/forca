---
title: Dunton — Hacker News Discussion Lens — decisions
type: decisions
app: dunton
feature: hacker-news-discussion-lens
---

# Decisions — Hacker News Discussion Lens

Append-only.

## 2026-08-20 — Depend on the foundation; own no ADR

**Decision**: This charter declares
`requires_adr: [ADR-0016]` and owns no decision of its own.

**Reason**: It is an instance of the Site Lens model, not a separate decision.
Ownership of [ADR-0016](../../decisions/ADR-0016-site-lenses.md) sits with
[site-lens-foundation](../site-lens-foundation/README.md), and exactly one
charter may own an ADR.

**Evidence basis**: the feature contract check's single-owner rule; the
[decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — Ship no derivative without a source anchor

**Decision**: A visual derivative that cannot resolve to a local source anchor
is not shipped.

**Reason**: On a public reference surface, an unattributable transformation is
worse than none — a reader cannot tell what the source actually said.

**Evidence basis**: the foundation charter's acceptance criteria; ADR-0016's
source-anchored model.
