# Dunton Browser — Unified Prototype

There is **one** Claude Design prototype for this surface, pinned at the **top of
the canvas**, and it is the founder's single point of evaluation. Every page in
this sitemap lives inside it. Every variant from [_challenges.md](_challenges.md)
is a **live tweak axis** in it, not a separate frame.

This file is the assembly contract: what the axes are, what they re-render, which
pages are in the build, and how each round folds in.

## Why one build instead of a screen catalog

A catalog of 42 pages × 21 challenges × 3–4 options each is thousands of frames.
Nobody chooses well from that. Three properties make the unified build the thing
that actually produces decisions:

1. **Comparison by flipping, not by memory.** Changing an axis re-renders every
   affected page at once. The founder sees the consequence of a choice across the
   product instead of judging one screen and hoping it generalizes.
2. **Combinations, not options.** The real question is never "is B1-A good?" — it
   is "does B1-A survive B2-C and B10-B?" Two individually strong options can be
   jointly incoherent, and only a build where both axes move together reveals it.
3. **Coverage is visible.** A page missing from the build is a visible gap. A page
   missing from a pile of frames is invisible.

The per-page catalog still sits below the prototype — it is where dense state
coverage lives. The unified build replaces *scattered comparison*, not the catalog.

## Always-on axes

Present regardless of how many challenges are open.

| Axis | Values | Scope | Notes |
| --- | --- | --- | --- |
| **Theme** | dark · light · high-contrast | global | Dark is Dunton's primary direction. |
| **Density** | compact · comfortable | global | Every variant judged at both. |
| **Window width** | wide · standard · narrowest supported | global | The narrowest value is where the identity indicator must survive. |
| **Greyscale check** | off · on | global | Renders the whole build without hue. This is the **pass/fail test** for [B2](_challenges.md) — identity must stay legible by name and icon alone. Not a cosmetic filter; a safety gate made flippable. |

## Challenge axis registry

One axis per cross-cutting challenge. `global` re-renders the entire prototype;
`page-local` re-renders only the pages listed.

