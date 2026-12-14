---
title: Dunton — Development Sessions — open questions
type: open-questions
app: dunton
feature: development-sessions
---

# Open questions — Development Sessions

Three are carried from ADR-0029 as live research rather than closed by default.

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Can Chromium site-access controls reliably scope the initial official framework extensions without breaking them? | **Gate 3 spike** — research candidate | ADR-0029 refused to assume an answer. If they cannot, Profile-local scoped installs may not be deliverable as designed. |
| Q2 | What artifact format should **Capture bug** produce beyond screenshots, HAR, traces, and recorded flow? | Gate 6 | Must be replayable and redacted. |
| Q3 | Which acceptance-criteria format is expressive enough for a deterministic verdict without turning Dunton into a test-management tool? | Gate 6 | The narrow path between "too loose to decide" and "a test framework". |
| Q4 | Exact observability retention and memory budgets | Gate 2 measurements | Shape is fixed (session-scoped ring buffer); the numbers are not. |
| Q5 | Which diagnostics belong in native chrome versus a customised DevTools panel? | Charter design | Strip carries counts only; panel scope is open. |
| Q6 | Which tool-catalogue publisher and revocation process can Dunton sustain? | Charter design | Discipline is fixed (pinned, checksummed, versioned, release-train, revocation list); the operator is not. |
| Q7 | Does the technology inventory risk becoming a fingerprinting surface if exposed to agents? | Gate 5 | Read-tier capability, but the aggregate is identifying. |

## Notes

**Q1 is the one that can invalidate a stage.** Stage B — technology-aware
suggestions — assumes an official extension can be installed and scoped
Profile-locally without breaking. If Chromium's site-access controls cannot do
that reliably, the honest outcome is that Dunton recommends tools without
installing them, not that it installs them unscoped.

**Q3 has a known failure direction.** Pressure will push toward a richer
criteria language, and every increment moves closer to being a test-management
product. The constraint is deterministic verdicts, not expressiveness.
