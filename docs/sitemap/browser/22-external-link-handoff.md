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
event, a protocol handler, a global quick lookup — with the same RoutePlan
policy as an in-browser click, and with a default that never disturbs the
person's current context. The safe fallback for an external link is a **Window
Glance in the current Profile**.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Mail, chat, terminal, document, calendar, OS/protocol event, or global quick lookup opens a URL in Dunton Browser. |
| Visible content | The origin and full URL; the resolved Project and Profile; the route rationale; and whether this was a one-time or remembered route. |
| Allowed actions | Let it open per the plan; open once elsewhere; promote it into a normal View; create a narrowly scoped remembered route after seeing the effect; close. |
| Identity and route | A saved, explicit, compatible rule may choose a different Project/Profile and placement. **An inferred route may not silently change identity.** Absent an explicit rule, the fallback is a Window Glance in the current Profile. |
| Preserved data | Nothing durable. The link does not become a Resource, is not classified, and produces no Project write. |
| Durable owner | Browser core owns intake, resolution, and the Glance View. |
| Recovery / next state | `intake → resolve → Window Glance (default)`; `saved rule → named target, announced with undo`; `conflict → 21`; `promote → normal View`; `close → return to the source application`. |
| Focus / accessibility | The source application stays in context: a Window Glance does not foreground the main Dunton workspace. Focus enters the Glance; closing returns focus to the OS's prior application. |

## Required states

- **Default: Window Glance, current Profile** — the safe result for an
  unclassified external link.
- **Saved compatible rule** — opens in the named Project/Profile/placement,
  visibly announced with an undo.
- **Conflict or ambiguity** — routes to the conflict prompt
  ([21](21-route-conflict-prompt.md)) rather than picking.
- **Dunton is not the default browser** — the flow still works for links
  explicitly sent to Dunton; nothing here assumes the OS default
  ([01](01-default-browser-handoff.md)).
- **Unsafe or unusual scheme** — validated with ordinary browser navigation
  security before anything opens; no preview path receives a stronger principal
  or looser target validation.
- **Duplicate URL** — foregrounds the existing Window Glance rather than
  multiplying windows ([35](35-glance-duplicates-and-overflow.md)).
- **Main window closed** — an external link still opens; Dunton does not
  require its workspace to be running in the foreground.

## Boundaries

Dunton for Chrome must never claim this capability — system-wide external-link
capture and pre-navigation routing are Browser-only
([product/09](../../product/09-browser-contexts-and-routing.md) § Dunton for
Chrome boundary). Intake never captures a Resource, never classifies the page,
never sends it to a model, and never creates a rule without the person seeing
its scope first.

## UX laws

- **Jakob's Law** — links from other applications have decades of learned
  behavior attached. Deviating from "it just opens" needs to earn itself
  immediately.
- **Zeigarnik Effect** — the person is mid-task in *another* application. The
  handoff must not capture them; returning to the source must be frictionless.
- **Serial Position Effect** — a Window Glance is the first and last thing seen
  in a very short interaction. Its opening and closing frames carry the whole
  impression.

## Open challenges

- **B7 — window glance geometry** (shared with 30): compact centered vs
  corner-docked vs cursor-anchored vs full-height side.
- **B5 — route rationale**: external links are where rationale matters most,
  because the person did not choose the destination.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** A link from mail, chat, or the OS opens somewhere sensible without
> disturbing what the person was doing, in either application.
>
> **Layout.** Render **in situ** — show the source application visible around or
> behind the Dunton surface. A screenshot of the Glance alone misses the point
> of this page.
>
> **Content.** Four intakes: a link from a chat app; an OS/protocol link; a
> global quick lookup; and a link matching a saved rule that targets a different
> Project and Profile. Show the origin, resolved target, and rationale in each.
>
> **Audience.** Someone who clicks links from Slack all day and resents every
> browser that steals focus to show them one.
>
> **Variations.** One variation per **B7** option, each rendered beside a source
> application, so "does this disturb me?" is judgeable rather than asserted.
>
> **Must hold.** Default is a Window Glance in the **current** Profile. An
> inferred route never changes identity. The main Dunton workspace is not
> foregrounded. Nothing is captured, classified, or sent to a model. Duplicate
> URLs foreground the existing window.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [30 — Window Glance](30-window-glance.md)
- [Glance charter](../../features/glance/README.md)
