---
page: 43-per-profile-isolation
section: identity-management
status: proposed
phase: 5
delivery-sequence: 3
---

# 43 — Per-Profile isolation

## Purpose

Make isolation visible. Storage, permissions, extensions, downloads, history,
cache, service workers, and session-restore state must remain isolated by
Profile ([product/09](../../product/09-browser-contexts-and-routing.md) §
Browser-only requirements) — and a person must be able to *see* that this is
true, because an invisible guarantee is indistinguishable from an absent one.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Opening Profile settings, a storage or privacy surface, or any list that could plausibly span Profiles (downloads, history, permissions, extensions). |
| Visible content | The Profile every listed item belongs to; what is isolated; storage usage per Profile; and the explicit statement that no listed surface aggregates across Profiles. |
| Allowed actions | Inspect per-Profile storage; clear data for one Profile; manage that Profile's permissions and extensions; delete the Profile. |
| Identity and route | Every surface here is scoped to exactly one Profile. Switching the scope is an explicit act, never a filter toggle that makes cross-Profile aggregation look available. |
| Preserved data | All of it is browser-local Profile storage. None of it is Project data, and none of it enters DPPS. |
| Durable owner | Browser core owns every isolation boundary listed here. |
| Recovery / next state | `inspect → clear one type → confirmed`; `delete Profile → named consequences → broken bindings surfaced in 40`. |
| Focus / accessibility | Conventional settings surfaces; the Profile scope is stated in text at the top of every list, not implied by an icon in a corner. |

## Required states

- **Scoped list** — every list names its Profile. There is no "all Profiles"
  view for cookies, sessions, passwords, or storage.
- **Storage usage** — per Profile, per type, understandable without a
  developer's vocabulary.
- **Clear data** — scoped to one Profile and one set of types, confirmed, with
  the consequences named (you will be signed out of X).
- **Permissions** — site permissions are per Profile; the same site may hold
  different grants in different Profiles and that is correct, not a bug to
  reconcile.
- **Extensions** — per Profile ([05](05-extension-compatibility.md)).
- **Service workers and cache** — isolated and inspectable per Profile.
- **Session restore** — restores into the originating Profile; never
  cross-assigns.
- **Profile deletion** — names exactly what is destroyed and which bindings and
  archive entries break.

## Boundaries

No surface in this product aggregates cookies, sessions, credentials, or
storage across Profiles — not for the person, not for a Run, not for a local
integration, and not for an MCP tool. Dunton will not provide a general API
that enumerates raw browser storage or exports a user session. Per-Profile
network settings are out of MVP scope; if ever introduced they must be
explicitly user-supplied, visibly active, and separately reviewed.

## UX laws

- **Law of Common Region** — isolation is a containment idea, and containment
  is what bounded regions communicate. Use the boundary literally.
- **Jakob's Law** — privacy and storage settings have strong conventions.
  Deviating here reads as hiding something.
- **Aesthetic–Usability Effect, inverted** — a settings surface that looks
  designed but obscures scope is worse than a plain one that states it. Clarity
  outranks polish on this page.

## Open challenges

- **B13 — settings and isolation density** (primary): global tree with a scope
  selector vs per-Profile surface vs inline-in-context.
- **B2 — identity indicator**: every list here must state which Profile it
  belongs to.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make isolation *visible*, because an invisible guarantee is
> indistinguishable from an absent one.
>
> **Layout.** Every list states its Profile scope **in text at the top**, not by
> an icon in a corner. Render the case that tempts designers most — a downloads
> or permissions list — and show why there is no "all Profiles" option.
>
> **Content.** Per-Profile storage usage by type; site permissions where the
> same site holds **different grants in two Profiles** (correct, not a conflict
> to reconcile); service workers and cache; extensions; and a **clear data**
> confirmation naming its consequences ("you will be signed out of…"). Also the
> Profile-deletion flow naming broken bindings and archive entries.
>
> **Audience.** A privacy-conscious person who will look for the aggregate view
> specifically to check that it does not exist.
>
> **Variations.** One variation per **B13** option. For each, answer visually:
> how do I know which Profile I am looking at, without reading carefully?
>
> **Must hold.** No cross-Profile aggregate of cookies, sessions, passwords, or
> storage — not for a person, a Run, a local integration, or an MCP tool.
> Different grants per Profile are correct. Per-Profile network settings are
> out of MVP scope.

## Contract links

- [state contract](state-contract.md)
- [05 — Extension compatibility](05-extension-compatibility.md)
- [41 — Profile groups and resume](41-profile-groups-and-resume.md)
- [53 — Brokered browser actions](53-brokered-browser-actions.md)
- [Permissions, security, and egress](../../architecture/05-permissions-security-and-egress.md)
