# UX review 7: Tab strip and One row (opus-strip-onerow)

Scope: all 46 picks, Tab strip and One row, at 1440 and 1024. The Sidebar at 1440 is the reference. I also walked flows with
`drive.cjs` and loaded 40 tabs (`tabSet=month3`) through a small script.
Shots root (called `S/` below): `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/3bcfa9b4-c940-4297-8725-86c4e9754c17/scratchpad/ux7-opus/`.
Per-pick shots are in `S/strip1440`, `S/strip1024`, `S/onerow1440`, `S/onerow1024` and `S/sidebar1440`. Contact sheets are in `S/sheets/`. Zoomed crops are `S/crops-A..E.png`. The 40-tab run is in `S/m3/`.
Not reported: main-button order in runner-ups, the Run colour setting, and the title-picker outline (the build agents own these).

## 1. Verdicts (felt score: 1 calm, 5 bloated)

| Layout | Verdict | At rest | Many tabs | Menu or sheet open | ⌘K |
| --- | --- | --- | --- | --- | --- |
| Tab strip | **almost** | 2 | 4 | 3 | 2 |
| One row | **no** | 3 | 4 | 3 | 2 |

At rest the Tab strip feels like Chrome, and that is good. It falls apart at 25+ tabs, and toolbar popovers drop from the wrong place.
One row has a broken model. The tab you are on disappears, and so does its name. At 1024 the other tabs turn into single letters.

## 2. Top problems, ranked by harm

