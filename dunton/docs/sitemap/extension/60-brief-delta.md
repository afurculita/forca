---
page: 60-brief-delta
section: decision-memory
traces-to: F-17 (Brief Delta), F-22 (Brief-Aware Additions); spec §5.7 S-40, S-46
covers: S-40, S-46
status: deferred
lifecycle: deferred
successor: ../roadmap/00-implementation-sequence.md#phase-6--browser-runs-and-bounded-automation
phase: 6 (Project synthesis delta)
---

> **Deferred historical concept — not an implementation contract.** Phase 6
> may re-derive this as a Project artifact delta after reviewed Runs and
> Change Sets are stable; it must not restore Brief/Notion authority.

# 60 — Brief Delta & Relation Annotations

## Purpose

Make research compound: each sweep against a non-empty Brief reports what
it **adds, confirms, or contradicts** (F-17), and each new source is
annotated with which open question it answers or fails to answer (F-22).
Contradiction surfacing is a validated differentiator — treat it as the
star, not polish. Both render as sections inside the draft review (page
31).

## Wireframe — delta section (S-40) + relation annotation (S-46)

```text
┌──────────────────────────────────────────┐
│ Δ AGAINST KITCHEN FLOORING BRIEF         │
│ ┌ NEW (3) ─────────────────────────────┐ │
│ │ + Herringbone range max 14mm         │ │
│ ├ CONFIRMS (2) ────────────────────────┤ │
│ │ ≈ 15mm board limit (2nd source)      │ │
│ ├ ╔ CONTRADICTS (1) ══════════════════╗│ │
│ │ ║ Brief: "22mm OK over UFH"         ║│ │
│ │ ║   ▸ old-forum.com · 3 Jun         ║│ │
│ │ ║ New: "max 15mm over UFH"          ║│ │
│ │ ║   ▸ floorco.com · today           ║│ │
│ │ ╚═══════════════════════════════════╝│ │
│ └──────────────────────────────────────┘ │
│ SOURCE RELATIONS                         │
│ • buildhub guide → answers Q2 (install   │
│   time) ✓                                │
│ • forum thread → irrelevant to Q1        │
│ • retailer page → raises new question:   │
│   "adhesive vs click over UFH?"          │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Delta header naming the Brief compared against
- Three delta groups: **New** / **Confirms** / **Contradicts** — with
  counts; contradictions carry both sources (Brief-side + new-side, each
  with provenance)
- Relation annotations: per-source line — answers Qn ✓ / irrelevant to Qn /
  raises new question — confirmed annotations update open-question status
- Both sections are part of the draft; recording them flows through page
  32's confirm

## States

- **S-40 delta** — all three groups; empty groups collapse.
- **Contradiction-free sweep** — delta compresses to one quiet line
  ("3 new · 2 confirming · no contradictions").
- **First sweep into empty Brief** — no delta section at all (nothing to
  compare); annotations may still appear if open questions exist.
- **S-46 relations** — answered / irrelevant / raises-new variants.
- **Stale-source flag** — delta marks claims resting on stale sources
  (pairs with F-20, page 63).

## UX laws

- **Von Restorff** — contradictions get the strongest visual isolation in
  the entire product (double-border emphasis); they are the reason T3
  exists.
- **Gestalt similarity** — new/confirms/contradicts share one anatomy so
  scanning teaches itself.
- **Miller's Law** — three groups, counted, collapsible.

## Do not

- Never bury contradictions below new items — contradictions lead or get
  the emphasis treatment, always.
- Never auto-resolve a contradiction (pick a winner) — Dunton presents
  both sources; the user decides.
- Annotations never invent questions the Brief doesn't have — "raises new
  question" is explicitly marked as new.

## Open challenges

- C2: where the delta sits in draft IA (before or after claims).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Show, inside a draft review, how this sweep changes what the
> Brief already believes — new, confirming, contradicting — and how each
> source relates to the Brief's open questions.
>
> **Layout.** Two sections slotting into page 31's draft flow (design them
> as modular sections, not a separate screen); sidebar-first, drawer
> adaptation.
>
> **Content.** Kitchen-flooring delta per wireframe: 3 new / 2 confirms /
> 1 contradiction (22mm vs 15mm over UFH, both provenances); relations:
> answers Q2 ✓, irrelevant to Q1, raises "adhesive vs click over UFH?".
>
> **Audience.** Returning researcher whose Brief has history. The
> contradiction must be un-missable in a 3-second scan; VoiceOver
> announces contradiction count first; no color-only group coding.
>
> **States to design.** S-40 full, contradiction-free compressed line,
> first-sweep absent state, S-46 three variants, stale-source flag, both
> themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) grouped stack as
> drawn, (B) contradiction-led (contradictions pinned to top of the whole
> draft), (C) per-claim inline badges (Δ markers scattered through the
> claims list instead of a separate section). Explore contradiction
> anatomies: side-by-side vs stacked-versus vs old-strikethrough.
>
> **UX-law anchors.** Von Restorff (contradiction isolation); Gestalt
> similarity (shared group anatomy).
>
> **Do not.** No buried contradictions; no auto-resolution; no invented
> questions.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4
> F-17/F-22; page 31.

## Cross-references

- Spec §4 F-17, F-22; §5.7; §7 signal 6
- Related pages: 31-draft-review, 61-countercase, 63-source-health
