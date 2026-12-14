---
page: 11-browsing-spaces-and-profile-management
section: project-and-profile-context
status: proposed
phase: 5
delivery-sequence: 1
---

# 11 — Browsing spaces and Profile management

## Purpose

Launch or create a named browsing space, and manage Profiles deliberately,
without teaching an ambient "switch Profile" operation. This surface is
intentionally **secondary** to the Project switcher: a person normally enters
a Project through its named space, while identity management remains available
when it is actually needed.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person opens the space/Profile control, chooses **Open in a space under another Profile**, wants another Project space, or a route resolution requires a destination choice. |
| Visible content | Named Project spaces and each Profile's General space, grouped beneath backing Profiles by name and icon; groups and search when there are many; the current Window's space; and a plain statement of what a Profile holds and what a space does not. |
| Allowed actions | Focus or open a named space; search and filter; open groups; create a space after selecting its Profile; create, import, inspect, or delete a Profile ([12](12-create-profile.md)); open the binding manager ([40](40-profile-binding-manager.md)); choose the frame for a Profile or a space ([02](02-browser-chrome-anatomy.md)). |
| Identity and route | Selecting a named space focuses or opens a Window with that exact Browser Context. Selecting a bare Profile is a management action, not a route for new Views. No action here mutates the current Window's Profile. |
| Preserved data | Profile storage is browser-local and Profile-scoped. Nothing about a Profile enters a Project record or DPPS beyond an opaque relinkable reference. |
| Durable owner | Browser core owns Profiles entirely. |
| Recovery / next state | `select space → focus/open its Window`; `new Project space → choose Profile → create space`; `Profile unavailable → explain and repair`; `Profile delete → name affected spaces, bindings, archives, and local capture-space hints before destruction`. Existing Views are never retroactively moved. |
| Focus / accessibility | Keyboard-operable list with search; each space is labelled with its backing Profile; focus moves to the selected space's Window; identity is never conveyed by colour alone. |

## Required states

- **One Profile** — its General space and any Project spaces are a compact
  launcher. Groups, search, and favourites appear only once more than one
  Profile exists.
- **Multiple Profiles** — spaces are grouped and searchable beneath backing
  Profiles; each Profile retains a separate resume/manage affordance
  ([41](41-profile-groups-and-resume.md)).
- **Named space selected** — focus or open the target Window. The label already
  communicates the deliberate identity choice, so no route announcement is
  needed.
- **General space** — opens ordinary browsing under its named Profile without
  silently assigning it to a Project.
- **New Project space** — choose a Profile, then create the new immutable
  Browser Context. This is the first-use route for a Project that has none.
- **Profile in use by open Windows** — Profile management does not close, move,
  re-parent, or rebind those Windows unless the person explicitly deletes the
  Profile through its destructive flow.
- **Profile bound to a Project route** — shown as routing policy, with a route
  into the binding manager rather than an inline edit. A binding selects a
  space for future routes; it is not a storage partition.
- **Logged-in state hint** — where the browser can tell that a Profile already
  has a session for the origin under discussion, it says so. This is what makes
  a route conflict decidable ([21](21-route-conflict-prompt.md)).
- **Frame per Profile or space** — each Profile and each space shows which
  frame it uses ([02](02-browser-chrome-anatomy.md)): *Same as everywhere* (the
  onboarding choice) for a Profile, *Same as Studio* (its Profile) for a space,
  or one of the four frames. Changing it redraws that space's open Windows at
  once; Views, sign-ins, and Projects are untouched.
- **Ephemeral actions (later, gated)** — each named space row offers **New
  private window**, deriving from that space's backing Profile; Guest lives
  at Project/browser level because it derives nothing from a space.
  Ephemeral actions render as one group with a one-line capability hint per
  kind and never appear as named spaces, defaults, or resume targets
  ([RFC-0007](../../rfcs/RFC-0007-project-scoped-ephemeral-browsing.md)).
- **Hand this device to someone (later, gated)** — a browser-level action
  opening an unassociated Guest over a neutral backdrop; ending it returns
  to a neutral surface and confirms erasure. It is not listed under any
  Project or space.
