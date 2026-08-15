---
page: 40-profile-binding-manager
section: identity-management
status: proposed
phase: 5
delivery-sequence: 3
---

# 40 — Profile Binding manager

## Purpose

Profile Bindings are the durable policy object every route reads: they
associate a Project — or an origin rule inside one — with a local Profile. This
page is where they are created, inspected, and removed. Getting this surface
wrong is how a Project quietly becomes an identity.

## The rules a binding must obey

From [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
and [product/09](../../product/09-browser-contexts-and-routing.md):

- A Project may have **one** default Profile Binding and optional explicit
  origin-specific bindings.
- A binding may be created only by direct user action or an accepted routing
  correction. **A Steward may propose one but can never create it.**
- An unbound Project inherits the active Profile for the current View only and
  does not acquire a permanent binding as a side effect.
- Changing or deleting a binding does not move data, merge Profiles, or log a
  person out. It affects future route resolution only.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Project settings, an accepted routing correction, an undo announcement, or the Profile switcher. |
| Visible content | The Project's default binding and any origin-specific bindings, each naming the Profile, its provenance (`user-created` or `accepted-correction`), and when it was created and last used. |
| Allowed actions | Create; edit the Profile or origin scope; delete; inspect what a binding would do; accept or dismiss a Steward proposal. |
| Identity and route | A binding is what allows non-modal cross-Profile routing. Creating one is therefore an identity decision and is treated as such. |
| Preserved data | Bindings are **device-local browser policy** containing opaque local references only. They are portable later only as relinkable policy references and never contain a profile directory, session, cookie, passkey, credential, fingerprint, proxy, or storage export. |
| Durable owner | Browser core owns the binding store. The Runtime never sees Profile identifiers as Project data. |
| Recovery / next state | `none → create → default binding`; `edit → preview → save`; `delete → future routes inherit again`; `Profile deleted → binding shown as broken, never silently re-pointed`. |
| Focus / accessibility | Conventional settings rows, keyboard-operable, with the binding's effect stated in words rather than implied by a Profile chip alone. |

## Required states

- **Unbound** — the default and the common case. Say plainly that the Project
  inherits the active Profile per View and acquires nothing permanent.
- **Default binding set** — one Profile named for the whole Project.
- **Origin-specific bindings** — listed under the default, each with its origin
  scope; overlapping scopes are surfaced as a conflict to resolve.
- **Steward proposal pending** — visible as a proposal with its reasoning, and
  inert until accepted. This is the only agent-originated state on this page.
- **Accepted correction** — a binding created from a routing correction,
  labelled with that provenance so its origin is never mysterious.
- **Edited** — the new scope and target are previewed before saving.
- **Deleted** — future routes fall through to inheritance; no data moves, no
  session ends, no Profile changes.
- **Broken binding** — the referenced Profile no longer exists; shown as broken
  with an explicit repair choice, never re-pointed automatically.

## Boundaries

One Profile per Project is not the model — a Profile serves many Projects.
Never create a binding in bulk, by classifier, by import, or as a side effect of
activating a Project. A binding never carries credentials or storage and never
triggers a migration.

## UX laws

- **Tesler's Law** — the default-plus-origin-overrides model is irreducibly
  two-layered. Render both layers plainly rather than flattening them into a
  list that hides precedence.
- **Miller's Law** — precedence between a default and several origin rules is
  exactly the kind of thing people cannot hold in their head. Show the outcome,
  not just the inputs.
- **Von Restorff Effect** — a Steward *proposal* must look unmistakably
  different from an active binding, because the whole safety property is that
  it is inert until accepted.

## Open challenges

- **B13 — settings density**: does a binding live in Project settings, Profile
  settings, or both?
- **B2 — identity indicator**: bindings are where a Project acquires a
  persistent identity association.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make the policy object that silently authorizes cross-Profile
> routing fully visible, understandable, and correctable.
>
> **Layout.** Two clear layers: one default binding, then origin-specific
> overrides beneath it, with the resulting precedence legible without study.
>
> **Content.** Four states: an unbound Project (the common case — say plainly
> that it inherits per View and acquires nothing permanent); a Project with one
> default binding; a Project with a default plus three origin overrides,
> including two with **overlapping scopes** surfaced as a conflict; and a
> **pending Steward proposal**, inert, with its reasoning.
>
> **Audience.** Someone who wants their client work to always open in the
> client Profile and has no interest in learning a policy model to say so.
>
> **Variations.** Three framings — Project-owned settings, Profile-owned
> settings, and a dedicated bindings surface spanning both. The question is
> which framing makes precedence obvious.
>
> **Must hold.** Unbound is the default and must not look like a misconfiguration.
> A Steward proposes but can **never** create. Bindings hold opaque local
> references only — no directory, session, cookie, passkey, credential,
> fingerprint, or proxy. Deleting a binding moves no data and ends no session.
> A broken binding is shown as broken, never silently re-pointed.

## Contract links

- [state contract](state-contract.md)
- [13 — Project activation and Browser Context](13-project-activation-and-browser-context.md)
- [24 — Saved route rules](24-saved-route-rules.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
