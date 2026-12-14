---
page: 00-first-run-and-import
section: shell-foundation
status: proposed
phase: 5
---

# 00 — First run and import

## Purpose

Get a person browsing in Dunton Browser immediately, in one Profile's named
General space and without requiring a Project. Treat migration from another
browser as a separate, explicitly invoked step rather than a condition of
starting. Import is the most sensitive thing this product ever offers to do on
a person's behalf, so it is designed as a reviewable batch with per-item
results, not a progress bar with a checkmark.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | First launch of Dunton Browser, or **Import from another browser** invoked later from settings. |
| Visible content | A working browser on first paint; the active named General space and backing Profile by name and icon; an optional first-Project entry; an offer to import that states exactly which data types are available and which are selected. |
| Allowed actions | Start browsing; create or name the first Project; open the import assistant; select data types; run the import; review results; skip entirely and never be asked again. |
| Identity and route | First run opens the default Profile's named General space. It creates no Project space, origin-to-space rule, or Project-space association merely by completing onboarding. |
| Preserved data | Import writes browser-local Profile data only. Nothing imported becomes a Project Resource, a portable DPPS record, or model context. |
| Durable owner | Browser core owns Profile storage and the import itself. The Runtime owns the first Project record. The two are separate receipts. |
| Recovery / next state | `offered → skipped → normal browsing`; `selected → running → per-item results`; a failed item is reported and retried alone, never by re-running the batch. |
| Focus / accessibility | Focus starts in the browser, not in a modal. The import assistant is a deliberate surface with keyboard-operable selection, announced per-item completion, and focus return to the invoking control. |

## Required states

- **First paint** — an ordinary, usable browser. Onboarding is an offer beside
  the work, never a wall in front of it. Its identity label reads
  `General · <Profile>` so ordinary browsing is never mistaken for a Project.
- **Import offered / declined** — declining is permanent and silent; the offer
  does not reappear on later launches.
- **Answers offered** — beside the working browser, one choice: *Answers —
  AI replies when you ask*, off by default
  ([08](08-browser-shape.md), [ADR-0034](../../decisions/ADR-0034-browser-shape.md)
  item 22). First run asks no Project question and offers no preset. Until
  answered, every space is a plain browser and every AI feature is off.
  Ignoring the offer is final and silent, like declining import. A space is a
  plain browser until it remembers; "Set up this space…" in the space-label
  menu and ⌘K later picks a kit (Browse, Research, Build, Banking) for that
  space.
- **New View is not asked here** (founder, 2026-10-28). It is asked at the
  moment it matters: a quiet line on Home during the first three new tabs of
  the first session ([03](03-new-tab-project-home.md)). First run asks two
  questions, Answers and Frame, both pre-answered. The default-browser offer is
  not here either; it comes at the first link from another app
  ([01](01-default-browser-handoff.md)).
- **Frame offered** — beside the working browser, the four frames side by side:
  *Sidebar only*, *Vertical tabs*, *Tab strip*, *One row*
  ([02](02-browser-chrome-anatomy.md)). Picking one changes this window at
  once and can be undone. Until answered, and if ignored, the frame is the Tab
  strip. Later, each Profile and each space can choose its own frame
  ([11](11-browsing-spaces-and-profile-management.md)).
- **Data-type selection** — each type is listed with what it means and its
  sensitivity. The default selection is the least-sensitive set. Sessions,
  cookies, passwords, and extensions are never selected by default and each
  requires a separate confirmation.
- **Preview** — what will be imported, from which source browser and Profile,
  into which destination Profile, before anything is written.
- **Running** — visible per-item progress, cancellable, with partial results
  retained.
- **Per-item results** — every type reports success, partial, or failure with a
  reason. **A failure must not abort the remaining batch.**
- **Nothing to import** — the source browser has no readable data; say so
  plainly and return to browsing.

## Boundaries

Import never runs during Dunton Desktop discovery or extension pairing
(ADR-0011, ADR-0012) — those flows must not read external browser Profile data
at all. No Profile is created automatically. No credential or session is copied
between Dunton Profiles as part of onboarding. Nothing on this page proposes
default-browser registration; that is [01](01-default-browser-handoff.md), and
it comes only after the routing model has been experienced.

## UX laws

- **Tesler's Law** — import complexity is irreducible; the only question is who
  absorbs it. Absorb it in the preview and the results screen, never by hiding
  which data types moved.
- **Peak–End Rule** — the per-item results screen is what a person will
  remember about trusting Dunton with their data. Design it as the peak, not as
  a dismissible confirmation.
- **Postel's Law** — be liberal in what source browsers and partial data you
  accept, conservative in what you claim succeeded.

## Open challenges

- **B14 — onboarding and import register** (primary): full-screen wizard vs
  inline non-blocking checklist vs post-hoc offer.
- **B1 — shell geometry**: first paint shows the Tab strip until the person
  picks a frame; every onboarding offer must work inside all four frames.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** A person opens Dunton Browser for the first time and is browsing
> within seconds, with migration offered as a reviewable choice rather than a
> gate.
>
> **Layout.** Render first paint as a *working browser*, not a welcome screen.
> The import assistant is a deliberate secondary surface with visible steps:
> source → data types → preview → running → per-item results.
>
> **Content.** Real data-type rows with honest sensitivity labels (bookmarks,
> history, saved passwords, cookies and sessions, extensions). Show the default
> selection with the sensitive types **off**. Show a results screen containing
> at least one failure alongside successes. Show the Answers offer (one
> checkbox, no presets) beside first paint, which itself renders a plain
> browser with no AI UI.
>
> **Audience.** Someone switching browsers who has been burned by an import
> that silently did too much or too little.
>
> **Variations.** One full variation per **B14** option (A/B/C). For each, show
> first paint, the data-type step, and the mixed-result screen.
>
> **Must hold.** First paint is a usable browser in every variation. Sensitive
> types are never pre-selected. A failed item never aborts the batch — the
> results screen must make that visually obvious.

## Contract links

- [state contract](state-contract.md)
- [Browser contexts and routing](../../product/09-browser-contexts-and-routing.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [ADR-0011](../../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md)
