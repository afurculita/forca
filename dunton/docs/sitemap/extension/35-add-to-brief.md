---
page: 35-add-to-brief
section: action-flow
traces-to: F-16 (Add to Brief, T2; `add_to_brief` contract ID per FQ-2); spec §5.4 S-32
covers: S-32
status: superseded
lifecycle: superseded
successor: ../product/08-dunton-for-chrome-mvp.md and ../specs/2026-08-13-sweep-wedge-v2-design.md
phase: 1 capture; phase 3 explicit artifact save
---

> **Superseded historical concept — not an implementation contract. Briefs no longer exist in sweep-wedge v2**
> ([specs/2026-08-13-sweep-wedge-v2-design.md](../../specs/2026-08-13-sweep-wedge-v2-design.md));
> the explicit-append value is carried by capture-all-swept-pages (page 20)
> plus the confirm-and-save flow (page 32).

# 35 — Add to Brief (Quick Capture)

## Purpose

The lightest verb: capture the current page into an existing Brief as an
exact source append — URL, date, optional excerpt, optional note —
auto-saved under the §3.3 exact-append rule, receipted with a Notion link.
One good source shouldn't require a full sweep.

## Wireframe — quick capture (S-32)

```text
┌──────────────────────────────────────────┐
│ Add to Brief → Kitchen Flooring ▾        │
├──────────────────────────────────────────┤
│ ⌂ buildhub.co.uk                         │
│   "Engineered wood over UFH — install…"  │
│ ┌──────────────────────────────────────┐ │
│ │ ❝ selected excerpt (optional)        │ │
│ │ "acclimatise boards 72h before…"     │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ note (optional): check with fitter   │ │
│ └──────────────────────────────────────┘ │
│ ╔══════════════════════════════════════╗ │
│ ║ [ ⏎ Add source ]                     ║ │
│ ╚══════════════════════════════════════╝ │
│ ── after save ──                         │
│ ✓ Added to Kitchen Flooring · 15:41      │
│   ↗ View source row in Notion            │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Destination line with Brief picker affordance (remembered Brief default —
  auto-save rule applies only to the already-selected Brief)
- Page identity: favicon/glyph, domain, title
- Optional excerpt block — prefilled from page text selection if one
  existed at invoke; editable
- Optional note field
- Single primary action; instant receipt with timestamp + Notion link

## States

- **S-32 capture** — with/without preselected excerpt; note empty.
- **Saved receipt** — inline, quiet; auto-dismisses back to ready state
  after a beat, remains in history (page 50).
- **Brief changed at capture time** — switching Brief via the ▾ keeps the
  auto-save rule (still an exact append to an explicitly selected Brief).
- **Sensitive current page** — capture blocked-by-default with the page 21
  review path.
- **Duplicate** — S-25 prompt inline (page 32 grammar).
- **T3:** relation annotation ("answers Q2") appears post-save when F-22
  ships (page 60).

## UX laws

- **Fitts + Doherty** — invoke-to-saved in under 3 seconds with zero
  required fields; this verb lives or dies on speed.
- **Jakob's Law** — feels like a share-sheet/clipper, a known pattern.
- **Zeigarnik (inverted)** — the instant receipt closes the loop
  immediately; no pending state to remember.

## Do not

- Never require the excerpt or note — both optional by definition (F-16).
- Never widen this verb into a mini-sweep: one page, one Brief, one append.
- No generated content anywhere on this surface — exact append only; the
  moment synthesis appears, it's a different verb with different rules.

## Open challenges

- C6 (receipt treatment shared with page 32); C9 (mode indicator on
  auto-saves).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Capture the current page into the remembered Brief in one
> keystroke — optional excerpt and note, instant receipted auto-save.
>
> **Layout.** Compact capture card per wireframe — this verb should feel
> smaller than a sweep: fits the floating HUD at full comfort; sidebar and
> drawer variants compress vertically.
>
> **Content.** buildhub.co.uk install-guide capture with prefilled
> selection excerpt "acclimatise boards 72h", note "check with fitter",
> destination `Kitchen Flooring`, receipt `Added to Kitchen Flooring ·
> 15:41 · View source row in Notion`.
>
> **Audience.** Mid-reading researcher; interruption budget ~3 seconds.
> ⏎ saves from any field; VoiceOver announces the receipt; focus returns
> to the page after auto-dismiss.
>
> **States to design.** S-32 with/without excerpt, saved receipt,
> Brief-switch during capture, sensitive-page block, duplicate prompt,
> receipt with T3 mode indicator, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) capture card as
> drawn, (B) one-line toast-first capture (save immediately, expand to add
> excerpt/note within an undo window), (C) share-sheet-style panel with
> destination grid. Explore receipt persistence: auto-dismiss vs pinned
> until interaction.
>
> **UX-law anchors.** Doherty (speed is the feature); Jakob (clipper
> mental model).
>
> **Do not.** No required fields; no synthesis; no multi-page scope creep.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-16;
> `../architecture.md` §3.3 row 1.

## Cross-references

- Spec §4 F-16, §5.4; decisions.md FQ-2
- Related pages: 32-confirm-save, 11-context-pickers, 60-brief-delta
