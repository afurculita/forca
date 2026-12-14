---
page: 13-project-activation-and-browser-context
section: project-and-profile-context
status: proposed
phase: 5
delivery-sequence: 1
depends-on: browser-contracts persistent-context, RoutePlan, Window-containment, and Profile-loss proof (ADR-0012)
---

# 13 — Project activation and named browsing spaces

## Purpose

Turn "the person chose a Project" into "a View is open in a named browsing
space, under the right Profile, in an identity-stable Window." A named space is
the user-visible projection of an existing local Browser Context, not a fifth
durable Project primitive. This page remains blocked on proving that seam
against a real browser host so a Project association can never be mistaken for
a storage or identity context.

## The contract defect this page fixes

A Project is not a container. Modelling `"project"` as a kind of Browser
Context invites exactly the collapse ADR-0012 forbids. The normative browser
read model must separate *what kind of container this is*, whether it is
eligible to persist as a human space, and *which Project it is associated
with*:

```ts
type BrowserContextKind = "profile-backed" | "disposable" | "restricted";

type BrowserContextSummary =
  | {
      id: string;
      kind: "profile-backed";
      profileId: string;
      projectId: string | null;
      leaseId: null;
      persistent: true;
    }
  | {
      id: string;
      kind: "profile-backed";
      profileId: string;
      projectId: string | null;
      leaseId: null;
      persistent: false;
    }
  | {
      id: string;
      kind: "disposable";
      profileId: null;
      projectId: string | null;
      leaseId: null;
      persistent: false;
    }
  | {
      id: string;
      kind: "restricted";
      profileId: string;
      projectId: string | null;
      leaseId: string;
      persistent: false;
    };

type ProjectBrowsingSpace = Extract<
  BrowserContextSummary,
  { kind: "profile-backed"; persistent: true }
> & { projectId: string };

function isProjectBrowsingSpace(
  context: BrowserContextSummary,
): context is ProjectBrowsingSpace {
  return (
    context.kind === "profile-backed" &&
    context.persistent === true &&
    context.projectId !== null
  );
}
```

`persistent: false` is the normative off-the-record/private distinction. It is
not a comment-level convention: a Profile-derived context can qualify as a
Project browsing space only when `persistent` is true. `leaseId` is absent from
the predicate because the discriminated contract already establishes it.

A **Project browsing space** is a persistent Profile-backed Context with a
non-null `projectId`; a **General browsing space** is a persistent
Profile-backed Context with `projectId: null`. `projectId` is an association.
It confers no storage, no identity, and no partition. A Profile serves many
Projects; a Project never silently creates or switches a Profile. Profiles
isolate; spaces organize. Spaces under the same Profile share its cookies,
sessions, history, passwords, extensions, permissions, and other storage.
A space is 1:1 with Browser Context and 1:N with Windows and Views. A
persistent Context's Profile and Project association are immutable for its
lifetime; repair or reassignment creates another Context.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person activates a Project from the switcher, Project Home, a route resolution, a selected Thread, or session restore. |
| Visible content | The Project being activated, the named space and backing Profile it will use, whether an eligible web or Thread tab instance is being focused/restored or created in a target-space Window, and the rationale when the resolver selected it. |
| Allowed actions | Activate a labelled space; cancel; choose another existing space; choose a Profile to create the Project's first space; open the binding that produced a route; undo an unchosen resolved route. |
| Identity and route | Project resume selects one last-active usable Project browsing space, or an explicit user-visible default. A direct named-space choice is silent. If there is no Project space, activation asks for a Profile and creates one only after that choice; it never inherits the active Profile. |
| Preserved data | The Project record is unchanged by activation. Context identity, eligibility, and View geometry are browser-local. |
| Durable owner | Browser core owns Browser Context lifecycle, Window containment, and Profile derivation; the Runtime owns the Project record and validates Project policy independently. `authority` is `both`. |
| Recovery / next state | `activate → focus/restore target-space Window`; `no eligible View → create in selected space`; `no Project space → choose Profile → create named space`; `Thread continuation unavailable → preserve the reference → offer an external normal tab`; `resolver-selected identity change → announce or ask`; `Context unavailable → explain → repair or offer Glance/Scratch`. |
| Focus / accessibility | Activation moves focus into the focused, restored, or created target-space View. A labelled space selection communicates the deliberate target; an unchosen resolver-selected Profile change is announced separately. |

