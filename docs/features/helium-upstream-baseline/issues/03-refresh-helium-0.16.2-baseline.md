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
- 2026-08-30 attempt-09 sealed → unchanged upstream `./build.sh arm64` exited `0` with bootstrap `212/212` and Ninja `56,979/56,979`; exact post-source, file, `codesign`, and `hdiutil` checks passed. App/DMG/executable SHA-256: `f5a8fe570230c76ddbeabc2ac56826823e4d933e3d15219041a690460c621c80` / `3f09fdfd8200882f8333e9ee496cef35813cf8848afda1bdb3df8eba22afe3ab` / `114a2db67305032d8d6cf6ba8602ef4d74e1ab014bcfaad3eed65c6b653232f0`. `spctl` returned the three expected private ad-hoc results. The harness sealed before smoke-DMG because `hdiutil attach` rejected `/dev/fd` and a hook masked it with `InvalidFileException`; terminal SHA `cc9b67baa0110c00cc749404970e169a2c7dc30f84e0e13eec802ee633b01247`, status SHA `83a6a215ac4b9f48209b6d14c943e5d1c7c4a4899fd7d850d6c2068c671e89e7`. No promotion success is claimed.
- 2026-08-30T01:57:40.444078Z attempt-10 launch checkpoint → launched under `caffeinate`; candidate, control, and terminal surfaces are fresh and the official outcome is pending. Immediately before launch, live authority remained Helium `0.16.2` (published `2026-08-28T19:38:55Z`), core `b0cbc001d3798950f1eef654bd0e747c18fd6f43` / tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf`, packaging `e03ee6d666be4a82e37d91b431df7bddf615839e` / tree `143f06008938ed6faba6f039c8e6e1878240025a`. The surface passed `92/92` tests with independent security `GO`; parent approval SHA `21d22a75602945cbf24e64b35de445414b52657587099a813c17b8d5073b6f1c`, independent receipt SHA `46af66b5bf23542a12e15f4488f39e8bb3a56c11e7b2dcfe2f9cdc70ee72fdcc`. No success or promotion verdict is claimed.
- 2026-08-30T05:29:23.028297Z attempt-10 sealed → unchanged upstream `./build.sh arm64` exited `0` after `12,653.4367s` (`212/212` bootstrap; `56,979/56,979` Ninja). Post-source identity was exact; pre-smoke app/DMG/executable SHA-256 `89ae6db53c2895b22ec0bd8729121a1aea2375a64bf4423804fd57ab4041b5f1` / `36d3f9cc0f402479a95f2709508eb51afe81664d489a7547ad7e0f6e021046fe` / `c2c028db5a4e08f82acef4e2ec3d5eac7026258e7595297c15fc989431ada3a0`; `spctl` returned three expected private ad-hoc results. `hdiutil attach` returned `0`, but the harness parser wrongly required `image-path` absent from root `system-entities`, producing zero exact attach tuples; cleanup also wrongly tried non-mountable `/dev/disk63s1`. Terminal SHA `5fed99d1a0c232a2c14411e95406747b4cdc8cc8a2da568bd7cde6c9d95fc1d7`, status SHA `050a334cb9caf51b7e5af7dc0adf54f671f4fc454371af1d3db53514e7f48129e7`. No promotion success is claimed.
- 2026-08-30T05:58:28.055930Z attempt-11 launch checkpoint → launched under `caffeinate`; namespaces are fresh and the official outcome is pending. Immediate live authority remains Helium `0.16.2`, core `b0cbc001d3798950f1eef654bd0e747c18fd6f43` / tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf`, packaging `e03ee6d666be4a82e37d91b431df7bddf615839e` / tree `143f06008938ed6faba6f039c8e6e1878240025a`. The surface passed `102/102` tests with independent security `GO` and a live 30-row inventory; parent approval SHA `c8e1ff97ba72c03c37782eeab804f1f4f71379ab67b89ff9490cbb3704191e3f`, receipt SHA `f1b8404fed3113f86e12d37ad8e552ddb549892516678478251f2eb9a0f82429`. No success or promotion verdict is claimed.
- 2026-08-30T09:25:40.593298Z attempt-11 sealed → unchanged upstream `./build.sh arm64` exited `0` after `12,383.0102s` (`212/212` bootstrap; `56,979/56,979` Ninja). DMG attach parsing and owned whole-image detach passed; pre-smoke relation `owned_attachment_absent: true`, detach `/dev/disk63`, app/DMG/executable SHA-256 `bf822ecee05af6696b53015be27ba2b0acbf51b18e7aa96b59e6a0c07699f914` / `e689d46df4508d1bbae8a4660479136b837f352e8ceebc478193bd77b33d6e31` / `972e71f1adaaf6b2fa864b0b71c885ac047e05887dfd3b638c5551d646c4d5de`; `spctl` returned three expected private ad-hoc results. Helium started and DevTools listened on `127.0.0.1:60982`, but the smoke process check failed because `ps` returned a relative launch path resolved from the wrong cwd; cleanup listener shell exited `127` because bare `lsof` was unavailable under the closed PATH. Sealed at smoke-cleanup. Terminal SHA `9a30b81ae5524584236170fbcbef8deba61639f96c7a0cc498c8ee77abc80a6b`, status SHA `50adc3b56a3b00a6110d0adceabb743fa158e645192411901795e4167d9d73bc`. No promotion success is claimed.
- 2026-08-30 12:50:22 +0300 attempt-12 launch checkpoint → launched at `2026-08-30 12:50:22 +0300`; harness PID at observation `72222`; currently in progress with no terminal verdict. This is a launch checkpoint, not success: no build success, smoke, validation, acceptance, review, or promotion verdict is claimed. Newest release live-rechecked as Helium `0.16.2` at `2026-08-30T09:47:20Z`, core `b0cbc001d3798950f1eef654bd0e747c18fd6f43` / tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf`, packaging `e03ee6d666be4a82e37d91b431df7bddf615839e` / tree `143f06008938ed6faba6f039c8e6e1878240025a`. Preflight `GO`; source receipt SHA `fc9f150b08f052871a540d14540d41795843b32a7ccc18befe17aa76818976a8`, surface aggregate SHA `486801b437f250848a7d88312b8e469d8d277903eed206094291cca9de7616b4`, parent approval SHA `4f3867bd97dab61a39fd9c135f4e14a84d4d30441159a3c6bdd84b322ceaa4b2`; lease expiry `2026-08-30T19:46:52.460Z`; free disk `93.6297 GiB`.
- 2026-08-30 attempt-12 sealed → terminal failure gate `final-artifact-identity` after `11,266.063401s`; terminal SHA `d5dfd0b84b5807f97b1d78b33ccd7b738b22be45dda4753a2e8f3d076eef24f2`, status SHA `4c8336af7134a4f2f701dc7913535ca96a37e447a62d8a10ea14ff3c2899b3d8`. Browser smoke passed (`exit 0`, HTTPS `200`, tab closed, cleanup absence checks true). DMG and executable identities remained stable at `de1c4be5e9491457871da25f9f6b2c23efc280b2e74ab68915c350ea6ff64ece` and `4bea2bf32ea4636f68555a30c0c11c94a1dd4399699e5b1867137f948b097a53`; pre/post/final persisted app manifests also remained stable at `56ef4f0f078780ff2e22763db009da2e976e03ecac9d24fff670c8bc0cbaae0c`. The retained-artifact freeze intentionally ran `chmod -R a-w`, changing every one of the 637 mode-sensitive manifest rows (`327` `0755`→`0555`; `310` `0644`→`0444`); the harness incorrectly compared the frozen tree against the pre-freeze digest. The correct frozen digest is `5efd9f445c80cfe4c30ca9ddbf94e15a2b86becbba6d501b1f456eaf671c9dfc`. Attempt-13 is in progress to make the clean TDD repair; no baseline promotion is claimed.
- 2026-08-30T14:06:30Z attempt-13 superseded before launch → implementation, specification, quality, and native checks passed; receipt SHA `3f6c3438ae62d46c0b5354b7717fc85a0e8f2a05fbd0bd0e07837c2ceee1fe09`, sealed approval SHA `eed0ae9ece4387cad2e8fbd90276fc7ac6289ac492bc6328fc31bd3f02542369`, and surface manifest SHA `2f7deaf7229b700f11f083eb4353431369a07a477b21a18a69d15f4a1fa2e251`. It was not launched: the entrypoint test hard-coded mutable `mode0755` and failed on correctly sealed `0555`. Attempt-14, identical in code with the lifecycle-test repair, is in progress. No baseline promotion is claimed.
- 2026-08-30T14:22:20Z attempt-14 launch checkpoint → launched; imports complete; harness PID `4267`; in progress with no terminal verdict. Newest live check `GO` at `2026-08-30T14:19:02Z`: Helium `0.16.2`, core `b0cbc001d3798950f1eef654bd0e747c18fd6f43` / tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf`, packaging `e03ee6d666be4a82e37d91b431df7bddf615839e` / tree `143f06008938ed6faba6f039c8e6e1878240025a`. Preflight `GO`; mutable and sealed suites `122/122`; free disk `83 GiB`; receipt SHA `f26bd8cfd2379179bdde8d9534b98cc89432d4608bbace54cec287053992b0b4`; sealed approval SHA `8b00315deb69a9bda011bad2bf44186faf3dc3893082d29251ea04dadbb5521a`; lease expiry `2026-08-31T00:19:05.104Z`. No success or promotion verdict is claimed.
