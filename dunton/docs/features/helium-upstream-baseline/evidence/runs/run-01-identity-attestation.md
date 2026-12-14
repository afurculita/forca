# Historical Run 01 identity attestation

Attestation date: `2026-08-24`.

## Founder and custodian statement

> I confirm this is the original Run 01 Mac. Use operator ID `afurculita`. I was the responsible custodian/operator for Run 01.

## Binding

This attestation binds the exact original Run 01 physical Mac to the following
privacy-safe stable host identity and canonical operator identifier:

- Stable host identity SHA-256: `f99732ba96a2542e2a7ec6ecd1bcde1bd4025fb5fb52c3ae6b9d0ddc1e9b9bd7`
- Canonical operator ID: `afurculita`

The stable digest was derived locally as SHA-256 of the domain-separated
IOPlatformUUID input `dunton-helium-run-02-io-platform-uuid-v1:<UUID>`. The
raw UUID and any hardware serial are not retained.

## Exact Run 01 binding

- Core commit: `2cc325e3e21afa51b4a8bfbd2df56659102215cb`
- Packaging commit: `6548abb812cecf5844882b45d60d619727df68c1`
- Retained Run 01 bundle-tree manifest SHA-256:
  `c1376c6b418c426f2316b4a1e90054f9c1246ccef99f4b760d6289450b636260`

This records a truthful identity binding for the historical `0.15.6` /
`0.15.6.1` Run 01 only. It is not carried forward as an attestation for the
active `0.15.7` / `0.15.7.1` run. A fresh identity attestation is optional
preparation for an optional Run 02 replay; it is not a baseline gate.

It does not claim a Run 02 attempt or completion. In-file SHA-256 values are
consistency seals; Git commit and release attestation are the later external
integrity boundary.
