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
beat by focusing or opening a named browsing space, never by mutating the
identity beneath the current Window. This is the Arc-like instant-workspace
behavior generalized to durable Projects — and the place where "instant" and
"never surprise me about identity" are hardest to hold at the same time.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Sidebar click, keyboard shortcut, command bar, or **Return to previous Project space**. |
| Visible content | Projects ordered by recency and favourites; stable icon, colour, and position for spatial memory; per-Project attention state; and the target named space with its backing Profile. A multi-space Project shows which space will open; a Project with none says so. |
| Allowed actions | Switch to a named space; return to the previous named space; choose another space in the same Project; create the first Project space after selecting a Profile; open Projects needing attention; focus/open a Project Thread; open Scratch; open Project Home. |
| Identity and route | A Project switch focuses or opens one eligible named Browser Context. A direct control labelled with the target space is silent, including across Profiles. A resolver-selected target which the person did not choose is announced with its rationale and undo. A switch never rebinds the current Window. |
| Preserved data | Project records are Runtime-owned. Recency, favourites, ordering, and previous-space memory are browser-local. |
| Durable owner | Runtime owns Project state; browser core owns named-space activation and Profile derivation. |
| Recovery / next state | `switch → focus/restore target-space Window`; `no eligible View → create one in that space → 13`; `no Project space → choose Profile → create named space`; `resolver-selected identity change → announce → undo available`; `missing Project → explain → choose another`. |
| Focus / accessibility | Fully keyboard-operable with visible focus and stable ordering. A labelled space control communicates the deliberate destination; any resolver-selected Profile change is announced separately. |

## Required states

- **Quiet** — the ordinary case: choose a labelled named space, focus or
  restore it, continue. No picker, prompt, or identity announcement.
- **Attention states** — icon states `○ quiet`, `◔ monitoring`, `● working`,
  `! decision required`, `✓ result ready`, aggregated rather than shown as
  noisy counts unless expanded. These are the only icon states: `blocked` is a
  concrete reason under `decision required`, and an unverifiable source
  visibly becomes `decision required — unverified since <time>` rather than
  remaining `working`, `monitoring`, or `result ready`.
- **Several spaces** — a Project with more than one space shows the
  last-active target or an explicit default. The person can choose another
  labelled space; the switcher never hides the choice behind a bare Project
  row. A previous-space keyboard command exposes its exact target in its
  accessible label or command preview before it takes the silent path.
- **First Project use** — a Project with no named space asks the person to
  select a Profile and creates its first space only after that choice. It never
  inherits the active Profile as an implicit Project-space association.
- **Same-Profile, different-space switch** — instant and silent because the
  person selected the labelled target, but it focuses or opens another Window;
  it does not add a different space's tabs to the current strip.
- **Cross-Profile, named-space switch** — a direct labelled choice is silent
  for the same reason. A resolver-selected route is announced with an undo;
  ambiguous routing asks before opening.
- **Dormant re-entry** — a brief appears only when inactivity exceeded a
  threshold, meaningful changes occurred, a Run needs attention, or the correct
  Working Set is uncertain. **It is never a mandatory dashboard.**
- **Thread re-entry** — a recent or pinned Thread can be part of the small
  restored Working Set, but provider history never expands into an automatic
  restore of every conversation.
- **Background Runs continue** — switching away does not pause or cancel a Run.

## Boundaries

Project switching is not Profile switching. The secondary
[Browsing spaces and Profile management](11-browsing-spaces-and-profile-management.md) surface
launches a space or manages a Profile; it cannot mutate the current Window's
Profile. A switch never creates a Profile or a saved space-binding rule as a
side effect, and never copies a session. A named space organizes Windows but
does not partition its backing Profile's cookies, sessions, history, passwords,
or extensions. Attention badges must not become a notification rail.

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

The canonical attention evidence and provenance rules are in
[product/04](../../product/04-reentry-brief-and-attention-inbox.md). The
switcher presents that derived state; it never promotes an agent claim into a
result or resolves a discrepancy itself.

## Open challenges

- **B4 — switcher form factor** (primary): sidebar list vs overlay grid vs
  command palette vs peek rail.
- **B2 — identity indicator**: how a resolver-selected cross-Profile route
  announces itself without making deliberate space selection noisy.
- **B3 — command surface**: the quick-switch verbs live here.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Switch between durable Projects in under one perceptual beat by
> choosing a visible named space, while making resolver-selected identity
> changes unmistakable — two goals that pull against each other, which is the
> design problem.
>
> **Layout.** Rendered in the winning shell. Show the switcher at rest, mid
> switch, and immediately after a resolver-selected cross-Profile route. The
> target Window, rather than the current Window's tab strip, receives the
> destination.
>
> **Content.** 3, 8, and 20 Projects. All five attention icon states present.
> One Project with two named spaces, one Project whose only space uses a
> different Profile, and one Project with no space yet. Include one dormant
> Project whose re-entry brief is warranted, and one whose is not.
>
> **Audience.** Someone who switches contexts 40 times a day and will abandon
> any control that adds a confirmation to the common case.
>
> **Variations.** One variation per **B4** option. For each, render a direct
> labelled cross-Profile space selection (silent) and a resolver-selected
> cross-Profile route (announced with undo) side by side, so the difference is
> visible.
>
> **Must hold.** A direct labelled space selection has zero identity-announcement
> chrome, regardless of backing Profile. The dormant re-entry brief is
> conditional and never a mandatory dashboard. A Project's first browser use
> chooses a Profile before creating a space. Badges aggregate. Background Runs
> continue across a switch.

## Contract links

- [state contract](state-contract.md)
- [13 — Project activation and named browsing spaces](13-project-activation-and-browser-context.md)
- [11 — Browsing spaces and Profile management](11-browsing-spaces-and-profile-management.md)
- [23 — Cross-Profile announcement and undo](23-cross-profile-announcement-and-undo.md)
- [Project switcher](../../product/01-workspace-switcher.md)
