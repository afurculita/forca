# UX review 7 · Vertical tabs · fable-vtabs

Looked at: all 46 picks in Vertical tabs at 1440 (quiet + task, 92 shots), 12 picks at 1024, the Sidebar shot of six
screens for reference, the 40-tab set (`tabSet=month3`) at 1440 and 1024 in both layouts, and one first afternoon on
`index.html`: Sidebar → Browser menu › Layout… › Vertical tabs, then New tab, address, space plate, right-click on the
empty column, hover a tab, Settings. Shots: `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/3bcfa9b4-c940-4297-8725-86c4e9754c17/scratchpad/ux7-fable-vtabs/`
(below: `v1440/sheet.vtabs.1440.NN.png`, `v1024/…`, `ref/sheet.sidebar.1440.NN.png`, `sheet.drives.png`, `sheet.walk.png`,
`sheet.many.png`, `sheet.clips.png`). Not reported: the main-button order, the Run colour setting, the title-picker outline.

## 1. Verdict: **No** (one build round from "almost")

The layout is a Chrome toolbar over a bare list. Nothing is heavy; the problem is what is missing. A person cannot
choose it at first run, cannot find the Library in it, cannot hide or widen the column, and the Project switcher opens
a thousand pixels from its door. Edge's vertical tabs do all four. The polish (type, spacing, colour, menus) is at the
Sidebar's level already.

| Moment | Felt (1 calm – 5 bloated) | Why |
| --- | --- | --- |
| At rest | 2 | 46 px bar + 232 px column; the column is 70 % empty below six tabs and has no top or floor, so it reads unfinished rather than calm |
| Many tabs (40) | 3 | 24 show, 16 are below; no scrollbar, no fade, no count; at 1024 the New tab row is below the window too |
| Menu or sheet open | 3 | Browser, tab and space menus anchor well; the Project switcher and the Run-access notice land in the wrong place |
| ⌘K | 2 | The address field drops three rows in place (`sheet.drives.png` tile 5) |

## 2. Top problems, ranked by harm

1. **You cannot choose Vertical tabs at first run.** `00-first-run.a` · layout (`v1440/sheet.vtabs.1440.01.png`). "Where
   should tabs go?" offers three radios: "Tab strip · One row · Sidebar only" (aria confirms). The founder's decision is
   four layouts; this one has no door. Fix: a fourth card "Vertical tabs — Tabs in a list on the left, address on top."
   Owner: view `00-first-run.a` (shared with fable-onboarding).
2. **The Library has no home.** Every layout but the Sidebar loses the floor button; in Vertical tabs the Browser menu
   lists "History · Downloads · Bookmarks · Extensions · Settings · Layout…" (`sheet.drives.png` tile 2) and the word
   Library appears nowhere in 92 snapshots (only the view's own "Bookmark to Library"). Closed Glances (`34`) opens from
   nothing, floating at the page's top-left. Breaks Reach. Fix: draw `floor()` under the column (same Library button and
   menu as the Sidebar, FF10). Owner: `core/frame.js` vtabs branch (line 251) + `core/layouts/vtabs.css`.
3. **The Project switcher opens far from its door.** `10-switcher.e` · open (`…11.png` vs `ref/…02.png`). The door is
   "Onboarding redesign" at the bar's right end (x ≈ 1240–1400); the sheet opens over the page's left half (x ≈ 560).
   In the Sidebar the title is top-left, so the same spot is right. Fix: when the layout is not the Sidebar, anchor
   under the Project button (`placeSlots`, lines 327–343, handle only `sidebar`). Owner: `core/frame.js`, view `10`.
4. **Forty tabs, no sign of the rest.** `sheet.many.png`. The list scrolls (`.fr-tablist` 1358/817) but
   `scrollbar-width: none` (`frame.css` 55) hides the bar, nothing fades, nothing counts; at 1024 the shot ends at tab
   17 and "New tab" (y = 873) is off the bottom. Edge keeps New tab pinned and shows the bar on hover. Fix: the
   Sidebar's shape — `fr-newrow` fixed above a scrolling `fr-side-list`, `scrollbar-width: thin`. Owner: `core/frame.js`
   vtabs branch, `core/layouts/vtabs.css`.
5. **No hide, no width.** ⌃⌘S, "Hide sidebar" and the drag edge are gated on `layout() === 'sidebar'` (`frame.js` 556,
   617, 755; `fr-side-edge` only in the Sidebar branch). Titles cut at ~20 characters ("Document verification · Onfi…",
   "Halden KYC requirements v…") and at 16 at 1024 ("Onboarding v3 · Fl…", `v1024/…01.png`). Edge collapses to icons
   and drags; Zen has compact mode. Fix: reuse `fr-side-edge` (200–360) and the hide toggle; menu item "Hide tab list
   ⌃⌘S". Owner: `core/frame.js`, `core/layouts/vtabs.css`.
