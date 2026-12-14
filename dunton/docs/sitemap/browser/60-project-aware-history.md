---
page: 60-project-aware-history
section: project-aware-data
status: proposed
phase: 6
---

# 60 — Project-aware history

## Purpose

Let a person find what they were reading for a Project **within one selected
Profile** without turning browser history into a cross-Profile Project activity
record. The browser records history under a Profile; a named browsing space may
add a local Project/space attribution at navigation time, but it never changes
the Profile storage boundary.

> History is Profile-scoped first. A Project or space is an attribute within
> one Profile's history, never a way to view across Profiles.

Two spaces on the same Profile share the same browser history. A space label
helps explain the local work context in which an entry was opened; it is not a
separate history silo or a promise of separate sessions/extensions.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Opening history, selecting one Profile's history, or filtering that selected Profile's history from within a Project. |
| Visible content | History entries scoped to one Profile; local Project/space attribution where recorded; search; time grouping; and a clear statement that no cross-Profile history view exists. |
| Allowed actions | Search; filter by Project/space within the selected Profile; open an entry through normal RoutePlan resolution; explicitly keep an entry as a source Resource; delete entries; configure retention. |
| Identity and route | The history list is Profile-scoped. Opening an entry does not use history as a routing signal: it follows [20](20-routeplan-resolution.md) and requires a concrete destination Context. |
| Preserved data | History and its local attribution are browser-local Profile state. An entry becomes a Project Resource only through explicit capture and a separate Runtime receipt. |
| Durable owner | Browser Core owns history; the Runtime owns any Resource created from it. |
| Recovery / next state | `browse → filter within one Profile → open or capture`; `no attribution → shown as unattributed, never guessed`; `retention elapsed → removed`; `Profile deleted → history/local attribution destroyed`. |
| Focus / accessibility | A conventional history surface; Profile scope and Project/space attribution are labelled text/facets, never colour alone. |

## Required states

- **Unattributed history** — navigation in a General space or any Context with
  no Project association. This is normal and must not be back-filled by
  inference.
- **Attributed history** — the route's named Project space was resolved at
  navigation time. Attribution is local and recorded then, never reconstructed
  later from URL, page content, login state, or history patterns.
- **Same-Profile space filter** — a person may filter a selected Profile's
  history by local Project/space attribution. The UI says that the underlying
  history and all Profile state remain shared by spaces on that Profile.
- **Filtered by Project** — within one explicitly selected Profile only. A
  Project that spans Profiles offers no aggregate History result or hidden
  query across them.
- **Kept from history** — explicit capture produces a provenance-bearing
  Resource in Project Knowledge. The portable Resource records semantic source
  facts, not the Profile, Browser Context, Window, or browsing-space identity.
  History is never swept into Knowledge by default.
- **Glance history** — Window and Inline Glances follow the person's declared
  local history policy in their resolved Context. They are not exempt or
  specially retained.
- **Temporary Profile unavailability** — its history and local attributions
  are inaccessible until that exact Profile returns; no other Profile supplies
  a substitute view.
- **Retention and deletion** — configured per Profile. Profile deletion is
  total for its history and local space attributions; it leaves no history-based
  route or Project activity record behind.
- **Scope of capture-by-default** — none. Whether browser history is captured
  into Projects by default remains open in [STATUS.md](../../STATUS.md); until
  resolved, the answer is no.

## Boundaries

History is never model context, egress, analytics, telemetry, or synchronized
Project data. It is not a cross-Profile browser-history view, a Project
activity feed, or a routing signal. The resolver reads explicit target-space
rules and source context, not history. Nothing on this page collects page
bodies.

An explicit capture from history does not carry a Profile or space identifier
into DPPS provenance. Browser Core may have separate device-local convenience
state only where the Resource/reopening contract explicitly permits it; that
state is never History itself and never creates an automatic route.

## UX laws

- **Jakob's Law** — history is a solved surface with strong conventions.
  Project/space attribution is a facet within a visible Profile scope, not a
  reinvention.
- **Miller's Law** — history is unbounded. Time grouping and a local Project
  facet make it navigable without requiring cross-Profile recall.
- **Aesthetic–Usability Effect, with caution** — an attractive history view
  that implies more collection than exists is a trust liability.

## Open challenges

- **B13 — settings density**: retention and deletion controls.
- **B4 — list grammar**: local Project/space facets must use the named-space
  vocabulary without obscuring the Profile scope.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Answer “what was I reading for this Project?” without making the
> feature feel like surveillance or implying that one Project can search all
> Profiles.
>
> **Layout.** A conventional history surface scoped in text to `Work Profile`.
> Show local Project/space facets inside it and explicitly show the absence of
> a cross-Profile switch.
>
> **Content.** A week of Work Profile history mixing attributed and
> unattributed entries, including two Project spaces on that same Profile.
> Show filtering one Project/space, the explicit capture-as-Resource action,
> temporary Profile unavailability, and Profile deletion/retention controls.
>
> **Audience.** Someone who wants an article from Tuesday and would be alarmed
> to learn their browser had built a cross-Profile Project dossier.
>
> **Variations.** Compare a column, facet filter, and Project entry point. In
> every version, Profile scope must be visible before the Project facet.
>
> **Must hold.** Attribution is recorded at navigation time and never inferred
> later. History remains Profile-scoped first; a Project/space is a local
> attribute within it. Never model context, egress, analytics, telemetry, or a
> routing signal. Capture-by-default remains off.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [43 — Per-Profile isolation](43-per-profile-isolation.md)
- [61 — Project-aware downloads](61-project-aware-downloads.md)
- [Extension versus browser capabilities](../../product/06-extension-vs-browser-capabilities.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
