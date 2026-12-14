---
title: Major Platform Navigation Adapters
type: rfc
surface: browser
status: accepted-as-adr-0028
date: 2026-08-20
review: closed
series: RFC-0010
---

# RFC-0010: Major Platform Navigation Adapters

## Disposition

**Accepted as [ADR-0028](../decisions/ADR-0028-platform-navigation-adapters.md).**
This RFC is retained as review history. Acceptance does not place the feature
in the delivery queue or change Dunton's data model, DPPS, extension
permissions, Site Lens authority, routing hierarchy, or external-service
authority. The accepted ADR and amendments to the owning
Browser Core and product contracts are required before implementation.

## Executive proposal

Add a first-party **platform navigation adapter** layer for Amazon, Facebook,
Instagram, TikTok, X, Google, and YouTube.

An adapter enriches an explicit direct-search route with platform-specific,
visible controls and produces one validated HTTPS URL plus an explanation. It
does not fetch or reproduce platform results.

```text
explicit bang, picker, or Route Card
  -> local platform adapter
  -> validated destination URL + visible explanation
  -> Browser Core RoutePlan
  -> ordinary navigation in one resolved Browser Context
```

The launch proposition is:

- one curated adapter per named platform;
- a destination Route Card that shows the exact host, query, action, locale,
  and encoded-versus-advisory controls before navigation;
- deterministic structured controls for platform capabilities that are
  documented or proven by versioned fixtures;
- stable public-link and identifier recognition through reviewed allowlists;
- an optional, transient **route set** that carries one unaltered query to a
  small sequence of explicit destinations, opening one at a time; and
- the existing explicit Project capture flow as the only bridge from ordinary
  routed browsing to durable Project knowledge.

There is no federated search index, result scraping, query proxy, hidden model
rewrite, automatic capture, identity inference, or cross-platform publishing.

## Relationship to RFC-0006

RFC-0006 owns bang grammar, catalogue provenance, local query expansion,
privacy, and the boundary between URL resolution and Browser Core RoutePlan.
This RFC does not reopen those decisions.

It adds a constrained layer to selected catalogue entries:

| RFC-0006 concept | RFC-0010 addition |
| --- | --- |
| Bang trigger and query | Platform action and structured modifier choices |
| Validated URL template | Reviewed platform adapter with capability metadata |
| Route Card | Destination-specific explanation and editable controls |
| One direct navigation | Optional View-local route set, still executed one route at a time |
| Explicit later capture | No new capture path; existing Project capture remains authoritative |

A plain RFC-0006 route remains sufficient. If an adapter is unavailable,
invalid, stale, or disabled, Dunton falls back to that plain validated route or
ordinary search. An adapter failure can never block the browser's normal search
path.

## Context

People use major platforms for different jobs. Google exposes exact phrases,
site restrictions, exclusions, date ranges, file types, and result verticals.
X exposes people, phrase, language, location, media, and date controls. YouTube
distinguishes videos, Shorts, channels, and playlists and exposes filters such
as upload date, duration, and captions. Amazon search behavior and catalogue
shape vary by marketplace. Facebook, Instagram, and TikTok are more
session-dependent and app-oriented.

A uniform `query -> destination` template leaves useful platform capability
hidden. A general Dunton search proxy would create the opposite problem: it
would lose native account context and ranking, expand Dunton's data and policy
surface, and rely on incomplete or restricted APIs.

The opportunity is to improve the handoff while leaving discovery authority at
the destination.

## Terms

### Platform navigation adapter

A reviewed, first-party, browser-local descriptor plus deterministic expansion
logic for one platform. It can expose actions, modifiers, locale rules,
recognized public URL/identifier forms, and tested fallbacks. It may output one
HTTPS URL only.

An adapter is not a Site Lens, extension, provider Connection, Destination
Binding, search API client, content extractor, agent, or remote service.

### Route intent

Transient View state containing the person's explicit platform, action, query,
modifier choices, generated destination, and explanation. It is not a Project
record, browser-history replacement, permission, or portable object.

### Route set

An ordered, bounded collection of candidate Route Intents sharing one
unaltered base query. The person opens each candidate explicitly. A Route Set
is temporary View state, not a Mission, Project, Collection, Working Set,
Resource set, Run, or automation.

### Encoded and advisory controls

- An **encoded control** has a documented or fixture-proven mapping into the
  generated destination URL.
