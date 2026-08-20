---
title: Dunton — Workshop tracker — decisions
type: decisions
app: dunton
feature: workshop
---

# Decisions — Workshop tracker

Append-only.

## 2026-08-20 — Add frontmatter and record ADR ownership

**Decision**: Give this charter the frontmatter block it lacked entirely, and
record ownership of ADR-0013 and ADR-0014.

**Reason**: It was the only charter in the folder with no frontmatter at all,
so the harness could not read its status or dependencies, and ADR-0013 —
"Keep Workshop capabilities declarative and Project-local" — was uncited by any
charter despite this being its implementation.

**Evidence basis**: the feature contract check; the
[decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — Keep Workshop and Forgehouse distinct

**Decision**: `Workshop` stays the technical name in Runtime requests and the
DPPS namespace; `Forgehouse` remains the long-horizon person-facing name.

**Reason**: Collapsing them would read as a commitment to expose Craft authoring
soon, which this spike explicitly is not.

**Evidence basis**: the charter's opening statement; ADR-0014.

## 2026-08-20 — Flag `workshop.*` for protocol inventory

**Decision**: Note that this spike's request family requires an explicit
disposition in ADR-0031's Work package A.

**Reason**: Work package A names the `workshop.*` disposition as one of four
inputs Decision B depends on. An implemented-but-unqueued request family is
exactly the kind of surface a freeze would accidentally ratify.

**Evidence basis**: ADR-0031 Decision B's required inputs.
