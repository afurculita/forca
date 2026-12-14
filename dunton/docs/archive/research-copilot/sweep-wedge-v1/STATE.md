---
work_item: sweep-wedge
app: dunton
lane: full
status: blocked
phase: L1.specify
next: L1.specify
blocked-by: "Phase 1 prerequisites: project-continuity-loop, runtime-policy-and-consent, extension-hud"
created: 2026-08-07T17:34:32Z
updated: 2026-08-14T22:35:47+03:00
---

# sweep-wedge — STATE

## Lifecycle status

QUEUED BEHIND EXPLICIT DEPENDENCIES (2026-08-14). This is a workflow dependency
gate, not a product-design blocker. The wedge-era PRD (36 stories,
Notion/HUD-CLI model) and its 16 parked issues are superseded by the approved
v2 design: cited synthesis (RS-1/RS-2) on Dunton for Chrome — one verb
(Sweep), HUD invokes → side panel reviews → full-page escalation,
capture-all-swept-pages, local-model-first via the Runtime gateway, and
explicit confirm-before-save.

## Artifacts (latest)

- apps/dunton/docs/specs/2026-08-13-sweep-wedge-v2-design.md — approved v2
  design spec (supersedes PRD.md)
- apps/dunton/docs/sitemap/ — pages 10/11/20/21/30/31/32 re-derived to v2,
  36 (full-page review) new, 33/34 deferred, 35 superseded
- Claude Design project "Dunton" uploads/ — synced with v2 briefs + spec
  (2026-08-14)
- HISTORICAL: PRD.md (36 wedge-era stories), issues/ (16 parked, wedge-era),
  decisions.md (FQ-1…FQ-4 — carried into v2 via the rederivation table)
- apps/dunton/spike/native-messaging/ — working proof, still live input

## Next action

Complete the named Phase 1 charters and their acceptance gates. Then reset
this item to `in-progress` at `L1.specify`, use the v2 design/current charter
to derive a fresh plan and issue tree, and do **not** resume the parked
wedge-era issues or old L2.backlog state.
