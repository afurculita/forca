---
page: 32-confirm-save
section: action-flow
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 6 (Save — explicit confirm, always), §Data model (syn_ artifact: Run id · provider chain · question · source Resource links), §Error handling (save fails)
covers: explicit confirm · synthesis artifact provenance · save receipt
status: draft
---

# 32 — Confirm & Save (Synthesis Artifact)

## Purpose

The write moment. v2 confirms **always** — review-before-write with no
approval-mode loosening. Two honest tiers, both factual: the swept pages
were already captured as Project Resources at dispatch (a receipt, not a
question), and the Synthesis artifact (`syn_…`) needs this explicit
confirmation. The saved artifact records provenance — Run id, provider
chain (requested → actually used), question, links to every source
Resource — and the receipt points at the Project, nowhere else.

## Wireframe — confirm → save success (side panel)

```text
┌──────────────────────────────────────────┐
│ Confirm save → House                     │
├──────────────────────────────────────────┤
│ CAPTURED AT SWEEP                   ✓12  │
│ 12 Resources already in House · list ▸   │
├──────────────────────────────────────────┤
│ SYNTHESIS — NEEDS YOUR CONFIRMATION      │
│ ┌──────────────────────────────────────┐ │
│ │ ⟨generated⟩ answer · 8 claims        │ │
│ │ (1 uncited — will save flagged)      │ │
│ │ · 2 open questions                   │ │
│ ├ provenance ──────────────────────────┤ │
│ │ Run rn_7c21 · Ollama (as requested)  │ │
│ │ Question: "oak over UFH?"            │ │
│ │ Sources: 12 Resource links           │ │
│ └──────────────────────────────────────┘ │
│ ╔══════════════════════════════════════╗ │
│ ║ [ Confirm & save ]  [ Edit ] [ ✕ ]   ║ │
│ ╚══════════════════════════════════════╝ │
├──────────────────────────────────────────┤
│ ── after save ──                         │
│ ✓ Saved to House · syn_9f4a              │
│   1 synthesis · 12 linked Resources      │
│   ↗ Open in Project    ▸ history         │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Destination header (Project name always visible — never confirm into the
  void)
- **Capture receipt:** count + expandable list of Resources captured at
  dispatch, each linking to its Resource in the Project; labeled as what
  already happened ("captured at sweep"), not as a pending decision
- **Confirmation block:** the exact artifact to be written — answer, claim
  count with uncited count called out ("will save flagged"), open
  questions — plus its provenance panel: Run id, provider chain
  (requested → actually used, e.g. after a re-run), question, source
  Resource links
- Actions: Confirm & save / Edit (inline text edit of the answer and
  claims before confirm) / dismiss (draft persists)
- **Save success:** artifact id, what landed, Open-in-Project link,
  activity-history link

## States

- **Confirm** — required for every synthesis save, no exceptions (v2 keeps
  a single approval posture; graduated modes are a platform successor,
  out of scope).
- **Capture receipt** — always present after a sweep; expanding shows
  per-Resource rows.
- **Uncited claims present** — the confirmation block names the count;
  saving stores them flagged; confirm is not blocked.
- **Save success** — terminal; quiet, factual, linked into the Project.
- **Confirm declined** — draft persists (side panel keeps it recoverable);
  nothing half-written.
- **Save fails / Runtime down** — draft retained locally with an explicit
  Retry; never background replay; Runtime health indicator per the MVP
  recovery flow (v2 §Error handling).

## UX laws

- **Peak-End** — save success ends every successful session; it should be
  the most polished 80px in the product.
- **Tesler's Law** — the capture-at-dispatch vs confirm-to-save split is
  policy complexity; the UI shows only its result: "already in your
  Project (captured)" vs "needs you (synthesis)".
- **Hick's Law** — exactly one primary action in the confirm block.
- **Von Restorff** — the uncited-count callout is the visual event inside
  the confirmation block.

## Do not

- Never blend the capture receipt and the confirmation block into one
  list — captured-fact vs pending-decision is the design.
- No save path that skips this confirm — v2 has no auto-save for
  generated content and no approval-mode loosening.
- No celebration animation on success — a receipt, not a reward (voice).
- Receipts and links point at the Project (and history) only — no
  third-party destinations, no Notion.
- Never trim the provenance panel to "looks cleaner" — Run id, provider
  chain, question, and Resource links are the artifact's credibility.

## Open challenges

- C6: confirmation ergonomics — inline card vs modal vs side-by-side.
- New: Edit scope — how much of a cited draft is editable before the
  citations stop being honest? (Editing claim text vs answer only.)

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Make the save moment physically legible: Resources already
> captured (receipt), synthesis awaiting explicit confirmation (with full
> provenance), ending in a quiet receipt that points into the Project.
>
> **Layout.** Side-panel flow continuing from page 31; three stacked zones
> (capture receipt / confirmation block / result) per wireframe. Page 36
> reuses the same confirm block at full width — design it as a portable
> unit.
>
> **Content.** `Confirm save → House`; capture receipt `12 Resources
> already in House`; confirmation block with `answer · 8 claims (1 uncited
> — will save flagged) · 2 open questions` and provenance `Run rn_7c21 ·
> Ollama (as requested) · question · 12 Resource links`; success `Saved to
> House · syn_9f4a · Open in Project · history`.
>
> **Constraints.** Explicit confirm always — design no fast path around
> it, and no approval-mode UI. Permission-posture honesty: the capture
> receipt is a statement of what already happened at dispatch — it must
> read as fact, not as something being asked now; uncited flags survive
> into the saved artifact visibly. All links point at the Project.
>
> **Audience.** User at decision fatigue's end — minimize reading, never
> minimize control. Confirm keyboard-submittable; VoiceOver reads the
> uncited count and the provenance summary; readable at 360px.
>
> **States to design.** Confirm (clean and with-uncited variants), capture
> receipt expanded, edit-before-confirm, confirm-declined, save success,
> save-failed with Retry + Runtime health, both themes.
>
> **Variations to explore.** 3–5+ distinct takes. Materialize C6: (A)
> inline stacked card as drawn, (B) modal takeover with focus trap, (C)
> side-by-side artifact/provenance panes (page-36/wide only). Explore
> provenance treatments: collapsed line vs fact table vs timeline. Explore
> receipt grammars for success: single line vs mini-card with Resource
> count.
>
> **UX-law anchors.** Peak-End (save success); Tesler (two labeled zones
> absorb the policy split).
>
> **Do not.** No merged receipt/confirm lists; no skippable confirm; no
> confetti; no non-Project destinations; no hidden provenance.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above;
> `../specs/2026-08-13-sweep-wedge-v2-design.md` §User flow 6, §Data
> model, §Error handling; `./_challenges.md` C6.

## Cross-references

- v2 spec §User flow 6, §Data model, §Architecture ⑦, §Error handling
- Related pages: 31-draft-review, 36-project-review-page,
  50-activity-history
