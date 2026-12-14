---
title: Dunton — Attention Controls
type: charter
app: dunton
feature: attention-controls
delivery_status: proposed
date: 2026-08-20
surface: browser
depends_on: [helium-browser-foundation]
owns_adr: [ADR-0030]
requires_adr: [ADR-0012, ADR-0016]
tags: [charter, browser, attention, quiet-mode, privacy]
---

# Attention Controls

## Outcome

A person creates understandable Profile-local navigation boundaries and a visible, time-bounded Quiet Mode without surveillance, moral judgment, or Project-context leakage.

## Delivery boundary

Phase 0 defines foreground-time semantics and validates the intervention ladder. The Attention Gate runs after RoutePlan and never routes, classifies page content, or changes the Chrome extension permission posture.

## Acceptance criteria

- Timers, overrides, restart recovery, media/PiP behavior, and multiple windows follow one tested semantic contract.
- Every intervention explains the rule and offers only its configured exceptions.
- Raw browsing history and URLs are not synced or exposed to Projects or models.

## Contract links

- [ADR-0030](../../decisions/ADR-0030-attention-controls-and-quiet-browsing.md)
- [RFC-0012](../../rfcs/RFC-0012-attention-controls-and-quiet-browsing.md)

