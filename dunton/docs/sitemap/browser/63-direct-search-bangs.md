---
page: 63-direct-search-bangs
section: dunton-bangs
status: pre-charter
phase: ungated
delivery-sequence: none
---

# 63 — Direct-search bangs (pre-charter design notes)

## Status — read this first

**This page authorizes nothing.**
[ADR-0026](../../decisions/ADR-0026-browser-local-direct-search-bangs.md)
accepts the bang model as later-stage and deliberately adds no sitemap page;
the [RFC-0006](../../rfcs/RFC-0006-dunton-bangs.md) product, routing, and
catalogue gates precede any delivery work, and the
[charter](../../features/dunton-bangs/README.md) queues nothing until they
pass. This file exists so the boundary-legibility design direction is not
rediscovered later. It is **excluded from the page catalog, the state coverage
matrix, and the unified prototype** until a charter enrolls it.

## Purpose

Make one sentence perceptibly true in the omnibox: **the bang picks the URL;
routing still picks the space.** A person typing `!wiki octopus` should reach
Wikipedia's search in one step and should be able to see, without being
interrogated, which external host they are about to hand a query to. The
design's job is defeating the ADR-0026 falsifier — if the query cannot be
resolved locally without retaining it, or if syntax can steer a Profile,
Project, identity, or browsing space, Dunton does not ship bangs.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Omnibox input beginning with `!`; a pinned bang from the **My Bangs** shelf; a custom route created from settings or from a Route Card. Nothing resolves mid-prose, and nothing resolves from page content, history, or an agent. |
| Visible content | The matched service and its external hostname, the unaltered query, the route source (core, favourite, or custom), and the resulting destination. Never another Profile's routes; never a Project, Persona, or space chosen by the bang. |
| Allowed actions | Accept the resolution; pin, disable, or edit the route; search normally instead; escape with `!!`; create or repair a custom route. |
| Identity and route | Resolution runs **before** RoutePlan computation and yields a destination URL only ([20](20-routeplan-resolution.md)). It never selects, infers, creates, or unlocks a Project, Profile, identity, named browsing space, View, Run, agent action, or capture. `!as` contributes only the subordinate Persona selection, after the destination space has resolved. Routes are Profile-local and never visible across Profiles ([43](43-per-profile-isolation.md)). |
| Preserved data | Core routes are a pinned, checksum-verified, validated browser artefact. Favourites, custom routes, and disabled routes are Profile-local browser data. The query is transient: no resolver network call, no Dunton proxy or redirect, no query log, and no durable Project, Run, capture, or bang-specific history record. |
| Durable owner | Browser Core owns the resolver, the catalogue artefact, and the Profile-local route set. No Runtime, Steward, Worker, or extension reads any of it. |
| Recovery / next state | `unknown or malformed bang → ordinary default search, never a near match`; `URL-shaped input → navigate, bang parsing skipped`; `template validation fails → route not saved, reason shown`; `saved route breaks → repair offered, ordinary search meanwhile`; `catalogue update fails → last-known-good artefact retained`; `unknown Persona after !as → ask or fall back`. |
| Focus / accessibility | Route source is never conveyed by color alone; the Route Card is keyboard-reachable and screen-reader-legible in reading order (service, host, query, source); resolution must not perceptibly delay ordinary typing, and the card never steals focus or blocks submission. |

## Required states

- **Typing a known bang** — completion shows the compact Route Card: service
  and external host, the unaltered query, and the source badge (core,
  favourite, or custom), with one-step **Pin**, **Disable**, and **Search
  normally instead**.
- **First use of a custom or unfamiliar route** — the external-domain handoff
  is stated plainly once. It is disclosure, not a confirmation ceremony
  repeated on every search.
- **Unknown or ambiguous bang** — falls back to ordinary default search and
  says so. No near match, no substituted service, no silent guess.
- **Literal escape** — `!!` searches for the literal text; the card says the
  bang was not applied.
- **URL wins** — URL-shaped input navigates without bang parsing, and the card
  does not appear.
- **My Bangs shelf** — a small Profile-local list of pins, custom routes, and
  disabled routes. Its empty state teaches the Profile half of the model:
  these routes are yours, part of no Project. Ranking may use explicit
  favourites and recency only, and says which it used.
- **Create a custom route** — the person sees the final host and the exact
  template before saving. HTTPS-only, one query placeholder, no embedded
  credentials; a rejected template explains which rule it failed rather than
  silently repairing it.
- **Broken saved route** — the route is flagged, ordinary search carries the
  query meanwhile, and repair is one action.
- **`!as` composition** — `!as <persona> !wiki octopus` resolves the bang
  normally and records an explicit Persona selection applied after routing
  ([RFC-0009](../../rfcs/RFC-0009-profile-local-personas.md)). The surface says
  which Persona will open it; an unknown Persona name asks.
- **Two-line explanation** — after navigation, the destination rationale (the
  URL the bang built) and the routing rationale (the space the tier chose)
  stay separate. One merged sentence is not acceptable evidence that routing
  was not overridden.
