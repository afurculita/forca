# threads-knowledge · fable · Stage 2

Shots: `review/shots/full-threads-fable/`. Felt order per line: for · press first · heaviest · squint blobs · rate · delete.

## 06-threads/d

- quiet `open-active`: a browser showing a Claude chat as a normal tab · "Reply to Claude…" · the tab strip · 2 · **2** · nothing.
- task `thread-in-the-project-rail`: a browser with a Project side panel that lists chat threads · "KYC vendor comparison" · the five coloured provider dots · 3 · **3** · the coloured dots (make them grey), "Connected" group (move under ⋯), "All 40 Threads" (make the list itself scroll).
- 960: no change.
- Cold `ai.feature.threads/rail-off` (Chrome newcomer): expected: ⋯ next to the Threads tab opens a menu; one item hides Threads in this Project; Knowledge stays showing. Did: click "More for Threads" → menu "Turn off Threads in this Project" → toast "Threads are off in this Project · Undo". 2 steps, 0 wrong turns. What changed: the whole side panel became an empty cream column; Knowledge vanished from view too (it is only reachable from the Project menu). Scope: this Project only, clear from label and toast. Put back: Undo on the toast; after it fades, nothing in the Project menu or the Browser menu names Threads. Confidence 3. **fail** (wrong expectation about what changes; no visible way back). Note: right-click on the "Threads" tab does nothing; a Chrome person tries that.
- Cold `ai.feature.threads/rail-off-profile` (Chrome newcomer): expected: same menu, an item for all of Studio; every Project in Studio loses Threads; other spaces keep them. Did: "More for Threads" → "Turn off Threads for all of Studio" → toast "Threads are off in Studio". 2 steps, 0 wrong turns. Scope: I believe "Studio" is the space in the toolbar and other spaces are untouched, but nothing on screen says so. Same empty panel, same missing way back. Confidence 3. **fail**.
- Confusions: "Waiting for you · 3" is followed by 5 rows; the 5 are not marked, so I cannot tell which 3 wait. "Connected · ChatGPT Project: Halden KYC research": is that a thread or a setting? After turn-off the side panel stays open and empty.

## 16-knowledge/d

- quiet `browse-and-search`: a browser with a side panel of notes kept for this Project · "Keep this page" · the five long kept rows · 3 · **3** · the per-row icons, the sub-line "Looks the same as one kept 24 Oct" (belongs in the record), "Waiting for you · 4".
- task `keep-source-selection-note`: a small form that saves this page into the Project · "Keep page" · the magenta "Keep page" button · 3 · **2** · nothing; "What's kept" could fold into the From line.
- 960: no change.
- Cold: owns no settings moments.
- Confusions: "Waiting for you · 4" in Knowledge: what is waiting, and why 4 when 5 rows follow? The row "Does Halden's KYC policy allow a vendor outside the EU?" is a question, not a kept fact; I do not know what pressing it does.

## 18-domains/d

- quiet `available-organization-team-domains`: a Knowledge panel that mixes my Project's notes with the Design team's shared guides · "Onboarding copy rules" · the Design team group with its grey status sub-lines · 4 · **4** · "In: All available ˅" (fold into search), the "Button labels use verbs · Withdrawn by Design team" row (withdrawn things should not list by default), the sub-line "Design team · version 3" (redundant under the Design team heading).
- task `shared-result`: a record card for a team guide with the choice to pin it · "Pin version 4" · the "Pin version 4" button · 3 · **3** · "Used in: Not pinned here" (the button already says it), the "Now: Available. Internal: may be kept…" sentence (move under More), "More ˅".
- 960: no change.
- Cold: owns no settings moments.
- Confusions: "In: All available": available to whom, and what is the other choice? "Version 4 is out": out as in published, or out as in gone? "Pin version 4" vs "Keep a copy here": I had to think about the difference (follow the team's version vs freeze my own). "Belongs to Design team (Tessellate)": Tessellate is never introduced. "Not part of this Project" next to "Pin version 4 for this Project": is it in my Project or not?

## 19-provider-binding/d

- quiet `bound-imported`: the Threads panel right after 3 ChatGPT conversations were brought in · the first new row "Which countries need a second document?" · the coloured provider dots · 3 · **3** · the coloured dots, "Connected" group, the toast "Added 3 Threads. None opened." once it has been seen.
- task `preview-and-consent`: a confirm step before importing 3 ChatGPT chats into this Project · "Connect and add 3 Threads" · the magenta button · 4 · **4** · "3 of 3", the two "Link only ˅" rows (one plain line: "Instructions and 4 files are linked, not copied"), "How it updates" (the paragraph under it already says it).
- 960: no change; the sheet is long but still one screen.
- Cold: owns no settings moments.
- Confusions: "Link only": link what to where? I guessed "referenced, not copied" after a second read. "Connect and add" while the quiet state already shows "Connected": am I connecting again? "3 of 3" with no visible steps 1 and 2.

## Verdicts

- **06-threads**: ship after named fixes: after "Turn off Threads" keep Knowledge showing or close the panel; add a "Threads are off · Turn on" line in the Project menu; make "Waiting for you · 3" match its rows; grey dots.
- **16-knowledge**: ship after named fixes: explain or drop "Waiting for you · 4" in Knowledge; move "Looks the same as…" into the record.
- **18-domains**: ship after named fixes: rename or explain "In: All available"; hide withdrawn rows by default; one line that says what Pin does versus Keep a copy; "Version 4 is out" → "New version 4".
- **19-provider-binding**: ship after named fixes: replace the two "Link only" dropdowns with one plain sentence; drop "3 of 3"; grey dots.
- Across views: Threads (06, 19) and Knowledge (16, 18) both show "Waiting for you · N" with more rows than N. In Threads it means replies; in Knowledge I cannot say what it means. Same words, two meanings: pick one or rename the Knowledge one.
