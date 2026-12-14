---
page: 66-resurfacing-revisit
section: decision-memory
traces-to: F-23 (Brief Resurfacing, conservative variant), F-25 (Revisit Reminders); spec §5.7 S-47, S-49
covers: S-47, S-49
status: deferred
lifecycle: deferred
successor: ../roadmap/00-implementation-sequence.md#phase-6--browser-runs-and-bounded-automation
phase: 6 (opt-in local Project reminders)
---

> **Deferred historical concept — not an implementation contract.** Any later
> resurfacing is local-Project-only, user-invoked or explicitly scheduled,
> and must not add ambient collection or provider reads.

# 66 — Related-Brief Banner & Revisit Chips

## Purpose

The two HUD-open ambient signals that bring the record back to the user —
without any background processing. **Related-Brief banner (S-47):** on HUD
open, the current URL/domain is matched against the locally cached source
index — "you have prior findings on this" (conservative variant only: no
page reads, no background collection). **Revisit chips (S-49):** on HUD
open, the active project's ledger dates are checked; due decisions appear
as chips.

## Wireframe — signal strip on HUD open (S-47 + S-49)

```text
┌──────────────────────────────────────────┐
│ ◪ House ▾          Codex ▾    ⌗  ⚙  ✕  │
│ 12 sources · Kitchen Flooring ▾          │
├──────────────────────────────────────────┤
│ ╭──────────────────────────────────────╮ │
│ │ ≡ Prior findings on floorco.com      │ │
│ │   Kitchen Flooring · 4 sources       │ │
│ │   [ Peek Brief ]          [ ✕ ]      │ │
│ ╰──────────────────────────────────────╯ │
│ ╭──────────────────────────────────────╮ │
│ │ ⟳ Revisit due · "14mm herringbone"   │ │
│ │   was: medium conf · due 1 Nov       │ │
│ │   [ Countercase ] [ Peek ] [ later ] │ │
│ ╰──────────────────────────────────────╯ │
├──────────────────────────────────────────┤
│ ╔══════════════════════════════════════╗ │
│ ║ ⏎ Sweep window into Brief            ║ │
│ ╚══════════════════════════════════════╝ │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Signal strip between chrome and primary verb (never above chrome, never
  blocking the verb)
- **S-47 card:** matched domain, Brief name, matched-source count; Peek /
  dismiss
- **S-49 chip/card:** decision text fragment, recorded confidence, due
  date; actions Countercase / Peek / later (defers to next open)
- Strip collapses to a single summary line when >2 signals ("3 signals ▾")

## States

- **S-47 match** — single Brief match; multi-Brief match variant lists
  briefs ("findings in 2 Briefs").
- **S-47 no match** — nothing renders; absence is the default state.
- **S-49 due** — one chip per due decision; "later" defers without
  recording anything.
- **Both together** — strip ordering: resume banner (62) > revisit >
  related; C8 governs the final model.
- **Overflow** — 3+ signals collapse to digest line.

## UX laws

- **Serendipity with consent** — S-47 is Dunton's only "it came to me"
  moment; it must feel like memory, not surveillance — copy names the
  match mechanism ("you captured 4 sources from this domain").
- **Hick's Law** — chips carry ≤3 actions; "later" is always one of them.
- **Zeigarnik** — revisit chips reopen a deliberately parked loop at the
  moment chosen by past-self.

## Do not

- No signal may appear from background activity — HUD-open-triggered only
  (F-23 conservative variant, F-25 no-notifications rule).
- Never auto-open Brief Peek from a signal — signals invite, user acts.
- No red badges/urgency styling on revisit — past-self's appointment, not
  an alarm.

## Open challenges

- C8: ambient-signal placement — stacked cards vs digest strip vs
  badge-count popover.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Design the HUD-open ambient-signal system: a related-Brief
> banner ("prior findings on this domain") and revisit-due chips —
> inviting, never interrupting, never urgent.
>
> **Layout.** Signal strip between chrome and primary verb per wireframe,
> in all three HUD layouts (drawer: horizontal chip row). Overflow digest
> at 3+ signals.
>
> **Content.** S-47 `Prior findings on floorco.com · Kitchen Flooring · 4
> sources` + Peek/dismiss; S-49 `Revisit due · "14mm herringbone" · medium
> conf · due 1 Nov` + Countercase/Peek/later; multi-Brief and digest
> variants.
>
> **Audience.** User who opened the HUD to do something else — signals
> must cost one glance to triage. Dismiss/later keyboard-reachable;
> VoiceOver reads signals after the ready state, not before; reduced-
> motion: no slide-in animation.
>
> **States to design.** S-47 single/multi/none, S-49 single/multiple,
> combined strip with resume banner (page 62), overflow digest, both
> themes.
>
> **Variations to explore.** 3–5+ distinct takes materializing C8: (A)
> stacked cards as drawn, (B) one-line digest strip expanding on tap, (C)
> counter badge on chrome opening a signals popover. Explore S-47 trust
> copy variants (mechanism-naming vs plain).
>
> **UX-law anchors.** Zeigarnik (parked loops reopening on schedule);
> Hick (≤3 actions per chip).
>
> **Do not.** No background-triggered signals; no auto-opening panels; no
> urgency styling.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4
> F-23/F-25 (conservative-variant rationale); `./_challenges.md` C8.

## Cross-references

- Spec §4 F-23, F-25, §5.7; §6 (non-goals boundary)
- Related pages: 10-hud-layouts, 62-session-close, 65-brief-peek, 61-countercase
