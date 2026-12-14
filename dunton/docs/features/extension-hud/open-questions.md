---
title: Dunton — Extension HUD — open questions
type: open-questions
app: dunton
feature: extension-hud
---

# Open questions — Extension HUD

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | User-visible hotkey and visual defaults | Feature design | Explicitly not a justification for new browser privileges. |
| Q2 | Which layout — overlay, docked, drawer — is default, and on what signal? | Feature design | Must not lose a pending selection when switching. |
| Q3 | Behaviour on a CSP-heavy page that blocks the intended mount | Feature design | Needs a truthful degraded state, not a silent failure. |
| Q4 | Does the HUD persist a draft across an accidental close? | Feature design | Interacts with provisional-Thread hold semantics. |
| Q5 | How is the command surface's mode indicated at a glance? | Feature design, with [ADR-0021](../../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md) | Mode must be visible before input, not after. |

## Notes

**Q3 matters more than it looks.** A HUD that silently fails to appear on some
pages teaches people it is unreliable, and the honest degraded state — "this
page blocks the overlay; open the side panel" — is more useful than a retry.
