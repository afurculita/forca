---
title: Dunton — Browser agent Runs — open questions
type: open-questions
app: dunton
feature: browser-agent-runs
---

# Open questions — Browser agent Runs

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Which ADR authorizes `browser.fill` and `browser.submit`, and at what grain — per action, per origin, or per Run? | Before Stage 2 | Aside parity ("acts on sites") depends on this. ADR-0033 Full access does not cover it. |
| Q2 | Does the Chrome extension get Browser agent Runs, or only Dunton Browser? | Charter design | `chrome.debugger` shows a banner and is close to a raw DevTools endpoint, which ADR-0029's falsifier rules out. |
| Q3 | Does this charter wait for `development-sessions` to deliver the Agent Gateway's typed-capability stage, or deliver that stage itself? | Charter design | Decides whether `development-sessions` joins `depends_on`. |
| Q4 | Which harness runs first under ADR-0008? | Charter design | Candidates: Claude Agent SDK, Codex, OpenCode. The choice sets what "steer" can interrupt. |
| Q5 | When steer arrives during an in-flight action (a navigation or network wait), does the Run abort the action or finish it? | Architecture | Aborting is faster; finishing avoids half-done page state. |
| Q6 | How many effort levels? | Product | Aside exposes eight plus `ultrabrowse`. Fewer may be clearer. |
| Q7 | What is the quality bar? | Before Stage 1 ships | Dunton's own task suite versus a public benchmark such as Online-Mind2Web, where Aside self-reports 99.0%. |

## Notes

**Q1 decides parity.** Until it is answered, this charter covers Aside's
reading and research behavior but not its form filling.
