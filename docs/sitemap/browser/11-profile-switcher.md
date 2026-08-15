---
page: 11-profile-switcher
section: project-and-profile-context
status: proposed
phase: 5
delivery-sequence: 1
---

# 11 — Profile switcher

## Purpose

Change browser identity deliberately. The Profile switcher is intentionally
**secondary** to the Project switcher: identity changes should be rare, and a
control used rarely should not compete for the same attention as one used
constantly.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person opens the Profile control, chooses **Open in another Profile**, or a route resolution requires an identity decision. |
| Visible content | Profiles by name and icon; groups; search when there are many; which Profile is active; which Projects are bound to each. Identity scope is stated plainly — what a Profile holds and what it does not. |
| Allowed actions | Switch Profile; search and filter; open groups; create a Profile ([12](12-create-profile.md)); open the binding manager ([40](40-profile-binding-manager.md)). |
| Identity and route | Switching Profile changes cookies, sessions, passkeys, extensions, certificates, and policy for subsequent Views. It does **not** change the active Project, and it never moves Project data. |
| Preserved data | Profile storage is browser-local and Profile-scoped. Nothing about a Profile enters a Project record or DPPS beyond an opaque relinkable reference. |
| Durable owner | Browser core owns Profiles entirely. |
| Recovery / next state | `switch → new Views use the new Profile`; existing Views keep their own Profile and are not retroactively moved. Undo returns the active Profile without disturbing any open View. |
| Focus / accessibility | Keyboard-operable list with search; the active Profile is announced on change; identity is never conveyed by colour alone. |

## Required states

- **Single Profile** — the switcher is minimal or absent; groups, search, and
  favourites appear only once more than one Profile exists.
- **Multiple Profiles** — grouped, searchable, with one-click resume of each
  Profile's last state ([41](41-profile-groups-and-resume.md)).
- **Switching** — visible, immediate, and scoped to future Views.
- **Profile in use by open Views** — switching does not close, move, or
  re-parent those Views; it is additive.
- **Profile bound to the active Project** — shown as a fact, with a route into
  the binding manager rather than an inline edit.
- **Logged-in state hint** — where the browser can tell that a Profile already
  has a session for the origin under discussion, it says so. This is what makes
  a route conflict decidable ([21](21-route-conflict-prompt.md)).

## Boundaries

A Profile is never created implicitly by switching. No credentials, cookies, or
sessions are copied between Profiles here or anywhere. The switcher never
displays another Profile's history, tabs, or storage contents — isolation is
the point ([43](43-per-profile-isolation.md)). Per-Profile network settings are
out of scope for MVP and, if ever added, are separately reviewed and visibly
active.

## UX laws

- **Von Restorff Effect** — the Profile control should be visually quieter than
  the Project control, because it is used far less. Prominence should track
  frequency, not importance.
- **Hick's Law** — with many Profiles, groups and search do the work; with one
  or two, they are noise. The surface must scale down as gracefully as up.
- **Law of Similarity** — Profiles in a group must read as related without
  implying they share storage, because they emphatically do not.

## Open challenges

- **B2 — identity indicator** (primary, safety-bound): the switcher is where
  the indicator's vocabulary is established.
- **B13 — settings density**: whether the switcher leads into a global tree or
  a per-Profile surface.
- **B15 — theme and Profile expression**: if Profiles carry visual identity,
  this is where it is most useful and most dangerous.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make identity changes deliberate and rare without making them
> laborious, and make the current identity obvious without shouting.
>
> **Layout.** Secondary to the Project switcher — visually and spatially
> subordinate. Show the one-Profile, four-Profile, and fifteen-Profile cases.
>
> **Content.** Profiles with realistic names (personal, work, a client, a
> second account of the same service). Show which Projects are bound to each.
> Where the browser knows a Profile has a session for a given origin, show that
> fact — it is what makes a routing decision decidable later.
>
> **Audience.** Someone who juggles two accounts of the same service daily and
> has been burned by posting from the wrong one.
>
> **Variations.** One variation per **B2** option, each rendered **in
> greyscale as well as in colour** — the greyscale render is the pass/fail
> test, not a nicety.
>
> **Must hold.** Name and icon always; colour never alone. Switching never
> creates a Profile, never copies a session, and never retroactively moves open
> Views. No surface here shows another Profile's history, tabs, or storage.

## Contract links

- [state contract](state-contract.md)
- [12 — Create a Profile](12-create-profile.md)
- [40 — Profile Binding manager](40-profile-binding-manager.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
