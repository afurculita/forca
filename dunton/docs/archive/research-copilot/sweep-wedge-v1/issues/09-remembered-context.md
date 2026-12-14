---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [01]
---

# Per-window remembered context: project, Brief, provider

## Context

Per-context awareness without Arc Space detection ([PRD](../PRD.md)
§ Remembered context, § Implementation Decisions — Extension state). Project
badge, Brief, and provider default to the last values used in this browser
window, stored in extension storage keyed by window identity and Zod-parsed on
read. Manual change always available; changing any value updates only the
current window's default.

## User stories covered

- **US-12** — project badge defaults to the window's last project (e2e)
- **US-13** — last Brief and provider remembered per window (e2e)
- **US-15** — provider toggle (Codex ↔ Claude Code) per request, persisted as
  the window default (e2e)

## Acceptance criteria

- [ ] After selecting project House in window A, reopening the HUD in window A
      shows House; window B shows its own last project; changing the badge
      updates only window A's default
- [ ] After sweeping window A into Brief "Kitchen Flooring" via Codex, the
      next HUD open in window A pre-fills both; changing either updates only
      that window's remembered value
- [ ] Toggling the provider segment changes the `provider` field of the
      dispatched request (captured at the stubbed seam) and persists as the
      window's new default
- [ ] Stored state parses through Zod; corrupt storage falls back to empty
      defaults, never a crash

## File scope

- `apps/dunton/extension/src/state/` — per-window store (window-identity
  keying, Zod schemas)
- `apps/dunton/extension/src/hud/pickers/` — project badge, Brief picker,
  provider toggle segments
- `apps/dunton/extension/e2e/remembered-context.spec.ts`

## Test expectations

- e2e (US-12, US-13, US-15) with multi-window specs; unit for the store's
  parse/fallback

## Blocked by

- 01-walking-skeleton

## Comments
