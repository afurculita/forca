---
page: 63-source-health
section: decision-memory
traces-to: F-20 (Source Health); spec §5.7 S-44
covers: S-44
status: deferred
lifecycle: deferred
successor: ../roadmap/00-implementation-sequence.md#phase-6--browser-runs-and-bounded-automation
phase: 6 (evidence-quality display)
---

> **Deferred historical concept — not an implementation contract.** Phase 3
> keeps capture provenance and citations; evidence-quality classification is
> a later Phase 6 policy/display decision, re-derived for Project Resources.

# 63 — Source Health Badges

## Purpose

Classify every source — manufacturer claim, independent review, forum
anecdote, retailer copy, stale fact — and show the class wherever sources
appear (tray, drafts, Notion rows). A conclusion resting on three
manufacturer pages must *look* different from one resting on independent
reviews. This is a cross-cutting badge system, not a screen.

## Wireframe — badge system across surfaces

```text
BADGE VOCABULARY (glyph + word, never color alone)
 ◆ manufacturer   ○ independent   ◌ forum
 ▢ retailer       ⌛ stale (>90d)

IN TRAY (page 20 rows)          IN DRAFT CLAIMS (page 31)
 ☑ ◆ floorco.com  Oak…          │ “Max 15mm over UFH”
 ☑ ◌ forum.diy    UFH…          │ ▸ floorco.com · ◆ manufacturer

IN DRAFT SYNTHESIS (mix statement)
┌──────────────────────────────────────────┐
│ EVIDENCE MIX                             │
│ ◆◆◆ 3 manufacturer · ○ 1 independent    │
│ ◌ 2 forum · ▢ 4 retailer                │
│ ⚠ The 15mm limit rests on manufacturer  │
│   sources only.                          │
└──────────────────────────────────────────┘

IN DELTA (page 60): ⌛ stale flags on old claims
```

## Content

- **Badge vocabulary:** five classes, each = glyph + short word; identical
  rendering in tray rows, claim provenance lines, countercase points, and
  the Notion Source "Health" property
- **Evidence-mix statement:** draft synthesis states the mix and flags
  monoculture ("rests on manufacturer sources only")
- **Stale flagging:** ⌛ appears on later deltas when a source ages past
  threshold

## States

- **S-44 badges in tray** — compact glyph per row; expanded row shows the
  word.
- **S-44 badges in draft** — on every claim's provenance line.
- **Evidence-mix block** — healthy mix vs monoculture-warning variants.
- **Unclassified source** — honest "unclassified" state (no guessing
  theater); classification happens at capture.
- **Stale re-flag** — in delta context (page 60).

## UX laws

- **Preattentive processing** — glyph system readable at scan speed
  without legend consultation after first learning.
- **Von Restorff** — the monoculture warning is the standout; individual
  badges stay quiet.
- **Consistency (Jakob internal)** — one vocabulary everywhere; a badge
  never means something different in a different panel.

## Do not

- Never color-only class coding (accessibility floor).
- Badges never editorialize ("bad source") — class is a fact, weighing is
  the synthesis's job.
- Don't badge-spam the compact tray summary — classes appear at row level,
  the summary keeps counts.

## Open challenges

- C4 (badge placement depends on tray representation).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Design a five-class source-health badge system (manufacturer /
> independent / forum / retailer / stale) that reads at scan speed across
> tray rows, claim provenances, and an evidence-mix statement — glyph +
> word, never color alone.
>
> **Layout.** Not a screen — a system: show it applied to page 20's tray
> rows, page 31's claim lines, page 60's delta (stale flags), and the
> evidence-mix block per wireframe.
>
> **Content.** Kitchen-flooring mix: 3 manufacturer, 1 independent, 2
> forum, 4 retailer; monoculture warning "The 15mm limit rests on
> manufacturer sources only"; a stale 3-Jun forum claim.
>
> **Audience.** Scanning researcher. Badges legible at 12–13px contexts;
> VoiceOver reads class as part of the provenance sentence; colorblind-
> safe by construction (glyph-primary).
>
> **States to design.** Badges in tray/draft/countercase contexts,
> evidence-mix healthy vs monoculture, unclassified, stale re-flag, both
> themes.
>
> **Variations to explore.** 3–5+ distinct systems: (A) geometric glyphs
> as drawn, (B) letterform badges (M/I/F/R in shapes), (C) position-
> encoded (class as a left-edge tick system). Explore evidence-mix
> presentations: count line vs proportional bar vs mini-grid.
>
> **UX-law anchors.** Preattentive processing (scan-speed glyphs);
> Von Restorff (monoculture warning only standout).
>
> **Do not.** No color-only coding; no judgment language; no summary-level
> badge spam.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-20;
> pages 20/31/60.

## Cross-references

- Spec §4 F-20, §5.7
- Related pages: 20-source-tray, 31-draft-review, 60-brief-delta, 61-countercase
