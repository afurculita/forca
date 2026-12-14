# browser-basics: blind full review, opus

Felt answers: for / press first / heaviest / blobs / score / delete. Quiet and task are the same state on 05a, 60a, 61a and 63a, so they get one row. 960 changed no rating. Scale: overlays use the overlay column.

## 04-browsing/g
- **rest:** view a Figma file in a normal browser / address bar / the page's black side panel, not the browser / 2, both from the page / **2** / dangling dot after "Studio".
- **site-controls:** settings for figma.com / "Microphone for this site: Ask" / the card / 1 / **2** / "Same as default" twice.
- **Cold (Chrome newcomer):** blocking **fail** (0 wrong turns, confidence 3). Microphone **pass** (5). Pop-ups **pass** (4). Scope and Undo are right in all three.
- **Confusions:** "Blocking on this site: On" never says blocking what; it can read as "this site is blocked". "Same as default": default of what. "Pop-up blocked" and "Keep blocked" are fine.
- **Two surfaces for one thing:** the toolbar icon opens a menu headed "figma.com · in Studio" with toast "Blocking is off on figma.com". The other surface is a card headed "figma.com · Studio Profile" with status "Off · figma.com · Studio Profile".

## 05-extensions/a
- **list:** turn Studio's extensions on or off / a switch / the pink switches / 2 / **3** / "Built in · cannot be removed" x3; "Used in every Studio space" line.
- **Cold (Arc user):** **fail**, confidence 2. ⌘K "extensions" gives "Extensions on this site: When I click the extension". Enter opens the top of Settings, and the Extensions section there is empty. Back on the page, the line works: "Never on this site", status, Undo, line updates to "figma.com only".
- **Confusions:** "Extensions on figma.com: When I click the extension" is half a sentence, says nothing about reading the site, and does not look pressable. "this site" on an internal page with an empty address bar. "Why" is fine.

## 60-history/a
- **rest:** find a page I visited in Studio / "Search history" / title / 1 / **3** / repeated "In ..." and "Not in a space" headings; row dots.
- **Cold (Chrome newcomer):** **pass**, 2 steps, confidence 4. "History is kept for 30 days in Studio", Undo; header becomes "30 days · Studio only".
- **Confusions:** the options menu has no title: "Until I clear it · Same as default" with nothing saying what is kept (Settings says "Keep history for"). "30 days" does not say if older history goes now or if Undo brings it back. "Not in a space" comes four times in two days because headings follow time order.

## 61-downloads/a
- **rest:** see Studio's downloads / "Retry" / title, then progress bar / 2 / **3** / "Today and earlier"; dots on the running file.
- **Cold (Arc user):** **fail**, confidence 2. ⌘K "downloads" finds "Save downloads to: Downloads" but lands at the top of Settings, not on the row. The line on the page works, but the toast has no scope; the line then says "Studio only".
- **Confusions:** "Downloads go to the wrong folder" has no answer: the choices are "Downloads", "The Project's folder", "Ask each time". There is no choose-a-folder. Which Project? Toast capital: "go to The Project's folder". "Today and earlier" says nothing. "Cancel", "Retry" and "Remove" float at different places. "Remove" a failed file: from the list or from disk?

## 62-library/a
- **browse:** Studio's bookmarks / a bookmark, but "Remove" pulls first / title / 2 / **4** / "Keep one"; "Not reachable since 12 Oct" with "Remove"; second "Halden" heading.
- **save:** confirm the bookmark / "Done" / "Done" with its ring / 1 / **4** / "saved to your profile"; "Read later"; "Add a note".
- **Cold (Chrome newcomer):** **fail**, 2 steps, 0 wrong turns, confidence 3. Toast "The address field no longer suggests bookmarks" has no scope, so I would say the whole browser. "Studio only" shows only if I reopen the menu.
- **Confusions:** folders repeat and are out of order: "Halden", "Reading", "Halden". The same PDF shows twice. A note sits in the list under "Halden". Menu header "On · Same as default": on what. In the save popover, "Bookmarked in Research › Competitors — saved to your profile" breaks into four cramped columns at 1440 and 960, "Done" drops onto its own line, and "Remove" sits by the folder.

