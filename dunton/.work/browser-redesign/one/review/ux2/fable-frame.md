# UX review 2 · fable-frame: the Sidebar frame and everyday browsing

Area: the sidebar column (nav row, address, space plate, Project row, menus, tab list, raised page) and picks 02/core,
04/d, 07/d, 10/e, 11/b, 15/d, 30/d, 31/d, 32/d, 33/d, 34/a, 35/d. Looked at 1440 and 1024, default and heaviest config,
and drove the frame (Project row, Browser menu, tab right-click, New tab, space plate, ⌘K, ⌘W).
Shots: `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/3bcfa9b4-c940-4297-8725-86c4e9754c17/scratchpad/ux2/fable-frame/` (S below).

## 1. Top problems, ranked by harm

1. **The Project, Dunton's main idea, is a nameless 15 px compass.** Frame, default config (the Recommended preset).
   S `04-browsing.d.navigation.sidebar.1440.png`: row 3 of the sidebar is a compass icon and a "…". The accessibility
   name is "Project: Halden onboarding redesign" but nothing on screen says so. Clicking it opens a 2-item menu
   ("Open Project Home", "Show Projects" under a heading "Just a browser", S `d-project/`). With Projects shown the name
   appears but is cut to "Halden onboarding red…" at 1440 and 1024 (S `02-frame.core.rest.sidebar.1440.heaviest.png`).
   Why: no label = no affordance (Norman); Arc puts the space name at the top of the sidebar, full and bold.
   Fix: one identity block at the top of the column with the Project name as the title line (bold, two lines allowed,
   never ellipsed) and "Studio · Halden onboarding" as the caption under it. Drop the compass-only state: when Projects
   are off the row is gone (off means gone), not a mute icon. Owner: `core/frame.js` (`projectButton`, `fr-side-plate`),
   `core/layouts/sidebar.css`.
2. **Two buttons swap roles: the space plate opens the Project switcher, the Project button does not.** Frame.
   Clicking "Studio · Halden onboarding" opens the dialog "Go to a Project or space" (S `d-space/`). Clicking the Project
   row opens Home or toggles the level. Why: the label promises one thing, the click does another (Jakob, consistency).
   Fix: the Project title opens the switcher (10/e); the space caption opens the Spaces and Profiles sheet (11/b);
   Home lives in the switcher's first row and ⌥Tab. Owner: `core/frame.js` (acts `space-switch`, `project`).