| Axis | Options | Scope | Affects | Default | Status |
| --- | --- | --- | --- | --- | --- |
| **B1 — shell geometry** | The person's choice (2026-10-27): sidebar only · vertical tabs · tab strip · one row; asked at onboarding, overridable per Profile and per space (density ladder Ghost/Spine/Hairline applies to sidebar only) | global | all | tab strip until answered | user preference |
| **B2 — identity indicator** | Provenance stack placement: spine masthead · hairline strip · frame chip (invariant fixed, placement per-space) | global | all | spine | ship-as-preference · safety-bound |
| **B3 — command surface** | Summoned palette absorbing the omnibox (A+B merger; no resting field in the Sidebar-only frame; New View = new tab or palette, the person's first-run choice) | global | all (primary 02, 07, 10) | palette | picked |
| **B4 — switcher form** | A sidebar list · B overlay grid · C command palette · D peek rail | global | 03, 10 | — | open · configurable |
| **B5 — route rationale** | A transient · B route chip · C tab-level | global | 20, 21, 22, 23 | — | open |
| **B6 — conflict ergonomics** | A modal · B omnibox sheet · C in-window card | page-local | 21 | — | open · safety-bound |
| **B7 — window glance geometry** | A centered · B corner-docked · C cursor-anchored · D side | page-local | 22, 30, 33, 34, 35 | — | open · configurable |
| **B8 — inline glance** | A overlay card · B slide-in · C expand-from-link | page-local | 31 | — | open |
| **B9 — promotion affordance** | A drag · B explicit control · C keyboard-only | page-local | 32 | — | open |
| **B10 — lease visibility** | A chrome band · B toolbar chip + countdown · C window-frame | global | 02, 50, 51, 52, 53 | — | open · safety-bound |
| **B11 — split controls** | A drag-to-split · B command/keyboard · C layout picker | page-local | 15, 70 | — | open · configurable |
| **B12 — lens register** | A full replacement · B split source/lens · C overlay reader | page-local | 70 | — | open |
| **B13 — settings density** | A global tree · B per-Profile surface · C inline-in-context | page-local | 05, 24, 34, 41, 43, 60, 61 | — | open |
| **B14 — onboarding register** | A wizard · B inline checklist · C post-hoc offer | page-local | 00, 01, 42 | — | open |
| **B15 — Profile expression** | A off · B accent per Profile · C surface treatment per Profile | global | all | A | open · configurable |
| **B16 — conversation tab identity** | Object/view split: user title + monochrome trailing provider badge + leading state dot | page-local | 02, 06, 19 | object/view | picked |
| **B17 — central workbench presence** | A rail-to-canvas · B persistent sidecar · C focus mode · D command-first | page-local | 02, 17 | — | open |
| **B18 — Knowledge intake and review** | A inline keep menu · B library-first rail · C Review inbox · D command-first | page-local | 06, 07, 16, 17 | — | open |
| **B19 — Knowledge scope and release** | A scope chips · B source-owner rail · C publication-first review · D command-first | page-local | 16, 17, 18 | — | open |
| **B20 — Export and destination-sync clarity** | A scope-first · B destination-first · C diff-first | page-local | 16, 17, 18, 25 | — | open |
| **B21 — Open Vault and reconciliation clarity** | A local-editor handoff · B quiet Vault status · C reconciliation-first review | page-local | 03, 07, 16, 17, 17e, 25, 26 | — | open |

**Status vocabulary:** `open` (no pick yet) · `picked` (default set, axis retained)
· `ship-as-preference` (survives into the product as a real user setting).

**Marked `safety-bound`** — B2, B6, B10 interact with an invariant in
[state-contract.md](state-contract.md). They cannot be resolved on aesthetics
alone; the constraint named in `_challenges.md` governs.

**Marked `configurable`** — candidates to ship as a user preference rather than a
one-time pick. This column is the handoff to implementation; it is the reason the
axis mechanism matters beyond the design phase.

## Page coverage

Every page below must be reachable inside the unified prototype. Mark each as it
lands; anything still unmarked at the end of a round is a **reported gap**, not a
silent omission.

| Block | Pages | In build |
| --- | --- | --- |
| Shell foundation | 00, 01, 02, 03, 04, 05, 06, 07 | ☐ |
| Project and Profile context | 10, 11, 12, 13, 14, 15, 16, 17, 18, 19 | ☐ |
| Interoperability and destinations | 25 | ☐ |
| Open Project Vault | 26 | ☐ |
| Routing | 20, 21, 22, 23, 24 | ☐ |
| Glance | 30, 31, 32, 33, 34, 35 | ☐ |
| Identity management | 40, 41, 42, 43 | ☐ |
| Runs and leases | 50, 51, 52, 53 | ☐ |
| Project-aware data | 60, 61 | ☐ |
| Site Lenses | 70 | ☐ |

42 pages total. See [README.md](README.md) for the catalog.

## Fold-in rule

Each round in [_canvas-run-guide.md](_canvas-run-guide.md) **adds to this build**;
it never forks a new one.

1. Run the round's page(s) with their Claude Design prompts.
2. Register each variation as a value on its challenge's axis — not as a
   standalone frame.
3. Add the round's pages to the unified build and tick them in the coverage table.
4. Record the founder's pick as the axis **default**, and **keep the axis** so the
   decision stays revisitable and its provenance stays visible.
5. Move the axis's status to `picked`, or to `ship-as-preference` if the founder
   wants it as a real user setting.

One prototype project per surface, registered in
`../../design-system/claude-design.json` under `prototypes[]`. Do not create a
project per page or per round.

## Combination checks

Run these after the global axes have picks. They are the failures a per-screen
review cannot catch.

| # | Combination | What it tests |
| --- | --- | --- |
| X1 | B1-D command-first × B2-A paired chip | Does identity survive a shell with almost no chrome to hold it? |
| X2 | B1-A sidebar × B4-A sidebar list | Does the rail carry Projects *and* Views without becoming a wall? |
| X3 | B2-C window-frame × B10-C window-frame | Two axes competing for the same frame — do they collide? |
| X4 | B2-C window-frame × B7-A centered glance | Does a temporary window still read as temporary when the frame carries identity? |
| X5 | B15-C Profile surface treatment × greyscale on | The safety gate: does Profile expression degrade to a fully legible neutral? |
| X6 | B5-A transient rationale × B10-A chrome band | Do two transient chrome messages stack or compete? |
| X7 | B1-B strip + rail × B11-A drag-to-split | Is there anywhere left to drag to? |
| X8 | Any shell × narrowest window width | Is the identity indicator the last thing dropped, as the contract requires? |
| X9 | B1-B strip + rail × B16-C selection chip | Does a Thread stay identifiable without duplicating named-space/Profile identity or making the tab strip feel provider-owned? |
| X10 | B1-B strip + rail × B17-B persistent sidecar | Does the workbench keep browser navigation usable instead of turning the shell into a dashboard? |
| X11 | B17-B persistent sidecar × B18-C Review inbox | Does review remain findable without consuming the page or turning ordinary browsing into a notification dashboard? |
| X12 | B18-B library-first rail × B19-C publication-first review | Can shared-domain release review stay legible without making routine Project search feel like an enterprise admin console? |
| X13 | B17-B persistent sidecar × B20-C diff-first | Can a destination plan stay auditable without turning the ordinary workbench into a connector dashboard? |
| X14 | B3-A omnibox-absorbed × B18-D command-first | Can one input make local Find, a precise Change preview, and a scoped Ask visibly different without behaving like an ambient chat or hidden write path? |
| X15 | B20-C diff-first × B21-C reconciliation-first review | Is a local external edit unmistakably different from remote destination drift/import or a sync-peer conflict? |
