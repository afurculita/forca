---
version: alpha
name: Dunton
description: "\"The survey\" — a five-bright instrument identity for a project-native browser: warm cream ground, chart-magenta accent, five zones that own hues, Bricolage Grotesque + IBM Plex, springy needle motion, and a receipt for every write."
colors:
  # Canonical block = the CREAM theme (light — the founder-ratified default).
  # Ink (dark) and Paper (warm sepia) are first-class too — their full token
  # sets live in the `## Colors` body tables and in
  # packages/design-systems/src/dunton/tokens.css. Per the design.md spec,
  # colors.* are sRGB hex (alpha hairlines as #RRGGBBAA).
  background: "#FFF7EC"
  card: "#FFFDF6"
  card-raised: "#FDF3E0"
  popover: "#FFFFFF"
  well: "#F7EAD3"
  source: "#FFF4D6"
  foreground: "#33291F"
  muted-foreground: "#6B5B49"
  subtle-foreground: "#75644F"
  border: "#33291F1A"
  border-strong: "#33291F33"
  contour: "#33291F12"
  # Chart magenta leads. The deep cut carries filled CTAs and AA text; the
  # bright carries emphasis, citations, the crossing contour in the mark.
  primary: "#B23374"
  on-primary: "#FFF9EF"
  accent: "#E4599B"
  on-accent: "#2B0512"
  accent-text: "#B23374"
  accent-wash: "#E4599B24"
  ring: "#B23374"
  # Signals — always paired with icon + text, never color-only.
  destructive: "#B23E33"
  success: "#2E7D4A"
  warning: "#8A6116"
  delta: "#177A68"
  # Zones — each surface family owns a hue (chrome magenta · tray teal ·
  # review sunflower · receipt coral · status violet). Chrome's fill is
  # `accent` itself; the other four fills are the remaining brights.
  zone-chrome-ground: "#FCE4EF"
  zone-chrome-ink: "#A62E6B"
  zone-tray: "#3ECFB2"
  zone-tray-ground: "#DDF6EE"
  zone-tray-ink: "#116656"
  zone-review: "#FFC945"
  zone-review-ground: "#FFF1C6"
  zone-review-ink: "#7A5A0A"
  zone-receipt: "#FF6B4A"
  zone-receipt-ground: "#FFE5DB"
  zone-receipt-ink: "#A33418"
  zone-status: "#8B5CF6"
  zone-status-ground: "#EDE7FE"
  zone-status-ink: "#5A36C9"
  status-cta: "#6D46DC"
  illustration-line: "#4A3B2C"
typography:
  hero:
    fontFamily: Bricolage Grotesque
    fontSize: 60px
    fontWeight: 650
    lineHeight: 1.02
    letterSpacing: -0.015em
  display:
    fontFamily: Bricolage Grotesque
    fontSize: 32px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.015em
  heading:
    fontFamily: Bricolage Grotesque
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.15
  title:
    fontFamily: Bricolage Grotesque
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.15
  identity:
    # The identity register — Bricolage 300 lowercase: the wordmark, the big
    # tray count, the receipt's lowercase `saved`.
    fontFamily: Bricolage Grotesque
    fontSize: 34px
    fontWeight: 300
    lineHeight: 1.1
    letterSpacing: -0.02em
  body:
    fontFamily: IBM Plex Sans
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
  body-lg:
    fontFamily: IBM Plex Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: IBM Plex Sans
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.2
  caption:
    fontFamily: IBM Plex Sans
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.35
  overline:
    fontFamily: IBM Plex Sans
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.08em
  count:
    fontFamily: IBM Plex Mono
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.2
    fontFeature: "tnum"
  receipt:
    fontFamily: IBM Plex Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.35
    fontFeature: "tnum"
rounded:
  # "Instrument bezel" — radii nest inward. `tape` (3px) is deliberately
  # outside the bezel scale: the receipt is printed matter, not chrome.
  tape: 3px
  inner: 6px
  control: 8px
  card: 10px
  shell: 14px
  pill: 999px