- An **advisory control** cannot safely be encoded. Dunton may explain how to
  apply it after arrival, but must not imply that it affected the URL.

## Product goals

1. Reduce the general-search hop when a person already knows the destination.
2. Make useful platform-specific search controls understandable and editable.
3. Preserve the person's native platform session, permissions, and ranking.
4. Make a second perspective easy without hidden fan-out or a new durable
   object.
5. Preserve explicit capture as the only route into Project knowledge.
6. Keep raw route resolution local and independent of a Dunton service.

## Non-goals

- Reproducing or ranking platform search results inside Dunton.
- Scraping public or authenticated pages, feeds, comments, transcripts,
  products, prices, availability, or social graphs.
- Using consumer sessions, cookies, credentials, DOM access, or Profile data in
  adapter resolution.
- Inferring a Project, named browsing space, Profile, Persona, account, or
  identity from a query or destination.
- Creating a durable Mission, search-history, or route-trail object.
- Automatically capturing queries, opened destinations, referrers, or results.
- Adding a general command namespace to the bang grammar.
- Model-backed query rewriting in the ordinary navigation path.
- Affiliate tagging, ads, sponsored ranking, or monetized redirection.
- Cross-platform posting, liking, following, buying, messaging, or other
  external writes.
- Treating route support as authorization for a Site Lens.
- Implementing this feature in the current Dunton for Chrome omnibox.

## Invariants

### 1. The adapter chooses a URL only

The adapter receives explicit input and returns either one validated HTTPS URL
plus an explanation or a typed failure. It cannot select or mutate:

- Project or Project binding;
- Profile, Browser Context, named browsing space, or origin-to-space rule;
- Persona or account;
- Window, placement, Glance, or other View state outside its own transient
  Route Card/Set;
- Run, Thread, Steward, Worker, capability, Connection, Binding, or Grant; or
- Bookmark, capture, Resource, Knowledge, history, or Project provenance.

Browser Core computes the RoutePlan after URL resolution under the existing
routing hierarchy. RFC-0009's Persona resolver, where available, remains a
subordinate session selection after the destination space/Profile is resolved.

### 2. One deliberate action produces one navigation

No adapter or Route Set may automatically open several tabs or Windows.
Selecting one card creates one ordinary navigation. A route set may keep an
explicit **Next destination** affordance, but every navigation requires a
separate person action and a fresh RoutePlan.

### 3. The final request is legible

Before navigation, the completion or Route Card shows:

- service name and final hostname;
- action, such as Search, Find profile, or Open product;
- the unaltered base query or recognized identifier;
- locale/marketplace where relevant;
- encoded controls;
- advisory controls, visually and textually distinguished; and
- route source and fallback state.

An editable generated-query view is required when Dunton adds operators or
normalizes a public identifier. Execution never depends on a hidden rewrite.

### 4. Capability claims are evidence-based

Each action and modifier has one support class:

| Class | Meaning | May ship as encoded behavior? |
| --- | --- | --- |
| `documented` | First-party documentation defines the behavior or API-independent URL contract. | Yes, with fixtures. |
| `verified` | Dunton has a dated fixture across supported host/locale states but no stable public contract. | Yes, behind health checks and a plain-route fallback. |
| `advisory` | The destination offers the control only after arrival or the URL contract is opaque. | No. Explain only. |
| `unsupported` | The platform or locale does not offer the control. | No. Hide or state unavailable. |

An adapter does not silently downgrade an encoded control. If health
validation fails, the Route Card names the fallback and omits the unsupported
claim.

### 5. Route state stays local and purpose-bound

| State | Owner | Lifetime |
| --- | --- | --- |
| Adapter descriptors and core aliases | Versioned Browser artifact | Release/update lifecycle |
| Marketplace, locale, app/web preference, favorites, disabled adapters | Active Profile browser settings | Until edited/reset/Profile deletion |
| Current Route Intent and Route Set | View | Until navigation sequence, close, or expiry |
| RoutePlan rationale | Existing Browser Core channel | Existing minimized policy |
| Result page and platform session | Destination within resolved Browser Context | Normal browser lifecycle |
| Durable result | Existing explicit Bookmark or Project capture flow | Its owning contract |

Raw queries, Route Intents, and Route Sets do not become DPPS, Runtime, Steward,
model, sync, export, or telemetry inputs by default.

