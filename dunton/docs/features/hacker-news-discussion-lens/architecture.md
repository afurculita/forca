---
title: Dunton — Hacker News Discussion Lens — architecture
type: architecture
app: dunton
feature: hacker-news-discussion-lens
status: draft
date: 2026-08-20
surface: extension
---

# Architecture — Hacker News Discussion Lens

A concrete Lens over the
[Site Lens foundation](../site-lens-foundation/architecture.md). It adds no
authority: everything here runs inside the foundation's audited one-document
read, ephemeral projection, and source-anchor contract.

## 1. What this Lens adds

A first-party versioned descriptor for a public discussion thread — public route policy, extractor
version, allow-listed renderer modules, and sanitized fixtures — plus the
presentation that makes navigable, readable discussion possible.

## 2. What it does not add

No new permission, no persistent page access, no background scanning, no
capture, no egress, and no Project state. Opening the Lens changes nothing
durable; **Return to original** restores the page and invalidates the
projection.

## 3. Reversibility is the product

Every view state is reversible and source-linked. A derivative that cannot
resolve to a local source anchor does not ship — for a public reference surface,
an unattributable transformation is worse than no transformation.

## 4. Verification

Sanitized fixtures and visual-regression tests, never user browsing data.
Route, extraction, and renderer regressions must fail the build rather than
degrade quietly in front of a reader.
