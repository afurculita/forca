---
page: 15-splits-and-layout
section: project-and-profile-context
status: proposed
phase: 5
delivery-sequence: 1
---

# 15 — Splits and layout

## Purpose

Native split and layout control — the capability the extension can only
approximate by opening a separate window
([architecture/02](../../architecture/02-extension-browser-shared-platform.md):
`split-right` "may request user action or open a separate window"). Splits are
View state: convenient, device-local, and never canonical work.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | `disposition: "split"` from a Project UI command, a Glance promotion to split, a keyboard shortcut, or a drag within the tab strip. |
| Visible content | The split arrangement, each pane's origin, and — where panes differ — each pane's Project and Profile. |
| Allowed actions | Split; resize; swap; collapse; promote a pane to a full View; close a pane. |
| Identity and route | Each pane resolves its own RoutePlan. Two panes may legitimately run under different Profiles; when they do, **each pane shows its own identity**, because a shared window frame must not imply a shared identity. |
| Preserved data | Layout, ratios, and pane order are View state and browser-local. Splitting writes nothing to a Project. |
| Durable owner | Browser core owns the split controller and pane lifecycle. |
| Recovery / next state | Closing a pane returns to a single View without losing the surviving pane's state. A crashed pane restores independently. |
| Focus / accessibility | Pane focus order is explicit and keyboard-traversable; the focused pane is visually and programmatically identifiable; resizing is keyboard-operable, not pointer-only. |

## Required states

- **Single View** — the default; splits are opt-in.
- **Split created** — from a command, shortcut, drag, or Glance promotion.
- **Mixed-Profile split** — permitted, but each pane labels its identity
  unambiguously. This is the highest-risk layout state in the folder.
- **Pane promoted** — one pane becomes a full View, preserving its live page
  state where the host can ([32](32-glance-promotion.md) governs the
  state-preservation rule).
- **Pane closed** — the survivor keeps its scroll, history, and input.
- **Narrow / reflow** — below the minimum usable pane width, the split degrades
  to a single View with a visible, reversible control rather than rendering two
  unusable panes.
- **Restored after restart** — layout may be restored, but each pane returns to
  its own Profile and Browser Context.

## Boundaries

A split is not a Project, a Working Set, or a durable View record. Layout is
never portable Project state and never enters DPPS. Splitting never merges two
panes' Profiles, shares storage between them, or lets one pane read the other.

## UX laws

- **Law of Proximity / Common Region** — two panes in one frame read as one
  thing. That is exactly the wrong reading when they run under different
  Profiles, so mixed-identity splits need a deliberate counter-signal.
- **Fitts's Law** — resize handles and pane controls are small targets by
  nature. Give them real hit areas and full keyboard equivalents.
- **Aesthetic–Usability Effect** — splits are the most visually expressive
  surface the browser has. This is where the product looks like itself.

## Open challenges

- **B11 — split and layout controls** (primary): drag-to-split vs
  command/keyboard vs layout picker.
- **B1 — shell geometry**: the split controller lives in whichever shell won.
- **B12 — lens register**: a split source/Lens View is the browser's key
  advantage over the extension.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Native side-by-side work that stays honest about identity, and
> degrades gracefully when there is not enough room for it.
>
> **Layout.** Two- and three-pane arrangements at a realistic window size, then
> the same content at the narrowest supported width where the split must
> collapse.
>
> **Content.** A same-Profile split (the common case), a **mixed-Profile
> split** with each pane labelling its own identity, a source/Lens split, and a
> pane mid-promotion.
>
> **Audience.** Someone comparing two documents, or a document and its source,
> who currently does this with two windows and manual alignment.
>
> **Variations.** One variation per **B11** option. For each, show how a split
> is created, resized, and collapsed — including the keyboard path, which is not
> optional.
>
> **Must hold.** A shared window frame never implies a shared identity. Layout
> is View state and never enters DPPS. Below minimum pane width, degrade to a
> single View with a visible, reversible control rather than two unusable panes.

## Contract links

- [state contract](state-contract.md)
- [14 — Working Set restore](14-working-set-restore.md)
- [32 — Glance promotion](32-glance-promotion.md)
- [Shared platform: extension and browser](../../architecture/02-extension-browser-shared-platform.md)
