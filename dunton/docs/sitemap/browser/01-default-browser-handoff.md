---
page: 01-default-browser-handoff
section: shell-foundation
status: proposed
phase: 5
---

# 01 — Default browser handoff

## Purpose

Let a person make Dunton Browser the operating system's default browser only
after they have seen how it routes links, and make that choice explicit and
reversible. Becoming the default means every OS and protocol link in the
person's day flows through the RoutePlan resolver, so the offer is a
consequence of trust already earned, not a growth prompt.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person has experienced routing — external links resolved, at least one route explained or corrected — and opens settings, or accepts a single non-blocking offer. The offer appears once, at the first link opened from another app while Dunton is not the default: "Dunton isn't your default browser · Make it · Not now" (founder, 2026-10-28; never in first run). |
| Visible content | What changes when Dunton is default: OS and protocol links use the same RoutePlan rules and never silently open in an arbitrary signed-in Profile. The current default browser and the named browsing-space fallback are stated. |
| Allowed actions | Set as default; decline; revert at any later time; open the route-rule manager to inspect what would apply. |
| Identity and route | Once default, OS and protocol links resolve through the same seven-tier resolver as any other navigation, with the same Profile-safety rules. The fallback for an unruled external link is a Window Glance in the current or last-active Profile's **General** browsing space; it never infers a Project. |
| Preserved data | Nothing. This setting is browser-local and writes no Project or Profile state. |
| Durable owner | The operating system owns the registration; browser core owns the request and the reversal. |
| Recovery / next state | `offered → set → confirmed by OS`; `offered → declined → never blocking again`; `set → reverted → OS default restored`. An OS-level refusal or an unsupported platform is stated plainly, not retried silently. |
| Focus / accessibility | The offer is dismissible by keyboard and never traps focus. The OS confirmation dialog is the system's; Dunton explains what to expect before invoking it. |

## Required states

- **Not yet offered** — routing has not been experienced; the offer is
  suppressed rather than shown and ignored.
- **Offered** — a single, calm, non-modal offer that explains the routing
  consequence.
- **Setting / OS confirmation pending** — the system dialog is in front of the
  person; Dunton waits and does not re-prompt.
- **Set** — confirmed by the OS, with a visible way to revert.
- **Declined** — permanent within the session's policy; does not reappear as a
  recurring nag.
- **Reverted** — the previous default is restored; saved route rules remain
  intact and inert until Dunton is default again.
- **Unavailable** — the platform or policy forbids the change; explain and
  offer nothing further.

## Boundaries

No enterprise policy override, no silent re-registration after an OS update,
and no reduced functionality as a penalty for declining. Being default never
widens Dunton's capability: it changes which application receives a link, not
what that link is allowed to do. Dunton for Chrome must never imply it can do
this ([product/09](../../product/09-browser-contexts-and-routing.md) §
Dunton for Chrome boundary).

The default-browser offer must not imply that a Project owns a Profile or that
a named browsing space is a storage partition. A space organizes one or more
identity-stable Windows; its backing Profile remains the identity and storage
boundary. The handoff explanation names the target space and its backing
Profile when a saved rule applies.

## UX laws

- **Hick's Law** — this is a two-option decision. Any variant that turns it
  into a configuration screen has misjudged the moment.
- **Jakob's Law** — people know what "set as default browser" means. Use the
  platform's own vocabulary and let the OS dialog do its job.
- **Zeigarnik Effect** — an unfinished setup nags. If the person declines, the
  offer must genuinely close rather than leaving a persistent unfinished-task
  marker.

## Open challenges

- **B14 — onboarding register** (secondary): where a post-experience offer
  lives when onboarding itself was inline or post-hoc.
- **B5 — route rationale**: the offer's explanatory copy inherits whatever
  vocabulary the route rationale established.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Offer default-browser registration *after* the person has felt the
> routing model, and make declining as comfortable as accepting.
>
> **Layout.** A calm, non-modal offer that does not interrupt the page. Include
> the settings-surface version of the same control for someone who seeks it out
> later, and the reverted state.
>
> **Content.** Name the current default browser. State the actual consequence
> in one sentence: OS and protocol links will resolve through the same route
> rules; without a saved choice, they open in this Profile's General space, not
> in an inferred Project.
>
> **Audience.** Someone who has been asked to change their default browser many
> times and has learned to dismiss the ask reflexively.
>
> **Variations.** Three placements for the offer — inline beside the route
> rationale it follows from; a settings-only entry with no proactive offer; a
> once-only banner. Show each in accepted, declined, and reverted states.
>
> **Must hold.** Not a nag: declining is permanent. Never gate functionality on
> accepting. The OS confirmation is the system's dialog, not a Dunton imitation
> of one.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [22 — External link handoff](22-external-link-handoff.md)
- [Browser contexts and routing](../../product/09-browser-contexts-and-routing.md)
