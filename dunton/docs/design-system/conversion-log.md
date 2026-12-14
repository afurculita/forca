# Conversion log — dunton

> Historical import record. It explains the 2026-08-13 Claude Design export;
> it does not define current product scope or current voice. For current rules,
> use [`readme.md`](readme.md) and [`project-context.md`](project-context.md).

**Date:** 2026-08-13
**Source:** `apps/dunton/docs/design-system/` (the Claude Design "Handoff to
Claude Code" export was placed directly in this folder, not in
`.claude-design-export/` — it doubles as the canonical design-record in the
docs corpus). Primary artifacts: `tokens/*.css`, `readme.md`, `SKILL.md`.
**Export format:** Handoff to Claude Code (structured tokens + components +
templates + assets)
**Claude Design project:** see [`claude-design.json`](claude-design.json)
(project `109aa67e-8469-4018-8151-096d308e4735`, compiled namespace still
`HudsonDesignSystem_109aa6` — pre-rename wedge name; owner-only to fix).

## Mapping decisions

Canonical values below are the Cream (light) theme; Ink (dark) and Paper
(sepia) columns show the same slot's themed value. Claude Design's names are
its own (`--surface-*`, `--text-*`, `--btn-*`, `--zone-*`); ours follow the
workspace shadcn-compatible contract.

| Our token | Claude-Design source | Cream | Ink | Paper | Notes |
| --- | --- | --- | --- | --- | --- |
| `background` | `--surface-page` | `#FFF7EC` | `#141311` | `#E8DFCC` | direct |
| `card` | `--surface-panel` | `#FFFDF6` | `#1B1A17` | `#F2EADA` | the HUD panel is the elevated surface |
| `secondary` | `--surface-raised` | `#FDF3E0` | `#22211D` | `#EBE2CF` | fused cards, rows |
| `muted` | `--surface-sunken` | `#F7EAD3` | `#0F0E0D` | `#DFD5BF` | wells, code, tray footer |
| `popover` | `--surface-overlay` | `#FFFFFF` | `#2A2823` | `#F8F2E5` | direct |
| `foreground` | `--text-1` | `#33291F` | `#EDEBE3` | `#322A1E` | direct |
| `muted-foreground` | `--text-2` | `#6B5B49` | `#A9A499` | `#5F5340` | direct |
| `--dn-text-subtle` | `--text-3` | `#75644F` | `#959084` | `#635740` | direct |
| `primary` | `--btn-accent-fill` (= `--magenta-deep`) | `#B23374` | `#B23374` | `#9E2B64` | see "primary mapping" below |
| `primary-foreground` | `--btn-accent-ink` | `#FFF9EF` | `#FFF9EF` | `#FFF9EF` | 5.54:1 on primary |
| `accent` (shadcn hover slot) | `--zone-chrome-ground` | `#FCE4EF` | `#2E1522` | `#F0DAE4` | the magenta wash; true accent lives in `--dn-accent` |
| `accent-foreground` | `--zone-chrome-ink` | `#A62E6B` | `#ED74AE` | `#9E2B64` | direct |
| `--dn-accent` | `--accent` (= `--pal-magenta`) | `#E4599B` | `#E4599B` | `#D14E8C` | the chart magenta |
| `--dn-accent-text` | `--accent-text` | `#B23374` | `#ED74AE` | `#9E2B64` | AA text/link magenta |
| `--dn-accent-dim` / `--dn-accent-hair` | `--accent-dim` / `--accent-hair` | α .14 / .38 | α .15 / .34 | α .12 / .32 | alpha washes, verbatim |
| `destructive` | `--signal-error` | `#B23E33` | `#FF8A75` | `#A63D2E` | dark uses ink-on-bright fill |
| `success` | `--signal-ok` | `#2E7D4A` | `#82C795` | `#37703F` | direct |
| `warning` | `--signal-warn` | `#8A6116` | `#FFC945` | `#7D5A11` | direct |
| `--dn-signal-delta` | `--signal-delta` | `#177A68` | `#3ECFB2` | `#146E5E` | conflict/delta signal |
| `border` / `input` | `--hair` | `#33291F` α .1 | `#EDEBE3` α .09 | `#322A1E` α .12 | alpha hairlines carried verbatim |
| `border-strong` | `--hair-strong` | α .2 | α .17 | α .22 | |
| `ring` | `--focus-ring` | `#B23374` | `#ED74AE` | `#9E2B64` | direct |
| `chart-1…5` | `--pal-magenta/-teal/-sun/-coral/-violet` | the five brights | same | chart-1 = `#D14E8C` | zone fills double as the categorical palette |
| `--dn-zone-*` (fill/ground/ink/hair ×5) | `--zone-*` | verbatim | verbatim | verbatim | chrome/tray/review/receipt/status |
| `--dn-status-cta` | `--btn-status-fill` | `#6D46DC` | `#744FE4` | `#5F41C4` | violet CTA in status family |
| `--dn-surface-source` | `--surface-source` | `#FFF4D6` | `#211D18` | `#EDE1C6` | P2 quoted-source ground |
| `--dn-contour-ink` | `--contour-ink` | α .07 | α .055 | α .08 | survey-paper panel ground |
| `--dn-glass-*` / `--dn-grain` | `--glass-*` / `--grain-alpha` | verbatim | verbatim | verbatim | glass = chrome zones only |
| `--dn-ill-line` | `--ill-line` | `#4A3B2C` | bone-3 | `#5C4E39` | monoline illustration stroke |
| `--radius` + `--dn-r-*` | `--r-shell/card/control/inner/pill` + receipt 3px | 14/10/8/6/999 + tape 3 | same | same | instrument bezel; tape deliberately off-scale |
| `--shadow-sm/md/lg` | `--shadow-raise/panel/overlay` | verbatim | verbatim (inner top highlight) | inherits Cream | one light source above |
| `--ease-needle/pop/exit`, durations | `--ease-*`, `--t-*` | verbatim | — | — | 120/200/300/440/700/900ms; reduced-motion → 1ms |
| `--dn-control-h`, `--dn-panel-pad`, HUD geometry | spacing.css | verbatim | — | — | density axis `data-density` |
| typography scale | typography.css | 11–60px, ~1.2 modular | — | — | Bricolage + Plex Sans + Plex Mono, tnum |

