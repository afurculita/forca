---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [01, 09]
---

# Structured draft rendering: sections, provenance, project-suggestion chip

## Context

Review findings, not a wall of prose ([PRD](../PRD.md) § Sweep result). The
sweep result renders four sections — answer, cited claims, open questions,
optional proposed Brief addition (in review state, never auto-saved). Every
claim links URL + capture timestamp (+ excerpt); AI-generated text is visually
distinct from quoted source material. An AI project suggestion appears only as
an accept/dismiss chip — the active project is never switched silently
(§ Implementation Decisions — Extension state).

## User stories covered

- **US-16** — project change only via accept/dismiss suggestion chip (e2e)
- **US-17** — structured draft with four sections; proposed addition in review
  state (e2e)
- **US-18** — per-claim provenance; generated vs source text visually distinct
  (e2e)

## Acceptance criteria

- [ ] A dispatched sweep against the stubbed companion renders answer, cited
      claims, open questions, and proposed Brief addition; the addition is in
      review (not auto-saved) state
- [ ] Each claim exposes URL + timestamp (+ excerpt when available); generated
      and quoted material use visibly distinct treatments
- [ ] A result carrying a project suggestion leaves the badge on the active
      project and shows a labeled chip; dismiss changes nothing; accept
      updates the badge and the window's remembered project (issue 09 store)

## File scope

- `apps/dunton/extension/src/hud/result/` — section components, claim
  provenance, suggestion chip
- `apps/dunton/extension/e2e/result.spec.ts`

## Test expectations

- e2e (US-16, US-17, US-18) with stub-controlled result payloads

## Blocked by

- 01-walking-skeleton
- 09-remembered-context

## Comments
