---
work_item: helium-upstream-baseline
app: dunton
lane: full
status: in-progress
phase: L3.execute
next: L3.verify
blocked-by: ~
created: 2026-08-20T23:50:00+03:00
updated: 2026-08-29T14:28:53Z
---

# helium-upstream-baseline — STATE

## Lifecycle status

U0 remains verified historical evidence for the superseded pair:

- Helium `0.15.7` — `971d367d47ef82b3b6e3a4454aaf67e82c3e5f03`
- helium-macos `0.15.7.1` — `88cfff0878eaf8891dd1c64f3c0db48778f7a25e`
- Chromium `151.0.7922.173` — `a96602f30358e9b5d256a0464e7e4d4bec223004`

The unchanged official `./build.sh arm64` build and bounded smoke passed for
that pair. Helium `0.16.2` is now the required candidate, paired with exact
`helium-macos` commit `e03ee6d666be4a82e37d91b431df7bddf615839e`, which pins
the released core commit. The new pair is not `GO` until its fresh U0 evidence
passes; no old application, inventory, ledger, or U1 result is reused.

Run 02 remains optional and `not-attempted`. Distribution remains separately
`NO-GO` for 32 asset replacements, two endpoint remediations, and three ledger
unknowns. No Dunton patch or public-release authorization follows from U0.

The founder-approved mandatory Q0–Q12 U1 design and its eight-slice execution
plan passed the independent engineering gate. Immutable Run14 ended fail-closed:
Q0 reconfirmed `GO`; Q1–Q3 retain bounded raw evidence and clean teardown but
no case verdicts; Q4 is evidence-availability `BLOCKED` because its native and
founder receipt is unavailable. U1 is optional and inconclusive, not a
browser-quality or release-gate satisfaction.

The release-tag plus exact-packaging-commit authority contract now passes its
independent quality gate. Its complete regression suite passes 330/330, and a
synthetic `0.16.2` candidate reaches the top-level `GO` path. This validates the
evidence machinery only; it does not promote the candidate before its fresh
upstream build and smoke pass.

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

Continue `.work/plans/2026-08-29-03-refresh-helium-0.16.2-baseline.md` with a
fresh attempt-04 root. Attempt-01 proved the unchanged build and bounded smoke
but remains diagnostic because its evidence capture had mutable gaps. Attempt-02
sealed before checkout/build because the toolchain bridge rejected Homebrew's
approved Python symlink instead of opening its approved resolved executable.
Attempt-03 reached the literal build command, then macOS AMFI killed the copied
Apple `bash` with a launch-constraint violation before the script emitted output.
Never retry any sealed root in place. Attempt-04 must use immutable wrappers that
execute approved tools at their signed installed paths. Promote only after its
unchanged build, smoke, deterministic validation, and independent review pass.
Foundation stays blocked until then.