### 6. Capture remains separate and explicit

Opening a route does not capture the query or destination. After arrival, the
person may use the existing browser Bookmark or **Capture to Project** action.
Those actions preserve the accepted distinction between Profile Library and
Project knowledge and continue to use existing capture safety, provenance,
permission, and receipt contracts.

If later research shows value in including a route query or search sequence in
a Project capture, that is a separate Resource/provenance proposal. This RFC
does not add such a field or imply consent from navigation.

### 7. Site support does not grant page access

An adapter works entirely before navigation from explicit input and static
metadata. It does not read the active page, DOM, selected text, browser history,
cookies, login state, Profile inventory, form values, or destination results.

A later Site Lens on YouTube, X, or another platform remains governed by
[ADR-0016](../decisions/ADR-0016-site-lenses.md), the Site Lens architecture,
its own exact-page invocation, capability review, fixtures, and capture rules.
Having a route adapter neither enables nor prioritizes that Lens.

## Adapter capability baseline

The following is the review target, not a promise that every cell can ship as
an encoded v1 route. Phase 0 must assign a support class to each capability by
locale and surface.

| Platform | Required simple route | Candidate structured actions | Required fallback |
| --- | --- | --- | --- |
| Amazon | local marketplace search | marketplace, product/ASIN, category where stable | selected marketplace home/search |
| Google | Web search | Images, News, Maps, Shopping, Scholar; exact phrase, exclusion, site, before/after, file type | ordinary Google Web search |
| YouTube | content search | video, Short, channel, playlist; upload date, duration, captions where stable | ordinary YouTube search with advisory filters |
| Facebook | keyword search | people, Pages, groups, events, Marketplace, posts where stable | Facebook search/home in native session |
| Instagram | keyword or explicit public-link open | profile, hashtag, place, post, Reel where stable | Instagram search/explore/home in native session |
| TikTok | keyword search | creator, video, hashtag, sound, Shop where stable | TikTok search/home in native session |
| X | post search | Top, Latest, People, Media; phrase, exclusion, hashtag, account, language, date range | ordinary X search |

### Recognition boundary

Adapters may recognize only reviewed, unambiguous forms:

- full HTTPS URLs on an allowlisted platform host;
- documented stable public identifiers with strict syntax, such as an ASIN;
  and
- a handle only when the person selected a specific platform.

URL-shaped input continues to win before bang parsing under RFC-0006. A bare
`@handle` cannot be resolved across platforms, and Dunton never claims that
identical handles represent the same person or organization.

## Route Card and picker

The route picker is an alternate presentation of the RFC-0006 resolver, not a
new command surface. Typing `!` may reveal:

1. favorite explicit routes;
2. recent route *choices* kept under ordinary Profile-local recency policy,
   without raw query text;
3. the reviewed major-platform adapters; and
4. the broader core catalogue on search.

Fuzzy matching may rank cards in the picker. Execution always requires an
exact selected card or exact trigger. Fuzzy matching cannot silently choose a
service, action, locale, account, or route.

Structured controls use native labels rather than exposed URL parameter names.
The final query/destination remains inspectable. Color and platform marks may
help orientation but never carry encoded/advisory, locale, or destination
meaning alone.

## Transient route sets

A person may choose **Explore elsewhere** from a Route Card. Dunton proposes a
small ordered set based on an explicit locally selected exploration template,
for example:

| Template | Candidate destinations |
| --- | --- |
| Compare a product | Amazon, Google, YouTube, TikTok, X |
| Research a topic | Google, YouTube, X, Facebook, TikTok |
| Find a person or brand | Google, YouTube, Facebook, Instagram, TikTok, X |

Templates are static, local suggestions, not model judgments. The person can
remove, reorder, or add cards before opening any. A template never implies that
every platform is appropriate, complete, safe, or available.

The base query remains unaltered across cards unless the person edits a card.
Platform-specific encoded controls are explicit card state. Route Set state
expires with the View and creates no Project, Working Set, Collection, Run,
history-like record, or automatic causal graph.

## Natural-language boundary

The launch release may deterministically recognize a narrow, documented set of
operators and structured values. It may suggest a control when the syntax is
unambiguous, but the Route Card must show the recognized value before
navigation.

Examples:

```text
site:example.com
before:2026-01-01
from:OpenAI
@OpenAI after explicit selection of X
an ASIN after explicit selection of Amazon
```

