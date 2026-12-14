---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [02]
---

# Notion adapter core: Keychain credential + Research Hub schema validation

## Context

The Notion adapter is the only holder of the Notion credential
([PRD](../PRD.md) § Implementation Decisions — Notion adapter). A one-time
companion setup command stores the integration token in macOS Keychain (PRD
assumption 5 — no extension UI flow). On connect, the companion validates the
Research Hub schema (Project, Brief, Source databases and relations); drift
blocks every write path and produces the structured error the HUD's
guided-creation flow (issue 15) consumes. Tests run against a fake Notion API.

## User stories covered

- **US-03** — schema validation on connect fails loudly and blocks writes
  (unit)

Note: this issue also implements the US-02 credential setup command; US-02's
acceptance is qa-manual and is verified in issue 16.

## Acceptance criteria

- [ ] Setup command stores the integration token in macOS Keychain; token is
      never written to companion config files, extension storage, or any
      request payload (greppable assertion in tests over serialized state)
- [ ] Against the fake Notion API: a conforming Hub passes validation; a Hub
      missing the Source→Brief relation returns a structured error naming the
      missing property
- [ ] Every write path is blocked while the schema is invalid
- [ ] Notion API responses Zod-parsed; nothing external trusted as typed

## File scope

- `apps/dunton/companion/src/notion/` — client, credential (Keychain),
  schema validation
- `apps/dunton/companion/src/setup/` — one-time setup command
- `apps/dunton/companion/test/notion/` — incl. fake Notion API fixture
  (shared with issues 05, 06, 15)

## Test expectations

- unit: US-03 pass/fail matrix; credential-absence grep over config/state
  serializations

## Blocked by

- 02-action-contract

## Comments
