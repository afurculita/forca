## Systems review (Opus): the whole place prototype

The review was finished before the restart, so nothing was lost. This is the same report again.

**Verdict**
- The parts are clear and calm. The way they connect is not. Projects can go missing with no road back, and one rule ("needs a Project", "needs Answers") gets three different answers.
- The space-label menu is the hub, and it overflows. All menus work only with a mouse.
- Most fixes are small rules that apply everywhere. They are not new screens.

I checked these by driving the current files with Playwright at 1280×720 in all four layouts. The montages in `shots/` are older than the code. For example, the Project page now says "Chats", not "Questions you asked".

### Improvements, ranked

**1. A Project that leaves your list has no way back.** (Steps 36 and 37, all layouts.) · L
- **What happens now:**
  - I made General into the Project "Cordouan visit", then chose "Stop remembering here…".
  - The sheet says "Archive or delete the work from its own page". That page can no longer be reached.
  - ⌘K "Cordouan visit" shows "Nothing matches". ⌘J does nothing.
  - The space menu offers "Make this a Project…". Typing the old name then fails with "You already have a Project called…".
  - Archive does the same to Thesis. ⌘K "Thesis" returns nothing. The only Undo is a 5-second toast, though the sheet promises "Library still finds it".
- **Fix:**
  - Library gets a "Projects" chip. It lists every Project, grouped "In a space", "Not in a space" and "Archived".
  - Each Project has "Open its page" and "Put it in a space…".
  - ⌘K finds Projects by name.
  - When the space is the Project's only one, the Stop remembering sheet says so and offers "Archive instead".

**2. Three answers to "this needs a Project".** (Plain space, ⌘D / ⌘K / ⌘J.) · S
- **What happens now:**
  - ⌘D shows a toast: "This space keeps nothing. Make it a Project…", with a button. Good.
  - ⌘K shows "New note" greyed: "Notes live in a Project", with no way forward.
  - ⌘J does nothing, with no message.
  - The "This page" list leaves out actions that do not apply, while ⌘K greys them.
- **Fix:** write one rule.
  - Lists tied to the page leave the action out (as decided).
  - ⌘K shows the row with its reason, and the row's button is the way there ("Make this a Project…", "Open Settings"), as the Agent Runs card already does.
  - A shortcut that cannot act says once why: "General is a plain space. Make it a Project…".

**3. The space-label menu overflows.** (All layouts; worst in Sidebar only.) · M
- **What happens now:**
  - At 720 px tall, Personal's menu holds 669 px of content in a 574 px box, so it scrolls.
  - "Profiles" sits below the fold, so switching Profile is hidden.
  - In Sidebar only, the menu runs 46 px past the bottom of the window.
- **Fix:**
  - Clicking the Profile half of "General · Personal" opens the Profiles list.
  - The space menu shows the current space, its sub-spaces and three recent ones, then "All spaces…".
  - Cap menu height to the window in every layout. In Sidebar, open beside the column.

**4. Menus are mouse-only.** (Space menu, Browser menu ···, lock menu, Reading view "Article ▾".) · M
- **What happens now:**
  - With focus on the space label, Enter opens the menu, but focus drops to the page body.
  - Tab then lands on the tabs. Arrow keys do nothing.
  - Only ⌘K has arrow keys.
- **Fix:**
  - On open, focus the first row. Arrows, Home and End move.
  - Esc closes the menu and returns focus to the button that opened it.
  - Give the tab hover card focus-to-open, as it already has Shift-F10.

**5. Undo is a 5-second toast, and one action has two undo styles.** · S
- **What happens now:**
  - "Reading view won't be offered on lighthouse-heritage.example. [Undo]" in one place.
  - "Reading view won't be offered on {site}. Undo from the lock." in another. Turning off "hold a link" does the same.
  - These have no undo at all:
    - "Deleted the kit…"
    - "Dismissed. It won't be proposed again."
    - "Removed from Lighthouse lenses" (a Connection)
    - "Forgot the arrangement"
    - "Forgot what Dunton counted"
- **Fix:** one rule. Every change you can reverse gets Undo in its toast, plus a place that lasts, named in the toast ("Change it from the lock").
  - Instructions gets "Show dismissed".
  - Deleting a kit or removing a Connection gets Undo.