3. **Right-click on a tab is a settings page, not a tab menu.** Frame, S `d-rclick/`. The menu is Close, Reload, then
   "Browser frame · All Profiles" with four layout radios, "Only in this space", "Profile colour on the frame".
   Why: a tab menu in Chrome, Arc and Safari is about the tab (duplicate, pin, move to space, open beside, close others).
   Layout radios belong to the frame, not the tab. Fix: tab menu = Close · Reload · Duplicate · Pin · Open beside
   this page (15/d's list) · Move to space › · Close others. Move the layout block to Browser menu › "Frame" and to
   right-click on empty sidebar space. Owner: `core/frame.js` (tab menu builder).
4. **The address pill shows a clipped path and no page title.** Frame, every rest state. S `07-command.d.rest…png`:
   "figma.com/design/k2Pq/Onboa", 1024: "figma.com/design/k". Why: the string is noise; nobody reads a cut URL
   (Arc shows the domain; Safari centres the domain). Fix: at rest show the site icon and the domain only
   ("figma.com"), the full URL on focus or hover; keep the star. Owner: `core/frame.js` (`address()`), `core/frame.css`.
5. **The command panel pops out of the sidebar and floats over the page.** 07/d find, empty, go, proposal, and ⌘K.
   S `07-command.d.find.sidebar.1440.png`: a 560 px panel anchored at x=8 covers the plate, the Project row, the first
   tabs and part of the page. Why: Gestalt proximity breaks; the panel reads as a window, not as "the address grew".
   Fix: the panel is the sidebar's own width when it only lists tabs (⌘K) and grows into a centred page-overlay
   only when it shows knowledge, files or a proposal; or always centre it over the page like 10/e. One rule, not two.
   Owner: `core/frame.js` (suggestions placement, `ANCHORS`), `views/_shared/opus.command.js`.
6. **Same thing, three names.** 07/d header "Find · only in Halden onboarding redesign"; plate "Studio · Halden
   onboarding"; 10/e grey text "Halden onboarding redesign" beside Bank review; Home h1 "Halden onboarding redesign".
   The space is "Halden onboarding", the Project is "Halden onboarding redesign"; the person cannot tell which is
   which. Why: slight confusion = failure. Fix: the fixture names must differ in kind (space "Halden", Project
   "Onboarding redesign"), and the 07 caption follows § 4: "Only in Onboarding redesign". Owner: `kit/data.js`,
   `views/_shared/opus.command.js`.
7. **The Glance bar is a toolbar of six things, and it differs between 30 and 31.** 30/d, 32/d, 33/d, 35/d:
   "× Close · en.wikipedi… · Personal · General · How links open ⌄ · This link as tab ⌄". 31/d: "× Close · tokio.rs/…
   · Studio · Async runtime · ⊟ Side by side · This link as tab ⌄". S `30-window-glance.d.opened…png`,
   `31-inline-glance.d.glance-open…png`. Why: "This link as tab" is a statement, not a verb; "How links open" is a
   settings link in the title bar; the two picks are both "One bar, one note" and do not match. Arc's Little Arc has one
   button: "Open in Arc". Fix: one bar for both: × Close · domain · identity chip · [Open as tab ⌄] with "Side by side"
   and "How links open…" inside the chevron. Owner: `views/_shared/astra.glance.js`.
8. **A split is two tabs in the page but one or the other in the sidebar.** 15/d. In `make` the sidebar tab is
   "Split view" (S `15-splits.d.make…png`); in `split` it is "Verify identities with a pla…" while "Pricing · Persona"
   (the same page) stays listed above, unselected (S `15-splits.d.split…png`). At 1024 the right pane collapses to a
   40 px rotated strip "Pricing · Persona" (S `15-splits.d.split.sidebar.1024.png`). Why: Arc shows a split as one
   sidebar item holding both tabs. Fix: one sidebar row with both favicons and both names stacked, the row selected
   while the split is on screen; at 1024 the panes stay side by side with a minimum of 360 px each and the sidebar
   narrows first. Owner: `core/frame.js` (`tabsHTML`), `views/browser-basics/*15*.d.js`.
9. **22 tabs is one flat list to the bottom edge.** 02/core overflow, S `02-frame.core.overflow.sidebar.1440.heaviest.png`.
   "New tab" sits at y=881, no pinned area, no "today / earlier" break, no scroll hint, and the thread icon on "KYC
   vendor comparison" pushes its name 23 px right of the others. Why: Arc keeps pinned above, today below, and clears
   old tabs; a long flat list is Hick's law at its worst. Fix: pinned rows first, then open tabs; "New tab" fixed at
   the top of the list under the identity block (Arc) so it never moves; thread icon goes after the name as a trailing
   mark. Owner: `core/frame.js` (`tabsHTML`), `core/layouts/sidebar.css`.
10. **The "…" sits on the Project row, so it reads as the Project's menu, and it hides History and Downloads.**
    Frame. Browser menu = New tab, New window, Browser text, History, Downloads, Bookmarks, Extensions, Settings
    (S `d-menu/`). Why: Arc puts Library (downloads, history, archive) and Settings at the bottom of the column where
    the hand expects them. Fix: a bottom row in the sidebar: Downloads · History · Closed Glances (34/a lives here) ·
    Settings; the "…" leaves the Project row and goes to the nav row beside Reload. Owner: `core/frame.js`
    (`more()`, `sideEntries`), `core/layouts/sidebar.css`.
11. **Sidebar cannot be narrowed or hidden.** Frame: 248 px fixed (220 at `data-narrow`), no drag edge, no ⌘S, no
    hover-to-peek. Why: Arc, Zen and Safari all collapse the sidebar; reading a Figma canvas at 1024 wants the width.
    Fix: ⌘S toggles, drag edge 200–360 px, hidden state shows the column on hover at the left edge. Owner:
    `core/frame.js`, `core/layouts/sidebar.css`.
12. **Non-selected tabs have no close on hover.** Frame. Only the selected row shows ×. Why: every browser shows × on
    hover; closing a tab you are not on takes two clicks here. Fix: × on hover and focus for every row. Owner:
    `core/frame.css` (`.dk-tab`).
13. **Decision verbs drift.** 07/d proposal shows "Accept · Reject · Defer" (S `07-command.d.proposal…png`); § 4 says
    "Accept · Edit · Not now · Reject". 11/b says "6 sign-ins", "4 Views"; § 4 says "Saved logins" and "tabs". 07/d
    empty row "Open in your Vault · local folder · base rev 41 · not an export or sync" is three jargon terms in a
    first-afternoon panel. Fix: apply § 4; the Vault row says "Open the Project folder". Owner:
    `views/_shared/opus.command.js`, `views/_shared/fable.spaces.js`.
14. **The Spaces sheet floats 500 px from the button that opened it.** 11/b sheet, S `11-spaces.b.sheet…png`:
    the plate is at x=20, the sheet starts at x=520 over the page. Why: proximity; the eye does not connect them.
    Fix: anchor the sheet to the plate's bottom-left edge like the Project menu, or make it a centred dialog like
    10/e. Owner: `views/_shared/fable.spaces.js` (anchor), `core/frame.js` `ANCHORS.plate`.
15. **"Only for Studio. Other Profiles will ask again."** 04/d permission, S `04-browsing.d.permission…png`.
    § 4 wants "Only in Studio". The popover is anchored to a 230 px pill and overflows the sidebar by 200 px.
    Fix: wording per § 4; the popover's width equals the sidebar minus margins, two buttons stacked. Owner:
    `views/browser-basics/*04*.d.js`.

## 2. Three big moves

- **One identity block, one order, one click each.** Top of the column: Project title (bold, full) over "Profile ·
  space" caption. Title → switcher. Caption → spaces sheet. Nothing else on that row. This fixes 1, 2, 6, 10 and
  gives the sidebar the "you are here" that Arc's space header gives.
- **The column gets a floor and a ceiling.** Ceiling: identity block, then "New tab" fixed. Body: pinned, then open
  tabs with × on hover and split rows. Floor: Downloads · History · Closed Glances · Settings, plus a drag edge and ⌘S
  to hide. The browser-level things stop hiding in a "…" and tab menus stop carrying settings. Fixes 3, 9, 10, 11, 12.
- **Every panel the address or the Glance opens obeys one placement rule.** Either "grows in the column" (tab list,
  permissions, site settings: sidebar width, anchored) or "opens over the page" (knowledge, proposals, switcher, spaces:
  centred, one width, one shadow). Today each view picks its own. Fixes 5, 7, 14, 15.

## 3. Keep

- The raised page card with the Profile colour behind it: the identity is visible without a chip, and the card edge
  reads as "the page" at a glance.
- ⌘K / ⌘W / ⌘T do what every browser does, and the address line's "Search with Google · Change" footer is the right
  amount of settings-in-place (Reach without a settings trip).
- The Glance "note" pattern (33/d "You typed in 2 fields on this page. Closing loses it." with Keep open · Close
  anyway): one sentence, two verbs, no modal. This is the bar the rest of the Glance bar should meet.
