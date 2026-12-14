# ADR-0026: Browser-local Dunton Bangs — pre-RoutePlan resolution, a provenance-pinned catalogue, and Profile-local routes

- **Status:** Accepted, later-stage
- **Date:** 2026-08-20
- **Source:** [RFC-0006](../rfcs/RFC-0006-dunton-bangs.md) and the
  [Helium, DuckDuckGo, and Dunton Bangs research note](../research/2026-08-20-helium-duckduckgo-and-dunton-bangs.md)

## Context

People reach a service they already had in mind by searching generally first
and clicking through second. The hop costs time, hides the destination, and
makes a personal web routine less expressive. Direct-search aliases are the
familiar answer: DuckDuckGo made the pattern recognisable, and Helium showed a
browser resolving them locally against a generated catalogue. Dunton Browser
will own the omnibox that makes this possible; the current Chrome extension
never will.

The risk is not the feature. It is what a familiar punctuation mark can
quietly become. A `!` prefix that can choose a Project, unlock a Profile,
select a browsing space, or start an agent action turns syntax into an
authority boundary nobody reviewed. A catalogue lifted from an undocumented
third-party asset turns someone else's data into a runtime trust boundary. A
resolver that calls home turns every direct search into query telemetry.

Dunton already owns the three contracts those failures would erode: RoutePlan
owns destination and placement
([ADR-0012](ADR-0012-profile-bound-browser-contexts-and-routing.md)); the
command box owns explicit, mode-naming intent
([ADR-0021](ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md));
and Profile-local browser data stays outside Project and Steward context
([ADR-0025](ADR-0025-profile-bookmarks-and-library.md)). A bang must fit
underneath all three rather than beside them.

## Decision

### A bang resolves a URL before routing, and chooses nothing else

```text
omnibox
  -> exact Dunton Bang resolution
  -> validated destination URL
  -> Browser Core RoutePlan
  -> normal navigation in the selected browsing space
```

| Stage | Input | Output | May choose |
| --- | --- | --- | --- |
| Bang resolver | Omnibox text and the active Profile's catalogue | Validated URL plus visible rationale | The destination URL only |
| Browser Core | URL, navigation intent, browser state | RoutePlan | Named browsing space and placement |
| Navigator | RoutePlan and URL | Navigation | Nothing outside the RoutePlan |

A bang never selects, infers, creates, or unlocks a Project, Profile,
identity, named browsing space, View, Run, agent action, or capture. An
unknown, malformed, or ambiguous bang falls back to ordinary default search —
never a near match, an alternative service, or an inferred destination.

One dated carve-out operates below that line: the reserved session modifier
`!as` records an explicit Persona selection
([ADR-0012 § Profile-local Personas](ADR-0012-profile-bound-browser-contexts-and-routing.md),
[RFC-0009](../rfcs/RFC-0009-profile-local-personas.md)). It applies only after
space and Profile routing have resolved, feeds the same Persona resolver every
explicit "as" action uses, and cannot choose a Profile, space, Project, or any
object named above. It is spelling for an existing subordinate selector, not a
new authority.

### The grammar is small, explainable, and never a command namespace

Canonical leading syntax is `!trigger query`, and the launch rules are fixed:

1. Resolve at most one known bang token at the start of the input.
2. Match aliases case-insensitively with Unicode-safe normalisation.
3. Require a non-empty query in v1.
4. Preserve the query for display; encode it only at the validated template
   boundary.
5. `!!` escapes to a literal bang search.
6. URL-shaped input wins before bang parsing.
7. Unknown, malformed, or ambiguous input falls back to ordinary search.
8. `!as <persona> <input>` re-enters this grammar with the remaining input, so
   rules 1–7 apply to it unchanged; an unknown Persona name asks or falls back
   rather than guessing.

`!d:*` — or any comparable reserved Dunton command namespace — is prohibited.
Project commands stay in the knowledge-aware command surface, which names its
mode, Project, and scope before it reads, writes, or runs
([ADR-0021](ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md),
[architecture/14](../architecture/14-knowledge-aware-command-surface.md)). A
bang is navigation: it produces a URL and hands it to routing.

