---
page: 34-compare-tabs
section: action-flow
traces-to: F-15 (Compare Selected Tabs, T2); spec §5.4 S-30, S-31 (S-27 reserved state shared with page 33)
covers: S-30, S-31
status: deferred
lifecycle: deferred
successor: ../specs/2026-08-13-sweep-wedge-v2-design.md
phase: post-3 (separate verb only if re-derived)
---

> **Deferred historical concept — not an implementation contract; not in sweep-wedge v2** (Approach A,
> [specs/2026-08-13-sweep-wedge-v2-design.md](../../specs/2026-08-13-sweep-wedge-v2-design.md));
> tray-narrowing + a comparative question covers compare.

# 34 — Compare Selected Tabs

## Purpose

The decision moment of research: a deliberately selected set of tabs
becomes a cited comparison matrix instead of mental juggling. Product-work
scenario: five SDK tabs → matrix with per-claim citations (+ T3
Countercase hook: "the benchmark favoring SDK A comes from SDK A's blog").

## Wireframe — tab-add flow (S-30) → comparison result (S-31)

```text
┌──────────────────────────────────────────┐
│ ← Compare tabs                           │
│ Pick tabs to compare (2–8)               │
│ ☑ sdk-a.dev      docs                    │
│ ☑ sdk-b.io       pricing                 │
│ ☑ github.com     sdk-b issues            │
│ ☐ news.site      unrelated               │
│ ╔══════════════════════════════════════╗ │
│ ║ [ Compare 3 tabs ]                   ║ │
│ ╚══════════════════════════════════════╝ │
├──────────────────────────────────────────┤
│ COMPARISON                    ⟨generated⟩│
│ ┌────────────┬────────┬────────┐ ⇆ scroll│
│ │            │ SDK A  │ SDK B  │         │
│ │ Pricing    │ $99 ▸  │ $49 ▸  │         │
│ │ Self-host  │ no  ▸  │ yes ▸  │         │
│ │ Maturity   │ 3y  ▸  │ 1y  ▸  │         │
│ └────────────┴────────┴────────┘         │
│ ▸ = claim provenance (domain · time)     │
│ OPEN QUESTIONS                      2    │
│ ╔══════════════════════════════════════╗ │
│ ║ [ Add comparison to Brief… ] [ Done ]║ │
│ ╚══════════════════════════════════════╝ │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Tab-add flow: current-window tab list with checkboxes (current page
  preselected), count guidance (2–8), primary verb carries the count
- Comparison matrix: criteria rows × subject columns; every cell carries
  provenance (▸ expands claim + domain + timestamp); generated register
- Open questions below the matrix
- Rail: Add comparison to Brief… (→ page 32) / Done

## States

- **S-30 tab-add** — mixed selection; too-few (<2) disables verb with
  reason; sensitive tabs appear held (page 21 rules apply).
- **S-31 matrix** — 2–3 columns fit; 4+ columns horizontally scroll with
  sticky criteria column; per-cell empty value = "not stated ▸" (a finding,
  not a gap).
- **Drawer mode** — the matrix's natural home: full-width table.
- **Conflicting claims in one cell** — both values shown stacked with both
  provenances (pre-echo of T3 delta grammar).
- **In-flight** — page 30 job grammar.

## UX laws

- **Miller's Law** — matrix caps visible columns; criteria rows grouped by
  theme past 7.
- **Gestalt common fate** — one column = one subject; column hover/focus
  highlights unify scanning.
- **Von Restorff** — conflicting-cell treatment stands out; it is the
  comparison's most valuable output.
- **Fitts's Law** — provenance targets in cells stay ≥28px despite density.

## Do not

- Never hide provenance to make the table prettier — a matrix without
  citations is exactly the competitor chat-tab output Dunton exists to
  beat.
- No auto-selected "all tabs" — comparison is deliberate selection (F-15).
- Don't fabricate values for empty cells; "not stated" is the honest cell.

## Open challenges

- C1 (flow model); C4 (tab-add inherits tray representation).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Turn 3–5 deliberately chosen tabs into a scannable, fully cited
> comparison matrix that survives a 360px sidebar and shines in the bottom
> drawer.
>
> **Layout.** Two phases per wireframe: checkbox tab-add, then matrix with
> sticky criteria column + horizontal scroll. Drawer variant is the
> full-width hero of this page — design it first-class, not as an
> afterthought.
>
> **Content.** SDK scenario: subjects SDK A / SDK B (+ SDK C in dense
> variant); criteria Pricing, Self-host, Maturity, License, Benchmarks;
> cell provenances (sdk-a.dev · 16:12); conflicting cell: benchmark claim
> with two sources; open questions; `Add comparison to Brief… / Done`.
>
> **Audience.** Decision-making researcher comparing options. Matrix
> keyboard-navigable cell-by-cell; VoiceOver reads cell + provenance;
> horizontal scroll has visible affordance, never discovery-by-accident.
>
> **States to design.** S-30 (normal/too-few/with-held-tabs), S-31 (2-col
> fit, 4-col scroll, conflicting cell, "not stated" cells), drawer-mode
> matrix, in-flight, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) classic
> criteria-rows matrix as drawn, (B) stacked per-subject cards with aligned
> criteria (sidebar-friendly), (C) criteria-first list where each row
> expands to per-subject values. Explore conflicting-cell treatments and
> provenance-density options (always-visible vs expand-on-focus).
>
> **UX-law anchors.** Gestalt common fate (column scanning); Von Restorff
> (conflict cells).
>
> **Do not.** No citation-free cells; no auto-select-all; no invented
> values.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-15;
> page 31 register grammar; `./_challenges.md` C1, C4.

## Cross-references

- Spec §4 F-15, §5.4; §2.3 (product-work scenario)
- Related pages: 20-source-tray, 31-draft-review, 61-countercase
