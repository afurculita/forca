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
([product/09](../../product/09-browser-contexts-and-routing.md)). This page is
where a person sees the accumulated consequences of every **Always open this
site in…** they have ever chosen, and where a wrong rule is corrected without
consulting support.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Settings, the route rationale on any explained route, an undo announcement, or a correction accepted at a conflict prompt. |
| Visible content | Each rule's match (origin and path scope), target Project, target Profile Binding, placement, provenance (`user-created` or `accepted-correction`), creation date, and when it last fired. |
| Allowed actions | Inspect; pause; edit scope or target; delete; test against a URL; reorder only where tiers genuinely tie. |
| Identity and route | A rule may name a Profile, which is what lets it route across identities non-modally. Editing a rule changes only future resolution — never open Views. |
| Preserved data | Rules are browser-local policy. They are portable later only as relinkable opaque references and never contain a profile directory, session, cookie, passkey, credential, fingerprint, or proxy setting. |
| Durable owner | Browser core owns the rule store. |
| Recovery / next state | `edit → preview the new scope → save`; `pause → rule inert, retained`; `delete → future routes fall through to the next tier`; `no rules → routing is entirely inheritance-based`. |
| Focus / accessibility | A conventional settings list: keyboard-operable rows, labelled controls, announced state changes, and no colour-only paused state. |

## Required states

- **No rules** — the honest and common starting state. Say that routing works
  by inheritance and that rules are created only when the person asks.
- **Rule list** — grouped by Project, showing scope and target plainly rather
  than as a pattern language the person must decode.
- **Rule detail** — the full match and target, in the same vocabulary the
  conflict prompt used when it was created.
- **Editing / scope preview** — show what the edited rule would match **before**
  saving, in the same shape as the create-time preview.
- **Paused** — retained but inert; visibly distinct from deleted.
- **Deleted** — future routes fall through; open Views are untouched.
- **Conflicting rules** — surfaced as a conflict to resolve here, not silently
  ordered. Two rules that disagree are a defect the person should see.
- **Last fired** — enough provenance to answer "why did that link open there?"
  after the fact.

## Boundaries

A rule can never be created silently, in bulk, by a classifier, or by a
Steward. A Steward may *propose* a binding; it cannot create one. Rules never
carry credentials or storage, never trigger a migration, and never move data
between Profiles. Deleting every rule must leave a fully functional browser.

## UX laws

- **Tesler's Law** — rules are inherently a pattern language. Absorb that
  complexity by rendering each rule in plain sentences, not by exposing a
  matcher syntax the person must learn.
- **Miller's Law** — a person with 30 rules cannot hold them in mind. Group by
  Project and support "test this URL" so understanding is retrievable rather
  than memorized.
- **Jakob's Law** — this is a settings list. Behave like one.

## Open challenges

- **B13 — settings and isolation density**: whether rules live in a global tree
  or inside a Project's own surface.
- **B5 — route rationale**: a rule's plain-language rendering should match the
  words the rationale used when it fired.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Let a person answer "why did that link open there?" and fix it,
> without learning a rule syntax.
>
> **Layout.** A conventional settings list, grouped by Project, with a detail
> view per rule and a URL test affordance.
>
> **Content.** Zero rules (the honest starting state), 6 rules, and 30 rules.
> Include one paused rule, one `accepted-correction` rule, one rule that has
> never fired, and **two rules that conflict with each other** — surfaced as a
> conflict to resolve, not silently ordered.
>
> **Audience.** Someone who clicked **Always** three months ago and now cannot
> remember what they agreed to.
>
> **Variations.** One variation per **B13** option, each showing how a rule is
> rendered in plain language and how its scope is previewed before an edit
> saves.
>
> **Must hold.** No rule is ever created silently, in bulk, by a classifier, or
> by a Steward. Paused is visibly distinct from deleted. Rules carry no
> credentials or storage. Deleting every rule must leave a fully functional
> browser — show that empty state as a good outcome, not a warning.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [21 — Route conflict prompt](21-route-conflict-prompt.md)
- [40 — Profile Binding manager](40-profile-binding-manager.md)
- [Smart Routing](../../product/03-smart-routing.md)
