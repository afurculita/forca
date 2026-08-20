---
title: Dunton delivery work
type: feature-index
app: dunton
surface: platform
status: active
date: 2026-08-17
---

<!-- markdownlint-disable MD025 -->

# Dunton delivery work

This is the implementation queue for the current platform. Each charter is a
vertical slice, not a separate product: its host uses the Runtime to read or
write the canonical local Project. Start from the first unmet dependency.

## Current delivery queue

| Order | Work item | Surface | Exit gate |
| --- | --- | --- | --- |
| 1 | [Project continuity loop](project-continuity-loop/README.md) | Chrome extension | Explicit capture, re-entry, and chosen Working Set restore work across restart. |
| 2 | [Runtime policy and consent](runtime-policy-and-consent/README.md) | platform | Runtime independently validates scope, consent, audit, and egress. |
| 3 | [Project Threads](project-threads/README.md) | platform | A person converses in a bound Project Thread over explicitly selected context: Tier-0 local answers by typing, Tier-1 confirmed provider egress, Tier-2 granted tool/connector use — each tier Runtime-validated and receipted per [ADR-0024](../decisions/ADR-0024-central-project-threads.md). |
| 4 | [Extension HUD](extension-hud/README.md) | Chrome extension | User-summoned HUD centers the active Project Thread and uses the same approved Runtime contract as the side panel. |
| 5 | [Sweep — cited research synthesis](sweep-wedge/README.md) | extension + Runtime | A selected-resource Run, invoked from a Thread, returns a cited draft and only a reviewed local change can save it. |
| 6 | [Site Lens foundation](site-lens-foundation/README.md) | platform | An explicit, source-anchored, read-only Lens session is policy-authorized and leaves no implicit Project state. |
| 7 | [Wikipedia Reading Lens](wikipedia-reading-lens/README.md) | Chrome extension + Browser | A public article can be transformed locally and reversed without capture, egress, or persistent page access. |
| 8 | [Hacker News Discussion Lens](hacker-news-discussion-lens/README.md) | Chrome extension + Browser | A public discussion becomes easier to read and navigate, with every view state reversible and source-linked. |

The [implementation sequence](../roadmap/00-implementation-sequence.md) is
non-authoritative narrative and rationale only. This table is the sole
machine-read membership/order source: a feature may be designed in parallel
with an earlier dependency, but it may not ship until every dependency's exit
gate has passed.

The harness reads this table for queue membership and order. Each linked charter
owns `depends_on` and `delivery_status`; its `.work/STATE.md`, when enrolled,
owns the current execution status. Do not duplicate any of those fields here.

## v1 launch bundle

Per [ADR-0024](../decisions/ADR-0024-central-project-threads.md), items 1–5
are one launch: the floating Thread (HUD) with skills (structured Run kinds,
Sweep first), memory (Project Knowledge), and connectors (MCP) is Dunton's
primary selling point, and no outward Stage-2 launch happens on a subset of
it. Items may still ship Stage-1 individually as they pass their exit gates;
Site Lenses and later work are post-launch.

Site Lenses begin only after Sweep. They are a constrained, first-party
presentation track; they are not an early Craft/plugin SDK or an expansion of
the HUD's page-access authority.

## Future browser work

- [Glance](glance/README.md) formalizes the temporary-link routing fallback as
  a browser-only provisional-link View. It begins only
  after BrowserHost, ordinary browser quality, named browsing spaces,
  identity-stable Window containment, and safe route planning are proven; it
  does not expand the Chrome extension's permissions or capabilities.

## Completed or non-queue work

- [Wedge re-derivation](wedge-rederivation/README.md) is completed provenance:
  it translated the old research-copilot ideas into the current platform.
- [Workshop tracker](workshop/README.md) is an implemented, bounded technical
  spike. It does not set the delivery order for Forgehouse or generic Crafts.
- A VS Code companion and Agent Host Protocol adapter are not delivery work.
  They remain parked by
  [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md) until its
  bounded research and objective protocol-stability gate are met; do not add
  either to this queue by treating a generic editor handoff as an integration.
- RFC-0002's Herdr direction is also not delivery work. It permits only a
  bounded, non-product D5-B compatibility/threat-model spike; no adapter,
  persistent state, screen, or queue item exists until a later charter makes a
  separate scheduling decision.
- The old Sweep PRD and issue tree remain in
  [`sweep-wedge/`](sweep-wedge/) as historical research input. Do not resume
  them; the approved v2 design and current charter replace them.