## Required states

- **Restore eligible View** — the ordinary case; the previous View comes back
  in its own named space and target-space Window.
- **Create new View** — no eligible View exists; one is created in the selected
  named space. Browser Core does not insert it into a Window from another
  space, even when the backing Profile is the same.
- **First Project use** — the Project has no named space. Ask the person to
  select a Profile, then create its first persistent Project space. The person
  may instead explicitly choose ordinary browsing in a named General space.
- **Last-active or default space** — the Project has several usable Project
  spaces; the switcher visibly names the resume target before a silent
  activation.
- **Direct named-space activation** — focuses or opens the target-space Window
  silently, including across Profiles, because the control named the choice.
- **Resolver-selected cross-Profile activation** — announced with an immediate
  undo because the resolver, not the person, chose the target space.
- **Ambiguous resolution** — ask, or open in Glance/Scratch. Never guess an
  identity.
- **Disposable / restricted Context** — a Run's container, never a person's;
  visibly distinct and carrying its lease
  ([50](50-run-browser-context.md)).
- **Context unavailable** — the Profile or container cannot be opened; explain
  repair, a safe Glance/Scratch alternative, or an explicit new-space choice;
  never fall back to an arbitrary identity.

## Boundaries

A Project must never become a browser Profile, a storage partition, or a cookie
container. Activation never creates a Profile, never creates a binding, never
copies a session, and never exposes cookies or storage to another Project.
Project membership is not a partition — this is the invariant every other
routing page depends on.

Every human Browser Window is bound to exactly one persistent Browser Context
for its lifetime. Every tab, pane, split, and Inline Glance in it has that exact
Context. A new space, a wrong-Profile repair, or a cross-space comparison opens
another Window; it never rebinds the current Window or re-parents a live View.
The space label always includes the backing Profile so spatial organization is
never misread as storage isolation.

## UX laws

- **Law of Common Region** — a Window's shared region now communicates a true
  fact: every View inside it has one Browser Context. Use space and Profile
  labels so the region is not misread as a separate storage partition.
- **Doherty Threshold** — activation is the moment "Projects are places" is
  either true or false. Restoration must feel like arriving, not loading.
- **Tesler's Law** — the Profile/Project/space/View distinction is irreducible
  complexity. Absorb it in chrome and a named-space launcher, so the person
  never has to reason about four concepts to open a page.

## Open challenges

- **B2 — identity indicator** (safety-bound): activation is when a target
  space and backing Profile must be most legible.
- **B1 — shell geometry**: where a restored View appears depends on the shell.
- **B10 — lease visibility**: the restricted-Context case shares this page's
  container vocabulary.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Render the moment a Project becomes a place — a View open in the
> right named space, under the right identity, in its own Window — and make the
> resolution states visually distinct.
>
> **Layout.** Full window. Show the resolution outcome in the chrome, not in a
> dialog, except where the contract requires asking.
>
> **Content.** Render all five: (1) a Project whose last-active named space is
> resumed silently because the control names it; (2) a Project with several
> spaces and an explicit default; (3) first Project use, choosing a Profile
> before creating a space; (4) a resolver-selected cross-Profile route,
> announced with undo; (5) ambiguity, which asks or opens in Glance/Scratch.
> Also render a `disposable` and a `restricted` Browser Context so a Run's
> container is unmistakable from a person's.
>
> **Audience.** Someone who must never accidentally act as the wrong identity,
> and who will not tolerate a confirmation dialog on every Project open.
>
> **Variations.** Three treatments for expressing "which named space and
> backing Profile am I in" — chrome-level, tab-level, and window-frame-level.
> Show each across all resolution outcomes. A treatment that mixes two spaces
> in one tab strip or split fails.
>
> **Must hold.** A Project's first use never inherits the active Profile. A
> Project never becomes a Profile, a partition, or a cookie container; spaces
> on the same Profile share its storage. A human Window is bound to one named
> space for its lifetime. A Run context is distinguishable from a person's View
> without relying on colour.

## Contract links

- [state contract](state-contract.md)
- [10 — Project switcher](10-project-switcher.md)
- [11 — Browsing spaces and Profile management](11-browsing-spaces-and-profile-management.md)
- [20 — RoutePlan resolution](20-routeplan-resolution.md)
- [40 — Space binding manager](40-profile-binding-manager.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [Browser-first platform](../../architecture/07-browser-first-platform.md)
