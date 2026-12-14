# UX review 2 · fable-settings: Settings page and the browser-basics picks, Sidebar layout

Looked at: `#/settings` (⌘, and Change links), 43/d, 05/a, 60/a, 61/d, 62/d, 63/a, 70/g, 25/a, 26/a at 1440 and 1024, the
Recommended preset from a cold start. Shots live in
`/private/tmp/claude-501/-Users-afurculita-Developer-workspace/3bcfa9b4-c940-4297-8725-86c4e9754c17/scratchpad/ux2/fable-settings/`
(named below by file). Verdict: the Settings page is correct and heavy. Most of the harm is one idea shown in four
places, long pill rows that break the layout, and every internal page using its own header. None of it is deep.

## 1. Top problems, ranked by harm

1. **Settings · radio rows with 6–10 values break the layout.** `settings-scroll-1.png`, `settings-scroll-2.png`.
   "This Project opens in" (6 pills) squeezes its label to one word per line ("This / Project / opens / in"); "Links
   from this site" (10 pills: "Always open in Halden SSO · Halden"…) turns the label and caption into a vertical
   sliver of letters. A person sees a broken page. Chrome and Safari never put more than 4 choices in a segmented
   control. Fix: in `settingRow` (kit) a row with more than 4 values, or a total label length over ~40 chars,
   draws one menu button ("The space I used last ⌄") instead of pills. Owner: `kit/components.js` + `core/settings-page.js`.
2. **One setting, four rows.** `drive.43-isolation.d.1793440737749.png`, `settings-scroll-1.png`. "Browser frame"
   is in Appearance with a scope pill row, then again as "Browser frame for this Profile" (Profiles) and "Browser frame
   for this space" (This space). AI is set in Answers + Agent Runs (each with a Studio/This Project scope), "AI in this
   Project" and "AI in this space". A person cannot tell which one wins or why there are four. Jakob's law: Arc sets a
   per-space thing once, in that space. Fix: drop the `of` rows (`frame.profile`, `frame.space`) from the page; the
   Change links that target them land on the base row with that scope preselected (`land()` already reads `p.scope`).
   Put "AI in this Project/space" next to Answers as one row "AI here: From Profile · Off". Owner: `core/settings.js`
   (`section` of `of` rows), `core/settings-page.js`.
3. **Scope pills look exactly like value pills.** `drive.43-isolation.d.1793440737749.png`: under "Browser frame" sit
   "All Profiles · Studio · This space" in the same chip style as "Tab strip · Vertical tabs · One row · Sidebar only".
   Two rows of chips, two meanings, no label. Gestalt similarity says they are the same kind of thing; they are not.
   Fix: the scope becomes part of the caption, as a small menu: "Sidebar only · for All Profiles ⌄". One control per
   row stays on the right. Owner: `core/settings-page.js` (`scopeCtl`), `core/pages.css` `.sp-scope`.
4. **Change link lands focus on the wrong radio.** `settings-land-frame-space.png`: `Frame.openSettings({ setting:
   'frame.space' })` highlights the row but focuses "Tab strip" (unchecked, `tabindex=-1`), not "Sidebar only". Space
   now switches the whole frame. Cause: `land()` uses one `querySelector('[role=switch], [role=radio][tabindex="0"],
   [role=radio], …')`, which returns the first radio in document order. Fix: try the selectors one by one. Owner:
   `core/settings-page.js`.
5. **Settings search matches letters inside words.** `drive.43-isolation.d.1793440839257.png`: "ai" returns "Ask for
   Touch ID again", "Browser frame for this space", "When Dunton opens", plus the "Import from another browser…"
   button; the one row a person wants ("turn AI off") is not first. Fix: match at word starts, rank label hits above
   note hits, hide section actions while a search is on. Owner: `core/settings.js` `search`, `core/settings-page.js`.
6. **19 flat sections, 3,667 px, no way to jump.** `settings-scroll-*.png`. The column is 760 px centered in a 1,190 px
   page: 250 px of empty cream on the left where Safari, Chrome and Arc all put a section list. "Shape" holds
   Answers and Agent Runs, so a person hunting for AI scrolls past it. Fix: merge to 8 sections (General, Appearance,
   Profiles and spaces, AI, Links and search, Sites, Browsing: history · downloads · bookmarks · reading, Glance) and
   draw a sticky section rail left of the column. Owner: `core/settings-page.js` `ORDER`, `core/pages.css`.
7. **Four per-site rows in three sections, for a site the person is not looking at.** `settings-scroll-3.png`:
   "Pop-ups on this site" (Sites), "Blocking on this site", "Microphone for this site" (Privacy), "Extensions on this
   site" (Extensions), each captioned "on figma.com" while the Settings tab is in front. Fix: one section named by the
   site, "figma.com", holding all site rows; the heading says "the last page you had open". Owner: `core/settings.js`
   `section` of `target: 'site'` rows, `core/settings-page.js` `headingOf`.
8. **Every internal page has its own header and left edge.** Settings starts at x=492, Extensions and History at 412,
   Downloads at 460, Profiles at 540, Send and Files at 440. History: title, then search below (`60-history.a.rest…png`);
   Downloads: eyebrow "Downloads", search top-right, title with two dotted-underline words (`61-downloads.d.complete…png`);
   Extensions: title, sentence, an unlabelled filter button (`05-extensions.a.list…png`). Same browser, four page
   grammars. Fix: one template in `core/pages.css`: 760 px column at one x, title row = title · scope menu · search
   right, actions under it. Owner: `core/pages.css`, then `browser-basics.a.js`/`.d.js`, `project-ops.a.js`.
