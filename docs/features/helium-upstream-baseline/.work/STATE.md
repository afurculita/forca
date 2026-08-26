---
work_item: helium-upstream-baseline
app: dunton
lane: full
status: blocked
phase: L3.verify
next: L3.verify
blocked-by: optional full-U1 native/founder Q4 receipt unavailable
created: 2026-08-20T23:50:00+03:00
updated: 2026-08-26T15:53:31Z
---

# helium-upstream-baseline — STATE

## Lifecycle status

U0 is closed and verified for the newest stable matched pair:

- Helium `0.15.7` — `971d367d47ef82b3b6e3a4454aaf67e82c3e5f03`
- helium-macos `0.15.7.1` — `88cfff0878eaf8891dd1c64f3c0db48778f7a25e`
- Chromium `151.0.7922.173` — `a96602f30358e9b5d256a0464e7e4d4bec223004`

The unchanged official `./build.sh arm64` build passed: exit `0`, GN 31,276,
Ninja 57,102/57,102. The bounded clean-profile smoke passed using upstream's
`--use-mock-keychain` test switch. All 8 U0 stories pass and the deterministic
private-baseline verdict is `GO` with no blockers.

Run 02 remains optional and `not-attempted`. Distribution remains separately
`NO-GO` for 32 asset replacements, two endpoint remediations, and three ledger
unknowns. No Dunton patch or public-release authorization follows from U0.

The founder-approved mandatory Q0–Q12 U1 design and its eight-slice execution
plan passed the independent engineering gate. Immutable Run14 ended fail-closed:
Q0 reconfirmed `GO`; Q1–Q3 retain bounded raw evidence and clean teardown but
no case verdicts; Q4 is evidence-availability `BLOCKED` because its native and
founder receipt is unavailable. U1 is optional and inconclusive, not a
browser-quality or release-gate satisfaction.

## Proof boundary

The smoke proves startup, HTTPS navigation, tab lifecycle, natural shutdown,
and cleanup with a mock/in-memory Keychain. It does not prove real macOS
Keychain integration, credential persistence, or default end-user launch.

The `0.15.6` / `0.15.6.1` evidence is immutable historical feasibility
evidence. Failed no-switch attempts are diagnostic only.

## Artifacts (latest)

- `evidence/verdict.json` — derived scoped verdicts
- `evidence/runs/run-01.json` — current build and smoke record
- `evidence/source-inventory.json` — pins and 174-file/15-CIPD closure
- `evidence/inherited-ledger.json` — current patch, licence, asset, and endpoint ledger
- `evidence/retained-artifacts.json` — 39 bound evidence artifacts
- `.work/acceptance.md` — current 8/8 U0 acceptance
- `u1-quality-matrix-design.md` — founder-approved mandatory U1 contract
- `.work/plans/2026-08-25-02-prove-unchanged-helium-quality-matrix.md` — engineering-approved U1 execution plan
- External immutable candidate: `/Users/afurculita/Developer/dunton-helium-evidence/helium-upstream-baseline-20260825/candidate-0.15.7-0.15.7.1-attempt-11`
- External immutable U1 Run14: `.../u1/run-14` and private `.../u1/run-14-operator-logs`

## Next action

The authoritative U0 baseline selection is usable. The next portfolio work is
Dunton Browser Foundation implementation. Resume full U1 only if the founder
chooses to provide the optional native/founder Q4 receipt path; it remains
required before Foundation completion, public beta/release, or downstream
product acceptance.
