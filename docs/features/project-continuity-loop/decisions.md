---
title: Dunton — Project continuity loop — decisions
type: decisions
app: dunton
feature: project-continuity-loop
---

# Decisions — project continuity loop

Append-only. One entry per founder decision, with the evidence it was made on
and a worklog cross-reference.

## 2026-08-15 — Start this item ahead of the rest of the Phase 1 queue

**Decision**: Make `project-continuity-loop` the active dunton work item.

**Reason**: `/work dunton` found the only enrolled active item (`sweep-wedge`)
`status: blocked` behind three unenrolled Phase 1 charters. The feature index
states the tie-break rule directly — "Start from the first unmet dependency" —
and orders this item 1.

**Evidence basis**: `apps/dunton/docs/features/README.md` (delivery queue,
orders 1–7); `apps/dunton/.agents/harness.md` ("Do not resume `sweep-wedge`
until its named prerequisites are complete"); this charter's
`depends_on: []`.

**Worklog**: `.work/worklog.md` → `2026-08-15T06:36:32Z — Started`

## 2026-08-15 — Enter at L1.specify, not L2.to-prd

**Decision**: Enter the phase machine at `L1.specify` and produce
`architecture.md` before any PRD or issue derivation.

**Reason**: The harness `done_artifact` for `L1.specify` is
`README.md` + `architecture.md`; only the README exists. Independently, the
charter's "Verification and handoff" section requires two rules to be settled
in an architecture or decisions artifact **before implementation** — the
canonical URL / deduplication rule, and the precise window-versus-tab-group
binding behavior. Deferring those to L2 would decide them implicitly inside
issue derivation rather than in a reviewable artifact.

**Evidence basis**: `.agents/harness.md` `## Phases` → `L1.specify` row;
`README.md` lines 61–68.

**Worklog**: `.work/worklog.md` → `2026-08-15T06:36:32Z — Started`

## 2026-08-15 — The feature architecture conforms to the platform architecture

**Decision**: `architecture.md` is derived against the existing platform
architecture set in `apps/dunton/docs/architecture/` (00–11), not authored in
isolation from the charter alone. Any place the feature appears to require a
departure from a platform contract is surfaced as a founder question, never
silently forked.

**Reason**: Founder direction given mid-dispatch. Dunton's authority boundary
(Dunton for Chrome → local Runtime → portable Project) is defined at the
platform layer; a feature-local architecture that restates it risks drift
between the two.

**Evidence basis**: Founder instruction, 2026-08-15; `apps/dunton/.agents/harness.md`
("Preserve the Dunton for Chrome → local Runtime → portable Project authority
boundary").

**Worklog**: `.work/worklog.md` → `2026-08-15T06:36:32Z — Started`