9. **Internal pages wear the same red "C" badge as web tabs.** `drive.43-isolation.d.1793440737749.png`: "KYC vendor
   comparison", "Studio", "Settings", "Downloads", "Extensions in Studio", "Files: Halden…" all show a red C. The tab
   list cannot tell a page from a tool. Chrome, Arc and Safari give settings, history and downloads their own glyph.
   Fix: internal views get a glyph (gear, clock, arrow-down, star, puzzle, folder) from `core/views.js`. Owner: `core/frame.js`.
10. **63/a · a bang shows three actions and a setting on every keystroke.** `63-bangs.a.typed…png`: "Wikipedia
    (English) · en.wikipedia.org "octopus" · built in" wraps to two lines, then "Pin !wiki · Turn off !wiki · Search
    normally", then "Search with Google · Change". Five things for one Enter. Fix: one suggestion row; the three
    actions move to a "…" on the row or appear only in `first-custom`; the engine line shows once (first use) and is
    reachable from the row's "…" after. Owner: `browser-basics.a.js`.
11. **05/a · "Why" answers with a toast at the bottom of the page.** `drive.05-extensions.a.1793440841427.png`: the
    link is at y=217, the answer at y=861. Fix: the sentence opens inline under the Grammarly row. Also the filter
    button "Can read figma.com : when I click the extension" has no label and a stray space; make it a sentence under
    the heading: "On figma.com, extensions run when I click them ⌄". Toggles sit 800 px from their names; narrow the
    list to the page column. Owner: `browser-basics.a.js`.
12. **62/d · the bookmark panel covers the page at 1024.** `62-library.d.placement.sidebar.1024.png`: "ask for a
    passkey instea" is cut under the panel; at 1440 the page reflows. "2 pages" wraps to two lines; "Halden brand voice
    guide 20…" is listed twice, truncated the same way. Fix: the panel slot takes width from the page at every size
    (`core/frame.css`); the count goes before the name or disappears; folder headers "Research › Competitors" become
    nested rows. Owner: `core/frame.css`, `browser-basics.d.js`.
13. **70/g · a five-button toolbar for reading.** `70-lens.g.rendered…png`: "Return to original · Reader mode
    colours · Contents · Capture · Open beside original", all equal weight, focus starts on "Reader mode colours". Safari
    has one "aA" menu. The tab list also shows "Octopus" and "Octopus - Wikipedia" for one page. Fix: one icon menu
    at the right (colours, contents, capture, open beside); "Return to original" is the reader icon in the address
    box; one tab. Owner: `70-lens.g.js`, `core/frame.js`.
14. **43/d · a card inside the page card, and the danger item unchecked.** `43-isolation.d.clear-data…png`: box-in-box
    (banned); two "Studio"s in one header (name and the switch menu); "Faster loading" is ticked, "Site data and saved
    logins" is not, so Clear does the thing nobody came for; "Personal and Halden (client) are not touched." floats
    outside the box. Fix: drop the box, the profile header is the page title; "Cached files (faster loading)"; the
    sentence goes under the checkboxes. Owner: `views/identity/*.d.js`.
15. **25/a · "I want to [do what] [which part] [where]" looks like labels, not controls.** `25-export-sync.a.choose…png`:
    muted words with 10 px chevrons on an empty page; the person does not know the first click is "do what". Fix:
    open with the sentence filled ("make one copy of the whole Project in a folder on this Mac") and the summary
    table under it, as the `export` state already shows; the person edits a word instead of composing three. Owner:
    `project-ops.a.js`. Same file, 26/a review: "Reject both" is alarming; § 4 says "Keep the old one".

## 2. Three big moves

- **One internal-page template.** Settings, History, Downloads, Bookmarks, Extensions, Profiles, Files, Send all draw
  on one grid (one left edge, one title row: title · scope menu · search right, one 760 px column) and one tab glyph
  per tool. Fixes 8, 9, part of 11 and 12 at once, and makes Reach links land somewhere that looks the same every time.
- **Settings at half the height.** Scope folds into the caption, `of` rows go, site rows gather under the site's name,
  long lists become menus, sections merge to eight with a rail. The same page, from 19 sections and 3,667 px to about
  8 and 1,800, and every setting written once on screen as it is in `core/settings.js`.
- **Popovers born in the sidebar open over the page, not over the tabs.** The sidebar address box is 230 px; the bang
  suggestions, bookmark sheet and downloads list all pop out 380 px wide and cover the tab names (`61-downloads.d.progress…png`,
  `62-library.d.save…png`, `63-bangs.a.typed…png`). Typing in the sidebar box should open the ⌘K palette centred over
  the page (Arc, Dia); bookmark and downloads sheets anchor to the page's top edge. Owner: `core/frame.js`, `core/frame.css`.

## 3. Keep

- Change acts in place: 63/a "Change" opens the engine menu where the person is, 61/d "Save downloads to Downloads ⌄"
  sits on the Downloads page; every pick gives a toast with Undo and focus stays on the control (`drive.43-isolation.d.1793440915761.png`).
- Headings that name the thing: "This space: Halden onboarding", "This Project: Halden onboarding redesign", and
  43/d's one sentence "Everything here is Studio's only. All its spaces share it."
- Settings search opens the feature list it finds, and ⌘K / Change links highlight the row (`.sp-target`), so a
  person always sees which row they were sent to.
