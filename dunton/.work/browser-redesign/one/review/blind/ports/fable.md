# ports · fable · Stage 2

Felt line order: (1) what for · (2) press first · (3) heaviest · (4) squint blobs · (5) rate · (6) delete. Shots: `review/shots/full-ports-fable/`.

## 03-home/d
- reentry (quiet = task): the Project's home: where I left off and what happened since · Resume · the big grey page picture · 3 · **2** · Pictures menu, Watching tag, All Projects.
- Cold (65, 1024): `newView/first-tab` **fail**: the only control, "Use the palette over my page instead", sits below the fold at 1024×640; I do not know what a "palette" is; after the click the line reads "New tabs show The palette over my page · Everywhere" but the button still says "Use the palette… instead", so only Undo goes back.
- Cold `home.pictures/first-snapshot` **pass**: Pictures → Off, 2 steps, confidence 4; the menu never names the scope (I guessed every Home).
- Cold `ai.project/sensitive` **fail**: the labelled toolbar button "Halden onboarding redesign" opens a menu named Project with "Open Project Home" and "Show less: just a browser", no AI; the AI item is behind a faint "···" next to the heading, also named Project. Scope right (this Project only), confidence 3.
- Confusions: "palette"; "Not chosen yet"; "Same as Studio · Same as default" (two "same as"); two Project menus with different contents.

## 07-command/d
- rest: a browser on Figma · address bar · page content · 2 · **2** · trailing dot after "Studio".
- find: a search inside my Project, typed into the address bar · Enter on the first row · the highlighted row · 1 · **3** · "captured 22 Oct", "waiting for your review", the kind words "source / finding / proposal".
- Cold (Chrome newcomer) `search.engine/typing` **fail**: Change → DuckDuckGo is 2 clean steps, but the result says "Searches use DuckDuckGo in Studio"; the menu ("Google · Same as default") never said it was per space. Wrong expectation.
- Confusions: "Find · Halden onboarding redesign only, on this Mac"; a to-do ("Mark … as out of date · proposal") inside search results; typing "github.com/tess" selects "Add passkey step-up flow #418 … switches to its Window" so Enter leaves this window.

## 10-switcher/d
- quiet: a browser · address bar · page · 2 · **2** · nothing.
- open: pick another Project · Enter on the top row · the pink top row · 2 · **4** · footer sentence "Its own Window comes forward…", "!" badges, "All windows".
- No settings moments.

## 10-switcher/e
- quiet: same as d · **2**. open: same list without "All windows" · **3** · footer sentence, "!" badges, "Last opened 25 min ago".
- Confusions (both): two rows read "Halden onboarding redesign", told apart only by small grey "Bank review · Studio" vs "Halden staging · Halden"; "keeps its 6 Views on Studio, exactly as they are"; "No space yet".

## 14-restore/d
- launch: Dunton reopened my windows and says so in one bar · "2 need you" · the page · 2 · **2** · check icon, "in 3 windows".
- ws: a checklist of pages to reopen as a set · Open 6 · the MOB-88 explanation block · 3 · **4** · "✕ Browser: blocked by policy ✓ Runtime: allowed", "Nothing is written to the Project. Nothing signs in.", "Opens signed out in Studio".
- Cold (Arc) `launch/reopened` **fail**: ⌘K + "fresh" offers "When Dunton opens: Reopen my windows · Settings ↵"; Enter opens the whole Settings page at the top with "On launch" as the 7th section (4+ steps). The visible path "Next time → Start fresh" is 2 steps, confidence 5, scope right (next launch only, nothing closes, Undo).
- Confusions: "2 need you" (two what?); "12 Views back"; "Working Set"; "Captured under Halden (client)"; "Runtime: allowed".

## 15-splits/d
- split: two pages side by side in one tab · click the right page · the pricing cards (content) · 3 · **2** · bottom page-name labels, pink focus frame.
- make: choose a page to open beside this one · "Pricing · Persona" · the list · 1 · **3** · the three "…its own Window" rows, "€1,450/month".
- Confusion: the list has no visible title; "T2 apartment … Lisbon move, its own Window": does picking it bring it here or take me there?

## 15-splits/f
- columns: two pages, each with its own title bar · right column · the pink column header · 4 · **3** · column header strips (they repeat the tab), per-column ✕, "Menu for column".
- make: fill the new empty column · "Pricing · Persona" · the dashed pink column · 2 · **4** · "Pick a page" (the list is already open), the placeholder column, the "its own Window" rows. At 960 the list covers "Pick a page".
- Confusion: "Opens beside, in a column of its own" and an open list at the same time: which one am I meant to use?

## 17-workbench/e
- rest: browsing, with a one-line note that the Project wants a decision · Open · the page · 2 · **2** · ⌘J hint.
- open: the Project drawer showing the one thing that needs me · Decide · Decide · 2 · **3** (heaviest config adds "Continue in a Thread", "Set up a Run", "1 of 2": a 4) · Known tab, "Needs a decision" kicker, "asked at 14:58".
- Cold (Arc) `ai.project/sensitive` **fail**: ⌘K + "AI" matches only "Answers: On" (not this Project); Enter lands in Review Run. Visible path "··· → Turn off AI in this Project" is 2 steps, confidence 5, scope right.
- Confusions: "Answers: On" (is that AI?); "Known"; "Lower the drawer".

## 17-workbench/d
- letter: a letter from the Project about what needs me · Decide · Decide · 2 · **3** · second "Evidence", "This Project knows 6 things from 23 sources", ⌘⇧S.
- review: go through what a Run found, keep or skip each · Keep · the finding heading · 2 · **3** · "Finding · its source says so", "[S2]", "read 13:44".
- Cold (65, 1024) `ai.project/sensitive` **fail**: same two-Project-menus trap as 03-home/d; the "···" is a faint grey mark a label reader skips. Scope right, confidence 3.
- Confusions: "its source says so"; "3 left. Nothing is written until you save." next to a greyed "Save to Project" although "1 done"; "Keep it in the Project" vs "Save to Project" for the same act.

## Verdicts
- **03-home**: ship after fixes: new-tab choice above the fold and in plain words, button label flips, one Project menu.
- **07-command**: ship after fixes: the engine menu names its scope before I choose; a typed URL must not default to "switches to its Window".
- **10-switcher**: ship **e** after fixes: drop the footer sentence, lead the two Halden rows with the space name. d is e plus "All windows".
- **14-restore**: ship after fixes: launch bar as is; ws page loses the policy lines and "Working Set"; ⌘K settings rows must offer the choice inline.
- **15-splits**: ship **d** after fixes (title on the beside list, short other-window rows). **Refuse f**: placeholder column and list compete.
- **17-workbench**: ship **e** after fixes (one Project menu, ⌘K reaches "AI in this Project"). d is a fine page but hides the page I was on.
- Cross-view disagreement: 03-home and 17-workbench both have two menus named "Project" (toolbar label vs "···") with different items; 07-command changes a setting inline from the palette while 14-restore and 17-workbench palettes send me to the full Settings page.
