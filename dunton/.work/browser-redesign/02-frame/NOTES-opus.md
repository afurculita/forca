# 02 · Browser frame · Opus variants

Territory: **Challenge**. All three drop the sidebar-only shell. Each puts back, forward, reload and a resting address where every browser keeps them. Each brings in Dunton's survey language: contour paper marks what Dunton owns (Project, Threads), hatching marks Run territory, and the datum rule closes the chrome and shows load progress.

## What the current design gets wrong

1. The sidebar-only shell removes the tab strip, the toolbar and the resting address, which are what a switcher looks for first. It then needs a "first-run ghost-bar echo" to make up for it · Jakob · § UX laws (Jakob), § Boundaries "No configuration resurrects a resting toolbar".
2. There is no resting address. The origin is a small third fact in a sidebar masthead, and the most-clicked chrome target in every browser exists only after ⌘L · Jakob + Fitts · § Required states "Palette summoned … no resting text field".
3. "Permanent type-to-navigate" takes keystrokes from pages that use single-key shortcuts (Gmail j/k, GitHub g i, YouTube k). Here it fires only while focus is on the chrome · Jakob (in-page behaviour must stay untouched) · § Required states "Palette summoned", § Focus/accessibility.
4. Identity sits as a text stack in one corner. The rest of the window looks the same in every Profile, so with three windows open nothing at the edge of vision tells Studio from Halden (client) · Von Restorff, peripheral recognition · § Identity and route, B2 option C.
5. The lease shares the provenance surface with origin and route, so the highest-stakes state competes with ordinary facts. Nothing marks the Views the Run itself opened · B10 constraint, proof gate B · § Required states "Lease active".
6. Runtime health shows only "when degraded", so "fine" and "not checked" look the same, and the two independent verdicts are never seen side by side · authority rule (show both verdicts) · § Visible content, zone 4.

## Variants

### D · Strip and omnibox (`d-strip-omnibox.html`)
- **Idea:** Chrome's two rows, kept exactly where muscle memory looks, with Dunton built in:
  - The omnibox begins with who you are: `[S] Studio › Halden onboarding │ 🔒 withpersona.com /pricing`.
  - The Project is always the first tab.
  - Threads are a labelled tab group on survey paper.
  - A lease is Chrome's "controlled by automated software" infobar, turned into a real instrument with Revoke.
- **Borrows from / beats:**
  - Chrome: identity sits at the start of what you type, not as a tiny avatar top-right. Its infobar has a × that does not stop anything; ours names Run, Profile, scope and time, and has Revoke. Its tab groups now mean something: Threads, and the Run's own Views.
  - Fable B: no sidebar at all, so the reluctant switcher meets nothing new. The palette drops down from the address like an omnibox.
