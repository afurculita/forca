# Dunton — Design Context (read this first)

Self-contained brief for Claude Design or any design AI. Assume zero repo
access. Source of truth: `../product-spec.md` (v1.0, 2026-08-07) §1, §3–§7;
`../architecture.md` §3 (UX), §3.3 (write policy), §10 (non-goals).

## What the product is

Dunton is a personal, desktop-first research copilot that turns active web
research into durable, source-linked project knowledge without leaving the
browser. It lives as an **adaptive HUD inside Arc on macOS** (docked right
sidebar by default), its brain is a locally authenticated Codex CLI or Claude
Code, and its canonical record is a Notion Research Hub (Project → Brief →
Source). The moment it owns: end of a research session — tabs full, findings
unsaved — one hotkey sweeps the window into the right Brief with citations.

**This is a browser extension, not a web app.** Every "page" in this sitemap
is a HUD state, panel, or overlay drawn on top of a host webpage. There are
no routes, no marketing site, no mobile app (phone access = Notion app +
exported Markdown only).

## Who it's for

The founding user (single persona for now): a desktop power-user who keeps
separate Arc contexts for **House** research (kitchen flooring comparisons),
**Interviews** prep (Acme company research), and **Product work** (SDK
evaluations); lives in Notion; reads research output from ChatGPT/Claude on
phone and desktop. The capture moment occurs 5+ times/week. Anti-persona:
anyone wanting an autonomous browsing agent, a chat tab, or a tab manager.

## What it is NOT

Not a chat tab, tab manager, crawler, or general browser agent. It never
browses on its own, never writes to Notion without policy, never sends the
whole browser or workspace to an AI, never collects in the background, never
deletes/moves/shares/publishes. (Spec §1, §6.)

## What we compete against

| Competitor | Their shape | Dunton's difference |
| --- | --- | --- |
| ChatGPT/Claude chat tab | Paste-and-ask, context dies with the tab | Persistent per-window project context + durable Notion record |
| Recall / augmented-browsing tools | Background collection, own silo | User-invoked only; canonical record is the user's Notion |
| Otio / research workspaces | Move your research into our app | Stays in the browser + Notion the user already lives in |
| Claude for Chrome-class agents | Acts on pages autonomously | Never acts on pages; typed, closed action contract; read-only pages |

## The five design principles (non-negotiable)

- **P1 — Nothing silent.** Every source the AI reads is visible and editable
  in the tray before dispatch; every write produces a receipt with a Notion
  link. (F-03, F-11, spec §7 signal 4.)
- **P2 — Source vs generated, always distinct.** Quoted source material and
  AI-generated text are visually separable at a glance in every draft,
  answer, and diff. (F-06, architecture §3.2.)
- **P3 — Zero-picker happy path.** The remembered window context (project ·
  Brief · provider) makes the routine sweep a two-keystroke act; pickers
  appear only on deviation. (F-04, spec §7 signal 3.)
- **P4 — The page is the protagonist.** The HUD never fights the host page
  for width or attention; it adapts (sidebar → floating → drawer) rather
  than demanding space. (F-02.)
- **P5 — Calm failure.** No failure loses work: the tray, request, and draft
  survive every crash; every error names its retry. No blame, no panic.
  (F-12.)

## Brand voice *(working assumption — no brand section exists in the spec)*

Quiet, precise, instrument-like. Copy don'ts: no exclamation marks; no
anthropomorphizing ("Dunton thinks…" — no); no "AI-powered" buzzwords; no
celebration confetti/streaks; counts and receipts over adjectives ("12
sources · saved to Kitchen Flooring", not "Great sweep!"). Errors state
fact + next action, never apologize twice.

## Design system *(working assumption — flag for `design-consultation`)*

No `DESIGN.md` or brand kit exists yet. Working register: **dense desktop
instrument panel** — monochrome neutrals + one accent, compact type scale
(13–14px body), tabular numerals for counts, hairline separators, no cards
inside cards. The HUD must read as native to Arc's macOS aesthetic (vibrancy
tolerated, but must work opaque). Both light and dark themes are mandatory;
dark is the primary theme (research happens at night). Do not import a web
marketing aesthetic.

## Imagery & illustration direction

Dunton is a utility; imagery appears only where the UI must carry emotion:
first-run onboarding, the guided Notion setup, the error/status family, and
empty states. House style: **minimal monoline technical illustration** —
single-weight line drawings evoking instruments, cartography, and archival
tools (a sextant, a card catalog, a signal meter), drawn in the UI's accent
+ neutral palette on transparent ground. Flat, geometric, generous negative
space; a dry wit is welcome, cuteness is not. Emotional register: calm
competence — even the error art says "your work is safe."

Don'ts: no stock-photo realism, no AI-gradient mush, no mascots, no robots/
brains/sparkles as AI metaphors, no clip-art clouds. Dark-theme variant
required for every asset; must survive at 160px wide inside a 360px sidebar.

**Creative latitude:** within this register, bold and unexpected swings are
*expected* — surprising metaphors, extreme crops, unusual perspective. Play
it safe and the art is rejected. Per-page prompts name only role + subject;
this section is the style.

## Platform & geometry

Arc (Chromium MV3) on macOS, desktop only. Three HUD layouts share identical
controls (F-02):

- **Docked right sidebar** — default, ~360px wide, full viewport height.
- **Floating compact HUD** — user-toggled, ~380×~480px panel, draggable.
- **Bottom drawer** — automatic at narrow-viewport breakpoint, full width,
  ~40% viewport height.