## 63-bangs/a
- **typed:** shows where "!wiki" will search / Enter / the card / 1 / **3** / "built in"; "Pin"; "Same as default".
- **Cold (65 years old, 1024):** **fail**, confidence 3. "Search with Google · Same as default" looks like plain text at rest, though the address dropdown shows a real "Change" for the same line. Picking DuckDuckGo works: "Studio only", Undo.
- **Confusions:** "Pin" pins what. "Turn off" turns off what ("!wiki is off" only afterwards). "Search normally" and "Search with Google" sit two lines apart. "built in" wraps and leaves "in" alone on a line.

## 70-lens/g
- **quiet:** read an article / "Read" in the page nav / the title / 1 / **2** / nothing, but the fixture is wrong (below).
- **rendered:** read Octopus in Reader mode / "Return to original" / the ringed button / 2 / **3** / "Open beside original"; ring at rest; "en.wikipedia.org".
- **Cold (keyboard only):** **fail**, confidence 2. Tab, Enter opens "Reader mode colours", focus stays on the trigger, and Tab leaves for "Contents", "Capture", "Open beside original". Enter there opened the split by mistake. Dark is 9 keys. Arrows do nothing. First focus is "Return to original", so Enter on arrival leaves the view.
- **Confusions:** quiet has a blank address bar on Wikipedia, tab "Native Lens Views", and no Reader button in the toolbar. Rendered opens a second tab. Status "Reader mode colours: Dark" has no scope; only the panel says "Studio only".

## Where the views disagree
- **Where a page setting lives:** a sentence line on 05 and 61, hidden dots beside the title on 60 and 62. Pick one.
- **Scope after a change:** "in Studio" (60, 63), "figma.com · Studio Profile" (04 card), "on figma.com" (04 menu), nothing (05, 61, 62, 70). The profile is "Studio", "Studio Profile", "Studio only".
- **Menu headers:** value with no subject on 60, 61, 62, 63, while Settings names the subject.
- **⌘K:** "extensions" and "downloads" open the top of Settings instead of the row. The ⌘K wording "this site" has no site on these pages.
- **Toolbar:** hollow star "Bookmark to Library" on 04 and 70, filled star "Bookmark this page" plus Reader and Downloads on the rest. The filled star and Reader show on internal pages with nothing to bookmark or read.
- **Tab titles on internal pages are spec names:** "Extension compatibility and management", "Project-aware history", "Project-aware downloads", "Profile Library and bookmarks". Should be Extensions, History, Downloads, Bookmarks.
- **Reaching these pages:** the browser menu has only New tab, New window, text size and Settings; no History, Downloads, Bookmarks or Extensions. ⌘Y does nothing on 04. The only other route I found is ⌘K, which lands in Settings.

## Verdicts
- **04-browsing:** ship g after named fixes: say what "Blocking" blocks; one site-settings surface with one scope wording.
- **05-extensions:** ship a after named fixes: ⌘K lands on a real site-access row; rewrite the line as "Can read figma.com: when I click"; make it look pressable.
- **60-history:** ship a after named fixes: title the options menu; say what happens to older history; merge the repeated headings.
- **61-downloads:** ship a after named fixes: add choose-a-folder; name the Project; scope in the toast.
- **62-library:** refuse a: the save popover layout is broken, repairs are mixed into the list, and the toast has no scope.
- **63-bangs:** ship a after named fixes: visible "Change" as in the address dropdown; name what "Pin" and "Turn off" act on.
- **70-lens:** ship g after named fixes: move focus into the colours panel; arrows between colours; fix the quiet fixture and the Reader entry.
