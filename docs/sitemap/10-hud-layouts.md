---
page: 10-hud-layouts
section: hud-chrome
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 1 (Summon) + 4 (Progress), §Scope (HUD-first invocation); product/08 (HUD-primary surface, window↔Project binding)
covers: compact ready line · three HUD geometries · in-flight chrome
status: draft
---

# 10 — HUD Layouts & Compact Ready State

## Purpose

The primary surface (2026-08-13 decision). One hotkey opens an adaptive HUD
whose three layouts — docked right sidebar (default), floating compact
panel, bottom drawer — share identical controls and one persistent chrome:
bound Project, source count, provider chip. Invoke, tray, question, and Run
progress live here. Review does **not** — the side panel owns it (page 31).
The compact ready state makes the routine sweep a zero-picker act: the
Project comes from the MVP's window↔Project binding, the provider chip is
remembered per window.

## Wireframe — docked sidebar over host page (~360px)

```text
┌──────────────────────────────┬──────────────────────────────────────────┐
│                              │ ◪ House          ⚡ Ollama ▾    ⌗  ⚙  ✕  │
│   host webpage               ├──────────────────────────────────────────┤
│   (flooring retailer)        │ House (this window) · 12 sources         │
│                              │ ▤ 12 tabs · 2 held · 96 KB      [expand] │
│                              ├──────────────────────────────────────────┤
│                              │ ┌ question (optional) ─────────────────┐ │
│                              │ │ empty = "synthesize what these       │ │
│                              │ │ pages say"                           │ │
│                              │ └──────────────────────────────────────┘ │
│                              │ ╔══════════════════════════════════════╗ │
│                              │ ║ ⏎  Sweep window                      ║ │
│                              │ ╚══════════════════════════════════════╝ │
│                              │ (Run state line replaces the verb when   │
│                              │  a Run exists — page 30; finished        │
│                              │  drafts hand off to the side panel,      │
│                              │  page 31)                                │
└──────────────────────────────┴──────────────────────────────────────────┘
```

## Wireframe — floating HUD (~380×480) · bottom drawer

```text
      ┌────────────────────────────┐   ┌──────────────────────────────────┐
      │ ◪ House    ⚡ Ollama ▾ ⣿ ✕ │   │        host webpage (narrow)     │
      │ House · 12 src · 2 held    │   ├──────────────────────────────────┤
      │ ┌ question (optional) ───┐ │   │ ◪ House · 12 src · ⚡ Ollama  ✕  │
      │ └────────────────────────┘ │   │ ┌ question (optional) ─────────┐ │
      │ ╔════════════════════════╗ │   │ ╚══════════════════════════════╝ │
      │ ║ ⏎ Sweep window         ║ │   │ ║ ⏎ Sweep window               ║ │
      │ ╚════════════════════════╝ │   │ ╚══════════════════════════════╝ │
      └────────────────────────────┘   └──────────────────────────────────┘
        (draggable, page visible)         (tray reflows to chip row)
```

## Content (in vertical order — identical across layouts)

- **Chrome row:** bound-Project badge (page 11), provider chip (page 11),
  layout toggle ⌗, settings ⚙, close
- **Context line:** `House (this window) · 12 sources` — binding + count;
  zero pickers on the happy path
- **Tray summary** (page 20) with expand affordance
- **Question field (optional):** single field; empty means "synthesize what
  these pages say" — never a chat composer
- **Primary verb:** Sweep window — the only verb (v2 decision: one verb;
  no Ask / Compare / Add / Export rows)
- **Run state line** whenever a Run exists (page 30), including after
  close/reopen — Runs are Runtime-owned and durable

## States

- **Docked sidebar** — default on comfortable viewports.
- **Floating HUD** — user-toggled when page width matters; draggable;
  remembers position per window.
- **Bottom drawer** — automatic at narrow-viewport breakpoint; controls
  reflow horizontally, tray becomes a horizontal chip row.
- **Compact ready** — window is bound to a Project and a provider is
  remembered: zero pickers needed.