spacing:
  # 4px base grid (sp-05 = 2px half-step for hairline optics).
  1: 2px
  2: 4px
  3: 8px
  4: 12px
  5: 16px
  6: 20px
  7: 24px
  8: 32px
  9: 40px
  10: 48px
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
  hud-panel:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.shell}"
    padding: "16px"
  source-row:
    backgroundColor: "{colors.card-raised}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.card}"
    padding: "10px"
  popover:
    backgroundColor: "{colors.popover}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.control}"
    padding: "12px"
  input:
    backgroundColor: "{colors.well}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.control}"
    padding: "10px"
  quote-block:
    backgroundColor: "{colors.source}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.inner}"
    padding: "12px"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    padding: "12px"
  button-status:
    backgroundColor: "{colors.status-cta}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    padding: "12px"
  toggle-active:
    backgroundColor: "{colors.accent-wash}"
    textColor: "{colors.accent-text}"
    rounded: "{rounded.control}"
  badge-context:
    backgroundColor: "{colors.zone-chrome-ground}"
    textColor: "{colors.zone-chrome-ink}"
    rounded: "{rounded.pill}"
    typography: "{typography.overline}"
  chip-suggestion:
    backgroundColor: "{colors.zone-tray-ground}"
    textColor: "{colors.zone-tray-ink}"
    rounded: "{rounded.pill}"
    typography: "{typography.label}"
  tag-review:
    backgroundColor: "{colors.zone-review-ground}"
    textColor: "{colors.zone-review-ink}"
    rounded: "{rounded.pill}"
    typography: "{typography.overline}"
  receipt-tape:
    backgroundColor: "{colors.zone-receipt-ground}"
    textColor: "{colors.zone-receipt-ink}"
    rounded: "{rounded.tape}"
    typography: "{typography.receipt}"
  status-card:
    backgroundColor: "{colors.zone-status-ground}"
    textColor: "{colors.zone-status-ink}"
    rounded: "{rounded.card}"
    padding: "16px"
  count-ready:
    textColor: "{colors.accent-text}"
    typography: "{typography.count}"
  identity-count:
    textColor: "{colors.foreground}"
    typography: "{typography.identity}"
  heading:
    textColor: "{colors.foreground}"
    typography: "{typography.heading}"
  metadata:
    textColor: "{colors.muted-foreground}"
    typography: "{typography.caption}"
  placeholder:
    textColor: "{colors.subtle-foreground}"
  citation:
    textColor: "{colors.accent-text}"
    typography: "{typography.count}"
  state-error:
    textColor: "{colors.destructive}"
  state-success:
    textColor: "{colors.success}"
  state-warning:
    textColor: "{colors.warning}"
  state-delta:
    textColor: "{colors.delta}"
  divider:
    backgroundColor: "{colors.border}"
  divider-strong:
    backgroundColor: "{colors.border-strong}"
  contour-ground:
    backgroundColor: "{colors.contour}"
  datum-rule:
    backgroundColor: "{colors.accent}"
  focus-ring:
    backgroundColor: "{colors.ring}"
  illustration:
    textColor: "{colors.illustration-line}"
  dot-tray:
    backgroundColor: "{colors.zone-tray}"
  dot-review:
    backgroundColor: "{colors.zone-review}"
  dot-receipt:
    backgroundColor: "{colors.zone-receipt}"
  dot-status:
    backgroundColor: "{colors.zone-status}"
---

# Dunton — Design System

> **dūn** (hill) + **tūn** (settlement): the place built on high ground, the
> point you can see the country from.

Dunton's identity is **the survey**: it walks a landscape of sources and
leaves behind fixed, recorded points others can measure from. Every motif
descends from one image — **contours crossed by meridians** — and the accent
inherits a story: on survey sheets, **magenta overprint marks what has been
added since the last survey**, which is exactly what Dunton contributes.

This is Dunton's **first-time visual identity**, authored in the Anthropic
Claude Design canvas from the committed product DNA in
[`docs/design-system/project-context.md`](docs/design-system/project-context.md)
and synthesized back here by `/designing-with-claude` (Fresh mode).

