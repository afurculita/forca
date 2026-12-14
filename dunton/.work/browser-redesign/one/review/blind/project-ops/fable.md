# Blind review · project-ops · fable

Strips in `review/shots/full-ops-fable/`. Felt answers per state: (1) what for · (2) press first · (3) heaviest · (4) squint blobs · (5) score · (6) delete.

## 13-activation/d

- quiet `restore`: (1) my Figma work restored in the "Halden onboarding · Studio" window · (2) a tab · (3) Figma's own dark sidebar · (4) 2 · (5) **2** · (6) nothing; the "Studio ·" pill and project chip are the only extras and they read in one pass.
- task `first-use`: (1) a thing called "Q1 hiring" needs a Profile before it opens · (2) "Studio" · (3) the dialog · (4) 1 · (5) **3** · (6) "Open in a General space instead" (second escape route), the email addresses under each Profile.
- Cold find: none owned.
- Confusions: the dialog uses three nouns for the containers: "space", "Profile", "General space". "Q1 hiring has no space yet" never says what Q1 hiring is (a Project?). "Open in a General space instead" is an unexplained alternative with a different noun. Scope sentence "Its sign-ins and history come with it" is good.

## 17d-run-review/d

- quiet `composer`: (1) tell Dunton what to do with 2 items, then start it · (2) the text box · (3) "Ask Dunton" heading · (4) 1 · (5) **2** · (6) nothing visible; label the "…" button (its name "Run options" is aria-only).
- task `grant`: (1) confirm one run: what it uses, how long, what it can reach · (2) "Start run" · (3) "Start run" button · (4) 1 · (5) **2** · (6) "Local worker," (jargon; "on this Mac" is enough), the two "Change" links can be one "Edit".
- Cold find (65 years old, 1024 wide, reads every label):
  - `ai.acts/before-run` "I want nothing to run on its own in this Project". Expected: an options control with a per-Project "ask me first". Did: no label says options; pressed the unlabeled "…" (last thing left) → menu "Runs: On · Same as Studio / Turn off Runs in this Project / Turn off Runs for all of Studio" → "Turn off Runs in this Project". 2 steps, 0 wrong turns. Changed: Runs off here only; toast says a working run continues. Other Projects and Studio: untouched. Put back: "Undo" in the toast; after the toast I found no way back (the "…" vanished; the toolbar Project menu has no Runs line). Confidence 4. **pass**, with the put-back gap below.
  - `ai.acts/before-run-profile` "No Runs anywhere in Studio". Expected: same menu, a wider choice that names Studio. Did: "…" → "Turn off Runs for all of Studio". 2 steps. Toast "Runs are off for all of Studio." but the menu stayed open and still read "Runs: On · Same as Studio"; the composer was replaced by "Nothing to show here." Scope: all Projects in Studio; Personal and Halden (client) untouched. Put back: Undo only. Confidence 2: the screen said On and Off at once. **fail**.
  - `ai.acts/while-running` "It is doing things by itself. Stop that". Expected: a "Stop" button. Did: "Stop run" (1 step). Toast "Run r-415 stopped. It kept what it had read; nothing was saved." but the page still says "Working · 3 of 5 sources read", "The run keeps going", and "Stop run" is still offered. Scope: this run only. Put back: not needed. Confidence 2. **fail**.
- Confusions: "…" has no visible label; after turning Runs off the page becomes "Nothing to show here." (I thought I broke it); menu line "Runs: On · Same as Studio" does not update; progress page keeps "Working" after "stopped"; step "3 Start" shows no Start button; "Can't: save to the Project without you · use your tabs" reads as two sentences; the sentence asked for "nothing on its own" but the only choice is Runs off entirely, while the box already says "Nothing runs until you press Start".

## 17e-health/d

