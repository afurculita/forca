# Execution order — sweep-wedge

Waves per [`.agents/issue-tracker.md`](../../../../../../../.agents/issue-tracker.md)
§ Execution order: a wave holds issues with no `depends-on:` among each other
AND disjoint file scopes (safe parallel); waves run in sequence. Front-matter
`depends-on:` wins on conflict.

> Dispatch caveat: extension issues in the same wave have disjoint source
> scopes, but their Playwright e2e runs share the built-extension fixture —
> never run two e2e-driving subagents concurrently; serialize the e2e phase
> within a wave.

## Wave 1 — sequential (walking skeleton)

- 01-walking-skeleton

## Wave 2 — parallel, after wave 1

- 02-action-contract        # depends-on: [01] — companion/src/contract
- 07-source-tray            # depends-on: [01] — extension tray + tabs
- 09-remembered-context     # depends-on: [01] — extension state + pickers

## Wave 3 — parallel, after wave 2

- 03-cli-adapters                 # depends-on: [02] — companion/src/providers
- 04-notion-adapter-core          # depends-on: [02] — companion/src/notion, src/setup
- 08-extraction-and-payload-guard # depends-on: [07] — extension extraction/classifier
- 10-hud-layouts                  # depends-on: [09] — extension hud/layout
- 11-inline-create-brief          # depends-on: [09] — extension pickers/create-brief
- 12-result-rendering             # depends-on: [01, 09] — extension hud/result

## Wave 4 — parallel, after wave 3

- 05-notion-write-policy      # depends-on: [04] — companion notion/writes + policy
- 13-confirm-before-write-ui  # depends-on: [12] — extension hud/confirm

## Wave 5 — parallel, after wave 4

- 06-activity-history    # depends-on: [05] — companion/src/history
- 14-resilience          # depends-on: [08, 13] — extension jobs + error states
- 15-guided-hub-creation # depends-on: [01, 05] — companion bootstrap + ext guided-creation

## Wave 6 — sequential, after wave 5 (founder-run)

- 16-arc-manual-validation # depends-on: [03, 06, 08, 10, 11, 14, 15] — qa-manual

## Story → issue coverage (36/36)

| Story | Issue | | Story | Issue |
| ----- | ----- | - | ----- | ----- |
| US-01 | 16-arc-manual-validation | | US-19 | 05-notion-write-policy |
| US-02 | 16-arc-manual-validation | | US-20 | 13-confirm-before-write-ui |
| US-03 | 04-notion-adapter-core | | US-21 | 05-notion-write-policy |
| US-04 | 01-walking-skeleton | | US-22 | 05-notion-write-policy |
| US-05 | 10-hud-layouts | | US-23 | 05-notion-write-policy |
| US-06 | 10-hud-layouts | | US-24 | 02-action-contract |
| US-07 | 07-source-tray | | US-25 | 02-action-contract |
| US-08 | 07-source-tray | | US-26 | 03-cli-adapters |
| US-09 | 08-extraction-and-payload-guard | | US-27 | 03-cli-adapters |
| US-10 | 08-extraction-and-payload-guard | | US-28 | 03-cli-adapters |
| US-11 | 08-extraction-and-payload-guard | | US-29 | 14-resilience |
| US-12 | 09-remembered-context | | US-30 | 14-resilience |
| US-13 | 09-remembered-context | | US-31 | 14-resilience |
| US-14 | 11-inline-create-brief | | US-32 | 14-resilience |
| US-15 | 09-remembered-context | | US-33 | 06-activity-history |
| US-16 | 12-result-rendering | | US-34 | 16-arc-manual-validation |
| US-17 | 12-result-rendering | | US-35 | 15-guided-hub-creation |
| US-18 | 12-result-rendering | | US-36 | 15-guided-hub-creation |

Notes:

- US-01/US-02 implementation artifacts are built in issues 01 (install
  script) and 04 (Keychain setup command); the stories map to issue 16 where
  their qa-manual acceptance runs, per the PRD's verification markers.
- All qa-manual legs (US-01, US-02, US-34) are consolidated in issue 16,
  `ready-for-human`.
