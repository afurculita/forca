---
status: ready-for-agent
category: enhancement
app: dunton
feature: helium-upstream-baseline
created: 2026-09-24
assignee: ~
depends-on: [03]
delivery: feature
write_paths:
  - apps/dunton/docs/STATUS.md
  - apps/dunton/docs/features/helium-upstream-baseline/README.md
  - apps/dunton/docs/features/helium-upstream-baseline/decisions.md
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/**
  - apps/dunton/docs/features/helium-upstream-baseline/issues/02-prove-unchanged-helium-quality-matrix.md
  - apps/dunton/docs/features/helium-upstream-baseline/issues/04-refresh-helium-0.18.1-security-rehearsal.md
  - apps/dunton/docs/features/helium-upstream-baseline/issues/execution-order.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/acceptance.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/STATE.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/worklog.md
---

# Refresh the baseline to Helium 0.18.1 as the security-update rehearsal

## Context

The proven private baseline is Helium `0.16.2` (Chromium 152). Upstream has
published Helium `0.18.1` (2026-09-23T17:16:17Z, Chromium 154.0.8037.57) and
helium-macos `0.18.1.1` (2026-09-24T10:27:31Z). Per `../decisions.md`, a newer
stable matched pair stops U1 (issue 02) and refreshes U0 first.

This refresh is also the charter's missing **real security-update rehearsal**:
a two-milestone Chromium move taken through the same unchanged-baseline
procedure, with measured turnaround. Unlike `0.16.2`, the packaging tag
exists, so the exact-commit authority exception should not be needed — confirm
the tag's pinned core gitlink rather than assume it.

Reuse the attempt-14 harness surface and its fixes (artifact cardinality, DMG
attach parsing, owned detach, frozen-tree digest, condition-based tab close).
Do not re-derive them; the attempt log in issue 03 lists every failure mode
already repaired.

## Acceptance criteria

- [ ] Live primary metadata is re-checked at launch; if a newer stable pair
      exists, retarget before building and record why.
- [ ] Primary authority binds core tag `0.18.1` and packaging tag `0.18.1.1`
      to exact commits and trees, and the packaging gitlink pins that core commit.
- [ ] A fresh external candidate captures source closure and regenerated
      patch, licence, asset, and endpoint evidence; `0.16.2` stays immutable.
- [ ] Unmodified upstream `./build.sh arm64` exits zero and leaves both
      repositories clean; the exact app passes the bounded clean-profile smoke.
- [ ] Deterministic validation reports private baseline `GO`; distribution is
      independently recomputed.
- [ ] **Rehearsal record**: turnaround measured from upstream publish
      (2026-09-23T17:16:17Z) to promoted `GO`, split into waiting, harness,
      build, and smoke time; each failed attempt classified as upstream,
      harness, or host; a written go/no-go conclusion on whether this procedure
      meets a security-update turnaround target.
- [ ] Inherited-ledger diff `0.16.2 → 0.18.1` is recorded (patches, assets,
      endpoints added/removed), as input to Foundation patch-tail review.

## Preconditions

- ~100 GiB free on the Data volume (2026-09-24: 14–18 GiB; Bun cache clear in progress).
- Generated `build/src` trees of sealed attempts may be removed as reproducible
  cleanup, as done for attempts 06/07; terminal and status hashes must not change.

## Comments

- 2026-09-24 created → upstream drift found while reconciling STATE; founder chose to free disk and run this refresh.
