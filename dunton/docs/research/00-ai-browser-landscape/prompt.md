---
title: Dunton — Current AI Browser Landscape
type: research-prompt
app: dunton
round: "00"
status: digested
mode: agent-executable
runner: codex-web-research
audit-priority: high
estimated-effort: half-day
created: 2026-08-07
completed: 2026-08-07
tags: [research, market, ai-browsers, competitive-landscape]
---

# Current AI Browser Landscape

## Decision this research informs

Which capabilities are now table stakes for Dunton's browser research-capture
copilot, which are strategically adjacent, and which agentic-browser patterns
should Dunton explicitly avoid in its first wedge?

Dunton is a personal, desktop-first research-capture copilot. Its first action
is **Sweep this window into an existing Brief**: a visible, editable set of
current-window tabs is sent to a locally authenticated Codex or Claude Code
provider, returns a cited draft for review, and only confirmed findings reach
a selected Notion Brief. Dunton deliberately is not a general browser agent or
an autonomous web-automation tool.

## Scope and method

- **Snapshot:** 2026-08-07.
- **In scope:** publicly available or actively shipping desktop browsers with
  first-party AI features, plus clearly labeled regional, beta, and emerging
  browser products found in a targeted scan.
- **"All features" means:** documented user-facing AI capabilities — context,
  research, actions, memory, integrations, outputs, controls, and plan/region
  gates. It does not attempt to inventory ordinary browser functions.
- **Out of scope:** a browser-use agent that does not ship a browser, a browser
  extension, an unrelated AI workspace, a discontinued product, or a browser
  merely capable of visiting an AI website.
- **Evidence bar:** first-party product, help, privacy, pricing, release-note,
  or source-repository documentation wherever available. Product marketing is
  marked lower confidence where no current help/security specification exists.
- **Deliverables:** a feature matrix, evidence-led findings, source index,
  explicit gaps, and a market watchlist.

## Interpretation guardrails

- Availability is not feature parity: preview, waitlist, plan, geography,
  operating-system, account, and hardware gates are recorded.
- An embedded assistant is not treated as an autonomous web agent.
- A vendor's statement that a product is private or local is not generalized
  beyond its documented data-routing and retention terms.
- The result is a targeted landscape, not a claim of a complete global market
  census; the category changes too quickly for that claim to be credible.

## Execution record

This was run as an `agent-executable` factual market audit. The resulting
comparison is in [feature-matrix.md](feature-matrix.md); supporting evidence,
quality notes, and all cited URLs are in [source-index.md](source-index.md).
