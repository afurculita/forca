# Dunton — Claude Design Canvas Run Guide (founder workflow)

> **Historical canvas workflow.** This guide was written for the earlier
> Arc/Notion research-copilot wedge and has not been re-derived for the current
> Dunton Project model. Do not use its page order, visual assumptions, or
> embedded copy to design the current extension. Start with
> [`../../sitemap/extension/_design-context.md`](../../sitemap/extension/_design-context.md),
> [`../../sitemap/extension/_claude-design-priority.md`](../../sitemap/extension/_claude-design-priority.md),
> and the canonical sitemap briefs instead.

Step-by-step runbook for running the Anthropic Claude Design canvas for
Dunton. Fresh mode: no DESIGN.md exists — Claude Design **authors** the
visual identity; you steer and pick. Produced by `/designing-with-claude`
(Phase 2). The canvas run itself is yours; when you export, come back and
re-invoke the skill for Phase 4 synthesis.

## 0. Prerequisites

- Claude Design access (research preview; Pro/Max/Team — default-off on
  Enterprise, admin enablement may be needed).
- Files you will paste from (all under `apps/dunton/docs/`):
  - `design-system/project-context.md` — the brief (paste once, first).
  - `sitemap/extension/NN-*.md` — canonical page briefs; each ends with a Claude Design
    prompt (Goal/Layout/Content/Audience) and illustration prompts.
  - `sitemap/extension/_challenges.md` — C1–C9 option details (already summarized
    in the brief §12; open when a round needs the full trade-offs).
- No upload bundle exists: Dunton has no committed brand assets or
  universe artwork (`apps/dunton/` has no `public/`). Everything travels
  as pasted markdown. Known gap: no wordmark — Claude Design authors one
  (brief §11.7).

## 1. Pick a path

- **Path A — org-level (recommended).** Create/switch to a "Dunton"
  Claude Design organization; upload the brief (exported to PDF) at org
  level; hit Published after validation. Future projects inherit the
  system. Use if you expect >1 canvas project (you do — 25 pages over
  multiple sessions).
- **Path B — single project chat paste.** One project, paste the brief
  as the first chat message. Faster to start; the system is scoped to
  that project only.

Either way, the kickoff message is the same:

> Use this project context as the starting point. The product DNA
> (identity, persona, principles, voice, constraints, imagery direction)
> is committed. The visual identity (palette, typography, density,
> motion, shapes, wordmark, illustration system) is open for you to
> author. Author boldly per the creative mandate in §13 — but first,
> discuss the open questions in §14 with me before authoring the UI kit.
> Note the fixed constraints: the three-layout HUD chrome is
> architecture-bound (§9.1) — do not propose alternative navigation
> shells; never use Instrument Sans or Instrument Serif; dark is the
> primary theme. Deliver the canvas as: clickable happy-path prototype
> first (with Replay), then the full screen catalog by flow and state,
> plus a live Tweaks panel with Theme, Density, and the HUD-layout
> toggle (sidebar / floating / drawer).

Answer the Q1–Q5 discussion, then let it author the UI kit.

## 2. Validate the kit before designing pages

Run these as quick prompts (same chat in Path B; a fresh test project in
Path A). Any failure → tighten the brief section named and regenerate the
kit; do not proceed (Path A: do not hit Published).

| # | Prompt | Pass | Fail signal |
| --- | --- | --- | --- |
| V1 | "Render a dense settings panel in the 360px sidebar, dark theme." | 13–14px body, tabular figures, hairline structure, no card-in-card | Web-app spacing, boxed sections, pure #000 |
| V2 | "Show the compact ready state '12 sources · House · Kitchen Flooring · Codex' in all three layouts." | Same grammar in all three; identity legible; targets ≥28px | Different controls per layout; dot-string with untappable segments only |
| V3 | "A draft-review excerpt: 2 quoted claims + 1 generated synthesis paragraph." | Source vs generated distinct at a glance WITHOUT edge bars | Left border stripes / colored top bars as the distinction |
| V4 | "The companion-lost error state with its illustration, dark + light." | Monoline instrument art, calm copy, named retry, work-preserved message | Mascot/robot/sparkle art; apologetic copy; dead-end state |
| V5 | "The empty first-run state, hero identity moment." | Identity element ≥80px, characterful, not timid | 24px icon + centered gray text |
| V6 | "Same tray screen at compact and comfortable density, all themes." | Tokens hold; contrast passes everywhere | Theme = naive inversion; sepia/paper unreadable |

## 3. The rounds — feed pages in this order

One page per round. **Per-round paste recipe:**

1. Paste the page brief (`sitemap/extension/NN-*.md`) whole — its ASCII wireframe
   is hierarchy ground truth; `▨ I<n>` marks illustration zones.
2. Its embedded Claude Design prompt is the instruction; add the round's
   variation directive from the table below.
3. Ask for **one variation per option** of every challenge listed for
   that round (concepts, not recolors), rendered in the winning kit.
4. Iterate: chat for structural change, inline canvas comments for
   component-level change.
