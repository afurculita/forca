# Major-platform navigation

**Date:** 2026-08-20  
**Status:** brainstorming input; not product truth or an implementation commitment

**Disposition:** dispositioned by [RFC-0010](../rfcs/RFC-0010-major-platform-navigation-adapters.md), accepted as [ADR-0028](../decisions/ADR-0028-platform-navigation-adapters.md). The ADR controls where they differ — notably, launch proves four platforms, not the seven explored here.

## Prompt

Dunton should make navigation across Amazon, Facebook, Instagram, TikTok, X,
Google, and YouTube materially better than a collection of shortcuts.

## Product opportunity

The largest opportunity is an intent-aware navigation layer that helps a
person:

1. state where they want to go and what they want to find;
2. express destination-specific constraints without memorizing operators;
3. carry the same objective to another platform without rebuilding the query;
4. preserve a useful result through Dunton's existing explicit capture flow.

The browser should not attempt to replace each platform's ranking, logged-in
session, or permissions. It should make entry, switching, and return more
deliberate.

## Three jobs

### Go exactly

Dunton translates an explicit destination plus structured intent into a visible
search URL or direct content route. The person sees the destination, unaltered
query, selected controls, and resulting host before navigation.

Examples:

```text
!a waterproof trail shoes
!g "annual report" site:example.com after:2025 filetype:pdf
!yt espresso machine review
!fb Bucharest cycling
!ig ceramic lighting
!tt beginner woodworking
!x Codex from:OpenAI
```

The syntax is the fast path. A route picker and structured controls make the
same capability usable without memorizing aliases.

### Switch perspective

One objective often benefits from several native result sets:

> Find a reliable mirrorless camera under EUR 1,500 for travel.

- Amazon: product discovery and availability.
- YouTube: long-form reviews.
- TikTok: demonstrations and creator opinions.
- Instagram: sample photography and creators.
- X: recent complaints and discussion.
- Google: independent reviews and documentation.

Dunton can hold an ordered, transient set of explicit destination choices and
open them one at a time. It should not silently choose one platform, federate
incomplete results, or open a burst of tabs.

The working name **Dunton Missions** is useful for brainstorming but risky in
the product model: a Project already represents a durable objective and a Run
already represents bounded execution. The RFC should therefore model this as a
temporary route set or exploration sequence, not as a new durable object.

### Bring the result back

A route that only sends the person away loses most of its project-native value.
After navigation, the existing explicit capture action should make it easy to
keep a useful page, product, post, profile, video, or timestamp in a Project.

Potential captured context, subject to the existing Resource and provenance
contracts:

- canonical URL with credential-like or unnecessary tracking parameters
  handled by current capture safety;
- platform and content type;
- a person-authored note;
- a video timestamp;
- a stable public identifier such as an ASIN, YouTube video ID, or public post
  ID when it is safe and useful;
- ordinary causal lineage when a captured Resource was opened from another
  captured Resource.

The route query, browsing space, Profile, Persona, live session, referrer, and
uncaptured exploration must not become Project data by default.

## Platform ideas

| Platform | Useful navigation intents | Dunton-specific lift |
| --- | --- | --- |
| Amazon | marketplace, search, category, product/ASIN | correct regional store, visible constraints, clean capture, handoff to independent reviews |
| Google | Web, Images, News, Maps, Shopping, Scholar; exact/site/exclude/date/file-type controls | visual advanced-search builder with an editable final query |
| YouTube | video, Short, channel, playlist; date, duration, caption and channel controls where supported | format-first entry and explicit timestamp capture |
| Facebook | people, Pages, groups, events, Marketplace and posts | expose Facebook's result-type hierarchy without pretending results are public or reproducible |
| Instagram | accounts, keywords, hashtags, places, posts and Reels | distinguish creator lookup from visual/topic exploration; recognize explicit handles and links |
| TikTok | creators, videos, hashtags, sounds and Shop | app-first handoff, explicit content-type choice, easy return to a Project |
| X | Top, Latest, People and Media; account, phrase, exclusion, language and date controls | approachable advanced search for real-time research |

Every adapter needs an evidence-based capability matrix. A documented or
fixture-verified route can ship. An opaque, unstable parameter should remain a
hint for the destination's own UI rather than becoming an unreliable generated
URL.

## Proposed interaction

### Route Card

As the person types, the omnibox completion shows:

```text
YouTube
Search: espresso machine review
Type: long-form video
Uploaded: this year
Captions: required

Query leaves Dunton for youtube.com
```

The card is editable. It identifies which controls will be encoded by Dunton
and which must be applied after arrival because the platform exposes no stable
route contract.

### Route picker

Typing `!` can open a compact picker with favorites and recent explicit route
choices first. Search remains exact at execution time: fuzzy matching may help
find a card, but it never selects a destination silently.

### Route set

A person can choose **Explore elsewhere** and see a small ordered set of
destination cards for the same unaltered query. Opening a card is an ordinary
navigation. The set is View-local and disposable unless the person explicitly
captures a result into a Project.

### App, web, locale, and account context

- App-versus-web and marketplace/locale preferences may be Profile-local.
- Browser Core still resolves the destination browsing space and backing
  Profile through the ordinary RoutePlan.
- A route adapter never guesses an identity.
- Profile-local Personas, if available, remain a subordinate explicit session
  selection under RFC-0009; the adapter cannot select one by itself.
- The same `@handle` must never be assumed to identify one person across
  platforms.

## How AI can help

AI is most useful as a visible planning and interpretation layer around
deterministic navigation. It should help a person express an objective, inspect
the proposed routes, and make sense of results they deliberately select. It
should not become a hidden router or cross-platform scraper.

