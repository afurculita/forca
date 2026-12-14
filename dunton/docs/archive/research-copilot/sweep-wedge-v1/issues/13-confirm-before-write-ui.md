---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [12]
---

# Confirm-before-write UI: diff + explicit confirm sets the approval marker

## Context

AI text never lands in Notion unseen ([PRD](../PRD.md) § Write policy,
US-20). The proposed Brief addition (rendered by issue 12) becomes a diff
against current Brief content with an explicit confirm control. Only the
confirm interaction sets the confirmed-approval marker on the write request —
the companion independently enforces the marker (issue 05, US-21); this UI is
the sole legitimate producer of it.

## User stories covered

- **US-20** — generated content shows a diff and requires specific
  confirmation before any write dispatch (e2e)

## Acceptance criteria

- [ ] The proposed Brief addition renders as a diff against current Brief
      content with an explicit confirm control
- [ ] No companion write request for generated content is dispatched until
      confirm is clicked (asserted at the stubbed transport seam)
- [ ] Confirming dispatches the write with the confirmed-approval marker set;
      the marker cannot be set by any other code path in the extension

## File scope

- `apps/dunton/extension/src/hud/confirm/` — diff view, confirm control,
  marker-bearing write dispatch
- `apps/dunton/extension/e2e/confirm-write.spec.ts`

## Test expectations

- e2e (US-20); unit on the request builder proving the marker is only
  settable via the confirm path

## Blocked by

- 12-result-rendering

## Comments