- **Hidden spaces entry (later, gated)** — the launcher ends with a neutral
  **Hidden spaces** row on every installation, whether or not any hidden
  Profile exists, so its presence discloses nothing. It authenticates before
  it reveals a Profile or space name, count, icon, recency, or Project
  association; when nothing is hidden it lands on an empty picker that offers
  to create a Protected Profile. A Locked (not hidden) Profile lists normally
  with its lock state ([43](43-per-profile-isolation.md)).
- **Personas (later, gated)** — Profile management owns the Persona
  registry: create, rename, recolor, **Sign out everywhere (this
  Persona)**, and delete with a preflight naming affected tabs, site
  preferences, and Casts. Every "…as" picker ends with **New Persona…**
  (name, icon, color; completes the original action immediately). The
  Default session lists as **Default — {Profile name}**; a space stores
  presentation preferences only and never owns, copies, or deletes a
  Persona ([RFC-0009](../../rfcs/RFC-0009-profile-local-personas.md)).

## Boundaries

A Profile is never created implicitly by selecting a space. No credentials,
cookies, or sessions are copied between Profiles here or anywhere. A space
inherits all of its Profile's storage; two spaces under one Profile share that
storage completely. The launcher never displays another Profile's history,
tabs, or storage contents — isolation is the point
([43](43-per-profile-isolation.md)). Per-Profile network settings are out of
scope for MVP and, if ever added, are separately reviewed and visibly active.

A Protected Profile is locked or hidden at the Profile, never at a space. The
launcher never shows a hidden Profile's name before authentication and never
implies that a space-level lock exists.

## UX laws

- **Von Restorff Effect** — the Profile-management entry should be visually
  quieter than the named-space launcher and Project control, because it is used
  far less. Prominence should track frequency, not importance.
- **Hick's Law** — with many Profiles, groups and search do the work; with one
  or two, they are noise. The surface must scale down as gracefully as up.
- **Law of Similarity** — Profiles in a group must read as related without
  implying they share storage, because they emphatically do not.

## Open challenges

- **B2 — identity indicator** (primary, safety-bound): the space launcher is
  where the indicator's vocabulary is established.
- **B13 — settings density**: whether the switcher leads into a global tree or
  a per-Profile surface.
- **B15 — theme and Profile expression**: if Profiles carry visual identity,
  this is where it is most useful and most dangerous.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make the route to another named space immediate, and Profile
> management deliberate and rare, without making either laborious. Make the
> current space and backing identity obvious without shouting.
>
> **Layout.** Secondary to the Project switcher — visually and spatially
> subordinate. Show the one-Profile, four-Profile, and fifteen-Profile cases,
> with spaces grouped under each Profile.
>
> **Content.** Profiles with realistic names (personal, work, a client, a
> second account of the same service), each with its General space and relevant
> Project spaces. Show two Project spaces under Work sharing its extension and
> session environment, rather than implying isolation. Show which Project
> routes are bound to each. Where the browser knows a Profile has a session for
> a given origin, show that fact — it is what makes a routing decision decidable
> later.
>
> **Audience.** Someone who juggles two accounts of the same service daily and
> has been burned by posting from the wrong one.
>
> **Variations.** One variation per **B2** option, each rendered **in
> greyscale as well as in colour** — the greyscale render is the pass/fail
> test, not a nicety.
>
> **Must hold.** Name and icon always; colour never alone. Selecting a space
> never creates a Profile, copies a session, or retroactively moves open Views.
> It focuses or opens a separate identity-stable Window. No surface here shows
> another Profile's history, tabs, or storage, and no space label implies that
> same-Profile spaces are isolated.

## Contract links

- [state contract](state-contract.md)
- [10 — Project switcher](10-project-switcher.md)
- [13 — Project activation and named browsing spaces](13-project-activation-and-browser-context.md)
- [12 — Create a Profile](12-create-profile.md)
- [40 — Space binding manager](40-profile-binding-manager.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
