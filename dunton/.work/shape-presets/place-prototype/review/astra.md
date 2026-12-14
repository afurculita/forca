## Verdict
The harbour, changing daylight, and responsive picture give Dunton a memorable welcome.  
It explains preferences better than what a space, Project, or saved page actually does.  
The biggest improvement is one useful rehearsal, followed by trustworthy choices and an easier way back.

## Proposals

1. **Prove that work stays.** Offer one optional sample after import or “Start fresh”: open Reading view, keep the page in a Project, close its tab, and reopen the saved page. Reveal explanations beside each action: Reading view simplifies the page; a space groups tabs and work for a topic; a Project keeps saved work; Library holds imported bookmarks. This makes the metaphor useful and makes deliberate saving clear. Add a small practice state to `sheet()` step 2 and `onClick()`; route `fresh` through it, with Continue always available. Label it “Sample”; never use personal pages. **Cost L.**

2. **Make Answers a real choice, including on the shortcut.** A person taking the quick route should still see the named Personal Profile decision. Currently `skip` silently enables `mac`. Change that branch to skip import and call `go(3)`; disclose the chosen layout beside the shortcut. In step 3, offer a clearly labelled example question and answer with its source, revealed on request. Explain when Answers acts and what the person selects for it to read. Say that adding a provider happens later; choosing the option does not connect one. Keep Off equally usable and retain Settings › Answers. **Cost M.**

3. **Make the import receipt believable.** Show the source throughout, selected totals before importing, and successful results with their destinations afterwards. Never say tabs arrived when Open tabs was unchecked. `startImport()` currently invents password approval on a timer; `finish()` forwards only bookmark/tab counts while the summary claims history/passwords too. Keep this prototype visibly labelled as a demonstration and never present simulated permission as real. Derive `sheet()` receipts from a separate result object; represent denied, failed, and skipped items plainly. **Cost M.**

4. **Let people try their window.** Give the preview two named sample tabs they can switch between; label the address field. Keep the same page visible while layouts change. This explains placement without requiring familiarity with another browser. Update `ghostHTML()`, `placeGhost()`, and `LAYOUT_CARDS`: describe where tabs and the address sit, with browser comparisons secondary. On narrow screens, place the selected preview inside the sheet instead of hiding it. **Cost M.**

5. **Make every summary choice editable.** Put “Change” beside Window, Brought over, and Answers. Today “Change something” returns only to Answers; a completed import then blocks the route back to layout. Add explicit destinations in `sheet()` step 4 and `onClick()`. Keep the completed import receipt separate from editable selections; revisiting must not replay an import. Allow returning directly to the summary. **Cost M.**

6. **Keep keyboard users oriented.** Radio groups need arrow-key selection and one tab stop; choosing a source, checkbox, or Answers option must retain focus. `draw(false)` currently replaces those controls. Update them in place or restore focus by action/value. In `build()`, `go()`, and `close()`, manage focus on entry, step changes, and return to the space button; make the covered browser inert. Announce import completion through a status region, without announcing every count tick. **Cost M.**

7. **Give the phone footer room.** In the supplied phone image, “Start fresh” and the primary action wrap awkwardly. Use one full-width primary button, then a separate Back/Skip import row, with at least 44px touch targets. Restructure the step-2 sheet body and footer; adjust `.ob-sheet` and `.ob-foot` so content scrolls without hiding actions at enlarged text sizes. Put essential feedback inside the sheet: `.ob-cap` disappears on phones. **Cost M.**

8. **Let the picture respond once, without delaying anyone.** Preserve the resting lamp at dusk; `stage(4)` currently calls `lampTo(true)` and repeats its sweep. Under reduced motion, render static arrival, departure, and closing states, disable bloom/rise/ink/sheet animations, and stop the idle animation loop. Update `stage()`, `startImport()`, `finish()`, and the reduced-motion CSS. Continue must never wait for the painting. **Cost S.**

## Words

| Current | Better |
|---|---|
| Three choices, about a minute, and you are in. | Three choices to make Dunton yours. |
| Skip, use the defaults | Skip to Answers |
| Pick the one your hands already know. | Choose where your tabs go. Try a layout below. |
| they go to Library, in no space, until you add them to one | Saved in Library. Add them to a space later. |
| Start fresh | Skip import |
| A model that runs here. | Answers runs on this Mac. |

## Do not do

- Add a glossary screen or a fourth required setup decision.
- Make people drag boats, collect rewards, or wait for animations.
- Suggest tabs are automatically saved, closed, or lost because boats drift away.
- Change the painting style or put more decorative framing around the controls.