---
title: Dunton Sitemap
type: sitemap
app: dunton
status: draft-v1
last-updated: 2026-08-07
spec-basis: ../product-spec.md (v1.0, 713 lines, 2026-08-07) §5 Surface Inventory (S-01…S-55)
ux-basis: cognitive-ux-principles (Laws of UX)
---

# Dunton Sitemap

The navigation contract for Dunton — a **browser-extension HUD**, not a web
app. Every "page" is a designable HUD state, panel, or overlay drawn over a
host webpage inside Arc on macOS. 25 page files group the spec's 55 surface
states (S-01…S-55); every page traces to a feature (F-NN) and spec section.
If a surface can't cite its origin, it doesn't exist in v1.

## How to read this

- **Start with [`_design-context.md`](./_design-context.md)** — the
  self-contained designer brief (product, principles, voice, geometry, art
  direction).
- **Handoff order:** [`_claude-design-priority.md`](./_claude-design-priority.md)
  — top-10 + derivation map + batches.
- **Open choices:** [`_challenges.md`](./_challenges.md) — C1…C9 UI/UX
  forks, materialized as per-page prototype variations.
- **Law index:** [`_ux-laws-applied.md`](./_ux-laws-applied.md).

## Surfaces

| Surface | Tech | Purpose | In scope |
| --- | --- | --- | --- |
| HUD (docked sidebar / floating / bottom drawer) | Arc MV3 extension (`@dunton/extension`) | The product: all 55 states render here | yes |
| Native companion | local process (`@dunton/companion`) | No UI of its own; enforces policy the HUD displays | yes (states only) |
| Notion Research Hub | user's Notion | Canonical record; designed *for*, not *by*, Dunton | referenced |
| Marketing / mobile | — | none in v1 (phone = Notion + exported Markdown) | no |

## Primary navigation — explored models

The chrome question for an extension is "how does the HUD organize its
surfaces", not "which tabs". Models explored:

1. **Sidebar-primary adaptive** *(chosen)* — docked right sidebar default;
   user-toggled floating panel; automatic bottom drawer on narrow
   viewports; identical controls across all three. Wins: persistent
   research thread, room for draft review, spec-native. Fails: narrow
   laptops (mitigated by drawer breakpoint).
2. **Floating-HUD-primary** — compact palette always, expand per task.
   Wins: minimal intrusion. Fails: draft review and comparison matrices
   cramped; multi-step confirm flows suffer.
3. **Command-palette-first** — Raycast-style invoke-and-dismiss. Wins:
   keyboard speed. Fails: kills the persistent context awareness (badge/
   tray) that discovery named the killer feature.
4. **Drawer-primary** — bottom sheet default. Wins: wide tables. Fails:
   fights vertical reading space on every page; feels mobile.
5. **Chip/ambient-first** — corner chip expanding on demand. Wins: zero
   footprint. Fails: everything else; hides the consent tray.

**Working rationale:** architecture §3.1 *binds* model 1 (it specifies the
three layouts and the always-visible chrome), and models 2–4 survive inside
it as the floating/drawer adaptations. The genuine open forks are
*within-HUD* — flow model (C1), ready-state grammar (C5), signal placement
(C8) — and are materialized as prototype variations, not decided here.

**Persistent chrome (all layouts):** project badge · engine · source-tray
summary · current action + pending destination. Compact happy path:
`12 sources · House · Kitchen Flooring · Codex` (P3: zero pickers).

## File index

| # | Page | Covers | Tier |
| --- | --- | --- | --- |
| 00 | [first-run-connection](./00-first-run-connection.md) | S-01 S-02 S-03 | T1 |
| 01 | [guided-hub-setup](./01-guided-hub-setup.md) | S-04 S-05 S-06 | T1 |
| 10 | [hud-layouts](./10-hud-layouts.md) | S-07 S-08 S-09 S-10 | T1 |
| 11 | [context-pickers](./11-context-pickers.md) | S-11 S-12 S-13 S-14 S-15 | T1 |
| 20 | [source-tray](./20-source-tray.md) | S-16 S-17 | T1 |
| 21 | [payload-inspector-guards](./21-payload-inspector-guards.md) | S-18 S-19 S-20 | T1 |
| 30 | [sweep-flow](./30-sweep-flow.md) | S-21 | T1 |
| 31 | [draft-review](./31-draft-review.md) | S-22 | T1 |
| 32 | [confirm-save](./32-confirm-save.md) | S-23 S-24 S-25 S-26 | T1 |
| 33 | [ask-this-page](./33-ask-this-page.md) | S-27 S-28 S-29 | T2 |
| 34 | [compare-tabs](./34-compare-tabs.md) | S-30 S-31 | T2 |
| 35 | [add-to-brief](./35-add-to-brief.md) | S-32 | T2 |
| 40 | [errors-resilience](./40-errors-resilience.md) | S-33 S-34 S-35 S-36 | T1 |
| 41 | [global-status-family](./41-global-status-family.md) | (family mandate) | T1 |
| 50 | [activity-history](./50-activity-history.md) | S-37 S-38 | T1 |
| 51 | [settings-health](./51-settings-health.md) | S-39 | T1 |
| 60 | [brief-delta](./60-brief-delta.md) | S-40 S-46 | T3 |
| 61 | [countercase](./61-countercase.md) | S-41 | T3 |
| 62 | [session-close](./62-session-close.md) | S-42 S-43 | T3 |
| 63 | [source-health](./63-source-health.md) | S-44 | T3 |
| 64 | [decision-ledger](./64-decision-ledger.md) | S-45 | T3 |
| 65 | [brief-peek](./65-brief-peek.md) | S-48 | T3 |
| 66 | [resurfacing-revisit](./66-resurfacing-revisit.md) | S-47 S-49 | T3 |
| 67 | [approval-modes](./67-approval-modes.md) | S-54 S-55 | T3 |
| 70 | [markdown-export](./70-markdown-export.md) | S-50 S-51 | T2 |

