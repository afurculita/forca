---
page: 21-route-conflict-prompt
section: routing
status: proposed
phase: 5
delivery-sequence: 2
---

# 21 — Route conflict prompt

## Purpose

The one surface where an unresolved destination may be chosen by asking. When
saved route rules disagree, a requested target is unavailable, or confidence is
too low to route safely, Dunton stops and offers named browsing spaces rather
than pretending that a Project or Profile alone is a destination.

The prompt separates deciding **once** from deciding **forever**. It is not a
Profile switcher: selecting a candidate opens or creates a Window bound to that
candidate's Context; it never mutates the current Window.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Tier-7 ambiguity, a policy conflict, a disagreement between saved rules, or no usable named destination during [20](20-routeplan-resolution.md). |
| Visible content | The link's origin; each candidate named space and backing Profile; why it is a candidate; availability; and exactly what would be remembered. It never exposes account/session state as routing evidence. |
| Allowed actions | **Open once in…**, **Always open this site in…**, **Open in Glance**, **Cancel**. |
| Identity and route | This is a permitted cross-Profile path because the person selects a named destination explicitly. A remembered choice creates a browser-local origin/path rule targeting that exact space with `user-created` provenance. |
| Preserved data | Nothing until the person chooses. A remembered choice writes a local route rule; it never writes Project, DPPS, Profile storage, or a binding in the portable Project. |
| Durable owner | Browser Core owns the prompt, decision, and resulting local rule. |
| Recovery / next state | `once → resolved RoutePlan → navigate`; `always → local rule created → navigate → inspectable in 24`; `Glance → Context-resolved temporary View`; `cancel → no state change`. |
| Focus / accessibility | Focus moves into the prompt. This is the exceptional modal identity/space decision that may trap focus. Every option is keyboard-reachable, its outcome is announced, and cancel returns focus to the invoking control. |

## Required states

- **Conflict between explicit sources** — each candidate is a named space,
  with the rule that produced it. Dunton does not rank them by guessing.
- **Same-Profile, different-space conflict** — each candidate names the same
  backing Profile and explains that they share that Profile's sessions,
  extensions, and storage. The choice is Window/work organization, not an
  isolation choice.
- **Cross-Profile candidate** — each candidate names its backing Profile and
  the rule/rationale that produced it. Account/session state is neither exposed
  nor used to resolve the route.
- **Unavailable candidate** — a temporarily unavailable space is marked as
  such and cannot be selected until its exact Profile returns. A deleted space
  is not offered; it is not silently replaced.
- **Low confidence** — no candidate is safe; Glance is the highlighted option
  only after the person chooses or confirms a Context.
- **Remember scope preview** — before saving, show the exact local rule:
  origin/path scope and target named space with backing Profile. A person must
  never discover the scope of a rule only after it fires.
- **Once chosen** — navigate, remember nothing, and do not re-prompt for this
  navigation.
- **Cancelled** — no navigation, no rule, no Glance, and no state change.

## Boundaries

The prompt never defaults to a cross-Profile option, never pre-selects
**Always**, and never appears for an explicit control that already names its
destination or for ordinary source-space inheritance. A prompt on every link
would make routing administratively heavy.

It never reads or surfaces cookies, sessions, or credentials as routing
evidence. It never creates a Profile, a Project browsing space, or a
cross-space live move.

## UX laws

- **Hick's Law** — four options is already the ceiling for a decision made
  mid-navigation. Do not add a fifth, and do not bury one in a menu.
- **Von Restorff Effect** — **Always** is consequential and must not be the
  visually easiest option. Prominence here should be inverse to irreversibility.
- **Miller's Law** — a person may need to hold origin, candidate spaces,
  backing Profiles, and rule rationale in mind. Chunk it or the decision
  becomes a guess.
- **Peak–End Rule** — this prompt is where trust in routing is won or lost,
  because it is the only time ordinary routing interrupts.

## Open challenges

- **B6 — conflict prompt ergonomics** (primary, safety-bound): centered modal
  vs omnibox-anchored sheet vs in-window card.
- **B5 — route rationale**: the prompt reuses the rationale vocabulary.
- **B2 — identity indicator**: candidate spaces and their backing Profiles
  must be legible in greyscale.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make a real destination decision decidable in seconds, with the
> once-versus-forever distinction impossible to confuse.
>
> **Layout.** Interruptive but proportionate. The person is mid-navigation;
> the decision must be readable without study.
>
> **Content.** Show a saved origin rule targeting `Client work — Contoso · Work
> Profile` and a conflicting requested target of `Research — Personal Profile`.
> Render a second conflict between two spaces on the **same** Work Profile and
> state that their Profile state is shared. Include the exact local rule preview
> created by **Always**.
>
> **Audience.** Someone with two accounts on one service who must not post from
> the wrong one, but who also needs to understand that two Project spaces on
> one Profile are not separate logins.
>
> **Variations.** One variation per **B6** option. Render both the
> cross-Profile and same-Profile cases, plus a low-confidence case where Glance
> is highlighted.
>
> **Must hold.** Never pre-select **Always**. Never default-focus a
> cross-Profile candidate. Never appear for explicit named-space selection or
> source-space inheritance. Cancel means no change. The remembered-scope
> preview is mandatory.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [24 — Saved route rules](24-saved-route-rules.md)
- [30 — Window Glance](30-window-glance.md)
- [Browser contexts and routing](../../product/09-browser-contexts-and-routing.md)