6. **The Run-access notice straddles the column edge.** `51-lease-grant.d` · requested, narrowed (`…19.png`,
   `v1024/…03.png`, Sidebar `ref/…02.png`). "A Run asks for 2 of your tabs" is ~315 px wide under a 232 px column: it
   covers the tabs it names and crosses onto the page card; at 1024 it hides the page title. In the Sidebar it fits
   beside the tab. Fix: in Vertical tabs open it to the right of the tab, over the page, top-aligned with the tab (the
   `beside` rule at line 327 is Sidebar-only). Owner: `core/frame.js`.
7. **Toasts are centred on the window, not the page.** "Vertical tabs · Undo" (`sheet.walk.png` 04–12) and "Rule paused.
   Links to halden.atlassian.net now open where you click them. Undo" (`23` paused, `…18.png`) sit 116 px left of the
   card's centre. `frame.css` 44 corrects only the Sidebar. Fix: add `[data-layout='vtabs']` with 232/208 px. Owner:
   `core/frame.css`.
8. **The identity is split across the bar.** `sheet.clips.png`. Left: a plate "KYC flow" (the Profile is only a pink
   square; aria says "KYC flow · Studio"); 1000 px right: "Onboarding redesign". In General the plate reads "General ·
   Studio", space first, against § 4 ("Studio · KYC flow"). The Sidebar shows all three in one block. Fix: plate text
   always "Studio · KYC flow" (`spacePlate()`), and the Project button directly after the plate, same quiet style, before
   the address. Owner: `core/frame.js` (also Tab strip and One row — for opus-strip-onerow).
9. **The space chooser floats under the wrong thing.** `13-activation.a` · first-use (`…14.png`). "Talk: local-first
   browsers has no space yet. Which Profile should it browse with?" opens under the address's right half; it is about
   the space, whose plate is at the left. Fix: anchor under the plate. Owner: view `13`, `core/frame.js` placeSlots.
10. **The first-run screen shows a layout while asking which layout.** `00-first-run.a` · layout (`…01.png`): the column
    already lists "Inbox (12) · ilinca@tes…" and "New tab" beside "Where should tabs go?". The answer is on screen before
    the question. Fix: a neutral frame during that step, or the frame previews the hovered option (`previewLayout`
    exists, `frame.js` 1009). Owner: view `00-first-run.a`.
11. **New tab changed the space (verify).** `sheet.walk.png` 06: in Studio · KYC flow, "New tab" opened Home with the
    plate "General · Studio" and General's tab list ("Inbox (12)…"); Home said "You left at 13:20 on Inbox (12)". If this
    is the New-tab-opens-Home rule it must not move the window; it may be the "frame lies after a switch" bug from
    fable-afternoon 1. Owner: `core/frame.js` newtab.
12. **Column rhythm.** Column padding 8 px vs bar padding 14 px: favicons sit at x = 18, under nothing in the bar; the
    list starts 8 px under the bar with no head, so the first tab looks stuck to the toolbar (`sheet.clips.png` tile 3).
    Fix: 14 px left padding and a 6 px top gap, or the New tab row on top (fix 4 gives both). Owner: `core/layouts/vtabs.css`.

Checked and fine: the Glance panel starts under the bar and does not cover it (`sheet.clips.png` tile 4); route bubbles
sit under the space plate (`20` rule, `23` cross); the lease bar spans both columns (`50`, `52`, `53`); the permission
sheet hangs from the address (`04`); F6 cycles Address → tab list → page; 10 Tab stops reach New tab; the tab menu has
eight items in the right order; right-click on the empty column opens the Layout block (`sheet.walk.png` 09).

## 3. Three big moves

1. **Give the column a top and a floor.** New tab fixed above a scrolling list, the Library at the floor, a drag edge and
   ⌃⌘S. Vertical tabs becomes "the Sidebar without the address and identity", not a bare list. Fixes 2, 4, 5, 12 in one
   build; the code is already written in the Sidebar branch.
2. **One identity group at the bar's left.** "Studio · KYC flow" then the Project button, side by side, and every sheet
   about them (switcher, Profile chooser, route bubbles, Run-access notice) anchored to that group or to its tab. Fixes
   3, 6, 8, 9. Same move serves Tab strip and One row.
3. **Let the person pick this layout and see it.** The fourth card, and a live preview of the hovered card in the frame
   behind the question. Fixes 1 and 10; the person can tell "address on top" (Vertical tabs) from "address in the
   column" (Sidebar only) before choosing.

## 4. Keep

1. **The bar at rest.** Back · Reload · plate · address with the star inside it · Project · ···, 46 px, no line under
   it. Lighter than Edge's and Chrome's, and the page card reads as the page.
2. **Anchoring that already works.** Space popover under the plate, route bubble under the plate, permission under
   the address, ⌘K rows in the address, tab menu on the tab. Do not move these while fixing the misplaced ones.
3. **The tab row itself.** 32 px, favicon + title, × only on the selected or hovered row, the Profile tint on the
   column, the split row with two favicons (`15`), settings pages as ordinary rows with an × (`08`, `05`, `60`).

COST NOTE: `shot.cjs` launches one browser per view and writes one image per state, so 46 picks cost 46 runs and 92
image reads; a batch mode (`--picks review/final/picks.txt --sheet-of 4 --layout vtabs`) that keeps one browser and tiles
four shots per image did the whole set in one call and 22 reads → add that mode to `review/shot.cjs`.
