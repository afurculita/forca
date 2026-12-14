---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [05]
---

# Local activity history

## Context

Every write must be reconstructable ([PRD](../PRD.md) § Audit). Local history
records source origin, project, action, provider, approval level, and
resulting record ID — never credentials. Wired into the write paths issue 05
built.

## User stories covered

- **US-33** — activity history with all six fields, no credential material
  (unit)

## Acceptance criteria

- [ ] After an auto-append and a confirmed synthesis write, history holds one
      entry each with all six fields (source origin, project, action,
      provider, approval level, resulting record ID)
- [ ] Serializing the entire history contains no token or credential material
      (asserted against a store that has a live Keychain-backed session)
- [ ] History survives companion restart (durable local store)

## File scope

- `apps/dunton/companion/src/history/`
- `apps/dunton/companion/test/history/`

## Test expectations

- unit (US-33) against fake Notion API write flows

## Blocked by

- 05-notion-write-policy

## Comments
