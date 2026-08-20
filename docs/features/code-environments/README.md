---
title: Dunton — Code Environments
type: charter
app: dunton
feature: code-environments
delivery_status: proposed
date: 2026-08-20
surface: platform
depends_on: [runtime-policy-and-consent, open-project-vaults]
owns_adr: [ADR-0023]
requires_adr: [ADR-0015, ADR-0022]
tags: [charter, code, environments, runs, isolation]
---

# Code Environments

## Outcome

A person attaches a named code environment and starts a bounded Coding Run against a frozen base revision with explicit roots, isolation, capabilities, outputs, and review.

## Delivery boundary

Repository changes remain Coding Run outputs, never hidden side effects of a browser or verification session. Environment attachment grants no execution authority by itself.

## Acceptance criteria

- Runs name the environment, revision, roots, isolation mode, and exact capabilities.
- Cancellation, restart, stale bases, and partial outputs are recoverable and attributable.
- Changes return through the shared Change Set review contract.

## Contract links

- [ADR-0023](../../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md)
- [Runs, review, and merge](../../product/05-runs-review-and-merge.md)

