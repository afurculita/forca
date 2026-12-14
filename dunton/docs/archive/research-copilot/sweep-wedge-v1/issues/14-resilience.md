---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [08, 13]
---

# Resilience: durable job state, retries, no silent loss

## Context

A hung CLI, a broken model result, a flaky network, or a failed extraction
must never cost the sweep or cause a silent/duplicate write ([PRD](../PRD.md)
§ Resilience; § Implementation Decisions — Extension state: job state is
durable across HUD close/reopen). Covers transport timeout, `invalid_result`,
failed Notion write, and per-source extraction failure.

## User stories covered

- **US-29** — timeout keeps tray + request; Retry and switch-provider offered
  (e2e)
- **US-30** — `invalid_result` shows an error with no save control (e2e)
- **US-31** — failed Notion write keeps a durable local draft; retry is
  explicit, never background replay (e2e)
- **US-32** — failed extraction shows exact URL + timestamp with edit/retry;
  sweep proceeds with remaining sources (e2e)

## Acceptance criteria

- [ ] On transport timeout the HUD keeps the full source tray and request
      parameters, offers Retry and switch-provider; retry dispatches the
      identical source set
- [ ] On stubbed `invalid_result` the HUD shows the error state and renders no
      confirm/save control
- [ ] On stubbed Notion write failure the draft persists across HUD
      close/reopen with a Retry control; no write dispatches without the user
      clicking Retry (no background replay)
- [ ] A tray entry with failed extraction shows URL + timestamp, an
      extraction-failed state, and per-source retry; the sweep can proceed
      with the remaining sources

## File scope

- `apps/dunton/extension/src/jobs/` — durable job/draft state (pending
  request, unsaved draft, failed-write draft)
- error/retry states wired into existing HUD regions (tray entry, result,
  confirm areas — presentation-state additions only)
- `apps/dunton/extension/e2e/resilience.spec.ts`

## Test expectations

- e2e (US-29–US-32) with stub-controlled failure injection; unit for the
  durable job store

## Blocked by

- 08-extraction-and-payload-guard
- 13-confirm-before-write-ui

## Comments
