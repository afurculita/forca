# Blind review · browser-basics · fable

Felt line order: (1) what for · (2) press first · (3) heaviest · (4) squint blobs · (5) score · (6) delete.

## 04-browsing/g
- quiet `rest`: a browser on a Figma file · the address bar · the page's dark sidebar; the chrome has nothing heavy · 2 · **2** · "Studio ·" pill, unlabelled project icon
- task `site-controls`: a per-site card for figma.com · "Blocking on this site: On" · the card title "figma.com · Studio Profile" · 3 · **3** · "Same as default" x2, "Close"
- confusion: "Studio Profile" in the card title vs "Studio ·" pill in the toolbar; "Same as default" (default of what?). Star is "Bookmark to Library" here, "Bookmark this page" in /d.

## 04-browsing/d (cold: keyboard only)
- quiet `navigation`: same shell as g · address bar · page sidebar · 2 · **2** · same two deletes
- task `permission`: figma asks for the microphone · "Allow microphone" · the magenta Allow button · 3 · **3** · "Microphone · Ask · Same as default", "Other Profiles will ask again"
- cold broken-site: PASS. ⌘L, Shift+Tab lands on Site settings, Enter opens the menu with focus on "Blocking on this site", Enter. Status "Blocking is off on figma.com" + Undo. Scope figma.com in Studio. Conf 5.
- cold permission: PASS, barely. Focus starts on the page; first Tab goes to the tab strip; 12 Tabs reach "Allow microphone". Status "figma.com can use the microphone, in Studio". Conf 4. Fix: the prompt must take focus.
- cold popup: PASS. 11 Tabs to "Open it", Enter; a new tab "Share Onboarding v3" opens; nothing saved. Conf 4.
- confusion: fine print "Microphone · Ask · Same as default" reads as three unrelated words. Site-settings here is a menu; in /g it is a card.

## 05-extensions/d (cold: 65 years old, 1024)
- quiet `list`: Studio's extensions page · the 1Password switch · three magenta toggles · 4 · **3** · "Built into Dunton" section, "A space can't have its own. Personal and Halden have theirs.", "Brought from Chrome."
- task `install`: a dialog to add Grammarly to Studio · "Add to Studio" · the dialog · 2 · **3** · the six-space sentence, "Personal's window came forward"
- cold on-site: FAIL. Site settings > "Extensions on figma.com" > "Never on this site". Right click, wrong expectation: I wanted one extension off, the rule turns off all extensions on figma.com in Studio. "When I click the extension" names no extension. Conf 3.
- confusion: the install dialog says "Add to Studio?" while the window says "Personal · General"; which profile am I in? "Turned off by Dunton" vs the switches. Built-ins listed with ticks that do nothing.

## 60-history/d (cold: keyboard only)
- quiet `attributed`: Studio's history, by day then by space · "Search history" · the heading line "Studio's history · All spaces" · 2 · **4** · "No space recorded", "Shared by its 4 spaces…", the per-space sub-headings
- task `space-filter`: history filtered to Halden onboarding · a row · the heading · 1 · **3** · "This shows where you opened each page…", "(captured as a finding)", "Clear history…" at the foot
- cold clear: FAIL. 14 Tabs reach "Keep history for: Until I clear it", Enter opens a menu (Until I clear it / 90 / 30 / 7 days). Down arrow does nothing (1 wrong turn); Tab Tab Enter picks 30 days, status + Undo. Scope Studio only ("Personal and Halden aren't touched"). Conf 3.
- confusion: "No space recorded"; "captured as a finding"; "Keep history for" sits inside the "Clear history" box, so keeping and clearing look like one action.

## 61-downloads/d (cold: 65 years old, 1024)
- quiet `complete`: Studio's downloads page · a file row · the heading with four controls in one line · 1 · **3** · "Same as default", "Shared by its 4 spaces…", "saved to Downloads" out of the heading
- task `progress`: the downloads popover · "Show in Finder" · the popover · 3 · **2** · "Studio ·" prefix, "⇧⌘J"
- cold list: PASS. "Downloads" (Save downloads to) > "Ask each time". Status "Studio saves downloads to: Ask each time"; heading tail flips "Same as default" to "Studio only". Scope Studio, all 4 spaces. Conf 4.
- confusion: "Studio only" after the change (only Studio asks? or only this space?); "The Project's folder" option means nothing to a newcomer.

