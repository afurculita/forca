---
page: 32-glance-promotion
section: glance
status: proposed
phase: 5
delivery-sequence: 2
---

# 32 — Glance promotion

## Purpose

Turn a provisional page into real work without losing what the person already
did to it. Promotion **moves the existing live browser page only within its
named browsing space** to a normal View or split whenever the host can preserve
its state. A request for another space opens a fresh destination Window; it
never reparents the live page. This is the hardest host requirement in this
folder, and the one most likely to expose a weakness in the `BrowserHost`
contract.

## What must survive

The charter names the set explicitly. Promotion preserves, or says it cannot:

- Profile and session
- redirect state and history
- scroll position
- unsaved typed input
- media state

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person promotes a Window or Inline Glance to a normal View or split. |
| Visible content | The destination named space, backing Profile, and placement; and — when state cannot be preserved — exactly what would be lost, **before** it is lost. |
| Allowed actions | Promote to a normal View; promote to a split beside the source; explicitly open a fresh copy in another named space; cancel and keep glancing. |
| Identity and route | Live promotion preserves the Glance's exact `contextId`; its destination is therefore in the same Window or another Window bound to that same space. Choosing another space is a new RoutePlan and fresh open, not a live move. |
| Preserved data | Promotion is a View operation. **Durable capture stays explicit and separate** — a promoted page is not a Resource until the person captures it. |
| Durable owner | Browser core owns the page move; the Runtime owns any later capture. |
| Recovery / next state | `same-space promote → live page moved → normal View`; `other-space open → fresh page → source Glance remains`; `cannot preserve → say so → person decides → reload or cancel`; `cancel → the Glance continues untouched`. |
| Focus / accessibility | Focus follows the promoted page. The state-loss warning is a real decision point, announced and keyboard-operable, never a toast that appears after the fact. |

## Required states

- **Clean promotion** — the live page moves; nothing is lost; no dialog.
- **Promotion to split** — the source View stays; both panes remain in the
  same named space ([15](15-splits-and-layout.md)).
- **State-loss warning** — the host cannot move the live page. Name what would
  be lost (typed input, login flow, media, redirect chain) and let the person
  choose. **A fallback reload is visible and can never silently discard typed
  input or a login flow.**
- **Another-space request** — Browser Core creates a fresh destination Window
  in the selected named space. It does not move or copy live session, redirect,
  history, scroll, input, or media state. A direct control labelled with that
  exact target is silent; an unchosen resolved route uses the normal route
  explanation and undo contract.
- **Promotion declined** — the Glance continues exactly as it was.
- **Promotion after archive restore** — a restored Window Glance
  ([34](34-glance-archive.md)) is a fresh load, and the UI must not imply
  otherwise.

## Boundaries

Promotion never captures, classifies, or writes to a Project. It never
authenticates, replays a credential, or reconstructs a session that the host
could not carry across. It cannot turn a Window into a multi-space Window or
partition Profile state between spaces. There is no automatic promotion: a page
becomes work because a person said so.

## UX laws

- **Peak–End Rule** — promotion is the moment a provisional thing becomes real
  work. Designed well it is the product's most satisfying interaction; designed
  badly it is where people lose a half-written form.
- **Law of Continuity** — the live page should appear to *move*, not to
  reload. Any visual discontinuity implies state was lost even when it was not.
- **Postel's Law** — accept promotion from any Glance state; be strictly
  conservative about claiming state survived.

## Open challenges

- **B9 — promotion affordance** (primary): drag to strip/rail vs explicit
  control vs keyboard-only.
- **B11 — split controls**: promote-to-split shares the split grammar.
- **B7/B8 — glance geometry**: promotion must feel native to whichever
  presentation won.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Turn a provisional page into real work while visibly preserving
> everything the person already did to it — and being honest, in advance, when
> that is impossible.
>
> **Layout.** Render same-space promotion as a **transition**, not two static
> frames. The live page moving into a strip or rail inside the same
> identity-stable Window is the idea being tested. A different-space choice is
> a separate Window, not a transition.
>
> **Content.** Three cases: (1) clean promotion of a read-only article; (2)
> promotion to a split beside the source; (3) **the state-loss warning** — a
> page with a half-completed form and an active login flow, where the host
> cannot move the live page. For case 3, name exactly what would be lost before
> it is lost.
>
> **Audience.** Someone who has previously lost a long form to a browser being
> clever about windows.
>
> **Variations.** One variation per **B9** option. Render case 3 for every
> variation — the warning is the hard part and must not be an afterthought in
> any of them.
>
> **Must hold.** The live page moves only within its named space whenever the
> host can carry Profile, session, redirect state, history, scroll, input, and
> media. A different-space choice opens a fresh copy and leaves the Glance
> intact. When same-space transfer cannot preserve state, the warning is a real
> decision point, never a toast after the fact. Promotion captures nothing;
> durable capture stays explicit and separate. There is no automatic promotion.

## Contract links

- [state contract](state-contract.md)
- [30 — Window Glance](30-window-glance.md)
- [31 — Inline Glance](31-inline-glance.md)
- [15 — Splits and layout](15-splits-and-layout.md)
- [Glance charter](../../features/glance/README.md)
