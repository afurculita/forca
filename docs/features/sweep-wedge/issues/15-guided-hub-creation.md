---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [01, 05]
---

# Guided Research Hub creation (FQ-1 Option C)

## Context

Founder decision 2026-08-07 ([decisions.md](../decisions.md) FQ-1, Option C):
guided creation on missing schema. When US-03 validation reports a missing or
drifted Project/Brief/Source database, the HUD offers guided creation naming
exactly what will be created; each database creation is individually
confirmed. Creation is a distinct, marker-gated companion operation — never a
side effect of a sweep — and outside this flow the companion keeps its
append/update-only posture. Vertical slice: HUD flow + companion bootstrap op.

## User stories covered

- **US-35** — HUD guided-creation flow, per-step confirms, decline leaves
  writes blocked (e2e)
- **US-36** — companion creates only explicitly confirmed databases matching
  the Project→Brief→Source schema (unit)

## Acceptance criteria

- [ ] When the stubbed companion reports a missing Source database, the HUD
      shows a guided-creation prompt naming exactly what will be created;
      each database creation requires its own explicit confirm
- [ ] Declining leaves all write paths blocked with the US-03 error state; no
      creation request is dispatched
- [ ] Against the fake Notion API, a creation request carrying the per-step
      confirmation marker creates exactly the named database with required
      properties and relations; US-03 validation passes afterwards
- [ ] A creation request without the marker, or during a normal `sweep_window`
      flow, is rejected; fake Notion API records zero database-creation calls

## File scope

- `apps/dunton/companion/src/notion/bootstrap/` — marker-gated database
  creation op
- `apps/dunton/extension/src/hud/guided-creation/` — flow UI
- `apps/dunton/companion/test/bootstrap/`,
  `apps/dunton/extension/e2e/guided-creation.spec.ts`

## Test expectations

- e2e (US-35) against the stubbed seam; unit (US-36) against the fake Notion
  API

## Blocked by

- 01-walking-skeleton
- 05-notion-write-policy

## Comments
