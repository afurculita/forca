# Dunton Design System

Dunton is a personal, desktop-first research copilot living as an adaptive HUD inside Arc on macOS. One hotkey sweeps a window of research tabs into a source-linked Thread in the local Project — Notion is one export destination among several — via a locally authenticated engine (Codex CLI or Claude Code). It is a browser extension: every "page" is a HUD state, panel, or overlay over a host webpage — no routes, no marketing site, no mobile app, no footer.

**Source of truth:** `uploads/project-context.md` (Dunton product spec v1.0 §1–§7, architecture §3, sitemap design-context — self-contained; predates the sweep-wedge v2 framing — its Notion Research Hub/Brief language is superseded, see `features/sweep-wedge/` and ADR-0024; pending regeneration). Product DNA there is committed; the visual identity here was authored in this project and ratified by the founder: **five brights led by chart magenta · light-first warm cream (dark + paper first-class) · zone hues: chrome magenta / tray teal / review sunflower / receipt coral / status violet · Bricolage Grotesque + IBM Plex · big-energy voice · springy motion + confetti receipt · multicolor lowercase-d logomark + light lowercase wordmark.**

## The name, and what it makes the brand

**Dunton** — Old English *dūn* (hill) + *tūn* (settlement): the place built on high ground, the point you can see the country from. That gives the system its root register: **the survey.** Dunton walks a landscape of sources and leaves behind fixed, recorded points others can measure from — which is precisely what a cited Thread is. Every motif descends from one image: **contours crossed by meridians.** The **principal meridian** is a survey's origin line — every bearing is measured from it — and the contour is what the ground actually does; the mark holds both. The accent inherits a better story than it had: on survey sheets, magenta overprint marks **what has been added since the last survey**.

## Product context

- **The owned moment:** end of session, tabs full, findings unsaved. Hotkey → `12 sources · House · Kitchen Flooring · Codex` → trim → sweep → cited draft → confirm → receipt with Notion link.
- **Persona:** one founding desktop power-user; Arc contexts for House / Interviews / Product work. All demo content uses these three contexts — never lorem.
- **Not:** a chat tab, tab manager, crawler, or autonomous agent. Never browses, never writes without policy, never background-collects, never deletes/moves/shares/publishes.

## Five principles (non-negotiable)

1. **Nothing silent** — every source visible/editable in the tray before dispatch; every write receipted with a Notion link.
2. **Source vs generated, always distinct** — see P2 treatment below.
3. **Zero-picker happy path** — remembered context; pickers only on deviation.
4. **The page is the protagonist** — the HUD adapts (sidebar → floating → drawer), never fights for width.
5. **Calm failure** — no failure loses work; every error names its retry.

## Hard constraints

- **Chrome (FIXED):** docked right sidebar ~360px · floating ~380×480 · bottom drawer ~40vh. Identical controls. Persistent chrome: project badge · engine · tray summary · current action + destination.
- **Write policy:** exact source appends may auto-save (receipted); anything generated gets diff + specific confirmation; delete/move/share/publish never offered.
- **A11y floor:** WCAG 2.1 AA all themes · full keyboard · visible focus (`--focus-ring`) · VoiceOver labels + live regions · reduced motion everywhere · no color-only signals · ≥13px body text (mono meta may drop to 12px, never below) · ≥28px targets.
- **Bans:** Instrument Sans/Serif · default blue/indigo · AI gradients · top/left accent edge bars · emoji · exclamation marks · celebration UI.

## CONTENT FUNDAMENTALS

Voice: **quiet, precise, instrument-like** (ratified). English only.

- Counts and receipts over adjectives: `12 sources · saved to Kitchen Flooring`, never "Great sweep!".
- Errors: fact + kept-work + next action: `Notion write failed. Draft kept. Retry.` Apologize never; blame never.
- Sentence case everywhere; periods in prose, none in labels/receipts; interpuncts (·) join receipt segments.
- Mono (`--font-mono`, tabular) for anything countable: counts, sizes, timestamps, error codes, receipt lines.
- No anthropomorphizing ("Dunton thinks" — no), no "AI-powered", no emoji, no exclamation marks, no confetti/streaks.
- The AI suggests, the user applies: suggestion copy states an observation + a question: `These sources look like Interviews / Acme prep — switch?`
- Buttons are verbs stating facts: `Sweep window`, `Retry write`, `Keep editing` (never bare "Cancel" against a save), `Relink Notion`.
- Exclusions name their reason: `2 sources excluded: login pages` — never "protected you".
- Demo content: House (kitchen flooring), Interviews (Acme prep), Product work (SDK evaluation). Long-name stress test: "Acme interview prep — infra questions round 2".

## VISUAL FOUNDATIONS

