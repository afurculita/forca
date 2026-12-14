---
title: Helium, DuckDuckGo, and Dunton Bangs
type: strategic-research-note
app: dunton
status: graduated-to-adr-0026
completed: 2026-08-20
tags: [research, browser, navigation, bangs, helium, duckduckgo, privacy]
---

# Helium, DuckDuckGo, and Dunton Bangs

## Executive call

Call the feature **Dunton Bangs**. They should be a quick, explicit, local
navigation affordance: `!wiki octopus` becomes a direct search at Wikipedia,
then moves through Dunton Browser's normal context-routing pipeline.

The recommended direction is:

1. Treat a bang as URL resolution, not as an assistant command, Project
   instruction, or routing rule.
2. Seed an auditable catalogue from the MIT-licensed
   [Kagi Bangs](https://github.com/kagisearch/bangs) dataset, pinned to a
   revision and checksum.
3. Keep favourites, disabled entries, and custom routes Profile-local.
4. Inherit Helium's native resolver as part of Dunton Browser's selected base
   where useful, but do not depend on Helium's bang catalogue, feed, or
   production Services.
5. Do not ingest or redistribute DuckDuckGo's undocumented raw bang asset
   without an explicit licence or written permission.

The reviewable proposal is [RFC-0006: Dunton Bangs](../rfcs/RFC-0006-dunton-bangs.md).
It intentionally proposes no change to today's Chrome extension.

## What a bang is

A bang is a compact instruction to build a destination URL from a query. It is
not a search engine, redirector, or intermediary that sees the query.

```text
!mdn URL API
  -> https://developer.mozilla.org/…/search?q=URL%20API
  -> Browser Core RoutePlan
  -> destination browsing space
  -> normal navigation
```

The ordering is essential. A bang determines *where the current navigation
goes*; Browser Core determines *which named browsing space receives it*. The
feature therefore has no authority over Profile, Project, View, Run, identity,
or agent state.

## Evidence and source assessment

### DuckDuckGo established the behaviour, not a reusable data contract

DuckDuckGo publicly documents bangs as a way to search thousands of third-party
sites directly, including regional variants. Its documentation is strong
interaction evidence: people expect a short token, a visible destination, and a
direct destination search. [DuckDuckGo's Bangs guide](https://duckduckgo.com/duckduckgo-help-pages/features/bangs)
also makes the privacy boundary clear: after navigation, the destination's own
policies apply.

Its public `bang.js` asset is useful for observational research but is not
documented as a supported catalogue API. It contains parser hazards a
production system should not inherit blindly: punctuation and Unicode triggers,
multiple and zero query placeholders, relative/internal destinations, and
legacy HTTP templates. We did not identify a public redistribution licence for
the raw catalogue; [DuckDuckGo's terms](https://duckduckgo.com/terms) retain
its intellectual-property rights. Dunton should seek written agreement before
using it beyond interoperability research.

### Helium validates the product pattern

Helium's native bang experience demonstrates that a browser can resolve a
leading or trailing trigger locally, then navigate directly. Its services
repository builds a separate catalogue feed from Kagi's dataset, pins a source
revision/checksum, transforms records, and serves a generated artefact. See
[Helium's bang generator](https://github.com/imputnet/helium-services/blob/main/svc/bangs/mkbangs.mjs).

That is the useful lesson: provenance, validation, cached last-known-good data,
and local resolution. Dunton now uses Helium as its browser-code upstream under
[ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md), so
the inherited local resolver may remain for base parity. The catalogue and
service boundary is separate: Dunton should not treat Helium Services or its
feed as an upstream production API, and must own the provenance and release of
its runtime catalogue.

### Kagi Bangs is the appropriate starting catalogue

Kagi publishes a large community-maintained catalogue under the
[MIT licence](https://github.com/kagisearch/bangs/blob/main/LICENSE). A
2026-08-20 snapshot contained roughly 10,900 records and 13,600 aliases across
research, technology, shopping, entertainment, services, news, multimedia, and
translation. This is ample breadth, but it is source material rather than a
safe runtime format.

The first Dunton release should ship a smaller, reviewed core set and expand
only through a validated import pipeline. Licence attribution, source revision,
generation timestamp, and checksum should ship alongside the artefact.

## Fit with Dunton's product model

Dunton already separates navigation intent from browser-context routing. The
relevant contract is [Browser contexts and routing](../product/09-browser-contexts-and-routing.md):
Browser Core computes a `RoutePlan` before navigation. A bang belongs just
before that computation.

| Concern | Owner | Bang authority |
| --- | --- | --- |
| Recognise an explicit bang and build a URL | Omnibox URL resolver | URL only |
| Choose named browsing space and placement | Browser Core RoutePlan | None |
| Favourites, custom routes, disabled routes | Profile-local browser settings | Current Profile only |
| Project Knowledge, agents, Runs, captures | Their existing explicit flows | None |
| Extension MVP | Current extension | No simulated omnibox feature |

This preserves two truths:

- A bang cannot select or infer a Project, named browsing space, identity, or
  agent authority.
- A bang query does not become durable Project knowledge, a capture, or a Run
  input merely because it was typed into the omnibox.

It also respects [the knowledge-aware command-surface boundary](../architecture/14-knowledge-aware-command-surface.md):
concise syntax must never become an authority boundary. Project commands remain
explicit commands; Dunton Bangs remain ordinary browser navigation.

## Recommended interaction grammar

Adopt a grammar that feels familiar but is easier to explain and defend than
the most permissive DuckDuckGo behaviour.

| Input | Result |
| --- | --- |
| `!wiki octopus` | Search Wikipedia for `octopus` |
| `!gh dunton bangs` | Search GitHub for `dunton bangs` |
| `octopus !wiki` | Optional later convenience; only after usability validation |
| `!!wiki octopus` | Literal search for `!wiki octopus` |
| `!unknown octopus` | Normal default search, with no silent redirection |

For the first browser release:

1. Leading `!trigger query` is canonical. Resolve one known trigger only,
   after case-insensitive and Unicode-safe matching.
2. A trailing form is optional, not a launch requirement. Never interpret a
   bang in the middle of prose.
3. URL-shaped input wins before bang parsing. A recognised bang has a
   non-empty query in v1.
4. Preserve the query exactly for display; encode it only at the validated
   destination-template boundary.
5. Unknown, malformed, and ambiguous input falls back to ordinary search.
   Dunton never guesses a destination.
6. `!!` escapes the grammar, so users can search for a literal bang.
7. Reserve no Dunton command namespace inside the grammar. In particular, do
   not create `!d:*` routes that blur browser navigation and Project commands.

The omnibox should make resolution visible before navigation: a compact Route
Card shows the service name, target domain, query, and a one-time note that the
destination's privacy policy takes over after opening.

## Data, safety, and privacy design

### Catalogue pipeline

```text
Pinned upstream revision
  -> strict normaliser and validator
  -> reviewed Dunton core catalogue
  -> signed/versioned browser artefact
  -> local resolver
  -> direct HTTPS navigation
```

The import must:

- accept only explicit, documented query placeholders;
- reject relative, script, data, file, credential-bearing, and non-HTTPS URLs;
- reject zero-query and multi-query templates in the core release;
- reject duplicate aliases unless a reviewed precedence rule resolves them;
- retain provenance per record;
- fail closed on validation errors and retain the last-known-good artefact; and
- run deterministic snapshot, parser, collision, and generated-URL tests.

Custom routes use the same validator, stay local to the active Profile, and
show the resolved host before first use. No resolver request, bang-specific
query telemetry, redirect service, or central lookup is needed. Ordinary browser
history remains governed by its own policy. If aggregate quality measurement is
later useful, it must be opt-in and designed separately.

### Useful, legible customization

The strongest Dunton-specific expression is a calm personal shelf, not a noisy
directory:

- **My Bangs**: pin a few high-frequency routes and give them human labels.
- **Route Cards**: show the resolved external domain before first launch and
  offer `Pin`, `Disable`, or `Use normal search`.
- **Quiet repair**: when a pinned route becomes unhealthy, offer a local edit
  or disable action; do not silently substitute another service.
- **Profile personality without surveillance**: a work Profile and a personal
  Profile can have different favourites while sharing no custom-query history.

## Proposed rollout

1. **Browser-only technical spike** — reviewed core catalogue, exact leading
   grammar, local resolver, RoutePlan handoff, no extension imitation.
2. **Profile-local curation** — favourites, disabled routes, custom HTTPS
   routes, import/export with provenance.
3. **Discovery refinement** — Route Cards, completion ranking based only on
   local explicit favourites, and accessible keyboard behaviour.
4. **Optional trailing grammar** — only if interaction research shows it is
   discoverable and does not increase accidental resolution.
5. **Catalogue expansion** — staged source updates, health validation, and an
   incident/rollback policy.

## Open questions and revalidation

- Which 50–200 routes deserve the reviewed core? Start from Dunton's intended
  audiences rather than bulk-importing a long tail.
- Should custom routes allow a trusted HTTP exception? The recommended default
  is no.
- What external-link disclosure is sufficient without making routine navigation
  feel obstructive?
- Can RoutePlan rationale explain a bang without leaking query text into
  durable routing history?
- Is a user-approved, licensed DuckDuckGo compatibility import worth pursuing
  after v1?

Revalidate source terms, licence status, dataset shape, and browser policy
constraints before implementation, following the project
[research revalidation practice](REVALIDATION.md).

## Sources

- [DuckDuckGo: Bangs](https://duckduckgo.com/duckduckgo-help-pages/features/bangs)
- [DuckDuckGo: Terms of Service](https://duckduckgo.com/terms)
- [Helium bang catalogue generator](https://github.com/imputnet/helium-services/blob/main/svc/bangs/mkbangs.mjs)
- [Kagi Bangs catalogue](https://github.com/kagisearch/bangs)
- [Kagi Bangs MIT licence](https://github.com/kagisearch/bangs/blob/main/LICENSE)
- [Dunton browser contexts and routing](../product/09-browser-contexts-and-routing.md)
- [Dunton knowledge-aware command surface](../architecture/14-knowledge-aware-command-surface.md)
