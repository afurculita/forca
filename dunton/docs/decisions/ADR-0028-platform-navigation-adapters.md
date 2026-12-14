# ADR-0028: Platform navigation adapters — evidence-classed controls, one URL, no result reproduction

- **Status:** Accepted, later-stage
- **Date:** 2026-08-20
- **Source:** [RFC-0010](../rfcs/RFC-0010-major-platform-navigation-adapters.md)
  and the [major-platform navigation brainstorm](../brainstorming/17-major-platform-navigation.md)

## Context

[ADR-0026](ADR-0026-browser-local-direct-search-bangs.md) settled how Dunton
Browser turns `!trigger query` into one validated URL before RoutePlan. It
deliberately stopped at a uniform `query -> template` expansion, which leaves
most of a platform's real search capability unreachable. Google exposes exact
phrases, site restrictions, exclusions, date ranges, file types, and verticals.
X exposes people, phrase, language, media, and date controls. YouTube
distinguishes videos, Shorts, channels, and playlists. Amazon's catalogue and
behaviour vary by marketplace. A person who knows exactly what they want still
lands on a bare search page and re-specifies by hand.

The tempting fix is a Dunton search layer that queries platforms and renders
results. That fails on every axis this project cares about: it loses the
person's native session and ranking, converts Dunton into a query intermediary
with retention and policy obligations, depends on APIs whose terms do not
authorise general consumer search, and makes Dunton answerable for a result set
it cannot faithfully reproduce.

The correct move is narrower. Improve the *handoff* and leave discovery
authority at the destination. That only stays safe if a platform adapter is
held to the same authority ceiling ADR-0026 established for a bang: it picks a
URL, and nothing else.

## Decision

### An adapter is a URL builder with an evidence class, not a search client

A **platform navigation adapter** is a reviewed, first-party, browser-local
descriptor plus deterministic expansion logic for one platform. It receives
explicit input and returns either one validated HTTPS URL plus a visible
explanation, or a typed failure.

```text
explicit bang, picker, or Route Card
  -> local platform adapter        (chooses the URL only)
  -> Browser Core RoutePlan        (chooses space and placement)
  -> ordinary navigation in one resolved Browser Context
```

An adapter is not a Site Lens, extension, provider Connection, Destination
Binding, search API client, content extractor, agent, or remote service. It
inherits ADR-0026's prohibition list unchanged: it may not select, infer,
create, or unlock a Project, Profile, identity, named browsing space, Persona,
View, Run, Thread, Grant, Bookmark, capture, Resource, Knowledge record, or
history-like object.

### Every claimed capability carries a support class

| Class | Meaning | May ship as encoded behaviour? |
| --- | --- | --- |
| `documented` | First-party documentation defines the behaviour or an API-independent URL contract. | Yes, with fixtures. |
| `verified` | Dunton holds a dated fixture across supported host and locale states, but no stable public contract. | Yes, behind health checks and a plain-route fallback. |
| `advisory` | The control exists only after arrival, or the URL contract is opaque. | No — explain only, visually and textually distinguished. |
| `unsupported` | The platform or locale does not offer the control. | No — hide or state unavailable. |

An adapter never silently downgrades an encoded control. When health validation
fails, the Route Card names the fallback and drops the unsupported claim rather
than quietly producing a different URL.

**Fixture cadence.** `verified` capabilities are revalidated on the browser
release train, on the same pinned-artefact discipline ADR-0026 set for the bang
catalogue — not on a live background feed. A capability whose fixture has not
been revalidated within one release window degrades to `advisory` automatically.

### Launch proves four platforms, not seven

RFC-0010's seven-platform baseline is a review target, not a launch promise.
Phase 1 ships encoded controls only for **Google, YouTube, X, and Amazon**,
whose URL contracts are documentable today. **Facebook, Instagram, and TikTok**
ship plain routes with advisory controls only, and gain encoded controls solely
by passing the same evidence and fallback gates. Breadth is never the argument
for promotion.

### The final request is legible before navigation

