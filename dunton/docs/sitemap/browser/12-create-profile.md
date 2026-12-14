---
page: 12-create-profile
section: project-and-profile-context
status: proposed
phase: 5
delivery-sequence: 1
---

# 12 — Create a Profile

## Purpose

Create a separate identity **at the moment it matters** — when a person is
about to sign in to a different account — rather than as a setup step. The new
Profile is persistent and empty by default. This page exists to prevent the
single most damaging modelling error available to this product: minting one
Profile per Project to imitate a workspace feature.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person is about to sign in to a different account, creates a named space that needs another Profile, or explicitly chooses **Open in another Profile**. |
| Visible content | A short three-way choice: continue in the current named space/Profile, choose an existing Profile and create/select its General space, or create a Profile. Creation asks for a name and an optional group. |
| Allowed actions | Continue in the current named space; choose an existing Profile and its General space; create with a name and group; cancel and continue unchanged. |
| Identity and route | Creating a Profile creates its empty named General space, but never a Project space or origin-to-space rule. Project association is a separate, explicit act ([40](40-profile-binding-manager.md)). |
| Preserved data | The new Profile is **empty**: no cookies, passwords, extensions, permissions, history, or network settings are copied from any other Profile. |
| Durable owner | Browser core owns Profile creation and storage. |
| Recovery / next state | `offered → current space → continue`; `offered → existing → General space`; `offered → create → named General space`; `cancel → nothing changed`. |
| Focus / accessibility | A short, keyboard-first decision. Focus enters the choice, the name field is labelled, and the outcome is announced. It never blocks the current page's content behind a modal longer than the decision takes. |

## Required states

- **Offered at the sign-in moment** — the choice appears where the consequence
  is, not in a settings tree the person has to go find.
- **Continue in current named space** — the default path and a single action
  away; it names the current space and backing Profile.
- **Choose existing** — lists Profiles with groups and their named General
  spaces. It does not use or expose account/session state as routing evidence.
- **Create** — name required, group optional; the empty-by-default guarantee is
  stated in the UI, not just in this document.
- **Answers, pre-answered** — one line in the create step: "Answers off ·
  Change". Change opens the separate Answers choice
  ([08](08-browser-shape.md), [ADR-0034](../../decisions/ADR-0034-browser-shape.md)
  item 22). There is no preset. The new Profile's spaces start as plain
  browsers; "Set up this space…" picks a kit later, per space. The person can
  create without touching it. The new Profile never copies another Profile's
  AI values.
- **Created** — the person lands in the new Profile's General space with the
  Project unchanged. A Project space is created later only by explicit choice.
- **Cancelled** — no Profile, no binding, no navigation change.

## Boundaries

Never create a Profile automatically, in bulk, or as a side effect of creating
or activating a Project. Never offer to copy sessions, cookies, passwords, or
extensions from another Profile as part of creation — migration is a separate,
explicit, reviewable flow ([42](42-profile-import-assistant.md)). A Profile
created here carries no fingerprint, proxy, or anti-detection configuration;
those are out of contract for the entire product.

## UX laws

- **Hick's Law** — exactly three options, offered at the exact moment of need.
  A fourth option or an earlier prompt both degrade this.
- **Zeigarnik Effect** — the person is mid-task (about to sign in). The
  decision must be short enough that the interrupted task survives it.
- **Doherty Threshold** — creation must complete fast enough that the person
  returns to the sign-in they were attempting without losing the thread.

## Open challenges

- **B2 — identity indicator**: the new Profile's identity is established here;
  naming and icon assignment happen at creation.
- **B14 — onboarding register**: this is onboarding's counterpart — setup that
  happens during work rather than before it.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Offer a separate identity precisely when a person is about to need
> one, as a short in-flow decision rather than a settings journey.
>
> **Layout.** Anchored to the moment: a sign-in page is visible behind the
> decision. **Do not** render this as a settings screen — that framing is the
> failure mode this page exists to prevent.
>
> **Content.** The three-way choice (continue in current named space / choose
> existing / create),
> then the create step with name, optional group, and one pre-answered Answers
> line ("Answers off · Change"). State the
> empty-by-default guarantee in the UI itself: no cookies, passwords,
> extensions, permissions, or network settings are copied.
>
> **Audience.** Someone about to sign into a second work account who has
> previously solved this with an incognito window and regretted it.
>
> **Variations.** Three framings — an omnibox-anchored sheet, a centred
> decision card, and an inline strip above the page. Show each with the sign-in
> page visibly behind it.
>
> **Must hold.** Creating a Profile creates only its empty General space; it
> does **not** bind it to the active Project. Never offer to copy sessions or
> credentials here. Cancelling changes nothing. Never create a Profile
> automatically or one-per-Project.

## Contract links

- [state contract](state-contract.md)
- [11 — Browsing spaces and Profile management](11-browsing-spaces-and-profile-management.md)
- [42 — Profile import assistant](42-profile-import-assistant.md)
- [Browser contexts and routing](../../product/09-browser-contexts-and-routing.md)
