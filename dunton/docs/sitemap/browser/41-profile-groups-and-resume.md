---
page: 41-profile-groups-and-resume
section: identity-management
status: proposed
phase: 5
delivery-sequence: 3
---

# 41 — Profile groups and space resume

## Purpose

Once a person has more than one Profile, make Profile management navigable:
groups, favourites, search, and recovery of that Profile's own browser state.
At the same time, make Project resume unambiguous: **resume a Project, land in
one named browsing space.**

This replaces the unreconciled axes “resume a Project's working set” and
“resume a Profile's last state.” They are separate actions with separate
authority; neither silently wins over the other.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person opens Browsing spaces and Profile management, Profile settings, Project Home/resume, or a browser/session restore surface. |
| Visible content | Profiles by name and icon, optional groups/favourites/search, each Profile's General and Project spaces, lifecycle state, and recoverable browser state. A Project-resume control names its exact destination space and backing Profile. |
| Allowed actions | Create, rename, and delete groups; assign/favourite/search Profiles; inspect Profile-local spaces; resume a Project into its named space; resume a Profile's own recoverable browser state; create a new space or View. |
| Identity and route | Project resume selects one last-active usable named Project space, or an explicit user-visible default. It focuses/opens that space's Windows only. Profile resume restores only that Profile's spaces and cannot mutate another Window or choose another Profile for a Project. |
| Preserved data | Groups, favourites, ordering, per-Profile recovery state, and per-Project last-active-space records are Browser-Core local. None is DPPS, Profile storage export, or portable Project data. |
| Durable owner | Browser Core. |
| Recovery / next state | `one Profile → no group UI`; `Project resume → named space Window(s)`; `Profile resume → only that Profile's recoverable spaces`; `unavailable → wait/repair`; `nothing to resume → offer a named new View/space`. |
| Focus / accessibility | Search is keyboard-first without swallowing browser shortcuts; groups are traversable; named-space actions state their target before activation; grouping is never conveyed by colour alone. |

## Required states

- **Single Profile** — groups, search, and favourites are absent, not empty.
  Do not show identity-management scaffolding to a one-Profile person.
- **Few Profiles** — a flat list; groups are available but not imposed.
- **Many Profiles** — groups and search carry the management surface.
- **Grouped** — a group is display convenience only. It confers no shared
  storage, session, extension set, policy, or space membership.
- **Project resume available** — select the Project's last-active usable named
  space. The action itself says, for example, `Resume in Client work — Contoso
  · Work Profile`; it is silent because the destination was visible.
- **Project resume needs a default** — no usable last-active space. Offer an
  explicitly labelled default if one exists; otherwise ask to create/select a
  space. Never inherit an active Profile into the Project.
- **Other Project spaces** — remain intact but are not merged into the resumed
  Window or implicitly restored under another Profile.
- **Profile resume available** — a management action restores only that
  Profile's own recoverable General/Project spaces and Windows. It does not
  override a prior Project-resume choice, re-authenticate, or replay credentials.
- **Nothing to resume** — a fresh or cleared Profile/Project. Say so and offer
  a new View or explicit space creation.
- **Temporary Profile unavailability** — spaces for that Profile are shown as
  unavailable and cannot be resumed into another Profile. They recover only if
  the exact Profile returns or the person separately creates new spaces.
- **Deletion** — deleting a Profile is a serious confirmed act that names all
  spaces, Windows/renderers, Glance archives, route rules, and local
  `ResourceSpaceOrigin` sidecars that will be destroyed
  ([40](40-profile-binding-manager.md), [43](43-per-profile-isolation.md)).

## Boundaries

A group is not a container, partition, policy scope, or portable Project
structure. Grouping two Profiles never lets them share cookies, extensions, or
storage. It also does not make the spaces beneath them equivalent.

Resume never migrates sessions, changes the Context of a live Window, or
reconstitutes a deleted Profile. A Profile-management resume does not become an
ambient identity switch; selecting a space focuses/opens a Window already bound
to it.

## UX laws

- **Progressive disclosure** — groups, search, and favourites are absent for a
  one-Profile person, not merely empty.
- **Law of Similarity** — groups imply relatedness. Design them so relatedness
  never reads as shared storage or policy.
- **Serial Position Effect** — favourites and recents lead; everything else is
  search. For Project resume, the single named destination leads.

## Open challenges

- **B13 — settings and isolation density** (primary): global tree vs
  per-Profile surface vs inline-in-context.
- **B4 — list grammar**: Profile groups and named-space actions share the
  launcher vocabulary.
- **B15 — Profile expression**: groups are where per-Profile theming would be
  most visible; theming cannot replace textual labels.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make many Profiles navigable without making one Profile feel
> administered, while making Project resume land somewhere unambiguous.
>
> **Layout.** Show the same management surface at one, four, and fifteen
> Profiles. The one-Profile render is pass/fail: group/search affordances must
> be gone, not greyed out.
>
> **Content.** Include groups, favourites, search, Profile-local spaces, a
> `Resume in Client work — Contoso · Work Profile` Project action, a Project
> with no usable space, a Profile resume limited to its own spaces, a temporary
> unavailable Profile, and deletion confirmation naming all destroyed local
> records.
>
> **Audience.** A contractor with a Profile per client who needs to resume one
> instantly on Monday morning without silently changing the work Window they
> already have open.
>
> **Variations.** One variation per **B13** option. Render Project resume and
> Profile resume side by side so their different effects are judgeable.
>
> **Must hold.** A group is display only: no shared storage, session, or
> policy. Project resume selects one named space. Profile resume restores only
> that Profile's own state. Neither re-authenticates, replays credentials,
> mutates another Window, or revives a deleted space.

## Contract links

- [state contract](state-contract.md)
- [11 — Browsing spaces and Profile management](11-browsing-spaces-and-profile-management.md)
- [40 — Browsing-space binding manager](40-profile-binding-manager.md)
- [43 — Per-Profile isolation](43-per-profile-isolation.md)
- [Browser contexts and routing](../../product/09-browser-contexts-and-routing.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
