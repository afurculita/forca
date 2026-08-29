---
status: ready-for-agent
category: enhancement
app: dunton
feature: helium-upstream-baseline
created: 2026-08-29
assignee: agent
depends-on: [01]
delivery: feature
write_paths:
  - apps/dunton/docs/STATUS.md
  - apps/dunton/docs/features/helium-upstream-baseline/README.md
  - apps/dunton/docs/features/helium-upstream-baseline/decisions.md
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/**
  - apps/dunton/docs/features/helium-upstream-baseline/issues/02-prove-unchanged-helium-quality-matrix.md
  - apps/dunton/docs/features/helium-upstream-baseline/issues/03-refresh-helium-0.16.2-baseline.md
  - apps/dunton/docs/features/helium-upstream-baseline/issues/execution-order.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/acceptance.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/STATE.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/worklog.md
---

# Refresh the active upstream baseline to Helium 0.16.2

## Context

Helium `0.16.2` is newer than the proven `0.15.7` baseline. The official
`helium-macos` repository has exact commit
`e03ee6d666be4a82e37d91b431df7bddf615839e`, which pins the `0.16.2` core
commit, but its matching packaging tag has not been published. The founder
approved the exact-commit authority rule recorded in `../decisions.md`.

## Acceptance criteria

- [x] Primary authority binds core tag `0.16.2` to `b0cbc001d3798950f1eef654bd0e747c18fd6f43` and exact packaging commit `e03ee6d666be4a82e37d91b431df7bddf615839e` to that core gitlink without representing a packaging tag that does not exist.
- [ ] A fresh external candidate captures source closure and regenerated frozen-tree patch, licence, asset, and endpoint evidence; the `0.15.7` packet remains immutable historical evidence.
- [ ] Unmodified upstream `./build.sh arm64` exits zero from the frozen candidate and leaves both repositories clean.
- [ ] The exact resulting app passes the bounded clean-profile smoke; all application, DMG, manifest, procedure, and retained-artifact hashes are fresh.
- [ ] Deterministic validation reports private baseline `GO`, keeps optional Run 02 optional, and independently recomputes the derivative/distribution verdict.
- [ ] U1 remains stale/pending for the superseded artifact; no old U1 result is promoted.

## Comments

- 2026-08-29 status → ready-for-agent (founder approved exact immutable packaging-commit authority and required the newest baseline)
- 2026-08-29T22:06Z attempt-09 launch checkpoint → launched under `caffeinate` and currently running. The surface passed `83/83` with security `GO`; Task2 receipt SHA `7108aba4169dc2188dd45da27ed0f64eeec5a6ad0d2b3391bd444bf2cd2fcb34`, parent approval SHA `ce1896b36b0c1e3581e8edc79ca86c37afde7f3a52863679d1e40b7b6ac2ede0`, 63 tool identities, surface frozen/`uchg`, lease expiry `2026-08-30T08:06:06.990Z`. The artifact fix selects exact `out/Default/Helium.app` and exact derived DMG while allowing expected helper-app siblings. No build success or promotion verdict is claimed.
