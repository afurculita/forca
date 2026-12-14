---
page: 35-glance-duplicates-and-overflow
section: glance
status: proposed
phase: 5
delivery-sequence: 2
---

# 35 — Glance duplicates and overflow

## Purpose

Keep the Glance mechanism from becoming the clutter it exists to prevent.
Duplicate URLs foreground the existing Window **only in the same named browsing
space** instead of multiplying accidental windows, and early releases may cap
concurrent Glances per space with a clear overflow behavior
([Glance charter](../../features/glance/README.md) § In scope).

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | An incoming external link resolves to the same target `contextId` as an open Window Glance with the same canonical URL, or opening a new Glance would exceed that space's concurrent cap. |
| Visible content | On duplicate: the existing window, foregrounded, with a clear signal that this is the same page in the same named space rather than a new one. On overflow: what the per-space cap is and what happened to the oldest Glance. |
| Allowed actions | Use the foregrounded window; force a genuinely new Glance; promote or close one to make room; adjust or disable the cap. |
| Identity and route | Duplicate matching is `(canonical URL, target contextId)`. The same URL in two spaces is **not** a duplicate, even when those spaces share a Profile and therefore share session state; foregrounding the other Window would violate spatial identity. |
| Preserved data | Nothing durable. Foregrounding preserves the existing window's live state exactly. |
| Durable owner | Browser core owns Glance window inventory and the cap. |
| Recovery / next state | `duplicate → foreground existing`; `overflow → evict oldest untouched → open new`; `all in progress → ask rather than evict`; `cap disabled → no eviction`. |
| Focus / accessibility | Foregrounding is announced, because reusing a window looks identical to a failed open otherwise. Eviction is announced with what was evicted and how to recover it. |

## Required states

- **Duplicate within one space** — foreground the existing Window; do not
  reload it, and do not lose its scroll or input.
- **Same URL, another space** — a separate Glance, whether its backing Profile
  is the same or different. Windows remain identity-stable rather than becoming
  a mixed-space tab strip.
- **Under the cap** — ordinary open, no messaging.
- **Overflow, safe eviction** — the oldest **untouched** Glance is closed and
  archived ([34](34-glance-archive.md)), and the person is told.
- **Overflow, nothing safe to evict** — every open Glance has in-progress state
  ([33](33-glance-close-safeguards.md)); ask rather than discard.
- **Cap reached repeatedly** — surface the cap setting rather than repeating
  the same eviction message.
- **Cap disabled** — permitted; the person owns the consequence.

## Boundaries

Deduplication compares canonical URL and target Browser Context only. It never
inspects page content, never treats similar-but-different URLs as identical,
and never merges two Glances' state. A space does not create a storage boundary:
same-Profile spaces share Profile state even though their Glances are not
duplicates. Eviction never touches a normal View, a split pane, or a promoted
page — only Glances in the affected space are capped.

## UX laws

- **Law of Feedback** — foregrounding an existing window looks identical to a
  failed open. Without an explicit signal, the person clicks again.
- **Miller's Law** — the concurrent cap exists because a person cannot track
  many temporary windows. The cap is a UX decision, not a resource limit.
- **Jakob's Law** — "it opened the one you already had" is familiar from
  application docks and should behave the same way here.

## Open challenges

- **B7 — window glance geometry**: how several concurrent Glances arrange
  themselves depends entirely on the winning geometry.
- **B13 — settings density**: the cap is a preference and needs a home.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Keep the mechanism that prevents tab clutter from becoming window
> clutter itself.
>
> **Layout.** Show multiple concurrent Glances in the winning **B7** geometry —
> the arrangement problem is invisible until there are four of them.
>
> **Content.** Four cases: a duplicate URL foregrounding an existing Window in
> the same named space (with the signal that makes it legible as reuse rather
> than failure); the same URL open in two **different spaces**, including two
> that share one Profile, correctly not treated as duplicates; an overflow
> evicting the oldest untouched Glance; and an overflow where every open Glance
> has in-progress state, so Dunton must ask instead of evict.
>
> **Audience.** Someone who just pasted the same link three times because
> nothing appeared to happen.
>
> **Variations.** Three signals for reuse-not-new — a motion cue on the
> existing window; a transient marker in its chrome; a change in the source
> application's feedback. Judge by "would I click again?"
>
> **Must hold.** Deduplication compares canonical URL and target context only,
> never content. Same URL in two spaces is never a duplicate. Eviction touches
> only Glances in the affected space, never a normal View, split pane, or
> promoted page. Eviction is announced with what was evicted and how to recover
> it.

## Contract links

- [state contract](state-contract.md)
- [30 — Window Glance](30-window-glance.md)
- [33 — Glance close safeguards](33-glance-close-safeguards.md)
- [34 — Glance Archive](34-glance-archive.md)
