---
title: Dunton Browser foundation track split
type: design-spec
app: dunton
status: approved
date: 2026-08-20
surface: browser
---

# Dunton Browser foundation track split

## Decision

Start Dunton Browser with an independent upstream-baseline track. Helium source
pinning, unchanged-build reproduction, fork hygiene, and rebase rehearsal do
not depend on the extension product loop. Browser workspace integration still
does.

## Boundaries

- `helium-upstream-baseline` owns H0–H3 and enters the queue at order 0 with no
  feature dependency.
- `helium-browser-foundation` retains ADR ownership and owns H4–H7. It depends
  on the upstream baseline and `sweep-wedge` before product integration ships.
- The baseline produces evidence and release-engineering capability, not a
  branded Dunton binary or user-facing Browser feature.
- No Dunton patch is applied until an unchanged Helium build is reproducible.

## Success

The split is complete when the queue and dependency graph express these two
tracks, the baseline has an enrolled state, and feature-contract validation
passes without weakening any Project, Runtime, BrowserHost, or release gate.