**State coverage: 53/55 in page files + S-52, S-53 as deferred stubs below
= 55/55 accounted.**

## Deferred stubs (T4/T5 — listed, not designed)

- **S-52 Project Pack action list** (F-27, T4) — per-project tailored
  action sets replacing the fixed verb row on page 10; design at T4
  planning; derives from 10 + 11.
- **S-53 Proof Pack composer** (F-28, T4) — scope-select + output state;
  derives from 70's confirm/receipt grammar.
- **T5 surfaces** (F-30…F-33: action editor/library, per-leg models,
  cross-browser, distribution) — deliberately unenumerated per spec §5.

## Coverage matrix — features × pages

| Feature | Primary page | Secondary |
| --- | --- | --- |
| F-01 Sweep Window | 30 | 10, 31, 32 |
| F-02 Adaptive HUD | 10 | all |
| F-03 Source Tray | 20 | 21, 34 |
| F-04 Badge + Context Memory | 11 | 10 |
| F-05 Provider Picker | 11 | 10, 40 |
| F-06 Draft Review + Write Policy | 31, 32 | 33, 34, 35, 64 |
| F-07 Inline Create Brief | 11 | — |
| F-08 Guided Hub Setup | 01 | 51 |
| F-09 Companion Install & Connection | 00 | 41, 51 |
| F-10 Sensitive Guard + Bounds | 21 | 20 |
| F-11 Activity History | 50 | 32, 67 |
| F-12 Resilience & Recovery | 40 | 30, 41 |
| F-13 Settings & Health | 51 | 00, 41, 67 |
| F-14 Ask This Page | 33 | 31, 32 |
| F-15 Compare Tabs | 34 | 20, 31 |
| F-16 Add to Brief | 35 | 32 |
| F-17 Brief Delta | 60 | 31 |
| F-18 Countercase | 61 | 66 |
| F-19 Session Close | 62 | 65 |
| F-20 Source Health | 63 | 20, 31, 60 |
| F-21 Decision Ledger | 64 | 65, 66 |
| F-22 Brief-Aware Additions | 60 | 35 |
| F-23 Brief Resurfacing | 66 | 65 |
| F-24 Brief Peek | 65 | 11, 62, 66 |
| F-25 Revisit Reminders | 66 | 61, 64 |
| F-26 Markdown Export | 70 | 51 |
| F-27 Project Packs (T4) | stub (above) | — |
| F-28 Proof Pack (T4) | stub (above) | — |
| F-29 Approval Modes | 67 | 30, 32, 50, 51 |
| F-30…F-33 (T5) | not enumerated (spec §5) | — |

## Patterns adopted / avoided

| Adopt | Surface | Avoid | "Do not" home |
| --- | --- | --- | --- |
| Remembered-context compact state | 10 | Auto-switching context | 11 |
| Explicit-accept suggestion chips | 11 | Background anything | 66, 30 |
| Per-source consent tray | 20, 21 | Free-form prompt as primary UI | 10, 33 |
| Diff-before-write | 32 | Chat transcript as record | 33 |
| Durable job state | 30 | Celebration UI | 32 |
| Conflict surfacing as differentiator | 60 | Orphan error dialogs | 40, 41, 51 |
| Graduated, receipted autonomy | 67 | Delete/move/share verbs | 32 |

## Design principles (carried from `_design-context.md`)

P1 Nothing silent · P2 Source vs generated always distinct · P3
Zero-picker happy path · P4 The page is the protagonist · P5 Calm failure.

## Supporting documents

- [`_design-context.md`](./_design-context.md) — designer brief
- [`_challenges.md`](./_challenges.md) — C1…C9 (+C10/C11 non-UI)
- [`_ux-laws-applied.md`](./_ux-laws-applied.md) — law → page index
- [`_claude-design-priority.md`](./_claude-design-priority.md) — top-10 +
  derivation map + batches