## 62-library/d (cold: keyboard only)
- quiet `placement`: a bookmarks side panel beside a Linear issue · "Search your bookmarks" · the panel header · 2 · **3** · "The same in all 4 Studio spaces.", "Tidy up: 2 links don't open · 1 saved twice", "2 pages"
- task `save`: the bookmark-saved popover · "Done" · the magenta Done · 2 · **2** · "saved to your Studio profile", "More"
- cold panel: PASS. 11 Tabs reach "Your bookmarks menu", Enter, Enter on "Find bookmarks as I type an address". Status "Bookmarks won't show as you type an address" + Undo. Scope Studio. Conf 4.
- confusion: a "Collection" and a "Note" sit among bookmarks; "Research › Competitors" then "Research" as two folders.

## 63-bangs/d (cold: Arc user)
- quiet = task `typed`: the address bar reads "!w octopus" as a Wikipedia search · Enter · the highlighted card with three inline buttons · 2 · **4** · "Pin !w", "Turn off !w", "pinned by you"
- cold unknown-bang: FAIL. ⌘K opens suggestions with "Search with Google · Change"; Change opens Google/DuckDuckGo/Kagi/Ecosia; picking DuckDuckGo (click or keys) changes nothing (1 wrong turn). From the typed "!wz" row, "Search with: Google" > DuckDuckGo works: "Studio searches with DuckDuckGo now". Conf 2.
- confusion: "pinned by you" next to a "Pin !w" button; two different "Change search engine" controls; "opens here, in Halden onboarding".

## 70-lens/d (cold: Chrome newcomer)
- quiet = task `rendered`: reader mode of a Wikipedia article in its own tab · "Aa" · the outlined "Return to original" · 2 · **3** · "Closes when you leave the page. Nothing is kept unless you keep it.", "Rearranged by Dunton", "in Halden onboarding · Studio"
- cold too-bright: PASS. "Reader mode colours" > Dark. Status "Reader mode colours: Dark, in Studio" + Undo. Scope: reader mode in Studio. Conf 4.
- confusion: three lines of meta before the article; "Split" with no object; "Like the page" as a colour option.

## 70-lens/g
- quiet `quiet`: a normal Wikipedia tab · the page · the article title · 1 · **2** · "Studio ·" pill, project icon
- task `rendered`: the article re-set in place with one row of plain actions · "Return to original" · that outlined button · 2 · **2** · "Capture", "Open beside original"
- confusion: "Capture" (capture what, to where?).

## Verdicts
- 04-browsing: ship **/d** after fixes (prompt takes focus; drop "Same as default" fine print; one star label). /g ship after the same fixes; its site card is weaker than /d's menu.
- 05-extensions/d: **refuse** (install dialog names a profile the window is not in; "Never on this site" kills every extension when I asked about one).
- 60-history/d: **refuse** (per-space sub-headings make a 4; arrows dead in the keep menu; keep hidden inside clear).
- 61-downloads/d: ship after fixes (break the heading-of-buttons into a heading and one settings line; rename "Studio only").
- 62-library/d: ship after fixes (drop the tenancy line; move "Tidy up" into the menu).
- 63-bangs/d: **refuse** (contradictory "pinned by you"/"Pin !w"; the ⌘K search-engine menu is dead).
- 70-lens: ship **/g**. /d ship after fixes (cut the three meta lines).
- Disagreements: reader mode is its own tab in 70-lens/d but in-place in 70-lens/g; the site-settings button opens a card in 04-browsing/g and a menu in 04-browsing/d and 05-extensions/d; the star is "Bookmark to Library" in /g views and "Bookmark this page" in /d views; "Same as default" flips to "Studio only" in downloads but to "in Studio" in status lines elsewhere.
