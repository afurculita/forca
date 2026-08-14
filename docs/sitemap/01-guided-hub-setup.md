---
page: 01-guided-hub-setup
section: onboarding
traces-to: F-08 (Guided Notion Research Hub Setup, FQ-1 Option C); spec §5.1 S-04, S-05, S-06
covers: S-04, S-05, S-06
status: superseded
lifecycle: superseded
successor: ../roadmap/00-implementation-sequence.md#phase-4--interoperability-and-additional-executors
phase: 4 (optional external projection)
---

> **Historical Notion-projection concept — not an implementation contract.**
> The portable local Project is canonical. Any optional external projection
> belongs to Phase 4 and must be re-derived behind a separate approval; this
> page preserves the former per-operation confirmation ideas only.

# 01 — Guided Notion Hub Setup

## Purpose

When the Notion workspace lacks (or has drifted from) the Project → Brief →
Source schema, block every write path and walk the user through creating the
three databases — each creation individually confirmed in the HUD (FQ-1
Option C). Schema drift blocks writes instead of corrupting the Hub.

## Wireframe (docked sidebar — stepper state S-05)

```text
┌──────────────────────────────────────────┐
│ ◪ DUNTON · Notion setup             ✕   │
├──────────────────────────────────────────┤
│  ▨▨▨▨▨▨▨▨▨▨▨▨  ← I1: hub scaffolding    │
│                                          │
│  Research Hub setup      ⟦●●○⟧ 2 of 3   │
│                                          │
│  ✓ Projects database     created         │
│  ──────────────────────────────────────  │
│ ╔══════════════════════════════════════╗ │
│ ║ Create "Briefs" database?            ║ │
│ ║ Properties: Name, Project (relation),║ │
│ ║ Conclusion, Open questions, Status   ║ │
│ ║ In: <workspace> / Research Hub       ║ │
│ ║                                      ║ │
│ ║ [ Create Briefs ]     [ Skip setup ] ║ │
│ ╚══════════════════════════════════════╝ │
│  ○ Sources database      waiting         │
│                                          │
│  Writes stay blocked until validation    │
│  passes.                                 │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Setup chrome (title, close — closing preserves progress)
- Illustration zone I1
- Deterministic progress ⟦●●○⟧ (3 steps: Project, Brief, Source)
- Per-database confirm card: name, exact properties to be created, exact
  destination in the workspace, Create / Skip
- Persistent "writes blocked" status line

## States

- **S-04 schema invalid/drifted** — entry state: error naming exactly which
  database/property is missing or drifted, all write paths blocked, guided
  offer + "Skip" (declining leaves writes blocked with a clear error).
- **S-05 guided stepper** — three sequential per-database confirmations;
  each card shows precisely what will be created before the user commits.
- **Creation in flight / failed** — per-step spinner; failure keeps the step
  re-runnable, never half-creates silently.
- **S-06 validation passed** — all-connected ready state: three ✓ rows, a
  quiet "writes unblocked" line, and a single CTA into the ready HUD
  (10-hud-layouts). This is also the terminal state of page 00's checklist.
- **Drift re-detected later** — same surface re-entered from settings
  (51-settings-health) with only the drifted step active.

## UX laws

- **Goal-Gradient + deterministic progress** — 3 known steps; never an
  indeterminate spinner for the whole flow.
- **Tesler's Law** — schema complexity is shown once per card, in plain
  property lists, then executed by the companion.
- **Peak-End** — S-06 is the first trust peak: the moment Dunton proves it
  writes only what it showed.

## Do not

- Never create all three databases from one confirmation — per-database
  confirm is a founder decision (FQ-1 Option C), not a UX choice.
- Never soften "writes blocked" — it is a safety guarantee, not an error.
- No Notion-branded imitation UI; describe, don't cosplay.

## Open challenges

- C7: onboarding depth (shared with page 00).
- C6: confirmation ergonomics — the per-step confirm card is one of the
  surfaces where C6's options must be prototyped.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Let the user create a three-database Notion schema from inside
> the HUD, confirming each database individually, with total clarity about
> what gets created where — while all writes stay visibly blocked until
> validation passes.
>
> **Layout.** Docked sidebar per wireframe; stepper as a vertical timeline
> of three steps with the active step expanded into a confirm card. Adapt to
> floating HUD and bottom drawer.
>
> **Content.** Real schema: Projects (Name, Status), Briefs (Name, Project
> relation, Conclusion, Open questions, Status), Sources (URL, Captured,
> Excerpt, Brief relation, Health). Destination path line. "Writes stay
> blocked until validation passes" status. S-04 error copy names the exact
> missing/drifted property.
>
> **Audience.** Founder-persona; trusts nothing it can't inspect. Keyboard
> completable; VoiceOver reads each confirm card as a dialog; progress
> announced.
>
> **States to design.** S-04 (invalid + drifted variants), S-05 (each of 3
> steps), creation in flight, creation failed, S-06 validation passed,
> declined-setup blocked state, drift re-entry.
>
> **Variations to explore.** 3–5+ distinct takes. Materialize C6 options on
> the confirm card: (A) modal-style card, (B) inline expanding row, (C)
> side-by-side "will create → result" preview. Also explore
> stepper-as-checklist vs stepper-as-paged-cards, and an S-06 variant that
> celebrates quietly vs one that immediately hands off to the ready state.
>
> **UX-law anchors.** Goal-Gradient (3-step determinate progress); Peak-End
> (S-06 as first trust peak).
>
> **Do not.** No single "create everything" button; no indeterminate global
> spinner; no imitation Notion chrome.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-08;
> `./_challenges.md` C6, C7.

## Illustration prompts

> **Read `./_design-context.md` → "Imagery & illustration direction" first.**
>
> **Illustration I1 — top of setup panel**
>
> - **Role.** Frame schema creation as building the archive that will hold
>   everything — foundation-laying, not paperwork.
> - **Subject.** A three-part structure being assembled: card-catalog
>   drawers, a shelf gaining its three sections, a survey tripod being set.
> - **Mood.** Constructive, deliberate.
> - **Style anchors.** Inherit from `_design-context.md`.
> - **Explore boldly.** 4–6+ distinct metaphors/compositions; avoid literal
>   database cylinders.
> - **Constraints (few, hard).** ~3:1 wide banner; light + dark; no text.
> - **Do not.** No Notion logos; no gradient mush.
> - **Deliver.** Contact sheet.

## Cross-references

- Spec §4 F-08, §5.1; decisions.md FQ-1 Option C
- Related pages: 00-first-run-connection, 51-settings-health, 13 (Brief create in 11-context-pickers)
