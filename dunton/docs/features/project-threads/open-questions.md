---
title: Dunton — Project Threads — open questions
type: open-questions
app: dunton
feature: project-threads
---

# Open questions — Project Threads

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Does a remembered Tier-1 consent expire by time, by count, or both? | Joint with [runtime-policy-and-consent](../runtime-policy-and-consent/open-questions.md) Q4 | The chip must show remaining validity truthfully whichever it is. |
| Q2 | What is the re-entry summary of a long Thread, and is generating it itself a Tier-1 action? | Charter design | Summarising with a provider to explain a Thread would egress it to produce a convenience. |
| Q3 | How much Project Knowledge is retrieved by default into a Tier-0 answer? | Charter design, with [ADR-0018](../../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md) | "Selected context" must stay meaningful; broad default retrieval erodes it. |
| Q4 | Which local model, and what happens when no local model is available? | Charter design | Tier 0 is the no-ceremony path; if it silently becomes Tier 1, the model collapses. |
| Q5 | How are MCP connector tools presented before first use? | Charter design | A tool list is a capability inventory; showing it is not the same as granting it. |
| Q6 | Does a held provisional Thread survive browser restart, or only the session? | Stage 2 design | ADR-0024-note says session; "held for the session and offered again on return" needs a precise boundary. |
| Q7 | Can a provider conversation be Tier-1 context? | Joint with [provider-conversations](../provider-conversations/open-questions.md) Q6 | Provider-to-provider egress people may not anticipate. |

## Notes

**Q4 is the one that can break the tier model.** If Tier 0 quietly falls back to
a cloud provider when no local model is present, then "just typing" sometimes
egresses and the whole ceremony ladder is a fiction. The safe answer is that
Tier 0 without a local model is *unavailable*, stated plainly, not upgraded.

**Q2 has the same shape at smaller scale** — a re-entry summary that requires
egress must be priced as Tier 1, however convenient it is.
