---
surface: extension
status: current-contract
---

# Dunton for Chrome — Unified Prototype

There is **one** Claude Design prototype for this surface, pinned at the **top of
the canvas**. Every canonical page in this sitemap lives inside it, and every
option in [_challenges.md](_challenges.md) is a **live tweak axis** in it rather
than a separate frame.

This file is the assembly contract. [_challenges.md](_challenges.md) owns the
*ideas*; this file owns the *mechanism* — scope, defaults, status, coverage.

## Why one build

Changing an axis re-renders every affected page at once, so a choice is judged by
its consequence across the surface rather than on one screen. It also makes
**combinations** testable: two individually good options can be jointly
incoherent, and only a build where both axes move together shows it. And a page
missing from one build is a visible gap, where a page missing from a pile of
frames is invisible.

The per-page catalog still sits below the prototype — that is where dense state
coverage lives.

## Always-on axes

| Axis | Values | Scope | Notes |
| --- | --- | --- | --- |
| **Theme** | dark · light · high-contrast | global | Dark is primary. |
| **Density** | compact · comfortable | global | Every variant judged at both. |
| **Surface** | HUD · side panel · New Tab | global | The extension's three mounts. The same durable facts and typed actions must hold in all three — visual differences never invent different authority. |
| **Viewport** | standard · narrow · hostile-page CSS | global | Narrow and hostile-page rendering are contract requirements, not edge cases. |

## Challenge axis registry

`global` re-renders the whole prototype; `page-local` re-renders only its pages.

| Axis | Options | Scope | Affects | Default | Status |
| --- | --- | --- | --- | --- | --- |
| **C1 — HUD geometry** | A docked overlay · B floating panel · C narrow drawer | global | 10, 10b, 11 | — | open |
| **C2 — Project context selection** | A anchored picker · B panel takeover · C keyboard-first chooser | page-local | 03, 11 | — | open |
| **C3 — Capture feedback** | A inline receipt · B side-panel handoff · C HUD summary | page-local | 04 | — | open |
| **C4 — Working Set restore** | A checklisted · B grouped summary · C full Project view | page-local | 05 | — | open |
| **C5 — Pairing recovery depth** | A guided checklist · B inline health row · C diagnostic drawer | page-local | 02, 51 | — | open |
| **C6 — Run Grant review** | A compact scope card · B source-first · C full-panel preflight | page-local | 22 | — | open |
| **C7 — Cited draft review** | A answer-first · B claims-first · C provenance rail | page-local | 31, 36 | — | open |
| **C8 — Confirmation ergonomics** | A inline · B focused modal · C full-page review | page-local | 32 | — | open |
| **C9 — Tier-1 consent ergonomics** | A confirm-in-send-button popover · B inline banner above composer · C focused modal | page-local | 06, 06a | A | open |
| **C10 — Skill entry** | A slash palette · B visible suggestion chips · C both | page-local | 06a, 20 | C | open |
| **C11 — Context suggestion** | A ghost chip · B placeholder hint · C quick-action row | page-local | 06, 06a | A | open |
| **C9 — Status density** | A local inline · B compact status bar · C settings-only | global | 40, 41, 51 | — | open |
| **C10 — Context-rich HUD density** | A summary-first dock · B expandable workbench · C drawer sections | global | 10, 10b | — | open |
| **C11 — Knowledge intake and review** | A inline keep confirmation · B library-first side panel · C Review inbox · D command-first intent | page-local | 10, 12, 31, 36 | — | open |
| **C12 — Knowledge scope and release** | A scope switch · B owner-labelled results · C publication review | page-local | 12, 13, 20, 36 | — | open |
| **C13 — Destination delivery review** | A Project-Home handoff · B side-panel plan · C receipt/recovery-first | page-local | 03, 12, 13, 14, 40, 50, 51 | — | open |
| **C14 — Open Vault and reconciliation clarity** | A local-editor handoff · B Vault status card · C reconciliation-first review | page-local | 03, 12, 14, 15, 40, 50, 51 | — | open |

**Status vocabulary:** `open` · `picked` (default set, axis retained) ·
`ship-as-preference` (survives as a real user setting).

## Page coverage

Canonical pages plus the [10b workbench variation](10b-hud-project-workbench.md)
appear below. The historical and deferred briefs (00, 01, 33, 34, 35, 60–67,
70) are **excluded** — they are research references, not design sources, per
[_claude-design-priority.md](_claude-design-priority.md).

| Group | Pages | In build |
| --- | --- | --- |
| Consumer connection | 02 | ☐ |
| Project continuity | 03, 04, 05 | ☐ |
| HUD and context | 10, 10b, 11 | ☐ |
| Project Knowledge | 12 | ☐ |
| Scoped Knowledge Domains | 13 | ☐ |
| Export and destinations | 14 | ☐ |
| Open Project Vault | 15 | ☐ |
| Capture-to-Run review | 20, 21, 22 | ☐ |
| Reviewed Sweep | 30, 31, 32, 36 | ☐ |
| Recovery, health, receipts | 40, 41, 50, 51 | ☐ |

21 canonical pages plus the 10b workbench variation = 22 prototype pages. See
[README.md](README.md) for the catalog.

## Fold-in rule

Each design round **adds to this build**; it never forks a new one.

1. Run the round's page(s) with their Claude Design prompts.
2. Register each variation as a value on its challenge's axis — not a standalone
   frame.
3. Add the round's pages to the build; tick them above.
4. Record the founder's pick as the axis **default** and **keep the axis**, so the
   decision stays revisitable.
5. Move the axis status to `picked`, or `ship-as-preference` where it should
   become a real user setting.

One prototype project for this surface, registered in
`../../design-system/claude-design.json` under `prototypes[]`.

## Combination checks

| # | Combination | What it tests |
| --- | --- | --- |
| X1 | C1-B floating × C10-B expandable workbench | Does a large workbench still protect page width when floating? |
| X2 | C1-C narrow drawer × C6 full-panel preflight | Does a consent surface survive the narrowest geometry? |
| X3 | C9-C settings-only × any failure state | Does recovery become unreachable where the work actually stopped? |
| X4 | Surface = HUD × Surface = side panel, same state | Do the two mounts show the same durable facts without implying different authority? |
| X5 | Any geometry × hostile-page CSS | Does the HUD survive a page actively fighting it? |
| X6 | C10-B expandable workbench × C11-C Review inbox | Does the extension offer review without becoming a permanent agent panel or hiding the exact capture boundary? |
| X7 | C11-B library-first side panel × C12-C publication review | Can Team-release review stay clear without making ordinary Project search feel like an enterprise-admin surface? |
| X8 | C10-B expandable workbench × C13-B side-panel plan | Can an external-write plan remain clear without making the HUD look like an always-on connector console? |
| X9 | C10-B expandable workbench × C11-D command-first intent | Can local Find, direct Change preview, and the Run handoff remain legible without creating a fake omnibox or ambient chat panel? |
| X10 | C13-C receipt/recovery-first × C14-C reconciliation-first review | Can a local external edit remain visibly distinct from destination drift/import and a generic Sync toggle in a compact extension surface? |