1. **One row: the current tab vanishes, and so does its title.** Where: One row, every pick, e.g. `04-browsing.d.navigation` (`S/onerow1440/04-browsing.d.navigation.onerow.1440.png`) and `S/crops-C.png` row 3.
   - What the person sees: the address says only `figma.com`. "Onboarding v3 · Flows" appears nowhere in the chrome.
   - When they click "Document verification" (3rd tab), that tab leaves its slot and the other tabs slide left. The list now starts "Onboardin… Pricin… Halden KY…".
   - The tab list has no selected tab. F6 lands on "Pricing · Persona", which is not the page on screen.
   - Why it hurts: it breaks spatial memory (Jakob's law). Safari's compact mode, which this layout copies, keeps the active tab *in its slot*. That tab widens into the address and shows the page title until you click it.
   - Fix: keep the selected tab in place and draw the address inside it, wider (`flex: 1 1 420px`). Show the title at rest and the URL on focus. Drop `display:none` on `[aria-selected]` and the address's `order:-1`.
   - Owner: `core/layouts/onerow.css`, plus the onerow branch of `render()` in `core/frame.js`.
2. **One row on Dunton's own pages: the chrome looks like an empty new tab.** Where: One row on `05-extensions.a`, `08-shape.d`, `17d`, `17e`, `18`, `19`, `24`, `41`, `42`, `43`, `52`, `60`, `61-downloads.d.complete` (`S/crops-B.png` row 3).
   - What the person sees: the address reads "Search or type an address". Nothing in the chrome says Extensions, Shape or Record.
   - Why it hurts: it is a false "blank tab" signal. Chrome and Safari always name the page.
   - Fix: the same fix as #1. At rest, the address shows the tab title ("Extensions in Studio").
   - Owner: `core/frame.js` `address()`.
3. **One row at 1024: tabs become one letter and a full stop.** Where: `04-browsing.d.permission` at 1024 (`S/onerow1024/04-browsing.d.permission.onerow.1024.png`).
   - What the person sees: `P.  D.  H.  H.  K.` Two tabs read "H.", and nothing tells them apart.
   - There is no overflow and no hint at 36–40 px. Today the hint exists only in the Tab strip.
   - Why it hurts: text that cannot be read is noise. Safari falls back to the favicon alone.
   - Fix: under 72 px, hide the title and show the favicon only, with the title in a tooltip. Start the `+N` overflow at 48 px. Show the same "Tabs too small?" hint.
   - Owner: `core/layouts/onerow.css`, plus `fitTabs()` and `tooSmallHint()` in `core/frame.js`.
4. **Tab strip with many tabs: "All tabs · 40" appears twice, side by side.** Where: 40 tabs at 1440 and at 1024 (`S/m3/strip1440.png`, `S/crops-D.png` rows 1 and 3).
   - Why it hurts: a doubled control looks broken and makes the person doubt the count.
   - Fix: `fitTabs()` adds a new `.fr-tabs-more` on every pass. Remove the old one before inserting.
   - Owner: `core/frame.js`.
5. **Tab strip with many tabs: every tab, the current one too, shrinks to a 33 px favicon.** Where: 40 tabs (`S/crops-D.png` row 1).
   - What the person sees: `L L L L`, `F F`, `G G`, `M M`. Identical squares, and nothing marks the current tab except a faint fill. It has no × either.
   - Why it hurts: Chrome keeps the active tab readable and closable. Here overflow only begins at 33 px, so most tabs hit an unreadable state first.
   - Fix: give tabs a minimum width of 72 px and send the rest to All tabs. The active tab keeps at least 160 px, with its title and ×.
   - Owner: `core/layouts/strip.css`, plus `fitTabs()`.
6. **The overflow list is hard to use.** Where: both layouts with 40 tabs (`S/m3/strip1440-menu.png`, `S/m3/onerow1024-menu.png`).
   - What the person sees: "All tabs" is a 40-line text menu. It has no favicons, no search and no space marks, and long titles wrap to two lines.
   - In One row the button is labelled `+20`, right beside the `+` New tab button. It reads like "add 20".
   - Why it hurts: Hick's law, and the closeness of two "+" controls. Chrome's Tab search (⌘⇧A) has a search field and favicons.
   - Fix: label it "20 more". Give the menu favicons and a search field at the top, or open ⌘K filtered to tabs.
   - Owner: `core/frame.js` (`allTabsMenu`, `fitTabs` label).
7. **Bookmark and Download popovers drop from the address's left edge, not from the button that was pressed.** Where:
   - Tab strip `62-library.d.save`: the star is at x≈1200, but the popover sits at x 210–528.
   - `61-downloads.d.progress`, in both layouts: the download icon is at x≈1213, but the popover sits at x 208–528 (strip) and 277–595 (one row). See `S/crops-A.png` and `S/crops-B.png`.
   - Why it hurts: these anchors were placed for the Sidebar, where the address is top-left. Fitts's law and proximity both break. Chrome hangs these bubbles from their icon.
   - Fix: add `bookmark` and `downloads` to `ANCHORS`, right-aligned to the button. The views then anchor there.
   - Owner: `core/frame.js`, plus `61-downloads.d` and `62-library.d`.
8. **Bang suggestions float loose from the address.** Where: `63-bangs.a.typed` (`S/crops-A.png` rows 1 and 2).
   - What the person sees: the box spans x 400–1040 in both layouts. In One row the address spans 278–595, so the box starts mid-field and covers the tabs.
   - Why it hurts: ⌘K's own dropdown attaches correctly (`S/crops-C.png` row 4), so the same field behaves two ways.
   - Fix: draw the bang suggestions in the ⌘K dropdown slot: anchored to `address`, left-aligned, at least 560 px wide.
   - Owner: view `63-bangs.a`.
9. **The top layouts lose the Project's waiting count and progress ring.** Where: `17-workbench.e.rest` (`S/crops-E.png` row 1).
   - What the person sees: the Sidebar shows "1 decision" beside the Project name. The Strip and One row Project button shows only "Onboarding redesign". The accessibility tree has no "decision" either.
   - The cause: `identity()` renders `projectWaiting` and the ring, and only the Sidebar uses `identity()`.
   - Fix: inside the Project button, add a quiet suffix, "Onboarding redesign · 1 decision", plus the ring.
   - Owner: `core/frame.js` (the Project button in the strip and onerow branches).
10. **Closed Glances cannot be reached in either top layout.** Where: Browser menu in both (`S/crops-C.png` row 5).
    - Closed Glances lives only in the Sidebar's `LIBRARY`. The Browser menu (`BROWSER_PLACES`) lists History, Downloads, Bookmarks, Extensions and Settings. There is no Library button.
    - Why it hurts: it breaks the Reach rule. A Glance closed by mistake is gone for a Tab strip user.
    - Fix: when the layout is not the Sidebar, add "Closed Glances" to `BROWSER_PLACES`. Better: the Browser menu gets one "Library ›" item that lists the same four places as the Sidebar floor.
    - Owner: `core/frame.js`.
11. **One row: keyboard order fights the visual order.** The DOM puts the tabs before the address, and CSS `order:-1` draws the address first.
    - What happens: Tab goes Back › Reload › KYC flow › the tabs (right) › back left to Site settings, the address and the star › right again to New tab.
    - Why it hurts: WCAG 2.4.3 Focus Order.
    - Fix: put `address()` before `tabsHTML()` in the DOM. Fix #1 solves this too.
    - Owner: `core/frame.js` and `onerow.css`.
12. **Tab strip: the Project and its space sit 1100 px apart.** Where: every Project pick, e.g. `04-browsing.d` (`S/crops-A.png` row 3).
    - What the person sees: "KYC flow" at the far left of the toolbar and "Onboarding redesign" at the far right, with the address between them. They read as two unrelated labels. The Sidebar stacks them as heading and caption.
    - Why it hurts: proximity (Gestalt). Edge puts its workspace button left, next to the tabs.
    - Fix: put the Project button directly before the plate, so "Onboarding redesign  KYC flow" sits left of the address. It stays quiet text, not a mode.
    - Owner: `core/frame.js` strip and onerow branches.
13. **"Tabs too small? Put tabs on the side" is unclear now.** Where: Tab strip at 25+ tabs, even at 1440 (`S/crops-D.png` row 1).
    - Two layouts now put tabs on the side, so "on the side" names neither. The person also cannot tell whether it changes this space or all spaces. The hint holds about 280 px of strip until dismissed.
    - Fix: "Tabs too small? Use Vertical tabs in KYC flow", plus a plain "Everywhere" option. Show it once per space.
    - Owner: `core/frame.js` `tooSmallHint()`.
14. **The plate order breaks § 4, and the Profile name goes missing.** Where: both layouts.
    - The Strip plate reads "General · Studio" (space first). § 4 says "Studio · General" (Profile first).
    - In a Project space the Profile shows only as a coloured square. Notices still say "Only in Studio." (`04-browsing.d.permission`), and the word "Studio" appears nowhere on screen.
    - One row stacks "General / Studio" in two lines but "KYC flow" in one, so the plate changes shape between spaces.
    - Fix: § 4 order everywhere. In a Project space, show the Profile name muted after the space when any notice names it.
    - Owner: `core/frame.js` `spacePlate()`.

Seen outside my scope, for the owners:
- In `04-browsing.d` (KYC flow), ⌘T or New tab moved the window to "General · Studio" Home with the Mail tabs (`S/drive/many2-strip/`, `S/crops-C.png` row 1). The person leaves their space without asking. This may happen in every layout.
- `00-first-run.a.layout` offers only Tab strip, One row and Sidebar only. Vertical tabs is missing, but the founder decided all four layouts stay (fable-onboarding).

## 3. Three big moves

1. **Rebuild One row on Safari's compact model.** The active tab *is* the address, in its own slot, showing the page title at rest. Other tabs fall back to favicons before they would ever show letters. Overflow reads "N more". This one change fixes #1, #2, #3 and #11.
2. **One overflow contract for both top layouts.**
   - Tabs never go below 72 px. The active tab is always readable and closable.
   - One counted button opens a searchable tab list with favicons and space marks, also on ⌘⇧A.
   - The fix for the doubled button ships with this.
3. **Layout parity check in the frame.** Whatever the Sidebar shows needs a home in every layout: the Project count and ring, Library and Closed Glances, and the anchors for bookmark and downloads. `review/shot.cjs` should fail when a view's `anchor` resolves to nothing in a layout (`library`, `floor` and `active-tab` resolve to nothing in strip and onerow today). Then a Sidebar-placed popover can never ship to the other layouts unseen.

## 4. Keep

1. **The Tab strip at rest.** It is Chrome-familiar and calm: the active tab melts into the toolbar with no line, the page sits in the raised card with a soft shadow, and the chrome is about 85 px. A Chrome user is at home on the first afternoon.
2. **⌘K and F6 in both layouts.** ⌘K opens the same short list ("Spaces and Profiles · History · Settings") attached to the address. F6 cycles address › tabs › page in both. The Browser menu always ends with "Layout…", so the layout choice is always one menu away.
3. **Overflow is never silent, and identity bubbles land well.** A counted control lists every tab. Route and space bubbles (`20-routeplan.d.rule`, `23-route-announce.d.cross`) and the permission prompt (`04-browsing.d.permission`) sit under the plate or the address, in both layouts and at both widths.

COST NOTE: the 40-tab overflow state (`tabSet=month3`) is only reachable through a URL parameter. A `--tabset` flag on `shot.cjs` and `drive.cjs` would have saved a custom script and two failed drive attempts.