An LLM must not rewrite a query, choose destinations, infer purchase criteria,
or create a Route Set invisibly in the omnibox.

### Permitted AI assistance

If later offered through the knowledge-aware command surface, a model may:

- turn a person-stated objective into proposed, editable Route Cards;
- propose an ordered destination set and explain the purpose of every card;
- draft platform-specific query rewrites while preserving the original and
  displaying an exact diff;
- identify constraints that cannot be encoded by a verified adapter;
- compare explicitly selected or captured results with source links and
  provenance;
- identify conflicting claims, missing primary sources, and unexplored
  perspectives; and
- propose one next route to fill a named evidence gap.

Each operation uses a visible Project/Thread, selected context, bounded Run,
applicable egress review, and editable output. The person then submits an
approved card to the ordinary deterministic adapter and Browser Core flow.

### Prohibited AI authority

A model cannot:

- execute from raw omnibox text without a visible invocation;
- select or switch a Profile, space, Persona, Project, account, or permission;
- open one or several destinations without a deliberate person action for each
  navigation;
- bypass adapter validation or invent unsupported route parameters;
- treat model confidence as evidence that a route contract works;
- inspect uncaptured history, ambient tabs, authenticated feeds, messages, or
  recommendations;
- infer that one platform identity matches another; or
- capture, publish, purchase, post, or perform any external write as a
  navigation side effect.

The boundary is:

~~~text
model proposes editable intent
  → person approves one Route Card
  → deterministic adapter validates and encodes the URL
  → Browser Core resolves RoutePlan and safety
  → native navigation
~~~

Model unavailability or refusal cannot break deterministic routes. No
model-derived value becomes a hidden rule, adapter fixture, or durable Route
Set merely because the person accepted one navigation.

## Data and API posture

V1 uses no platform OAuth token or server API. It delegates search and ranking
to the destination in the person's resolved native browser session.

Connected capabilities require separate review because their contracts differ:

- Amazon product APIs have commercial eligibility, attribution, locale, price,
  and freshness constraints.
- YouTube's Data API has key/OAuth and quota semantics and may not reproduce
  the signed-in website's personalized result set.
- Facebook and Instagram APIs do not imply general consumer search or access
  to arbitrary private/session-visible content.
- TikTok separates Display, Content Posting, Research, Commercial Content, and
  embedding products; none is treated here as a generic navigation authority.
- X API access is not required to construct a person-visible native search.

Any future preview or connected action must identify its Connection, scope,
data retention, freshness, rate/quota behavior, discrepancy from the native
site, and failure/fallback path. External writes require their ordinary
Draft -> Preview -> Commit semantics and are not an extension of this RFC.

## Security, privacy, and integrity

### URL generation

In addition to RFC-0006 validation, every adapter must:

- emit one absolute HTTPS URL on an allowlisted host;
- use a declared encoding rule for every inserted value;
- reject credentials, tokens, control characters, unsupported schemes,
  relative paths, unsafe redirects, and unknown hosts;
- distinguish path-segment, query-value, and identifier encoding;
- cap input and generated-URL length;
- retain a last-known-good descriptor and plain-route fallback; and
- disable a failing action without disabling ordinary search.

Native application schemes and universal-link forcing are out of v1. Dunton
may let normal HTTPS association open an installed app according to operating
system and browser policy.

### Privacy

- Resolution is local and direct, with no Dunton redirect or query service.
- Raw queries are not retained in Profile adapter recency; a later query
  history would require a separate explicit privacy/lifecycle contract.
- Profile-local marketplace/app preferences never enter a Project or model.
- The destination receives only the generated request after the person
  executes the route; the Route Card states the final host.
- Safe Search or sensitive-content settings are never silently weakened.

### Commercial integrity

Dunton emits clean destination URLs by default. Affiliate tags, referral
parameters, sponsored ordering, or paid default placement require a separate
commercial decision, legal/policy review, unmistakable disclosure, and a way
to use the clean route. They are not adapter metadata in this RFC.

## Failure and recovery

