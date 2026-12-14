# UX review 2 · fable-day · a working day in the Sidebar layout

Persona: Ilinca, designer, switched from Arc this week. Recommended preset, Sidebar layout, cream, 1440 and 1024.
I walked 60 moments in `index.html`: rest, Home, ⌘T, ⌘K, the switcher, spaces, menus, ⌘W, 24 tabs, Glances, splits,
history, downloads, bookmarks, Settings, the Project band, Threads, a Run grant and its bars, link routing, restore, first
run, extensions, a permission ask, bangs. Shots: `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/3bcfa9b4-c940-4297-8725-86c4e9754c17/scratchpad/ux2/fable-day/<step>.<width>.png`
(the script that made them is `day.cjs` in the same folder). I judged the day as one product, not one view at a time.

## 1. Top problems, ranked by harm

1. **Three nouns for "where am I", and the buttons cross them.** (frame, `01-rest`, `08-space-menu`, `48-project-menu`)
   The sidebar's second row says "Studio · Halden onboarding" (Profile · space). Clicking it opens "Go to a Project…"
   (Projects, with Profile badges). The row under it is a bare compass: it is the Project, but its name is hidden because
   the preset is "Just a browser". The compass menu says "Just a browser › Show Projects" while Home, the switcher and the
   Project band already show Projects. Arc has one noun (Space) and one button. Here a person must learn Profile, space and
   Project on the first afternoon, and the button labelled "switch space" does not switch spaces.
   Fix: one row, one button, one noun. The row shows the Project when there is one ("Halden onboarding redesign") with its
   Profile mark; it opens the Project switcher. The space becomes the Project's address, not a second name. Drop "Just a
   browser" from the preset or make it true (no compass, no Project Home, no Project band). Owner: `core/frame.js`
   (plate + projectButton), `core/presets.js`.
2. **Two switchers for the same question.** (`06-switcher` vs `07-spaces`) ⌥Tab gives a big serif sheet "Go to a
   Project…"; the spaces sheet is a small sans two-pane "Spaces and Profiles" with "Views" counts and a third style of
   row. Same job, two voices, two type scales, two row shapes. Fix: one switcher. Projects are rows; Profile and space
   are the small text on the row; "New Profile or Sign-in…" and "New space" are the last rows. Delete 11/b's sheet.
   Owner: `views/_shared/fable.workbench.js` (switcher), `views/_shared/fable.spaces.js`.
3. **Five different "cancel · confirm" pairs.** `35-browsing`: outlined + pink. `26-lease-grant`: outlined + outlined.
   `29-route-conflict`: text only. `44-run-review`: text + pink. `25-knowledge`: pink + outlined. `42-isolation`:
   outlined + dark red. The person cannot learn which button is safe by shape. Fix: one rule for every dialog, popover
   and panel: primary = pink filled, secondary = text, destructive = the dark red, in that order left→right. Owner:
   `core/frame.css` (one `.dk-btn` pair class), then each view file.
4. **The same arrival gets two different headers.** A link from another app lands in a Glance in `16-window-glance`
   ("✕ Close · site · Personal · General · How links open ⌄ · This link as tab ⌄" and a note with "Change") and in
   `30-external-link` ("site · Open as tab · ✕", then "From Calendar · Studio · General · no rule · Change ⌄", then a
   tip with "Open in another space…", a checkbox and "Hide this tip"). Three rows of chrome before the page in one, one
   row in the other; close on the left in one, right in the other. Fix: one Glance header for all four Glance views and
   22/d: `✕ Close` left, address, Profile · space, `Open as tab` right. Routing facts go in one bubble under the
   Profile · space chip, never a second and third row. Owner: `views/_shared/astra.glance.js`, `views/routing/22-external-link.g.js`.
5. **Three receipts, three places.** Close tab → dark pill at the bottom (`13-close-tab`). Rule paused → white card
   under the plate (`31-route-announce`). Glance closed → a note row inside the Glance (`40-glance-overflow`). All three
   are "Dunton did X · Undo". Fix: every receipt is the bottom pill with Undo. Notes stay only when they ask a question
   (Keep open / Close anyway). Owner: `core/frame.js` toast, `views/routing/*`, `views/_shared/astra.glance.js`.
6. **The Run bar lives in two places at two widths.** `27-run-context`: hatched bar above the page only, hatch on the
   address box and the tab and a hatched border round the page. `28-brokered`: a bar across the whole window including
   the sidebar, plus a panel with its own "End access". Same Run, same minute. Fix: one bar, page-width, one sentence
   task-first, one button. The hatch marks the tab only. Owner: `core/frame.js` (band slot), `views/runs-leases/*`.
7. **The sidebar scrolls as one column.** `.fr-side` is `overflow: auto` on the whole column, so with 24 tabs the
   address box and the Profile row scroll away, and "New tab" sits on top of the last tab (`14-overflow.1024`, y≈610–622).
   Arc pins the top and bottom; only tabs scroll. Fix: head + address + plate fixed, `.fr-tablist` scrolls, "New tab"
   fixed under it with its own row. Owner: `core/layouts/sidebar.css`.
