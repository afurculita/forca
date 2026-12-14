---
title: Dunton — Attention Controls — architecture
type: architecture
app: dunton
feature: attention-controls
status: draft
date: 2026-08-20
surface: browser
---

# Architecture — Attention Controls

Specifies the seams accepted in
[ADR-0030](../../decisions/ADR-0030-attention-controls-and-quiet-browsing.md).

## 1. Position in the pipeline

```text
navigation request
  → Stage 0 hazards
  → URL resolution (bang → adapter)
  → RoutePlan + Stage 1 advisory diversion
  → Attention Gate          ◄── here, on a FINAL RoutePlan
  → native navigation, or local hold page
```

The gate consumes a final RoutePlan and returns `allow`,
`hold(ruleId, reason, allowedActions)`, or `allowBounded(ruleId, expiresAt)` —
illustrative semantics, not a committed wire schema.

**It never routes.** A hold page opens in the already-selected context. If Stage
1 selected Guest, no Profile-local rule applies, and the gate can neither force
a destination out of Guest nor suppress the preview escape contract.

## 2. Context behaviour

| Context | Static rules | Durable aggregates |
| --- | --- | --- |
| Ordinary Profile space | Evaluated | Written (with opt-in) |
| Private | Evaluated from backing Profile | **None** |
| Guest | Skipped — no Profile | None |
| Protected Profile, locked | Redacted: names, targets, exceptions, aggregates | Quiesced |

## 3. Failure posture

V1 **fails open** for ordinary Attention Controls and visibly reports the
control was unavailable. This is deliberate: a fail-closed gate would be a
security control, and this is not one. Another browser, Profile, device, or
uninstall bypasses it, and the product must say so rather than imply strictness
it cannot enforce.

## 4. Foreground time

No timer may be implemented before one tested contract covers:

- tab visible **and** its window focused;
- concurrent tabs for one target not double-counting;
- background tabs excluded;
- OS sleep and browser suspension excluded;
- crash recovery unable to add unbounded time;
- explicit tested behaviour for picture-in-picture and background audio;
- the hold page itself not counting; and
- clock or time-zone change producing neither silent unlimited access nor
  punitive over-counting.

Working hypothesis: foreground wall-clock per Profile and target group, capped
at one concurrent counter.

## 5. Storage tiers

| Tier | Contents | Requires |
| --- | --- | --- |
| Static rules | Targets, conditions, interventions, exceptions | Ordinary Profile settings; local-only at v1 |
| Usage aggregates | Target group, local time bucket, foreground duration, optional visit count | **Separate explicit opt-in** |

Aggregates exclude raw URLs, paths, queries, titles, referrers, page content,
screenshots, and identity. Schedules and pause rules may ship before aggregates
exist; an allowance is never approximated from retained navigation logs.

## 6. Boundaries

- **Not a router** — see § 1.
- **Not a Site Lens** — no page inspection, hiding, or rewriting. An exact
  URL-surface rule evaluated *before* navigation is permitted precisely because
  it neither reads nor rewrites the loaded page.
- **Not Project state** — a Project may start a Quiet Mode only via a
  confirmation naming the Profile, affected spaces, preset, and end time. It
  stores no rule and receives no aggregate.
- **Not Persona-scoped** — Personas get no separate rules and cannot bypass the
  backing Profile's.
