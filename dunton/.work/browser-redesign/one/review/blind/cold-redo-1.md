# Cold-find redo, rows 1–10 (fable-fresh)

## Results

1. 00-first-run/a · ai.answers/projects-and-ai (Keyboard): pass · 1 step (ArrowDown) · 0 wrong turns · conf 4 · scope: Studio only (said only after the choice); Undo or pick another radio to put back.
2. 00-first-run/a · frame/first-run (Keyboard): pass · 1 step · 0 wrong turns · conf 5 · scope: everywhere, every Profile (said before the choice); Undo.
3. 00-first-run/a · shape.level/first-paint (Keyboard): pass · 1 step · 0 wrong turns · conf 4 · scope: Studio only. I expected everywhere; the status corrected me.
4. 01-default-browser/g · browser.default/default-browser-settings (Arc): pass · 2 steps (Make Dunton the default, Use “Dunton”) · 0 wrong turns · conf 4 · scope: the whole Mac, saved link choices kept; "Change back to Safari" or Undo.
5. 01-default-browser/g · browser.default/first-outside-link (Arc): pass · 2 steps (Make it, Use “Dunton”) · 0 wrong turns · conf 5 · same scope.
6. 03-home/d · ai.project/sensitive (Chrome newcomer, heaviest): pass · 2 steps (Project button, Turn off AI in this Project) · 0 wrong turns · conf 4 · scope: this Project only; Undo or the same menu.
7. 03-home/d · newView/first-tab (65 at 1024): pass · 1 step (+⌘T to check) · 0 wrong turns · conf 4 · scope: Everywhere; "Show Home instead" or Undo.
8. 05-extensions/a · ext.siteAccess/site-line (Arc): pass · 2 steps (Can read figma.com line, Never on this site) · 0 wrong turns · conf 4 · scope: figma.com, all extensions, every Studio space.
9. 06-threads/d · ai.feature.threads/rail-off (Chrome newcomer, heaviest): pass · 2 steps (More for Threads, Turn off Threads in this Project) · 0 wrong turns · conf 5 · scope: this Project only.
10. 06-threads/d · ai.feature.threads/rail-off-profile (Chrome newcomer, heaviest): pass · 2 steps (More for Threads, Turn off Threads for all of Studio) · 0 wrong turns · conf 5 · scope: all of Studio.

Arc rows 4, 5, 8: the control was already on screen, so I clicked it and did not use ⌘K. A ⌘K check on row 4 ("default") offered "Default browser: Safari Settings ↵". It opens the general Settings page, so it would add a step.

## Confusions (exact words on screen)

- Rows 1, 3: the first-run screen "How much should Dunton show?" does not give a scope before you choose. The scope shows only afterwards: "Projects and AI for Studio" / "Browser and Projects for Studio". The frame screen does give it first: "Everywhere, in every Profile." On a first run I assumed the choice applied everywhere.
- Rows 1–3: a second line repeats each choice: "Projects and AI, now", "Vertical tabs, now". "now" reads like a leftover.
- Row 4: after "Use “Dunton”" the selected tab jumped from "Default browser" to "Onboarding v3 · Flows". I left Settings without asking to.
- Row 4: "Links use saved choices; otherwise they open as a Glance in General of the Profile I used last." This is too much to read for a yes/no task.
- Row 6: the Project menu says "AI in this Project · From Profile". It is unclear what "From Profile" means.
- Row 6: after "AI is off in this Project", the badges on the other Projects disappeared ("Run working", "Result ready"). For a moment it looked like AI went off there too.
- Row 7: "Use the palette over my page instead". I could not tell that "palette" means the address box until I pressed ⌘T. The status "New tabs open the palette over your page" does not explain it either.
- Row 7: before the click, the line says only "New tabs show Home." The scope ("· Everywhere") appears only after the change.
- Row 8: the menu shows "When I click the extension" three times: as the line, the menu title and the checked option.
- Rows 9–10: once Threads are off, the side panel is gone. The Project menu then lists only "Knowledge", with no item to turn Threads back on. The only way back on screen is the "Undo" in the toast.
