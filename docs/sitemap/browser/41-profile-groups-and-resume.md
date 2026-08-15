---
page: 41-profile-groups-and-resume
section: identity-management
status: proposed
phase: 5
delivery-sequence: 3
---

# 41 — Profile groups and resume

## Purpose

Once a person has more than one Profile, make the set navigable: groups,
favourites, search, and one-click resume of a Profile's last state
([product/09](../../product/09-browser-contexts-and-routing.md) § Browser-only
requirements). These affordances appear **only** when they are needed — a
single-Profile person should never see identity-management furniture.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person opens the Profile switcher or Profile settings and more than one Profile exists. |
| Visible content | Profiles by name and icon, organized into optional groups; favourites; search; each Profile's last-used time and a resume affordance. |
| Allowed actions | Create, rename, and delete groups; assign Profiles to groups; favourite; search; resume a Profile's last state; reorder. |
| Identity and route | Resuming a Profile restores its last Views under that Profile. It does not change the active Project unless the resumed Views carry their own Project association, which is then shown. |
| Preserved data | Groups, favourites, ordering, and last-state records are browser-local. None of it is Project data or portable. |
| Durable owner | Browser core. |
| Recovery / next state | `one Profile → no group UI at all`; `many → grouped and searchable`; `resume → Views restored in that Profile`; `nothing to resume → say so and offer a new View`. |
| Focus / accessibility | Search is keyboard-first without swallowing browser shortcuts; groups are traversable; the active Profile is announced on change; grouping is never conveyed by colour alone. |

## Required states

- **Single Profile** — groups, search, and favourites are absent, not empty.
  Do not show scaffolding for a problem the person does not have.
- **Few Profiles** — a flat list; groups are offered but not imposed.
- **Many Profiles** — groups and search carry the surface.
- **Grouped** — a group is a display convenience only. It confers no shared
  storage, no shared session, and no shared policy.
- **Resume available** — the Profile has a recoverable last state; resuming is
  one action.
- **Nothing to resume** — a fresh Profile or a cleared one; say so and offer a
  new View.
- **Deletion** — deleting a Profile is a serious, confirmed act that names what
  will be destroyed and which bindings will break
  ([40](40-profile-binding-manager.md)).

## Boundaries

A group is not a container, a partition, or a policy scope — grouping two
Profiles never lets them share cookies, extensions, or storage. Resume never
re-authenticates, never replays credentials, and never merges another Profile's
Views. No group or favourite is created automatically from usage patterns.

## UX laws

- **Progressive disclosure** — groups, search, and favourites must be *absent*
  for a one-Profile person, not merely empty. Scaffolding for a problem someone
  does not have is a cost with no benefit.
- **Law of Similarity** — a group implies relatedness. Design it so relatedness
  never reads as shared storage, which it is not.
- **Serial Position Effect** — favourites and recents lead; everything else is
  search.

## Open challenges

- **B13 — settings and isolation density** (primary): global tree vs
  per-Profile surface vs inline-in-context.
- **B4 — list grammar**: shares the switcher's vocabulary.
- **B15 — Profile expression**: groups are where per-Profile theming would be
  most visible.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make many Profiles navigable without making one Profile feel
> administered.
>
> **Layout.** Show the same surface at one, four, and fifteen Profiles. The
> one-Profile render is a pass/fail test: group and search affordances must be
> gone, not greyed out.
>
> **Content.** Groups with realistic names; favourites; search; per-Profile
> last-used and a one-click resume; a fresh Profile with nothing to resume; and
> the **deletion** flow naming exactly what will be destroyed and which bindings
> will break.
>
> **Audience.** A contractor with a Profile per client who needs to resume one
> instantly on Monday morning.
>
> **Variations.** One variation per **B13** option. Render the deletion
> confirmation in each — it is the highest-consequence action on the page.
>
> **Must hold.** A group is display only: no shared storage, session, or
> policy. Resume never re-authenticates or replays credentials. Groups and
> favourites are never created automatically from usage patterns.

## Contract links

- [state contract](state-contract.md)
- [11 — Profile switcher](11-profile-switcher.md)
- [43 — Per-Profile isolation](43-per-profile-isolation.md)
- [Browser contexts and routing](../../product/09-browser-contexts-and-routing.md)
