---
page: 20-source-tray
section: source-tray
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 2 (Tray), §Decisions 4 (capture-all-swept-pages); product/08 (MVP capture guards + caps)
covers: compact tray summary · expanded tray · capture semantics
status: draft
---

# 20 — Source Tray (Compact & Expanded)

## Purpose

The consent surface. The user always sees and controls exactly which pages
will be captured — current-window tabs preselected for a sweep, minus
sensitive pages the MVP capture guards hold by default; nothing collected
silently. v2 capture semantics: **every selected tab is captured into the
bound Project as a Resource** when the sweep dispatches, and the synthesis
runs over those captures. Selecting a tab here is consenting to a durable
capture, not an ephemeral read. Compact summary in the HUD chrome; expanded
per-tab rows on demand.

## Wireframe — compact → expanded, sidebar

```text
┌──────────────────────────────────────────┐
│ ▤ 12 tabs · 2 held · 96 KB      [expand] │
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
│  96 KB of 128 KB capture cap  ▂▄▆░░      │
│  2 held by capture guards → tap ⚑        │
│  Selected tabs are captured into House   │
│  as Resources when you sweep.            │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Compact summary: source count · origin glyphs · held count · bounded
  payload size; expand affordance
- Expanded list: per-tab row = checkbox, origin glyph, domain, title
  fragment, remove ✕; row tap opens the capture preview (page 21)
- Held rows (⚑) deselected by default by the MVP capture guards
  (login / payment / admin / form-heavy), with reason label and distinct
  treatment; **per-tab override** is explicit and visible (page 21 covers
  the review flow)
- Capture-cap meter (bounded size per the MVP capture pipeline) with
  per-tray total
- Capture-semantics line: selected tabs become Project Resources on sweep

## States

- **Compact summary** — always in chrome when the sweep is armed.
- **Expanded tray** — full list; remove is immediate and reversible until
  dispatch (removed rows drop to a collapsed "removed (2)" group).
- **Empty tray** — everything removed: Sweep disables with "no sources
  selected".
- **Narrowed tray** — a deliberately trimmed selection (e.g. 3 SDK tabs)
  plus a comparative question in the question field is v2's comparison
  story — same tray, same output shape, no separate verb.
- **Near/over cap** — meter warns near the capture cap; over-cap blocks
  dispatch with guidance (page 21).
- **Post-dispatch** — tray is frozen for the Run; per-tab capture progress
  renders on these rows (page 30).

## UX laws

- **Nothing silent, as Gestalt** — one bounded region contains everything
  that will be captured; if it's not in the tray, it isn't read or stored.
- **Von Restorff** — held rows isolate visually (icon + label + muted
  checkbox, never color alone).
- **Miller's Law** — compact summary compresses 12 tabs into 3 numbers.
- **Fitts's Law** — remove targets ≥28px; whole row is the inspect target.

## Do not

- Never preselect a guard-held tab — default-deselected is an MVP capture
  invariant; overriding is per-tab and explicit.
- No infinite tray: the capture cap is visible, not hidden in a tooltip.
- Don't collapse distinct origins into "12 sources" without glyph hints —
  origin diversity is trust information.
- Never soften the capture-semantics line — the user is consenting to
  durable Resources in their Project, not a throwaway read.

## Open challenges

- C4: tray representation — list rows vs favicon chips vs grouped-by-origin.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Show a researcher exactly which pages a sweep will capture into
> their Project — 12 tabs, two held by capture guards, size against the
> capture cap — and let them trim it in seconds before dispatch.
>
> **Layout.** Compact one-line summary inside page 10's HUD chrome;
> expanded list in the sidebar body. Also bottom-drawer adaptation:
> horizontal favicon-chip row with expand-to-sheet.
>
> **Content.** Kitchen-flooring scenario rows: 2× floorco.com manufacturer
> pages, forum.diy underfloor-heating thread, buildhub install guide, 6 more
> retailer/blog tabs, bank.com LOGIN (held), checkout PAYMENT (held).
> Cap meter `96 KB of 128 KB`. Removed-group affordance. Capture-semantics
> line "Selected tabs are captured into House as Resources when you sweep."
>
> **Constraints.** HUD-primary: the tray lives in the HUD, pre-dispatch.
> Permission-posture honesty: selecting = consenting to durable capture —
> the semantics line must be legible, and guard-held rows must read as
> protective defaults, not errors. Guards are the MVP's four classes
> (login / payment / admin / form-heavy).
>
> **Audience.** Founder-persona doing a 10-second trim. Checkbox + remove
> keyboard-operable per row; VoiceOver row template "source, domain, title,
> selected/held".
>
> **States to design.** Compact, expanded, empty tray, narrowed tray (3
> tabs + comparative question), near-cap, removed-group, post-dispatch
> frozen tray with capture progress, both themes.
>
> **Variations to explore.** 3–5+ distinct takes. Materialize C4 options:
> (A) vertical list rows as drawn, (B) favicon chip grid with count badges,
> (C) grouped-by-origin accordion (manufacturer / forum / retailer). Explore
> meter placements (footer bar vs inline per-row sizes) and where the
> capture-semantics line lives without becoming noise.
>
> **UX-law anchors.** Von Restorff (held-row isolation); Miller (compact
> summary compression).
>
> **Do not.** No preselected held rows; no color-only flag signaling; no
> hidden capture cap; no burying the capture-into-Project semantics.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above;
> `../specs/2026-08-13-sweep-wedge-v2-design.md` §User flow 2, §Decisions 4;
> `../product/08-dunton-for-chrome-mvp.md` (capture guards);
> `./_challenges.md` C4.

## Cross-references

- v2 spec §User flow 2, §Decisions 4, §Architecture ③
- Related pages: 21-payload-inspector-guards, 30-sweep-flow, 10-hud-layouts
