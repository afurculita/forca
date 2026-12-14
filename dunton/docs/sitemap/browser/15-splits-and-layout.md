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
View state: convenient, device-local, and never canonical work. A split belongs
to one identity-stable Window and therefore one named browsing space.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | `disposition: "split"` from a Project UI command, a same-space Glance promotion, a keyboard shortcut, or a drag within the tab strip. |
| Visible content | The split arrangement, each pane's origin, and the Window's one named space with its backing Profile. |
| Allowed actions | Split; resize; swap; collapse; promote a pane to a full View; close a pane; open a fresh View in another space as a separate Window. |
| Identity and route | A split inherits its Window's exact Browser Context. Each new pane resolves within that named space. A target in another space opens a separate Window; it cannot become a mixed-identity pane. |
| Preserved data | Layout, ratios, and pane order are View state and browser-local. Splitting writes nothing to a Project. |
| Durable owner | Browser core owns the split controller and pane lifecycle. |
| Recovery / next state | Closing a pane returns to a single View without losing the surviving pane's state. A crashed pane restores into the same Window Context or asks; it never joins another space's Window. |
| Focus / accessibility | Pane focus order is explicit and keyboard-traversable; the focused pane is visually and programmatically identifiable; resizing is keyboard-operable, not pointer-only. |

## Required states

- **Single View** — the default; splits are opt-in.
- **Split created** — from a command, shortcut, drag, or same-space Glance
  promotion. Every pane uses the Window's Context.
- **Cross-space comparison** — opens two separate identity-stable Windows,
  each labelled with its own space and backing Profile. A shared frame or tab
  strip is never used for the comparison.
- **Pane promoted** — one pane becomes a full View in the same space,
  preserving its live page state where the host can
  ([32](32-glance-promotion.md) governs the state-preservation rule). Selecting
  another space creates a fresh copy there instead.
- **Pane closed** — the survivor keeps its scroll, history, and input.
- **Narrow / reflow** — below the minimum usable pane width, the split degrades
  to a single View with a visible, reversible control rather than rendering two
  unusable panes.
- **Restored after restart** — layout may be restored only when every pane can
  return to the same Window Context. An unavailable Context freezes, closes, or
  asks for recovery; it never creates a mixed-space layout.

## Boundaries

A split is not a Project, a Working Set, or a durable View record. Layout is
never portable Project state and never enters DPPS. A named space organizes
Views but does not partition its backing Profile's storage: same-Profile spaces
still share cookies, sessions, history, extensions, and permissions. Splitting
never mixes spaces, Profiles, or Browser Contexts in one Window, nor lets one
pane read the other.

## UX laws

- **Law of Proximity / Common Region** — two panes in one frame read as one
  thing. The Window–Context invariant makes that reading true: the panes share
  one named space and backing Profile. Cross-space work needs separate Windows.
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

> **Goal.** Native side-by-side work inside one named space that stays honest
> about identity, and degrades gracefully when there is not enough room for it.
>
> **Layout.** Two- and three-pane arrangements at a realistic window size, then
> the same content at the narrowest supported width where the split must
> collapse.
>
> **Content.** A same-space split (the common case), two separate Windows for a
> cross-space comparison, a source/Lens split, and a pane mid-promotion. Show
> two spaces under one Profile sharing storage without implying that they may
> share a split.
>
> **Audience.** Someone comparing two documents, or a document and its source,
> who currently does this with two windows and manual alignment.
>
> **Variations.** One variation per **B11** option. For each, show how a split
> is created, resized, and collapsed — including the keyboard path, which is not
> optional.
>
> **Must hold.** A shared window frame always carries one Browser Context and
> named space. Layout is View state and never enters DPPS. Below minimum pane
> width, degrade to a single View with a visible, reversible control rather than
> two unusable panes. Cross-space comparison uses two Windows, never a mixed
> split.

## Contract links

- [state contract](state-contract.md)
- [14 — Working Set restore](14-working-set-restore.md)
- [32 — Glance promotion](32-glance-promotion.md)
- [13 — Project activation and named browsing spaces](13-project-activation-and-browser-context.md)
- [Shared platform: extension and browser](../../architecture/02-extension-browser-shared-platform.md)
