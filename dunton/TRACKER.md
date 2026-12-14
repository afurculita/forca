# Dunton tracker

The one place to see what is happening on Dunton.
Read it at the start of a session. Update it before you stop.

How to use it:

- One line per item: **what**, its state, and a link to the doc that holds the detail.
- Move a line when its state changes. Delete lines from Done after a week.
- The detail lives in the linked doc, never here. Delivery order lives in
  [docs/features/README.md](docs/features/README.md); this file only says what is moving.

Last updated: 2026-10-31.

## Waiting on you

- **Password managers: D-1 seam, D-3 built-in store on (local, default provider), D-6 agents off,
  D-4 sign later — decided 10-28.** Open: D-2/5/7/8. First proof = KeePassXC fill on a pinned Helium build, which needs a fresh Helium
  build first. → [findings](docs/research/06-password-managers/findings.md) § 7

- **Competitor tracker: 5 setup steps, then 222 gaps to decide.** (1) Anthropic key in the keychain
  (`security add-generic-password -s dunton-competitors-anthropic -a "$USER" -w <key>`); (2) Safari →
  Develop → Allow Remote Automation; (3) install Opera Neon, Fellou, Genspark, Firefox, BrowserOS;
  (4) `npm run competitors -- login <id>` with test accounts for AI probes; (5) Accessibility for
  `/opt/homebrew/bin/node` (weekly job, Mondays 09:30). Dunton statuses are agent proposals.
  → [competitors/PARITY.md](competitors/PARITY.md), [README](competitors/README.md)
- **Browser redesign: done, waiting on two reviews.** All 46 browser views designed, blind-reviewed, fixed and
  accepted (11 green, 35 amber in Heft and Reach). Prototype: `.work/browser-redesign/one/index.html`, Recommended
  preset; picks in [_redesign-picks.md](docs/sitemap/browser/_redesign-picks.md). Next: Astra reviews the final
  combination after 2026-11-04 08:37; you review the diff before any commit. Rules carried to the real browser: if a
  Run ever asks for a tab outside the current space, the grant dialog names that other space; the frame's lease hatch
  stays on the address bar, because One row has no tabs. Still open from round 1: restore on launch, when typing
  searches the Project, type-to-navigate, mixing spaces in a split.
  → [Heft and Reach](docs/product/16-heft-and-reach.md), [synthesis.md](.work/browser-redesign/consult/synthesis.md)
- **Homepage colour round: pick a world.** Round 5 (2026-10-28) added village, city, highstreet, stars, pantry
  (compare `.work/hero-worlds-colour/ref/r5-desktop.png`, `r5-phone.png`). Round 4 worlds: harbour, cutaway, glasshouse or atlas. The `*-rhythm.html` pages are
  round 4: big art bands (hero, delight, closing) take turns with calm sections. Earlier rounds kept for comparison.
  → [BRIEF.md](.work/hero-worlds-colour/BRIEF.md), compare `.work/hero-worlds-colour/ref/rhythm-desktop.png`
- **Browser Shape: switches, two presets, AI choice, reveal rule — docs written 11-03, review the diff.**
  Interface level (Minimal/Standard) replaced in ADR-0034, charter, sitemap 00/08/12, Heft and Reach, glossary,
  RFC-0018. Left: the prototype (`.work/browser-redesign/one/core/settings.js`, `frame.js`) still builds
  Minimal/Standard; port the presets there once the twin session's uncommitted edits land, then re-measure.
  → [ADR-0034 amendment](docs/decisions/ADR-0034-browser-shape.md), [synthesis](.work/shape-presets/synthesis.md)
- **Proposed RFCs: yes or no.** RFC-0014 attention admission, 0015 internal app platform, 0016 content blocking,
  0017 Widevine, 0018 observation log. → [docs/rfcs/](docs/rfcs/README.md)

## Now

- **R-3 browser calibration: source corrections done; measurement blocked.** One-tab replicas and a
  per-control confidence inventory are written; Safari Compact requires 26.4. Playwright cannot launch in
  the sandbox (Mach-port permission denied), so stopped after step 2 as requested. Old references are
  unchanged and stale; felt ratings and the R-2 verdict remain unmeasured.
  → [CALIBRATION.md](scripts/ux/calib/CALIBRATION.md)