Trailing syntax (`octopus !wiki`) stays out of the first public release. It may
be added later only on usability evidence that it is discoverable and does not
increase accidental resolution. Bangs mid-prose are out of scope.

### The catalogue is a pinned, validated, versioned browser artefact

The core route set is built, not fetched at runtime: pin an upstream revision
and verify a checksum; normalise into Dunton's minimal route schema; run
syntax, URL, collision, and generated-output validation; emit a versioned,
attributed browser artefact; retain the last-known-good artefact when an
update fails; release a reviewed core subset before broad expansion.

At ingest and at custom-route creation, accept only an HTTPS absolute URL, an
explicit supported query placeholder, a destination with no embedded
credentials, and exactly one query insertion. Reject relative URLs,
`file:`/`data:`/script schemes, zero- and multi-query templates, unreviewed
duplicate aliases, and HTTP routes. Generate and inspect test URLs during
construction; a route that cannot be validated is not shipped.

Kagi Bangs is the preferred seed because it is publicly MIT-licensed, and it
remains source material rather than a runtime trust boundary; licence and
attribution are verified again at implementation time. Per
[ADR-0027](ADR-0027-use-helium-as-dunton-browser-upstream.md), Helium is now
the browser-code upstream, so its inherited native resolver may remain during
base-parity work. That does not make Helium's catalogue feed or Services a
Dunton dependency: Dunton still builds, validates, versions, attributes, and
releases its own catalogue artefact under this ADR. DuckDuckGo's documented
user feature may inform interoperability, but its undocumented raw asset is not
imported or redistributed without an appropriate licence or written agreement.

### Customization and ranking are Profile-local browser data

Favourites, custom routes, and disabled routes live in the active Profile's
browser settings, presented as a small **My Bangs** shelf. They are
Profile-local browser data on exactly the terms bookmarks and the Profile
Library hold under
[ADR-0025](ADR-0025-profile-bookmarks-and-library.md): never Project state,
never DPPS fields, never Runtime inputs, model context, or sync state, and
never readable by the Steward, a Worker Run, or an extension. Cross-Profile
isolation is a tested property, not an assumption.

Quiet local learning may rank explicit favourites and recency inside one
Profile. It must stay inspectable and removable, and it may not read browsing
history, page content, or agent memory, or infer across Profiles. There are no
team-, workspace-, or Project-shared bangs.

### Resolution is local, and the query is not retained

The resolver makes no network request before navigating directly to the
destination. There is no Dunton proxy, redirect service, or query log.
Resolution state is transient; resolving a bang creates no durable Project,
agent, Run, capture, or bang-specific history-like record beyond ordinary
navigation policy. RoutePlan rationale is minimised so placement can be
explained without retaining unnecessary query text.

### The Route Card explains the destination, not the routing

Before resolution, omnibox completion shows a compact Route Card naming the
selected service and external hostname, the unaltered query, the bang source
(core, favourite, or custom), and one-step actions to pin, disable, or use
ordinary search instead. The first use of a custom or unfamiliar route makes
the external-domain handoff clear; after navigation the destination's policies
apply. This is disclosure, not a second confirmation ceremony on every search.

Destination rationale and routing rationale stay separate lines, because they
come from separate stages: the bang explains which URL was built, and the
existing RoutePlan explanation continues to own why a space was chosen.

### Dunton for Chrome implements none of this

The feature requires pre-navigation omnibox ownership and is therefore
Dunton-Browser-only. It is not a justification to expand the extension's host,
history, cookie, or debugger access or its ambient tab visibility, and the
extension must not mimic an omnibox or run a parallel route engine.

### RFC-0006 review dispositions

