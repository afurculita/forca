---
page: 20-routeplan-resolution
section: routing
status: proposed
phase: 5
delivery-sequence: 2
---

# 20 — RoutePlan resolution

## Purpose

Resolve every navigation, **before it happens**, into a visible route target.
This is the browser's defining capability and the one the extension structurally
cannot have: Chrome owns navigation, so Dunton for Chrome can only suggest or
act after the fact ([product/09](../../product/09-browser-contexts-and-routing.md)
§ Why this is a browser feature).

```text
RoutePlan = Project + Profile Binding + Browser Context + placement + rationale
```

## Resolution order

Resolved top-down; the first matching tier wins. Tier is part of the state, not
an implementation detail — the rationale shown to the person names it.

| Tier | Signal | Behavior | May change Profile? |
| --- | --- | --- | --- |
| 1 | Explicit user selection or Run target | Open exactly there. | Yes |
| 2 | Saved Project/Profile or identity rule | Use the named target and show the route. | Yes — user-created only |
| 3 | Saved domain/path rule | Use its Project and compatible Profile Binding. | Yes — user-created only |
| 4 | Link-origin inheritance | Keep the source tab's Project and Profile. | No |
| 5 | Active View fallback | Use the active Project and current Profile. | No |
| 6 | Semantic Project classifier | Offer a suggestion only. | **Never** |
| 7 | Ambiguity or policy conflict | Ask, or open in Glance/Scratch. | Only by asking |

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Any navigation Dunton Browser controls: click, pop-up, protocol link, OS-open event, Run target, session restore, or a provider-backed Thread continuation. |
| Visible content | For a non-default route: the target Project, Profile, placement, and the rationale naming the tier that decided it. For an ordinary tier-4 or tier-5 route: nothing — silence is the correct UI. |
| Allowed actions | Accept implicitly by proceeding; open once elsewhere; open in Glance; cancel; inspect or edit the rule that decided it. |
| Identity and route | Tiers 4, 5, and 6 may never change Profile. Only an explicit selection, a Run target, or a user-created saved rule may cross identities, and every crossing is announced with an undo. |
| Preserved data | The RoutePlan is browser-host state, not portable Project state. Resolution writes nothing to a Project. |
| Durable owner | Browser core resolves and enforces the plan; the Runtime independently validates Project policy for any Project-affecting consequence. `authority` is `both`. |
| Recovery / next state | `resolving → resolved → navigate`; `conflict → 21`; `low confidence → Glance or Scratch`; `resolution failed → open in the current Profile in a Glance, never in an arbitrary one`. |
| Focus / accessibility | Resolution must not block the person perceptibly. When a decision is required, focus moves into it and returns to the invoking control afterwards. |

## Required states

- **Resolving** — brief and non-blocking; the chrome shows a decision in
  flight rather than appearing frozen.
- **Resolved, default** — tier 4 or 5. No banner, no explanation, no friction.
  Most navigations must land here or the product feels administrative.
- **Resolved, explained** — tiers 1–3. The route is shown with its rationale
  and an undo.
- **Suggested** — tier 6. A proposal the person may accept; it never applies
  itself and never touches Profile.
- **Conflict** — a saved rule and a Project binding disagree. This is a
  conflict, **not a tie-breaker**; it prompts ([21](21-route-conflict-prompt.md)).
- **Deferred to Glance/Scratch** — tier 7 fallback when the destination cannot
  be inferred safely.
- **Run target** — tier 1 from a Run; opens into a disposable or restricted
  Browser Context, never a human Profile without a lease.
- **Provider Thread continuation** — an explicit Thread may need a provider
  web route. It resolves like any other navigation; the provider Binding does
  not select or inspect a Profile, and unsupported continuation remains a
  reference-only Thread rather than a routing error.

## Boundaries

The classifier is advisory forever: no amount of confidence promotes tier 6
above tier 4. Resolution never creates a Profile, never creates a binding
without acceptance, and never reads cookies or storage to decide — a known
session for an origin may be *reported* to help a person choose
([21](21-route-conflict-prompt.md)) but never silently *used* as a routing
signal.

## UX laws

- **Doherty Threshold** — resolution sits directly in the navigation path. If
  it is perceptible, the browser feels slow, and no amount of explanatory
  elegance compensates.
- **Jakob's Law** — a click should still just open a page. The routing model
  earns its keep by being invisible in the common case.
- **Occam's Razor / progressive disclosure** — the rationale exists for the
  moment someone asks "why did that open there?", not for every navigation.

## Open challenges

- **B5 — route rationale presentation** (primary): transient annotation vs
  persistent route chip vs tab-level annotation.
- **B2 — identity indicator**: the rationale must name Profile when identity
  is involved.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Resolve every navigation before it happens and explain the result
> **only when the result is surprising** — which is the minority of the time.
>
> **Layout.** In-chrome. Design the silent case first and render it as a
> deliberate screen: a normal navigation with **no** routing UI whatsoever.
> That screen is the deliverable, not the throwaway.
>
> **Content.** Render one navigation per tier: tier 1 explicit selection, tier 2
> saved identity rule, tier 3 saved domain rule, tier 4 link-origin inheritance
> (silent), tier 5 active View fallback (silent), tier 6 classifier suggestion
> (a proposal that applies nothing), tier 7 ambiguity deferring to Glance.
>
> **Audience.** Someone who has never thought about link routing and should not
> have to start now.
>
> **Variations.** One variation per **B5** option. For each, render the tier-5
> silent case *and* the tier-2 explained case, so the contrast between them is
> the thing being judged.
>
> **Must hold.** Tiers 4–6 can never change Profile. Tier 6 is a proposal
> forever — no confidence threshold promotes it. Resolution never reads cookies
> to decide. **A variant that decorates every navigation has failed regardless
> of how it looks.**

## Contract links

- [state contract](state-contract.md)
- [21 — Route conflict prompt](21-route-conflict-prompt.md)
- [24 — Saved route rules](24-saved-route-rules.md)
- [Smart Routing](../../product/03-smart-routing.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
