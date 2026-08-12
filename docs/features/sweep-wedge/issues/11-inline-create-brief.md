---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [09]
---

# Inline Create Brief in the Brief picker

## Context

A new research thread must not force a detour into Notion ([PRD](../PRD.md)
§ Remembered context, US-14). The Brief picker (issue 09) gains an inline
create field: entering a title and dispatching creates the Brief under the
selected project via the companion and selects it as the sweep destination.
The companion-side create-Brief operation ships in issue 05; this issue's e2e
runs against the stubbed transport seam per the PRD verification marker.

## User stories covered

- **US-14** — inline Create Brief selects the new Brief as destination without
  touching tray or provider (e2e)

## Acceptance criteria

- [ ] Entering a title in the inline create field and dispatching creates the
      Brief under the selected project via the (stubbed) companion and selects
      it as the sweep destination
- [ ] The source tray and provider selection are untouched by the create flow
- [ ] The created Brief becomes the window's remembered Brief

## File scope

- `apps/dunton/extension/src/hud/pickers/create-brief*` — inline create field
  + dispatch wiring (extends issue 09's picker)
- `apps/dunton/extension/e2e/create-brief.spec.ts`

## Test expectations

- e2e (US-14) with companion stubbed at the transport seam

## Blocked by

- 09-remembered-context

## Comments
