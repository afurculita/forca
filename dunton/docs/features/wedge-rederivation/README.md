---
title: Dunton — Wedge Re-Derivation Charter
type: charter
app: dunton
feature: wedge-rederivation
delivery_status: completed
date: 2026-08-13
surface: platform
depends_on: []
owns_adr: []
requires_adr: [ADR-0002, ADR-0003]
tags: [charter, re-derivation, historical-wedge, feature-backlog]
---

# wedge-rederivation — Work-Item Charter

Formally map all 33 research-copilot wedge features (F-01…F-33) onto the
platform model, and amend the canonical corpus from that mapping. This pays
the debt the historical-wedge notes left open: the wedge inventories "must be
re-derived against the platform corpus before implementation" — that
re-derivation was never executed.

## Why (evidence, 2026-08-13 coverage audit)

A term-sweep of the platform corpus (`DUNTON.md`, `product/`, `architecture/`,
`roadmap/`, wedge files excluded) found the wedge's **rails** absorbed
(capture with provenance, context memory, review-before-write, installer,
egress guard, live-Run recovery, provider choice, Skills, exports) but its
**research-synthesis layer dropped with zero hits**:

| Dropped concept | Wedge feature(s) |
| --- | --- |
| Sweep — cited multi-tab synthesis into a durable brief | F-01 |
| Per-claim citations on every AI output | F-01, F-14, F-15 |
| Countercase (anti-confirmation-bias, named differentiator) | F-18 |
| Source-health classification (manufacturer / independent / anecdote / stale) | F-20 |
| Decision confidence + revisit dates and reminders | F-21, F-25 |

Faint echo only: "source contradiction detection" (one line, product/07
automation) ≈ Brief Delta (F-17).

## Inputs

- Historical-wedge docs (all tagged `surface: historical-wedge`):
  [product spec](../../archive/research-copilot/product-spec.md) (33 features
  §4, 55-surface inventory §5), [product wedge](../../archive/research-copilot/product.md),
  [architecture wedge](../../archive/research-copilot/architecture.md) (typed
  action contract §4.2, write policy §3.3),
  [roadmap wedge](../../archive/research-copilot/roadmap.md)
- [archived sweep-wedge PRD](../../archive/research-copilot/sweep-wedge-v1/PRD.md)
  (36 user stories) +
  [archived decisions](../../archive/research-copilot/sweep-wedge-v1/decisions.md)
  (FQ-1…FQ-4 resolutions)
- Extension sitemap ([docs/sitemap/extension/](../../sitemap/extension/), state-indexed page briefs)
- Platform corpus: [DUNTON.md](../../DUNTON.md), ADR-0001…0011,
  [product/07-feature-backlog.md](../../product/07-feature-backlog.md),
  [roadmap/00-implementation-sequence.md](../../roadmap/00-implementation-sequence.md),
  [architecture/01-domain-model.md](../../architecture/01-domain-model.md)

## Translation rules (platform corpus wins)

- Notion Brief → DPPS Project state (ADR-0003, ADR-0005); Notion at most an
  export/binding.
- Companion CLI host → Native Runtime + agent gateway (ADR-0007, ADR-0008).
- Typed action contract (`sweep_window`, `ask_page`, `compare_tabs`,
  `add_to_brief`) → Run starting contexts / capability verbs.
- HUD → side panel, Project Home, and Steward surfaces.
- Every feature gets one disposition: **absorbed** (already in corpus, cite
  where) · **transformed** (same value, new mechanism — cite both) ·
  **re-proposed** (add to product/07, wedge attribution `F-NN`) ·
  **dropped** (explicit founder sign-off required per feature).

## Deliverables

1. `rederivation.md` in this folder — 33-row disposition table (wedge feature
   → disposition → corpus anchor), the audit's 5 dropped concepts resolved
   first.
2. Reviewable amendments to `product/07-feature-backlog.md` (likely a
   "Research synthesis" group) and, if sequencing changes, to
   `roadmap/00-implementation-sequence.md`.
3. `FOUNDER-QUESTIONS:` block for every contested drop — dropping a feature
   is a founder decision, never a mapping default.
4. Recommendation on the fate of the in-flight
   [archived sweep-wedge state](../../archive/research-copilot/sweep-wedge-v1/STATE.md)
   (then `blocked`, wedge-era scope) — retire, re-scope onto platform rails,
   or hold.

## Completion and handoff

The 33-row re-derivation and approved corpus amendments are complete. Its live
handoff is [Sweep — cited research synthesis](../sweep-wedge/README.md), which
uses the approved v2 design rather than the old wedge implementation. This item
has no remaining implementation work.