### Translate an objective into editable Route Cards

A person could say:

> Find a reliable mirrorless travel camera under EUR 1,500. Prefer good battery
> life and avoid sponsored comparisons.

AI may propose an editable exploration plan:

- Amazon for regional models and availability;
- YouTube for long-form reviews;
- Google for manufacturer documentation and independent tests;
- X for recent complaints; and
- Instagram or TikTok for sample images and handling demonstrations.

Every proposed destination, query, filter, and unsupported constraint remains
visible before navigation. The base platform adapters still validate and
encode the final URL deterministically.

### Preserve intent while switching perspective

AI can restate the same human objective in platform-appropriate language while
showing every rewrite as a diff. It can explain that a constraint cannot be
encoded reliably and leave it as an advisory note for the destination UI.

The person approves one card at a time. AI cannot silently fan out tabs, select
an account or Persona, or claim that rankings across platforms are comparable.

### Compare deliberately selected evidence

After a person explicitly captures or selects results, AI can:

- summarize each source with a link and provenance;
- build a comparison against the person's stated constraints;
- separate manufacturer claims, marketplace listings, independent reviews,
  creator opinions, and recent discussion;
- flag contradictions, missing primary sources, stale prices, and absent
  perspectives; and
- prepare a re-entry brief when the exploration resumes later.

This operates on named, approved inputs. It does not read uncaptured browsing
history, authenticated feeds, messages, recommendations, or ambient tabs.

### Suggest the next useful move

AI may propose one next destination and explain the gap it addresses—for
example, “You have creator reviews but no manufacturer documentation.” The
proposal remains optional and produces no navigation until the person acts.

### Boundary

~~~text
AI proposes
  → objective, destination set, query rewrite, comparison, next step

Platform adapter and Browser Core execute
  → URL validation, RoutePlan, Profile/context, safety, native navigation
~~~

Model assistance is never on the implicit omnibox path. It belongs in a
visible knowledge-aware command surface with selected inputs, an editable
result, applicable egress review, and ordinary deterministic execution after
approval.

## Architectural posture

Build on RFC-0006 rather than create a second navigation engine:

```text
explicit text or route-card selection
  -> local platform adapter
  -> validated HTTPS destination URL + explanation
  -> Browser Core RoutePlan
  -> optional explicit Persona selection
  -> ordinary native navigation
```

The adapter may choose only the destination URL. It cannot choose or create a
Project, Profile, named browsing space, Persona, View, Run, capture, Binding,
Connection, or permission.

Natural-language assistance follows the boundary above. Deterministic parsing
and visible structured controls can run locally. A model-generated query
rewrite is a separate visible Thread/Run with egress review, not hidden omnibox
behavior.

## What not to build

- A federated proxy index of the seven platforms.
- Headless scraping of authenticated feeds or search results.
- Cookie, credential, or login automation.
- Silent multi-tab fan-out.
- An assumption that social results are stable or identical across users.
- Automatic Project capture of queries, visited pages, or browsing history.
- Real-time Amazon pricing or availability without an approved first-party
  commercial integration and accurate freshness semantics.
- Affiliate parameters without a separate commercial decision and prominent
  disclosure.
- Cross-platform posting as part of navigation. Publishing has different
  authorization, review, failure, and external-write semantics.
- Site Lenses implied by route support. A destination route does not authorize
  page extraction, recomposition, or model use.

## Prioritization

| Bet | Expected impact | Complexity | Suggested disposition |
| --- | --- | --- | --- |
| Curated routes and destination previews | high | low | first |
| Platform-specific route controls | very high | medium | first |
| Link and stable-ID recognition | high | medium | first, allowlist only |
| Explicit capture after arrival | very high | existing path | preserve and make easy |
| Transient cross-platform route sets | high | medium | after single-route evidence |
| OAuth/API-backed previews | medium | high | separate validated use cases |
| Unified result replication | uncertain | very high | reject |
| Cross-platform publishing | separate product problem | very high | out of scope |

## Suggested delivery

1. Verify one direct route and one fallback per platform across supported
   locales and signed-in/signed-out states.
2. Ship simple destination cards on top of RFC-0006's local resolver.
3. Add the strongest structured controls first: Google, X, YouTube, and Amazon
   marketplace selection.
4. Add explicit content-type entry for Facebook, Instagram, and TikTok only
   where URL behavior is stable and tested.
5. Test **Explore elsewhere** as a transient, one-at-a-time route set.
6. Observe whether people explicitly capture useful results into Projects
   before designing richer trail presentation or connected APIs.

## Measures

- median time from route invocation to useful destination;
- route abandonment and reformulation rate;
- percentage of route-card previews edited before navigation;
- repeat use of structured controls;
- explicit capture rate after a routed navigation;
- use of a second destination from a route set;
- broken/fallback route rate by platform and locale;
- accidental destination, wrong-space, and wrong-account reports;
- zero raw-query transmission to a Dunton service for local route resolution.

## Current platform evidence

- [Google Search operators and filters](https://support.google.com/websearch/answer/2466433?hl=en)
- [YouTube advanced search filters](https://support.google.com/youtube/answer/111997?co=GENIE.Platform%3DDesktop&hl=en)
- [YouTube Data API search](https://developers.google.com/youtube/v3/docs/search/list)
- [Facebook search behavior](https://www.facebook.com/help/113625708804960/)
- [X search](https://help.x.com/en/using-x/x-search)
- [X advanced search](https://help.x.com/en/using-x/x-advanced-search)
- [TikTok developer product surface](https://developers.tiktok.com/doc/overview/)
- [Amazon Creators API SearchItems](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/api-reference/operations/search-items)
- [Amazon locale reference](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/locale-reference)