**Scope note (wedge-era origin).** The identity was authored against the
extension surface — the adaptive HUD of the research-copilot wedge (the
Claude Design project still carries the pre-rename `Hudson` namespace). The
*product semantics* in that brief (Notion, Briefs, Sweep) have since been
superseded by the platform corpus
([`docs/DUNTON.md`](docs/DUNTON.md), ADR-0002/0003) — where they disagree,
the platform corpus wins. The *visual identity* (survey system, five
brights, zones, type, motion) is product-agnostic and carries platform-wide:
Dunton for Chrome first, Dunton Browser later.

## Overview

**Mood:** a survey instrument having fun — a dense, trustworthy macOS
instrument panel drawn on warm survey paper, with five brights and a springy
needle. The founder ratified the **"fun cut"** of the identity: **light-first
warm cream** ground, **big-energy voice**, and a **confetti receipt peak** —
an amendment over the brief's earlier quiet/dark-primary working assumptions
(see Round-Trip Log).

The system in one line, as ratified: *five brights led by chart magenta ·
light-first warm cream (dark + paper first-class) · zone hues: chrome
magenta / tray teal / review sunflower / receipt coral / status violet ·
Bricolage Grotesque + IBM Plex · big-energy voice · springy motion +
confetti receipt · multicolor lowercase-d logomark + light lowercase
wordmark.*

Three first-class themes ship: **Cream** (light — the ratified hero /
default, warm cream, never pure `#FFF`), **Ink** (a warm desaturated dark,
`#141311` → `#343128`, never `#000`), and **Paper** (a deeper warm sepia
reading theme). All meet the same WCAG 2.1 AA bar.

**Zones own hues.** Each fixed region of the HUD owns one of the five
brights: **chrome = magenta**, **tray = teal**, **review = sunflower**,
**receipt = coral**, **status = violet**. A zone's hue appears as its ground
wash, its ink, and its hairline — orientation is carried by color family,
not by labels or edge bars (edge bars are banned).

## Colors

**Cream (light, default)** is the canonical front-matter block above. The
raw palette is five brights over warm ink/bone ramps:

| Bright | Hex | Zone it owns |
| --- | --- | --- |
| Chart magenta | `#E4599B` | Chrome (+ the accent everywhere) |
| Teal | `#3ECFB2` | Tray |
| Sunflower | `#FFC945` | Review |
| Coral | `#FF6B4A` | Receipt |
| Violet | `#8B5CF6` | Status |

**Accent discipline.** `accent` (`#E4599B`) is used for: the primary action,
counts in the ready state, `[S#]` citations, active/pressed toggle states,
the focus ring, the crossing contour in the mark, the origin tick, the
traverse meridian, and the receipt stamp. **Never as edge bars.** When
magenta must carry text or fill a CTA under cream ink, it deepens to
`primary` / `accent-text` (`#B23374`, AA at 13px).

**Ink (dark)** — warm desaturated inks, lighter = closer:

| Token | Value | Token | Value |
| --- | --- | --- | --- |
| background | `#141311` | foreground | `#EDEBE3` |
| card (panel) | `#1B1A17` | muted-foreground | `#A9A499` |
| card-raised | `#22211D` | subtle-foreground | `#959084` |
| popover | `#2A2823` | accent-text | `#ED74AE` |
| well (sunken) | `#0F0E0D` | ring | `#ED74AE` |
| source | `#211D18` | primary (CTA fill) | `#B23374` |
| zone grounds | `#2E1522` / `#0F2B24` / `#2E2410` / `#331810` / `#211A39` | zone inks | `#ED74AE` / `#6FE0C8` / `#FFD97A` / `#FF9B80` / `#BCA5FF` |
| signals ok/warn/err/delta | `#82C795` / `#FFC945` / `#FF8A75` / `#3ECFB2` | status-cta | `#744FE4` |

