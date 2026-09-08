---
title: Dunton — Helium browser foundation — open questions
type: open-questions
app: dunton
feature: helium-browser-foundation
---

# Open questions — Helium browser foundation

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | What is the rebase cadence, and what is the maximum tolerable patch surface? | [Upstream baseline U3](../helium-upstream-baseline/README.md) | The top recorded product risk turns on this number. |
| Q2 | Which inherited Helium services are removed, and which are kept? | Rebranding pass | ADR-0026 already excludes Helium's bang catalogue feed as a dependency. |
| Q3 | How is the unchanged-build rehearsal scoped so it reduces risk without becoming a fork? | [Upstream baseline U1](../helium-upstream-baseline/README.md) | The baseline now owns this proof. |
| Q4 | Can Dunton fund and operate Chromium security updates at the required cadence? | Proof gate D | A business question with a hard product consequence. |
| Q5 | Does Chrome-extension migration create an unacceptable adoption reset? | Proof gate D | — |
| Q6 | Where exactly does the BrowserHost seam sit, given `dunton.browser-host` ships inside one build? | With [dunton-protocol](../dunton-protocol/README.md) Work package E | Contract and conformance now; wire majors only when a second consumer exists. |
| Q7 | ~~Why does `CGEvent postToPid` keyboard dispatch drop non-deterministically?~~ RESOLVED 2026-09-05: key-up was posted with no gap after key-down; Chromium drops ~1/3 of key-downs at 0 ms, 0/20 at 20 ms. Fixed in `native/macos-capture-helper.swift` (`keyReleaseGapMicroseconds`). | Remaining Task 6 blocker is environmental only: the capture needs an unlocked, untouched host for ~3 minutes (see STATE.md Next action). Six teardown-path defects found by the first full runs are fixed with tests. | Eighteen runs on 2026-09-05; six reached all 12 samples; none canonical yet. |
| Q8 | Does the 3-point frame Helium's chrome draws on the left, right, and bottom of the web area count as a reserved surface under US-03? First canonical capture (2026-09-08, `issue-02-browse-run-20260908T202502Z`) measured left/right/bottom = 3 CSS px against `contract.json` `maximumAllocationRegressionCssPixels: 0`, so `machine-verdict.json` marks US-03 `failed` (`allocation-regression`). It is browser chrome inherited from Helium 0.16.2, not an agent surface. | Founder decision | Options: (A) treat inherited chrome as allowed and raise the threshold to 3 (re-run `validate-browse.mjs` only, no new capture); (B) keep 0 and open a Dunton UI fix to remove the frame; (C) keep 0 and record US-03 as failed for this build. |

## Notes

**Q1 and Q4 are the ones that can stop the browser entirely.** Both are
explicitly proof gates rather than engineering tasks, and neither is answerable
by building more.
