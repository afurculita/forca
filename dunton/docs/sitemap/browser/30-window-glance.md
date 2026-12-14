---
page: 30-window-glance
section: glance
status: proposed
phase: 5
delivery-sequence: 2
---

# 30 — Window Glance

## Purpose

Open an external, OS/protocol, or quick-lookup link in a compact, temporary
browser window, so a short interruption does not force the main Dunton
workspace to the foreground. **Window Glance ships first** of the two Glance
presentations ([Glance charter](../../features/glance/README.md) § In scope).

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | An external application, OS/protocol event, or global quick lookup opens a link and the resolved route is safe ([22](22-external-link-handoff.md)). |
| Visible content | A real browser window, compact: clear origin and URL, navigation controls, close, promote, and its resolved named browsing space with the backing Profile label. Show route rationale only when the resolver, rather than the person, chose the destination. |
| Allowed actions | Read; navigate within it; close; promote to a normal View or same-space split; archive on close; create a narrowly scoped remembered route after seeing the effect. |
| Identity and route | Browser Core resolves one target `contextId` before creating the Window. The Glance Window is bound to that named space for its lifetime. A saved explicit rule may target another named space; an unruled external event uses the selected Profile's General space or asks, never an inferred Project. A Glance is never a way to bypass a Profile conflict or skip a resolver-selected route explanation. |
| Preserved data | Nothing durable. Closing does **not** capture a Resource, classify the page, or write portable Project state. |
| Durable owner | Browser core owns the Glance View, its window, and its lifecycle. |
| Recovery / next state | `open → close → return to source application`; `open → promote → 32`; `open → close → 34 archive`; `duplicate URL → foreground the existing window`. |
| Focus / accessibility | Focus enters the Glance without foregrounding the main workspace. Escape closes when nothing is in progress. Closing returns focus to the originating application, not to a Dunton window. |

## Required states

- **Opened** — a real, ordinary browser window with full navigation security,
  clearly marked as temporary.
- **Main workspace untouched** — the person's Working Set is not joined,
  reordered, or foregrounded by default. This is the whole point.
- **Route explained when needed** — an unchosen route names its destination
  space, backing Profile, rationale, and whether it was one-time or remembered.
  A direct control already labelled with that exact named space is silent.
- **Navigated within** — following links inside a Glance stays inside it and
  therefore in the same exact space; ordinary URL validation, permission,
  download, and phishing safeguards apply unchanged.
- **Closed, untouched** — immediate return to the source context, no prompt.
- **Closed, interactive** — safeguards apply ([33](33-glance-close-safeguards.md)).
- **Promoted** — becomes a normal View or split in the same space
  ([32](32-glance-promotion.md)). A request for another space opens a fresh
  destination Window instead.
- **Overflow** — early releases may cap concurrent Glance windows with a clear
  overflow behavior ([35](35-glance-duplicates-and-overflow.md)).

## Boundaries

A Glance is a browser-host View, not a Scratch Project, a Resource, a second
Project type, or portable DPPS state. Its Window has one immutable Browser
Context and cannot host tabs, panes, or Glances from another space. A space
inherits all storage from its backing Profile; it does **not** isolate its own
cookies, credentials, sessions, extension data, or history from another space
on that same Profile. It never copies any of that state between Profiles. No
AI summary, automatic classification, or automatic promotion happens because a
Glance opened. Dunton for Chrome cannot claim native Window Glance behavior.

## UX laws

- **Law of Prägnanz** — a Glance must read as *provisional* at a glance. Its
  silhouette does the work; if it looks like a normal window, the whole concept
  collapses.
- **Fitts's Law** — close and promote are the two actions taken constantly.
  They must be large, predictable, and reachable without aiming.
- **Zeigarnik Effect** — the person has an unfinished task in another
  application. The Glance must be trivially dismissible so that task closes.
- **Aesthetic–Usability Effect** — this is the product's most shareable moment.
  It is worth real design investment.

## Open challenges

- **B7 — window glance geometry** (primary, configurable): compact centered vs
  corner-docked vs cursor-anchored vs full-height side.
- **B9 — promotion affordance**: promotion is reachable from here.
- **B15 — theme**: a Glance in another Profile is a separate identity-stable
  Window and a strong test of Profile expression.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** A temporary window that answers a question in twenty seconds and
> disappears without a trace — or becomes real work in one action.
>
> **Layout.** Render each geometry beside a source application, at real screen
> scale. The judgement being made is spatial: does this disturb the person?
>
> **Content.** A real article link opened from chat. Show the chrome: origin and
> full URL, navigation, close, promote, its named space and backing Profile,
> and route rationale when it was resolver-selected. Also render a Glance
> running in a **different Profile** from the main window as a separate Window,
> and a Glance whose route was remembered rather than one-time.
>
> **Audience.** Someone who opens 30 links a day from other applications and
> currently accumulates them all as tabs they will never close.
>
> **Variations.** One variation per **B7** option (A/B/C/D). For each, show:
> just opened; mid-read; and the moment before promotion.
>
> **Must hold.** Reads as temporary. Does not foreground the main workspace.
> Origin, named space, and backing Profile are visible. The Window cannot mix
> spaces. Closing creates nothing — no Resource, no classification, no Project
> write. Full ordinary navigation security; a Glance never gets a stronger
> principal.

## Contract links

- [state contract](state-contract.md)
- [22 — External link handoff](22-external-link-handoff.md)
- [32 — Glance promotion](32-glance-promotion.md)
- [34 — Glance Archive](34-glance-archive.md)
- [Glance charter](../../features/glance/README.md)
