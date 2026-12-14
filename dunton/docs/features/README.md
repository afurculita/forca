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
| 1 | [Helium upstream baseline](helium-upstream-baseline/README.md) | Browser foundation | Exact upstream provenance, one unchanged official build/smoke plus an independently replay-ready packet, auditable patch/import mechanics, and one security-update rehearsal. |
| 2 | [Project continuity loop](project-continuity-loop/README.md) | Chrome extension | Explicit capture, re-entry, and chosen Working Set restore work across restart. |
| 3 | [Runtime policy and consent](runtime-policy-and-consent/README.md) | platform | Runtime independently validates scope, consent, audit, and egress. |
| 4 | [Project Threads](project-threads/README.md) | platform | A person converses in a bound Project Thread over explicitly selected context: Tier-0 local answers by typing, Tier-1 confirmed provider egress, Tier-2 granted tool/connector use — each tier Runtime-validated and receipted per [ADR-0024](../decisions/ADR-0024-central-project-threads.md). |
| 5 | [Extension HUD](extension-hud/README.md) | Chrome extension | User-summoned HUD centers the active Project Thread and uses the same approved Runtime contract as the side panel. |
| 6 | [Sweep — cited research synthesis](sweep-wedge/README.md) | extension + Runtime | A selected-resource Run, invoked from a Thread, returns a cited draft and only a reviewed local change can save it. |
| 7 | [Site Lens foundation](site-lens-foundation/README.md) | platform | An explicit, source-anchored, read-only Lens session is policy-authorized and leaves no implicit Project state. |
| 8 | [Wikipedia Reading Lens](wikipedia-reading-lens/README.md) | Chrome extension + Browser | A public article can be transformed locally and reversed without capture, egress, or persistent page access. |
| 9 | [Hacker News Discussion Lens](hacker-news-discussion-lens/README.md) | Chrome extension + Browser | A public discussion becomes easier to read and navigate, with every view state reversible and source-linked. |

The [implementation sequence](../roadmap/00-implementation-sequence.md) is
non-authoritative narrative and rationale only. This table is the sole
machine-read membership/order source: a feature may be designed in parallel
with an earlier dependency, but it may not ship until every dependency's exit
gate has passed.

The harness reads this table for queue membership and order. Each linked charter
owns `depends_on`, `owns_adr`, `requires_adr`, and `delivery_status`; its `.work/STATE.md`,
when enrolled, owns the current execution status. Do not duplicate any of those
fields here.

## How order is decided

Five layers, in precedence order. Nothing below overrides anything above.

