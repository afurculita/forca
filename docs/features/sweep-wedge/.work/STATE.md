---
work_item: sweep-wedge
app: dunton
lane: full
status: in-progress
phase: L2.backlog
next: L3.pick-issue
blocked-by: design-track — founder-ordered detour (product-spec → sitemap → Claude Design → prototype) before L3
created: 2026-08-07T17:34:32Z
updated: 2026-08-07T18:33:04Z
---

# sweep-wedge — STATE

## Lifecycle status

PRD complete: 36 user stories (US-01–US-36; 17+1 e2e, 12+1 unit, 1 qa-auto,
4+1 qa-manual), FQ-1 (Notion Hub bootstrap) resolved as Option C — guided
creation, per-step confirmation (decisions.md). Zero PENDING-FOUNDER markers.
Now deriving the issue backlog with execution waves.

## Artifacts (latest)

- apps/dunton/docs/sitemap/ — 25 page briefs + 5 support docs, 55/55 S-NN coverage, top-10 design priority
- apps/dunton/docs/product/research-copilot-product-spec.md — v1.0 approved, 33 features T1-T5, §5.10 Surface Map back-link
- apps/dunton/docs/roadmap/research-copilot-wedge.md — synced to spec §9 (four action IDs, tier moves)
- apps/dunton/docs/features/sweep-wedge/PRD.md — 36-story wedge PRD (516 lines)
- apps/dunton/docs/features/sweep-wedge/decisions.md — FQ-1 Option C
- apps/dunton/docs/architecture/research-copilot-wedge.md — approved architecture (typed action contract §4.2, write policy §3.3)
- apps/dunton/spike/native-messaging/ — working Arc↔host↔CLI proof

## Next action

EXTERNAL — founder runs the Claude Design canvas per
`apps/dunton/docs/design-system/canvas-run-guide.md` (15 rounds; Q1-Q5
resolved in-canvas). On export return (`.claude-design-export/`): re-invoke
`designing-with-claude` Phase 4 → DESIGN.md, `packages/design-systems/src/dunton/`,
and prototype. Then re-triage parked `issues/` (16 issues, 6 waves) against
final spec + design before L3.pick-issue.

Design track completed steps: spec v1.0 approved (33F/55S) → sitemap 25 pages
55/55 → canvas package. Roadmap synced to spec §9.
