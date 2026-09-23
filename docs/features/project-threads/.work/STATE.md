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
updated: 2026-09-23T19:15:00Z
pending_source_commits:
  - 3c7892b5e9  # base slice: protocol, ThreadService, providers, side panel, tests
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

- Base slice committed 3c7892b5e9. `npm run check`, `npm test` (131/131), and
  `npm run selftest:runtime` green; real gemma4 Tier-0 run answered with a citation.
- Decisions: ../decisions.md (2026-09-23). Local QA note: ../qa/2026-09-23-base-slice.md (gitignored).

## Remaining before launch-complete

- Manual unpacked-Chrome check (founder), recorded in qa/.
- MCP connectors as Tier-2 capabilities (charter launch bundle).
- Extension HUD (separate charter) and stage-2 provisional page Threads.

## Next action

Founder runs the manual unpacked-Chrome check in qa/2026-09-23-base-slice.md;
then build MCP connectors as governed Tier-2 capabilities.
