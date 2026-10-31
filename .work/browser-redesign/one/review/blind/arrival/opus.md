# Blind full review: arrival, reviewer opus

Each felt line gives the answers in order: (1) what it is for | (2) press first | (3) heaviest | (4) squint blobs | (5) rate | (6) delete.

## 00-first-run/g

- Quiet `first-paint`: watch this YouTube video; the address bar waits for me | address bar | black video block | 2 (dark page, white dropdown) | **2** | "Same as default"
- Task `frame`: choose where tabs go | "Start browsing" | magenta "Start browsing" | 2 (sketch row, button) | **3** | "Keep this frame", "Browser default", "Tab strip · Everywhere"
- Seen but not rated: the `shape` step has four actions in two rows ("Choose frame", "Keep browsing", "Import from another browser", "No thanks"). I scanned it twice.
- Cold, Chrome newcomer: 0 of 6 pass.
  - `shape.level/first-shape` fail. Expected Projects for this Profile. The toast says Personal, the page says "Studio Profile". Confidence 2.
  - `ai.answers/first-answers` fail. Line reads "Off · Same as Personal" right after I chose AI. Confidence 2.
  - `frame/first-frame-strip`, `frame/first-frame-onerow` fail. The mouse click does nothing (see Confusion). Confidence 2.
  - `frame/first-frame-vtabs`, `frame/first-frame-sidebar` fail. The pick works, but the two buttons do the same thing. Confidence 3.
- Confusion: "Studio Profile" sits above the form, but the window chip says "Personal" and the toast says "Shape for Personal updated". "Just a browser · Not chosen yet" does not change after I click "Browser and Projects". "Off · Same as Personal" appears with "Projects and AI" selected. "Start browsing" and "Keep this frame" gave the same toast in my keyboard test: "Browser frame: Vertical tabs · Browser default". "Keep this frame" reads as "ignore what I just clicked". "No thanks": no thanks to what? It left the page unchanged. "Browser default" reads as a name, not as "applies to the whole browser".
- Mouse defect, not diagnosed: a mouse click on a frame radio left the choice unchanged when the window starts in strip or one-row. It worked from vertical tabs and sidebar. Mouse tries were scripted with Playwright; the keyboard works in all four. A builder must confirm this in a real window.

## 00-first-run/a

- Quiet `shape`: says what Dunton is set up as and lets me change it | "Done" | outlined tile | 2 (outlined tile, "Done") | **2** | "Now"
- Task `frame`: says where tabs go and lets me change it | "Done" | outlined tile | 2 | **3** | One row icon (same as Tab strip), Sidebar only icon (same as Vertical tabs)
- Cold, keyboard only: 0 of 3 pass. The words pass and the focus fails. Same cause in all three:
  - Focus starts nowhere, so the first radio takes 10 Tabs. That is 11 keys against 2 allowed.
  - Tabbing past the address bar opens "Address suggestions", and it stays open after focus leaves. It hid the heading: "Dunton is set up as Bro…".
  - `shape.level/first-paint`: right change, right scope ("Browser and Projects for Studio", Undo). Confidence 3.
  - `ai.answers/projects-and-ai`: right ("Projects and AI for Studio", Undo). Confidence 3.
  - `frame/first-run`: right ("Vertical tabs everywhere", Undo). Confidence 3.
  - Fix that turns all three: focus starts on the selected tile, and suggestions close when focus leaves.
- Confusion: "Done" on the shape step opens a second step with another "Done". The frame step shows no scope until the toast. The Undo toast appears on each arrow press, before "Done". "Tab strip" and "One row" have the same icon. "One row" has no sentence saying what it is. The third shape label sits a few pixels higher than the other two. The four frame tiles wrap and leave "Sidebar only" alone on a second row.

## 01-default-browser/g

- Quiet `not-yet-offered`: work on this Figma file | the page | black Figma sidebar | 1 | **2** | nothing
- Task `offered`: work here, with one offer to answer | "Make it" | magenta "Make it" | 2 (sidebar, button) | **2** | nothing
- Cold, Arc user: 0 of 2 pass. ⌘K is the address bar, and typing "default browser" finds "Default browser: Safari  Settings ↵". Enter opens the top of long Settings with focus in "Search settings", and the row is far below.
  - `browser.default/default-browser-settings` fail. 5 steps against 3, and ⌘K took me off a page that already had the button. Confidence 3.
  - `browser.default/first-outside-link` fail. 5 steps against 4. Confidence 3.
  - Without ⌘K, the on-screen buttons take the declared 2 and 3 steps. Scope is good: "Your saved link choices are unchanged.", "Change back to Safari", Undo.
