---
title: Dunton — Dunton Bangs
type: charter
app: dunton
feature: dunton-bangs
delivery_status: proposed
date: 2026-08-20
surface: browser
roadmap_phase: 5
depends_on: [helium-browser-foundation]
owns_adr: [ADR-0026]
requires_adr: [ADR-0012, ADR-0025]
tags: [charter, browser, navigation, search, omnibox, bangs]
---

<!-- markdownlint-disable MD025 -->
# Dunton Bangs
<!-- markdownlint-enable MD025 -->

## Outcome

Once Dunton Browser owns the omnibox, a person reaches the service they
already had in mind in one step instead of searching generally and clicking
through.

- A **Dunton Bang** is an explicit local alias that expands omnibox input into
  a validated direct-search URL: `!wiki octopus` goes straight to Wikipedia's
  search.
- Resolution happens in Browser Core **before** RoutePlan computation, and its
  only authority is the destination URL. Routing still chooses the space.
- Core routes ship as a pinned, checksum-verified, HTTPS-only, validated
  browser artefact. Favourites, custom routes, and disabled routes are
  Profile-local browser data, surfaced as a small **My Bangs** shelf.
- A **Route Card** names the service, external host, unaltered query, and route
  source before navigation, with one-step pin, disable, and search-normally
  actions.

The normative contract is
[ADR-0026](../../decisions/ADR-0026-browser-local-direct-search-bangs.md) with
[product/09 § Direct-search bangs resolve before routing](../../product/09-browser-contexts-and-routing.md)
and the ADR-0012 Amendment (2026-08-20: Direct-search bang resolution before
RoutePlan); [RFC-0006](../../rfcs/RFC-0006-dunton-bangs.md) is the review
history, decision rationale, and gate record.

## Naming

The user-facing name is **Dunton Bang**, and the shelf is **My Bangs**. The
punctuation is `!`, matching the pattern people already know from DuckDuckGo.
It is never called a command, and no surface may describe it as one: a bang
navigates, and Project intent belongs to the knowledge-aware command surface.

## Why and constraints

Jobs: reach a known service's search directly; keep a personal set of frequent
destinations; see where a search is about to send you before it goes.

Constraints that shape every decision here:

- **No context authority.** A bang never selects, infers, creates, or unlocks a
  Project, Profile, identity, named browsing space, View, Run, agent action, or
  capture. Its one carve-out is `!as`, which selects a Persona *after* space and
  Profile routing have resolved.
- **No command namespace.** `!d:*` and anything comparable are prohibited.
- **No query egress.** The resolver makes no network call before navigating
  directly to the destination — no Dunton proxy, redirect service, or query log.
- **No catalogue trust.** Upstream data is source material, validated at build
  time, never a runtime trust boundary.
- **Two-host boundary.** Pre-navigation omnibox ownership is Dunton
  Browser-only; the Chrome extension gains no permission and mimics no omnibox.

## In scope

1. **Resolver stage.** Leading `!trigger query` grammar: one bang at the start
   of input, case-insensitive Unicode-safe alias matching, non-empty query in
   v1, `!!` literal escape, URL-shaped input winning first, and ordinary-search
   fallback for anything unknown, malformed, or ambiguous.
2. **Catalogue pipeline.** Pin an upstream revision and verify a checksum;
   normalise into the minimal route schema; validate syntax, URLs, collisions,
   and generated output; emit a versioned attributed artefact; retain
   last-known-good on failure; release a reviewed core subset first.
3. **Template validation.** HTTPS absolute URL, one explicit supported query
   placeholder, no embedded credentials, exactly one query insertion — at both
   ingest and custom-route creation.
4. **Profile-local customization.** Favourites, custom routes, disabled routes,
   their schema, migration, export, and deletion behaviour, with tested
   cross-Profile isolation.
5. **Route Card disclosure.** Completion-time card, first-use clarity for a
   custom or unfamiliar route, and graceful repair when a saved route breaks.
6. **Two-stage explanation.** The resolver names the destination URL it built;
   the existing RoutePlan rationale continues to name the space it chose.

## Explicit non-goals

- Replacing a person's default search engine.
- Duplicating DuckDuckGo's full catalogue or its interface.
- Team-, workspace-, or Project-shared bangs.
- Inference from browsing history, page contents, or agent memory.
- Identity switching, policy bypass, login automation, or credential handling.
- A Chrome-extension omnibox substitute, or any general Dunton command language.
- Trailing syntax (`octopus !wiki`) in the first public release.

## Interaction contract

- Ranking may use explicit favourites and recency inside one Profile only, and
  must stay inspectable and removable.
- An unknown bang never resolves to a near match or a substituted service.
- Resolving a bang creates no durable Project, Run, capture, or bang-specific
  history record beyond ordinary navigation policy; RoutePlan rationale is
  minimised rather than carrying query text.
- Disclosure is informational — not a second confirmation ceremony on every
  search.

## Acceptance criteria

- A tested core route set serves the browser's intended first audiences under
  the ADR-0026 inclusion standard.
- Completion and Route Cards clearly distinguish a bang, an ordinary search,
  and a URL.
- Escape, unknown-bang fallback, keyboard access, screen-reader wording, and
  localisation all have specified behaviour.
- Profile-local customization has a documented schema, migration, export, and
  deletion path, and cross-Profile isolation is tested.
- The importer rejects every unsupported URL and template category, and
  custom-route creation exposes the final host.
- The feature makes no resolver network request before destination navigation
  and introduces no new extension permission.

## Verification and handoff

First work is the RFC-0006 gates — product/interaction, routing/state, and
catalogue/privacy/security. Nothing is queued until they pass and the
ADR-0012 typed contract seam lands. Source licence and attribution are
re-verified at implementation time.

The explicit falsifier stands: if a design cannot resolve the URL locally
without separately retaining the query, or cannot hand it to the ordinary
RoutePlan without letting the bang choose a Profile, Project, identity, or
browsing space, Dunton does not ship bangs.

## Contract links

- [ADR-0026: Browser-local Dunton Bangs](../../decisions/ADR-0026-browser-local-direct-search-bangs.md)
- [ADR-0012: Profile-bound Browser Contexts and safe link handoff](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [ADR-0021: Knowledge-aware command box](../../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md)
- [ADR-0025: Profile bookmarks and Library](../../decisions/ADR-0025-profile-bookmarks-and-library.md)
- [product/09: Browser contexts, browsing spaces, and routing](../../product/09-browser-contexts-and-routing.md)
- [architecture/14: Knowledge-aware command surface](../../architecture/14-knowledge-aware-command-surface.md)
- [RFC-0006: Dunton Bangs](../../rfcs/RFC-0006-dunton-bangs.md)
- [RFC-0010: Major Platform Navigation Adapters](../../rfcs/RFC-0010-major-platform-navigation-adapters.md)
- [Research note: Helium, DuckDuckGo, and Dunton Bangs](../../research/2026-08-20-helium-duckduckgo-and-dunton-bangs.md)
