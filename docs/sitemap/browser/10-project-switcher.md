---
page: 10-project-switcher
section: project-and-profile-context
status: proposed
phase: 5
delivery-sequence: 1
---

# 10 — Project switcher

## Purpose

Switch between durable Projects from the native sidebar in under one perceptual
beat, restoring the previous View without making a hidden identity switch. This
is the Arc-like instant-workspace behavior generalized to durable Projects —
and the place where "instant" and "never surprise me about identity" are hardest
to hold at the same time.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Sidebar click, keyboard shortcut, command bar, or **Return to previous Project**. |
| Visible content | Projects ordered by recency and favourites; stable icon, colour, and position for spatial memory; per-Project attention state; the resolved Profile where a switch would change it. |
| Allowed actions | Switch; return to previous; open Projects needing attention; focus/open a Project Thread; open Scratch; open Project Home. |
| Identity and route | A switch restores the Project's eligible Browser Context under its resolved Profile. If that changes identity, it is named before opening — unless an explicit user-created binding already authorizes it, in which case it is still announced with an immediate undo. |
| Preserved data | Project records are Runtime-owned. Recency, favourites, ordering, and previous-Project memory are browser-local. |
| Durable owner | Runtime owns Project state; browser core owns Context activation and Profile resolution. |
| Recovery / next state | `switch → restore View`; `no eligible View → create one → 13`; `Profile change → announce → undo available`; `missing Project → explain → choose another`. |
| Focus / accessibility | Fully keyboard-operable with visible focus and stable ordering. The Project change and any Profile change are announced separately, because they are separate facts. |

## Required states

- **Quiet** — the ordinary case: switch, restore, continue. No picker, no
  prompt.
- **Attention states** — icon states `○ quiet`, `◔ monitoring`, `● working`,
  `! decision required`, `✓ result ready`, aggregated rather than shown as
  noisy counts unless expanded.
- **Same-Profile switch** — instant, silent about identity because identity did
  not change.
- **Cross-Profile switch, bound** — authorized by an explicit binding; opens
  without a confirmation but is visibly announced with an undo.
- **Cross-Profile switch, unbound** — names both destinations and asks before
  opening.
- **Dormant re-entry** — a brief appears only when inactivity exceeded a
  threshold, meaningful changes occurred, a Run needs attention, or the correct
  Working Set is uncertain. **It is never a mandatory dashboard.**
- **Thread re-entry** — a recent or pinned Thread can be part of the small
  restored Working Set, but provider history never expands into an automatic
  restore of every conversation.
- **Background Runs continue** — switching away does not pause or cancel a Run.

## Boundaries

Project switching is not Profile switching; the two controls are separate and
the Profile switcher is secondary ([11](11-profile-switcher.md)). A switch
never creates a Profile, never creates a Profile Binding as a side effect, and
never copies a session. Attention badges must not become a notification rail.

## UX laws

- **Doherty Threshold** — "under one perceptual beat" is the stated goal.
  Anything above ~400ms breaks the illusion that Projects are places rather
  than loads.
- **Spatial memory / Law of Common Region** — stable icon, colour, and position
  are what make switching feel instant. A list that reorders itself defeats the
  mechanism it depends on.
- **Miller's Law** — attention badges aggregate rather than showing per-item
  counts, or the rail becomes a notification centre.
- **Von Restorff Effect** — `! decision required` must be the state that breaks
  the pattern. If every state is decorated, none of them signal.

## Open challenges

- **B4 — switcher form factor** (primary): sidebar list vs overlay grid vs
  command palette vs peek rail.
- **B2 — identity indicator**: how a cross-Profile switch announces itself
  during the switch.
- **B3 — command surface**: the quick-switch verbs live here.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Switch between durable Projects in under one perceptual beat, while
> making any identity change unmistakable — two goals that pull against each
> other, which is the design problem.
>
> **Layout.** Rendered in the winning shell. Show the switcher at rest, mid
> switch, and immediately after a cross-Profile switch.
>
> **Content.** 3, 8, and 20 Projects. All five attention icon states present.
> One Project bound to a different Profile than the active one. One dormant
> Project whose re-entry brief is warranted, and one whose is not.
>
> **Audience.** Someone who switches contexts 40 times a day and will abandon
> any control that adds a confirmation to the common case.
>
> **Variations.** One variation per **B4** option. For each, render the
> same-Profile switch (must be silent about identity) and the cross-Profile
> bound switch (must announce with undo) side by side, so the difference is
> visible.
>
> **Must hold.** Same-Profile switching has zero identity chrome. The dormant
> re-entry brief is conditional and never a mandatory dashboard. Badges
> aggregate. Background Runs continue across a switch.

## Contract links

- [state contract](state-contract.md)
- [13 — Project activation and Browser Context](13-project-activation-and-browser-context.md)
- [23 — Cross-Profile announcement and undo](23-cross-profile-announcement-and-undo.md)
- [Project switcher](../../product/01-workspace-switcher.md)
