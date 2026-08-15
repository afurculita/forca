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
Duplicate URLs foreground the existing window instead of multiplying accidental
windows, and early releases may cap concurrent Glances with a clear overflow
behavior ([Glance charter](../../features/glance/README.md) § In scope).

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | An incoming external link matches an open Window Glance, or opening a new Glance would exceed the concurrent cap. |
| Visible content | On duplicate: the existing window, foregrounded, with a clear signal that this is the same page rather than a new one. On overflow: what the cap is and what happened to the oldest Glance. |
| Allowed actions | Use the foregrounded window; force a genuinely new Glance; promote or close one to make room; adjust or disable the cap. |
| Identity and route | Duplicate matching is per Profile. The same URL in two Profiles is **not** a duplicate — they are different sessions and must never be merged. |
| Preserved data | Nothing durable. Foregrounding preserves the existing window's live state exactly. |
| Durable owner | Browser core owns Glance window inventory and the cap. |
| Recovery / next state | `duplicate → foreground existing`; `overflow → evict oldest untouched → open new`; `all in progress → ask rather than evict`; `cap disabled → no eviction`. |
| Focus / accessibility | Foregrounding is announced, because reusing a window looks identical to a failed open otherwise. Eviction is announced with what was evicted and how to recover it. |

## Required states

- **Duplicate within a Profile** — foreground the existing window; do not
  reload it, and do not lose its scroll or input.
- **Same URL, different Profile** — a separate Glance; these are different
  identities and different sessions.
- **Under the cap** — ordinary open, no messaging.
- **Overflow, safe eviction** — the oldest **untouched** Glance is closed and
  archived ([34](34-glance-archive.md)), and the person is told.
- **Overflow, nothing safe to evict** — every open Glance has in-progress state
  ([33](33-glance-close-safeguards.md)); ask rather than discard.
- **Cap reached repeatedly** — surface the cap setting rather than repeating
  the same eviction message.
- **Cap disabled** — permitted; the person owns the consequence.

## Boundaries

Deduplication compares URL and Profile only. It never inspects page content,
never treats similar-but-different URLs as identical, and never merges two
Glances' state. Eviction never touches a normal View, a split pane, or a
promoted page — only Glances are capped.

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
> **Content.** Four cases: a duplicate URL foregrounding an existing window
> (with the signal that makes it legible as reuse rather than failure); the same
> URL open in two **different Profiles**, correctly not treated as duplicates;
> an overflow evicting the oldest untouched Glance; and an overflow where every
> open Glance has in-progress state, so Dunton must ask instead of evict.
>
> **Audience.** Someone who just pasted the same link three times because
> nothing appeared to happen.
>
> **Variations.** Three signals for reuse-not-new — a motion cue on the
> existing window; a transient marker in its chrome; a change in the source
> application's feedback. Judge by "would I click again?"
>
> **Must hold.** Deduplication compares URL and Profile only, never content.
> Same URL in two Profiles is never a duplicate. Eviction touches only Glances,
> never a normal View, split pane, or promoted page. Eviction is announced with
> what was evicted and how to recover it.

## Contract links

- [state contract](state-contract.md)
- [30 — Window Glance](30-window-glance.md)
- [33 — Glance close safeguards](33-glance-close-safeguards.md)
- [34 — Glance Archive](34-glance-archive.md)
