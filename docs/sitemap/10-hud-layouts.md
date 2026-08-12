---
page: 10-hud-layouts
section: hud-chrome
traces-to: F-02 (Adaptive HUD), F-04 (badge), architecture §3.1; spec §5.2 S-07, S-08, S-09, S-10
covers: S-07, S-08, S-09, S-10
status: draft
---

# 10 — HUD Layouts & Compact Ready State

## Purpose

The home surface. One hotkey opens an adaptive HUD whose three layouts —
docked right sidebar (default), floating compact panel, bottom drawer —
share identical controls and one persistent chrome: project badge, engine,
source-tray summary, current action + pending destination. The compact ready
state makes the routine sweep a zero-picker act.

## Wireframe — S-07 docked sidebar over host page (~360px)

```text
┌──────────────────────────────┬──────────────────────────────────────────┐
│                              │ ◪ House ▾          Codex ▾    ⌗  ⚙  ✕  │
│   host webpage               ├──────────────────────────────────────────┤
│   (flooring retailer)        │ 12 sources · Kitchen Flooring ▾          │
│                              │ ▤ 12 tabs · 2 flagged · 96 KB   [expand] │
│                              ├──────────────────────────────────────────┤
│                              │ ╔══════════════════════════════════════╗ │
│                              │ ║ ⏎  Sweep window into Brief           ║ │
│                              │ ╚══════════════════════════════════════╝ │
│                              │   Ask this page       Compare tabs       │
│                              │   Add to Brief        Export brief       │
│                              ├──────────────────────────────────────────┤
│                              │ (T3 signal strip: resume · revisit ·     │
│                              │  related-brief — see pages 62/66)        │
└──────────────────────────────┴──────────────────────────────────────────┘
```

## Wireframe — S-08 floating HUD (~380×480) · S-09 bottom drawer

```text
      ┌────────────────────────────┐   ┌──────────────────────────────────┐
      │ ◪ House ▾   Codex ▾  ⣿ ✕ │   │        host webpage (narrow)     │
      │ 12 src · Kitchen Floor.. ▾ │   ├──────────────────────────────────┤
      │ ╔════════════════════════╗ │   │ ◪ House ▾ · 12 src · Codex ▾  ✕ │
      │ ║ ⏎ Sweep window         ║ │   │ ╔══════════════════════════════╗ │
      │ ╚════════════════════════╝ │   │ ║ ⏎ Sweep window into Brief    ║ │
      │  Ask · Compare · Add · ⋯   │   │ ╚══════════════════════════════╝ │
      └────────────────────────────┘   │  Ask · Compare · Add · Export    │
        (draggable, page visible)      └──────────────────────────────────┘
```

## Content (in vertical order — identical across layouts)

- **Chrome row:** project badge (11), engine indicator (11), layout toggle
  ⌗, settings ⚙, close
- **Context line (S-10):** `12 sources · Kitchen Flooring · Codex` — count,
  remembered Brief, remembered engine; tap segments to change (P3)
- **Tray summary** (page 20) with expand affordance
- **Primary verb:** Sweep window into Brief (hotkey-submittable)
- **Secondary verbs:** Ask this page · Compare tabs · Add to Brief · Export
- **T3 signal strip** (conditional; pages 62, 66)
- Current action + pending save destination whenever a job exists (page 30)

## States

- **S-07 docked sidebar** — default on comfortable viewports.
- **S-08 floating HUD** — user-toggled when page width matters; draggable;
  remembers position per window.
- **S-09 bottom drawer** — automatic at narrow-viewport breakpoint; controls
  reflow horizontally, tray becomes a horizontal chip row.
- **S-10 compact ready** — remembered context present: zero pickers needed.
- **Cold context** — no remembered project/Brief for this window: context
  line becomes explicit pickers ("Choose project · Choose Brief").
- **Job in flight** — chrome shows the durable action state (page 30) even
  after close/reopen.

## UX laws

- **Jakob's Law** — sidebar behaves like a macOS/Arc panel; drawer like a
  sheet; nothing invents novel window physics.
- **Miller's Law** — ≤5 persistent chrome elements; T3 signals collapse into
  one strip.
- **Hick's Law** — one emphasized verb; four secondary verbs, plain.
- **Fitts's Law** — primary verb is the largest, nearest target; hotkey
  bypasses pointing entirely.
- **Serial position** — context first (badge), action state last.

## Do not

- The HUD never resizes or reflows the host page beyond the sidebar dock —
  the page is the protagonist (P4).
- No layout may hide the four always-visible chrome elements (F-02).
- No free-form prompt box as the primary surface — verbs, not chat.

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
> interactions.
>
> **Layout.** All three geometries with identical controls: docked right
> sidebar ~360px (primary — wireframe is ground truth), floating ~380×480
> draggable panel, full-width bottom drawer (~40% height). Show each overlaid
> on a realistic host page (flooring retailer / engineering blog).
>
> **Content.** Chrome: badge `House`, engine `Codex`, layout toggle,
> settings, close. Context line `12 sources · Kitchen Flooring · Codex`.
> Tray summary `12 tabs · 2 flagged · 96 KB`. Primary verb `Sweep window
> into Brief`; secondary `Ask this page / Compare tabs / Add to Brief /
> Export brief`. Conditional T3 signal strip.
>
> **Audience.** Keyboard-first founder-persona. Every verb reachable by
> keyboard; focus order = context → tray → verbs; VoiceOver landmark per
> chrome region.
>
> **States to design.** S-07, S-08, S-09, S-10, cold-context (no memory),
> job-in-flight chrome, both themes (dark primary).
>
> **Variations to explore.** 3–5+ distinct takes. Materialize C1 as
> variations: (A) single scrolling thread where actions append downward,
> (B) stepped stage that swaps content per phase, (C) fixed zones
> (context / tray / action) with in-place state changes. Materialize C5:
> (A) one-line dot-separated string, (B) segmented tappable chips, (C)
> two-row context block. Cross at least two C1 × C5 combinations.
>
> **UX-law anchors.** Miller (≤5 chrome elements); Fitts (primary verb
> dominance); Jakob (native panel physics).
>
> **Do not.** No chat-style input as home; no hiding chrome elements per
> layout; no host-page interference beyond the dock.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframes above; `../architecture.md` §3.1;
> `./_challenges.md` C1, C5.

## Cross-references

- Spec §4 F-02/F-04, §5.2; architecture §3.1
- Related pages: 11-context-pickers, 20-source-tray, 30-sweep-flow, 62, 66
