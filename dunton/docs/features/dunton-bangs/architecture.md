---
title: Dunton — Dunton Bangs — architecture
type: architecture
app: dunton
feature: dunton-bangs
status: draft
date: 2026-08-20
surface: browser
---

# Architecture — Dunton Bangs

Specifies the resolver stage accepted in
[ADR-0026](../../decisions/ADR-0026-browser-local-direct-search-bangs.md).

## 1. Stage position

```text
omnibox text
  → Stage 0 hazards
  → bang resolution        ◄── this charter; authority = the URL, nothing else
      (platform adapters nest INSIDE this stage — ADR-0028)
  → RoutePlan              ◄── owns space and placement
  → Attention Gate
  → navigation
```

> The bang picks the URL; routing still picks the space.

## 2. Grammar

Canonical form is `!trigger query`. Eight fixed rules: resolve at most one
leading token; match aliases case-insensitively with Unicode-safe
normalisation; require a non-empty query in v1; preserve the query for display
and encode only at the validated template boundary; `!!` escapes to a literal
bang search; URL-shaped input wins before bang parsing; unknown, malformed, or
ambiguous input falls back to ordinary search; and `!as <persona> <input>`
re-enters the grammar with the remaining input.

`!d:*` or any reserved Dunton command namespace is **prohibited** — Project
intent belongs to the command surface under
[ADR-0021](../../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md).

Trailing syntax (`octopus !wiki`) is out of the first release.

## 3. The catalogue is a build artefact

Pin an upstream revision and verify a checksum → normalise into the minimal
route schema → run syntax, URL, collision, and generated-output validation →
emit a versioned attributed artefact → retain last-known-good on failed update.

Accept only HTTPS absolute URLs with exactly one supported query placeholder and
no embedded credentials. Reject relative URLs, `file:`/`data:`/script schemes,
zero- and multi-query templates, unreviewed duplicate aliases, and HTTP routes.

**A route that cannot be validated is not shipped.** Kagi Bangs is the preferred
MIT-licensed seed and remains source material, never a runtime trust boundary.

## 4. Profile-local customization

Favourites, custom routes, and disabled routes live in the active Profile's
browser settings as a **My Bangs** shelf — Profile-local browser data on exactly
[ADR-0025](../../decisions/ADR-0025-profile-bookmarks-and-library.md)'s terms.
Cross-Profile isolation is a tested property.

Quiet local ranking may use explicit favourites and recency within one Profile.
It may not read history, page content, or agent memory, or infer across
Profiles.

## 5. No query retention

The resolver makes no network request before navigating. There is no Dunton
proxy, redirect service, or query log. RoutePlan rationale is minimised so
placement is explainable without retaining query text.

## 6. Two explanation lines, two stages

The resolver names the destination URL it built; RoutePlan independently names
the space it chose. One merged sentence is not acceptable evidence that the bang
did not override routing.
