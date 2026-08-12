---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [01]
---

# Source tray: current-window tabs preselected, prunable

## Context

End-of-session capture as the default ([PRD](../PRD.md) § Source tray). A
sweep starts with all current-window tabs preselected in a visible tray;
pruning an entry removes it from the dispatched request. Fills the tray region
the skeleton reserved; payload detail/inspection (excerpt, size, redactions)
is issue 08.

## User stories covered

- **US-07** — all current-window tabs preselected; other windows never appear
  (e2e)
- **US-08** — removing a tray entry shrinks the dispatched payload (e2e)

## Acceptance criteria

- [ ] With N tabs in the window, invoking sweep shows a tray of N entries
      (title + origin), all selected
- [ ] Tabs from other windows never appear (spec opens a second window)
- [ ] Removing an entry decrements the live source count; the dispatched
      request payload (captured at the stubbed transport seam) contains only
      the remaining sources

## File scope

- `apps/dunton/extension/src/tray/` — tray components + selection state
- `apps/dunton/extension/src/background/tabs.ts` — current-window tab query
- `apps/dunton/extension/e2e/tray.spec.ts`

## Test expectations

- e2e (US-07, US-08) with companion stubbed at the transport seam

## Blocked by

- 01-walking-skeleton

## Comments
