---
page: 34-glance-archive
section: glance
status: proposed
phase: 5
delivery-sequence: 2
---

# 34 — Glance Archive

## Purpose

Give closed or expired **Window** Glances a local, space-exact recovery surface,
so dismissing a provisional link is not a destructive act. The archive is
browser-local and user-retained. It is not Project state, not a Working Set,
and not a bookmark system.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A Window Glance is closed or expires; or the person opens the archive to recover something. |
| Visible content | Recently closed Window Glances with title, origin, their named space and backing Profile label, and when they closed. Retention settings are visible here, not buried. |
| Allowed actions | Restore into a Window Glance; promote directly to a normal View; remove an entry; clear the archive; change retention. |
| Identity and route | A record carries an opaque Browser-Core-local source `contextId`. Restore targets that exact named space if it remains available; temporary unavailability suspends the entry. It never substitutes another space or Profile. Permanent Profile deletion destroys the matching records. |
| Preserved data | Browser-local records only: URL, title, origin, opaque context reference, timestamps. The user-facing Profile label is derived by Browser Core, not portable Project data. **No page body, cookies, form values, credentials, or media.** Archive records never create a DPPS Resource and never sync. |
| Durable owner | Browser core owns the archive and its retention. |
| Recovery / next state | `closed → archived → restore or expire`; `restore → fresh load in a Window Glance bound to the original space`; `retention elapsed → removed`; `space unavailable → suspended`; `Profile deleted → destroyed`. |
| Focus / accessibility | A conventional list surface: keyboard-navigable rows, labelled actions, announced restore, and focus into the restored window. |

## Required states

- **Empty** — the normal state for a new person; explain what would appear
  here and that nothing is collected beyond closed Glances.
- **Populated** — grouped by recency, each entry naming its space and backing
  Profile without implying that the space has separate storage.
- **Restored** — opens as a **fresh load**, not a resurrected session. The UI
  must not imply that scroll position, input, or login state came back.
- **Promoted from archive** — allowed, and equally a fresh load
  ([32](32-glance-promotion.md)).
- **Retention configured** — the person sets how long entries are kept; the
  current setting is legible at a glance.
- **Expired / cleared** — removal is immediate and total; there is no shadow
  copy.
- **Space temporarily unavailable** — the entry is visibly suspended and not
  offered as an opening target. It may return only if that exact Profile and
  context return.
- **Profile deleted** — deletion preflight names the affected archive entries;
  confirmation destroys them. There is no unrestorable Profile-derived archive
  tombstone and no silent re-home.

## Boundaries

The archive is not browsing history, not analytics, not a reading list, and not
a portable format. It is not synchronized across devices and never becomes one
— the charter lists cross-device live-state sync and a persistent portable
archive format as explicit non-goals. Inline Glances are not archived; only
Window Glances are. Nothing in the archive is model context. Its opaque local
context reference is not exposed to the Runtime, Steward, DPPS, exports, or
automatic routing.

## UX laws

- **Zeigarnik Effect** — the archive exists so that dismissing a link is not a
  decision. Knowing recovery is possible is what makes closing feel free.
- **Serial Position Effect** — recency is the only ordering that matters here;
  people look for the thing they just closed.
- **Aesthetic–Usability Effect** — an empty archive is the normal state and
  deserves a designed empty state rather than a blank panel.

## Open challenges

- **B13 — settings density**: retention controls belong to whichever settings
  register won.
- **B4 — list grammar**: the archive inherits the switcher's list vocabulary.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make closing a Glance a free action by making recovery obvious,
> without the archive becoming a second reading list.
>
> **Layout.** A light, recency-ordered list. Retention settings visible on the
> surface, not buried in a preferences tree.
>
> **Content.** Empty (the common state, designed deliberately); 6 entries
> across two Profiles and several named spaces, each showing its backing
> Profile; and a Profile-deletion preflight that names the archive entries it
> will permanently destroy rather than silently re-home.
>
> **Audience.** Someone who closed something ten minutes ago and now wants it
> back, and who would otherwise have kept it open "just in case" forever.
>
> **Variations.** Three placements — a panel in the Project rail; a surface in
> settings; a transient recently-closed popover from the chrome. The question
> is how discoverable it should be without inviting hoarding.
>
> **Must hold.** Records store URL, title, origin, an opaque Browser-Core-local
> context reference, and timestamps only — **no page body, cookies, form
> values, credentials, or media**. A restore is a **fresh load** in the exact
> source space and the UI must not imply otherwise. Only Window Glances are
> archived. Never syncs, never becomes portable, never becomes model context.

## Contract links

- [state contract](state-contract.md)
- [30 — Window Glance](30-window-glance.md)
- [33 — Glance close safeguards](33-glance-close-safeguards.md)
- [Glance charter](../../features/glance/README.md)