- **Accent — chart magenta** (`--accent` #E4599B light+dark / #D14E8C paper; its deep cut `--magenta-deep` #B23374 fills the primary button under cream ink — AA at 13px): on survey sheets, magenta overprint is the ink for revisions added since the last survey — exactly what Dunton contributes. Used for: the primary action, counts in the ready state, [S#] citations, active/pressed toggle states, focus ring, the crossing contour in the mark, the origin tick, the traverse meridian, the receipt stamp. Never as edge bars.
- **Signature motifs — contours crossed by meridians** (the identity is a system, not a sticker): **contour ground** — level lines crossed by faint meridians (`--contour-ink`, 120×84 tile) masked over every surface, so the HUD reads as drawn on survey paper; **datum rule** — the chain-tick divider closing the context zone, opening on an accent origin meridian (a plain border is never used there); **traverse rail** — job progress as a survey traverse: measured span solid, station rings set as stages complete, span ahead dotted, a full-height meridian at the current position; **level line** — a scan line descends the favicon grid while a job reads the tray (reduced-motion: hidden); **receipt tape** — writes print as instrument tape: perforated dashed edges, 3px radius (deliberately outside the bezel scale — printed matter, not chrome), mono lines, lowercase `saved`, meridian stamp watermark.
- **Signature motifs — the meridian system** (the identity is a system, not a sticker): **graticule** — a 28px chart-paper grid (`--graticule-line`) on every panel surface; **waterline** — the wavy hairline divider between chrome and content (never a straight border there); **meridian rail** — job progress renders as a river that settles into a straight accent line as stages complete, with a needle dot at the position; **radar sweep** — a slow conic sweep crosses the favicon grid while a job reads the tray (reduced-motion: hidden); **receipt tape** — writes print as instrument tape: dashed perforation edges, 3px radius (deliberately outside the bezel scale — it is printed matter, not chrome), mono lines, lowercase `saved` in the wordmark's light register, meridian stamp watermark.
- **Themes:** dark primary (warm desaturated inks #141311→#343128, never #000), light, paper (sepia reading theme, first-class). `[data-theme]` attribute scoping; `[data-density]` for compact/comfortable.
- **Type:** Bricolage Grotesque (display: titles, identity moments; 300–800, opsz) over IBM Plex Sans (body at 13–14px) with IBM Plex Mono (counts, receipts, meta). The identity register is Bricolage **300 lowercase** (the wordmark, the big tray count at 34px, the receipt's `saved`). `font-variant-numeric: tabular-nums` wherever a number appears. Scale: 11/12/13/14/16/20/25/32/44/60, ~1.2 modular.
- **P2 treatment (source vs generated):** quoted source material = *italic* on the warm source ground (`--surface-source`) with a hanging display quote glyph + mono `[S#]` citation. Generated text = roman on the panel with status tags (supported/unverified/contradicted) and +/− diff gutters. Typography carries the distinction; no colored bars.
- **Surfaces & elevation:** one light source above; `--shadow-raise/panel/overlay`; dark theme adds a 1px inner top highlight (lighter = closer). Panel grain (`--grain-alpha` noise overlay) keeps surfaces papery, not sterile.
- **Vibrancy (hybrid):** the HUD shell may be glass (`--glass-panel` + 16px blur) — chrome zones only; quotes, drafts, and diffs always sit on opaque surfaces. `glass={false}` is the mandatory opaque fallback.
- **Backgrounds:** flat token surfaces + contour ground + grain. No gradients except the level line's scan fade. No images; illustration carries all emotion.
- **Shape — instrument bezel:** shell 14 → card 10 → control 8 → inner 6 → pill. Radii nest inward. Structure comes from hairlines (`--hair`, `--hair-strong`) and space — fused concept cards, never box-in-box.
- **Motion — the needle:** `cubic-bezier(.3,1.18,.35,1)` (quick approach, one small settle) at 110/180/260/380/600ms (tap/quick/move/morph/peak). Choreography: HUD open + layout morphs 380ms; receipt peak 600ms; rows 260ms. Reduced motion collapses all to 1ms and stills the progress pulse.
- **Hover:** background shift to `--hair` (neutral) or +6–12% color-mix lightening (filled). **Press:** translateY(1px). **Toggle-active:** accent-dim fill + accent-hair border (the signature active state). **Focus:** 2px `--focus-ring` outline, 2px offset, always visible.
- **Density:** comfortable (32px controls, 10px row padding) / compact (28px floor, 6px). One `data-density` attribute re-tunes the panel.
- **Imagery:** no photography. Monoline technical illustration only (below).

## ICONOGRAPHY & ILLUSTRATION

- **Icons:** 50-icon Lucide subset copied into `assets/icons/` (see `github.md`), rendered at 1.75 stroke via the `Icon` component — the same weight as the illustration line, so icons and illustrations read as one register. No icon font, no emoji, no unicode-as-icon (the interpunct · in receipts is punctuation, not an icon). Add icons by copying more Lucide SVGs in and regenerating `Icon.jsx`'s map.
- **Illustrations:** authored monoline set in `assets/illustrations/` (1.75 stroke, `--ill-line` neutral + `--ill-accent` accent, transparent ground, 160×120 grid): theodolite, benchmark-stone, contour-station, card-catalog, signal-meter, compass-rose + the status six (patch-cable → offline, meter-pegged → provider 500, key-tag → 403, catalog-gap → 404, hourglass → 429, semaphore → 503). Subjects stay in the survey/cartography/archival vocabulary; dry wit (the missing card in the catalog), no mascots, no robots/sparkles. Theme-aware via CSS vars.
- **Brand marks:** the **d** logomark (`assets/brand/mark-dunton.svg`) — the lowercase d built from the survey: an ink meridian stem with the contour swinging around it through teal, sunflower, coral and violet — plus the **light lowercase wordmark** (`dunton`, Bricolage 300, −2% tracking; never bolded, never capitalized; the mark is the wordmark’s first letter, literally). Lockups and sizes (32/20/14): `guidelines/brand-wordmarks.html`; motifs in use: `guidelines/brand-marks.html`. Alternates kept for the record: `mark-benchmark.svg` (surveyor's cut), `mark-trig.svg`, `mark-contour.svg`, `mark-meridian.svg` (the twin-meridian form — retired: it reads as an H). Production marks should be outlined from the live-type lockup. No pre-existing company logo was provided or recreated.

## Components

Namespace `window.HudsonDesignSystem_109aa6` (see each `<Name>.prompt.md`):

- `components/core/` — Button, IconButton, Chip (suggestion/context), Badge, Switch, Segmented, Input, Kbd, Icon, Illustration
- `components/chrome/` — ReadyState (C5 dotline/chips/block), JobProgress, HUDShell (3 layouts, glass/grain)
- `components/tray/` — SourceRow (fused concept card), SourceTray (C4 list/grid/accordion)
- `components/review/` — QuoteBlock, ClaimCard, DiffBlock, ConfirmCard, ReceiptCard
- `components/status/` — StatusCard (6-kind status family), EmptyState

**Intentional additions** (no source component inventory existed — this is a from-scratch identity): `Icon` (wraps the copied Lucide set) and `Illustration` (wraps the authored monoline set) exist so consumers never hand-roll SVG.

## HUD templates — `templates/hud-prototype/` · `templates/hud-catalog/`

- `HudPrototype.html` — clickable happy-path prototype (hotkey → ready → trim → sweep → review → confirm → receipt) with step rail, Replay, keyboard flow (Enter/S/R), and live Tweaks: **Theme** (dark/light/paper) · **Density** · **HUD layout** (sidebar/floating/drawer) · vibrancy.
- `HudCatalog.html` — the full screen catalog by flow and state: happy path frames, all draft-review data branches, tray/job branches, the six-state status family, and every C1–C9 option materialized (pickers, confirmation ergonomics, ambient signals, approval visibility, onboarding incl. identity heroes, C1×C5 pairings). Same Tweaks re-render every frame.
- Each folder is self-contained (`shared.jsx`; `data.js` = `window.HUD_DATA` personas — edit to re-theme every frame) and loads the DS via `ds-base.js` — one `base` line to re-point in a consuming project.
- Open questions resolved by comparing frames there; C2/C3/C4/C6/C7/C8/C9 winners are **not yet picked** by the founder.

## Index

- `styles.css` → `tokens/` (fonts, colors, typography, spacing, shape, elevation, motion, base)
- `guidelines/` — 19 specimen cards (Design System tab): colors ×6, type ×4, spacing ×3, motion, brand ×2, illustration ×2
- `components/` — 19 components in 5 groups + per-group state-sheet cards
- `templates/` — `hud-screen` DC template (theme + density props) + `hud-prototype` / `hud-catalog` screen templates
- `assets/` — icons (Lucide subset), illustrations (authored), brand marks (authored)
- `github.md` — icon source + sync record · `SKILL.md` — agent skill entry point

## Caveats

- **Fonts are Google-hosted substitutes-of-necessity** (no binaries provided): Bricolage Grotesque, IBM Plex Sans/Mono via `tokens/fonts.css` @import. Self-host and outline the wordmark lockup for production.
- Favicons in demos use icon fallbacks (no external favicon fetches).
- C2–C9 winners (beyond the C1/C5 lead) await founder picks in the catalog.
- **The compiled namespace is still `HudsonDesignSystem_109aa6`** — it derives from the project title, which only the owner can change. Rename the project to “Dunton Design System” in the UI and I'll re-point every card and kit reference.
