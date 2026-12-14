# UX review 2 · opus-projects · arrival and Projects in the Sidebar layout

Picks reviewed: 00/a, 01/g, 42/a, 08/d, 03/d, 17/e, 13/a, 14/d, 12/g, 40/a, 41/d. Sidebar frame, 1440 and 1024.
Plus one cold walk of `index.html` (Home, then each sidebar control, ⌘K, New tab).
Screenshots: `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/3bcfa9b4-c940-4297-8725-86c4e9754c17/scratchpad/ux2/opus-projects/` (below: `S/`). Walk shots are in `S/walk/`.

## 1. Top problems, ranked by harm

**1. The identity button opens the wrong thing.** Frame, every view. The top sidebar row reads "Studio · Halden onboarding". Its name is "switch space". Clicking it opens a big "Go to a Project…" palette (`S/walk/2-space.png`). That palette lists "Async runtime evaluation", "Bank review *Halden onboarding redesign*", "Moving to Lisbon". It has no "Halden onboarding", which is the space you are in, and no Profiles. The label promises a space or a Profile and delivers Projects. It also jumps from 13 px sidebar text to a 24 px input and 20 px rows.
*Why:* this is the first thing a person clicks to find out where they are, and it fails. In Arc the space name opens spaces. In Chrome the profile chip opens profiles.
*Fix:* the row opens one anchored menu. The current item comes first and is checked. Then this Profile's spaces, then "Other Profiles ›", then "Projects ›" (only when Projects are on). Use the sidebar type scale (13/15 px). Keep ⌃1–⌃9.
*Owner:* `core/frame.js`, `views/_shared/opus.switcher.js`.

**2. "Just a browser" still shows Projects.** Frame plus 03/d. The Project menu says "Just a browser · Show Projects" (`S/walk/3-project.png`). On the same screen there is a compass row, a Project Home titled "Halden onboarding redesign", "Other Projects" chips, and the Project palette from #1. New tab opens that Project Home again (`S/walk/6-newtab.png`).
*Why:* this breaks the rule that off means gone. The person picked "Tabs and an address bar" on day one, then gets a Project dashboard on every new tab.
*Fix:* when the level is Just a browser, hide the compass row, the Project palette and the Project parts of Home. New tab shows a plain start page. The single way back is "Show Projects" in the Browser menu (Reach).
*Owner:* `core/frame.js`, `core/views.js`, `views/project-ops/project-ops.d.js`.

**3. Three top bars, three styles, and the page jumps.**
- 01/g offered: "Dunton isn't your default browser. **[Make it]** Not now". 17 px text, filled pink button (`S/01-default-browser.g.offered.sidebar.1440.png`).
- 13/a first-use: "You opened the Project Q1 hiring. It has no space yet. Choose a space · Not now". 13 px text, text buttons on the right.
- 14/d launch: "✓ 12 tabs back in 3 windows · 2 tabs need you ▾ · Undo · Next time ▾". A third style.
All three sit in the empty title-bar strip and push the page card down by 40 px.
*Why:* the same idea looks different three times. Safari keeps one banner style. Arc keeps the window chrome still.
*Fix:* make one Notice component. It sits inside the page card's top edge, so the card never moves. It uses 13 px text, one filled button and one text button. Word the button in full: "Make Dunton the default", not "Make it".
*Owner:* `core/frame.*`, with the 01/g, 13/a and 14/d views calling it.

