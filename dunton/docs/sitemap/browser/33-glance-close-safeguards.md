---
page: 33-glance-close-safeguards
section: glance
status: proposed
phase: 5
delivery-sequence: 2
---

# 33 — Glance close safeguards

## Purpose

A Glance is designed to be closed casually, which is exactly why closing must
not destroy work. A page with meaningful in-progress state is never silently
discarded or auto-archived ([Glance charter](../../features/glance/README.md)
§ In scope).

## What counts as in progress

- typed input in a form
- a pending download
- an open permission request
- active media
- any other meaningful in-progress action the host can detect

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Close, Escape, window close, session end, overflow eviction, or an archive timeout on a Window Glance. |
| Visible content | When state is at risk: what is in progress and what closing would do to it. When nothing is at risk: nothing — the Glance simply closes. |
| Allowed actions | Close and discard; promote instead ([32](32-glance-promotion.md)); archive instead ([34](34-glance-archive.md)); cancel and keep it open. |
| Identity and route | Unchanged. A safeguard never alters the Glance's exact `contextId`, Window, route, or placement. |
| Preserved data | Discarding loses View state only; nothing durable existed to lose. Archiving stores a Browser-Core-local record tied to that exact context, never a Resource. |
| Durable owner | Browser core. |
| Recovery / next state | `untouched → close → immediate return to source`; `in progress → confirm → discard, promote, or archive`; `cancel → Glance continues`. |
| Focus / accessibility | The confirmation is a real decision surface: focus enters it, options are keyboard-reachable, and cancelling returns focus to the Glance content. Escape means cancel here, not discard. |

## Required states

- **Untouched close** — no prompt, no delay, immediate return to the
  originating context. Most closes must land here.
- **Typed input present** — named specifically; the option to promote instead
  of discard is offered.
- **Download in progress** — closing must not cancel a download silently; state
  what happens to it.
- **Permission request open** — resolve or dismiss the request explicitly
  rather than leaving an orphaned prompt.
- **Active media** — say that closing stops playback; do not treat media as
  equivalent to unsaved work.
- **Overflow eviction** — when a cap evicts a Glance
  ([35](35-glance-duplicates-and-overflow.md)), an in-progress Glance is never
  the one evicted silently.
- **Session end or restart** — in-progress Glances are archived or surfaced on
  restart, not dropped without record, provided their exact source space
  remains available.
- **Profile loss** — temporary Profile unavailability quiesces the Glance; it
  is not an invitation to archive or re-home it under another identity.
  Permanent Profile deletion destroys the associated local Glance/archive
  records as part of the deletion preflight.

## Boundaries

A safeguard is not a capture prompt: it never offers to save the page as a
Resource, classify it, or add it to a Working Set. It never changes the Window
or space to make closing convenient. It never blocks closing indefinitely, and
it never appears for an untouched page — a confirmation on every close would
make the Glance feel heavier than a tab, defeating its purpose.

## UX laws

- **Hick's Law** — a safeguard appearing on every close would make a Glance
  heavier than a tab, destroying its purpose. The untouched close must be
  instant and silent.
- **Von Restorff Effect** — because the confirmation is rare, it will be read.
  That rarity is the design asset; spending it on trivial cases wastes it.
- **Postel's Law** — detect in-progress state liberally; discard conservatively.

## Open challenges

- **B7/B8 — glance geometry**: the confirmation must feel native to whichever
  presentation won, not like a system dialog bolted on.
- **B6 — conflict ergonomics**: this is the folder's other interruptive
  decision and should share its register without being mistaken for it.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make a Glance disposable without making it destructive.
>
> **Layout.** Design the **untouched close first**: no prompt, no delay,
> immediate return to the source context. Render that as a deliberate frame.
> The confirmation is the exception and should look like one.
>
> **Content.** Five in-progress cases, each with its own honest message: typed
> form input; a download in progress; an open permission request; active media;
> and an overflow eviction arriving while the person is mid-typing. Show what
> each offers — discard, promote instead, archive instead, cancel.
>
> **Audience.** Someone who closes windows reflexively and should not be
> punished for it.
>
> **Variations.** Three registers for the confirmation — inline within the
> Glance chrome; a sheet within the Glance; a system-style dialog. Judge them
> against "does this feel proportionate to what is actually at risk?"
>
> **Must hold.** No prompt for an untouched Glance. Escape means **cancel**
> here, not discard. Never offers to capture the page as a Resource. Never
> blocks closing indefinitely. An in-progress Glance is never the one evicted
> silently by an overflow cap.

## Contract links

- [state contract](state-contract.md)
- [30 — Window Glance](30-window-glance.md)
- [32 — Glance promotion](32-glance-promotion.md)
- [34 — Glance Archive](34-glance-archive.md)