## DESIGN.md round-trip changes

Fresh mode — no prior DESIGN.md existed; the table below records ratified
divergences from the *brief* (`project-context.md`), mirrored in DESIGN.md ›
Round-Trip Log.

| Item | Brief said | Ratified in canvas | Evidence |
| --- | --- | --- | --- |
| Primary theme | Dark-primary (§9.4) | **Light-first warm cream**; dark + paper first-class | export `:root` = Cream; readme header "ratified by the founder" |
| Voice | Quiet/instrument (working assumption, Q1 open) | Historical canvas choice: high-energy completion; current rule is warm, concise, factual, with at most one restrained visual flourish | current `readme.md` and `SKILL.md` |
| Third theme (Q3) | Proposed, founder to decide | **Paper ships first-class** | `[data-theme="paper"]` full token set |
| Accent (Q2) | Open | **Chart magenta** (survey revision-ink story) | readme, tokens |
| Vibrancy (Q4) | Open | **Hybrid**: glass chrome zones only, opaque content, mandatory fallback | readme VISUAL FOUNDATIONS |

## Gaps surfaced + resolved

- **Font binaries** — export serves Google-hosted substitutes. Resolved:
  self-hosted via `@fontsource-variable/bricolage-grotesque` +
  `@fontsource-variable/ibm-plex-sans` (both added to the workspace catalog
  at `^5.3.0`) and `@fontsource/ibm-plex-mono` 400/500/600 (no variable
  build upstream). Wordmark lockup should be outlined for production.
- **C2–C9 winners** — not picked by the founder yet; the catalog
  (`templates/hud-catalog/`) materializes every option. DESIGN.md front
  matter commits only primitives shared by all options.

## Contradictions surfaced + resolved

- **Export-internal staleness** — the imported README once carried two motif
  generations and conflicting theme/voice rules. Resolved on 2026-08-20:
  `readme.md`, `project-context.md`, and `SKILL.md` now state one current rule;
  the original brief and canvas workflow are archived under
  `docs/archive/design-system/`.
- **Celebration conflict** — resolved on 2026-08-20: operational copy,
  consent, errors, and recovery use no emoji or forced cheer. Earned
  completion may use one restrained visual flourish, with reduced-motion and
  no loss of factual receipt content.

## Tokens emitted by Claude Design but not used

- `--magenta-fill` / `--magenta-text` / `--magenta-ink` (light block) —
  indirection aliases of the accent family; our contract reaches them via
  `--dn-accent*` / `primary`.
- `--ink-0…5` / `--bone-0…5` base ramps — kept as indirection in the export;
  our tokens commit the resolved per-slot values instead (the ramps remain
  documented here and in the export).
- `--on-chrome/-tray/-review/-receipt/-status` (ink-on-bright-fill colors) —
  needed only when text sits on a raw bright fill; the package uses ground +
  ink pairs. Add back per-component if a bright-filled chip variant lands.
- `--zone-chrome` fill in dark/paper — value identical to `--dn-accent`
  (alias).
- `--lh-read` (1.62) — a long-form reading line-height; the HUD has no
  long-form surface today.

## Linter notes (conscious choices)

- `bunx @google/design.md lint apps/dunton/DESIGN.md` → **0 errors**,
  1 warning: `toggle-active` pairs `accent-text` (#B23374) with the 14%
  alpha `accent-wash` (#E4599B24). The linter composites the wash against
  nothing; over the real panel ground the effective pair is ≈5.2:1 (AA).
  Kept — the wash-over-panel is the signature active state.
