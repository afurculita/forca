# Dunton — "The survey"

A five-bright instrument identity for a project-native browser: warm cream
ground, chart-magenta accent, five zones that own hues, Bricolage Grotesque +
IBM Plex, springy needle motion, and a receipt for every write. Authored in
the Anthropic Claude Design canvas from Dunton's committed product DNA and
synthesized via `/designing-with-claude` (Fresh mode).

- **Source of truth:** [`apps/dunton/DESIGN.md`](../../../../apps/dunton/DESIGN.md)
- **Brief:** [`apps/dunton/docs/design-system/project-context.md`](../../../../apps/dunton/docs/design-system/project-context.md)
- **Canvas export + provenance:** [`apps/dunton/docs/design-system/`](../../../../apps/dunton/docs/design-system/) (`conversion-log.md`, `claude-design.json`)

## Binding principles

1. **Warm cream, never white** — light-first (founder-ratified); dark ("Ink")
   is warm desaturated inks, never `#000`; "Paper" is a deeper sepia reading
   theme. All three first-class, all WCAG 2.1 AA.
2. **Magenta is the revision ink** — on survey sheets, magenta overprint marks
   what was added since the last survey. It carries the primary action,
   counts, citations, active states, the stamp — **never edge bars**.
3. **Zones own hues** — chrome magenta · tray teal · review sunflower ·
   receipt coral · status violet. Orientation by color family, not labels.
4. **Counts are mono, always tabular** — the ready state
   (`12 sources · House · Kitchen Flooring · Codex`) is typography, not chrome.

## Type — the instrument pairing

| Role | Family | Notes |
| --- | --- | --- |
| Display + identity | **Bricolage Grotesque** | 300–800 variable, optical sizing; identity register = 300 lowercase (wordmark, big count, `saved`) |
| UI / body | **IBM Plex Sans** | 13–14px register |
| Counts / receipts | **IBM Plex Mono** | Static 400/500/600 (no variable build upstream); tabular numerals |
| Heading roster alternates | Space Grotesk · Geist · Plex | User-swappable display face; never Instrument Sans/Serif |

## Three first-class themes (all WCAG 2.1 AA)

| Mode (selector) | Name | Surface | Foreground | Primary (CTA) | Accent (bright) |
| --- | --- | --- | --- | --- | --- |
| `:root` / `.light` | **Cream** (hero) | `#FFF7EC` | `#33291F` | `#B23374` | `#E4599B` |
| `.dark` / `[data-theme='dark']` | **Ink** | `#141311` | `#EDEBE3` | `#B23374` | `#E4599B` |
| `.paper` / `[data-theme='paper']` | **Paper** | `#E8DFCC` | `#322A1E` | `#9E2B64` | `#D14E8C` |

`@arki/ui/theme` resolves `system` to light/dark only — **Paper is an explicit
user choice** at the app layer (the HUD's Tweaks panel), not one of the three
standard modes (hence `palette-labels.ts` maps only Cream / Auto / Ink).

## Files

| File | What it is |
| --- | --- |
| `tokens.css` | The three themes — colors, zones, radii (instrument bezel + 3px receipt tape), warm shadows (dark: inner top highlight), glass (chrome zones only), grain, needle/pop motion, HUD geometry, density axis. |
| `theme-bridge.css` | Tailwind v4 `@theme inline` map, incl. `zone-*`, `dn-*`, `status-cta`, sidebar tokens, `--ease-needle`/`--ease-pop`. |
| `fonts.css` / `fonts.ts` | Bricolage Grotesque + IBM Plex via `@fontsource`; CSS-variable refs (`sans` / `mono` / `display`). |
| `typography.ts` | Heading-font roster (Bricolage default; no Instrument). |
| `palette-labels.ts` | The three `@arki/ui/theme` mode labels. |

## Signature moves

- **Contour ground** — every panel surface reads as survey paper (level lines
  crossed by faint meridians, ~7% ink) + 4–5% grain.
- **Datum rule** — the chain-tick divider closing the context zone, opening on
  an accent origin meridian; never a plain border there.
- **Traverse rail** — job progress as a survey traverse: measured span solid,
  station rings as stages complete, meridian at the current position.
- **Receipt tape** — writes print as perforated instrument tape (3px radius —
  printed matter, outside the bezel scale), mono lines, lowercase `saved`,
  meridian stamp; confetti pops once at the save peak (`--ease-pop`,
  reduced-motion: still stamp).
- **Toggle-active** — accent-wash fill + accent hairline, the signature
  persistent state; press is `translateY(1px)`.
