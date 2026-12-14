# Consult brief: bloat, findability, and one unified prototype

Founder, 2026-10-27 (verbatim where quoted):

> "Do designs for the remaining browser views. At the end put together one unique prototype where I can tweak and
> get the perfect combination of all these redesigns. The best UX is the key in this whole project. We want a lot of
> features to be added, but if this feels bloated, we lose. **The bloat feeling should be a unit of measure for us.
> We need to always track this.** We also need to track **how easy and intuitive it is for the user to find, at the
> right time, the config it needs — based on context.** Re-analyze everything."

Three advisers answer this brief **blind**: Fable, Opus, Astra. Do not read `consult/fable.md`, `consult/opus.md`,
`consult/astra.md` or any `synthesis*.md`. A fresh agent merges the three afterwards.

## Where things stand (read these; paths from the repo root `~/Developer/dunton`)

- `.work/browser-redesign/REVIEW.md` — round 1: 8 everyday views × 6 variants (A–C Fable, D–F Opus), the picks,
  decided items, open decisions, keyboard clashes, kit gaps.
- `.work/browser-redesign/BRIEF.md` — round 1 rules (design rules, founder bans, hard product rules). Its paths say
  `apps/dunton/...`; the repo moved: drop that prefix.
- `.work/browser-redesign/<view>/NOTES-fable.md` and `NOTES-opus.md` — each starts with "What the current design gets
  wrong" and ends with a pick. Skim; grep for headings.
- `.work/browser-redesign/kit/` — tokens copy, `dunton.css`, `data.js` (the one sample world), `sites.js`, `proto.js`.
- Decided 2026-10-27 (see `docs/sitemap/browser/02-browser-chrome-anatomy.md` Purpose, `00-first-run-and-import.md`
  required states, `03-new-tab-project-home.md` opening note, `11-…md` "Frame per Profile or space"):
  **the frame is the person's choice** (Sidebar only · Vertical tabs · Tab strip · One row), asked during onboarding,
  overridable per Profile and per space, Tab strip until answered; **New View is the person's choice** (new tab with
  Project Home, or palette over the current page), asked at first run, new tab until answered.
- `docs/sitemap/browser/README.md` (catalog, state coverage), `_design-context.md` lines 70–168 (object language,
  authority, recovery), `_challenges.md` (grep `^## B`), `_unified-prototype.md` (the old plan for one prototype),
  `DESIGN.md` lines 287–610.
- Product context for settings: `docs/decisions/ADR-0034-browser-shape.md` (per-feature AI switches, no level
  ladders) and `docs/product/` (numbered product docs).
- Optional: render any round-1 prototype with
  `NODE_PATH=/Users/afurculita/Developer/workspace/node_modules node .work/browser-redesign/verify.cjs <out> <file.html>`
  (writes `<name>-sheet.png`, one image per file). Read-only advisers may skip this and read the HTML.

## The 39 views still to design

Shell: 00 first run and import · 01 default-browser handoff · 04 ordinary browsing quality · 05 extension
compatibility · 08 browser shape. Threads and knowledge: 06 LLM conversation tabs · 16 Project Knowledge · 18 scoped
Knowledge Domains · 19 provider Project binding. Project operations: 12 create a Profile · 13 Project activation and
spaces · 17d Run workspace and review · 17e Project health, activity, recovery · 25 export and sync destinations ·
26 Open Project Vault. Routing: 20 RoutePlan resolution · 21 route conflict prompt · 22 external link handoff ·
23 resolved-route announcement and undo · 24 saved route rules. Glance: 30 window Glance · 31 inline Glance ·
32 promotion · 33 close safeguards · 34 archive · 35 duplicates and overflow. Identity: 40 space binding manager ·
41 Profile groups and resume · 42 Profile import assistant · 43 per-Profile isolation. Runs and leases: 50 Run
Browser Context · 51 lease grant · 52 lease audit and revocation · 53 brokered browser actions. Data and lenses:
60 Project-aware history · 61 Project-aware downloads · 62 Profile Library and bookmarks (pre-charter) · 63
direct-search bangs (pre-charter) · 70 native Lens Views.

