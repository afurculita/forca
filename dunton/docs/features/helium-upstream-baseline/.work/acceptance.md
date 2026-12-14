---
feature: helium-upstream-baseline
app: dunton
generated: 2026-08-30T20:30:00Z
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

All 8 U0 stories pass for Helium `0.16.2` at
`b0cbc001d3798950f1eef654bd0e747c18fd6f43` and exact helium-macos commit
`e03ee6d666be4a82e37d91b431df7bddf615839e`.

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
| US-05 | unit | PASS | Attempt 14: exit 0 in 11,931.8803345s, bootstrap 212/212, Ninja 56,979/56,979, exact clean sources |
| US-06 | unit | PASS | Exact-hash direct follow-up: HTTP 200/H2/TLS 1.3, exact frame, target absent after 6ms/one poll, natural exit 0, zero leaks |
| US-07 | unit | PASS | Exact replay-ready packet; executing Run 02 remains optional |
| US-08 | unit | PASS | Deterministic validator derives baseline `GO` with zero blockers |

## Proof boundary

This is composite acceptance. Attempt 14 remains sealed `FAILURE` at
`smoke-tabs`. The immutable direct follow-up (`evidence.json` SHA-256
`0bcd8eac4194c37b22d6b565fb6ab5b7e7ae1910804dfa7976a608211c2dec84`, mode
`0444`, `uchg`) proves the functional result on its exact retained hashes.
Attempt 15 was never approved/launched and is superseded, not failed baseline
evidence.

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

Resume Dunton Browser Foundation implementation from the authoritative `0.16.2` U0
baseline. Full U1 remains optional to resume at the founder's choice; U1–U3
must pass before the Foundation milestone is complete, public beta/release, or
downstream product acceptance.
