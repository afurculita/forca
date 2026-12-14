---
page: 64-decision-ledger
section: decision-memory
traces-to: F-21 (Decision Ledger); spec §5.7 S-45
covers: S-45
status: deferred
lifecycle: deferred
successor: ../roadmap/00-implementation-sequence.md#phase-6--browser-runs-and-bounded-automation
phase: 6 (Project decision record)
---

> **Deferred historical concept — not an implementation contract.** A future
> local Project decision record must use reviewed Change Sets and explicit
> local writes; it must not revive the Brief/Notion model.

# 64 — Decision Ledger Entry

## Purpose

Record confirmed decisions with confidence, constraints, and a deliberate
revisit date on the Brief — so "what did we decide and why" survives, and
decisions expire instead of silently going stale. Feeds Brief Peek's
ledger section (65) and revisit reminders (66).

## Wireframe — entry form + confirm (S-45)

```text
┌──────────────────────────────────────────┐
│ Record decision · Kitchen Flooring       │
├──────────────────────────────────────────┤
│ Decision                                 │
│ ┌ Go with 14mm engineered herringbone, ┐ │
│ │ FloorCo range, adhesive install      │ │
│ └──────────────────────────────────────┘ │
│ Confidence   ○ low  ● medium  ○ high     │
│ Constraints                              │
│ ┌ Budget ≤ €55/m²; fitter available    ┐ │
│ │ Sept; UFH compat per fitter call     │ │
│ └──────────────────────────────────────┘ │
│ Revisit      [ 2026-11-01 ▾ ]  in 3 mo  │
│              why: "price season ends"    │
│ ──────────────────────────────────────── │
│ Writes to Brief as a ledger entry:       │
│ ┌ diff preview (page 32 grammar) ──────┐ │
│ ╔══════════════════════════════════════╗ │
│ ║ [ Confirm & record ]      [ Cancel ] ║ │
│ ╚══════════════════════════════════════╝ │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Header naming the Brief
- Decision text (prefillable from a draft's conclusion or countercase
  outcome)
- Confidence — three-level radio, deliberately coarse
- Constraints — free text, the "why it could change" record
- Revisit date — date picker with relative hint + optional reason
- Diff preview + confirm (a ledger entry is a material change, §3.3)

## States

- **S-45 form** — blank standalone vs prefilled-from-draft.
- **Diff + confirm** — page 32 grammar; ledger entries append, never
  overwrite prior decisions (history preserved).
- **Recorded receipt** — with Notion link; ledger count increments in
  Brief Peek.
- **Superseding decision** — recording when a prior decision exists:
  explicit "supersedes decision of 12 Jun" marker, old entry preserved.
- **No revisit date** — allowed but nudged once ("decisions without
  revisit dates go stale silently").

## UX laws

- **Commitment devices** — the revisit date converts a vague intention
  into a checkable artifact; the form's design should make skipping it
  feel like leaving something open.
- **Hick's Law** — three confidence levels, not a percentage slider.
- **Recognition over recall** — constraints captured now are the future
  self's context.

## Do not

- No precision theater (confidence percentages, decision matrices).
- Never overwrite a previous decision — supersede and preserve.
- No auto-recording from a countercase or draft — always through this
  form + confirm.

## Open challenges

- C6 (confirm ergonomics apply to the ledger diff).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Record a decision with confidence, constraints, and a
> deliberate revisit date — through a diff-confirmed write that appends to
> the Brief's ledger.
>
> **Layout.** Form panel in the sidebar per wireframe: decision →
> confidence → constraints → revisit → diff/confirm. Drawer variant:
> two-column form.
>
> **Content.** Flooring decision per wireframe: 14mm herringbone
> decision text, medium confidence, budget/fitter/UFH constraints, revisit
> 2026-11-01 "price season ends", supersedes-marker variant.
>
> **Audience.** A decider closing a research thread. Form fully
> keyboard-navigable; date picker accessible; VoiceOver reads the diff
> before confirm.
>
> **States to design.** S-45 blank/prefilled, diff+confirm, receipt,
> superseding variant, no-revisit nudge, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) vertical form as
> drawn, (B) sentence-builder ("We decided ___ with ___ confidence,
> revisit by ___"), (C) card-preview-first (show the finished ledger card,
> edit its fields in place). Materialize C6 on the confirm step. Explore
> revisit-date affordances: presets (1/3/6 mo) vs calendar vs
> reason-first.
>
> **UX-law anchors.** Commitment device (revisit date); Hick (coarse
> confidence).
>
> **Do not.** No percentage confidence; no overwriting; no confirm bypass.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-21;
> page 32 diff grammar.

## Cross-references

- Spec §4 F-21, §5.7
- Related pages: 32-confirm-save, 61-countercase, 65-brief-peek, 66-resurfacing-revisit
