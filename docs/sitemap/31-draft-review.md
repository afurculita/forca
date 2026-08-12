---
page: 31-draft-review
section: action-flow
traces-to: F-06 (Cited Draft Review); spec §5.4 S-22; hosts T3 sections S-40/S-44/S-46 (pages 60, 63)
covers: S-22
status: draft
---

# 31 — Structured Draft Review

## Purpose

The hardest information surface in Dunton: render the returned draft —
answer, cited claims, open questions, proposed Brief addition — with source
material and AI-generated text visually distinct at a glance, inside 360px.
Every claim traces to URL + timestamp + excerpt. This page's grammar is
inherited by ask answers (33), comparisons (34), and all T3 sections.

## Wireframe — sidebar

```text
┌──────────────────────────────────────────┐
│ ← Draft · 12 sources → Kitchen Flooring  │
├──────────────────────────────────────────┤
│ ANSWER                        ⟨generated⟩│
│ Engineered oak over underfloor heating   │
│ is viable if board ≤15mm and…            │
│                                          │
│ CLAIMS                             8     │
│ ┌──────────────────────────────────────┐ │
│ │ “Max 15mm board over UFH”            │ │
│ │ ▸ floorco.com · 14:31 · excerpt      │ │
│ ├──────────────────────────────────────┤ │
│ │ “Forum reports cupping at 22mm”      │ │
│ │ ▸ forum.diy · 14:31 · excerpt        │ │
│ └──────────────────────────────────────┘ │
│ OPEN QUESTIONS                     2     │
│ • UFH compatibility unverified for      │
│   herringbone range                      │
│                                          │
│ (T3: Δ delta · health badges · relation  │
│  annotations render here — pages 60/63)  │
│                                          │
│ PROPOSED BRIEF ADDITION       ⟨generated⟩│
│ ┌ preview of what would be written ────┐ │
│ ╔══════════════════════════════════════╗ │
│ ║ [ Review & save… ]      [ Discard ]  ║ │
│ ╚══════════════════════════════════════╝ │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Draft header: action, source count, destination
- **Answer** block — marked ⟨generated⟩ (register: distinct background/
  border/type treatment, never color alone)
- **Claims** list — each claim = quoted source text (source register) +
  provenance line (domain · capture time · expandable excerpt); tap opens
  the excerpt inline
- **Open questions** — generated register, bulleted
- T3 insertion slots: Brief Delta section (S-40), health badges on claim
  provenance (S-44), relation annotations (S-46)
- **Proposed Brief addition** — the exact write preview, feeding page 32
- Primary: Review & save (→ page 32) · Discard (keeps draft recoverable
  per F-12 until explicitly confirmed)

## States

- **S-22 full draft** — as drawn.
- **Sparse result** — few claims, no proposed addition: sections collapse,
  no empty scaffolding.
- **Dense result** — 20+ claims: claims group by source with counts;
  sticky section headers.
- **Draft waiting** (completed while HUD closed) — same surface, entered
  from reopen; "from sweep at 14:32" timestamp.
- **Discarded-but-recoverable** — quiet "draft discarded · undo" affordance
  window.

## UX laws

- **Gestalt proximity + common region** — source-register and
  generated-register content never interleave inside one visual block (P2).
- **Miller's Law** — three fixed sections (answer/claims/questions), not a
  wall of prose.
- **Serial position** — answer first (what), proposed addition last (peak
  decision) directly above the action pair.
- **Von Restorff** — T3 contradiction rows (page 60) will be the standout
  element; reserve the strongest accent for them.

## Do not

- Never render generated text in the same register as quoted source text —
  this is the product's core trust contract (F-06).
- No "Save" directly on this surface for generated content — the diff +
  confirm (page 32) is not skippable.
- No truncating provenance: domain + timestamp always visible per claim.

## Open challenges

- C2: draft-review information architecture — answer-first vs claims-first
  vs write-preview-first.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Let a researcher judge a 12-source cited draft in under a
> minute: what's claimed, what's quoted vs generated, what's still open,
> and exactly what would be written to Notion.
>
> **Layout.** Sidebar body per wireframe; sections answer → claims → open
> questions → proposed addition → actions. Drawer mode: horizontal section
> tabs. Design the two-register system (source vs generated) as a reusable
> grammar — pages 33/34/60/61/63 inherit it.
>
> **Content.** Kitchen-flooring draft: answer on UFH viability; 8 claims
> with domain·time·excerpt provenance (floorco.com, forum.diy, buildhub);
> 2 open questions ("UFH compatibility unverified for herringbone range");
> proposed addition preview; Review & save / Discard.
>
> **Audience.** Skeptical researcher; scans claims before trusting the
> answer. Claims keyboard-expandable; VoiceOver distinguishes registers
> ("quoted from floorco.com" vs "generated"); no color-only distinction.
>
> **States to design.** S-22 full, sparse, dense/grouped, waiting-draft
> re-entry, discarded-undo, with T3 slots occupied (delta + badges +
> annotations), both themes.
>
> **Variations to explore.** 3–5+ distinct takes. Materialize C2: (A)
> answer-first as drawn, (B) claims-first evidence table with answer as
> synthesis footer, (C) write-preview-first ("here's what lands in Notion,
> expand for evidence"). Explore at least two visual treatments of the
> source/generated register split (background tint vs border+glyph vs
> typographic).
>
> **UX-law anchors.** Gestalt common region (register split); serial
> position (decision at the end).
>
> **Do not.** No interleaved registers; no skippable confirm; no truncated
> provenance.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-06;
> `./_challenges.md` C2; pages 60/63 for T3 slots.

## Cross-references

- Spec §4 F-06, §5.4; architecture §3.2
- Related pages: 32-confirm-save, 60-brief-delta, 63-source-health, 33, 34
