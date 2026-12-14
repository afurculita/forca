---
title: Dunton — Platform navigation adapters
type: charter
app: dunton
feature: platform-navigation-adapters
delivery_status: proposed
date: 2026-08-20
surface: browser
depends_on: [dunton-bangs]
owns_adr: [ADR-0028]
requires_adr: [ADR-0026, ADR-0012]
tags: [charter, browser, navigation, adapters, routes]
---

# Platform navigation adapters

## Outcome

A person reaches a supported platform through a visible, deterministic URL transformation with evidence-classed controls and a safe fallback.

## Delivery boundary

Phase 0 defines support classes, descriptors, allowlists, fixtures, and adversarial-input tests. Adapters build one URL; they do not scrape, reproduce results, post, or gain page authority.

## Acceptance criteria

- Every control is `documented` or `verified` and has locale/auth fixtures.
- Unknown or drifted behavior falls back without changing the query silently.
- Raw queries never pass through a Dunton service for local resolution.

## Contract links

- [ADR-0028](../../decisions/ADR-0028-platform-navigation-adapters.md)
- [RFC-0010](../../rfcs/RFC-0010-major-platform-navigation-adapters.md)