Before navigation the Route Card shows service name and final hostname; the
action; the unaltered base query or recognised identifier; locale or
marketplace where relevant; encoded controls; advisory controls, distinguished;
and route source plus fallback state. When Dunton adds operators or normalises
an identifier, an editable generated-query view is required. Execution never
depends on a hidden rewrite.

Destination rationale and routing rationale stay separate attributed lines,
exactly as ADR-0026 requires — the adapter names the URL it built, and Browser
Core independently names the space it chose.

**First use of a platform adapter always shows the Route Card**, including for
a recognised stable identifier such as an ASIN. This extends ADR-0026's
unfamiliar-route disclosure rule rather than creating a second one; direct open
becomes available only after that first disclosed use, per platform, per
Profile.

### Recognition is allowlisted and never cross-platform

Adapters may recognise only full HTTPS URLs on an allowlisted platform host,
documented stable public identifiers with strict syntax, and a handle only
after the person has selected a specific platform. URL-shaped input still wins
before bang parsing. A bare `@handle` is never resolved across platforms, and
Dunton never claims that identical handles denote the same person or
organisation.

### Route Sets are bounded, transient View state

**Explore elsewhere** proposes an ordered set of candidate Route Intents
sharing one unaltered base query. It is temporary View state — not a Mission,
Project, Collection, Working Set, Resource set, Run, or automation.

- **Maximum five cards.** RFC-0010's *Find a person or brand* template listed
  six destinations; it is trimmed to five at charter time. The cap is a
  contract, not a default.
- Templates are static and local. They are never model judgments, and never
  imply that every listed platform is appropriate, complete, safe, or
  available.
- Opening is always one deliberate action producing one navigation with a fresh
  RoutePlan. No adapter or Route Set may open several tabs or Windows.
- Set state expires with the View and writes no Project, history-like record, or
  causal graph.

The label must pass comprehension testing showing that people read it as a
temporary local set rather than a Run, a federated search, or a durable object.
Failing that test is a naming problem, not a licence to relax the semantics.

### Route state is Profile-local browser data

| State | Owner | Lifetime |
| --- | --- | --- |
| Adapter descriptors and core aliases | Versioned browser artefact | Release/update lifecycle |
| Marketplace, locale, favourites, disabled adapters | Active Profile browser settings | Until edited, reset, or Profile deletion |
| Current Route Intent and Route Set | View | Until navigation sequence, close, or expiry |
| RoutePlan rationale | Existing Browser Core channel | Existing minimised policy |
| Durable result | Existing Bookmark or Capture to Project flow | Its owning contract |

Raw queries, Route Intents, and Route Sets are not DPPS, Runtime, Steward,
model, sync, export, or telemetry inputs. This holds Profile-local browser data
on exactly ADR-0025's terms.

**Query-free route recency is retained**: the picker may rank recent route
*choices* under ordinary Profile-local recency policy, storing no raw query
text. **App-versus-web preference is deferred** until Dunton has a proven
cross-platform universal-link policy, because that preference would let an
adapter influence a handoff that leaves the browser.

### No page access, no capture, no natural-language rewrite

An adapter resolves entirely before navigation from explicit input and static
metadata. It does not read the active page, DOM, selected text, history,
cookies, login state, Profile inventory, form values, or destination results.
Having a route adapter neither enables nor prioritises a later Site Lens on the
same platform; Lenses stay on [ADR-0016](ADR-0016-site-lenses.md)'s independent
gates.

Opening a route captures nothing. Existing Bookmark and **Capture to Project**
actions remain the only bridge to durable knowledge, with their existing
safety, provenance, permission, and receipt contracts intact.

Deterministic recognition of a narrow documented operator set is permitted and
must display the recognised value before navigation. An LLM must not rewrite a
query, choose destinations, infer criteria, or build a Route Set in the omnibox.
Model assistance, if later offered, runs through the knowledge-aware command
surface under [ADR-0021](ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md).

### V1 uses no platform API or OAuth token

Search and ranking are delegated to the destination in the person's resolved
native session. Amazon, YouTube, Facebook, Instagram, TikTok, and X API
products each carry eligibility, quota, attribution, or scope terms that do not
authorise general consumer navigation; none is treated as a navigation
authority. Any future connected preview must separately identify its Connection,
scope, retention, freshness, quota behaviour, divergence from the native site,
and fallback — and external writes keep ordinary Draft → Preview → Commit
semantics.

