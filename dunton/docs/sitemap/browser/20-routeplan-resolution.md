---
page: 20-routeplan-resolution
section: routing
status: proposed
phase: 5
delivery-sequence: 2
---

# 20 — RoutePlan resolution

## Purpose

Resolve every navigation, **before it happens**, to one concrete destination
Browser Context. For a human navigation that destination is a named browsing
space; its Project association and backing Profile are derived from that
Context, rather than being parallel route targets.

```text
RoutePlan = destination Browser Context + placement + rationale
```

Browser chrome renders a human destination as a named space plus its backing
Profile, for example `Client work — Contoso · Work Profile`. A space organizes
Windows; it does not isolate any state from another space on the same Profile.
Chrome owns navigation, so this pre-navigation resolver remains a Browser-only
capability ([product/09](../../product/09-browser-contexts-and-routing.md)
§ Why this is a browser feature).

## Resolution order

**Before any tier runs**, omnibox input may expand through a Dunton Bang
([ADR-0026](../../decisions/ADR-0026-browser-local-direct-search-bangs.md),
gated on RFC-0006): an explicit leading `!trigger query` resolves locally to a
validated HTTPS destination URL, and anything unknown, malformed, or ambiguous
falls back to ordinary default search. URL-shaped input wins before bang
parsing. That stage produces a URL and nothing else — it never supplies, hints
at, or overrides a tier, `contextId`, or backing Profile — and the plan below
then resolves normally. The person sees two rationales from the two stages: the
destination the bang built, and the tier that chose the space. The reserved
`!as` modifier contributes only the subordinate Persona selection, after the
destination space has resolved.

Resolved top-down; the first matching tier wins. Tier is part of the state, not
an implementation detail — the rationale shown to the person names it.

| Tier | Signal | Behavior | May select another backing Profile? |
| --- | --- | --- | --- |
| 1 | Explicit named-space selection or Run target | Open exactly in the named target. A Run target is a restricted/disposable Context and still names its originating human space. | Yes, by the person's explicit selection or lease. |
| 2 | Saved exact route rule | Use that rule's named-space target. | Yes — user-created rule only; announce because the resolver selected it. |
| 3 | Saved origin/path route rule | Use that rule's named-space target. | Yes — user-created rule only; announce because the resolver selected it. |
| 4 | Link-origin inheritance | Keep the source Window's exact Context. | No. |
| 5 | Active-Window or General fallback | Keep the active Window's exact Context. With no source Window, use the current/last-active Profile's **General** space; never infer a Project. | No arbitrary change; ask if there is no usable General space. |
| 6 | Semantic Project classifier | Offer a named-space suggestion only. | **Never**. |
| 7 | Ambiguity, conflict, or no usable destination | Ask, or open a Glance/Scratch only after it has a concrete Context. | Only by asking. |

An executable human RoutePlan has a non-null `contextId` for a persistent named
space. A non-human Run RoutePlan has a non-null restricted or disposable
`contextId` and a separately named originating human space. `profileId` is not
a route input or a second authoritative destination field.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Any navigation Dunton Browser controls: click, pop-up, protocol link, OS-open event, extension-created surface, Run target, session restore, or provider-backed Thread continuation. |
| Visible content | When explanation is needed: the named destination space, its backing Profile, placement, and tier rationale. A deliberately selected control must itself name the target space. |
| Allowed actions | Proceed; open once in another named space; open in Glance; cancel; inspect or edit the rule that decided it. |
| Identity and route | Tiers 4–6 never select another backing Profile. Tiers 1–3 may do so only through explicit selection, a lease, or a user-created rule. A resolver-selected identity-relevant target is announced with undo; a deliberate, exactly labelled named-space selection is silent. |
| Preserved data | The RoutePlan is Browser-Core state, not portable Project state. Resolution writes neither a Project record nor browser history. |
| Durable owner | Browser Core resolves and enforces the plan; the Runtime independently validates any Project-affecting consequence. `authority` is `both`. |
| Recovery / next state | `resolving → resolved → navigate`; `conflict → 21`; `no usable destination → ask`; `low confidence → Glance/Scratch only after Context resolution`. |
| Focus / accessibility | Resolution must not block a normal click perceptibly. A required decision receives focus and returns it to the invoking control afterwards. A non-modal announcement never steals focus. |

## Required states

- **Resolved, deliberate named space** — an explicit control says where it
  opens, such as `Open in Client work — Contoso · Work Profile`. It is silent:
  the person's own action already communicated identity.
- **Resolved, inherited** — tiers 4 and the active-Window portion of tier 5.
  No banner or explanation; most ordinary navigation must land here.
- **Resolved, rule-selected** — tiers 2–3. It is announced because a rule,
  rather than the immediate action, selected the destination.
- **Resolved, General external fallback** — an external handoff without a
  rule opens in the current/last-active Profile's named General space. Page 22
  explains this safe, deliberately less-magical first-week behavior without
  implying that a Project was inferred.
