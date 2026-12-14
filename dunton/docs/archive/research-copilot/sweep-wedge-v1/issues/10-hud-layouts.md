---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [09]
---

# HUD layout modes + compact one-line state

## Context

The HUD never fights the page for width ([PRD](../PRD.md) § Activation &
layout). Docked right sidebar is the default (issue 01); this adds the
floating-panel toggle, the automatic bottom drawer under the narrow-viewport
breakpoint, and the compact starting state that reads like
**12 sources · House · Kitchen Flooring · Codex** from the remembered
per-window context (issue 09). All modes share the same controls.

## User stories covered

- **US-05** — sidebar↔floating toggle persisted per window; bottom drawer on
  constrained pages (e2e)
- **US-06** — compact one-line remembered state, zero pickers for a routine
  sweep (e2e)

## Acceptance criteria

- [ ] Layout toggle switches sidebar↔floating and persists for the window
- [ ] Below the narrow-viewport breakpoint the HUD renders as a bottom drawer
      with the same controls (project badge, provider, tray, action state)
- [ ] Opening the HUD in a window with remembered state shows exactly the four
      segments (live source count · project · Brief · provider); no picker
      dialog appears unless a segment is tapped

## File scope

- `apps/dunton/extension/src/hud/layout/` — sidebar/floating/drawer shells,
  breakpoint logic, per-window layout persistence
- `apps/dunton/extension/src/hud/compact-state*` — one-line summary component
- `apps/dunton/extension/e2e/layout.spec.ts`

## Test expectations

- e2e (US-05, US-06) incl. a narrow-viewport spec

## Blocked by

- 09-remembered-context

## Comments
