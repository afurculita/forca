---
page: 20-source-tray
section: source-tray
traces-to: F-03 (Source Tray); spec §5.3 S-16, S-17
covers: S-16, S-17
status: draft
---

# 20 — Source Tray (Compact & Expanded)

## Purpose

The consent surface. The user always sees and controls exactly what the AI
will read — current-window tabs preselected for a sweep, nothing collected
silently. Compact summary in the chrome; expanded per-source rows on demand.

## Wireframe — compact (S-16) → expanded (S-17), sidebar

```text
┌──────────────────────────────────────────┐
│ ▤ 12 tabs · 2 flagged · 96 KB  [expand] │
├──────────────────────────────────────────┤
│ ▼ Sources for this sweep            12   │
│ ┌──────────────────────────────────────┐ │
│ │ ☑ ⌂ floorco.com  Oak engineered…  ✕ │ │
│ │ ☑ ⌂ floorco.com  Herringbone…     ✕ │ │
│ │ ☑ ◫ forum.diy…   Underfloor heat… ✕ │ │
│ │ ☑ ◫ buildhub…    Installation gd… ✕ │ │
│ │ ☐ ⚑ bank.com     LOGIN — held     ⓘ │ │
│ │ ☐ ⚑ checkout…    PAYMENT — held   ⓘ │ │
│ │   … 6 more                           │ │
│ └──────────────────────────────────────┘ │
│  96 KB of 128 KB budget  ▂▄▆░░           │
│  2 held for review → tap ⚑ to inspect    │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Compact summary: source count · origin glyphs · flagged count · payload
  size + redaction status; expand affordance
- Expanded list: per-source row = checkbox, origin glyph, domain, title
  fragment, remove ✕; row tap opens payload inspector (page 21)
- Sensitive rows (⚑) deselected by default with reason label, distinct
  treatment (page 21 covers the review flow)
- Payload budget meter (bounded size, F-10) with per-tray total
- T3: Source-Health badges appear on rows once F-20 ships (page 63)

## States

- **S-16 compact summary** — always in chrome when an action is armed.
- **S-17 expanded tray** — full list; remove is immediate and reversible
  until dispatch (removed rows drop to a collapsed "removed (2)" group).
- **Empty tray** — everything removed: primary verb disables with "no
  sources selected".
- **Single-source tray** — ask_page / add_to_brief case: one row + "add
  tabs" affordance (page 34 covers multi-add).
- **Near/over budget** — meter warns near cap; over-cap blocks dispatch
  (S-20, page 21).

## UX laws

- **Nothing silent (P1) as Gestalt** — one bounded region contains
  everything the AI will see; if it's not in the tray, it isn't read.
- **Von Restorff** — sensitive rows isolate visually (icon + label + muted
  checkbox, never color alone).
- **Miller's Law** — compact summary compresses 12 tabs into 3 numbers.
- **Fitts's Law** — remove targets ≥28px; whole row is the inspect target.

## Do not

- Never preselect a sensitive source (F-10 default-deselected invariant).
- No infinite tray: the payload bound is visible, not hidden in a tooltip.
- Don't collapse distinct origins into "12 sources" without glyph hints —
  origin diversity is trust information.

## Open challenges

- C4: tray representation — list rows vs favicon chips vs grouped-by-origin.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Show a researcher exactly what the AI will read — 12 tabs, two
> flagged sensitive, payload size against budget — and let them trim it in
> seconds before dispatch.
>
> **Layout.** Compact one-line summary inside page 10's chrome; expanded
> list in the sidebar body. Also bottom-drawer adaptation: horizontal
> favicon-chip row with expand-to-sheet.
>
> **Content.** Kitchen-flooring scenario rows: 2× floorco.com manufacturer
> pages, forum.diy underfloor-heating thread, buildhub install guide, 6 more
> retailer/blog tabs, bank.com LOGIN (held), checkout PAYMENT (held).
> Budget meter `96 KB of 128 KB`. Removed-group affordance.
>
> **Audience.** Founder-persona doing a 10-second trim. Checkbox + remove
> keyboard-operable per row; VoiceOver row template "source, domain, title,
> selected/held".
>
> **States to design.** S-16, S-17, empty tray, single-source tray,
> near-budget, removed-group, with-health-badges (T3 preview).
>
> **Variations to explore.** 3–5+ distinct takes. Materialize C4 options:
> (A) vertical list rows as drawn, (B) favicon chip grid with count badges,
> (C) grouped-by-origin accordion (manufacturer / forum / retailer). Explore
> meter placements (footer bar vs inline per-row sizes).
>
> **UX-law anchors.** Von Restorff (sensitive isolation); Miller (compact
> summary compression).
>
> **Do not.** No preselected sensitive rows; no color-only flag signaling;
> no hidden payload bound.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4
> F-03/F-10; `./_challenges.md` C4.

## Cross-references

- Spec §4 F-03, §5.3
- Related pages: 21-payload-inspector-guards, 30-sweep-flow, 63-source-health
