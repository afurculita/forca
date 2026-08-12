# Dunton — Project Context for Claude Design

Paste-ready brief. Self-contained — assume zero repo access. The product
DNA below (identity, personas, principles, voice, constraints, imagery
direction) is **committed**. The visual identity (palette, typography,
density, motion, shapes, wordmark) is **open — you author it**, under the
creative mandate at the end.

Sources of truth compressed here: Dunton product spec v1.0 (approved
2026-08-07) §1–§7, Dunton architecture §3 (approved 2026-08-07), and the
sitemap design-context. Where a value is a *working assumption* rather
than a founder-ratified commitment, it is labeled — ratify or challenge it
in chat before authoring.

## 1. What Dunton is

Dunton is a personal, desktop-first research copilot that turns active web
research into durable, source-linked project knowledge without leaving the
browser. It lives as an **adaptive HUD inside Arc on macOS**; its brain is
the founder's locally authenticated Codex CLI or Claude Code; its
canonical record is a Notion Research Hub (Project → Brief → Source).

**The moment it owns.** End of a research session: tabs full, findings
unsaved, the browser window about to be archived. One hotkey sweeps the
window into the right Brief with citations — daily-usable from day one.

**Canonical opening scene.** Ten tabs comparing kitchen flooring: two
manufacturer pages, a forum thread, three retailer listings, an
installation guide. Session over. Hotkey → HUD opens reading
**10 sources · House · Kitchen Flooring · Codex**. Two retailer tabs get
removed from the tray, the sweep runs, and a cited draft comes back:
per-claim quotes, a price comparison, two open questions ("underfloor
heating compatibility unverified"). Confirm → the Kitchen Flooring Brief
in Notion gains the sources and synthesis. That evening, in a showroom,
the Brief is readable from the Notion app on the phone.

**This is a browser extension, not a web app.** Every "page" is a HUD
state, panel, or overlay drawn on top of a host webpage. There are no
routes, no marketing site, no mobile app, no page footer. Phone access is
the Notion app plus exported Markdown only.

## 2. What it is NOT

Not a chat tab, tab manager, crawler, or general browser agent. Not an
autonomous automation tool. It never browses on its own, never writes to
Notion without policy, never sends the whole browser or Notion workspace
to an AI, never collects in the background, never deletes / moves /
shares / publishes.

## 3. Who it's for

**Primary persona (single persona for now — the founding user):** a
desktop power-user who keeps separate Arc contexts for **House** research
(kitchen flooring comparisons), **Interviews** prep (Acme company
research), and **Product work** (SDK evaluations); lives in Notion; reads
research output from ChatGPT/Claude on phone and desktop. The capture
moment occurs 5+ times per week. Pain is uniform across all three
contexts — per-context awareness itself is the killer feature.

**Persona quote** *(compressed from discovery, not verbatim):* "Ten tabs
of flooring research and I'm about to archive the window — that's the
moment I lose everything."

**Anti-personas:** anyone wanting an autonomous browsing agent, a chat
tab, or a tab manager.

**The three recurring contexts** (design content with these, never lorem):

- **House** — 10 flooring tabs → cited price comparison + open questions
  → "Kitchen Flooring" Brief.
- **Interviews** — Acme prep; window remembers **House**, so a suggestion
  chip offers "These sources look like *Interviews / Acme prep*" — user
  explicitly accepts, never auto-switched. Later, ask-this-page on the
  CTO's blog post: "what does this imply about their infra stack?"
- **Product work** — five SDK tabs → cited comparison matrix + a
  countercase: "the benchmark favoring SDK A comes from SDK A's own
  blog." Session close captures conclusion, confidence, "resume here".

## 4. Competitive landscape

| Competitor | Their shape | Dunton's difference |
| --- | --- | --- |
| ChatGPT/Claude chat tab | Paste-and-ask; context dies with the tab | Persistent per-window project context + durable Notion record |
| Recall / augmented-browsing tools | Background collection, own silo | User-invoked only; canonical record is the user's Notion |
| Otio / research workspaces | Move your research into our app | Stays in the browser + the Notion the user already lives in |
| Claude-for-Chrome-class agents | Act on pages autonomously | Never acts on pages; typed, closed action contract; read-only pages |

## 5. The five design principles (non-negotiable)

- **P1 — Nothing silent.** Every source the AI reads is visible and
  editable in the tray before dispatch; every write produces a receipt
  with a Notion link.
- **P2 — Source vs generated, always distinct.** Quoted source material
  and AI-generated text are visually separable at a glance in every
  draft, answer, and diff.
- **P3 — Zero-picker happy path.** The remembered window context
  (project · Brief · provider) makes the routine sweep a two-keystroke
  act; pickers appear only on deviation.
- **P4 — The page is the protagonist.** The HUD never fights the host
  page for width or attention; it adapts (sidebar → floating → drawer)
  rather than demanding space.
- **P5 — Calm failure.** No failure loses work: the tray, request, and
  draft survive every crash; every error names its retry. No blame, no
  panic.

## 6. Voice *(working assumption — ratify in chat)*

Quiet, precise, instrument-like.

| We say | We don't say |
| --- | --- |
| "12 sources · saved to Kitchen Flooring" | "Great sweep! 🎉" |
| "Notion write failed. Draft kept. Retry." | "Oops! Something went wrong. We're so sorry!" |
| "2 sources excluded: login pages" | "Dunton protected you from risky pages" |
| "Underfloor heating compatibility unverified" | "You might want to double-check a few things!" |

Copy don'ts: no exclamation marks; no anthropomorphizing ("Dunton
thinks…" — no); no "AI-powered" buzzwords; no celebration confetti or
streaks; counts and receipts over adjectives; errors state fact + next
action, never apologize twice. Language: English only.

## 7. Mood references

- **Like** a macOS-native instrument panel: Arc's own panels, a
  well-designed audio interface, a flight-deck readout — dense, calm,
  trustworthy at a glance.
- **Like** archival and navigational instruments: card catalogs, sextants,
  signal meters — tools for people who keep records.
- **Explicitly NOT like** a chat product (no transcript-shaped UI), a web
  marketing site, an AI-gradient SaaS dashboard, or a gamified
  productivity app.

## 8. Anti-patterns (do / don't)

| Adopt | Avoid |
| --- | --- |
| Remembered-context compact state | Auto-switching context |
| Explicit-accept suggestion chips (AI suggests, never applies) | Background anything |
| Per-source consent tray | Free-form prompt box as primary UI |
| Diff-before-write | Chat transcript as the record |
| Durable job state across HUD close | Celebration UI |
| Conflict surfacing (delta) as a first-class differentiator | Orphan error dialogs — every state has a home |
| Graduated, receipted autonomy | Delete / move / share / publish verbs |

## 9. Hard constraints

### 9.1 Platform & geometry (FIXED — not open for redesign)

Arc (Chromium MV3) on macOS, desktop only. The three-layout adaptive
chrome is architecture-bound; **do not propose alternative navigation
shells** (no top nav, no command-palette-primary, no ambient chip). The
open exploration space is *within* this chrome — see §12.

- **Docked right sidebar** — default, ~360px wide, full viewport height.
- **Floating compact HUD** — user-toggled, ~380 × ~480px panel, draggable.
- **Bottom drawer** — automatic at a narrow-viewport breakpoint, full
  width, ~40% viewport height.

All three share identical controls. **Persistent chrome in every layout:**
project badge · engine (Codex / Claude Code) · source-tray summary ·
current action + pending save destination. Compact happy-path state:
**12 sources · House · Kitchen Flooring · Codex**.

### 9.2 Write policy (shapes every confirmation surface)

| Write | Behavior |
| --- | --- |
| Exact source append (URL, date, quote, note) to the already-selected Brief | May auto-save; always receipted |
| AI-generated summary / recommendation / decision / tags / open questions | Diff + specific confirmation, every time |
| Change project, merge, update decision, overwrite | Diff + specific confirmation |
| Delete, move, share, publish, browse, arbitrary commands | Never offered |

### 9.3 Accessibility floor

WCAG 2.1 AA contrast in every theme; full keyboard operation (the product
is hotkey-born — every flow completable without a mouse); visible focus
rings; VoiceOver labels on all controls + live-region announcements for
job completion; reduced-motion variants for progress and banner
animations; no color-only signaling (sensitive/contradiction states get
icon + text); minimum 13px text; in-HUD targets ≥28px.

### 9.4 Theme constraints

Light and dark are both mandatory; **dark is the primary theme** —
research happens at night. Dark must be designed, not inverted. The HUD
must read as native to Arc's macOS aesthetic: vibrancy/translucency
tolerated, but every surface must also work fully opaque.

### 9.5 Identity surfaces get hero treatment

Where the product expresses identity — first-run, guided setup
completion, the save-receipt peak, the wordmark moment — give the
identity element real presence (≥80px scale), even inside the 360px
sidebar. Chrome is dense; identity moments are not timid.

### 9.6 Concept-first density

Fuse the metadata layers of one concept into one card — a source row
carries favicon, title, origin, payload size, redaction state, and
sensitivity in a single fused unit, not scattered chips. Never nest a
card inside a card inside a card; use space, typography, and hairline
rules for structure.

## 10. Existing visual data — imagery & illustration direction (committed)

Dunton is a utility; imagery appears only where the UI must carry
emotion: first-run onboarding, guided Notion setup, the error/status
family, and empty states. House style: **minimal monoline technical
illustration** — single-weight line drawings evoking instruments,
cartography, and archival tools (a sextant, a card catalog, a signal
meter), drawn in the UI's accent + neutral palette on transparent ground.
Flat, geometric, generous negative space; a dry wit is welcome, cuteness
is not. Emotional register: calm competence — even the error art says
"your work is safe."

Don'ts: no stock-photo realism, no AI-gradient mush, no mascots, no
robots/brains/sparkles as AI metaphors, no clip-art clouds. Dark-theme
variant required for every asset; must survive at 160px wide inside a
360px sidebar.

**Your mandate is to harmonize with and extend this monoline register —
define its line weight, palette role, level of detail, and subject
vocabulary as an authored system — not to invent a competing style.**
Within the register, bold and unexpected swings are *expected*:
surprising metaphors, extreme crops, unusual perspective. Play it safe
and the art is rejected.

## 11. What we need you to author (open — your scope)

This checklist maps 1:1 to the DESIGN.md sections we will synthesize from
your export.

1. **Palette** — full token set for **at least three themes**: dark
   (primary), light, and a warm paper/sepia reading theme (propose it;
   see open question Q3). One distinctive, ownable accent — no default
   blue/indigo, no AI gradient. All themes hit WCAG 2.1 AA.
2. **Typography** — two-family system; a characterful display face
   against a highly readable body face. **Never Instrument Sans or
   Instrument Serif.** Real modular scale, 13–14px body register,
   tabular numerals for counts (the chrome is full of counts), optical
   sizing, purposeful OpenType features.
3. **Density baseline** — spacing, gutters, line-heights for a dense
   desktop instrument panel that stays legible in a 360px column.
4. **Motion register** — a signature easing/spring; choreographed
   reveals for HUD open, layout morph (sidebar ⇄ floating ⇄ drawer),
   job progress, and the save-receipt peak; reduced-motion floor.
5. **Shape language** — one cohesive radius/corner philosophy, part of
   the signature.
6. **Illustration system** — first-class pillar extending §10's monoline
   register: empty states, onboarding, guided setup, the status family,
   iconography direction.
7. **Wordmark + logomark** — several genuinely distinct variants
   (letterforms, marks, lockups, monochrome vs color, favicon/toolbar-icon
   size up to hero size). The founder picks.
8. **Global status family** — extension-native equivalents, each a
   designed first-class state: offline/companion-lost, provider
   500-class failure, Notion 403 token-revoked, 404 record-missing, 429
   rate-limited, 503 dependency-outage. Multiple copy + illustration
   variants each, all themes, reduced-motion, all three HUD layouts.
   These are product surfaces, not framework fallbacks; CTAs are real
   (retry re-dispatches, token-revoked points to relink, rate-limit
   states communicate backoff, offline preserves the tray and draft).
9. **Behavioral seeds, visual seeds, interaction grammar seeds** — commit
   them from what you author.
10. **Every state with real content** — hover, active, focus, disabled,
    loading, empty, error, overflow; long Brief names ("Acme interview
    prep — infra questions round 2"), 12+ source trays, zero-source
    states, truncation. Never lorem ipsum.

## 12. The variation axes (C1–C9) — resolve by prototype comparison

The navigation shell is fixed (§9.1); these within-HUD forks are the real
open design decisions. **No defaults are picked.** For each challenge
touching a surface you design, materialize one variation per option so
the founder chooses by comparing prototypes.

- **C1 — Within-HUD flow model** (how one 360px column hosts
  arm → run → review → confirm): A. scrolling thread · B. staged swap ·
  C. fixed zones.
- **C2 — Draft-review information architecture**: A. answer-first ·
  B. claims-first · C. write-preview-first.
- **C3 — Picker mechanics**: A. anchored popovers · B. full-panel
  takeover · C. single command palette.
- **C4 — Source-tray representation**: A. vertical list rows ·
  B. favicon chip grid · C. grouped-by-origin accordion.
- **C5 — Compact ready-state grammar** (the "12 sources · House ·
  Kitchen Flooring · Codex" line): A. one-line dot-string · B. segmented
  chips · C. two-row context block.
- **C6 — Confirmation ergonomics**: A. inline stacked card · B. modal
  takeover with focus trap · C. side-by-side before/after panes
  (drawer/floating only).
- **C7 — Onboarding depth**: A. full guided checklist · B. progressive
  blocking · C. terminal-first.
- **C8 — T3 ambient-signal placement** (resume banner + related-Brief
  banner + revisit chips may coincide): A. stacked cards · B. single
  digest strip · C. badge-count popover.
- **C9 — Approval-mode visibility**: A. always-visible tag ·
  B. on-deviation only · C. receipt-line only.

## 13. Creative mandate (how to author)

**Design ambition.** This is a first-time visual identity with no prior
chrome to honor — author boldly. Maximize creativity, character,
differentiation, and wow-factor: Dunton must not look like a generic
extension popup, a Bootstrap admin, or an AI-default dashboard. Give it a
memorable, ownable visual signature someone could recognize without the
wordmark. At the same time, the result must be genuinely excellent on the
fundamentals — clean information hierarchy, low cognitive load,
accessible contrast and targets, restrained purposeful motion,
typographic craft. Distinctiveness and usability are both required.

**Illustration-first, within the committed register.** The monoline
technical-instrument style (§10) is a core pillar of the identity —
define it fully; don't minimize it to decoration.

**Accent inventively — no default stripes or edge bars.** Never signal
accent with top accent borders, left accent borders, or colored bars
glued to a card edge. Find ownable accent moves: typography, shape,
negative space, illustration, a distinctive active-state, unexpected
color placement, motion, layered depth. The accent system is part of the
signature. This matters most in the tray rows and draft-review sections
where source-vs-generated (P2) and sensitive/contradiction isolation must
be unmistakable without edge bars.

**Explore glassmorphism deliberately.** Arc tolerates vibrancy: explore
frosted/translucent HUD surfaces and glassy borders as one direction —
and show where glass hurts legibility over busy host pages. Every glass
treatment needs its opaque fallback (§9.4).

**Texture & real depth.** Avoid flat sterile surfaces and uniform
drop-shadows. Subtle grain/paper material and shadows from one consistent
light direction with real elevation logic — the HUD floats over a page;
its elevation story matters.

**Dark mode tuned, not inverted.** Dark is primary: warm or intentionally
desaturated darks, true surface elevation (lighter = closer), never pure
#000 with pure #FFF.

**Signature motion.** Commit a distinctive easing/spring; choreograph the
HUD open, the layout morphs, job progress, and the receipt peak-end.
Reduced-motion always.

**Typographic craft.** Tabular-nums everywhere counts appear; the compact
ready state is typography, not chrome — treat that one line as a
signature specimen.

**Don't over-card — concept-first.** §9.6 binds: fused concept cards,
space and rules over boxes, no box-in-box.

**Show variations — never converge.** This is the first, maximally
exploratory run. For each surface and key component, present many
genuinely distinct variations (4–6+ where the surface warrants it) —
distinct concepts, layouts, mechanisms, not recolors. Every C1–C9 option
touching a surface becomes one materialized variation. The founder picks
winners at the end.

**Deliver the canvas as: prototype → catalog → Tweaks panel.**

- **Interactive clickable prototype first** — a live, tappable
  walkthrough of the primary happy path: hotkey → compact ready state
  (12 sources · House · Kitchen Flooring · Codex) → tray trim → sweep in
  progress → cited draft review → confirm → save receipt with Notion
  link. Working step navigation + a Replay control, atop the canvas.
- **Then the full screen catalog**, organized by flow and state: the
  happy-path journey; draft review in every data branch (rich draft,
  contradiction present, open-questions-only, invalid model result);
  states & branches (sensitive-source review, oversized payload,
  duplicate source, companion unreachable, write-failed draft + Retry,
  empty tray); onboarding/setup surfaces. The branches are the point.
- **A live Tweaks panel** re-rendering every screen: **Theme** switch
  (dark / light / paper + any you propose) · **Density** control
  (compact / comfortable) · **HUD layout** toggle (docked sidebar 360px /
  floating 380×480 / bottom drawer) — Dunton is desktop-only, so the
  layout triad replaces a viewport toggle; it is the product's real
  responsive axis.

**Not applicable to Dunton** (skip, despite their usual place in our
briefs): page footers and footer flourishes (a HUD has no footer), web
404/500 pages (replaced by §11.8's extension-native family), mobile
viewports, marketing surfaces.

## 14. Open questions — discuss in chat BEFORE authoring the UI kit

- **Q1 — Voice ratification.** §6 is a working assumption. Does the
  quiet/instrument register survive contact with your visual direction,
  or do you propose an adjusted register (with paired examples) for the
  founder to ratify?
- **Q2 — Accent direction.** No accent is committed. Propose 2–3
  candidate accents with rationale (against the monoline illustration
  register and dark-primary constraint) before committing one in the kit.
- **Q3 — The third theme.** Dark + light are mandatory. Is a warm
  paper/sepia reading theme genuinely valuable for a research HUD that
  floats over arbitrary host pages, or does it fight P4 (the page is the
  protagonist)? Propose it with a recommendation; the founder decides
  whether it ships as a first-class theme.
- **Q4 — Vibrancy default.** Should the HUD default to translucent
  (Arc-native feel) with opaque as fallback, or opaque-first (maximum
  draft legibility) with vibrancy as an option?
- **Q5 — C1/C5 coupling.** Flow model (C1) and ready-state grammar (C5)
  interlock — a fixed-zones layout (C1-C) pairs naturally with a two-row
  context block (C5-C). Explore them as combined prototypes, not
  independent axes, and say which pairings you consider coherent.

## 15. When to push back

If any per-page brief asks for something that violates the five
principles (§5), the write policy (§9.2), the accessibility floor (§9.3),
or the voice (celebration UI, silent writes, auto-applied AI suggestions,
background activity) — refuse and name the rule it breaks. The principles
outrank any single page brief.