**Paper (warm sepia)** — deeper aged paper; accent retunes to `#D14E8C`
(bright) / `#9E2B64` (deep, CTA + text + ring):

| Token | Value | Token | Value |
| --- | --- | --- | --- |
| background | `#E8DFCC` | foreground | `#322A1E` |
| card (panel) | `#F2EADA` | muted-foreground | `#5F5340` |
| card-raised | `#EBE2CF` | subtle-foreground | `#635740` |
| popover | `#F8F2E5` | well | `#DFD5BF` |
| source | `#EDE1C6` | primary (CTA fill) | `#9E2B64` |
| zone grounds | `#F0DAE4` / `#D8EAE0` / `#F2E5BC` / `#F4DACB` / `#E2DCF1` | zone inks | `#9E2B64` / `#175F4F` / `#6E5410` / `#96371F` / `#523AA6` |
| signals ok/warn/err/delta | `#37703F` / `#7D5A11` / `#A63D2E` / `#146E5E` | status-cta | `#5F41C4` |

**P2 — source vs generated, carried by typography and ground, never bars:**
quoted source material is *italic* on the warm `source` ground with a
hanging display quote glyph and a mono `[S#]` citation; generated text is
roman on the panel with status tags (supported / unverified / contradicted)
and +/− diff gutters.

## Typography

Two families plus a mono, self-hosted:

- **Bricolage Grotesque** (display; 300–800, optical sizing) — titles,
  headings, and identity moments. The **identity register is Bricolage 300
  lowercase**: the `dunton` wordmark, the big tray count, the receipt's
  lowercase `saved`.
- **IBM Plex Sans** (body at 13–14px) — UI prose, labels, captions.
- **IBM Plex Mono** (tabular) — anything countable: counts, sizes,
  timestamps, error codes, receipt lines. `font-variant-numeric:
  tabular-nums` wherever a number appears.

Scale: `11 / 12 / 13 / 14 / 16 / 20 / 25 / 32 / 44 / 60`, ~1.2 modular.
Body floor is 13px (mono meta may drop to 12px, never below). The compact
ready state — `12 sources · House · Kitchen Flooring · Codex` — is
typography, not chrome: mono counts, interpunct joins, a signature specimen.

## Layout

- **4px base grid** with a 2px half-step for hairline optics.
- **Density axis:** `data-density` — comfortable (32px controls, 10px row
  padding) / compact (28px floor, 6px). One attribute re-tunes the panel.
- **HUD geometry (architecture-bound):** docked right sidebar ~360px ·
  floating ~380×480 · bottom drawer ~40vh. Identical controls in all three.
  Persistent chrome: project badge · engine · tray summary · current action
  + destination.
- **Targets:** ≥28px in-HUD; full keyboard operation; visible focus
  (2px `ring` outline, 2px offset) everywhere.
- **Concept-first density:** fuse one concept's metadata into one card (a
  source row carries favicon, title, origin, size, redaction, sensitivity
  as one unit). Structure from space, typography, and hairline rules —
  never box-in-box.

## Elevation & Depth

One light source, above. Cream/Paper use warm soft shadows
(`raise` / `panel` / `overlay` tiers); Ink adds a 1px inner top highlight —
lighter = closer. A subtle **panel grain** (≈4–5% noise) keeps surfaces
papery, not sterile, and the **contour ground** (level lines crossed by
faint meridians, 120×84 tile at ~7% ink) is masked over panel surfaces so
the HUD reads as drawn on survey paper.

**Vibrancy (hybrid, ratified):** the HUD shell may be glass (≈92–95% panel
tint + 16px blur) — **chrome zones only**; quotes, drafts, and diffs always
sit on opaque surfaces. Every glass treatment has a mandatory opaque
fallback.

## Shapes

**Instrument bezel** — radii nest inward: shell `14` → card `10` → control
`8` → inner `6` → pill. One deliberate exception: the **receipt tape** is
`3px` — outside the bezel scale because it is printed matter, not chrome
(perforated dashed edges, mono lines, meridian stamp watermark).

## Components

