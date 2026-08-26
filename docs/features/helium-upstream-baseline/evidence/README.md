# Helium upstream baseline evidence

## Structured outcome

- Official `./build.sh arm64` build: passed (exit 0; GN 31,276; Ninja 57,102/57,102).
- Run 01 smoke: satisfied by canonical raw `run-01/smoke` artifacts using `--use-mock-keychain`.
- The mock/in-memory Keychain smoke proves startup, HTTPS navigation, tab lifecycle, and shutdown only; it does not prove real macOS Keychain integration, credential persistence, or default end-user launch behavior.
- Failed no-switch attempts and the superseded 0.15.6 run remain historical diagnostic evidence only.
- The compact Run 01 build/source closure is bound to the current candidate closure artifact and sealed build log. Runtime endpoint semantics remain distribution-scoped and do not claim source-input closure.

## Optional replay assurance

**not-attempted** — independent Run 02 execution is optional assurance and does not alter baseline readiness.


## Baseline verdict

**GO** — unchanged-upstream reproducibility only.


## Distribution verdict

**NO-GO** — Dunton derivative and public-distribution obligations.

- `distribution:assets-require-replacement:32`
- `distribution:endpoints-require-remediation:2`
- `ledger-unknown:unknown:57008f4a8dd84fdbfc54630db21e8dffd4a1f2f710aa8d4a41a6aa686b416bac`
- `ledger-unknown:unknown:eea5b86b51929046b9a646850d972a90f867d457b77f880c47569e8e332b3a4c`
- `ledger-unknown:unknown:f002e0cb1783aaeae1c081c108600a2f19bc41bc81210fa208604df2f08a6eda`

In-file SHA-256 digests are consistency seals: they detect accidental or single-artifact drift, not coordinated changes by an authorized editor. Git commit/release attestation is the later external integrity boundary.

Baseline readiness does not clear the distribution NO-GO.
