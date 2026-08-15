---
page: 21-route-conflict-prompt
section: routing
status: proposed
phase: 5
delivery-sequence: 2
---

# 21 — Route conflict prompt

## Purpose

The one surface where identity may change by asking. When a saved rule and a
Project binding disagree, or confidence is too low to route safely, Dunton stops
and offers a decision — with enough information that the decision is actually
decidable, and with a clear split between deciding *once* and deciding
*forever*.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Tier-7 ambiguity, a policy conflict, or a disagreement between a saved rule and a Project binding during [20](20-routeplan-resolution.md). |
| Visible content | The link's origin; the target Project and Profile; **whether that Profile already has a session for this origin**; the rule or binding that produced each candidate; and exactly what would be remembered if the person chooses to remember. |
| Allowed actions | **Open once**, **Always open this site in…**, **Open in Glance**, **Cancel**. |
| Identity and route | This is a permitted cross-Profile path because the person is deciding explicitly. A remembered choice becomes a saved rule with `user-created` provenance. |
| Preserved data | Nothing until the person chooses. A remembered choice writes a browser-local route rule; it never writes Project or DPPS state. |
| Durable owner | Browser core owns the prompt, the decision, and any rule it creates. |
| Recovery / next state | `once → navigate, nothing remembered`; `always → rule created → navigate → rule inspectable in 24`; `Glance → temporary View, no rule`; `cancel → nothing happens at all`. |
| Focus / accessibility | Focus moves into the prompt; it is the one modal identity decision the contract permits trapping focus for. Every option is keyboard-reachable, the outcome is announced, and focus returns to the invoking control on cancel. |

## Required states

- **Conflict between two explicit sources** — both candidates named, each with
  the rule or binding that produced it. Dunton does not rank them for the
  person by guessing.
- **Low confidence** — no candidate is safe; Glance is the highlighted option.
- **Cross-Profile candidate** — the session-for-this-origin fact is shown for
  each candidate Profile. Without it the person cannot tell which choice keeps
  them logged in.
- **Remember scope preview** — before saving, show the exact rule: origin, path
  scope, target Project, target Profile. A person must never discover the scope
  of a rule only after it fires.
- **Once chosen** — navigate, remember nothing, and do not re-prompt for this
  navigation.
- **Cancelled** — no navigation, no rule, no Glance, no state change.

## Boundaries

The prompt never defaults to a cross-Profile option, never pre-selects
**Always**, and never appears for ordinary tier-4 or tier-5 routing — a prompt
on every link would make the routing model feel administratively heavy, which
ADR-0012 lists as its own explicit risk. It never reads cookies or credentials
to decide; a known-session indicator is a browser-core fact reported to the
person, not an input to automatic resolution.

## UX laws

- **Hick's Law** — four options is already the ceiling for a decision made
  mid-navigation. Do not add a fifth, and do not bury one in a menu.
- **Von Restorff Effect** — **Always** is the consequential option and must not
  be the visually easiest one. Prominence here should be inverse to
  irreversibility.
- **Miller's Law** — the person must hold origin, two candidate Projects, two
  Profiles, and a session fact in mind simultaneously. Chunk it or the decision
  becomes a guess.
- **Peak–End Rule** — this prompt is where trust in the routing model is won or
  lost, because it is the only time routing interrupts.

## Open challenges

- **B6 — conflict prompt ergonomics** (primary, safety-bound): centered modal
  vs omnibox-anchored sheet vs in-window card.
- **B5 — route rationale**: the prompt reuses the rationale vocabulary.
- **B2 — identity indicator**: both candidate Profiles must be legible in
  greyscale.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make a genuine identity decision decidable in a few seconds, with
> the once-versus-forever distinction impossible to confuse.
>
> **Layout.** Interruptive but proportionate. The person is mid-navigation;
> the decision must be readable without study.
>
> **Content.** A real conflict: a saved domain rule pointing at one
> Project/Profile, a Project binding pointing at another. Show the origin, both
> candidates with the rule that produced each, **whether each Profile already
> has a session for this origin**, and — for the **Always** path — a preview of
> the exact rule that would be saved, with its origin and path scope.
>
> **Audience.** Someone who has two accounts on the same service and for whom
> the wrong choice means posting as the wrong identity.
>
> **Variations.** One variation per **B6** option. For each, render the
> two-candidate conflict *and* the low-confidence case where Glance is the
> highlighted option.
>
> **Must hold.** Never pre-select **Always**. Never default-focus the
> cross-Profile option. Never appear for ordinary tier-4/5 routing. Cancel
> means nothing at all happens. The remembered-scope preview is mandatory — a
> person must never discover a rule's scope only after it fires.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [24 — Saved route rules](24-saved-route-rules.md)
- [30 — Window Glance](30-window-glance.md)
- [Browser contexts and routing](../../product/09-browser-contexts-and-routing.md)