- quiet `healthy`: (1) a log of what this Project did, not my browsing · (2) a row's ">" · (3) "Activity" heading · (4) 1 · (5) **2** · (6) "Project service ready" (what is a Project service?), "Your browsing: History" footer, "checked 15:18".
- task `receipts`: (1) same log with one save still pending · (2) the Pending row · (3) the Pending row · (4) 1 · (5) **2** · (6) same three; plus the status line "Everything is saved" while a row says Pending.
- Cold find: none owned.
- Confusions: under "Today" the rows run 13:50, 23 Oct · 09:40, 13:20 (a week-old row under Today, out of order). "Everything is saved" next to "Pending … waiting for the Project service to confirm". "You left Halden onboarding" (left what: the space? the Project?). Pending row has no ">" while the others do.

## 25-export-sync/d

- quiet `choose`: (1) pick what leaves Dunton: a copy, a live copy, an import, or another Dunton · (2) first radio "Save a copy" · (3) the radio group · (4) 2 (radios, Continue) · (5) **3** · (6) footer "Editing the Project's files in your own editor isn't sharing. Use Project files", empty step headings "Which part?" / "Where?" until reached, "Keep in step with another Dunton".
- task `preview`: (1) last check before 42 items go to Notion · (2) "Send 42 items to Notion" · (3) the send button · (4) 2 · (5) **4** · (6) "From Project version 212, frozen 15:20", "Deletes in Notion: none" (the subtitle already says it), the "Changes shape" row (say "2 files over 5 MB become links" plainly). 960 does not change it.
- Cold find: none owned.
- Confusions: "another Dunton" (another computer? another person?); "Which part: What the Project knows"; "Changes shape 2: files over 5 MB become links" (two colons); "frozen 15:20"; "Left out 1 Why?" is a tiny link carrying the only risky fact. I scanned the fact table twice before I trusted the button.

## 26-vault/d

- quiet `browse`: (1) the Project's files, on this Mac · (2) a file row · (3) "Project files" heading · (4) 1 · (5) **2** · (6) ".dunton/ Dunton's own · not editable elsewhere" row, "Open project folder" (reads as text, sits where a title would), the "Location Notes ▾" combobox.
- task `preview`: (1) found two files about pricing, reading one · (2) "Open in editor" · (3) preview heading · (4) 2 · (5) **3** · (6) "Looking at a file doesn't add it to anything.", "2 KB · version 14", the ".dunton/" row. At 960 the list wraps type tags under paths and the two preview actions look like plain text, not buttons; rating unchanged.
- Cold find: none owned.
- Confusions: "2 files contain 'pricing'" but all six rows stay listed (nothing filtered, one bolded); "Location: Notes / Files" inside a page called "Project files" (are Notes not files?); "version 14" of what; "not editable elsewhere" (elsewhere than where?); "Open project folder" vs "Project files" vs "Open in editor": three doors, unclear which is which.

## Verdicts

- **13-activation**: ship after named fixes: one noun for the container (say "Project" for Q1 hiring; pick "Profile" or "space", not both); demote or drop "Open in a General space instead".
- **17d-run-review**: ship after named fixes: give the "…" a visible word ("Runs"); after turning Runs off keep the page and show "Runs are off here · Turn on" instead of "Nothing to show here"; the menu line must flip to "Runs: Off"; the progress page must flip to "Stopped" and hide "Stop run"; offer "Ask me before each run" since that is what the sentence asked for.
- **17e-health**: ship after named fixes: order rows by time and move the 23 Oct row out of "Today"; do not say "Everything is saved" while a row is Pending; rename "Project service".
- **25-export-sync**: ship after named fixes: `preview` is a 4 and must drop to 3: remove the frozen-version line and the duplicated "Deletes in Notion", rename "Changes shape", explain "another Dunton" in the radio text.
- **26-vault**: ship after named fixes: the search must filter the list; name Notes vs Files in one line; drop "Looking at a file doesn't add it to anything."; make the preview actions look like buttons at 960.

Cross-view disagreement: 13-activation calls Studio a **Profile** ("Which Profile should it use? Studio · Personal · Halden"); 17d's Runs menu scopes to "**all of Studio**" without the word Profile, and the Project toolbar menu says "Browser and Projects · Studio only". Same thing, three phrasings. Also the Runs setting lives only in a page "…" that disappears once Runs are off; the toolbar Project menu (Activity, Share & sync…, Project files) has no Runs entry, so the three settings views do not agree on where Project settings live.
