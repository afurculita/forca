# UX build 2 · merge pass: close the leftover requests

All six packages (P1–P6) are done; their open requests are in `core/REQUESTS.md` (grep `R-ux2-`). Same rules as
`briefs/ux-build-2.md` (read it). Two agents, no shared files. Run checks only on what you touched plus the views
that lean on it; never wrap a script in `timeout`; for AI states use the heaviest config (`--config heaviest`, AI on).

## I1 · frame, kit, Reach paths

Owns: `core/frame.js`, `core/frame.css`, `core/layouts/*`, `core/frame-view.js`, `core/views.js`, `core/API.md`,
`core/settings.js`, `kit/components.*`, `kit/tokens.css`, and the `.paths.js` lines that name the space button.

1. The space button's accessible name reads Profile first, as on screen: "Studio · Halden: switch space"
   (`frame.js` ~220). Update every path that names it (grep "switch space" in `core/settings.js` and `views/**`).
2. R-ux2-P6-1: a notice placed `{ under: 'library' }` opens upward (the floor is at the bottom).
3. R-ux2-P6-2: `.fr-desktop` must never cover the sidebar.
4. R-ux2-P5-5: the Run (lease) bar fills the card width on every page (52/a stops at x = 1040).
5. R-ux2-P4-1: a quiet count on the Project title line ("· 1 decision") so P4's drawer summary can go; it must not
   push any Sidebar rest window over the rule (measure 07, 10, 11 at rest).
6. R-ux2-P4-20: before a space is picked in 13/a, the sidebar names the new Project.
7. The rest rule: `measure.cjs --rest` fails at 10.4 > 9.9 on 04-browsing/d, 04/g, 63-bangs/g because the frame draws
   the Project title line in a Project space. Make the frame at rest fit the rule without hiding where you are.
8. R-ux2-P5-4 + R-ux2-P6-4: kit glyphs: provider marks that do not read as Google (ChatGPT is not a "G" tile), and
   puzzle, clock, star, cog, folder.
9. R-ux2-P1-*: any still open that is yours (side panels have a visible ✕ everywhere).

## I2 · views, words, data

Owns: `core/dunton.js`, `core/settings-page.js`, `kit/data.js`, `kit/data-clusters.js`, `kit/vocabulary.json`,
`ports/*`, `views/**` (except `.paths.js` lines that name the space button, which are I1's).

1. Truth, R-ux2-P5-1: the task typed in ⌘K's "Start a Run: “…”" reaches 17d; 17d never shows the fixture task when
   the person typed another.
2. "Ask about this page" answers in the Threads panel (06/d), not only a toast; gone when Answers is off.
3. R-ux2-P5-3: past grants carry their task, so 52/a titles rows by task.
4. R-ux2-p2-2: the grant rows' words come from `Dunton.RUN_ACCESS` and read as the § 4 wording plainly.
5. R-ux2-P6-3: bangs (63/a) use P5's `OpusCommand.firstRow` so the bang row sits inside ⌘K.
6. Off means gone: 13/a's first use must not open the Project picker at "Just a browser".
7. R-ux2-P3-1: `kit/data-clusters.js` follows the name map at the top of `kit/data.js` and says "tab list" in the
   Sidebar; R-ux2-P4-10: no two Profiles share a colour in the fixture.
8. 40/a's page on the `dn-page` template; 14/d's Working Set shows something worth opening at the default load.
9. 60-history/a: its `keep` and `clear` rows measured red (ledger run 20261031115215); bring them to amber or green.
10. 19/a's tab glyph matches its title "Knowledge".

## Report (at most 12 lines)

Per item: done / not and why; checks; anything a reviewer would still refuse.
