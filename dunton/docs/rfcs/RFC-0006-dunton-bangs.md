---
title: Dunton Bangs
type: rfc
surface: browser
status: accepted-as-adr-0026
date: 2026-08-20
review: accepted 2026-08-20 — model direction accepted as ADR-0026; six review questions dispositioned
series: RFC-0006
---

# RFC-0006: Dunton Bangs

## Disposition

**Accepted as [ADR-0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md)
on 2026-08-20; retained as review history.** The accepted model direction is
local resolution before RoutePlan, a pinned and validated catalogue,
Profile-local customization, no query egress, and no reserved command
namespace. The six review questions below are dispositioned there, and that
ADR is normative where this document and it differ.

Acceptance is not an implementation commitment. It changes no data model,
routing contract, permission posture, or extension scope, and it adds no DPPS
schema, Runtime API, sitemap page, or feature-queue item. The acceptance gates
below remain the preconditions for a feature charter. Browser Core's ownership
of a resolution stage before RoutePlan computation is recorded in
[ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
and [product/09](../product/09-browser-contexts-and-routing.md).

## Executive proposal

Introduce **Dunton Bangs** in the future first-party Dunton Browser: explicit,
local aliases that expand a query into a direct third-party search URL.

```text
omnibox
  -> exact Dunton Bang resolution
  -> validated destination URL
  -> Browser Core RoutePlan
  -> normal navigation in the selected browsing space
```

The initial proposition is deliberately narrow:

- `!wiki octopus` resolves locally to a direct Wikipedia search URL.
- The existing Browser Core owns all context and placement decisions after URL
  resolution.
- A reviewed, versioned, HTTPS-only core catalogue is derived from a
  permissively licensed source such as Kagi Bangs.
- Favourites, custom routes, and disabled routes are local to the active
  Profile.
- There is no proxy, redirect server, query telemetry, Project command
  execution, agent execution, or current-extension imitation.

## Context

Direct-search aliases are familiar browser behaviour. DuckDuckGo made the
pattern broadly recognisable, while Helium demonstrates a local browser
implementation backed by a generated third-party catalogue. The opportunity
for Dunton is not to recreate another general search directory. It is to make
frequent destination searches legible and quick inside the browser Dunton plans
to own.

The proposal must respect two foundational constraints:

1. Browser Core computes a `RoutePlan` before navigation, as defined in
   [browser contexts and routing](../product/09-browser-contexts-and-routing.md).
2. Familiar syntax cannot become a hidden authority boundary, as stated in
   [the knowledge-aware command surface](../architecture/14-knowledge-aware-command-surface.md).

## Problem

Without a concise direct-search path, users repeatedly make a general-search
hop before reaching the service they intended. That loses time, obscures the
destination, and makes a user's personal web routine less expressive.

An unbounded solution would be worse: importing an unlicensed catalogue,
sending queries through a Dunton service, letting aliases steer Projects or
identities, or simulating browser omnibox behaviour in the current extension.
This RFC makes the useful path explicit while ruling those behaviours out.

## Proposal and invariants

### 1. Resolve the URL before context routing

Bang resolution turns explicit input into either a validated URL or a
normal-search fallback. It has no context-selection authority.

| Stage | Input | Output | May choose |
| --- | --- | --- | --- |
| Bang resolver | Omnibox text and active Profile catalogue | URL plus visible rationale | Destination URL only |
| Browser Core | URL, navigation intent, browser state | RoutePlan | Named browsing space and placement |
| Navigator | RoutePlan and URL | Navigation | Nothing outside the RoutePlan |

A bang must never select, infer, create, or unlock a Project, Profile,
identity, named browsing space, View, Run, agent action, or capture.

One dated exception operates below that line (added 2026-08-20): the
reserved session modifier `!as`
([RFC-0009](RFC-0009-profile-local-personas.md)) records an explicit
Persona selection — a Profile-owned session selector applied only after
space and Profile routing have resolved. It cannot choose or change a
Profile, space, or any object named above; it is spelling for the same
Persona resolver every explicit "as" menu action uses.

### 2. Keep state Profile-local and purpose-bound

| State | Location | Rationale |
| --- | --- | --- |
| Curated core catalogue | Versioned browser artefact | Reproducible, auditable common capability |
| Favourite / disabled / custom route | Active Profile's browser settings | Personal and profile-bound |
| Current query and resolution | Transient bang-resolution state | No separate durable bang artefact beyond ordinary navigation policy |
| RoutePlan rationale | Existing routing channel, minimised | Explain placement without retaining unnecessary query text |
| Project Knowledge / Runs / captures | Existing explicit flows | Not created by a bang |

The feature is browser-only. The current MV3 extension must not mimic an
omnibox, introduce a permission expansion, or provide a parallel route engine.

### 3. Ship a small, explainable grammar

The launch grammar is canonical leading syntax:

```text
!trigger query
```

Rules:

1. Resolve at most one known bang token at the beginning of the input.
2. Match aliases case-insensitively with Unicode-safe normalisation.
3. Require a non-empty query in v1.
4. Preserve the query for display and encode it only at the validated URL
   template boundary.
5. Treat `!!` as an escape for a literal bang search.
6. Let URL-shaped input win before bang parsing.
7. Fall back to ordinary default search for an unknown, malformed, or
   ambiguous bang; never silently choose a near match or alternative service.
8. Do not reserve a `!d:*` or comparable command namespace. Project commands
   belong to their explicit command surface.
9. Reserve exactly one session modifier, `!as` (added 2026-08-20):
   `!as <persona> <input>` records an explicit Persona selection
   ([RFC-0009](RFC-0009-profile-local-personas.md), `source: "explicit"`)
   and re-enters this grammar with the remaining input, so rules 1–8 —
   including URL-shaped input winning — apply to it unchanged. An unknown
   Persona name behaves like rule 7: ask or fall back to ordinary
   resolution, never guess a near match.

Trailing syntax, such as `octopus !wiki`, is an optional later enhancement.
It may be added only after usability evidence shows that it is discoverable and
does not increase accidental resolution. Bangs in the middle of prose are out
of scope.

### 4. Make external navigation comprehensible

Before resolution, omnibox completion should show a compact Route Card with:

- the selected service and external hostname;
- the unaltered query;
- the bang source (core, favourite, or custom); and
- one-step actions to pin, disable, or use ordinary search instead.

The first use of a custom or unfamiliar route should make the external-domain
handoff clear. Once navigation occurs, the destination's policies apply. This
disclosure is informational, not a second confirmation ceremony for every
search.

### 5. Validate templates and preserve privacy

The resolver is local and direct. It does not call a Dunton server, log the
query, or redirect through an intermediary.

At ingest and custom-route creation, accept only:

- an HTTPS absolute URL;
- an explicit, supported query placeholder;
- a destination with no embedded credentials; and
- a template with one query insertion in the initial release.

Reject relative URLs, `file:`/`data:`/script schemes, zero- and multi-query
templates, unreviewed duplicate aliases, and HTTP routes. Generate and inspect
test URLs during catalogue construction. A route that cannot be validated is
not shipped.

### 6. Establish a provenance-first catalogue pipeline

Kagi Bangs is a promising seed because it is publicly MIT-licensed; its
catalogue is still source material, not a runtime trust boundary. The
implementation should:

1. pin an upstream revision and verify a checksum;
2. normalise it into Dunton's minimal route schema;
3. run syntax, URL, collision, and generated-output validation;
4. emit a versioned, attributed browser artefact;
5. retain a last-known-good artefact on update failure; and
6. release a reviewed core subset before broad catalogue expansion.

Helium is an architecture reference for this generated-feed pattern only.
DuckDuckGo's documented user feature can inform interoperability, but its
undocumented raw asset must not be imported or redistributed without an
appropriate licence or written agreement.

### 7. Preserve Dunton's two-host boundary

The feature belongs to the future first-party browser because it requires
pre-navigation omnibox ownership. It is explicitly not a justification to
expand the present extension's host access, history access, cookie access,
debugger access, or ambient tab visibility.

## Product shape

The core interaction should feel like a useful habit, not a command language.

- **My Bangs** is a small Profile-local shelf of pins, custom routes, and
  disabled routes.
- **Route Cards** make the next host understandable and offer graceful repair
  when a saved route changes.
- **Quiet local learning** may rank only explicit favourites and recency stored
  inside the Profile. It must remain inspectable and removable, with no
  cross-Profile inference.

This creates a browser that remembers chosen destinations without treating all
browsing as material for a Project or agent.

## Alternatives considered

| Option | Result | Decision |
| --- | --- | --- |
| A. Reuse DuckDuckGo raw catalogue | Familiar compatibility, unclear supported data contract and risky parser surface | Reject |
| B. Depend on Helium feed or copy its implementation | Fast apparent path, inappropriate dependency/licence coupling | Reject |
| C. Curated, pinned Kagi-derived catalogue | Clear provenance and controlled validation | Prefer |
| D. Hand-maintain a tiny Dunton-only list | Maximum control, weak breadth and costly maintenance | Temporary core fallback only |
| E. Route bangs through a Dunton service | Creates unnecessary query handling and operational trust | Reject |
| F. Make bangs Project/agent commands | Conflates navigation with authority | Reject |

## Acceptance gates

No implementation should start until the review resolves these gates.

### Product and interaction

- A tested core route set serves the browser's intended first audiences.
- Completion and Route Cards clearly distinguish a bang, ordinary search, and a
  URL.
- Escape, unknown-bang fallback, keyboard access, screen-reader wording, and
  localisation have specified behaviour.
- Trailing syntax has evidence, or remains excluded.

### Routing and state

- The owning Browser Core contract explicitly locates bang resolution before
  RoutePlan computation.
- Profile-local customization has a documented schema, migration, export, and
  deletion behaviour.
- No durable Project, agent, Run, capture, or bang-specific history-like record
  is created by resolving a bang.
- Cross-Profile isolation is tested.

### Catalogue, privacy, and security

- Source licence and attribution are verified at implementation time.
- A pinned revision, checksum, provenance record, deterministic build, and
  rollback path exist.
- The importer rejects every unsupported URL/template category described above.
- Custom-route creation exposes the final host and validates the saved
  template.
- The feature makes no resolver network request before direct destination
  navigation and introduces no new extension permission.

## Explicit falsifier

Do not implement this RFC if a design cannot both resolve the URL locally
without separately retaining the query and hand it to the ordinary Browser Core
RoutePlan without allowing the bang to choose a Profile, Project, identity, or
browsing space. The reserved `!as` modifier selects only RFC-0009's
subordinate Persona session selector after routing and is not such a choice.
Either failure means the feature no longer has the intended trust boundary.

## Non-goals

- Replacing a user's default search engine.
- Duplicating DuckDuckGo's entire bang catalogue or user interface.
- Team-, workspace-, or Project-shared custom bangs.
- Automatic inference from browsing history, page contents, or agent memory.
- Identity switching, policy bypass, login automation, or credential handling.
- A Chrome-extension omnibox substitute.
- A general shell or Dunton command language.

## Review questions (dispositioned 2026-08-20)

Binding answers live in
[ADR-0026 § RFC-0006 review dispositions](../decisions/ADR-0026-browser-local-direct-search-bangs.md);
the summaries here are review history.

1. Which audience-defined core routes should ship first, and what is the
   explicit inclusion standard?
   **Dispositioned:** the standard is settled — HTTPS, documented and stable
   search URL, a search *within* one service rather than a meta-search, passing
   generated-URL validation, serving the browser's first audiences. Breadth is
   never the argument. The shipped list belongs to the feature charter.
2. Is HTTPS-only the right launch posture for both curated and custom routes?
   **Dispositioned:** yes for both, with no HTTP escape hatch. Loopback
   development targets belong to
   [RFC-0011](RFC-0011-local-development-sessions-and-developer-tools.md) under
   its own Dev Mode gate, never to a bang exception.
3. What minimal RoutePlan explanation proves that bang resolution did not
   override browser-context routing?
   **Dispositioned:** two attributed rationale lines from two stages — the
   resolver names the destination URL it built, routing names the space it
   chose and why. One merged sentence is not acceptable evidence.
4. Should the first public release omit trailing syntax entirely?
   **Dispositioned:** yes. Leading syntax only until usability evidence exists.
5. What version/update cadence balances catalogue freshness with reproducible
   behaviour?
   **Dispositioned:** a pinned, versioned artefact on the browser release
   train, not a live feed. No background route auto-update; a failed update
   keeps the last-known-good artefact.
6. Does a future personal import/export format need its own RFC or ADR?
   **Dispositioned:** no for a Profile-scoped settings export of custom routes,
   which follows ADR-0025's exact/transformed/omitted fidelity labelling. Yes
   for any portable or shareable interchange format, which needs its own
   DPPS/ADR work.

## Related material

- [ADR-0026: Browser-local Dunton Bangs](../decisions/ADR-0026-browser-local-direct-search-bangs.md)
  — the accepted disposition of this RFC
- [Research note: Helium, DuckDuckGo, and Dunton Bangs](../research/2026-08-20-helium-duckduckgo-and-dunton-bangs.md)
- [Dunton browser contexts and routing](../product/09-browser-contexts-and-routing.md)
- [Dunton knowledge-aware command surface](../architecture/14-knowledge-aware-command-surface.md)
- [Dunton for Chrome MVP](../product/08-dunton-for-chrome-mvp.md)
- [RFC-0009: Profile-local Personas](RFC-0009-profile-local-personas.md) —
  the reserved `!as` session modifier feeds its Persona resolver
- [Kagi Bangs](https://github.com/kagisearch/bangs) and its
  [MIT licence](https://github.com/kagisearch/bangs/blob/main/LICENSE)
- [Helium bang generator](https://github.com/imputnet/helium-services/blob/main/svc/bangs/mkbangs.mjs)
- [DuckDuckGo Bangs guide](https://duckduckgo.com/duckduckgo-help-pages/features/bangs)