- **Hazard refused (later, gated)** — Stage 0 policy (unsafe schemes,
  embedded credentials, engine safety verdicts) runs before every tier and
  is never suppressed by a rule or selection; a refusal produces no
  executable plan and offers its safe recovery (for credentials: **Open
  without the embedded password**)
  ([RFC-0008](../../rfcs/RFC-0008-guest-first-safe-link-preview.md)).
- **Advisory guest preview (later, gated)** — a deterministic advisory
  verdict at the unruled tail diverts to a restricted guest preview instead
  of the General fallback; it fails open, explains the signal that fired,
  and is escapable in one stateless action. One scoped exception to
  link-origin inheritance: a cross-origin navigation leaving a configured
  source-class origin proceeds to tail evaluation; deliberate selection and
  saved rules still win.
- **Session selection (later, gated)** — after the plan resolves one
  destination space, a subordinate `BrowserSessionSelection` picks the
  Persona within that space's backing Profile: explicit choice, else
  source-tab inheritance (unconditional for continuation flows: redirects,
  authentication pop-ups, every child tab), else a site preference for
  newly initiated navigations only, else the space default, else the
  Default session. It never selects a space or Profile, never changes an
  already loaded tab, and an ineligible pair asks rather than substitutes
  ([RFC-0009](../../rfcs/RFC-0009-profile-local-personas.md)).
- **Suggested** — tier 6. A proposal the person may accept; it never applies
  itself and never selects a Context.
- **Conflict** — two valid saved rules or a rule and a requested target
  disagree. This is a conflict, **not a tie-breaker**; it prompts
  ([21](21-route-conflict-prompt.md)).
- **Deferred to Glance/Scratch** — tier 7 after a concrete Context is selected;
  placement is never a substitute for identity.
- **Run target** — tier 1 from a Run; it opens in a disposable or restricted
  Context, never a human Profile without a lease.
- **Provider Thread continuation** — an explicit Thread may need a provider
  web route. It follows this resolver; the provider Binding does not select or
  inspect a Profile, and unsupported continuation remains reference-only.

## Boundaries

Resolution never creates a Profile or silently creates a Project space. If a
Project has no named space, its first browser action asks the person to choose
a Profile and create one, or to explicitly use a named General space. The
resolver never reads or surfaces cookies, sessions, credentials, history, page
content, or extension state as routing evidence. Prompts name candidate spaces,
their backing Profiles, availability, and rule scope — not account/session data.

An extension-created tab/window/pop-up inherits its initiating Window's exact
Context when the host supplies one. If the host supplies only a Profile,
Browser Core resolves to that Profile's General space or asks; it never picks
an arbitrary same-Profile Project space.

## UX laws

- **Doherty Threshold** — resolution sits directly in the navigation path. If
  it is perceptible, the browser feels slow, and no amount of explanatory
  elegance compensates.
- **Jakob's Law** — a click should still just open a page. The routing model
  earns its keep by being quiet for an explicit or inherited destination.
- **Occam's Razor / progressive disclosure** — the rationale exists for the
  moment someone asks “why did that open there?”, not for every navigation.

## Open challenges

- **B5 — route rationale presentation** (primary): transient annotation vs
  persistent route chip vs Window-frame annotation.
- **B2 — identity indicator**: every named space must render its backing
  Profile in text; a space name alone must not imply an isolation boundary.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Resolve every navigation before it happens and explain the result
> only when the person did not choose its named destination — which is the
> minority of the time.
>
> **Layout.** In browser chrome. Design the silent case first: a normal
> navigation in `Client work — Contoso · Work Profile` with no routing banner.
> That screen is a deliberate deliverable, not a throwaway.
>
> **Content.** Render an exact named-space action; a saved origin rule that
> opens in another space and is announced; link-origin inheritance; an unruled
> external link opening in `General · Personal Profile`; a classifier
> suggestion; and an ambiguity that asks. Render the backing Profile beside
> every space label.
>
> **Audience.** Someone who has never thought about link routing and should
> not have to start now.
>
> **Variations.** One variation per **B5** option. For each, render the
> inherited silent case and the rule-selected announced case, so the contrast
> is the thing being judged.
>
> **Must hold.** Tiers 4–6 never select another backing Profile. Tier 6 is a
> proposal forever. The resolver never reads cookies to decide. A Window never
> mixes spaces. A variant that decorates every navigation has failed regardless
> of how it looks.

## Contract links

- [state contract](state-contract.md)
- [21 — Route conflict prompt](21-route-conflict-prompt.md)
- [22 — External link handoff](22-external-link-handoff.md)
- [23 — Resolved-route announcement and undo](23-cross-profile-announcement-and-undo.md)
- [24 — Saved route rules](24-saved-route-rules.md)
- [Smart Routing](../../product/03-smart-routing.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
