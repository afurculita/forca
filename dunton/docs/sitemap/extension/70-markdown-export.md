---
page: 70-markdown-export
section: sharing-export
traces-to: F-26 (Markdown AI-Brief Export, T2 per FQ-1); spec §5.8 S-50, S-51
covers: S-50, S-51
status: deferred
lifecycle: deferred
successor: ../roadmap/00-implementation-sequence.md#phase-4--interoperability-and-additional-executors
phase: 4 (optional local export)
---

> **Deferred historical concept — not an implementation contract.** A future
> export operates from confirmed local Project artifacts after their review
> contract exists; it must not depend on a Notion Brief or create sync claims.

# 70 — Markdown AI-Brief Export

## Purpose

The phone leg: generate a one-way Markdown brief from **confirmed** Notion
content — question, constraints, confirmed conclusion, uncertainty,
citations, open questions — written to a user-chosen synced folder,
readable by ChatGPT/Claude and the founder anywhere. Never edited back
into Notion; no file churn on normal capture.

## Wireframe — export confirm (S-50) → receipt (S-51)

```text
┌──────────────────────────────────────────┐
│ Export brief · Kitchen Flooring          │
├──────────────────────────────────────────┤
│ Will include (confirmed content only):   │
│  ☑ question & constraints                │
│  ☑ confirmed conclusion + uncertainty    │
│  ☑ citations (12 sources)                │
│  ☑ open questions (2)                    │
│  ☐ decision ledger (1 entry)             │
│                                          │
│ Draft/unconfirmed content is never       │
│ exported.                                │
│                                          │
│ To  ~/Sync/dunton/                       │
│     kitchen-flooring.md      [ change ]  │
│ ╔══════════════════════════════════════╗ │
│ ║ [ ⏎ Export Markdown ]                ║ │
│ ╚══════════════════════════════════════╝ │
│ ── after export ──                       │
│ ✓ Exported · 4.1 KB · 15:58              │
│   ~/Sync/dunton/kitchen-flooring.md      │
│   [ Copy path ]  [ Reveal in Finder ]    │
│   Overwrites previous export of this     │
│   Brief · one file per Brief             │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Header naming the Brief
- Include list — checkboxes over the confirmed-content sections (ledger
  optional); the "confirmed only" rule stated plainly
- Destination: folder (from settings, F-13) + filename; change affordance
- Single primary action; receipt with size, time, path, copy/reveal
  actions, and the one-file-per-Brief overwrite rule

## States

- **S-50 confirm** — as drawn; first-ever export prompts folder choice if
  unset (wires to page 51).
- **S-51 receipt** — path-forward actions; quiet.
- **Nothing confirmed yet** — export blocked with fact: "this Brief has no
  confirmed content yet" (unconfirmed drafts never export).
- **Write failed** — page 40 grammar (folder missing/unwritable) with
  re-pick folder.
- **Sync-folder pending note** — optional caveat line when path is inside
  a known-sync dir ("file appears on your phone once your folder syncs").

## UX laws

- **Recognition over recall** — the include list shows exactly what
  leaves; no surprise content on the phone later.
- **Peak-End** — the receipt's job is confidence that the phone leg will
  work during a real errand (spec §7 signal 5).
- **Tesler's Law** — one-way-ness and confirmed-only rules stated once,
  enforced by the companion.

## Do not

- Never export unconfirmed/draft content — the export is trustworthy
  precisely because it holds the confirmation line (F-26).
- No two-way sync affordances, no "import changes" — one-way by design.
- No per-capture auto-export — on-demand only ("no file churn on normal
  capture").

## Open challenges

- C6 (receipt grammar shared with page 32).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Export a Brief's confirmed content as a Markdown file to a
> synced folder — with total clarity about what's included, where it
> lands, and the fact that drafts never travel.
>
> **Layout.** Confirm panel + receipt per wireframe, sidebar-first;
> floating-HUD compact variant (this action is quick, not a flow).
>
> **Content.** Kitchen-flooring export: include list (question/
> constraints, conclusion + uncertainty, 12 citations, 2 open questions,
> optional ledger), destination `~/Sync/dunton/kitchen-flooring.md`,
> receipt `4.1 KB · 15:58` + copy-path/reveal + overwrite rule, blocked
> state "no confirmed content yet".
>
> **Audience.** Founder about to leave for a showroom; the export is a
> pre-errand ritual. One-keystroke export when defaults hold; VoiceOver
> confirms path; receipt actions keyboard-reachable.
>
> **States to design.** S-50 (defaults/first-run folder choice), S-51,
> nothing-confirmed block, write-failed, sync-pending note, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) include-list
> confirm as drawn, (B) preview-first (show the rendered Markdown,
> export what you see), (C) one-tap export with expandable "what was
> included" receipt. Explore destination affordances: path line vs
> breadcrumb vs folder card.
>
> **UX-law anchors.** Recognition over recall (include list); Peak-End
> (phone-leg confidence at the receipt).
>
> **Do not.** No draft leakage; no two-way affordances; no auto-export.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-26;
> decisions.md FQ-1.

## Cross-references

- Spec §4 F-26, §5.8; §7 signal 5
- Related pages: 51-settings-health, 32-confirm-save; T4 stubs (README §Deferred): S-52 Project Packs, S-53 Proof Pack composer
