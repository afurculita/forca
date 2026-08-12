---
page: 32-confirm-save
section: action-flow
traces-to: F-06 (Write Policy), F-12 (duplicates); spec §5.4 S-23, S-24, S-25, S-26
covers: S-23, S-24, S-25, S-26
status: draft
---

# 32 — Confirm, Receipts & Save Success

## Purpose

The write-policy moment. Exact source appends may auto-save (with a
receipt); generated synthesis shows a diff and requires specific
confirmation; duplicates prompt a choice; success ends with Notion links.
This is the product's peak-end — the design must make "nothing lands
unreviewed" feel effortless, not bureaucratic.

## Wireframe — diff + confirm (S-23) → save success (S-26)

```text
┌──────────────────────────────────────────┐
│ Confirm write → Kitchen Flooring         │
├──────────────────────────────────────────┤
│ AUTO-SAVED (exact sources)          ✓12  │
│ 12 source rows appended · receipt ▸      │
├──────────────────────────────────────────┤
│ NEEDS YOUR CONFIRMATION      ⟨generated⟩ │
│ ┌ Brief: Conclusion ───────────────────┐ │
│ │ − (empty)                            │ │
│ │ + Engineered oak viable over UFH if  │ │
│ │ + board ≤15mm; herringbone TBD       │ │
│ ├ Brief: Open questions ───────────────┤ │
│ │ + UFH compat for herringbone range   │ │
│ └──────────────────────────────────────┘ │
│ ╔══════════════════════════════════════╗ │
│ ║ [ Confirm & write ]  [ Edit ] [ ✕ ]  ║ │
│ ╚══════════════════════════════════════╝ │
├──────────────────────────────────────────┤
│ ── after write ──                        │
│ ✓ Saved to Kitchen Flooring              │
│   12 sources · 1 conclusion · 1 question │
│   ↗ Open Brief in Notion   ▸ history     │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Destination header (Brief name always visible — never confirm into the
  void)
- **Auto-append receipt (S-24):** count + expandable list of exact source
  rows already written, each with its Notion link; labeled as policy
  ("exact sources auto-save")
- **Diff block (S-23):** per-Brief-property diff (− existing / + proposed),
  generated register; Confirm & write / Edit / dismiss
- **Duplicate prompt (S-25):** inline row-level choice — "bank.com already
  in this Brief: link existing ● / add new capture ○"
- **Save success (S-26):** counts of what landed, Open-in-Notion link,
  activity-history link

## States

- **S-23 diff + confirm** — required for any generated/material write; Edit
  drops into inline text edit of the proposed addition before confirm.
- **S-24 auto-append receipt** — appears even when nothing needs
  confirmation (pure add_to_brief case, page 35).
- **S-25 duplicate resolution** — per-source; choices remembered for the
  batch, never globally.
- **S-26 save success** — terminal; quiet, factual, linked. In Auto
  approval mode (T3, page 67), S-26 carries the mode indicator (S-55).
- **Confirm declined** — draft persists (F-12); nothing half-written.

## UX laws

- **Peak-End** — S-26 is the end of every successful session; it should be
  the most polished 80px in the product.
- **Tesler's Law** — the two-tier policy is complex; the UI shows only its
  result: "already saved (exact)" vs "needs you (generated)".
- **Hick's Law** — exactly one primary action per confirm block.
- **Von Restorff** — the diff's + lines are the visual event.

## Do not

- Never blend auto-saved and needs-confirmation content into one list —
  the policy boundary is the design (F-06).
- No "confirm all" that spans multiple material changes without showing
  each diff.
- No celebration animation on S-26 — a receipt, not a reward (voice).
- Delete/move/share/publish controls never appear (spec §6).

## Open challenges

- C6: confirmation ergonomics — modal vs inline card vs side-by-side.
- C9: approval-mode visibility on receipts and confirms.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Make the write-policy boundary physically visible: exact
> sources already saved with receipts, generated changes confirmed via
> diff, duplicates resolved inline — ending in a quiet, linked receipt.
>
> **Layout.** Sidebar flow continuing from page 31; three stacked zones
> (auto-saved / needs-confirmation / result) per wireframe. Drawer
> adaptation with the diff as the expanded zone.
>
> **Content.** `Saved to Kitchen Flooring · 12 sources · 1 conclusion · 1
> question`; property-level diff (Conclusion, Open questions); duplicate
> row "bank.com already in this Brief — link existing / add new capture";
> Open-in-Notion + history links.
>
> **Audience.** User at decision fatigue's end — minimize reading, never
> minimize control. Diff readable at 360px; confirm keyboard-submittable;
> VoiceOver reads diff as "removing… adding…".
>
> **States to design.** S-23 (first-write empty-diff and change-diff
> variants), S-24, S-25, S-26, confirm-declined, edit-before-confirm, Auto-
> mode receipt with S-55 indicator, both themes.
>
> **Variations to explore.** 3–5+ distinct takes. Materialize C6: (A)
> inline stacked card as drawn, (B) modal takeover with focus trap, (C)
> side-by-side before/after panes (drawer/wide only). Materialize C9 on
> S-26: mode always visible vs only-on-deviation vs tucked in history.
> Explore diff grammars: unified +/− vs property cards vs annotated
> preview.
>
> **UX-law anchors.** Peak-End (S-26); Tesler (policy complexity absorbed
> into two labeled zones).
>
> **Do not.** No merged auto/confirm lists; no batch-confirm without
> per-diff visibility; no confetti.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../architecture.md` §3.3
> write-policy table; `./_challenges.md` C6, C9.

## Cross-references

- Spec §4 F-06, §5.4; architecture §3.3
- Related pages: 31-draft-review, 35-add-to-brief, 50-activity-history, 67-approval-modes
