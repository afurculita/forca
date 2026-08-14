---
page: 31-draft-review
section: action-flow
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 5 (Review — side panel), §Data model (claims[] · citations · uncited badge · open_questions[])
covers: side-panel draft review · citation chips · uncited badge · quality banner · open-as-page
status: draft
---

# 31 — Structured Draft Review (Side Panel)

## Purpose

The hardest information surface in Dunton, and a **side panel** surface in
v2 (the HUD invokes; the panel reviews). Render the returned draft —
answer, cited claims, open questions — with source material and generated
text visually distinct at a glance. Every citation chip expands to source
excerpt + URL + capture timestamp, pointing at the captured Resource, never
the live web. A claim the model failed to cite carries a visible
**uncited** badge — honest, never silently passed or dropped. Local-model
drafts carry a quality banner offering "re-run with a stronger provider".
**"Open as page"** (→ page 36) is always available and visually promoted
when the draft overflows the panel — no hard threshold, no forced switch.

## Wireframe — side panel

```text
┌──────────────────────────────────────────┐
│ ← Draft · 12 sources · House             │
│ ╭──────────────────────────────────────╮ │
│ │ ◇ Drafted with Ollama (local model)  │ │
│ │ [ Re-run with stronger provider ▾ ]  │ │
│ ╰──────────────────────────────────────╯ │
├──────────────────────────────────────────┤
│ ANSWER                        ⟨generated⟩│
│ Engineered oak over underfloor heating   │
│ is viable if board ≤15mm and…            │
│                                          │
│ CLAIMS                             8     │
│ ┌──────────────────────────────────────┐ │
│ │ “Max 15mm board over UFH”            │ │
│ │ ▸ floorco.com · captured 14:31       │ │
│ │   (excerpt from Resource)            │ │
│ ├──────────────────────────────────────┤ │
│ │ “Herringbone rated for UFH”          │ │
│ │ ⚠ UNCITED — no source found          │ │
│ └──────────────────────────────────────┘ │
│ OPEN QUESTIONS                     2     │
│ • UFH compatibility unverified for      │
│   herringbone range                      │
│                                          │
│ [ ↗ Open as page ]  ← promoted when the  │
│                       draft overflows    │
│ ╔══════════════════════════════════════╗ │
│ ║ [ Save to House… ]      [ Discard ]  ║ │
│ ╚══════════════════════════════════════╝ │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Draft header: source count, destination Project
- **Quality banner** (local-model drafts): provider used + "re-run with a
  stronger provider" (same sources, same question, new Run; entry into
  page 11's provider options)
- **Answer** block — marked ⟨generated⟩ (register: distinct background/
  border/type treatment, never color alone)
- **Claims** list — each claim = claim text + citation chips; a chip
  expands inline to source excerpt + URL + capture timestamp, drawn from
  the captured Resource (`{resource_id, excerpt, capture_timestamp, url}`)
- **Uncited badge** — a claim with no citations renders with a visible
  badge and saves flagged as such (RS-2 invariant, enforced structurally)
- **Open questions** — generated register, bulleted
- **Open as page** — always present; promoted (larger, earlier) on
  overflow; opens page 36 with the same draft, nothing lost
- Primary: Save to {Project}… (→ page 32 explicit confirm) · Discard
  (draft recoverable until confirmed)

## States

- **Full draft** — as drawn.
- **Sparse result** — few claims, no open questions: sections collapse, no
  empty scaffolding.
- **Overflowing draft** — panel promotes Open as page; panel content
  remains complete and scrollable — promotion, never a forced switch.
- **Uncited claims present** — badges render inline; a count surfaces near
  the header ("2 uncited"); save is not blocked, saving flags them.
- **Harness draft** — draft produced by a stronger provider (Claude Code /
  Codex): no quality banner; provider still named in the header.
- **Draft waiting** (Run completed while browser closed) — the side panel
  surfaces this draft on reopen; "from sweep at 14:32" timestamp.
- **Discarded-but-recoverable** — quiet "draft discarded · undo"
  affordance window.
- **Malformed output** — structured `invalid_result` state: error framing,
  re-run / switch-provider offered, **no save control rendered** (v2
  §Error handling).

## UX laws

- **Gestalt proximity + common region** — source-register and
  generated-register content never interleave inside one visual block.
- **Miller's Law** — three fixed sections (answer/claims/questions), not a
  wall of prose.
- **Serial position** — answer first (what), save decision last, directly
  above the action pair.
- **Von Restorff** — the uncited badge is the standout element; reserve
  the strongest accent for honesty marks, not decoration.

## Do not

- Never render generated text in the same register as quoted source text —
  the product's core trust contract.
- No "Save" that skips page 32 — explicit confirm is unconditional in v2
  (no approval-mode loosening).
- No truncating provenance: URL + capture timestamp always visible per
  expanded citation.
- Never hide, drop, or auto-fix an uncited claim — the badge is the
  feature.
- Never review in the HUD or force the full page — panel first, page by
  choice.

## Open challenges

- C2: draft-review information architecture — answer-first vs claims-first.
- New: promotion grammar for Open as page — when does "available" become
  "promoted" without becoming nagging?

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Let a researcher judge a 12-source cited draft in under a
> minute inside the browser side panel: what's claimed, what's cited vs
> uncited, what's still open — and escalate to a full page when the draft
> deserves more room.
>
> **Layout.** MV3 side panel (~360–400px) per wireframe; sections quality
> banner → answer → claims → open questions → open-as-page → actions.
> Design the two-register system (source vs generated) as a reusable
> grammar — page 36 inherits it at full width.
>
> **Content.** Kitchen-flooring draft: answer on UFH viability; 8 claims —
> 7 cited (floorco.com · captured 14:31 · excerpt), 1 with `⚠ UNCITED — no
> source found`; 2 open questions; quality banner "Drafted with Ollama
> (local model) · Re-run with stronger provider"; `Open as page`;
> `Save to House… / Discard`.
>
> **Constraints.** This surface is the side panel — the HUD invokes and
> shows progress, it never reviews. Permission-posture honesty: citations
> point at captured Resources (capture timestamp visible), never the live
> web; uncited claims are visibly badged, never dropped; explicit confirm
> (page 32) is unconditional — design no shortcut around it.
>
> **Audience.** Skeptical researcher; scans claims before trusting the
> answer. Citation chips keyboard-expandable; VoiceOver distinguishes
> registers ("cited from floorco.com, captured 14:31" vs "generated" vs
> "uncited claim"); no color-only distinction.
>
> **States to design.** Full, sparse, overflowing (promoted open-as-page),
> uncited-present, harness draft (no banner), waiting-draft re-entry after
> browser restart, discarded-undo, malformed-output `invalid_result` (no
> save control), both themes.
>
> **Variations to explore.** 3–5+ distinct takes. Materialize C2: (A)
> answer-first as drawn, (B) claims-first evidence list with answer as
> synthesis footer, (C) question-anchored — the user's question pinned as
> title, answer + evidence below. Explore two+ treatments of the
> cited/uncited/generated register split, and two+ promotion grammars for
> Open as page (inline banner vs floating affordance vs header morph).
>
> **UX-law anchors.** Gestalt common region (register split); Von Restorff
> (uncited badge); serial position (decision at the end).
>
> **Do not.** No interleaved registers; no skippable confirm; no truncated
> provenance; no silently passed uncited claims; no forced full-page
> switch.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above;
> `../specs/2026-08-13-sweep-wedge-v2-design.md` §User flow 5, §Data
> model, §Error handling; `./_challenges.md` C2; page 36 for the
> escalation target.

## Cross-references

- v2 spec §User flow 5, §Data model, §Architecture ⑥
- Related pages: 32-confirm-save, 36-project-review-page, 30-sweep-flow,
  11-context-pickers (re-run provider entry)
