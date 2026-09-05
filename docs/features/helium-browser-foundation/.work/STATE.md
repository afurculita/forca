---
work_item: helium-browser-foundation
app: dunton
lane: full
status: in-progress
phase: L3.execute
next: L3.review
blocked-by: ~
release_candidate_sha: ~
release_authorized_by: ~
release_authorized_at: ~
pending_source_commits:
  - 9cd24af68f3e8d9d2bb936f2857627557f502cd5
  - 845ca96da1905c205645689ae041f725ade9b2c4
  - 89123e64b81b2d63a015222ecd93d56b00b79e76
release_authorized_source_manifest: []
pending_release_id: ~
pending_release_record: ~
release_record: ~
maintenance_issue: ~
maintenance_fallback_lane: ~
created: 2026-08-26T18:51:49Z
updated: 2026-09-05T22:01:09Z
---

# helium-browser-foundation — STATE

## Lifecycle status

Issue 01 is committed and closed. Issue 02 Tasks 1–5 are implemented and reviewed. Task 6 (canonical Browse capture) is no longer blocked on analysis: on 2026-09-05 the Q7 keystroke root cause (no gap between posted key-down and key-up) was found by live measurement and fixed, the capture was made Dunton-only by founder decision, and six latent teardown-path defects were fixed with tests once runs got past the keystrokes. Focused tests 310/310, app check and 110/110 tests pass. Eighteen real runs were made; six reached all 12 Dunton samples, none produced a canonical archive because each was ended by a later defect (now fixed) or by a host condition (locked screen, founder switching apps mid-run, one CDP timeout after unlock). All work is uncommitted in the working tree. Issue 02 stays open.

## Artifacts (latest)

- `issues/02-deliver-zero-footprint-browse.md`
- `.work/plans/2026-09-02-02-deliver-zero-footprint-browse.md` (scope-change note 2026-09-05)
- `decisions.md` — 2026-09-05 Dunton-only capture decision
- `apps/dunton/apps/browser/presentation/browse/` — uncommitted: `contract.json`, `capture-browse.mjs`, `validate-browse.mjs`, `native/macos-capture-helper.swift`, `native/macos-capture.mjs`, `test/*.test.mjs`, `README.md`
- Run evidence (external, owner-only): `~/Developer/dunton-helium-foundation/issue-02-browse-run-20260905T*` (18 folders; latest full-sample run `...215849Z`)

## Next action

Run the README "Capture" command once on a quiet host: screen unlocked (check `CGSSessionScreenIsLocked` in `ioreg -n Root -d1 -a`, not `IOConsoleLocked`), no fullscreen app in front, nobody touching the machine for 3 minutes, run root under `~/Developer/dunton-helium-foundation/` (not `/tmp`, which is a symlink). Then `validate-browse.mjs`, the human review, and L3.review for the tonight's changes. Consider committing tonight's fixes as a non-release checkpoint first.

## Active wave

- Founder-overridden active wave: Issue `02`; Tasks 1–5 complete, Task 6 needs one clean end-to-end run (all code fixes in the working tree, uncommitted).
