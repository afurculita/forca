---
title: Dunton — Guest-First Link Preview
type: charter
app: dunton
feature: guest-first-link-preview
delivery_status: proposed
date: 2026-08-20
surface: browser
roadmap_phase: 5
depends_on: [helium-browser-foundation, ephemeral-browsing]
owns_adr: []
requires_adr: [ADR-0012]
tags: [charter, browser, routing, link-safety, privacy, external-links]
---

<!-- markdownlint-disable MD025 -->
# Guest-First Link Preview
<!-- markdownlint-enable MD025 -->

## Outcome

Once Dunton Browser owns RoutePlan resolution and the
[ephemeral-browsing](../ephemeral-browsing/README.md) Guest window exists,
link safety becomes two-stage:

- **Stage 0 — navigation hazards**, enforced before routing for every
  navigation source and never suppressed by any rule or preference:
  externally delivered `javascript:` refused outright, external top-level
  `data:` refused, credential-bearing URLs refused with **Open without the
  embedded password** as the primary recovery. The engine's Safe Browsing
  interstitial stays authoritative.
- **Stage 1 — advisory diversion** at the unruled routing tail: a
  deterministic, browser-local signal opens the link in a **guest
  preview** — a restricted Guest window with a preview bar — instead of the
  General-space-or-ask fallback. The unknown page sees a stranger; one
  click promotes a legitimate page into a real named space as a fresh load
  or records an ordinary origin-to-space rule.

The normative contract is
[product/09 § Guest-first link preview](../../product/09-browser-contexts-and-routing.md#guest-first-link-preview)
with the ADR-0012 Amendment (2026-08-20);
[RFC-0008](../../rfcs/RFC-0008-guest-first-safe-link-preview.md) is the
review history, decision rationale, and gate record.

## The escape contract

The charter's governing invariant, inherited from RFC-0008:

> Every advisory diversion is escapable in one action, explains itself, and
> can be turned off at the level that fired it — origin, signal family, or
> the whole feature. Single-navigation escape is stateless.

Stage 0 has no master switch; its overrides are explicit and
per-navigation. Stage 1 has a master switch that leaves the manual *Open
in Guest* affordances intact.

## Why and constraints

An unruled external link today lands in a General space — organizationally
safe, but it still carries a real Profile's cookies and autofill to an
unknown destination. A guest preview is strictly stronger for an untrusted
link, and promotion costs nothing new because cross-context opens are
already fresh loads.

Boundaries:

- Routing preferences are never a security surface: no hazard allowlist
  exists, and origin-to-space rules clear **advisory** behavior only.
- All signals are deterministic and evaluated locally; no model sits in the
  routing path; no URL leaves the device beyond existing Safe Browsing.
- Signal-evaluation failure produces no verdict: Stage 1 fails open to
  today's behavior, never closed.
- Verdicts and configuration are Browser-Core-local. Durable residue is
  exactly rules the person created plus URL-free aggregate counters — no
  preview history, no per-URL suppression store, no verdict log.

## In scope

- The host spike of RFC-0008 § Delivery gates: pre-navigation verdict
  availability and timing, late/absent-verdict behavior, and
  early-refusal/interstitial interaction (never two competing warnings).
- The typed RoutePlan verdict-and-evidence extension (signal family,
  matched rule or heuristic, stage) in `packages/browser-contracts`.
- v1 signal families and their one settings surface: platform safety
  verdicts (on), URL-shape heuristics with their definitional bounds (on),
  source-class rules with a confirmable starter set (on) — including the
  scoped priority-3 exception: a cross-origin navigation leaving a
  configured source-class origin proceeds to tail evaluation, saved rules
  still winning — and first-seen origin (off, explicit opt-in), which
  queries exactly one Profile and never a locked one.
- The preview itself: restricted posture while in preview state (downloads,
  permission prompts, external-protocol launches blocked), zero-decision
  reading, at most two visible bar actions with **Open in [destination]**
  primary (reload disclosed), overflow rule creation (space only — never a
  site-to-container preference), **Keep browsing as guest** conversion that
  lifts restrictions, per-family icons, and preview-session coalescing in
  one disclosed window per source.
- The neutral-fallback offer when a saved rule targets a locked space
  (RFC-0004 composition).
- URL-free aggregate counters feeding the settings surface.

## Explicit non-goals

- AI or model-based link classification in the routing path.
- Malware-protection claims; this is identity-and-interaction hygiene over
  the engine's Safe Browsing, and copy says so.
- Durable per-URL suppression or any store of escaped URLs.
- Network anonymity, fingerprint resistance, anti-detection.
- Any Dunton for Chrome implementation.

## Interaction contract

| Situation | Default | Safe result |
| --- | --- | --- |
| External link, no rule, no signal | Today's behavior: General space or ask | Unchanged. |
| Saved rule or direct selection | Routes normally | Advisory signals never fire above the tail; Stage 0 still applies. |
| Advisory signal at the tail | Guest preview, page readable immediately | Bar names the signal; one click opens in the resolved destination (fresh load, disclosed). |
| `javascript:` / external `data:` URL | Refused with plain explanation | Never previewed, never executed. |
| Credential-bearing URL | Refused; **Open without the embedded password** primary | Explicit per-navigation proceed remains; nothing remembered per-origin. |
| Person dismisses the bar | Window converts to ordinary Guest; restrictions lift | Blocked-download override routes through this conversion. |
| Rule targets a locked space | Neutral prompt may offer guest preview | Destination identity never leaks. |

## Acceptance criteria

- No routing rule, selection, or inheritance can suppress a Stage 0 hazard;
  no hazard is origin-allowlistable.
- Every diversion names its signal, links its family setting, and honors
  the escape contract end to end; the master switch fully restores plain
  General fallback.
- A ruled destination never previews (source-class exception included);
  first-seen never queries a locked Profile or crosses Profiles.
- Stage 1 demonstrably fails open under signal-evaluation failure and late
  verdicts.
- After a preview closes, nothing persists except explicitly created rules
  and URL-free counters.
- Promotion is a fresh load in the destination space with the resolved
  Persona applied per RFC-0009's session rules when one applies.

## Verification and handoff

Run the RFC-0008 § Delivery gates: host spike, typed contract extension,
fatigue research (diversion and escape rates per family — gating any
default stricter than shipped), and comprehension research (people read the
preview as identity hygiene, not malware protection, and understand
promotion moves them to a real Profile). Test hostile links across schemes,
redirect chains, webmail/chat sources, OS handoffs, locked-Profile rules,
and preview-to-Guest conversion. Collect no URLs or page content.

## Contract links

- [product/09 § Guest-first link preview](../../product/09-browser-contexts-and-routing.md#guest-first-link-preview)
- [ADR-0012 Amendment (2026-08-20)](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [RFC-0008: Guest-First Safe Link Preview](../../rfcs/RFC-0008-guest-first-safe-link-preview.md)
- [Ephemeral Browsing charter](../ephemeral-browsing/README.md) — owns the Guest window this feature previews in
- [RoutePlan resolution](../../sitemap/browser/20-routeplan-resolution.md) and [External link handoff](../../sitemap/browser/22-external-link-handoff.md) sitemap pages
- [Browser state contract](../../sitemap/browser/state-contract.md)
- [RFC-0009: Profile-local Personas](../../rfcs/RFC-0009-profile-local-personas.md) — session selection composes after this feature's two stages
