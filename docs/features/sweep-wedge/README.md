---
title: Dunton — Sweep cited research synthesis
type: charter
app: dunton
feature: sweep-wedge
delivery_status: queued
date: 2026-08-14
surface: extension
roadmap_phase: 3
depends_on: [project-continuity-loop, runtime-policy-and-consent, extension-hud]
tags: [charter, sweep, synthesis, run, citations, hud]
---

# Sweep — cited research synthesis

## Current definition

Sweep is Dunton's first bounded, useful Run: a person selects captured web
Resources, grants an exact model/egress scope, receives a cited research draft,
and explicitly saves a reviewed local artifact. The approved contract is the
[v2 design spec](../../specs/2026-08-13-sweep-wedge-v2-design.md).

The feature is queued behind its Phase 1 prerequisites. It is not a request to
resume the old Notion/CLI/Arc implementation.

## Scope when unblocked

- HUD-first invocation, selected-source tray, capture-all-swept-pages, and an
  optional question.
- A minimal durable Run lifecycle owned by the Runtime: context snapshot,
  grant, progress, cancel/recovery, audit, and review.
- Local-model-first synthesis, with an explicit stronger-provider re-run.
- Claim-to-Resource citations, side-panel review, full-page escalation, and
  explicit save to the local Project.

## Boundaries

- Only selected, already-captured Resources may enter a Run.
- The extension never holds credentials or makes model/provider calls.
- A provider cannot directly mutate a Project; a person reviews and confirms a
  local Change Set.
- No Notion/cloud mirroring, autonomous web fetch, browser control, provider
  Project synchronization, or automatic merge.

## Exit gate

Every factual claim resolves to a Resource, excerpt, and capture timestamp or
is visibly marked unsupported. A pre-egress preview names exact scope,
provider, model, and budget; restart/cancellation never repeats egress or a
merge without consent. Verify fixture-backed unit/protocol/review E2E coverage
and one manually audited real-adapter Run.

## Historical input

[PRD.md](PRD.md), [decisions.md](decisions.md), and `issues/` preserve the
wedge-era research. They are not an executable backlog. The v2 design and this
charter are the current entry point when the dependency gate opens.