**6. Choices about one site are spread over three places in Settings.** · S
- **What happens now:**
  - The lock menu says "All sites: Settings › Pages".
  - Pages holds "Sites with their own choices".
  - "Sites" holds permissions and "Sites a space keeps to".
  - A person who wants "what did I set for this site?" opens Sites and finds half of it.
- **Fix:** Settings › Sites holds everything about one site: Reading view, Glance, saved arrangement and permissions. The lock link points there. Pages keeps only the defaults for every site.

**7. Library's family opens in two forms.** (Browser menu.) · M
- **What happens now:**
  - Library is a panel beside the page.
  - History (⌘Y) and Downloads are tabs (`dunton://`).
  - Bookmarks opens the Library panel beside whatever tab is open, even beside History.
  - Downloads says "Show in Library", and Library's foot says "Search Downloads for…". Two roads lead to each other.
- **Fix:** Downloads and History become chips in the Library panel. "Expand" turns the whole family into one tab. The Browser menu keeps its four rows, and all of them open the same panel.

**8. "Keep" means two things.** · S
- "Keep" is the core verb for saving a page (⌘D, "Kept in…", the bookmark icon).
- It also means "leave it as it is":
  - "Keep it on" (Stop remembering sheet)
  - "Keep it in Personal" (Bank)
  - "Keep Research" (kit sheet when nothing changed)
- After this, a person will wonder whether "Keep it on" saved something. See Words.

**9. The address bar says it searches the Project, but Enter asks or searches the web.** · S
- **What happens now:** there are four placeholders:
  - "Search or type an address"
  - "Search this space or type an address"
  - "Search this Project or type an address"
  - "Search, or ask this space"
- **Why it fails:** in a Project, Enter asks the space (with Answers on) or searches the web (with Answers off). Searching what you kept is in ⌘K and Library.
- **Fix:** use two placeholders only.
  - "Search or type an address".
  - "Ask this space, search, or type an address", shown only when Ask works here.

**10. The space label is drawn four ways.** · S
- **What happens now:**
  - Tab strip and Vertical tabs: "General · Personal".
  - One row: "Personal" stacked small above the space name.
  - Sidebar only: the Project dot sits beside the Profile name, so the Profile looks like the Project.
  - Vertical tabs places the label after reload; Tab strip places it before the address.
- **Fix:** in every layout, show the space first, then the Profile. The dot always sits before the space name.

**11. "Shape" is an internal word for a Settings section.** · S
- It holds "Your kits" and "Pins".
- Kits are also saved from "Set up this space › Save as a kit…", and the two toasts word it differently: "Saved the kit…" and "Saved as the kit…".
- **Fix:** rename the section "Kits and pins". Use one toast, "Saved the kit 'X'.", with Undo and "Edit in Settings".

**12. The Stop remembering sheet does not say what happens to the Project page.** · S
- The sheet should say: "Its page leaves this space. Find it in Library › Projects." This depends on fix 1.

### Words
- "Keep it on" → "Go on remembering"
- "Keep it in Personal" → "Leave it in Personal"
- "Keep Research" (nothing changed) → "Done"
- "Search this Project or type an address" → "Ask this space, search, or type an address" (or the plain line when Answers is off)
- "Undo from the lock" → an Undo button in the toast, plus "Change it from the lock"
- Settings "Shape" → "Kits and pins"
- "All sites: Settings › Pages" → "All sites: Settings › Sites"
- "Stop remembering here…" (the open reverse verb) → "Make this a plain space…". It mirrors "Make this a Project…".

### Keep
- One "This page" list, written once and shown in four places. Actions that do not apply are left out.
- ⌘K's off rows that give a reason and a way there ("Needs Agent Runs, in Settings" plus "Open Settings"). Spread this pattern.
- The sheets that make or end something say what stays and what goes ("Nothing is deleted… 14 pages, 6 notes…").
- The Make Project toast "Its page opens with ⌘J. [Undo]". It teaches the shortcut at the moment it matters.
- The tab hover card is the same in all four layouts, and Run and Banking tabs get their own versions.

The probe scripts are `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/ux2-opus/a.js` and `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/ux2-opus/b.js`. The montages are `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/ux2-opus/m1.png` and `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/ux2-opus/m2.png`.

Cost note: the `shots/` montages came before the Chats rename, so a reviewer who trusts them reports fixed problems → regenerate the montages each time the prototype build number changes, and stamp the build number on them.