| Failure | Behavior |
| --- | --- |
| Unknown action or modifier | Keep it in the editable query or mark advisory; never invent a mapping. |
| Adapter validation failure | Use the plain RFC-0006 route and explain the fallback. |
| Platform route returns an error/login wall | Leave the native page in place; offer ordinary home/search, not scraping or credential automation. |
| Marketplace/locale unavailable | Ask for a supported explicit selection or use the stated Profile-local default. |
| Platform changes URL behavior | Disable the affected encoded action through the signed/versioned update path; retain plain route. |
| RoutePlan target is unavailable or conflicts | Follow Browser Core's existing ask/fallback behavior; the adapter cannot substitute a context. |
| Route Set card fails | Keep the remaining cards; record no durable failure history. |

## Descriptor sketch

This is illustrative browser-artifact structure, not a DPPS schema:

```json
{
  "id": "x",
  "name": "X",
  "hosts": ["x.com"],
  "triggers": ["x", "tw"],
  "defaultAction": "search_posts",
  "actions": [
    {
      "id": "search_posts",
      "template": "https://x.com/search?q={query}",
      "support": "verified",
      "modifiers": ["mode", "from", "to", "mention", "language", "after", "before"]
    }
  ],
  "fallbackAction": "search_posts",
  "sourceRevision": "dunton-platform-routes-2026-08-20.1"
}
```

Production descriptors must separate path and query templates, declare exact
encoding, include per-action fixtures, and avoid arbitrary template or script
execution. The illustration is not a license to interpolate raw strings.

## Alternatives considered

| Option | Result | Decision |
| --- | --- | --- |
| Plain bangs only | Safe and useful, but hides destination-specific power | Keep as fallback; add adapters selectively |
| Federated Dunton result page | Consistent presentation, but loses native sessions/ranking and creates major API, policy, freshness, and data obligations | Reject |
| Headless browser/scraper integration | Broad apparent capability with brittle behavior and unacceptable session/permission expansion | Reject |
| Model-generated query routing | Flexible, but adds latency, egress, nondeterminism, and hidden choice to ordinary navigation | Reject in navigation path |
| Platform APIs in v1 | Rich previews for some sites, inconsistent coverage and separate commercial/quota/auth constraints | Defer to use-case-specific RFCs |
| Automatic multi-tab comparison | Fast fan-out, noisy and surprising | Reject; one explicit navigation per action |
| New durable Mission object | Captures an exploration objective, but conflicts with Project/Run semantics and creates a fifth lifecycle | Reject; use transient Route Set |
| Existing explicit Project capture | Preserves provenance and authority boundaries | Use as the only durable bridge |

## Delivery sequence and gates

### Phase 0 — contract and fixture proof

- Assign support classes to every proposed platform action by host, locale,
  signed-in/signed-out state, desktop/mobile-web surface, and fallback.
- Verify that platform marks, names, and product references follow applicable
  brand rules.
- Define the strict descriptor schema, allowlist, encoding functions, fixture
  runner, health-check policy, signed/versioned update path, and rollback.
- Test URL-shaped input, identifiers, handles, Unicode, long input, embedded
  credentials, token-like parameters, redirect shapes, and locale changes.
- Confirm that no adapter action requires page, history, cookie, credential,
  extension, Profile-inventory, Runtime, model, or network access before direct
  destination navigation.

### Phase 1 — single-route foundation

- Land only after RFC-0006's local resolver and RoutePlan handoff are accepted
  and implemented in Dunton Browser.
- Ship a minimal Route Card and one plain route/fallback for each of the seven
  platforms.
- Add encoded controls first where evidence is strongest: Google operators and
  verticals, X advanced query fields, Amazon marketplace selection, and
  YouTube action/filter controls proven stable in Phase 0.
- Keep Facebook, Instagram, and TikTok controls advisory unless their exact
  web routes pass the same evidence and fallback gates.

### Phase 2 — recognition and route picker

- Add reviewed public URL/identifier recognition and explicit platform handles.
- Add favorites, disabled adapters, resettable Profile-local preferences, and
  query-free route-choice recency.
- Validate keyboard, screen-reader, localization, reduced-motion, and
  encoded-versus-advisory comprehension.

### Phase 3 — transient route sets

- Test the three static exploration templates with a maximum reviewed card
  count.
- Require a separate explicit action per navigation and preserve each card's
  destination/RoutePlan explanation.
- Measure whether a second destination and later explicit capture improve task
  outcomes without tab growth or account mistakes.

### Phase 4 — evidence before expansion

- Decide whether explicit capture needs a separately reviewed route-context
  provenance extension; do not add one by inference.
