---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [04]
---

# Notion write policy: auto-append sources, marker-gated synthesis, idempotency, dedupe

## Context

The confirm-before-write contract, enforced companion-side ([PRD](../PRD.md)
§ Write policy, § Further Notes — companion checks are the contract, UI checks
are convenience). Exact source appends (URL, capture date, quote, note)
auto-save to the already selected Brief; anything generated requires the
confirmed-approval marker that only the confirm interaction can set.
Idempotency keys derive from Brief + canonical URL + capture identity;
duplicate detection is Hub-wide by canonical URL (PRD assumption 3). Also
implements the companion-side `create Brief` operation (a plain row append
under a project) that issue 11's inline Create Brief targets.

## User stories covered

- **US-19** — source appends auto-save to the selected Brief only, recorded in
  activity history (unit)
- **US-21** — generated-content writes without the confirmation marker are
  refused (unit)
- **US-22** — idempotent writes: replay of the same append creates exactly one
  row (unit)
- **US-23** — duplicate sources detected by canonical URL at capture time
  (unit)

## Acceptance criteria

- [ ] Sweep source captures append Source rows related only to the selected
      Brief; each append records exact destination + result link for the
      activity history (history store itself is issue 06); no other Brief or
      page touched
- [ ] A `sweep_window` write carrying generated content without the
      confirmation marker → policy error; fake Notion API records zero write
      calls
- [ ] Replaying an append with the same idempotency key → exactly one created
      row and a success response referencing the existing record
- [ ] Appending an already-known canonical URL returns the existing Source
      with a `duplicate` flag; a second row only on explicit add-another
- [ ] Brief creation appends one Brief row under the given project;
      append/update-only posture otherwise preserved (no delete/move/share)

## File scope

- `apps/dunton/companion/src/notion/writes/` — source append, brief addition,
  create-brief, idempotency, duplicate detection
- `apps/dunton/companion/src/policy/` — approval-marker enforcement
- `apps/dunton/companion/test/notion-writes/`

## Test expectations

- unit against the fake Notion API (US-19, US-21, US-22, US-23); each test
  encodes the business rule it protects

## Blocked by

- 04-notion-adapter-core

## Comments