Persistent chrome in all three: project badge, engine (Codex / Claude Code),
source-tray summary, current action + pending save destination. Compact
happy path reads: **12 sources · House · Kitchen Flooring · Codex**.

## The features (F-01…F-33, tiered)

- **T1 wedge:** F-01 Sweep Window · F-02 Adaptive HUD · F-03 Source Tray ·
  F-04 Project Badge + Window Context Memory · F-05 Provider Picker · F-06
  Cited Draft Review + Write Policy · F-07 Inline Create Brief · F-08 Guided
  Notion Hub Setup · F-09 Companion Install & Connection · F-10
  Sensitive-Page Guard + Payload Bounds · F-11 Activity History · F-12
  Resilience & Draft Recovery · F-13 Settings & Connection Health
- **T2 rails:** F-14 Ask This Page · F-15 Compare Selected Tabs · F-16 Add
  to Brief · F-26 Markdown AI-Brief Export
- **T3 decision memory:** F-17 Brief Delta · F-18 Countercase · F-19 Session
  Close · F-20 Source Health · F-21 Decision Ledger · F-22 Brief-Aware
  Additions · F-23 Brief Resurfacing (HUD-open URL match only) · F-24 Brief
  Peek · F-25 Revisit Reminders · F-29 Graduated Approval Modes
- **T4 (stubs only):** F-27 Project Packs · F-28 Shareable Proof Pack
- **T5 (not designed):** F-30…F-33

## Write policy (shapes every confirmation surface)

| Write | Behavior |
| --- | --- |
| Exact source append (URL, date, quote, note) to the already-selected Brief | May auto-save; always receipted |
| AI-generated summary / recommendation / decision / tags / open questions | Diff + specific confirmation, every time |
| Change project, merge, update decision, overwrite | Diff + specific confirmation |
| Delete, move, share, publish, browse, arbitrary commands | Never offered |

## UX patterns to adopt / avoid

Adopt: remembered-context compact state; explicit-accept suggestion chips
(AI suggests, never applies); per-source consent tray; diff-before-write;
durable job state across HUD close; conflict surfacing (delta) as a
first-class differentiator. Avoid: auto-switching context; background
anything; free-form prompt boxes as primary UI; chat transcripts as the
record; celebration UI; orphan error dialogs (every state has a home).

## Cognitive UX laws cheatsheet

- **Jakob's Law** — behave like macOS/Arc panels users know
- **Hick's Law** — one primary verb (Sweep) above secondary verbs
- **Miller's Law** — chrome shows ≤5 persistent elements
- **Fitts's Law** — targets ≥28px in-HUD; primary action largest/nearest
- **Tesler's Law** — write-policy complexity absorbed by companion, not UI
- **Doherty Threshold** — progress states within 400ms; durable job UI
- **Zeigarnik** — unsaved drafts and in-flight jobs visibly persist
- **Peak-End** — save receipt with Notion link is the peak; design it
- **Von Restorff** — contradictions and sensitive sources visually isolated
- **Gestalt proximity** — source material grouped apart from generated text
- **Serial position** — badge (context) first, action state last in chrome
- **Postel's Law** — accept messy tab sets; emit strict typed requests
- **Goal-Gradient** — stepper progress in guided setup
- **Aesthetic-Usability** — instrument-panel polish buys trust for writes

## Accessibility floor

WCAG 2.1 AA contrast in both themes; full keyboard operation (the product is
hotkey-born — every flow completable without mouse); visible focus rings;
VoiceOver labels on all controls and live-region announcements for job
completion; reduced-motion variants for progress and banner animations; no
color-only signaling (sensitive/contradiction states get icon + text);
minimum 13px text.

## Global error/status family (mandatory)

Extension-native equivalents, each a designed first-class state (see page
`41-global-status-family.md`): offline/companion-lost, provider 500-class
failure, Notion 403 token-revoked, 404 record-missing, 429 rate-limited,
503 dependency-outage. Multiple copy/illustration variants each, both
themes, reduced-motion, all three HUD layouts.

## Variations mandate

Never deliver a single resolved design. Every surface: 3–5+ genuinely
distinct variations (different layouts, flows, entry mechanisms — not
recolors). Every open challenge (C1…C9 in `_challenges.md`) touching a page
is materialized as one variation per option so the founder chooses by
comparing prototypes.

## File layout & how to use per-page prompts

`README.md` = index + coverage matrix. `NN-*.md` = one designable surface
each: purpose, ASCII wireframe (ground truth for hierarchy; `▨ I<n>` marks
illustration zones), states, UX laws, "Do not", a Claude Design prompt
(Goal/Layout/Content/Audience delta on this file), and illustration prompts
for marked zones (for an image-generation AI, riding on "Imagery &
illustration direction" above). Start with `_claude-design-priority.md` for
order. Use chat for structural change, inline canvas comments for
component-level change.

## Open challenges quick-reference

C1 within-HUD flow model · C2 draft-review information architecture · C3
picker mechanics · C4 tray representation · C5 compact ready-state grammar ·
C6 confirmation ergonomics · C7 onboarding depth · C8 T3 ambient-signal
placement · C9 approval-mode visibility. Details + options: `_challenges.md`.

## When to push back

If a per-page brief asks for anything that violates the five principles, the
write policy, the accessibility floor, or the voice (celebration UI, silent
writes, auto-applied AI suggestions, background activity), refuse and say
which rule it breaks. The principles outrank any single page brief.