**4. "This Project has no space yet" is asked two ways.** 13/a shows it as a top bar (see #3). 40/a shows it as a floating card: "Talk: local-first browsers has no space yet. Which Profile should it browse with?" (`S/40-space-binding.a.no-space.sidebar.1440.png`). In 13/a nothing in the sidebar says "Q1 hiring", so "You opened the Project Q1 hiring" points at nothing you can see.
*Fix:* use 40/a's chooser for both. Anchor it to the sidebar Project row and show the new Project name in that row right away.
*Owner:* `views/project-ops/project-ops.a.js`, `views/identity/identity.a.js`.

**5. The Project has no clear home in the sidebar.** Frame, 17/e, 14/d, 03/d.
- The sidebar shows a bare compass icon with "···" on its own row, and no name (`S/00-first-run.a.shape.sidebar.1440.png`).
- The Project's status lives in a bar at the bottom of the page card: "Halden onboarding redesign · 1 decision waits for you. Open ⌘J" (`S/17-workbench.e.rest.sidebar.1440.png`).
- Its saved pages live on a third page, the Working Set (14/d ws). That page lists the same 5 tabs already in the sidebar, then offers "Open 6".
*Why:* there are four places for one idea. Arc and Zen make the space the sidebar's own header.
*Fix:* see Big move B.
*Owner:* `core/frame.js`, `views/_shared/*.workbench.js`, `views/project-ops/project-ops.d.js`.

**6. Five verbs for "go back to my work".** 03/d says "Resume ↵". 14/d says "Open 6". 40/a says "Open window". 17/e no-project says "Open Halden onboarding redesign". 41/d says "Open General · Studio".
*Fix:* use "Resume" when it goes back to where you were, and "Open" for a space that has nothing to resume. Add both to the SYNTHESIS § 4 table.
*Owner:* each view file listed.

**7. Two "which Profile?" pickers that look nothing alike.**
- 12/g: "Sign in to figma.com with which Profile?" (`S/12-create-profile.g.offered.sidebar.1440.png`). 18 px rows, no icons, no emails. The first row has a pink box around it, which is box-in-box. There is a "Cancel" row.
- 40/a: 14 px rows with a Profile icon and an email. "esc nothing changes".
Neither picker is anchored to anything; both float over the top-left of the page.
*Fix:* one picker. Each row has the Profile icon, the name and the email. The selected row gets a tinted background, with no outline. Esc cancels, with no Cancel row. Anchor it to the address field when the question is about a site (12), and to the Project row when it is about a Project (40).
*Owner:* `views/identity/12-create-profile.g.js`, `views/identity/identity.a.js`.

**8. "Where should tabs go?" has four choices that a person cannot tell apart.** 00/a frame (`S/00-first-run.a.frame.sidebar.1440.png`).
- "Vertical tabs: Tabs go down the side" and "Sidebar only: Tabs live in a sidebar" read as the same thing.
- The Tab strip and One row icons are identical.
- The footnote "For all Profiles." breaks § 4, which says "Everywhere".
- The selected card has a pink ring outside a dark border, which is box-in-box.
*Fix:* keep three choices (Tab strip, One row, Sidebar). Change the real frame behind the page while the person hovers or arrows through them, the way Arc shows its layout picker. Use one 2 px accent ring. Drop the footnote, because a value set Everywhere shows no caption.
*Owner:* `views/arrival/arrival.a.js`.

**9. Shape copy still describes the tab strip.** 08/d (`S/08-shape.d.settings-mixed.sidebar.1440.heaviest.png`). It says "Threads appear in the tab strip next to your pages". In this layout there is no tab strip. Its scope line reads "For Studio. Every Studio window changes at once."
*Fix:* "Threads appear in your tab list, and in each Project under Threads." For the scope line: "Only in Studio." Also 08/d project: change "This Project only. Studio sets the limit." to "Only in this Project. Studio can turn it off for all."
*Owner:* `core/settings.js`, `views/arrival/arrival.d.js`.

**10. Internal pages wear a stranger's favicon.** Frame. Home, Shape, Profiles and the first-run questions all show the same orange "C" tile as the site tab "KYC vendor comparison" (`S/03-home.d.reentry.sidebar.1440.png`). New tab adds a second identical "Home" row (`S/walk/6-newtab.png`), and the address field does not take focus.
*Why:* you cannot tell Dunton's own pages from a site's. Chrome, Safari and Arc all focus the address field on a new tab.
*Fix:* give internal pages Dunton's own mark. New tab focuses the address field. A new tab replaces an unused Home tab instead of stacking a second one.
*Owner:* `core/frame.js`, `core/views.js`.

**11. The Project drawer shows up as a tab, and shows system words.** 17/e (`S/17-workbench.e.open.sidebar.1440.png`).
- The highlighted sidebar row is "Halden onboarding redesi…" with the "C" tile. The page shown is Figma, and the address field is empty. The person cannot tell which tab they are on.
- The picker says "Keep in Halden onboarding redesign", "Views in this space", and "Two separate checks: Browser core · can read every chosen View / Runtime · this Project accepts web sources".
- The saved message says "rcpt-9a52 · Browser core ✓ · Runtime ✓".
*Fix:* the drawer is not a tab, so the Figma tab stays selected and its URL stays in the address field. Use § 4 wording: "Save to Project", "tabs". Show codes and check names only in the log. Saved: "Saved Onboarding v3 · Flows to Halden onboarding redesign. Undo".
*Owner:* `views/_shared/*.workbench.js`, `core/frame.js`.

**12. Wording that breaks § 4.**
- 17/e no-project: "General · Studio". It should be "Studio · General".
- 13/a restore: "Back in Halden onboarding redesign, Halden onboarding on Studio". This is read aloud only. The sighted person gets no feedback at all that the Project changed (`S/13-activation.a.restore.sidebar.1440.png`).
- 01/g settings: "General of the Profile I used last". It should be "General of your last Profile".
- New-tab hint: "Use the palette over my page instead".
- 42/a: "Kept in Studio only". It should be "Only in Studio".
*Fix:* reword each one. For 13/a, also show the Project name in the sidebar Project row (Big move B), so that switching gives visible feedback.
*Owner:* `core/settings.js`, `core/views.js`, `views/project-ops/project-ops.a.js`, `views/arrival/arrival.a.js`.

**13. The Browser menu hides as faint dots on the second row.** Frame. The only main menu ("···", which holds History, Settings, Spaces and Profiles) sits at about 40% opacity at the end of the compass row (`S/walk/4-menu.png`). People look for it beside the back, forward and reload buttons.
*Fix:* move "···" to the top control row, after reload, at full ink.
*Owner:* `core/frame.js`, `core/frame.css`.

**14. Two Profiles share one icon.** 41/d many-profiles (`S/41-profile-groups.d.many-profiles.sidebar.1440.png`). "Studio" and "Northwind Freight" have the same pink tile. Profile colour is the only cue in the sidebar row, so two Profiles with one colour can be confused.
*Fix:* give each new Profile the next free colour, and warn when a person picks a colour that is already taken.
*Owner:* `views/identity/identity.d.js`.

**15. Home's second button is a riddle.** 03/d. "Resume ↵" sits next to "Pictures ▾". Nobody can say what Pictures does. "All Projects" wraps to its own line at 1024 (`S/03-home.d.reentry.sidebar.1024.png`).
*Fix:* drop the Pictures toggle from Home. The preview can live in Settings › Appearance. Put "All Projects" at the end of the chip row as a chip.
*Owner:* `views/project-ops/project-ops.d.js`.

## 2. Three big moves

**A. One identity row, one switcher.** Today the top of the sidebar holds three stacked things: the Profile·space row, a bare compass row, and faint "···". Each one opens something you don't expect.
Make it one row: Profile colour, then space name, then the Project name when Projects are on. It opens one anchored menu in the sidebar type scale: current item checked, this Profile's spaces, Projects, then Other Profiles. The Browser menu moves up to the control row.
This fixes #1, #4, #12 and #13 at once, and puts the "where am I" answer in one place, as Arc does.

**B. In the sidebar layout, the Project is the sidebar.** With Projects on, the tab list sits under a Project header: name, plus a quiet "1 decision" count. That list is the Working Set. Saving a page is dragging it there, or using "Save to Project". The drawer (⌘J) opens from the header, not from a bar at the bottom of the page card. Home and the restore page then show only what is not already in the sidebar.
With Projects off, the header and every Project surface are gone.
This removes three duplicate surfaces (#5) and makes switching Projects visible (#12).

**C. One notice, one picker, one type scale.**
- Build one Notice component (#3).
- Build one anchored Picker that every Profile and space choice uses (#4, #7).
- Lock the frame and overlays to three sizes: 13 px for lists and sidebar, 15 px for menu headings, 24 px for page titles. Today the overlays use 13, 14, 17, 18, 20 and 24 px.
- Use one selected style, a tinted row with no outline.
Most of the "busy, inconsistent" feeling the founder named comes from these components drifting apart, not from any one screen.

## 3. Keep

1. **42/a Bring over.** Plain counts ("412 bookmarks and folders"). The risky items are opt-in. The summary is honest: "Writes 412 bookmarks and 6,300 history pages into Studio. Nothing else." Results go item by item, with "Retry this one" and the reason ("Quit Chrome first").
2. **03/d re-entry line.** "You left at 13:20 on Onboarding v3 · Flows" plus "Since you left · 13:20 → 15:20 Andrei P. wrote…". It is the best "where was I" moment in the set. Its runtime-down state degrades honestly: "Resume and browsing still work."
3. **The three-level Shape question** ("Just a browser / Browser and Projects / Projects and AI"). The per-Project "From Studio / Off" rows in 08/d are good too. The model is right. It only has to be obeyed by the frame (#2).
