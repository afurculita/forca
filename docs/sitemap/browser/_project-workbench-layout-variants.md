---
surface: browser
type: design-variant
status: proposed
authority: non-canonical
traces-to: product/11; sitemap/browser/state-contract
---

# Central Project workbench layout variants

> **Design exploration, not product authority.** This document compares visual
> presence and geometry for Dunton Browser's central Project workbench. The
> Browser state contract, the native Project-workbench state machine, and the
> Project/space/Profile authority model remain authoritative.

## Question to decide

How should Dunton Browser make the Project workbench central enough to feel
like a real copilot, while remaining an excellent ordinary browser when no
Project action is underway?

Every option begins with the same quiet Project entry and reaches the same
typed Project/Run operations. The choice is about presence, spatial memory, and
focus — **not** about new data access, model authority, or browser control.

## Shared visual vocabulary

Every variant must make these facts readable in this order:

```text
Project + objective       Named space + backing Profile (separate facts)
Resume / durable context  safe next action
selected Resources        review / receipt / recovery
```

The workbench's resting state shows only Runtime-confirmed Project context. A
question/composer appears only after reviewed-synthesis capability exists and
only with exact selected captured Resources; it routes to a Run Grant rather
than starting a model request.

## A — Rail to central canvas — recommended

The Browser keeps a quiet Project rail in ordinary browsing. Activating it
expands the workbench into a central, bounded canvas over or alongside the
current View, while preserving a clear return to the page.

```text
┌ Tabs · omnibox · Project + Profile ──────────────────────────────────────┐
│ Project rail        Current View                                           │
│ Kitchen renovation  ┌ Project workbench ──────────────────────── [Return] │
│ ○ Research          │ Kitchen renovation · objective                       │
│ ● Launch            │ Resume · 6 Resources · Working Set 3               │
│                      │ [Capture] [Restore] [Open Project]                 │
│                      │ Latest receipt / selected context / review route    │
│                      └─────────────────────────────────────────────────────│
└───────────────────────────────────────────────────────────────────────────┘
```

**Why it fits:** it makes continuity feel like a destination, gives re-entry
and review enough room, and lets the quiet state remain a normal browser.

**Risk to test:** the transition must not feel like a modal interruption or
hide the source page so completely that people forget what they were reading.

## B — Persistent companion sidecar

The workbench is a resizable companion pane beside the View. In quiet mode it
collapses to a compact Project header; on demand it opens to meaningful Project
context without replacing the page.

```text
┌ Tabs · omnibox · Project + Profile ──────────────────────────────────────┐
│ Project rail │ Current View                         │ Project workbench  │
│              │                                      │ objective / Resume │
│              │                                      │ context / actions  │
│              │                                      │ receipts / review  │
└───────────────────────────────────────────────────────────────────────────┘
```

**Why it fits:** page and Project stay visibly adjacent; good for synthesis,
compare, capture review, and restoring a Working Set into splits.

**Risk to test:** it can make every page feel cramped, turn the Browser into a
dashboard, and visually blur a Project surface with Profile-specific browser
state.

## C — Focus mode from the Project rail

The rail opens a full focused Project mode in the content area. The Browser
frame remains visible, and **Return to View** is persistent. This gives the
workbench the most room for re-entry, source review, and later outcome work.

```text
┌ Tabs · omnibox · Project + Profile ──────────────────────────────────────┐
│ Project rail │  ← Return to View   Kitchen renovation                     │
│              │  objective · Resume · durable context                      │
│              │  safe next actions · selected Resources · receipts         │
└───────────────────────────────────────────────────────────────────────────┘
```

**Why it fits:** strongest "Project is a place" feeling; the most legible
option for a complex review without pretending a chat thread is the product.

**Risk to test:** page continuity can feel too discontinuous. It must preserve
the current View exactly and make return one-step, keyboard reachable, and
obvious at all widths.

## D — Command-first popover — conservative baseline

The rail is minimal and the workbench opens as a command-palette-like popover.
This is the smallest visual change and the weakest expression of the central
copilot direction.

**Why test it:** it supplies a familiar baseline and is fast for experts.

**Likely failure:** it has too little room for durable context, receipts,
re-entry, and meaningful review; it risks reducing Dunton to a generic command
palette rather than a Project-native browser.

## Comparison

| Dimension | A — Rail to canvas | B — Sidecar | C — Focus mode | D — Command-first |
| --- | --- | --- | --- | --- |
| Ordinary browsing | Strong: quiet rail only. | Medium: collapsed sidecar still consumes a locus. | Strong until invoked. | Strong. |
| Project centrality | Strong, reversible focus. | Constant adjacency. | Strongest destination. | Weakest. |
| Re-entry and review space | Strong. | Medium. | Strongest. | Weak. |
| Source-page continuity | Medium; needs clear return. | Strongest. | Medium; preserved View/return required. | Strong but shallow. |
| Narrow-width behavior | Convert to full-width workbench with return. | Must collapse to A or C. | Natural full-width mode. | Fits, but cannot carry complex review alone. |
| Recommended use | **Default candidate.** | Compare for research-heavy work. | Compare for deep Project mode. | Baseline only. |

## Non-negotiable states to render in every variant

1. Quiet ordinary browsing: Project rail and Profile are legible; no ambient
   assistant/status noise.
2. Focused continuity-ready Project: objective, Resume, durable counts, safe
   next-step deck, no fake chat composer.
3. Empty Project: no fabricated context; exact capture route.
4. Selected Resources → Run Grant: immutable count/scope, egress and review
   before any executor/provider call.
5. Cross-Profile route announcement: Project and old/new Profile separate with
   undo.
6. Active restricted Run lease: visible in browser chrome and workbench;
   immediately revocable.
7. Runtime unavailable: ordinary browser remains usable; no claimed write.
8. Narrow, split, and keyboard states: focus/return behavior remains clear;
   each split pane retains its own identity.

## Recommendation and decision needed

Start design evaluation with **A — rail to central canvas**. It best expresses
a powerful central copilot while protecting ordinary browsing and making review
sufficiently spacious. Test **B** for research-heavy work and **C** for Project
re-entry/outcome production. Retain **D** only as a baseline that demonstrates
why a palette alone is not enough.

The eventual choice may be adaptive by viewport and task, but never by hidden
inference about page content, Profile identity, or a person’s willingness to
invoke a model.

## Sources

- [Project workbench copilot product contract](../../product/11-project-workbench.md)
- [Browser state contract](state-contract.md)
- [Browser chrome anatomy](02-browser-chrome-anatomy.md)
- [Project switcher](10-project-switcher.md)
- [Working Set restore](14-working-set-restore.md)
- [Chrome HUD visual variant](../extension/10b-hud-project-workbench.md)
