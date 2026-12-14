---
page: 22-external-link-handoff
section: routing
status: proposed
phase: 5
delivery-sequence: 2
---

# 22 — External link handoff

## Purpose

Handle links arriving from outside the browser — another application, an OS
event, a protocol handler, or global quick lookup — with the same RoutePlan
policy as an in-browser click. An external handoff has no source Window to
inherit, so its safe fallback is a **Window Glance in a named General space**:
the General space of the current or last-active usable Profile.

This is intentionally less magical during the first week. Until a person
creates an origin-to-space rule, Dunton does not infer that an external link
belongs in any Project from its URL, page content, history, login state, or
Profile name.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Mail, chat, terminal, document, calendar, OS/protocol event, or global quick lookup opens a URL in Dunton Browser. |
| Visible content | The origin and full URL; the named target space and its backing Profile; placement; rationale; and whether the route is one-time or remembered. |
| Allowed actions | Let it open per the plan; **Open once in…**; **Always open links from this origin in…**; **Keep using General**; close. Promotion follows the same-space-only Glance rule. |
| Identity and route | A saved explicit rule may target a different named space and backing Profile. Without one, resolve to the current/last-active Profile's named General space — never an inferred Project. If no usable General space exists, ask before navigation. |
| Preserved data | Nothing durable from the link itself. It does not become a Resource, is not classified, and produces no Project write. A person may separately create a local route rule after seeing its scope. |
| Durable owner | Browser Core owns intake, resolution, the General fallback, and the Glance Window. |
| Recovery / next state | `intake → resolve → Window Glance in General (default)`; `saved rule → named target → resolved-route announcement`; `conflict → 21`; `open once/always → explicit target`; `close → return to source application`. |
| Focus / accessibility | The source application stays in context: a Window Glance does not foreground the main Dunton workspace. Focus enters the Glance; closing returns focus to the OS's prior application. |

## Required states

- **Default: Window Glance in General** — an unruled external link opens in
  `General · <current/last-active Profile>`. The Window is bound to that General
  space for its lifetime.
- **First-week onboarding cue** — when General fallback first occurs, explain
  non-blockingly: “External links open in General until you choose a space for
  this site.” Offer **Open once in…**, **Always open links from this origin
  in…**, and **Keep using General**. It is an accepted onboarding cost, not a
  failure to guess a Project.
- **Saved compatible rule** — opens in the rule's named space, with the backing
  Profile visible and the resolver-selected route announced with undo.
- **Conflict or ambiguity** — route to [21](21-route-conflict-prompt.md), not
  an arbitrary Project space or a Profile-wide tab strip.
- **Dunton is not the default browser** — the flow still works for links
  explicitly sent to Dunton; nothing assumes OS default registration
  ([01](01-default-browser-handoff.md)).
- **Unsafe or unusual scheme** — validate with ordinary browser navigation
  security before opening; no preview gets a stronger principal or looser
  target validation. Stage 0 hazards (externally delivered
  `javascript:`/`data:`, embedded credentials) are refused before routing
  per [RFC-0008](../../rfcs/RFC-0008-guest-first-safe-link-preview.md).
- **Flagged link → guest preview (later, gated)** — when an advisory signal
  fires on an unruled external link, it opens in a restricted guest preview
  instead of General: the page is readable with no Profile identity, the
  bar names the signal and offers **Open in [destination]** in one click,
  and **Keep browsing as guest** lifts the preview restrictions. Escapable
  at the level that fired; the master switch restores plain General
  fallback.
- **Site-to-persona preference (later, gated)** — a newly initiated
  external open may resolve a preferred Persona inside the destination
  space's backing Profile, after the space itself resolves. The preference
  never selects a space or Profile, never applies to redirects already
  inside a Persona flow, and an explicit **Open as…** action always
  overrides it
  ([RFC-0009](../../rfcs/RFC-0009-profile-local-personas.md)).
- **Duplicate URL** — foreground only the existing Window Glance in the same
  target Context; the same URL in another space is not a duplicate
  ([35](35-glance-duplicates-and-overflow.md)).
- **Main Window closed** — an external link still opens in a General-space
  Window; Dunton does not require its workspace to be foregrounded.

## Boundaries

Dunton for Chrome must never claim this capability — system-wide external-link
capture and pre-navigation routing are Browser-only
([product/09](../../product/09-browser-contexts-and-routing.md) § Dunton for
Chrome boundary). Intake never captures a Resource, classifies the page, sends
it to a model, or creates a rule without the person seeing its exact scope.

General is a named browsing space, not a safe or isolated mini-Profile. It
inherits all storage, sessions, extensions, and permissions of its backing
Profile, just as every other space on that Profile does. The General label and
backing Profile must be rendered in text.

## UX laws

- **Jakob's Law** — links from other applications have decades of learned
  behavior attached. Deviating from “it just opens” must earn itself immediately.
- **Zeigarnik Effect** — the person is mid-task in another application. The
  handoff must not capture them; returning to the source must be frictionless.
- **Serial Position Effect** — a Window Glance is the first and last thing seen
  in a short interaction. Its opening and closing frames carry the impression.

## Open challenges

- **B7 — window glance geometry** (shared with 30): compact centered vs
  corner-docked vs cursor-anchored vs full-height side.
- **B5 — route rationale**: external links are where an unchosen destination
  needs explanation, while General onboarding must remain non-blocking.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** A link from mail, chat, or the OS opens somewhere safe without
> disturbing what the person was doing — and without pretending Dunton knows
> which Project it belongs to.
>
> **Layout.** Render **in situ**: show the source application around or behind
> the Dunton surface. A Glance alone misses the handoff constraint.
>
> **Content.** Show an unruled chat link opening in `General · Personal
> Profile`, with the one-time onboarding cue and its three actions. Show an OS
> link matching a saved rule for `Client work — Contoso · Work Profile`, a
> global quick lookup with no usable General space that asks, and a duplicate
> URL in two different spaces.
>
> **Audience.** Someone who clicks links from Slack all day and resents every
> browser that steals focus to show one.
>
> **Variations.** One variation per **B7** option, each beside a source
> application, so “does this disturb me?” is judgeable rather than asserted.
>
> **Must hold.** Default is a Window Glance in a **named General space**. An
> external link never infers a Project. The main workspace is not foregrounded.
> Nothing is captured, classified, or sent to a model. A rule-selected target
> is announced; an explicit named target is silent.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [21 — Route conflict prompt](21-route-conflict-prompt.md)
- [24 — Saved route rules](24-saved-route-rules.md)
- [30 — Window Glance](30-window-glance.md)
- [Glance charter](../../features/glance/README.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