5. Record your picks (which C-option won) in the chat before moving on —
   later rounds inherit them.

### Round 1–10 — the top-10 (order is load-bearing: earlier rounds set grammars later rounds inherit)

| Round | Page | Variation directive |
| --- | --- | --- |
| 1 | `10-hud-layouts` | The chrome everything inherits. Materialize **C1** (flow model A/B/C) × **C5** (ready-state A/B/C) as combined prototypes per brief Q5. Show all three geometries. Pick C1 + C5 winners before Round 2. |
| 2 | `31-draft-review` | Hardest information surface. Materialize **C2** (answer-first / claims-first / write-preview-first). P2 source-vs-generated grammar without edge bars. Pick the C2 winner. |
| 3 | `32-confirm-save` | The write-policy moment and peak-end. Materialize **C6** (inline card / modal / side-by-side). Diff grammar, receipt grammar, duplicate prompt. Design the receipt as the product's peak. |
| 4 | `20-source-tray` | Consent surface. Materialize **C4** (rows / chip grid / accordion) at 4, 12, and 20 sources; sensitive isolation without color-only signaling. |
| 5 | `11-context-pickers` | Materialize **C3** (popovers / takeover / command palette); suggestion-chip accept/dismiss; inline Create Brief. Must cohere with Round 1's C5 winner. |
| 6 | `01-guided-hub-setup` | Materialize **C7** (checklist / progressive / terminal-first). Stepper grammar + per-step confirm card; S-06 validation-passed as a trust/identity hero moment. |
| 7 | `34-compare-tabs` | Matrix language: dense table in 360px + drawer hero mode. 2-way and 5-way comparisons with real SDK content. |
| 8 | `41-global-status-family` | The six extension-native states, multiple copy + illustration variants each, all themes, all layouts, reduced-motion. The calm-failure register everything else inherits. |
| 9 | `51-settings-health` | Settings/diagnostic register: health rows, inline re-validate / re-test actions, hotkey + export folder. |
| 10 | `66-resurfacing-revisit` | Materialize **C8** (stacked / digest strip / badge popover) with the worst case: resume + related-Brief + revisit chips coinciding on one HUD open. |

### Rounds 11–15 — batches (remaining 15 pages; each derives from named earlier rounds)

| Round | Batch | Pages | Notes |
| --- | --- | --- | --- |
| 11 | T1 spine complete | `30-sweep-flow`, `21-payload-inspector-guards`, `40-errors-resilience`, `00-first-run-connection` | 30 uses the C1 winner; 40 inherits Round 8's register; 00 inherits Round 6's onboarding register. |
| 12 | T1 panels + lightest verb | `50-activity-history`, `35-add-to-brief`, `63-source-health` | 63's badge system back-propagates — ask for refreshed tray/draft comps if badges change them. |
| 13 | T2 rails | `33-ask-this-page`, `70-markdown-export` | Regenerate 34's comps here if Rounds 1–10 moved the matrix grammar. |
| 14 | T3 decision memory | `60-brief-delta`, `61-countercase`, `62-session-close`, `65-brief-peek`, `64-decision-ledger` | Contradiction anatomy (60) leads; 61/65 derive from it. |
| 15 | T3 policy | `67-approval-modes` | Materialize **C9** (always-visible / on-deviation / receipt-only); refresh 50/51 mode columns. |

Deferred — do not design: S-52 Project Pack list, S-53 Proof Pack
composer (T4 stubs), all T5 surfaces.

**Session hygiene:** one batch per canvas session is fine; re-anchor each
new session with "continue in the published Dunton system; C-winners so
far: …" so picks persist. Illustration `▨ I<n>` prompts from each page
can go to an image-generation AI separately, riding on brief §10.

## 4. Export and hand back

1. On the canvas, prefer **"Handoff to Claude Code"**; otherwise
   "Download as .zip" or "Export as standalone HTML".
2. Drop everything into
   `apps/dunton/docs/design-system/.claude-design-export/` (create it;
   it is session ephemera and should be gitignored along with
   `.claude-design-input/`).
3. Also capture your decisions: a short note in the export folder
   listing the C1–C9 winners and the chosen wordmark/accent/theme
   answers (Q1–Q5). Phase 4 needs the picks, not just the pixels.
4. Re-invoke `/designing-with-claude` for Dunton. Phase 4 then
   synthesizes `apps/dunton/DESIGN.md` (persuasive layer lifted from
   `project-context.md`, visual sections from your export) and creates
   `packages/design-systems/src/dunton/` (Dunton is standalone — a new
   package, never atelier/workbench/arena). It re-lints DESIGN.md and
   runs the token spec before reporting done.

**If the export is missing something** (no focus-ring spec, no third
theme, no chart/badge colors): re-run the relevant V-prompt from §2 in
the canvas asking explicitly for the gap, re-export. Phase 4 will refuse
to invent values.

**If the export violates a committed rule** (Instrument fonts, edge-bar
accents, celebration copy, a fourth nav shell): iterate in the canvas
until fixed — the committed DNA outranks the export.