- **Fixes:** 1, 2, 3, 5, 6. Problem 4 is only partly fixed: the tint shows only in the omnibox identity segment.
- **Trade-off:** horizontal tabs truncate early. With just 6 Views at 1440, titles show about 12 characters. Past about 15 Views you depend on the "All Views" list. Two rows cost about 97 px of height.
- **Keys:** click the address or type a letter → Go palette (URL selected) · ⌘K Knowledge · Tab switches mode · ↑↓ ↵ esc · ⌘J or click the Project tab → workbench · esc returns to the page · ⌥⌘. revokes · ⌘1–9 · ⌘[ ⌘] · ⌘R.
- **States:** default · palette (Go, "onfido") · lease (infobar + `r-412` tab group with hatched tabs + "What it did" card) · runtime-down · overflow (16 Views + All Views list with filter) · general ("No Project" in the Project tab's place) · workbench (Project tab active) · Thread View (address shows Thread register) · route announced (card from the identity segment).

### E · Profile frame (`e-profile-frame.html`)
- **Idea:** the window's own material belongs to the Profile.
  - Studio's frame is a magenta survey sheet, Personal's is teal, Halden's is violet. The page sits in it like a map in its mat.
  - A full-width top bar carries a large identity plate: shaped mark, Profile name and account, `/` space name and Project. The real address field sits beside it.
  - Edge-style vertical tabs below have two-line rows (title + host) and Thread rows on paper.
  - A lease changes the material itself: the whole frame turns to hatching, the survey sign for a restricted area.
- **Borrows from / beats:**
  - Edge vertical tabs: two-line rows keep titles readable, and pinned Views become tiles.
  - Arc spaces' colour: ours is a 10% wash with name + shaped mark, so it passes greyscale and stays calmer.
  - Fable A: the identity plate is 32 px and named, not an 11 px letter tile. The address is a real field, not a masthead line.
  - Fable B: the same Jakob layout, plus identity you feel across many windows.
- **Fixes:** 1, 2, 3, 4 (fully), 5 (the strongest: material + top-bar chip + column card + hatched Run rows), 6.
- **Trade-off:** the most chrome of all six (58 px bar + 256 px column; rail at 960). The tinted frame can read as decoration (B2-C's stated risk), so the tint must stay at or below 10%. Colour carries mood, not meaning.
- **Keys:** as D. The address opens a centred palette over a dimmed page. ⌘J opens the workbench sheet over the page; esc or the scrim returns.
- **States:** default · palette (Knowledge: Find / Change / Ask, Project named) · lease (hatched frame, chip with Revoke, column card with a countdown meter, Run rows) · runtime-down · overflow (filter + 16 rows) · general · workbench (central sheet) · Thread View · route announced. Narrow: the column becomes a favicon rail, and the plate keeps mark + Profile + space.

### F · One row (`f-one-row.html`)
- **Idea:** Safari's compact tabs, fixed, on glass.
  - One 54 px row holds identity (`Studio Profile / Halden onboarding`), back and forward, and the tabs.
  - The active tab is the address and always shows the host, never only a title.
  - Tabs keep their place; overflow goes to a counted `+N` that opens a grid of the space's Views.
  - Under a lease, the datum rule becomes a full-width violet countdown that shrinks to expiry.
  - The workbench is a companion sidecar that stays open while you change tabs.
- **Borrows from / beats:**
  - Safari compact: you can always tell the address from a tab, tabs never jump, and there is a "+N" instead of silent shrinking.
  - Fable C: Views stay visible in the row instead of behind a drawer, and the lease leaves identity untouched instead of replacing it.
  - Dia's side panel: the sidecar says it read nothing.
- **Fixes:** 1, 2, 3, 5, 6. Health is quiet when fine: icons only, and the word "Runtime off" appears exactly when it matters.
- **Trade-off:** the tightest of the six. At 1440 inactive tabs show only about 6 characters, and at 960 two Views fold into "+2". Icon-only health relies on the tooltip until something fails.
- **Keys:** as D. Clicking the active tab turns it into the input with the palette under it. "+N" opens the grid with a filter. ⌘J toggles the sidecar.
- **States:** default · palette (Go, in the tab) · lease (chip + Revoke + open lease card + violet rail + hatched Run tabs) · runtime-down · overflow (grid of 16) · general · workbench (sidecar) · Thread View · route announced.

### Shared decisions (D, E, F)

- **Profile marks are shaped** as well as lettered and tinted: Studio = rounded square, Personal = circle, Halden (client, managed) = shield. Shape + letter + name survive greyscale.
- **Two verdicts, always:** "Browser ✓ · Runtime ✓". Clicking opens both checks with what each covers. When the Runtime is down, the card follows: what failed → what is still safe → Retry / What failed. The Project control shows "Paused".
- **Threads:** thread glyph, continuation dot, the person's title, and a monochrome provider badge (hidden on narrow tabs so the title wins). Closing a Thread View prints a receipt: "Thread … is still in the Project".
- **Keep vs Bookmark** are two buttons beside the address (Keep in Project, Bookmark to Library). Each prints a receipt-tape confirmation, as does Revoke ("revoked · r-412 stopped at 15:20").
- **Route announced:** the card shows both Profiles' marks, the rule, the window it went to, and three actions: "Go to that window", "Undo: open here as Studio", "Dismiss". A deliberate space switch from the spaces popover is silent.

## My pick

**E · Profile frame** should win. It is the only frame where identity is felt in the periphery of every window, not read from a corner. Its lease is impossible to miss even in greyscale, because the material itself changes. Its two-line vertical rows keep titles readable where D's strip truncates them at only 6 Views. It still keeps every Jakob anchor (nav, address, tabs list, settings) where people expect them.

It should steal two ideas from D:
- The identity prefix inside the address field, so who you are sits at the start of anything you type.
- The Project as the first, fixed entry (top of the column, with its attention word and ⌘J), replacing the separate Project button.

From F it should take the health rule: quiet icons when fine, named words when not.

If the founder weights the ten-second switcher test above everything, D is the honest alternative. It beats Fable B on familiarity and on the lease.
