---
page: 04-ordinary-browsing-quality
section: shell-foundation
status: proposed
phase: 5
---

# 04 — Ordinary browsing quality

## Purpose

Specify the unglamorous browser behaviors Dunton must get right before any of
its distinctive ideas matter: navigation, pop-ups, downloads, history,
permission prompts, error pages, and session restore. Proof gate C requires a
prototype to demonstrate normal browsing quality *before* a Chromium fork is
funded, and this page is what that gate is measured against.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Any ordinary browsing action: navigate, open a pop-up, download a file, grant a site permission, restore a session, or hit a network or certificate error. |
| Visible content | Familiar browser affordances, plus this Window's named Project or General space and backing Profile wherever a consequence is at stake. |
| Allowed actions | Everything a person expects from a browser, with no Dunton-specific precondition. |
| Identity and route | Every site permission prompt, credential use, and download names the backing Profile it applies to. A Window has one immutable Browser Context, so its tab strip cannot mix spaces. A pop-up resolves a RoutePlan like any other navigation — pop-ups are not an exemption. When a host event supplies only a backing Profile, Browser Core uses that Profile's General space or asks. |
| Preserved data | History, downloads, cache, cookies, service workers, and session-restore state are Profile-scoped browser storage. None of it enters a Project or DPPS without an explicit capture. |
| Durable owner | Browser core, entirely. The Runtime is not consulted for ordinary browsing and its absence must not degrade it. |
| Recovery / next state | Network, DNS, and certificate errors use plain language and a safe retry. A crashed tab restores into its prior Window and Browser Context without losing the named space or backing Profile. |
| Focus / accessibility | Platform-standard keyboard model, focus order, and screen-reader behavior. Dunton additions never displace a browser shortcut a person already knows. |

## Required states

- **Navigation** — load, redirect, back/forward, stop, reload, and history
  traversal behave conventionally within this Window's resolved Browser
  Context.
- **Pop-up** — resolves a route before opening; a blocked pop-up is visible and
  recoverable, never silently dropped.
- **Download** — names the Profile and destination; an in-progress download is
  a close safeguard elsewhere in this folder
  ([33](33-glance-close-safeguards.md)).
- **Permission prompt** — the origin and the Profile are both named before the
  person decides. A grant applies to one Profile only.
- **History** — Profile-scoped and searchable; Project attribution is an
  additive later layer ([60](60-project-aware-history.md)), never a
  precondition.
- **Error pages** — factual, actionable, and free of Dunton branding
  ceremony.
- **Session restore** — restores each Window's tabs into that Window's prior
  Browser Context. A restore never silently changes identity or combines tabs
  from distinct named spaces.
- **Runtime unavailable** — every state on this page is unaffected.

## Boundaries

No Project semantics are required to browse: a Profile's named General space
is the explicit ordinary-browsing fallback. No capture, classification,
suggestion, or model call happens because a page loaded. Nothing here is a
place to introduce ambient AI: the assistant surfaces are elsewhere and are
always user-invoked. A named space organizes Windows; it does not partition the
Profile's history, cookies, sessions, extensions, permissions, or storage.

## UX laws

- **Jakob's Law** — the governing law of this page. Every state here should be
  boring and immediately recognizable. Novelty is a defect.
- **Doherty Threshold** — interactions must stay under ~400ms of perceived
  response. Route resolution runs before navigation, so it is directly in this
  budget and must never make the browser feel slower than the one it replaces.
- **Postel's Law** — accept the messy real web liberally; be conservative and
  precise in error pages.

## Open challenges

- **B1 — shell geometry**: this page is where a distinctive shell either
  survives contact with ordinary use or does not.
- **B15 — theme and density**: ordinary states are where theme legibility is
  actually tested.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Prove visually that Dunton Browser is an ordinary, excellent
> browser before it is a distinctive one. This is proof gate C rendered.
>
> **Layout.** The winning shell from Round 1, unmodified. Do not introduce new
> chrome for this round — the point is that nothing new is needed.
>
> **Content.** Render each of: a normal page load; a blocked pop-up; a download
> in progress and complete; a site permission prompt naming its backing
> Profile; a certificate error; a DNS error; and session restore after a crash.
>
> **Audience.** A skeptical browser reviewer looking for the seams where a new
> browser is worse than Chrome.
>
> **Variations.** Not variations of concept here — variations of **condition**:
> each state in dark and light, at compact and comfortable density, and at the
> narrowest supported width.
>
> **Must hold.** No Dunton branding ceremony on error pages. Every permission
> prompt names its backing Profile. One Window contains tabs from exactly one
> named space. No ambient AI affordance anywhere in these states. Every state
> must work with the Runtime unavailable.

## Contract links

- [state contract](state-contract.md)
- [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md)
- [Extension versus browser capabilities](../../product/06-extension-vs-browser-capabilities.md)
- [Implementation sequence — proof gate C](../../roadmap/00-implementation-sequence.md)