- Consider connected previews or publishing only as separate use-case RFCs.
- Keep Site Lenses on their independent ADR-0016 delivery gates.

## Acceptance criteria

- Every adapter action produces one inspected HTTPS URL or a typed fallback.
- A person can see the final host, action, query, locale, encoded controls, and
  advisory controls before navigation.
- Unknown or failed controls never silently change or disappear from the
  person's intent.
- Adapter resolution makes no network, Runtime, model, Profile-storage, or page
  read before direct destination navigation.
- Browser Core independently resolves one destination context through the
  existing RoutePlan; the adapter cannot choose a space, Profile, or Persona.
- A Route Set opens nothing automatically and disappears without a Project or
  history-like write.
- Navigating creates no Bookmark, Project Resource, Knowledge record, Working
  Set item, Thread, Run, or receipt.
- Explicit Bookmark and Capture to Project actions retain their existing
  distinctions, safety checks, and receipts.
- A failing adapter can be disabled or rolled back without breaking ordinary
  search or its plain RFC-0006 route.
- The current extension requests no new permission and makes no native omnibox,
  Profile, or RoutePlan claim.

## Metrics and falsifiers

Measure:

- time from route invocation to useful destination;
- route edit, reformulation, abandonment, and fallback rates;
- repeated use of structured controls;
- second-destination use from a Route Set;
- explicit capture rate after routed navigation;
- broken route rate by action, platform, locale, and release;
- accidental destination, wrong-space, and wrong-account reports; and
- whether people correctly understand encoded versus advisory controls.

Do not implement or retain an adapter when any of these is true:

1. it cannot produce a local, direct, validated URL without a Dunton query
   service;
2. its useful behavior requires authenticated scraping, cookie/session access,
   ambient page access, or a platform API presented as the user's native result
   set;
3. its output cannot be explained before navigation;
4. its failure cannot fall back safely to ordinary search or a plain route;
5. it must choose a Project, Profile, space, Persona, account, or external
   action to appear useful; or
6. route sets do not improve completion enough to justify their added choice
   and presentation complexity.

## Review questions

1. Is a seven-platform baseline the right launch promise, or should Phase 1
   prove Google, YouTube, X, and Amazon before social route cards ship?
2. Which capabilities meet `documented` versus `verified`, and what fixture
   cadence is acceptable for the latter?
3. Should Profile-local app-versus-web preference wait until Dunton has a
   proven cross-platform universal-link policy?
4. Is query-free recent route choice useful enough to retain, or should the
   picker show favorites only?
5. What is the maximum Route Set size before the feature recreates tab/search
   overload?
6. Does **Explore elsewhere** communicate a temporary set without implying a
   Run, federated search, or durable Project object?
7. Should recognized ASINs and other stable identifiers open directly or show
   a compulsory Route Card the first time per platform?

## Related material

- [Brainstorm: major-platform navigation](../brainstorming/17-major-platform-navigation.md)
- [RFC-0006: Dunton Bangs](RFC-0006-dunton-bangs.md)
- [Browser contexts and routing](../product/09-browser-contexts-and-routing.md)
- [Smart Routing](../product/03-smart-routing.md)
- [Working Set and resource lifecycle](../product/02-working-set-and-resource-lifecycle.md)
- [Knowledge-aware command surface](../architecture/14-knowledge-aware-command-surface.md)
- [ADR-0016: Site Lenses](../decisions/ADR-0016-site-lenses.md)
- [ADR-0025: Profile bookmarks and Library](../decisions/ADR-0025-profile-bookmarks-and-library.md)
- [Google Search operators and filters](https://support.google.com/websearch/answer/2466433?hl=en)
- [YouTube advanced search filters](https://support.google.com/youtube/answer/111997?co=GENIE.Platform%3DDesktop&hl=en)
- [YouTube Data API search](https://developers.google.com/youtube/v3/docs/search/list)
- [Facebook search behavior](https://www.facebook.com/help/113625708804960/)
- [X search](https://help.x.com/en/using-x/x-search)
- [X advanced search](https://help.x.com/en/using-x/x-advanced-search)
- [TikTok developer documentation](https://developers.tiktok.com/doc/overview/)
- [Amazon Creators API SearchItems](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/api-reference/operations/search-items)
- [Amazon locale reference](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/locale-reference)