8. **"Browser frame" appears three times on one Settings page.** Appearance (All Profiles), "Browser frame for this
   Profile", "Browser frame for this space" (`21-settings` aria lines 25, 87, 101). The tab's right-click menu carries the
   same four layouts plus "Only in this space" (`11-tab-rclick`), and the Browser menu carries "Bigger browser text". A
   tab menu in Arc/Chrome is Pin, Duplicate, Move to space, Close others. Fix: the layout lives once in Settings with the
   scope chips it already has. The tab menu gets tab verbs. The Browser menu loses the text-size row. Owner:
   `core/settings-page.js`, `core/frame.js` (chromeMenu, browser menu).
9. **Side panels cannot be closed.** Threads, Knowledge and "What Runs can use" have only "…" top right
   (`24-threads`, `25-knowledge`, `28-brokered`). The "…" menu holds "Turn off Threads in this Project" — a person
   looking for "close" is offered "turn off". Fix: an `✕` beside the panel tabs, Esc closes, "…" keeps the scope items.
   Owner: `core/frame.js` (side-panel slot).
10. **Every internal page is an orange "C" tab.** Home, Settings, Split view, Studio's history, Extensions, Record, Ask
    Dunton, Where should tabs go — all `C` on orange (`02-home`, `21-settings`, `17-splits`, `18-history`). Favicons are
    how a person scans a sidebar; the browser's own pages look like one site. Fix: one glyph per page type (home, cog,
    clock, download, star, split) in muted ink, no colour tile. Owner: `core/frame.js` tabsHTML.
11. **Two suggestion boxes under one address field.** ⌘K drops a 556 px box (`04-palette`); a bang drops a 380 px box
    with different rows and buttons (`46-bangs`). Both start in the same input. Fix: one box, one width, the bang row is
    the first result inside the palette. Owner: `views/_shared/opus.command.js`, `views/browser-basics/browser-basics.a.*`.
12. **The palette hides the tabs it lists.** ⌘K opens over the sidebar and the first half of the page (`04-palette`); the
    list is "Open tab" rows, the sidebar behind shows the same tabs. Arc centres it; Safari drops it from the field.
    Fix: centre the palette over the page (like the switcher at `06-switcher`); the address field is its mirror.
    Owner: `views/_shared/opus.command.js`.
13. **⌘T on Home makes a second "Home".** (`60-newtab-palette-pref`) Two tabs named Home, both orange C. Fix: ⌘T on Home
    focuses the address field; Home is one tab per window. Owner: `core/frame.js` newView.
14. **Pink underlined links as actions inside chrome.** "Change", "Show all downloads", "Use the palette over my page
    instead", "All Projects", "Why", "Evidence", "Open". Links in menus and popovers look like web links, not controls
    (`05-palette-typed`, `19-downloads`, `34-extensions`). Fix: chrome actions are quiet buttons; underline only for a
    jump to another page. Owner: `core/frame.css` (`.dk-link` in chrome → button).
15. **Polish.** The raised page card shows a dark sliver at its top-right corner on every Figma page (crop in scratch
    `crop-arc.png`): the inner mock has its own radius. Settings rows and the Threads tabs use plain hairlines (banned).
    The bookmark popover uses a native `<select>` (`20-library`). Owner: `core/pages.css`, `core/settings-page.js`,
    `views/browser-basics/*`.

## 2. Three big moves

- **One sidebar contract.** Fixed top (nav, address, one identity row), scrolling tabs, fixed "New tab", nothing else
  appears or disappears by view. Today the address field gains a star and a reader icon and the plate gains a downloads
  icon only when those views are loaded (`18-history` vs `01-rest`). Decide the final icon set once and draw it in every
  state. Owner: `core/frame.js`, `core/layouts/sidebar.css`.
- **One surface kit.** Dialog, popover, side panel, band, Glance header and toast each get one template: title row,
  body, one button pair, one close. Every view fills a template; no view draws its own header. This fixes 3, 4, 5, 6, 9
  at once. Owner: `core/frame.css` + a `Frame.surface()` helper in `core/frame.js`.
- **One noun ladder.** Profile › Project (space is the Project's address). The identity row, the switcher, the Settings
  section headings ("This Project", "This space", "Profiles") and every scope chip ("All Profiles / Studio / This space"
  vs "Studio / This Project") read the same ladder. Owner: `core/dunton.js` captions, `core/settings-page.js`.

## 3. Keep

- Home as the re-entry page: "You left at 13:20 on Onboarding v3 · Flows · Resume ↵" (`02-home`). Calm, serif, one job.
- Receipt-with-Undo after a setting change, and the frame changing live under it (`52-settings-change-frame`).
- The Project switcher's rows: name, "Needs a decision", Profile badge, ^2..^5 (`06-switcher`). Right scale, right voice.