- **Unbound window** — no window↔Project binding yet: the context line
  becomes the MVP's binding affordance ("Bind this window to a Project"),
  not a picker stack; sweep disabled until bound.
- **Run in flight** — chrome shows the durable Run state (page 30) even
  after close/reopen; a finished draft points at the side panel (page 31),
  the HUD never renders the review itself.

## UX laws

- **Jakob's Law** — sidebar behaves like a macOS/Arc panel; drawer like a
  sheet; nothing invents novel window physics.
- **Miller's Law** — ≤5 persistent chrome elements.
- **Hick's Law** — exactly one verb; the question field is optional, not a
  second decision.
- **Fitts's Law** — the verb is the largest, nearest target; hotkey
  bypasses pointing entirely.
- **Serial position** — context first (binding), Run state last.

## Do not

- The HUD never resizes or reflows the host page beyond the sidebar dock —
  the page is the protagonist.
- No layout may hide the chrome elements (binding, provider, tray summary,
  Run state).
- No free-form prompt box as the primary surface — one verb plus an
  optional question, not chat.
- Never render draft review inside the HUD — review is the side panel's
  job (surface decision 5, v2 spec).

## Open challenges

- C1: within-HUD flow model — thread vs wizard vs zones.
- C5: compact ready-state grammar — one-line vs chips vs two-row.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Design the resting home of a research HUD that opens by hotkey
> over any webpage and lets a routine sweep start with zero picker
> interactions — Project bound to the window, provider remembered.
>
> **Layout.** All three geometries with identical controls: docked right
> sidebar ~360px (primary — wireframe is ground truth), floating ~380×480
> draggable panel, full-width bottom drawer (~40% height). Show each overlaid
> on a realistic host page (flooring retailer / engineering blog).
>
> **Content.** Chrome: bound Project `House`, provider chip `⚡ Ollama`
> (local), layout toggle, settings, close. Context line `House (this
> window) · 12 sources`. Tray summary `12 tabs · 2 held · 96 KB`. Optional
> question field with empty-state hint "synthesize what these pages say".
> One verb: `Sweep window`. Run state line for the in-flight case.
>
> **Constraints.** HUD is the primary surface: invoke, tray, question, and
> progress live here; review never does (side panel). Permission-posture
> honesty: the HUD reads nothing until Sweep is invoked — the resting state
> must not imply ambient page reading; held-tab counts are shown, never
> silently dropped. One verb only; no secondary verb rows.
>
> **Audience.** Keyboard-first founder-persona. Everything reachable by
> keyboard; focus order = context → tray → question → verb; VoiceOver
> landmark per chrome region.
>
> **States to design.** Docked, floating, drawer, compact-ready, unbound
> window (binding affordance, not pickers), Run-in-flight chrome,
> draft-ready handoff to side panel, both themes (dark primary).
>
> **Variations to explore.** 3–5+ distinct takes. Materialize C1 as
> variations: (A) single scrolling thread where states append downward,
> (B) stepped stage that swaps content per phase, (C) fixed zones
> (context / tray / action) with in-place state changes. Materialize C5:
> (A) one-line dot-separated string, (B) segmented tappable chips, (C)
> two-row context block. Cross at least two C1 × C5 combinations.
>
> **UX-law anchors.** Miller (≤5 chrome elements); Fitts (single-verb
> dominance); Jakob (native panel physics).
>
> **Do not.** No chat-style input as home; no hiding chrome elements per
> layout; no host-page interference beyond the dock; no review content in
> the HUD; no implied ambient capture.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframes above;
> `../specs/2026-08-13-sweep-wedge-v2-design.md` §User flow, §Architecture;
> `./_challenges.md` C1, C5.

## Cross-references

- v2 spec §User flow 1 + 4, §Architecture ①; product/08 (HUD-primary,
  window↔Project binding)
- Related pages: 11-context-pickers, 20-source-tray, 30-sweep-flow,
  31-draft-review
