---
page: 02-browser-chrome-anatomy
section: shell-foundation
status: proposed
phase: 5
---

# 02 — Browser chrome anatomy

## Purpose

Define the persistent frame of Dunton Browser: tab strip, omnibox and command
bar, Project sidebar, and the Project + Profile identity indicator. This is the
one surface visible during every other state in this folder, so it carries the
product's central safety promise — **you can always see which Project you are
working in and which identity you are using, before anything consequential
happens.**

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Always present. Updates on Project switch, Profile change, route resolution, Run lease, and Runtime health change. |
| Visible content | Tab strip; omnibox/command bar; Project sidebar; active Project and Profile shown together by name and icon; Runtime health when degraded; an active lease when one exists. |
| Allowed actions | Ordinary browser actions; switch Project; switch Profile; open the command bar; inspect the current route; revoke an active lease. |
| Identity and route | Project and Profile are rendered as two distinct facts, never merged into one control. Colour may reinforce but never carry identity alone. A Profile change is announced in chrome the moment it happens. |
| Preserved data | Chrome state is View state — geometry, strip order, sidebar width. None of it is portable Project data. |
| Durable owner | Browser core owns every element here. The embedded Project UI contributes the Project sidebar and identity indicator through typed read models, never raw browser objects. |
| Recovery / next state | Degraded Runtime keeps browsing fully functional and marks Project features as unavailable rather than failing silently. A missing or archived Project shows in chrome and routes to Project Home. |
| Focus / accessibility | Standard browser keyboard model first (Jakob's Law). Sidebar, identity indicator, and command bar are all reachable by keyboard with visible focus, and the identity indicator is announced when it changes. |

## Required states

- **Ordinary** — a Project and Profile are active, nothing is pending, and the
  chrome is quiet.
- **No Project** — browsing works normally; the sidebar offers Project Home
  rather than blocking.
- **Profile change announced** — old and new Profile are both legible for long
  enough to notice, with an undo affordance for the current navigation.
- **Route pending** — a navigation is resolving; the chrome shows that a
  decision is in flight rather than appearing frozen.
- **Lease active** — a Run holds a browser lease; the chrome names the Run,
  Profile, scope, and expiry, and offers revocation from here.
- **Runtime degraded / unavailable** — Project features are visibly unavailable;
  ordinary browsing is untouched.
- **Narrow / reflow** — the identity indicator survives at the smallest
  supported width; it is the last thing dropped, never the first.

## Boundaries

The chrome never merges Project and Profile into a single "workspace" control —
that collapse is the exact failure ADR-0012 exists to prevent. No ambient AI
affordance, no page-content readout, and no agent status beyond an explicit
lease belongs in the frame. The Project sidebar does not gain authority by
being privileged: it still issues typed commands that browser core validates.

## UX laws

- **Jakob's Law** — this is a browser. Familiar tab, omnibox, and control
  behavior is the baseline; Dunton's additions sit beside those conventions
  rather than replacing them. The most distinctive shell that fails this is
  worse than the plainest shell that passes.
- **Von Restorff Effect** — the identity indicator must be the element that
  stands out, because it is the one carrying the safety promise. If something
  else in the chrome is more visually prominent, the hierarchy is wrong.
- **Fitts's Law** — Project switching, Profile switching, and lease revocation
  are the three controls reached under pressure. Size and position them
  accordingly.
- **Miller's Law** — the chrome must stay legible with many Views open; chunk
  by Project rather than showing an undifferentiated strip.

## Open challenges

- **B1 — navigation shell geometry** (primary): vertical sidebar vs horizontal
  strip + rail vs hybrid vs command-first minimal.
- **B2 — identity indicator** (primary, safety-bound): paired chip vs split
  placement vs window-frame treatment vs status rail.
- **B3 — command surface**: omnibox-absorbed vs separate palette vs
  rail-anchored.
- **B10 — lease visibility**: how an active lease appears in the frame.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Design the persistent frame of Dunton Browser — the surface every
> other screen in this folder lives inside — such that the active Project and
> Profile are legible at a glance without the browser feeling administrative.
>
> **Layout.** Full application window. Show the tab/View presentation, the
> omnibox or command surface, the Project rail, and the identity indicator
> together at real density with 12+ open Views across 3 Projects.
>
> **Content.** Real Project names of varying length; four Profiles that must be
> distinguishable **in greyscale**; a degraded-Runtime state; an active lease
> state; and a route-pending state.
>
> **Audience.** Someone who switches browsers reluctantly and will judge this
> in the first ten seconds against the browser they already use.
>
> **Variations.** One full variation per **B1** option (A/B/C/D) crossed with
> each **B2** option (A/B/C/D) — sixteen combinations is too many, so render
> all four B1 shells with the paired-chip identity first, pick the shell, then
> render the four B2 treatments inside the winner.
>
> **Must hold.** Identity by name **and** icon, never colour alone. The identity
> indicator survives the narrowest supported width and is the last element
> dropped. Project and Profile are never merged into one "workspace" control.
> Ordinary browsing must still look ordinary.

## Contract links

- [state contract](state-contract.md)
- [Browser-first platform](../../architecture/07-browser-first-platform.md)
- [ADR-0010](../../decisions/ADR-0010-browser-core-and-shared-ui.md)
- [Project switcher](../../product/01-workspace-switcher.md)