| # | Question | Disposition |
| --- | --- | --- |
| 1 | Which core routes ship first, and on what standard? | The **standard** is settled here; the list belongs to the feature charter. A core route ships only if it is HTTPS with a documented, stable search URL; searches *within* one service rather than meta-searching; passes generated-URL validation; and serves the browser's first audiences. Breadth is never the argument for inclusion. |
| 2 | Is HTTPS-only right for curated and custom routes? | Yes, for both, with no HTTP escape hatch. Loopback development targets are governed by [ADR-0029](ADR-0029-development-sessions-and-feature-verification-runs.md)'s Development Session gate, never a bang exception. |
| 3 | What minimal RoutePlan explanation proves no override? | Two attributed rationale lines from two stages — resolver names the destination it built; routing names the space it chose and why. One merged sentence is not acceptable evidence. |
| 4 | Should the first public release omit trailing syntax? | Yes. Leading syntax only; trailing syntax needs usability evidence first. |
| 5 | What update cadence? | The catalogue is a pinned, versioned artefact riding the browser release train, not a live feed. No background route auto-update; failed updates keep the last-known-good artefact. |
| 6 | Does personal import/export need its own RFC or ADR? | Not for a Profile-scoped settings export of custom routes, which follows ADR-0025's fidelity discipline (every field **exact**, **transformed**, or **omitted**). A portable or shareable interchange format would need its own DPPS/ADR work. |

## Consequences

- This is an accepted later-stage model. It adds no DPPS schema, Runtime API,
  feature-queue item, sitemap page, or change to the Dunton for Chrome
  permission posture.
- The RFC-0006 acceptance gates — product/interaction, routing/state, and
  catalogue/privacy/security — are the preconditions for a feature charter.
  The explicit falsifier stands: if a design cannot resolve the URL locally
  without separately retaining the query, or cannot hand it to the ordinary
  RoutePlan without letting the bang choose a Profile, Project, identity, or
  browsing space, Dunton does not ship bangs.
- The Profile now explicitly owns direct-search routes alongside bookmarks and
  the Profile Library; the constitution, glossary, and domain model are
  amended accordingly.
- Browser Core owns a resolution stage before RoutePlan computation, recorded
  in [ADR-0012](ADR-0012-profile-bound-browser-contexts-and-routing.md) and
  [product/09](../product/09-browser-contexts-and-routing.md). The browser state contract
  gains one gated typed field, `bangs`
  ([sitemap/browser/state-contract.md](../sitemap/browser/state-contract.md)),
  and the boundary-legibility design direction is preserved as pre-charter
  notes in
  [63 — Direct-search bangs](../sitemap/browser/63-direct-search-bangs.md),
  excluded from the page catalog, coverage matrix, and unified prototype until
  a charter enrolls it.
- [RFC-0010](../rfcs/RFC-0010-major-platform-navigation-adapters.md)'s
  dependency on an accepted local resolver and RoutePlan handoff is satisfied
  at the model level. RFC-0010 has since been accepted as
  [ADR-0028](ADR-0028-platform-navigation-adapters.md), which nests a platform
  adapter *inside* this ADR's resolution stage without widening its authority;
  its own adapter, validation, and platform-durability gates remain open.
- Open for the feature charter: the shipped core route list, custom-route
  editing and repair UX when a saved template breaks, and whether Route Card
  disclosure needs its own sitemap page.

## What this does not change

- [ADR-0027](ADR-0027-use-helium-as-dunton-browser-upstream.md) selects the
  inherited browser code, not Helium's bang feed, catalogue data, or production
  service as Dunton dependencies.
- [ADR-0012](ADR-0012-profile-bound-browser-contexts-and-routing.md): RoutePlan
  still resolves one destination contextId, and Window containment, named
  spaces, and the Persona selector are untouched.
- [ADR-0021](ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md): the
  knowledge-aware command surface remains the only place Project intent is
  expressed; bangs reserve no command namespace.
- [ADR-0025](ADR-0025-profile-bookmarks-and-library.md): Profile-local browser
  data stays out of Project and Steward context.
- [ADR-0004](ADR-0004-profile-project-view-run.md): four core objects; a bang
  route is Profile-local browser data, not a fifth object.
- A person's default search engine, the Dunton for Chrome MVP permission
  posture, DPPS v0.1, and the delivery queue.
- [ADR-0030](ADR-0030-attention-controls-and-quiet-browsing.md): the Attention
  Gate runs *after* RoutePlan. Bang resolution and the attention gate sit on
  opposite sides of routing and cannot see or influence each other.
