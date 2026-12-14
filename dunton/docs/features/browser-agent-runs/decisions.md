---
title: Dunton — Browser agent Runs — decisions
type: decisions
app: dunton
feature: browser-agent-runs
---

# Decisions — Browser agent Runs

Append-only.

## 2026-09-11 — Charter proposed for Aside parity

**Decision**: Propose this charter as the home for general site-acting Runs.
It is not queued.

**Reason**: Founder direction that Dunton covers every Aside capability. The
largest gap in the parity map is an agent that works in the person's
logged-in sites.

**Evidence basis**: [Aside analysis](../../research/2026-09-11-aside-analysis-and-dunton-implications.md)
rows 1–3 and the [verification addendum](../../research/2026-09-11-aside-verification-addendum.md)
§ Proposed ownership.

## 2026-09-11 — Read and navigate ship before any mutating verb

**Decision**: Stage 1 carries only `browser.read_visible`,
`browser.read_background`, and `browser.navigate`.

**Reason**: ADR-0029 disables mutating capabilities unless named explicitly.
ADR-0033 keeps `browser.fill`, `browser.submit`, and `credential.use` out of
Full access. No accepted decision yet authorizes them. This is a consequence
of those ADRs, not a new policy.

**Evidence basis**: [ADR-0029](../../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md)
§ typed capabilities; [ADR-0033](../../decisions/ADR-0033-run-permission-modes.md)
§ 4.