| # | Layer | Owner | Decides |
| --- | --- | --- | --- |
| 1 | Membership and order | the queue table above | Which items are committed, and in what order |
| 2 | Dependency | each charter's `depends_on` | Which items must precede this one |
| 3 | Exit gate | the table's `Exit gate` column | When a dependency is *satisfied* — design may run in parallel, shipping may not |
| 4 | Launch bundle | [ADR-0024](../decisions/ADR-0024-central-project-threads.md) | That items 2–6 launch outward together, never as a subset; order 1 is an engineering preflight, not part of that bundle |
| 5 | Proof gates A–D | [roadmap/00](../roadmap/00-implementation-sequence.md#proof-gates-before-browser-investment) | Whether browser investment has been earned at all |

The tie-break inside layer 2 is **start from the first unmet dependency**.

Gated work adds a sixth layer: the owning ADR's own delivery gates are the
precondition for entering this queue at all. Order *among* gated items is the
[release order](../roadmap/03-decision-coverage.md#release-order) — a
reach-for-next ranking, never a schedule.

### Dependencies, ownership, and constraints

These answer different questions and must not be merged:

| Field | Means | Values |
| --- | --- | --- |
| `depends_on` | **Waits on shipped work.** This item cannot ship until every listed charter's exit gate has passed. | Feature slugs that exist as folders |
| `owns_adr` | **Ships a decision.** This charter is the single accountable owner of each listed ADR. | ADR ids; exactly one charter per non-constitutional ADR |
| `requires_adr` | **Is constrained by a decision.** The charter must comply with each listed ADR but need not own it. | ADR ids; any number of charters may cite one ADR |

Conflating them is what produced the `browser-contexts-and-routing` phantom:
seven charters declared a *decision* (ADR-0012) as a *work-item* dependency, so
the harness could never resolve their first unmet dependency. `depends_on` must
name a chartered feature folder; both ADR fields must name records in
[`decisions/`](../decisions/README.md).

The [decision coverage map](../roadmap/03-decision-coverage.md) is the canonical
human-readable ownership ledger. `scripts/check-features.mjs` verifies the
frontmatter has exactly one owner for every non-constitutional accepted ADR.

## v1 launch bundle

Per [ADR-0024](../decisions/ADR-0024-central-project-threads.md), items 2–6
are one launch: the floating Thread (HUD) with skills (structured Run kinds,
Sweep first), memory (Project Knowledge), and connectors (MCP) is Dunton's
primary selling point, and no outward Stage-2 launch happens on a subset of
it. Items may still ship Stage-1 individually as they pass their exit gates;
Site Lenses and later work are post-launch.

Site Lenses begin only after Sweep. They are a constrained, first-party
presentation track; they are not an early Craft/plugin SDK or an expansion of
the HUD's page-access authority.

## Browser foundation tracks

- [Helium upstream baseline](helium-upstream-baseline/README.md) is queue order
  1: an evidence-only source/build/rebase track with no Project dependency.
- [Helium Browser Foundation](helium-browser-foundation/README.md) retains the
  accepted Browser product contract, Browse/Assist/Workbench integration, and
  public-release gates. It consumes the proven upstream baseline but remains
  gated on the Project/Run stack before product integration ships.

## Future browser work
- [Glance](glance/README.md) formalizes the temporary-link routing fallback as
  a browser-only provisional-link View. It begins only
  after BrowserHost, ordinary browser quality, named browsing spaces,
  identity-stable Window containment, and safe route planning are proven; it
  does not expand the Chrome extension's permissions or capabilities.
- [Ephemeral Browsing](ephemeral-browsing/README.md) charters RFC-0007's
  Private and Guest windows and the device-handoff Guest session. Its first
  work is the RFC's seven host proofs; nothing is queued until they pass and
  the contract seam lands.
- [Guest-First Link Preview](guest-first-link-preview/README.md) charters
  RFC-0008's two-stage link safety (non-bypassable hazards; escapable
  advisory guest previews). It depends on Ephemeral Browsing's Guest window
  and begins with the RFC's host spike and typed RoutePlan verdict
  extension.
- [Profile-local Personas](profile-local-personas/README.md) charters
  RFC-0009's Profile-owned Personas, the "as" action grammar, and Cast
  comparison launchers. Its first work is the RFC's eight delivery gates —
  the Chromium storage-isolation proof first; nothing is queued until they
  pass and the ADR-0012 typed contract seam lands.
- [Bookmarks and the Profile Library](profile-bookmark-library/README.md)
  charters ADR-0025's Profile-local bookmark model: Chrome-identical save,
  the `BookmarkRecord` sidecar, Collections, explained retrieval, and
  suggest-only Library assist under one Profile-level indexing opt-in. Its
  first work is RFC-0005's product, portability, and security gates; nothing
  is queued until they pass, and it never enters Project or Steward context.

- [Dunton Bangs](dunton-bangs/README.md) charters ADR-0026's browser-local
  direct-search aliases: leading `!trigger query` resolution before RoutePlan,
  a pinned and validated core catalogue, Profile-local routes, and Route Card
  disclosure. Its first work is RFC-0006's product, routing, and catalogue
  gates; nothing is queued until they pass, and a bang never gains context
  authority beyond the destination URL.

## Chartered future platform work

Every accepted non-constitutional ADR now has exactly one owning charter. These
charters record accountability only; none joins the delivery queue without a
founder scheduling decision. Their reach-for-next order remains in the canonical
[decision coverage map](../roadmap/03-decision-coverage.md#release-order).

- [Desktop companion](desktop-companion/README.md)
- [Project composition](project-composition/README.md)
- [Provider conversations](provider-conversations/README.md)
- [Knowledge domains](knowledge-domains/README.md)
- [Portable interchange](portable-interchange/README.md)
- [Open Project Vaults](open-project-vaults/README.md)
- [Code Environments](code-environments/README.md)
- [Platform navigation adapters](platform-navigation-adapters/README.md)
- [Development Sessions](development-sessions/README.md)
- [Attention Controls](attention-controls/README.md)
- [Browser Shape](browser-shape/README.md) — proposed; owns proposed ADR-0034
- [Dunton Protocol architecture](dunton-protocol/README.md)

Proposed from the [Aside parity analysis](../research/2026-09-11-aside-verification-addendum.md)
(2026-09-11). They own no ADR yet and are not queued:

- [Browser agent Runs](browser-agent-runs/README.md)
- [Agent control surface](agent-control-surface/README.md)
- [Scheduled Runs](scheduled-runs/README.md)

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
- ADR-0025's `browser-bookmarks-v1` Chrome companion is also not delivery
  work and has no charter: it may be proposed only after its dedicated
  permission, threat-model, and lifecycle review, and it never changes the
  extension MVP's permission posture. The Dunton Browser side of ADR-0025 is
  chartered above as
  [Bookmarks and the Profile Library](profile-bookmark-library/README.md).
- RFC-0004's Protected Profiles are also not delivery work. They are accepted
  as a Profile-scoped boundary in
  [product/09](../product/09-browser-contexts-and-routing.md#protected-profiles)
  and ADR-0012; no charter, screen, key material, or queue item exists until
  the RFC's five gates are met and a later charter makes a separate scheduling
  decision.
- The old Sweep PRD and issue tree remain in
  [`sweep-wedge/`](sweep-wedge/) as historical research input. Do not resume
  them; the approved v2 design and current charter replace them.