- **Design round for Dunton Browser and the homepage.** Code has been paused since 2026-09-24. October work is
  design: views, sitemap, identity, hero worlds. → [docs/brainstorming/](docs/brainstorming/), [.work/](.work/)

## Paused (code, last touched in September)

- **#1 Helium upstream baseline**, phase L3.commit (2026-09-25).
  → [STATE.md](docs/features/helium-upstream-baseline/.work/STATE.md)
- **Helium browser foundation**, proposed, phase L3.verify (2026-09-11).
  → [STATE.md](docs/features/helium-browser-foundation/.work/STATE.md)
- Both Helium items lost their local builds on 2026-10-27 (375 GB deleted). Resuming either needs a fresh
  Helium build. Evidence JSON still names the old `~/Developer/dunton-helium-*` paths.
- **#2 Project continuity loop**, phase L4.authorize (2026-08-24).
  → [STATE.md](docs/features/project-continuity-loop/.work/STATE.md)
- **#4 Project Threads**, phase L3.adaptive (2026-09-24).
  → [STATE.md](docs/features/project-threads/.work/STATE.md)

## Next

- The next item in the queue that has not started is **#3 Runtime policy and consent**.
  → [docs/features/README.md](docs/features/README.md)

## Inspiration

- Competitor repos live in [inspiration/](inspiration/README.md) (gitignored): openwork, Crest, ardia.
  `npm run inspiration` updates them and prints new commits.
- Competitor tracker: 21 competitors, the feature catalog, weekly real-use probes and release-note checks.
  → [competitors/README.md](competitors/README.md), [PARITY.md](competitors/PARITY.md)

<!-- competitors:latest -->

- **Competitor check 2026-11-23:** 880 change(s), 216 open gaps. → [report](competitors/reports/2026-11-23.md), [parity](competitors/PARITY.md)

<!-- /competitors:latest -->

## Outside this repo

| Where                                                   | Size    | What                                                                                                                          |
| ------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `~/Developer/dunton-browse-issue02-task6-*` (5 folders) | 17 MB   | Browse capture runs from 2026-09-02.                                                                                          |
| `~/Developer/dunton-six-edge-runtime-*` (3 folders)     | < 10 KB | Six-edge runtime observations.                                                                                                |
| Claude Design project "Dunton"                          | —       | Design boards (`eda95293-3b86-47e8-a6e2-d5fde640eaca`). Registry: [claude-design.json](docs/design-system/claude-design.json) |

## Done

- 2026-10-27: `.agents` links to the workspace monorepo's. `.claude/` links its `settings.json` plus the 33 skills
  and 3 agents Dunton uses (no commands). Dunton's harness overlay moved to [docs/harness.md](docs/harness.md).
- 2026-10-27: The browser frame is the person's choice, asked during onboarding: Sidebar only, Vertical tabs,
  Tab strip or One row, overridable per Profile and per space; Tab strip until they answer. Replaces B1
  "sidebar-only" (sitemap 00, 02, 11, `_challenges`, `_unified-prototype`, 2026-08-20 record amended).
- 2026-10-28: New View is asked at the first ⌘T (a line on Home, first three new tabs), not in first run; the
  default-browser offer comes at the first link from another app. First run asks two questions: Shape and Frame.
- 2026-10-27: New View is the person's choice, asked at first run: a new tab showing Project Home, or the palette
  over the current page. A new tab until they choose. Replaces the 2026-08-20 "no New Tab Page" rule (sitemap 00,
  02, 03, `_challenges`, `_unified-prototype`, and an amendment in the 2026-08-20 design record).
- 2026-10-27: `.work/` is committed (browser redesign, homepage colour rounds).
- 2026-10-27: deleted the old Helium build folders (`~/Developer/dunton-helium-evidence`, `-foundation`, 375 GB).
- 2026-10-27: Dunton moved out of the workspace monorepo into this repo, with its history (148 commits).
  `@dunton/design` now stands alone (typecheck and tests green).
