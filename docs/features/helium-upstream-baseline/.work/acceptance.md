---
feature: helium-upstream-baseline
app: dunton
generated: 2026-08-25T05:30:00Z
total_stories: 8
tombstoned: 0
pass: 8
fail: 0
missing_evidence: 0
stale_evidence: 0
overall: PASS
---

# helium-upstream-baseline — U0 acceptance

## Summary

All 8 U0 stories pass for the newest stable matched pair: Helium `0.15.7` at
`971d367d47ef82b3b6e3a4454aaf67e82c3e5f03` and helium-macos `0.15.7.1` at
`88cfff0878eaf8891dd1c64f3c0db48778f7a25e`.

The derived private unchanged-baseline verdict is `GO`. Run 02 is
`not-attempted` optional assurance and is not a gate. The derivative/public
distribution verdict remains separately `NO-GO`.

## Matrix

| Story | Verification | Verdict | Evidence |
| --- | --- | --- | --- |
| US-01 | unit | PASS | Current primary metadata, exact tags, commits, trees, and matched-pair authority in `evidence/source-inventory.json` |
| US-02 | unit | PASS | Attempt 11 closure: 174 files, 15 CIPD packages, 1,972,181,767 bytes, no unresolved inputs |
| US-03 | unit | PASS | Current inherited patch and licence/notice inventory in `evidence/inherited-ledger.json` |
| US-04 | unit | PASS | Current asset and endpoint classifications; downstream obligations remain distribution-scoped |
| US-05 | unit | PASS | Unchanged `./build.sh arm64`: exit 0, GN 31,276, Ninja 57,102/57,102, clean source trees |
| US-06 | unit | PASS | Bounded HTTPS/tab/shutdown smoke using upstream-supported `--use-mock-keychain` |
| US-07 | unit | PASS | Exact replay-ready packet; executing Run 02 remains optional |
| US-08 | unit | PASS | Deterministic validator derives baseline `GO` with zero blockers |

## Proof boundary

The smoke proves startup, ordinary HTTPS navigation, tab lifecycle, natural
shutdown, and cleanup under Chromium's mock/in-memory Keychain backend. It does
not prove real macOS Keychain integration, credential persistence, or default
end-user launch behavior.

The historical `0.15.6` / `0.15.6.1` record and failed no-switch attempts are
diagnostic evidence only. They cannot satisfy the current contract.

## U1 bounded closure (unaccepted)

- [x] Q0 reconfirmed the authoritative U0 `GO` for newest stable Helium
  `0.15.7` / helium-macos `0.15.7.1` in immutable Run14.
- [ ] Q1–Q3 have retained bounded raw evidence and clean teardown, but no
  accepted case verdicts.
- [ ] Q4 is evidence availability `BLOCKED`: only 12 CDP lines and five of 20
  screenshots exist; install/uninstall and founder-signed `q04` receipts are
  unavailable.
- [ ] Q4–Q12 and a full U1 `GO` remain unproven. Run14 exited `1` / `FAIL` /
  `NO-GO` with `automated capture rejected: Q4 native UI receipt unavailable`;
  parser/import/validation/Step 3 did not run and no Run15 is implied.

This does not alter U0's 8/8 acceptance. U1 is optional/inconclusive and is
non-blocking only for beginning Dunton Browser Foundation implementation; it is
not browser-quality or release-gate satisfaction.

## Next action

Begin Dunton Browser Foundation implementation from the authoritative U0
baseline. Full U1 remains optional to resume at the founder's choice; U1–U3
must pass before the Foundation milestone is complete, public beta/release, or
downstream product acceptance.