### RFC-0010 review dispositions

| # | Question | Disposition |
| --- | --- | --- |
| 1 | Seven-platform baseline, or prove four first? | Prove four. Google, YouTube, X, and Amazon get encoded controls in Phase 1; the three social platforms stay plain-route plus advisory until they pass the same gates. |
| 2 | Which capabilities are `documented` vs `verified`, and at what fixture cadence? | The **classification standard** and the **cadence** are settled here — release-train revalidation, automatic degradation to `advisory` after one missed window. The per-capability list belongs to the feature charter's Phase 0. |
| 3 | Should app-versus-web preference wait for a universal-link policy? | Yes. Deferred until a proven cross-platform universal-link policy exists, because it governs a handoff that leaves the browser. |
| 4 | Retain query-free recent route choice? | Retain. Route *choices* only, under ADR-0026's Profile-local recency policy, with no raw query text. |
| 5 | Maximum Route Set size? | Five cards, as a contract. The six-destination *Find a person or brand* template is trimmed to match. |
| 6 | Does **Explore elsewhere** communicate temporariness? | The semantic requirement is fixed here; the label must pass comprehension testing at charter time. A failed test changes the label, never the semantics. |
| 7 | Should recognised ASINs open directly? | No — first use per platform per Profile always shows the Route Card, extending ADR-0026's unfamiliar-route disclosure. Direct open unlocks only afterwards. |

## Consequences

- This is an accepted later-stage model. It adds no DPPS schema, Runtime API,
  delivery-queue item, or change to the Dunton for Chrome permission posture.
  The extension implements none of it and must not mimic an omnibox or run a
  parallel route engine.
- RFC-0010's five delivery phases become the feature charter's gate sequence.
  Phase 0 — support-class assignment, descriptor schema, allowlist, encoding
  functions, fixture runner, health-check policy, signed update path, rollback,
  and adversarial input testing — is the precondition for any queue placement.
- Browser Core's ADR-0026 resolution stage gains an adapter expansion step
  inside it. The stage boundary does not move: resolution still emits a URL,
  and RoutePlan still owns space and placement.
- The Profile now owns marketplace, locale, favourite, and disabled-adapter
  settings alongside bangs, bookmarks, and the Library — all under ADR-0025's
  isolation terms.
- The explicit falsifiers stand. Dunton does not ship an adapter that cannot
  produce a local validated URL without a query service; that needs
  authenticated scraping, cookie access, or ambient page access; whose output
  cannot be explained before navigation; whose failure cannot fall back safely;
  that must choose a Project, Profile, space, Persona, or account to look
  useful; or whose route sets do not measurably improve completion.
- Open for the feature charter: the per-capability support-class matrix, the
  shipped operator recognition set, the **Explore elsewhere** label, and whether
  the Route Card needs a sitemap page beyond
  [63 — Direct-search bangs](../sitemap/browser/63-direct-search-bangs.md).

## What this does not change

- [ADR-0026](ADR-0026-browser-local-direct-search-bangs.md): bang grammar,
  catalogue provenance, local resolution, the no-query-proxy rule, and the
  resolver/RoutePlan boundary are unchanged. This ADR adds a layer inside the
  resolver stage; it does not reopen that stage's contract.
- [ADR-0012](ADR-0012-profile-bound-browser-contexts-and-routing.md): RoutePlan
  still resolves one destination contextId; Window containment, named spaces,
  and the Persona selector are untouched.
- [ADR-0016](ADR-0016-site-lenses.md): Site Lenses keep their own invocation,
  capability review, fixture, and capture rules on independent gates.
- [ADR-0021](ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md): the
  command surface remains the only place Project intent is expressed.
- [ADR-0025](ADR-0025-profile-bookmarks-and-library.md): Profile-local browser
  data stays outside Project and Steward context.
- [ADR-0004](ADR-0004-profile-project-view-run.md): four core objects. A Route
  Intent is transient View state and a Route Set is a bounded collection of
  them; neither is a fifth object.
- DPPS v0.1, the delivery queue, and the extension MVP permission posture.