## What to deliver (one file, ≤ 450 lines, plain English, no filler)

**A. The bloat unit.** The founder wants "the bloat feeling" to be a unit of measure, tracked always. Propose:
1. A name for the unit and a one-sentence definition a non-designer understands.
2. Its measurable parts, computable **automatically and deterministically from a running prototype's DOM** (for
   example: share of the window taken by browser UI at rest, visible controls, words on screen, choices offered at
   once, simultaneous accent colours, text under 12 px, nested boxes, always-on indicators). Give each part its
   formula, its weight, and why it tracks the *feeling* rather than just counts.
3. Budgets per surface type (frame at rest, page, overlay/palette, dialog, panel) with green / amber / red bands,
   and a calibration: what a calm Chrome or Safari window at rest would score.
4. The felt part: a short reviewer protocol (1–5 scale with anchored descriptions) so Fable/Astra ratings are
   comparable across rounds, and how measured and felt scores combine.
5. How it is tracked over time: ledger format, when it is recorded (every UI change), what blocks a merge.

**B. Finding the right setting at the right time ("context findability").** Propose:
1. A settings-in-context inventory format: setting → the moments it is needed (view + state + what the person is
   trying to do) → where it appears in that moment → steps to reach it → its fallback location.
2. Measurable parts (steps from the moment of need, whether it is offered in place, label in the person's words,
   discoverable without prior knowledge, reversible) with targets, and how a script verifies a declared path in a
   prototype (selectors, clicks, keys).
3. The reviewer check that pairs with it.
4. A first inventory of the 15 most important settings in this product (frame, New View, per-space and per-Profile
   overrides, AI switches, content blocking, route rules, restore on launch, lease defaults, …), each with its
   moment of need and where it should live.

**C. The unified prototype.** One page where the founder flips choices and finds the perfect combination of all
redesigns (48 round-1 variants plus 3 variants for each of the 39 new views). Propose:
1. Architecture with no build step (static HTML/JS, file:// friendly): the frame module (four frames + overrides +
   New View behaviour), the view-module contract (an exact JS API: id, title, group, variants, states, mount/unmount,
   where it renders — page, overlay, panel, chrome band, dialog — the settings it exposes, and its metric hooks),
   routing between views, scenario tours that walk real tasks across views.
2. The tweak panel: global axes (frame, New View, theme Cream/Ink/Paper, density, greyscale, window width),
   per-view variant + state, presets ("Recommended", "Calmest", "Most familiar"), a shareable URL for a combination.
   **The tweak panel itself must not feel bloated**: say how.
3. A live meter for the current combination: bloat unit and findability, per view and overall.
4. File layout and a parallel-build plan where Fable, Opus and Astra each build one variant per view in the same
   clusters without file collisions, and how the 48 round-1 variants are ported (their own authors port them).

**D. Re-analysis of round 1.** Apply A and B to the 8 picks in `REVIEW.md`. Which picks are bloated, where, and by
how much; which settings in them are unfindable at the moment of need; what you would change or which other variant
should win.

**E. The 39 views.** Group them into build clusters; for each cluster name the three UX questions that matter most
and the biggest bloat risk.

## Bars

- **Slight confusion = refused.** If a first-time person would hesitate, it fails.
- Personas: a newcomer coming from Chrome; an Arc power user; a 65-year-old on a 13-inch laptop; a keyboard-only
  and screen-reader user.
- Jakob's Law first: this is a browser. Plain English in the product; object names exactly (Profile, Project,
  space, View, Thread, Run, Glance). Founder bans: no pulsing-dot pills, gradient text, sunset or default-blue
  palettes, blurred blobs, accent stripes on card edges, box-in-box, lorem.
- Be concrete: numbers, formulas, selectors, file names. No generic UX advice.
