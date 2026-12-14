---
page: 24-saved-route-rules
section: routing
status: proposed
phase: 5
delivery-sequence: 2
---

# 24 — Saved route rules

## Purpose

Every saved route must be inspectable, pausable, editable, and removable
([product/09](../../product/09-browser-contexts-and-routing.md)). This page
owns the origin/path grammar for local routing policy: it shows the accumulated
consequences of every **Always open links from this origin in…** decision and
lets a person correct a wrong route without learning a Profile-policy language.

A rule targets one existing named browsing space — its opaque local
`contextId` — not a bare Profile or Project. The UI renders the target's space
label and backing Profile. Profile and Project are derived from the target
Context; neither is a second rule target.

```text
RouteRule = origin/path match + target contextId + placement + provenance
```

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Settings, a resolved-route announcement, a conflict correction, or the General-space onboarding cue in [22](22-external-link-handoff.md). |
| Visible content | Each rule's origin/path scope; target named space and backing Profile; placement; provenance (`user-created` or `accepted-correction`); creation date; lifecycle state; and last fired. |
| Allowed actions | Inspect; pause; edit scope or target; delete; test against a URL; reorder only where tiers genuinely tie. |
| Identity and route | A rule may target a space backed by another Profile, which permits non-modal routing. Editing affects future RoutePlans only; it never changes an open Window's Context. A rule-selected route is announced because the person did not choose its target in that action. |
| Preserved data | Rules are Browser-Core local policy containing opaque local references only. They are not DPPS and never contain a Profile directory, cookie, session, passkey, credential, fingerprint, proxy setting, or browser storage. |
| Durable owner | Browser Core owns the rule store. The Runtime and Steward do not receive Profile identity or raw Context references as Project data. |
| Recovery / next state | `edit → preview new scope and named target → save`; `pause → inert, retained`; `delete → fall through to the next tier`; `target unavailable → suspended → repair or wait`; `Profile deleted → rule destroyed in deletion flow`. |
| Focus / accessibility | A conventional settings list: keyboard-operable rows, labelled controls, announced state changes, and no colour-only paused/unavailable state. |

## Required states

- **No rules** — the honest common starting state. Explain that in-browser
  links inherit their source space, while unruled external links use a named
  General space until the person creates a rule.
- **Rule list** — grouped by target named space, including General spaces,
  with the backing Profile visible. A rule must never render as only a Project
  label, because that would hide the actual destination.
- **Rule detail** — the full match and target in the vocabulary used by the
  conflict prompt and route announcement.
- **Editing / scope preview** — show what the rule would match **before**
  saving and which named space it would enter. The target picker offers only
  usable persistent spaces; it cannot pick a Profile alone.
- **Paused** — retained but inert; visibly distinct from deleted.
- **Temporarily unavailable** — the exact target space or its backing Profile
  is unavailable. The rule is suspended and never falls through by silently
  retargeting another Profile or same-Profile space.
- **Retired-space target** — explicit repair is required: select another named
  space for future routes or delete the rule. Existing routes stay untouched.
- **Deleted Profile** — the deletion preflight names the rules to be destroyed.
  On confirmation their local records are removed; they do not remain as
  Profile-linked orphaned or “broken” rules.
- **Conflicting rules** — surfaced as a conflict to resolve, not silently
  ordered. Two rules that disagree are a defect the person should see.
- **Last fired** — enough local provenance to answer “why did that link open
  there?” It is not Project activity or browser history.

## Boundaries

A rule can never be created silently, in bulk, by a classifier, or by a
Steward. A Steward may propose a named-space choice; it cannot create a rule,
target a Profile, or inspect Profiles to devise one. Rules never carry
credentials or storage, never trigger migration, and never move data between
Profiles. Deleting every rule leaves a fully functional browser.

The earlier default-Profile and origin-specific binding grammar is consolidated
here. Page 40 manages space lifecycle, availability, repair, and deletion; it
does not provide a second origin-routing grammar.

## UX laws

- **Tesler's Law** — rules are inherently a pattern language. Absorb that
  complexity by rendering each rule in plain sentences, not matcher syntax.
- **Miller's Law** — a person with 30 rules cannot hold them in mind. Group by
  destination space and support **Test this URL** so understanding is
  retrievable rather than memorized.
- **Jakob's Law** — this is a settings list. Behave like one.

## Open challenges

- **B13 — settings and isolation density**: whether rules live in a global
  tree or alongside a Project's space-management surface.
- **B5 — route rationale**: a rule's plain-language rendering must match the
  words used when it fired.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Let a person answer “why did that link open there?” and fix it,
> without learning a matcher or confusing a Project with an identity.
>
> **Layout.** A conventional settings list grouped by target named space, with
> a detail view per rule and a URL test affordance.
>
> **Content.** Render zero rules; 6 rules; and 30 rules. Include a rule to
> `General · Personal Profile`, a rule to `Client work — Contoso · Work
> Profile`, a paused rule, an `accepted-correction` rule, a temporarily
> unavailable target, a retired-space repair state, and two conflicting rules.
> Also show the Profile-deletion preflight that names rules which will be
> destroyed.
>
> **Audience.** Someone who clicked **Always** months ago and now cannot
> remember what they agreed to.
>
> **Variations.** One variation per **B13** option, each showing a plain
> language rule and the scope/target preview before an edit saves.
>
> **Must hold.** No rule is created silently, in bulk, by a classifier, or by a
> Steward. A rule targets an existing named space, never a Profile or Project
> alone. Paused, unavailable, retired, and deleted have distinct meanings.
> Rules carry no credentials or storage; deleting every rule is a good outcome.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [21 — Route conflict prompt](21-route-conflict-prompt.md)
- [22 — External link handoff](22-external-link-handoff.md)
- [23 — Resolved-route announcement and undo](23-cross-profile-announcement-and-undo.md)
- [40 — Browsing-space binding manager](40-profile-binding-manager.md)
- [Smart Routing](../../product/03-smart-routing.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
