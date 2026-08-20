---
title: Dunton — Portable interchange — decisions
type: decisions
app: dunton
feature: portable-interchange
---

# Decisions — Portable interchange

Append-only.

## 2026-08-20 — Charter created to own ADR-0020

**Decision**: Create this charter as the accountable owner of
[ADR-0020](../../decisions/ADR-0020-portable-interchange-and-destination-projections.md),
and remove ADR-0020 from
[profile-bookmark-library](../profile-bookmark-library/README.md)'s
`requires_adr`.

**Reason**: The bookmark library used ADR-0020's fidelity discipline for a
Profile-scoped settings export, which is a *consumer* of the decision rather
than its owner. Leaving ownership there would have implied Project interchange
was covered when only a corner of it was.

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md),
which recorded ADR-0020 as owned "(partial)"; ADR-0025's reference to ADR-0020's
"fidelity discipline (every field exact, transformed, or omitted)".

## 2026-08-20 — An unaccounted item fails the export

**Decision**: Every selected item must resolve to one of the five fidelity
categories, or the export fails.

**Reason**: A silently dropped item produces a package that looks complete and
is not. One such discovery destroys trust in every past and future export.

**Evidence basis**: ADR-0020 § "the portable package is the exit path" — "it may
not silently drop unsupported or restricted material".

## 2026-08-20 — Depend on open-project-vaults

**Decision**: `depends_on: [open-project-vaults]`.

**Reason**: Fidelity claims are meaningless for a field whose authority is
undeclared — "exact" relative to which writer? The field-authority table is a
prerequisite, not a parallel concern.

**Evidence basis**: ADR-0022 § "preserve one authority per field".
