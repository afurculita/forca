---
title: Dunton delivery work
type: feature-index
app: dunton
surface: platform
status: active
date: 2026-08-14
---

# Dunton delivery work

This is the implementation queue for the current platform. Each charter is a
vertical slice, not a separate product: its host uses the Runtime to read or
write the canonical local Project. Start from the first unmet dependency.

| Order | Work item | Surface | Exit gate |
| --- | --- | --- | --- |
| 1 | [Project continuity loop](project-continuity-loop/README.md) | Chrome extension | Explicit capture, re-entry, and chosen Working Set restore work across restart. |
| 2 | [Runtime policy and consent](runtime-policy-and-consent/README.md) | platform | Runtime independently validates scope, consent, audit, and egress. |
| 3 | [Extension HUD](extension-hud/README.md) | Chrome extension | User-summoned HUD uses the same approved Runtime contract as the side panel. |
| 4 | [Sweep — cited research synthesis](sweep-wedge/README.md) | extension + Runtime | A selected-resource Run returns a cited draft and only a reviewed local change can save it. |

The delivery order is also summarized in the
[implementation sequence](../roadmap/00-implementation-sequence.md). A feature
may be designed in parallel with an earlier dependency, but it may not ship
until every dependency's exit gate has passed.

## Completed or non-queue work

- [Wedge re-derivation](wedge-rederivation/README.md) is completed provenance:
  it translated the old research-copilot ideas into the current platform.
- [Workshop tracker](workshop/README.md) is an implemented, bounded technical
  spike. It does not set the delivery order for Forgehouse or generic Crafts.
- The old Sweep PRD and issue tree remain in
  [`sweep-wedge/`](sweep-wedge/) as historical research input. Do not resume
  them; the approved v2 design and current charter replace them.
