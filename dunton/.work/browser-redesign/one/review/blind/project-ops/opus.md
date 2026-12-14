# project-ops: opus (Stage 2 full review)

Shared by every variant here: the toolbar shows "Studio ·" with a dangling dot. The name after it is in the accessibility text but not on screen.

## 13-activation/a
**restore (quiet).** For: back at work on a Figma flow in this space. First press: the Figma page. Heaviest: the page's own black sidebar, not the browser. Squint: 2 blobs. Rate 2. Delete: dangling dot after "Studio".
**first-use (task).** For: reading mail, with a notice about a Project. First press: "Choose where it lives". Heaviest: the mail list. Squint: 2 blobs. Rate 3. Delete: "Q1 hiring has no space yet." as a band across Gmail (make it quieter).
Confusion: "Q1 hiring has no space yet." I never asked about it, and "space" and "Project" are not explained until the menu opens. "Choose where it lives": what is "it"? The menu fixes this well ("A Project lives in a space on one Profile and shares its sign-ins.").
No Cold find: owns no moments.

## 17d-run-review/a
**composer (quiet).** For: giving an AI job two files and this Project. First press: the "What should it do?" box. Heaviest: the title and "Continue". Squint: 2 blobs. Rate 3. Delete: "Ask about Halden onboarding redesign"; the word "Gets".
**result (task).** For: reading a pricing comparison and accepting a change. First press: "Accept", but I should not press it yet. Heaviest: the block of equal "Finding:" lines. Squint: 3 blobs. Rate 4. Delete: the "Proposal:" line (said again below); "took 6 min"; "This run saw" line.
Cold find, ai.acts/before-run, Arc user, "I don't want anything to run on its own in here": **FAIL.**
- Expected: Cmd+K, type "run", get a row that stops Runs starting alone in this Project only. I can still start one by hand.
- Cmd+K opened address suggestions. "run" put a window switch first and selected it ("smol-rs/smol: A small and fast async runtime"), then "Acts: On" and "Runs: On". I could not tell these two apart.
- Clicking either row only selected it and dropped focus, so Enter then did nothing. Arrow plus Enter worked. Both rows open Settings at the very top, with Acts below the fold.
- The Acts switch sits on scope "Studio" by default. Flipping it gave "Acts Off · Same as Studio", so it changed all of Studio, not "in here". Setting "This Project" takes 6 or more steps against 2 declared. My scripted click on "This Project" hit a same-named control, so that last step is unproven.
- The ··· "More" button on the page is the real route: "Turn off Runs for this Project", 2 steps, clear scope. It is very faint, and I found it only after leaving Cmd+K.
- After it the whole page goes blank, with only a toast. My own Run form is gone too, so my expectation was wrong. Way back: "Undo" in the toast. After that only Settings, under another name (Acts). The Project menu offers nothing.
- Scope answer: this Project only, I think. I do not know whether scheduled Runs and outside agents stop; only Settings mentions them. Wrong turns 2, confidence 2.
Confusion:
- "Runs" (menu, toast) against "Acts" (Settings): one switch, two names.
- "on its own" in Settings, yet the menu item also removes the Run I would start myself.
- Tab says "Run: Halden onboarding redesign", heading says "Run: Compare Persona and Onfido pricing". In the Settings shot the same tab reads "Ask about this Proj…".
- "Checked: 4 of 5 lines are backed by your sources. Not from your sources: Finding: Onfido keeps a 12-month minimum only on its enterprise tier." This is the most important warning, in the palest text. The proposal touches that same claim, and "Accept" sits below it, bright.
- "4 of 5 lines": which 5? Sources are plain text, not links.
- "Not now" against "Reject": different how?