- Confusion: "Make it" opens a page with a second button, "Make Dunton the default". It does not make it. "Safari · Same as default" appears when Safari is the default. Same as which default? "a preview window in General · Studio" here, but "as a glance in General of the Profile I used last" on "Where links open". The Settings radio set Dunton with no system dialog ("Default browser: Dunton"). The banner route shows the system dialog.

## 08-shape/g

- Quiet `minimal`: I cannot tell; a tab called "Browser Shape" holds a blank page | address bar | nothing | 0 | **1** | nothing. Calm, but empty with no words.
- Task `profile-off`: decide how much Dunton shows and if a model may reply or act, for Studio | "Browser and Projects" | the title | 3 ("Off" boxes, links, title) | **4** | "Same as Studio" (twice), "View refused requests", "Just a browser · Studio only"
- Cold, Chrome newcomer: 7 of 15 pass.
  - Pass, confidence 4: `shape.level/show-projects`, `ai.project/keep-ai-out`, `ai.feature.threads/threads-off-in-this-project`, `ai.feature.threads/turn-off-threads`, `ai.feature.lens/turn-off-lens`, `ai.feature.sweep/turn-off-sweep`, `ai.feature.provider/turn-off-provider`.
  - `ai.answers/no-chat-here` fail. "Threads" is not on screen. The Answers switch is named "Answers — turn off Threads" but turns off all four features, for all of Studio, not "here". Confidence 2.
  - `ai.answers/turn-on-answers` fail. "Just a browser · Studio only" stays beside On. I cannot tell what I gained. Confidence 3.
  - `ai.acts/turn-on-acts` fail. On, with Answers Off and "Just a browser", in one click, with no word on what may now run. Confidence 3.
  - `ai.acts/nothing-runs-on-its-own` fail. Four switches still show "On" beside "Saved: on; off because Acts is off". Confidence 3.
  - `ai.feature.helper/turn-off-helper`, `ai.feature.runs/turn-off-runs`, `ai.feature.scheduled/turn-off-scheduled`, `ai.feature.outside/turn-off-outside` fail. The row shows "On" but is already off, so my click changes a saved value only. Project helper also cost me a wrong turn into Answers. Confidence 3.
- Confusion: "Same as Studio" on a page titled "Shape · Studio Profile": the same as itself. "Model location not recorded." repeats on all eight feature rows and I do not know what to do about it. "Same as Profile · Same as default"; "Off" under a radio also labelled "Same as Studio" with "This Project: off" above it. "View refused requests": refused by whom? "Acts" reads as a verb. "Provider conversations": provider of what? The switches look like small "Off" labels, not controls.

## 42-profile-import/a

- Quiet `select`: choose what to bring from Chrome into Studio | "Bring over 2 things" | magenta button | 3 (checked pair, empty trio, button) | **3** | "Writes 412 bookmarks and 6,300 history pages into Studio. Nothing else."
- Task `results`: see what moved and what did not | "Retry this one" | title | 2 | **3** | "Not chosen" rows
- Cold: no settings moments, so no Cold find.
- Confusion: "Quit Chrome, then" ends mid-sentence, and the button sits on the next line. "Brought over from Chrome › Ilinca into Studio." is the title while one item failed and one is partial. "200 had no date and were left out": left out for good? Nothing says. "Chrome › Ilinca" and "Studio" are pickers inside the sentence, but they look like text. A stray "." follows the last one.

## Verdict per view

- **00-first-run: ship `a` after named fixes; refuse `g`.** Fixes for `a`: focus on the selected tile, close suggestions on blur, different icons for each frame, one sentence for "One row", scope shown on the frame step, a first "Done" that says "Next". `a` states the setting as a sentence and its words passed every moment.
- **01-default-browser/g: ship after named fixes.** Make "Make it" open the system dialog, drop "Same as default", use one word for glance, send the ⌘K result to the Default browser row, and show the same dialog on the Settings route.
- **08-shape/g: refuse.** A switch that shows "On" while off, hidden "Threads", and an Answers switch that does more than its name.
- **42-profile-import/a: ship after named fixes.** Finish the "Quit Chrome" sentence, make the title honest about partial results, say what happens to the 200, and make the pickers look like pickers.

## Where views disagree

- **When a change saves:** `00-first-run/a` and `08-shape/g` save on each click, with Undo. `00-first-run/g` waits for a button.
- **AI and Projects:** first run offers "Projects and AI" as one level. `08-shape/g` allows Answers and Acts on with "Just a browser".
- **Same action, two names:** "Import from another browser" in `00-first-run/g`; "Bring over" in `00-first-run/a` and `42-profile-import/a`.
- **Default browser:** the system dialog on one route, none on the Settings radio.
- **Scope words:** "Studio only", "Same as Studio", "Personal only", "Browser default", "Everywhere", "for Studio", "everywhere". Pick one way to say it.
