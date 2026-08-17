---
page: 13-project-activation-and-browser-context
section: project-and-profile-context
status: proposed
phase: 5
delivery-sequence: 1
depends-on: browser-contracts BrowserContextKind and RoutePlan proof (ADR-0012)
---

# 13 — Project activation and Browser Context

## Purpose

Turn "the person chose a Project" into "a View is open in the right container
under the right identity." The current drafted `BrowserHost` contract carries
ADR-0012's corrected `BrowserContextKind` and explicit Project association;
this page remains blocked on proving that seam against a real browser host so a
Project association can never be mistaken for a storage or identity context.

## The contract defect this page fixes

A Project is not a container. Modelling `"project"` as a kind of Browser
Context invites exactly the collapse ADR-0012 forbids. The corrected shape
separates *what kind of container this is* from *which Project it is associated
with*:

```ts
type BrowserContextKind = "profile-backed" | "disposable" | "restricted";

type BrowserContext = {
  id: string;
  kind: BrowserContextKind;
  profileId: string | null;   // null only for a disposable Run context
  projectId: string | null;   // association, never ownership or partition
  leaseId: string | null;     // present only for "restricted"
};
```

`projectId` is an association. It confers no storage, no identity, and no
partition. A Profile serves many Projects; a Project never silently creates or
switches a Profile.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person activates a Project from the switcher, Project Home, a route resolution, a selected Thread, or session restore. |
| Visible content | The Project being activated, the Profile it will resolve to, whether an eligible web or Thread tab instance is being restored or created in a local View, and the rationale when either differs from the current state. |
| Allowed actions | Activate; cancel; choose a different Profile; open the binding that produced the resolution; undo immediately after. |
| Identity and route | Resolution order: explicit user choice → the Project's default Profile Binding → the active Profile for this View. An unbound Project inherits the active Profile **for the current View only** and does not acquire a permanent binding as a side effect. |
| Preserved data | The Project record is unchanged by activation. Context identity, eligibility, and View geometry are browser-local. |
| Durable owner | Browser core owns Browser Context lifecycle and Profile resolution; the Runtime owns the Project record and validates Project policy independently. `authority` is `both`. |
| Recovery / next state | `activate → restore eligible View`; `no eligible View → create in resolved Profile`; `Thread continuation unavailable → preserve the reference → offer an external normal tab`; `would change identity → announce or ask`; `Context unavailable → explain → offer Glance or Scratch`. |
| Focus / accessibility | Activation moves focus into the restored or created View. A Profile change is announced separately from the Project change. |

## Required states

- **Restore eligible View** — the ordinary case; the previous View comes back
  in its own Context.
- **Create new View** — no eligible View exists; one is created in the resolved
  Profile and the resolution is legible.
- **Unbound Project** — inherits the active Profile for this View. The UI must
  make clear this is inheritance, not a binding.
- **Bound Project, same Profile** — silent about identity, because identity did
  not change.
- **Bound Project, different Profile** — announced with an immediate undo; an
  explicit user-created binding is the only non-modal cross-Profile path.
- **Ambiguous resolution** — ask, or open in Glance/Scratch. Never guess an
  identity.
- **Disposable / restricted Context** — a Run's container, never a person's;
  visibly distinct and carrying its lease
  ([50](50-run-browser-context.md)).
- **Context unavailable** — the Profile or container cannot be opened; explain
  and offer a safe alternative rather than falling back to an arbitrary
  identity.

## Boundaries

A Project must never become a browser Profile, a storage partition, or a cookie
container. Activation never creates a Profile, never creates a binding, never
copies a session, and never exposes cookies or storage to another Project.
Project membership is not a partition — this is the invariant every other
routing page depends on.

## UX laws

- **Law of Common Region** — a Browser Context is a container, and containment
  is exactly what Gestalt grouping communicates well. Use it, but never let a
  shared region imply a shared identity.
- **Doherty Threshold** — activation is the moment "Projects are places" is
  either true or false. Restoration must feel like arriving, not loading.
- **Tesler's Law** — the Profile/Project/Context/View distinction is
  irreducible complexity. Absorb it in the *chrome*, so the person never has to
  reason about four concepts to open a page.

## Open challenges

- **B2 — identity indicator** (safety-bound): activation is when identity most
  often changes.
- **B1 — shell geometry**: where a restored View appears depends on the shell.
- **B10 — lease visibility**: the restricted-Context case shares this page's
  container vocabulary.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Render the moment a Project becomes a place — a View open in the
> right container under the right identity — and make the four states of that
> resolution visually distinct.
>
> **Layout.** Full window. Show the resolution outcome in the chrome, not in a
> dialog, except where the contract requires asking.
>
> **Content.** Render all four: (1) unbound Project inheriting the active
> Profile for this View; (2) bound Project, same Profile — silent; (3) bound
> Project, different Profile — announced with undo; (4) ambiguous — asks, or
> opens in Glance/Scratch. Also render a `disposable` and a `restricted`
> Browser Context so a Run's container is unmistakable from a person's.
>
> **Audience.** Someone who must never accidentally act as the wrong identity,
> and who will not tolerate a confirmation dialog on every Project open.
>
> **Variations.** Three treatments for expressing "which container am I in" —
> chrome-level, tab-level, and window-frame-level. Show each across all four
> resolution outcomes.
>
> **Must hold.** Inheritance is visibly *not* a binding. A Project never becomes
> a Profile, a partition, or a cookie container. A Run context is
> distinguishable from a person's View without relying on colour.

## Contract links

- [state contract](state-contract.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [40 — Profile Binding manager](40-profile-binding-manager.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [Browser-first platform](../../architecture/07-browser-first-platform.md)
