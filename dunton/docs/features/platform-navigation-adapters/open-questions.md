---
title: Dunton — Platform navigation adapters — open questions
type: open-questions
app: dunton
feature: platform-navigation-adapters
---

# Open questions — Platform navigation adapters

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | The per-capability `documented`/`verified` support-class matrix, by platform, locale, signed-in state, and surface | Phase 0 | ADR-0028 fixed the *standard* and the *cadence*; the matrix itself is charter work. |
| Q2 | Which documented operators ship in the deterministic recognition set? | Phase 0 | Must be narrow enough that recognition never surprises. |
| Q3 | Does **Explore elsewhere** read as a temporary local set rather than a Run or federated search? | Comprehension testing | A failed test changes the label, never the semantics. |
| Q4 | Do people correctly distinguish encoded from advisory controls? | Comprehension testing | This is a falsifier: if they cannot, advisory controls should not ship at all. |
| Q5 | What fixture cadence is sustainable in practice for `verified` capabilities across seven platforms and many locales? | Phase 0 | Automatic degradation bounds the risk, but a matrix that degrades constantly is not useful. |
| Q6 | Does the Route Card need its own sitemap page beyond [63 — Direct-search bangs](../../sitemap/browser/63-direct-search-bangs.md)? | Charter design | — |
| Q7 | Should a route-context provenance extension exist for explicit capture after routed navigation? | Phase 4, on evidence | ADR-0028 forbids adding one by inference. |

## Notes

**Q4 is a falsifier, not a polish item.** If people read an advisory control as
having changed the URL, the feature is actively misleading and the correct
response is to remove advisory controls rather than restyle them.

**Q5 has a self-limiting failure mode.** Constant degradation to `advisory`
would be safe but would also mean the encoded-control promise is hollow. The
honest read of that outcome is that fewer platforms should carry encoded
controls, not that the cadence should relax.
