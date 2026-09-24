---
work_item: project-threads
app: dunton
workflow: adaptive
lane: adaptive
status: in-progress
phase: L3.adaptive
next: L4.authorize
claims_lease: 8ae75128-3ae1-4210-b145-bc9196982550
created: 2026-09-23T18:47:00Z
updated: 2026-09-24T06:30:00Z
pending_source_commits:
  - 3c7892b5e9  # base slice: protocol, ThreadService, providers, side panel, tests
  - d10181d48a  # per-Project write lock; concurrent sends merge
  - 4964b14f97  # MCP connectors as Tier-2 capabilities
  - 0634c4e49f  # Extension HUD (extension-hud charter)
  - 781cee77c2  # stage 2 provisional page chats + HUD anti-clickjacking
  - a5b80c06bb  # real Chromium + extension + native host E2E
---

# project-threads — STATE

## Goal

Founder request 2026-09-23: implement Project Threads (base stage) end to end —
Runtime-owned Threads, Tier 0/1/2 enforcement in the Runtime, remembered-consent
chip, Tier-2 reviewed memory write with inline receipt, side-panel UI.

## Constraints

- Depends on runtime-policy-and-consent (not built). This slice implements only
  the consent/grant records Threads needs, using that charter's verb names
  (`network.send`, `memory.propose`).
- Stage 2 (provisional page Threads) and MCP connectors are out of this slice.

## Evidence

- `npm run check`, `npm test` (163/163, incl. real-Chromium E2E), and
  `npm run selftest:runtime` green on a5b80c06bb.
- Real gemma4 runs: Tier-0 answer with citation; tool proposal → granted run → follow-up.
- Two independent reviews; both real findings fixed with regression tests.
- Decisions: ../decisions.md (2026-09-23, 2026-09-24); HUD: ../../extension-hud/decisions.md.

## Remaining

- Founder manual check in real Chrome (qa/2026-09-23-base-slice.md, local).
- extension-hud is implemented here but not enrolled as its own work item.
- Release (L4) is founder-initiated; nothing was pushed.

## Next action

Founder runs the manual Chrome check, then `/work` L4.authorize for project-threads.
