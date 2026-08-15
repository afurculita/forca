---
page: 00-first-run-connection
section: onboarding
traces-to: F-09 (Companion Install & Provider Connection); spec §5.1 S-01, S-02, S-03
covers: S-01, S-02, S-03
status: superseded
lifecycle: superseded
successor: ../product/08-dunton-for-chrome-mvp.md and ../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md
phase: 2 (Desktop onboarding)
---

> **Historical onboarding wedge — not an implementation contract. Superseded for consumer release by
> [ADR-0011](../../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md).**
> This page remains useful for developer and power-user recovery states, but a
> consumer flow begins with Dunton Desktop installing the Runtime and guiding
> the browser-approved extension install. The sidebar must not present
> Terminal commands as the only consumer path.

# 00 — First-Run & Connection States

## Purpose

Get a developer or power user from "extension installed, nothing works" to
"companion, Notion, and a provider all connected" through visible recovery
steps. The consumer product's primary path is Dunton Desktop onboarding; this
legacy HUD describes the remaining terminal-oriented diagnostic fallback.

## Wireframe (docked sidebar, ~360px)

```text
┌──────────────────────────────────────────┐
│ ◪ DUNTON                            ✕   │
├──────────────────────────────────────────┤
│                                          │
│        ▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨              │
│        ▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨ ← I1: not-  │
│        ▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨    yet-wired │
│                                          │
│  Companion not installed                 │
│  Dunton works through a local helper —   │
│  your credentials never touch the        │
│  extension.                              │
│                                          │
│ ╔══════════════════════════════════════╗ │
│ ║ $ dunton-companion install       ⧉  ║ │
│ ╚══════════════════════════════════════╝ │
│  Run in Terminal, then return here.      │
│                                          │
│  ── Connection checklist ──              │
│  ○ Companion            not installed    │
│  ○ Notion credential    waiting          │
│  ○ Codex CLI            waiting          │
│  ○ Claude Code          waiting          │
│                                          │
│  ⟳ Re-check                              │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Minimal chrome (no badge/tray yet — nothing is connected)
- Illustration zone I1 (state-specific)
- State headline + one-sentence security rationale
- Copy-able terminal command block (the only CTA that matters)
- Live connection checklist (companion → Notion → per-provider), each row
  with status: not installed / waiting / connected / error
- Re-check action (also auto-polls after a command is copied)

## States

- **S-01 companion not installed** — install command
  (`dunton-companion install`); checklist all-pending.
- **S-02 Notion credential missing** — companion row ✓; command switches to
  `dunton-companion setup notion` (stores token in macOS Keychain); copy
  explains the extension never holds the token.
- **S-03 provider unauthenticated** — per-provider rows with each tool's own
  sign-in instruction (`codex login` / `claude` auth); one connected
  provider is enough to proceed — the other row stays available, dimmed,
  marked "optional".
- **Partial-progress return** — user reopens HUD mid-setup: checklist
  reflects reality, next incomplete step is the highlighted one
  (Goal-Gradient).

## UX laws

- **Goal-Gradient** — visible checklist progress pulls the user through a
  multi-terminal-command setup.
- **Tesler's Law** — the security architecture is genuinely complex; the UI
  absorbs it into one command per step + one sentence of why.
- **Zeigarnik** — incomplete checklist rows keep the setup mentally open
  across HUD closes.

## Do not

- No marketing tour, no feature carousel — this user already chose Dunton.
- Never ask for the Notion token in a HUD input field (credentials never
  touch the extension — F-09).
- No fake progress; every ✓ comes from a real companion health check.

## Open challenges

- C7: onboarding depth — full checklist vs progressive-block vs
  terminal-first minimal (`_challenges.md`).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Walk a technical user through connecting a native companion, a
> Notion credential, and one of two AI CLIs — via terminal commands the HUD
> can only display, not run.
>
> **Layout.** Docked right sidebar (~360px) as ground truth per the
> wireframe; also adapt to floating HUD and bottom drawer. Single column:
> illustration, state headline, command block, checklist, re-check.
>
> **Content.** Real commands (`dunton-companion install`, `dunton-companion
> setup notion`, `codex login`); 4-row connection checklist with live
> status; one-sentence security rationale per step ("your credentials never
> touch the extension").
>
> **Audience.** The founder-persona: fluent in terminals, allergic to
> hand-holding. Full keyboard operation; VoiceOver announces checklist
> status changes; copy button on command block ≥28px.
>
> **States to design.** S-01, S-02, S-03 (per-provider), partial-progress
> return, checklist row error state, re-check in flight.
>
> **Variations to explore.** 3–5+ genuinely distinct takes. Materialize C7's
> options as separate variations: (A) full guided checklist as drawn, (B)
> progressive — minimal HUD that only blocks/explains when a step is
> actually needed, (C) terminal-first — HUD shows one composite command and
> a single status line. Also explore checklist-as-timeline vs
> checklist-as-cards.
>
> **UX-law anchors.** Goal-Gradient (visible progress through setup);
> Tesler (absorb security complexity into copy-paste steps).
>
> **Do not.** No credential input fields; no marketing tone; no fake
> progress animation.
>
> **Iteration affordances.** Chat for structural change; inline canvas
> comments for component-level change.
>
> **References to attach.** The wireframe above; `../product-spec.md` §4
> F-09; `./_challenges.md` C7.

## Illustration prompts

> **Read `./_design-context.md` → "Imagery & illustration direction" first.**
> The prompt below is a delta — role and subject only.
>
> **Illustration I1 — top of first-run panel**
>
> - **Role.** Make "not connected yet" feel like a precise instrument
>   awaiting calibration, not a broken product.
> - **Subject.** Something unwired-but-ready: an instrument with one cable
>   deliberately unplugged, a bridge with its last plank held in a hand, a
>   telescope still capped.
> - **Mood.** Calm anticipation; nothing is wrong.
> - **Style anchors.** Inherit from `_design-context.md` — monoline
>   technical, accent + neutral, transparent ground.
> - **Explore boldly.** 4–6+ distinct interpretations — different metaphors,
>   crops, and perspectives, not one idea recolored. Avoid the obvious
>   "plug + socket" unless it proves strongest.
> - **Constraints (few, hard).** ~2:1 landscape; legible at 280px wide;
>   light + dark variants; no text in image.
> - **Do not.** No robots, no brains, no sparkles, no clip-art clouds.
> - **Deliver.** Contact sheet of divergent directions.

## Cross-references

- Spec §4 F-09, §5.1; architecture §5 (provider connection)
- Related pages: 01-guided-hub-setup, 51-settings-health, 41-global-status-family
