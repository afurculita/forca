---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [01]
---

# Typed action contract v1 + companion request validation

## Context

The closed, versioned protocol both sides speak ([PRD](../PRD.md)
§ Implementation Decisions — Typed action contract v1). A Zod-discriminated
union keyed by action ID: `sweep_window` implemented; `ask_page` and
`compare_tabs` reserved (parse, return structured `not_implemented`). Every
request carries contract version, action ID, sources (canonical URL, title,
capture timestamp, excerpt, redaction markers), project, optional Brief
destination, provider, approval mode. The validator is the security boundary:
nothing reaches an adapter unless it parses.

## User stories covered

- **US-24** — closed, versioned action contract; reserved IDs return
  `not_implemented` (unit)
- **US-25** — malformed frames, oversized payloads, unexpected origins
  rejected before any adapter runs (unit)

## Acceptance criteria

- [ ] Requests with `sweep_window`, `ask_page`, `compare_tabs` parse;
      `ask_page`/`compare_tabs` yield structured `not_implemented`
- [ ] Unknown action ID, missing version, unknown version → structured
      rejection before any adapter runs
- [ ] Zod-invalid frame, payload over the size bound, non-pinned extension
      origin → structured rejection; fake adapter records zero invocations in
      all three cases
- [ ] Contract schemas are shared types the extension request builder imports
      (single source of truth, both directions Zod-parsed)

## File scope

- `apps/dunton/companion/src/contract/` — schemas, validator, dispatcher
- `apps/dunton/companion/test/contract/`
- `apps/dunton/extension/src/contract/` — re-export/import of shared schemas
  for the request builder

## Test expectations

- unit: contract validator rejection matrix (US-24, US-25); extension request
  builder produces parsing payloads

## Blocked by

- 01-walking-skeleton

## Comments
