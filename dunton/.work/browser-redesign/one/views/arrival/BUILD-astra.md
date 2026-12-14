# Arrival · Astra g · 2026-10-28

Built against API 1.1. No browser launched; verify, measure, reach and gone were not run.
All nine JS files pass `node --check`. Browser-free registration checks cover states/settings/moments; all import render states execute.
Only arrival g files, astra.arrival shared files, this report, and appended request blocks were written. No git.

## Files
- `00-first-run.g.js`, `00-first-run.g.css`, `00-first-run.g.paths.js`
- `01-default-browser.g.js`, `01-default-browser.g.css`, `01-default-browser.g.paths.js`
- `08-shape.g.js`, `08-shape.g.css`, `08-shape.g.paths.js`
- `42-profile-import.g.js`, `42-profile-import.g.paths.js` (CSS is shared)
- `../_shared/astra.arrival.js`, `../_shared/astra.arrival.css`

## Registered view/state ids
- `00-first-run/g`: `first-paint` (quiet), `quiet`, `shape`, `shape-projects`, `import-offered`, `import-declined`, `frame` (task), `difficult`, plus all shared import states below.
- `42-profile-import/g`: all shared import states; `source` quiet, `selection` task.
- Shared import states (17): `source`, `selection`, `confirm-passwords`, `confirm-cookies`, `confirm-sessions`, `confirm-extensions`, `preview`, `plan-unavailable`, `running`, `stopping`, `results`, `failed-item`, `retrying`, `cancelled`, `nothing`, `destination-unavailable`, `source-changed`.
- `01-default-browser/g`: `not-yet-offered` (quiet), `offered` (task), `pending`, `set`, `declined`, `settings`, `reverted`, `unavailable`, `unsupported`, `refused`, `dismissed`, `restore`, `stale-default`.
- `08-shape/g`: `minimal` (quiet), `standard`, `profile-off` (task), `answers-on`, `mixed`, `acts-features`, `answers-features`, `acts-on`, `project`, `project-ready`, `profile-limit`, `refused`, `unavailable`.
All four frames declared/defaulted; layouts retain 16px body, 14px secondary text, 40px controls and internal scrolling.

## Settings moments and paths
- `00-first-run.g.paths.js`: shape.level → `first-shape`; ai.answers → `first-answers`; frame → `first-frame-strip`, `first-frame-vtabs`, `first-frame-sidebar`, `first-frame-onerow`.
- `01-default-browser.g.paths.js`: browser.default → `default-browser-settings` (primary), `first-outside-link`.
- `08-shape.g.paths.js`: shape.level → `show-projects`; ai.answers → `no-chat-here`, `turn-on-answers`; ai.acts → `nothing-runs-on-its-own`, `turn-on-acts`; ai.project → `keep-ai-out`.
- Same 08 paths: ai.feature.{threads,lens,sweep,provider,helper,runs,scheduled,outside} → `turn-off-{feature}`; ai.feature.threads also → `threads-off-in-this-project`.
- `42-profile-import.g.paths.js`: empty declaration; import is an operation, with no owned preference row.
All 23 moments have pointer, keyboard and Undo paths. Reach and Cold find remain unmeasured; no passing score claimed.

## Hand Heft estimates — not ledger evidence
| View | Rest surface, Tab strip | Rest across four frames | Busiest surface | Assembled rest / busiest forecast |
| --- | --- | --- | --- | --- |
| 00 | ~4, green | ~3–8 | sensitive confirmation ~26–31, amber | ~13–19 / ~35–43 |
| 01 | 0, green | 0 | offered band ~11–15, green; set band ≤17 | ~10–12 / ≤27 |
| 08 | 0, green | 0 | acts-features ~27, amber | ~10–12 / ~30–39 |
| 42 | ~3, green | ~3–6 | sensitive confirmation ~26–31, amber | ~14–20 / ~35–43 |
Amber reason for 00/42: sensitivity, named destination and one separate confirmation; confirmation buttons count within the choice set.
Amber reason for 08: per-feature scope and processing-location disclosure. Empty-state rest-rule compliance remains core/checker evidence.

## Departures, missing capabilities, and requests
- 01's long offer was hand-estimated red under the actual band ramps. It is now the founder's short offer; Make it opens routing details before the OS sheet. Core's modal sheet uses `dialog`.
- browser.default is now a settings row. AI turn-on uses the issued Shape place (R-9); first-run preset stays Answers-only.
- Import fixtures omit preview dispositions, cookies, session details, failed-item identifiers, completed cancellation counts and receipt attribution. Preview blocks writes; cookie confirmation stays unavailable; recorded results never invent their destination/count. Full failure, real start/stop/retry and exact attributed receipts could not be built.
- 42 deliberately returns to Settings; the API has no original Settings/Profile invoker token. First run returns to the address field.
- 08 shows missing model location/refusal feature metadata honestly. OS reversal and a System Settings handoff await core; no fake restoration action.
- Requests appended: `R-arrival-g-1` import seam/fixtures; `-2` Shape text exemption and feature search; `-3` Shape facts and OS reversal; `-4` receipt attribution; `-5` tracker/index/checker handoff.
- TRACKER.md and core/files.js were not edited under the explicit write boundary; the coordinator owns that final integration.
