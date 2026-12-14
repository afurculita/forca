---
status: ready-for-human
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [03, 06, 08, 10, 11, 14, 15]
---

# Arc manual validation: install, Keychain setup, full real-world run

## Context

The qa-manual legs the PRD keeps out of automation by design
([PRD](../PRD.md) § Testing Decisions — Manual legs): Arc-specific behavior
(host launch, bare PATH, hotkey), real CLI sign-ins, real Notion writes.
Consolidates all three qa-manual stories into one founder-run verification
pass on the actual daily surface. The artifacts under test were built earlier:
install script (issue 01), Keychain setup command (issue 04), everything else
issues 02–15. Findings are logged in the feature worklog; defects spawn new
issues via `triage`.

## User stories covered

- **US-01** — one-command install registers host manifests for Arc and Chrome
  (qa-manual)
- **US-02** — Notion token lives only in macOS Keychain (qa-manual)
- **US-34** — full manual run on Arc: both providers, real Notion, fallback,
  failure recovery (qa-manual)

## Acceptance criteria

- [ ] Install script writes manifests into Arc's and Chrome's
      `NativeMessagingHosts` directories with the pinned extension origin
      only; re-running is idempotent; the extension's connection check reports
      the companion version
- [ ] After setup, the token is retrievable only via Keychain
      (`security find-generic-password` shows the entry); grepping extension
      storage, companion config files, and request payloads finds no token
- [ ] On Arc/macOS, one sweep per provider (Codex, Claude Code) lands
      confirmed findings and auto-appended sources in the real Research Hub
      with correct relations
- [ ] Killing the companion mid-request and retrying recovers per US-29
- [ ] The run is logged in the feature worklog

## File scope

- No production code. `apps/dunton/docs/features/sweep-wedge/.work/worklog.md`
  (run log); any defect fixes become new triaged issues.

## Test expectations

- qa-manual checklist above, executed by the founder on Arc/macOS

## Blocked by

- 03-cli-adapters, 06-activity-history, 08-extraction-and-payload-guard,
  10-hud-layouts, 11-inline-create-brief, 14-resilience,
  15-guided-hub-creation

## Comments