## 17e-health/a
**quiet.** For: a log of what happened in this Project. First press: nothing, or the "1 failed" row. Heaviest: the title. Squint: 1 blob. Rate 2. Delete: "Dunton 1.4".
**activity (task).** Same page as quiet, word for word. For: finding what needs me. First press: the "1 failed" row. Heaviest: the title; the failure has no weight. Squint: 1 blob. Rate 3. Delete: "Dunton 1.4"; "Show: everything" while the list is this short.
Confusion:
- "Everything is working" sits above "1 failed" and "waiting for Dunton to confirm".
- "Saving decision Use passkeys for step-up authentication": no mark between the verb and the name.
- Expanding the failed row gives Who, Outcome "Partly done", Where. It does not say which change failed.
- "Record": a record of what? I read it as a saved item. Rows are buttons, and only two also have "Open"; expand and "Open" differ how?
No Cold find: owns no moments.

## 25-export-sync/a
**choose (quiet).** For: sending this Project somewhere. First press: "what". Heaviest: the title. Squint: 1 blob. Rate 2. Delete: "Nothing leaves Dunton until you press the button that names it." (or shorten it).
**export (task).** For: checking a copy before it is made. First press: "Make the copy". Heaviest: the magenta button. Squint: 2 blobs. Rate 3. Delete: "Where" row (the sentence already says it, or merge); stray "." after "with files"; "Cancel" before the main button.
Confusion:
- The sentence reads "I want to Make a copy once of the whole Project to a folder on this Mac with files ." Capital in mid-sentence, a stray space and dot, and "with files" is a fourth blank the empty sentence never showed.
- "Send" as the title for a copy to my own Mac.
- "Keep in step with another Dunton" and "Bring changes in" sit in a list under "I want to … of … to …", and the "to" stops making sense for "Bring changes in".
- "based on this Project at 14:31": why that time?
No Cold find: owns no moments.

## 26-vault/a
**watching (quiet).** For: the Project's files on this Mac. First press: a file in the tree. Heaviest: the title; the two lines under it add weight. Squint: 2 blobs. Rate 3. Delete: "This is the Project's own folder on this Mac. Dunton watches it. Nothing leaves this Mac."; move "Open in VS Code" and "Show in Finder" under ···.
**review (task).** For: deciding about a changed note. First press: "Compare". Heaviest: the title block; the actual decision is mid-page with no weight. Squint: 2 blobs. Rate 4. Delete: "everything matches what Dunton knows" here; the same intro line; "Take the new one" until I have compared.
Confusion:
- The header says "everything matches what Dunton knows" while the file below is waiting on me.
- "Changed in VS Code." After "Compare" it becomes "Changed in VS Code and by run Compare Persona and Onfido pricing at the same time." So there were two new ones, and "Take the new one" hid that. A real risk of losing work.
- The text under the three buttons: old or new? Nothing says.
- "Dunton watches it" sounds like spying on me.
No Cold find: owns no moments.

## Where views disagree
- Project control: 17d shows the Project name in the toolbar; 13, 17e, 25 and 26 show only the compass icon.
- "Nothing leaves this Mac." (26) against "Sent 2 of 3 changes to Notion" (17e) and the Send page (25), all the same Project.
- Deciding: "Accept / Edit / Not now / Reject" (17d) against "Take the new one / Keep the old one" (26) for the same kind of choice.
- Tab names: "Run: <Project>" (17d) against plain "Record", "Send", "Files".

## Verdicts
- 13-activation: **ship after named fixes**: fix "Studio ·"; rewrite the notice so it names a Project and says why now.
- 17d-run-review: **refuse**: Cold find failed; one name for Runs/Acts; Cmd+K rows must open on click, land on the setting, and default to this Project; keep the page after turning off, with a way back; put the "not from your sources" warning beside "Accept".
- 17e-health: **ship after named fixes**: status must not say "Everything is working" over a failure; a failed row says what failed; a real task state.
- 25-export-sync: **ship after named fixes**: repair the sentence grammar and the fourth blank; put the main button first or Cancel last.
- 26-vault: **ship after named fixes**: status must change when a file waits; say both writers before offering "Take the new one"; label the shown text.
