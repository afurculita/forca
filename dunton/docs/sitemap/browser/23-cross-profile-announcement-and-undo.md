---
page: 23-cross-profile-announcement-and-undo
section: routing
status: proposed
phase: 5
delivery-sequence: 2
---

# 23 — Resolved-route announcement and undo

## Purpose

Explain a named-space destination that the resolver chose on the person's
behalf, and make the current navigation recoverable. This is not an ambient
“Profile changed” banner: a deliberate control labelled `Open in Client work —
Contoso · Work Profile` is silent because it already said where it would open.

The announcement is for the other case: an inbound link, OS/protocol handoff,
saved rule, or equivalent resolver decision selects a destination that the
person did not name in the immediate action. It may be a cross-Profile route
or a different space on the same Profile; the latter is organization, not a
new isolation boundary.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A resolver-selected route chooses a named destination space not explicitly named by the invoking control: usually a saved rule or external handoff (tiers 2–3 or General fallback under 22). |
| Visible content | The source space when one exists; destination named space; each backing Profile in text; the rule or fallback rationale; and an undo. For an external source, say “Opened in…” rather than inventing an old Profile. |
| Allowed actions | Continue implicitly; undo this navigation; open the authorizing rule; pause or delete that rule; choose a different destination once. |
| Identity and route | An explicit named-space selection is silent even when it selects another Profile. An inferred source-space route is silent because the source already determined it. A resolver-selected identity-relevant choice is announced; the Profile is derived from the named destination, never separately switched. |
| Preserved data | Browser Core may keep a minimal local route-decision record for the undo/rationale surface. It is not browser history, Project activity, DPPS, model context, or a cross-Profile history aggregate; it holds no page content, credentials, or browser storage. |
| Durable owner | Browser Core owns the announcement, any local route-decision record, and undo. |
| Recovery / next state | `announced → dismissed → continue`; `announced → undo → focus/return to source space or source application`; `announced → open rule → 24`. Undo never reparents the destination View into another Window. |
| Focus / accessibility | The announcement does not steal focus or interrupt typing. It is keyboard-reachable, announced once to assistive technology, and remains actionable long enough to use. |

## Required states

- **Announced, cross-Profile** — names source and destination spaces with both
  backing Profiles, the rule/fallback rationale, and undo.
- **Announced, same Profile** — names the two spaces and their shared backing
  Profile. It does not imply separate sessions, extensions, or storage.
- **Announced, General fallback** — an unruled external handoff names
  `General · <Profile>` and explains that no Project was inferred. The
  first-use onboarding cue belongs to [22](22-external-link-handoff.md).
- **Undo available** — scoped to the current navigation. It returns focus to
  the source space/Window or source application and does not delete the rule.
- **Undo used** — the person is told what happened to the rule: nothing unless
  they separately pause or delete it.
- **Rule paused or deleted from here** — direct route to
  [24](24-saved-route-rules.md), so a wrong route is correctable where noticed.
- **Repeated matching routes** — aggregate only repeated announcements with
  the same source/destination meaning; never reduce a distinct destination to
  an anonymous count.
- **Expired** — the announcement times out. Any local route-decision record
  remains Browser-Core-only and is deleted with a permanently deleted related
  Profile; it is not an activity-history feature.

## Boundaries

This page never asks a question — asking is [21](21-route-conflict-prompt.md).
An announcement is not consent and cannot substitute for it. If navigation
needs a choice, it must not reach this page.

It never announces a deliberate exact target merely because its backing
Profile differs. It never migrates sessions, moves data between Profiles,
changes a Window's Context, or logs a person out. Undo affects the current
navigation only.

## UX laws

- **Von Restorff Effect** — an unchosen destination is the event that must
  break the visual pattern. If it looks like ordinary chrome, it will be
  ignored when it matters.
- **Doherty Threshold / attention** — it must not steal focus or interrupt
  typing, yet must remain actionable. That tension is the design problem.
- **Peak–End Rule** — a wrong route caught and undone in one action builds
  trust; the same route discovered later is a betrayal.

## Open challenges

- **B5 — route rationale presentation** (primary): this is the loudest member
  of the rationale family.
- **B2 — identity indicator**: source/destination space labels and backing
  Profiles must be legible, including in greyscale.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Tell a person that the resolver selected a browsing space, why,
> and how to undo it — without asking them anything, because a rule or fallback
> already resolved the route.
>
> **Layout.** Non-focus-stealing, in browser chrome. It must look distinct from
> the conflict prompt ([21](21-route-conflict-prompt.md)): this is not a
> question.
>
> **Content.** Render: a saved rule crossing from `General · Personal Profile`
> to `Client work — Contoso · Work Profile`; a rule changing spaces on the
> same Work Profile and explicitly stating shared Profile state; and an unruled
> external link into `General · Personal Profile`. Show rule rationale, undo,
> and the route into rule management.
>
> **Audience.** Someone who set up a rule weeks ago and has forgotten it.
>
> **Variations.** One variation per **B5** option, plus a Window-frame
> treatment. Show each at the moment of routing and after undo.
>
> **Must hold.** This never asks a question or steals focus. An exact named
> destination selected by the person is silent. Undo is scoped to the current
> navigation and never deletes a rule or changes a Window's Context.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [21 — Route conflict prompt](21-route-conflict-prompt.md)
- [22 — External link handoff](22-external-link-handoff.md)
- [24 — Saved route rules](24-saved-route-rules.md)
- [40 — Browsing-space binding manager](40-profile-binding-manager.md)
