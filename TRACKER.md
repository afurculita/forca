# Dunton tracker

The one place to see what is happening on Dunton.
Read it at the start of a session. Update it before you stop.

How to use it:

- One line per item: **what**, its state, and a link to the doc that holds the detail.
- Move a line when its state changes. Delete lines from Done after a week.
- The detail lives in the linked doc, never here. Delivery order lives in
  [docs/features/README.md](docs/features/README.md); this file only says what is moving.

Last updated: 2026-10-27.

## Waiting on you

- **Competitor tracker: 5 setup steps, then 222 gaps to decide.** (1) Anthropic key in the keychain
  (`security add-generic-password -s dunton-competitors-anthropic -a "$USER" -w <key>`); (2) Safari →
  Develop → Allow Remote Automation; (3) install Opera Neon, Fellou, Genspark, Firefox, BrowserOS;
  (4) `npm run competitors -- login <id>` with test accounts for AI probes; (5) Accessibility for
  `/opt/homebrew/bin/node` (weekly job, Mondays 09:30). Dunton statuses are agent proposals.
  → [competitors/PARITY.md](competitors/PARITY.md), [README](competitors/README.md)
- **Browser everyday views: pick the frame.** 02-E (Profile frame, vertical tabs) or 02-D (Chrome strip),
  plus 5 more calls: restore on launch, the New Tab Page, when typing searches the Project, type-to-navigate,
  mixing spaces in a split. 48 prototypes are built, and the Opus versions won all 8 views.
  → [REVIEW.md](.work/browser-redesign/REVIEW.md), open `.work/browser-redesign/index.html`
- **Homepage colour round: pick a world.** Round 5 (2026-10-28) added village, city, highstreet, stars, pantry
  (compare `.work/hero-worlds-colour/ref/r5-desktop.png`, `r5-phone.png`). Round 4 worlds: harbour, cutaway, glasshouse or atlas. The `*-rhythm.html` pages are
  round 4: big art bands (hero, delight, closing) take turns with calm sections. Earlier rounds kept for comparison.
  → [BRIEF.md](.work/hero-worlds-colour/BRIEF.md), compare `.work/hero-worlds-colour/ref/rhythm-desktop.png`
- **Proposed RFCs: yes or no.** RFC-0014 attention admission, 0015 internal app platform, 0016 content blocking,
  0017 Widevine, 0018 observation log. → [docs/rfcs/](docs/rfcs/README.md)

## Now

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
- No weekly run yet.
<!-- /competitors:latest -->

## Outside this repo

| Where | Size | What |
| --- | --- | --- |
| `~/Developer/dunton-browse-issue02-task6-*` (5 folders) | 17 MB | Browse capture runs from 2026-09-02. |
| `~/Developer/dunton-six-edge-runtime-*` (3 folders) | < 10 KB | Six-edge runtime observations. |
| Claude Design project "Dunton" | — | Design boards (`eda95293-3b86-47e8-a6e2-d5fde640eaca`). Registry: [claude-design.json](docs/design-system/claude-design.json) |

## Done

- 2026-10-27: `.agents` links to the workspace monorepo's. `.claude/` links its `settings.json` plus the 33 skills
  and 3 agents Dunton uses (no commands). Dunton's harness overlay moved to [docs/harness.md](docs/harness.md).
- 2026-10-27: `.work/` is committed (browser redesign, homepage colour rounds).
- 2026-10-27: deleted the old Helium build folders (`~/Developer/dunton-helium-evidence`, `-foundation`, 375 GB).
- 2026-10-27: Dunton moved out of the workspace monorepo into this repo, with its history (148 commits).
  `@dunton/design` now stands alone (typecheck and tests green).
