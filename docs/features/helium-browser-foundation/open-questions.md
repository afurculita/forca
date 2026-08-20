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

## Notes

**Q1 and Q4 are the ones that can stop the browser entirely.** Both are
explicitly proof gates rather than engineering tasks, and neither is answerable
by building more.
