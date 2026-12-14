---
page: 65-brief-peek
section: decision-memory
traces-to: F-24 (Brief Peek, FQ-3 accepted); spec §5.7 S-48
covers: S-48
status: deferred
lifecycle: deferred
successor: ../product/08-dunton-for-chrome-mvp.md
phase: post-3 (local Project re-entry view)
---

> **Deferred historical concept — not an implementation contract.** Phase 1
> owns Project re-entry. A future peek, if needed, reads a local Project and
> never fetches or edits a provider-owned Brief.

# 65 — Brief Peek

## Purpose

Read-only Brief summary inside the HUD — current conclusion, constraints,
open questions, recent sources, decision ledger — so T3 reasoning (delta,
countercase, session close) doesn't happen blind to the user's own record.
Fetches only the active Brief (§7 scope rule). "Open in Notion" for
editing.

## Wireframe — peek panel (S-48)

```text
┌──────────────────────────────────────────┐
│ ← Kitchen Flooring          ↗ Notion    │
│    House · updated 3d ago · read-only    │
├──────────────────────────────────────────┤
│ CONCLUSION SO FAR                        │
│ Engineered oak ≤15mm viable; lean        │
│ herringbone if UFH compat confirms       │
│                                          │
│ OPEN QUESTIONS                      2    │
│ • UFH compat for herringbone (Q1)        │
│ • Adhesive vs click over UFH (Q2)        │
│                                          │
│ DECISIONS                           1    │
│ ◆ 14mm herringbone · medium conf         │
│   revisit 1 Nov · supersedes —           │
│                                          │
│ RECENT SOURCES                     12    │
│ ◆ floorco.com · ○ which.co.uk ·          │
│ ◌ forum.diy · +9 more ▸                  │
│                                          │
│ CONSTRAINTS                              │
│ Budget ≤ €55/m² · fitter Sept            │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Header: Brief name, project, freshness, explicit **read-only** marker,
  Open-in-Notion
- Conclusion so far (verbatim from the Brief)
- Open questions (numbered — the Qn ids that relation annotations cite)
- Decisions (ledger cards: decision, confidence, revisit date)
- Recent sources (health-badged, page 63 vocabulary; expandable)
- Constraints

## States

- **S-48 populated** — as drawn.
- **Sparse Brief** — no conclusion/decisions yet: sections state their
  absence honestly ("no conclusion recorded yet"), no fake scaffolding.
- **Loading** — skeleton sections (companion fetch in flight).
- **Fetch failed** — page 40 grammar inline; peek is optional, never
  blocks the flow that opened it.
- **Entered from** — Brief name tap (11), resume banner (62), related-
  Brief banner (66), revisit chip (66): entry context shown as a subtle
  origin line.

## UX laws

- **Recognition over recall** — the whole panel exists to replace
  re-reading the Notion Brief before resuming work.
- **Miller's Law** — five fixed sections, counts on each, collapse past
  threshold.
- **Jakob's Law** — read-only preview register (like a link preview /
  quick-look), visibly not an editor.

## Do not

- No editing affordances of any kind — read-only is the write-policy
  boundary that made F-24 acceptable (spec: "read-only, so no
  write-policy impact").
- Never fetch beyond the active Brief (§7 scope rule).
- Don't duplicate Notion's full layout — this is a summary, not a mirror.

## Open challenges

- C8 (peek is the landing surface for most ambient signals).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Give the researcher their own Brief's state — conclusion,
> open questions, decisions, sources, constraints — in one read-only
> in-HUD panel that makes resuming work cost seconds.
>
> **Layout.** Full-body sidebar panel per wireframe, five sections with
> counts; drawer variant with section tabs. Unmistakable read-only
> register + prominent Open-in-Notion.
>
> **Content.** Kitchen-flooring peek per wireframe: conclusion, Q1/Q2,
> one ledger card (14mm herringbone, medium, revisit 1 Nov), 12
> health-badged sources, constraints.
>
> **Audience.** Returning researcher orienting in <10 seconds. Sections
> keyboard-jumpable; VoiceOver announces "read-only" in the header;
> counts read with section names.
>
> **States to design.** S-48 populated, sparse-Brief, loading skeleton,
> fetch-failed, entry-context variants, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) sectioned document
> as drawn, (B) card-stack (each section a card, conclusion pinned), (C)
> answer-the-question layout ("Where was I? What's open? What did I
> decide?" as literal headers). Explore read-only signaling: header
> badge vs paper-texture register vs locked-field styling.
>
> **UX-law anchors.** Recognition over recall (the panel's reason to
> exist); Miller (five counted sections).
>
> **Do not.** No edit affordances; no beyond-active-Brief data; no Notion
> mirroring.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-24;
> page 63 badge vocabulary.

## Cross-references

- Spec §4 F-24, §5.7; architecture §7 (scope rule)
- Related pages: 11-context-pickers, 62-session-close, 64-decision-ledger, 66-resurfacing-revisit
