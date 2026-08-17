---
page: 60-project-aware-history
section: project-aware-data
status: proposed
phase: 6
---

# 60 — Project-aware history

## Purpose

Attribute browsing history to the Project it happened in, so a person can ask
"what was I reading for this Project last Tuesday?" without that question
becoming a surveillance feature. The extension can only do this partially
([product/06](../../product/06-extension-vs-browser-capabilities.md)); the
browser knows the Project and Profile of every navigation because it resolved
them.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Opening history, or filtering history from within a Project. |
| Visible content | History entries with their Project attribution and Profile scope; search; time grouping. |
| Allowed actions | Search; filter by Project; open an entry; explicitly keep an entry as a source Resource in Project Knowledge; delete entries; configure retention. |
| Identity and route | History remains **Profile-scoped first**. Project is an attribute within a Profile's history, never a way to view across Profiles. |
| Preserved data | History is browser-local Profile storage. An entry becomes a Project Resource only through explicit capture, which is a separate, Runtime-owned write. |
| Durable owner | Browser core owns history; the Runtime owns any Resource created from it. |
| Recovery / next state | `browse → filter by Project → open or capture`; `no attribution → shown as unattributed, never guessed`; `retention elapsed → removed`. |
| Focus / accessibility | A conventional history surface; Project attribution is a labelled column or facet, not a colour. |

## Required states

- **Unattributed history** — navigations that happened outside any Project.
  This is normal and must not be back-filled by inference.
- **Attributed history** — the Project was active and resolved at navigation
  time. Attribution is recorded, never reconstructed later.
- **Filtered by Project** — within one Profile only.
- **Kept from history** — an explicit action producing a provenance-bearing
  Resource in Project Knowledge, identical to any other capture. It may be
  indexed/deduplicated after the Runtime receipt; history is never swept into
  Knowledge by default.
- **Glance history** — Window and Inline Glances follow the person's declared
  local history policy; they are not exempt and not specially retained.
- **Retention and deletion** — per Profile, per the person's setting; deletion
  is total.
- **Scope of capture-by-default** — none. Whether browser history is captured
  into Projects by default remains an open decision in
  [STATUS.md](../../STATUS.md); until it is resolved, the answer here is no.

## Boundaries

History is never model context, never egress, never analytics, and never
telemetry. It is not synchronized. Project attribution never spans Profiles and
never becomes a routing signal — the resolver reads rules and bindings, not
history. Nothing on this page collects page bodies.

## UX laws

- **Jakob's Law** — history is a solved surface with strong conventions.
  Project attribution is an added facet, not a reinvention.
- **Miller's Law** — history is unbounded. Time grouping plus Project facet is
  what makes it navigable; either alone is not enough.
- **Aesthetic–Usability Effect, with caution** — an attractive history view
  that implies more collection than actually happens is a trust liability, not
  an asset.

## Open challenges

- **B13 — settings density**: retention and deletion controls.
- **B4 — list grammar**: the Project facet inherits the switcher's vocabulary.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Answer "what was I reading for this Project?" without the feature
> reading as surveillance.
>
> **Layout.** A conventional history surface with a Project facet. Profile scope
> stated in text; there is no cross-Profile history view.
>
> **Content.** A week of history within one Profile, mixing attributed and
> **unattributed** entries — unattributed is normal and must not look like an
> error or an invitation to fix it. Show filtering to one Project, the explicit
> capture-as-Resource action, and retention/deletion controls.
>
> **Audience.** Someone who wants to find an article from Tuesday and who would
> be alarmed to learn their browser had been building a profile of them.
>
> **Variations.** Three attribution treatments — a column, a facet filter, and
> a per-Project history entered from the Project itself. Judge by "does this
> feel like a tool or like a record being kept on me?"
>
> **Must hold.** Attribution is recorded at navigation time, **never
> reconstructed by inference later**. Profile-scoped first; Project is an
> attribute within it. Never model context, egress, analytics, or telemetry.
> Never a routing signal. Capture-by-default is **off** while that decision is
> open in STATUS.md.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [43 — Per-Profile isolation](43-per-profile-isolation.md)
- [Extension versus browser capabilities](../../product/06-extension-vs-browser-capabilities.md)
