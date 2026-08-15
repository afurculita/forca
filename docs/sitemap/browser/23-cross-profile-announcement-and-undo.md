---
page: 23-cross-profile-announcement-and-undo
section: routing
status: proposed
phase: 5
delivery-sequence: 2
---

# 23 — Cross-Profile announcement and undo

## Purpose

Every automatic cross-Profile route gets an activity entry, a visible rationale,
and an undo for the current navigation
([product/09](../../product/09-browser-contexts-and-routing.md) § Browser-only
requirements). This page defines that announcement. It is the safety valve that
makes non-modal cross-Profile routing acceptable at all: a saved binding buys
you *silence from the prompt*, not *silence about the change*.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A navigation resolves to a Profile other than the one active in the source context, authorized by an explicit user-created binding or rule (tiers 1–3). |
| Visible content | The old and new Profile by name and icon; the target Project; the rule or binding that authorized the change; and an undo. |
| Allowed actions | Continue implicitly; undo this navigation; open the authorizing rule; pause or delete that rule. |
| Identity and route | Only tiers 1–3 reach this state. An inferred route (4–6) can never produce a cross-Profile change, so it can never produce this announcement. |
| Preserved data | An activity entry is written to browser-local history of route decisions. No Project or DPPS write occurs. |
| Durable owner | Browser core owns the announcement, the activity entry, and the undo. |
| Recovery / next state | `announced → dismissed → continue`; `announced → undo → return to source Profile and context`; `announced → open rule → 24`. |
| Focus / accessibility | The announcement does not steal focus — it must not interrupt typing or navigation. It is reachable by keyboard, announced once to assistive technology, and remains actionable long enough to be used. |

## Required states

- **Announced** — visible immediately on the identity change, naming both
  Profiles.
- **Undo available** — scoped to the current navigation. Undo returns to the
  source Profile and context; it does not delete the rule.
- **Undo used** — the navigation is reversed and the person is told what
  happened to the rule (nothing, unless they choose otherwise).
- **Rule paused or deleted from here** — the direct route into
  [24](24-saved-route-rules.md), so a wrong route is correctable at the moment
  it is noticed rather than later in settings.
- **Repeated crossings** — several announcements in quick succession aggregate
  rather than stacking into a wall of banners.
- **Expired** — the announcement times out; the activity entry persists and
  remains the durable record.

## Boundaries

This page never asks a question — asking is [21](21-route-conflict-prompt.md).
An announcement is not consent and cannot substitute for it: if the route
required a decision, it should not have reached this page. Undo affects the
current navigation only; it never migrates sessions, moves data between
Profiles, or logs a person out.

## UX laws

- **Von Restorff Effect** — an identity change is the event that must break the
  visual pattern. If it looks like every other transient notice, it will be
  ignored exactly when it matters.
- **Doherty Threshold / attention** — the announcement must not steal focus or
  interrupt typing, yet must remain actionable long enough to be used. That
  tension is the design problem.
- **Peak–End Rule** — a wrong route caught and undone in one action is a
  trust-building moment; the same route discovered later is a betrayal.

## Open challenges

- **B5 — route rationale presentation** (primary): the announcement is the
  loudest member of the rationale family.
- **B2 — identity indicator**: old and new Profile must both be legible,
  including in greyscale.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Tell a person their identity just changed, why, and how to undo it —
> without asking them anything, because a binding already authorized it.
>
> **Layout.** Non-focus-stealing, in-chrome. It must be visually distinct from
> the conflict prompt ([21](21-route-conflict-prompt.md)): **this one is not a
> question**, and the two must never be confused.
>
> **Content.** Old and new Profile by name and icon; the target Project; the
> binding or rule that authorized the crossing; an undo; and a route into the
> rule so it can be paused or deleted on the spot. Also render three crossings
> in quick succession, aggregated rather than stacked.
>
> **Audience.** Someone who set up a binding weeks ago and has forgotten it
> exists.
>
> **Variations.** One variation per **B5** option, plus one deliberate outlier:
> a window-frame treatment where the frame itself signals the change. Show each
> at the moment of change and after the undo.
>
> **Must hold.** This never asks a question — asking is 21. It never steals
> focus. Undo is scoped to the current navigation and never deletes the rule
> implicitly. The activity entry persists after the announcement expires.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [24 — Saved route rules](24-saved-route-rules.md)
- [40 — Profile Binding manager](40-profile-binding-manager.md)
