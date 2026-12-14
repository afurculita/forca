---
page: 42-profile-import-assistant
section: identity-management
status: proposed
phase: 5
delivery-sequence: 3
---

# 42 — Profile import assistant

## Purpose

Migrate data from another browser explicitly, least-sensitive by default, with a
preview of the data types involved and a result for every item. This is the
same machinery as first-run import ([00](00-first-run-and-import.md)) invoked
later and into a chosen destination Profile — and it is the surface where the
"intentional context separation, not anti-detection" boundary is most easily
misread.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | The person explicitly invokes **Import from another browser** from settings or Browsing spaces and Profile management. |
| Visible content | Source browser and source Profile; destination Dunton Profile; each available data type with its meaning and sensitivity; the current selection; and, during the run, per-item progress. |
| Allowed actions | Choose source and destination; select data types; preview; run; cancel; review per-item results; retry a single failed item. |
| Identity and route | Import writes into **one named destination Profile**. Its General and any existing spaces inherit the imported Profile state; import never distributes data across Profiles or creates an origin-to-space rule. |
| Preserved data | Imported data is browser-local Profile storage. Nothing imported becomes a Project Resource, a DPPS record, or model context. |
| Durable owner | Browser core owns the import and the destination Profile's storage. |
| Recovery / next state | `invoked → selection → preview → running → per-item results`; `failure → reported → retried alone`; `cancel → keeps what completed and says so`. |
| Focus / accessibility | A deliberate multi-step surface with labelled steps, keyboard-operable selection, announced per-item completion, and a results view that does not disappear on its own. |

## Required states

- **Source discovery** — recognized source browsers and their Profiles, from a
  maintained list. Never a claim to cover arbitrary Chromium forks.
- **Data-type selection** — least-sensitive default. Bookmarks and history may
  default on; **sessions, cookies, passwords, and extensions never do**, and
  each requires its own separate confirmation.
- **Preview** — exactly what will be written, from where, to which Profile,
  before anything is written.
- **Running** — per-item progress, cancellable, retaining completed items.
- **Per-item results** — success, partial, or failure with a reason for each
  type. **A failure must not abort the full batch.**
- **Cancelled mid-run** — completed items are retained and reported; nothing is
  rolled back silently.
- **Nothing importable** — stated plainly with no retry loop.

## Boundaries

Import is browser-only onboarding. It is **explicitly invoked** and never runs
during Dunton Desktop discovery or extension pairing — ADR-0011 forbids the
installer from using any browser profile, history, cookie, or extension
inventory for discovery. Import is not session migration for the purpose of
evading account limits: automatic copying of authenticated sessions between
Dunton Profiles remains out of contract, and nothing here builds toward
fingerprint spoofing, proxy rotation, or account evasion.

## UX laws

- **Peak–End Rule** — the per-item results screen is the memory of this
  feature. A mixed result honestly reported builds more trust than an all-green
  one.
- **Goal-Gradient Effect** — per-item progress sustains attention through a
  long import; a single indeterminate bar does not.
- **Tesler's Law** — sensitivity differences between bookmarks and saved
  passwords are irreducible. Surface them; do not average them into "your data".

## Open challenges

- **B14 — onboarding and import register** (primary): wizard vs inline
  checklist vs post-hoc offer.
- **B13 — settings density**: the later-invoked entry point.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Move data from another browser with the person fully in control of
> what moves, and fully informed about what actually happened.
>
> **Layout.** Explicit steps: source → data types → preview → running →
> per-item results. The results view must not disappear on its own.
>
> **Content.** Data types with honest sensitivity treatment — bookmarks and
> history in one register, **sessions, cookies, passwords, and extensions in a
> visibly heavier one**, each off by default and each requiring its own
> confirmation. Render a preview, a mid-run cancel, and a results screen with
> two successes, one partial, and one failure.
>
> **Audience.** Someone who wants their bookmarks and absolutely does not want
> to think they may have moved their saved passwords by accident.
>
> **Variations.** One variation per **B14** option, plus one deliberate
> exploration of how sensitivity is expressed — by grouping, by progressive
> disclosure, or by requiring a distinct confirming action per sensitive type.
>
> **Must hold.** Least-sensitive defaults. A failed item **never** aborts the
> batch. One named destination Profile; never distributed across Profiles;
> never creates an origin-to-space rule. Never runs during Desktop discovery or extension
> pairing. Nothing imported becomes a Resource, a DPPS record, or model context.

## Contract links

- [state contract](state-contract.md)
- [00 — First run and import](00-first-run-and-import.md)
- [43 — Per-Profile isolation](43-per-profile-isolation.md)
- [ADR-0011](../../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
