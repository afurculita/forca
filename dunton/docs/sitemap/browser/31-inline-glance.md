---
page: 31-inline-glance
section: glance
status: proposed
phase: 5
delivery-sequence: 2
---

# 31 — Inline Glance

## Purpose

Open a live link destination over the current View without replacing it, for a
deliberate in-context check. Inline Glance ships **second**, after Window
Glance, and shares its lifecycle: dismiss, promote, or compare in a split.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Holding the pointer down on a link (a force click on a trackpad), or **Open in a Glance** from the link's right-click menu, inside an existing normal View. No modifier key: every one already has a meaning in browsers (founder, 2026-11-04). The first Glance explains how it opened and offers to turn it off. |
| Visible content | The live Glance page over the source View, with the source visibly present behind it; the target origin; and the inherited named browsing space with its backing Profile label. |
| Allowed actions | Read; dismiss; promote to a normal View; open in a split beside the source; navigate within the Glance. |
| Identity and route | Always inherits the source View's exact `contextId`. An Inline Glance has no separate identity-routing decision: an explicit rule for another named space opens a Window Glance or normal destination Window instead, never an Inline Glance. |
| Preserved data | Nothing durable. The source View's own state — scroll, input, media — is untouched by the Glance opening over it. |
| Durable owner | Browser core owns the overlay View and its lifecycle. |
| Recovery / next state | `glance → dismiss → source View unchanged and focused`; `glance → promote → 32`; `glance → split → 15`. |
| Focus / accessibility | Focus enters the Glance; Escape dismisses it when nothing is in progress; focus returns precisely to the link that opened it. The source View must remain perceivable, not merely present in the DOM. |

## Required states

- **Glance open** — the source View is visibly retained; the person never
  loses their place.
- **Inherited identity** — the Glance runs under the source's exact named
  space and backing Profile; no announcement is needed because neither the
  source Window nor its context changed.
- **Another space requested** — an explicit rule or person selection for a
  different named space cannot be rendered inline. Browser Core opens a Window
  Glance or ordinary destination Window bound to that target instead.
- **Dismissed** — the source View returns focused and unchanged.
- **Promoted / split** — hands off to [32](32-glance-promotion.md) or
  [15](15-splits-and-layout.md).
- **Interactive Glance** — typed input, a download, a permission request, or
  active media triggers the close safeguards
  ([33](33-glance-close-safeguards.md)).
- **Opt-in automatic Glance** — in an approved Anchor context, Dunton *may
  later* offer automatic opening in Glance for outbound links. It is opt-in, never a
  default, and out of scope for the first release.

## Boundaries

An Inline Glance is not a reader, a Lens, a summarizer, or a tab. It performs
no capture, classification, or model call. It is a View in the source Window,
so it cannot cross that Window's immutable Browser Context or suggest that two
spaces on the same Profile are isolated. It never receives a stronger principal
or looser target validation than an ordinary navigation — the Zen Browser
Glance security advisory referenced in the charter is precisely a warning about
that class of mistake. Dunton for Chrome cannot claim this behavior natively.

## UX laws

- **Law of Continuity / sense of place** — the person must never lose where
  they were. The source View staying *perceivable* is the entire mechanism.
- **Doherty Threshold** — a Glance that takes longer to appear than a new tab
  takes to load has no reason to exist.
- **Fitts's Law** — dismissal must be effortless: Escape, click-away, and a real
  target, all three.

## Open challenges

- **B8 — inline glance presentation** (primary): overlay card over a dimmed
  source vs slide-in beside vs expand-from-link.
- **B9 — promotion affordance**: the split path from a Glance.
- **B11 — split controls**: "compare in split" originates here.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Check a link without leaving the page you are reading, and without
> the check becoming a commitment.
>
> **Layout.** The source View must remain visibly present and recognizable —
> not merely rendered underneath. Show the transition, not just the end state.
>
> **Content.** A long article with a citation link opened in Glance
> mid-paragraph. Show the Glance open, the source still readable, and the three exits: dismiss,
> promote, split.
>
> **Audience.** A reader following citations who loses their place every time a
> link opens a new tab.
>
> **Variations.** One variation per **B8** option. For each, render the moment
> of opening (the transition matters more here than in any other page) and the
> moment of dismissal returning focus to the originating link.
>
> **Must hold.** Inherits the source's exact named space and backing Profile,
> so identity can never change within the Window. A rule for another space
> opens separately rather than overriding inheritance. Escape dismisses; focus
> returns exactly to the link. No capture, no classification, no model call.
> Never a stronger principal than an ordinary navigation.

## Contract links

- [state contract](state-contract.md)
- [30 — Window Glance](30-window-glance.md)
- [32 — Glance promotion](32-glance-promotion.md)
- [Glance charter](../../features/glance/README.md)