Five groups (19 components), as authored in the canvas export:

- **core/** — Button, IconButton, Chip (suggestion/context), Badge, Switch,
  Segmented, Input, Kbd, Icon (1.75-stroke Lucide subset), Illustration
  (authored monoline set).
- **chrome/** — ReadyState (dotline / chips / block), JobProgress
  (**traverse rail**: measured span solid, station rings as stages
  complete, span ahead dotted, a full-height meridian at the position),
  HUDShell (3 layouts, glass/grain).
- **tray/** — SourceRow (fused concept card), SourceTray (list / grid /
  accordion). While a job reads the tray, a **level line** scan descends
  the favicon grid (reduced-motion: hidden).
- **review/** — QuoteBlock, ClaimCard, DiffBlock, ConfirmCard, ReceiptCard
  (**receipt tape** + confetti at the save peak).
- **status/** — StatusCard (six-state family: offline, provider-500,
  403 token-revoked, 404 record-missing, 429 rate-limited, 503 outage),
  EmptyState.

Signature motifs binding them: **contour ground** on every panel surface;
the **datum rule** (chain-tick divider closing the context zone, opening on
an accent origin meridian — a plain border is never used there); the
**traverse rail** for job progress; the **receipt tape** for writes.

**Interaction states:** hover = background shift to hairline (neutral) or
+6–12% lightening (filled); press = translateY(1px); toggle-active =
accent-wash fill + accent hairline border (the signature active state);
focus = 2px ring outline, always visible.

**Motion — "the needle, with play":** signature ease
`cubic-bezier(.3,1.42,.36,1)` (quick approach, springy settle, one clear
overshoot) and `--ease-pop` `cubic-bezier(.34,1.7,.5,1)` for stamps, badges,
and confetti bursts. Durations 120 / 200 / 300 / 440 / 700 / 900ms (tap /
quick / move / morph / peak / celebrate). HUD open + layout morphs at
440ms; receipt peak 700ms; confetti 900ms. Reduced motion collapses all to
1ms and stills the progress pulse.

## Do's and Don'ts

| Do | Don't |
| --- | --- |
| Warm cream ground; light-first, dark + paper first-class | Pure `#FFF` page, pure `#000` dark, cold grays |
| Accent through typography, active states, the mark, the stamp | Top/left accent edge bars or colored stripes on cards |
| Zones own hues (ground + ink + hairline per zone) | Default blue/indigo primary, AI gradients, blur-blobs |
| Fused concept cards; space, type, and hairline rules | Box-in-box nesting, over-carding |
| Mono tabular numerals for every count and receipt | Proportional figures that jitter |
| Italic-on-source-ground vs roman-with-tags (P2) | Color-only or edge-bar source/generated marking |
| Springy needle motion + pop at the save peak, reduced-motion always | Uniform 150ms fades, motion without choreography |
| Monoline survey/cartography/archival illustration, dry wit | Stock photos, mascots, robots/sparkles, clip-art |
| Big-energy receipts: exact counts, one 🎉 allowed at the save peak | Adjectives instead of counts; apology-spam errors |
| Bricolage 300 lowercase identity register | Bolded or capitalized wordmark |

## Memorable Thing

Every surface is survey paper — contours crossed by meridians — and every
write prints as a perforated, magenta-stamped receipt: on survey sheets,
magenta overprint is the ink for **what has been added since the last
survey**, which is precisely what Dunton contributes.

## The Why

Lifted from the committed brief (product DNA):

1. **The owned moment is capture.** End of session, tabs full, findings
   unsaved — one hotkey turns a window of research into durable,
   source-linked project knowledge. Daily-usable from day one.
2. **Nothing silent.** Every source the AI reads is visible and editable
   before dispatch; every write produces a receipt with a link.
3. **Source vs generated, always distinct.** Trust is typographic: quotes
   and citations are visually separable from synthesis at a glance.
4. **The page is the protagonist.** The HUD adapts (sidebar → floating →
   drawer); it never fights the host page for width or attention.
5. **Calm failure.** No failure loses work; every error names its retry.

## Audience

**Primary persona (the founding user):** a desktop power-user with separate
browser contexts for **House** research (kitchen flooring), **Interviews**
prep (Acme), and **Product work** (SDK evaluations); lives in a structured
notes hub; captures 5+ times a week. Per-context awareness is the killer
feature. *"Ten tabs of flooring research and I'm about to archive the
window — that's the moment I lose everything."*

**Anti-personas:** anyone wanting an autonomous browsing agent, a chat tab,
or a tab manager.

**Demo content is always the three contexts** — House (kitchen flooring),
Interviews (Acme prep), Product work (SDK evaluation); long-name stress
test: "Acme interview prep — infra questions round 2". Never lorem.

## Voice

**Big-energy instrument** (founder-ratified amendment of the brief's quiet
working assumption): counts stay exact, energy is allowed at the peak.

| We say | We don't say |
| --- | --- |
| `12 sources · saved to Kitchen Flooring` | "Great sweep!" |
| `Notion write failed. Draft kept. Retry.` | "Oops! Something went wrong. We're so sorry!" |
| `2 sources excluded: login pages` | "Dunton protected you from risky pages" |
| `These sources look like Interviews / Acme prep — switch?` | Auto-switching, or "Dunton thinks…" |
| `Sweep window` / `Retry write` / `Keep editing` | Bare "Cancel" against a save |

Rules: sentence case everywhere; periods in prose, none in labels/receipts;
interpuncts (`·`) join receipt segments; mono for anything countable;
errors are fact + kept-work + next action — apologize never, blame never;
exclusions name their reason; no "AI-powered", no anthropomorphizing.
**Ratified energy budget:** interjections and a single 🎉 are allowed at
the save peak only (with the confetti receipt); everywhere else the
instrument register holds. English only.

## Behavioral Seeds

1. The hotkey is the front door — the HUD opens armed, reading the
   remembered context: `12 sources · House · Kitchen Flooring · Codex`.
2. The AI suggests, the user applies: suggestion chips state an observation
   + a question; nothing auto-switches.
3. Every source is consented in the tray before dispatch; exclusions name
   their reason.
4. Job progress is a traverse: measured span solid, stations ring as stages
   complete, the current position carries a meridian.
5. Generated content always lands as a diff with specific confirmation;
   exact source appends may auto-save but always print a receipt.
6. The save peak is the one celebration in the product: receipt tape prints,
   the d-stamp pops, confetti bursts (reduced-motion: a still stamp).
7. Failure keeps work: the tray, request, and draft survive every crash;
   every error names its retry verb.
8. Delete / move / share / publish verbs are never offered, anywhere.
9. Long jobs stay legible: the level-line scan shows *what* is being read,
   not an indeterminate spinner.
10. Identity moments (first-run, setup completion, receipt peak, wordmark)
    get hero scale (≥80px) even inside a 360px column.

## Visual Seeds

1. **Contour ground** — every panel surface carries the survey-paper tile
   (level lines crossed by faint meridians) at ~7% ink.
2. **Datum rule** — the chain-tick divider with an accent origin meridian
   closes the context zone; a plain border is never used there.
3. **Zone washes** — each fixed zone sits on its hue's ground with its
   hue's ink; hue = orientation.
4. **Receipt tape** — perforated dashed edges, 3px radius, mono lines,
   lowercase `saved` in the identity register, meridian stamp watermark.
5. **The d logomark** — an ink meridian stem with the contour bowl swinging
   through teal, sunflower, coral, and violet; single-accent below 20px;
   the mark is literally the wordmark's first letter.
6. **Monoline illustration** at 1.75 stroke — theodolite, benchmark stone,
   card catalog, compass rose, and the status six — same line weight as the
   icon set, so both read as one register.
7. **Panel grain** — 4–5% noise keeps surfaces papery.
8. **Glass, hybrid** — chrome zones may frost over the host page; content
   surfaces never do.
9. **Quote grounds** — source material sits on the warm source wash with a
   hanging display quote glyph and mono `[S#]`.
10. **No gradients** except the level line's scan fade; illustration
    carries all emotion, photography never appears.

## Interaction Grammar Seeds

1. **Hotkey-born:** every flow completable without a mouse; Enter arms the
   default verb, single letters (S/R) drive sweep/replay in prototypes.
2. **Toggle-active is the signature state:** accent-wash fill + accent
   hairline — never a filled accent block for persistent states.
3. **Press = translateY(1px)** — physical, instrument-like.
4. **Layout morphs are choreographed** (440ms needle ease) between
   sidebar / floating / drawer; state never resets across morphs.
5. **Pickers appear only on deviation** from the remembered context
   (zero-picker happy path).
6. **Confirmation is specific:** the confirm verb names the destination
   (`Save to Kitchen Flooring`), never generic "OK".
7. **Live regions announce** job completion and receipt printing for
   VoiceOver; focus returns to the receipt's primary link.
8. **Density is a switch, not a redesign:** `data-density` re-tunes
   controls, rows, and padding in place.

## Mood References

- **Like** a macOS-native instrument panel: Arc's own panels, a
  well-designed audio interface, a flight-deck readout — dense, calm,
  trustworthy at a glance.
- **Like** archival and navigational instruments: card catalogs, sextants,
  signal meters, survey benchmarks — tools for people who keep records.
- **Like** survey sheets themselves: contour lines, meridian grids, magenta
  revision overprint.
- **Explicitly NOT like** a chat product (no transcript-shaped UI), a web
  marketing site, an AI-gradient SaaS dashboard, or a gamified
  productivity app — the confetti receipt is one peak, not a streak system.

## Risks

- **Five brights need discipline.** The palette's charm dies if zones leak
  their hues into each other's regions; the zone map is a hard rule, not a
  suggestion. Cost: contributor vigilance. Benefit: an ownable, legible
  orientation system with no labels.
- **Big-energy vs instrument credibility.** The 🎉/confetti amendment
  contradicts the original quiet register; scoped strictly to the save
  peak. If it leaks into errors or chrome, the trust register collapses.
- **Glass over busy host pages** can hurt legibility; the opaque fallback
  is mandatory and content surfaces are always opaque.
- **Too-distinct ceiling:** the survey identity is unusual for a browser
  tool; mitigated by conventional interaction grammar underneath.
- **Font substitutes:** the export serves Google-hosted fonts; production
  self-hosts via `@fontsource` and should outline the wordmark lockup.
- **C2–C9 winners are unpicked** (draft-review IA, picker mechanics, tray
  representation, confirmation ergonomics, onboarding depth, ambient-signal
  placement, approval visibility) — the catalog materializes every option;
  the founder picks by comparing prototypes.

## Base System Inheritance

Dunton is a **net-new** design system, not an override of a shared base. It
lives in `packages/design-systems/src/dunton/` and honors the workspace
floors — the 4px spacing grid, reduced-motion variants everywhere, the WCAG
2.1 AA floor, one cohesive radius language — while committing its own skin
(the five-bright survey palette, zone-owned hues, Bricolage + IBM Plex, the
needle/pop motion pair, the receipt-tape signature).

`:root` defaults to **Cream (light)** — the founder-ratified hero — keeping
the `atelier`/`workbench` `:root`=light convention. **Paper (warm sepia)**
is a third, signature theme that is *not* one of the three standard
`@arki/ui/theme` modes (`system` resolves only to light/dark), so it is an
explicit user choice; `palette-labels.ts` maps only Cream / Auto / Ink.
This mirrors the EverSeek/Candlelight precedent.

**Not registered in `registry.ts`** (deliberate): the extension surface does
not consume the workspace theme-picker registry today; `forkworks`/`gallery`
set the unregistered-system precedent. Register when a web surface adopts
the system.

**App-wiring follow-up (out of Phase 4 scope).** The extension
(`apps/dunton/apps/extension/`) currently ships its own styles; adopting the
package means importing
`@arki/design-systems/dunton/{fonts.css,tokens.css,theme-bridge.css}` and
mapping `[data-theme]` / class themes plus `data-density`.

### Round-Trip Log — 2026-08-13

| Entry | Detail | Source |
| --- | --- | --- |
| Synthesis (Fresh) | Initial `DESIGN.md` synthesized from the Claude Design "Handoff to Claude Code" export placed at `docs/design-system/`. Visual sections transcribed from `tokens/*.css` + `readme.md`; persuasive layer lifted from `docs/design-system/project-context.md` (the brief) amended by the export's founder-ratified resolutions. | `docs/design-system/tokens/`, `readme.md`, `SKILL.md` |
| Primary theme (ratified change) | Brief §9.4 committed **dark-primary**; the founder ratified **light-first warm cream** in the canvas (`:root` = Cream in the compiled tokens; dark + paper first-class). | export `readme.md` header, `tokens/colors.css` |
| Voice (ratified change) | Brief §6 quiet register was a working assumption (Q1 invited an adjusted register). Founder ratified **big-energy instrument**: interjections + a single 🎉 allowed at the save peak, confetti receipt — superseding the brief's "no celebration" rows for that one moment. | export `SKILL.md`, `readme.md` header, `tokens/motion.css` (`--ease-pop`, `--t-celebrate`) |
| Export-internal staleness | `readme.md` retains earlier-iteration sections ("dark primary", quiet voice with emoji/confetti bans, and the graticule/waterline/radar-sweep motif set) alongside the ratified state. Resolved toward `SKILL.md` + compiled tokens: light-first, big-energy, and the **loosened contour/datum/traverse/level-line** motif set. | export `SKILL.md` vs `readme.md` §§ CONTENT/VISUAL FOUNDATIONS |
| `primary` mapping | The bright chart magenta `#E4599B` fails AA under cream ink; the export's CTA pattern pairs the **deep cut `#B23374`** with cream `#FFF9EF` (5.54:1). `primary` therefore maps to the deep cut; the bright stays `accent`. | export `tokens/colors.css` (`--btn-accent-fill`, `--magenta-deep`) |
| Border tokens | The export's hairlines are alpha inks (`rgba(51,41,31,.1/.2)`); carried as `#33291F1A` / `#33291F33` rather than flattened composites. | export `tokens/colors.css` (`--hair`, `--hair-strong`) |
| Fonts | Export serves Google-hosted substitutes; package self-hosts via `@fontsource-variable/bricolage-grotesque` + `@fontsource-variable/ibm-plex-sans` (added to the workspace catalog) and `@fontsource/ibm-plex-mono` (no variable build upstream). | export `tokens/fonts.css` + workspace catalog |
| Naming | The Claude Design project namespace is still `HudsonDesignSystem_109aa6` (pre-rename wedge name); renaming the project is owner-only. Registry recorded in `docs/design-system/claude-design.json`. | export `readme.md` Caveats |
| Open picks | C2–C9 variation winners are **not yet picked**; the front matter commits only primitives shared by all options. | export `readme.md` (HUD templates) |

## References

- Platform corpus: [`docs/DUNTON.md`](docs/DUNTON.md) (product semantics win
  over the wedge-era brief)
- Wedge-era product spec (design-time DNA):
  [`docs/archive/research-copilot/product-spec.md`](docs/archive/research-copilot/product-spec.md)
- Brand brief (the binding product DNA for this identity):
  [`docs/design-system/project-context.md`](docs/design-system/project-context.md)
- Claude Design export ("Handoff to Claude Code" form):
  [`docs/design-system/`](docs/design-system/) — `readme.md`, `tokens/`,
  `guidelines/`, `components/`, `templates/`, `assets/`
- Claude Design project registry:
  [`docs/design-system/claude-design.json`](docs/design-system/claude-design.json)
- Conversion provenance:
  [`docs/design-system/conversion-log.md`](docs/design-system/conversion-log.md)
- Package: `packages/design-systems/src/dunton/`
