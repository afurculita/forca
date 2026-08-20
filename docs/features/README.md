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

- [Helium Browser Foundation](helium-browser-foundation/README.md) records the
  accepted Helium-derived browser base, upstream/rebase discipline,
  rebranding/service cleanup, GPL source-release obligations, adaptive
  Browse/Assist/Workbench integration, and public-release gates. It is not in
  the current queue; a bounded unchanged-build rehearsal may reduce technical
  risk, while product distribution still waits for BrowserHost and ordinary
  browser-quality proof.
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

## Chartering backlog

The [decision coverage map](../roadmap/03-decision-coverage.md) is the audit of
which accepted decision each charter implements. Fourteen gaps are open. None
of them is a scheduling decision — an accepted ADR with no owning charter is a
decision nobody is accountable for shipping.

**Charters that exist but do not cite the ADR they implement.** A documentation
defect, fixed in place:

| Charter | Must cite |
| --- | --- |
| [runtime-policy-and-consent](runtime-policy-and-consent/README.md) | [ADR-0006](../decisions/ADR-0006-steward-and-isolated-workers.md) |
| [workshop](workshop/README.md) | [ADR-0013](../decisions/ADR-0013-declarative-project-workshop.md) — currently cites only ADR-0014 |
| [site-lens-foundation](site-lens-foundation/README.md) | [ADR-0016](../decisions/ADR-0016-site-lenses.md) — currently cites **no** ADR |
| [extension-hud](extension-hud/README.md) | [ADR-0021](../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md) |

**Charters needed for newly adopted decisions.** All gated; none enters the
queue on acceptance:

| Planned charter | Decision | First work |
| --- | --- | --- |
| `platform-navigation-adapters` | [ADR-0028](../decisions/ADR-0028-platform-navigation-adapters.md) | RFC-0010 Phase 0 — support-class assignment, descriptor schema, allowlist, fixture runner, adversarial input testing. Depends on Dunton Bangs. |
| `development-sessions` | [ADR-0029](../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md) | Gates 0–6, starting with the extension/Runtime vertical slice and the BrowserHost proof |
| `attention-controls` | [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md) | Phase 0 — the foreground-time semantic contract and its user research |
| `dunton-protocol` | [ADR-0031](../decisions/ADR-0031-dunton-protocol-architecture.md) | Work package A — inventory and authority map, which also answers Decision B |

**Charters needed for older unowned decisions:**

| Planned charter | Decision |
| --- | --- |
| `desktop-companion` | [ADR-0011](../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md) — installation and pairing has no owner, though the extension MVP depends on it |
| `code-environments` | [ADR-0023](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md) — now a named dependency of ADR-0029 |
| `open-project-vaults` | [ADR-0022](../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md) |
| `portable-interchange` | [ADR-0020](../decisions/ADR-0020-portable-interchange-and-destination-projections.md) |
| `provider-conversations` | [ADR-0017](../decisions/ADR-0017-provider-conversation-resources-and-tab-views.md) |
| `knowledge-domains` | [ADR-0019](../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md) |

`browser-action-hud/` is an empty directory with no charter, no index entry, and
no owning decision. Remove it or charter it; do not leave it as an implied
work item.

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
