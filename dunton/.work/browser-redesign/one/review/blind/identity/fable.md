# identity · fable · Stage 2 full review

Shots: `review/shots/full-identity-fable/`. Cream, Tab strip, 1440; 960 read for the task state of each variant and both states of 12/d. No rating changed at 960.
Cold find: 12-create-profile/d and 40-space-binding/d print no moments, so there was nothing to run on them.

## 12-create-profile/g

- quiet: (1) a design tool open in a browser, nothing from the browser asks for me; (2) the Figma canvas; (3) the dark Figma sidebar (page, not browser); (4) 4 blobs, all page; (5) **2**; (6) nothing.
- offered: (1) a dialog asking which Profile should take this sign-in; (2) "Continue in Halden onboarding — Studio Profile" (outlined); (3) the title "Sign in with which Profile?"; (4) 2 (title, outlined row); (5) **2**; (6) nothing; reword the third row.
- Confusion: "Create a Profile or Sign-in" — "a Sign-in" as a thing I can create is new; I paused. "Continue in Halden onboarding — Studio Profile" — two names with a dash; which one is the Profile took a second read.

## 12-create-profile/d (cold: 65 on a small laptop — no moments to run)

- offered-at-the-sign-in-moment: (1) a bar warning that signing in here would be shared by all Studio spaces; (2) "Choose a Profile…"; (3) the bar; (4) 1 blob plus page; (5) **2**; (6) the clause "All 4 Studio spaces would share it".
- create: (1) a form that makes a new Profile; (2) the Name box (focused); (3) the two choice cards at the top; (4) 4 (two cards, Name box, Create); (5) **4**; (6) Group select; "General its first space, in its own window"; hexagon icon.
- Confusion: "Makes a Profile" / "Makes a Sign-in" under the cards: the cards look like a wizard choice, yet the form below is already a Profile form. "Group: None" — group of what? "General its first space, in its own window" reads as a broken sentence. "Starts empty. Nothing comes from Studio" — I had to work out that Studio is the Profile I am in now.

## 40-space-binding/d (cold: keyboard only — no moments to run)

- one-space: (1) a settings page listing my spaces under the Profile that owns them; (2) the "Async runtime" row; (3) the "Spaces" heading; (4) 1 blob; (5) **2**; (6) row-level "···".
- several-spaces: (1) same page, two Profiles, one of them managed by a client; (2) "Halden onboarding"; (3) the Studio card; (4) 2 blobs; (5) **3**; (6) "Both share sign-ins, passwords, extensions and history."; row-level "···".
- Confusion: "open now" against "3 tabs" — the open space hides its tab count, so the column means two things. Tab title "Browsing-space b…" vs page heading "Spaces" — two names for one page. The "···" on a Profile and on a space: I cannot guess what is inside either.

## 41-profile-groups/d (cold: Arc user)

- few-profiles: (1) a list of my Profiles with the spaces inside the current one; (2) "Halden onboarding"; (3) the Studio card; (4) 1 blob; (5) **2**; (6) "These 4 share sign-ins, passwords, extensions and history."; "···".
- many-profiles: (1) a longer Profile list with pinned ones on top and the rest folded into groups; (2) "Clients · 3"; (3) "Profiles" heading; (4) 2 (heading, Find box); (5) **3**; (6) "Pinned" label; "No group · 2" as a heading; the "/" hint.
- Cold `project.defaultSpace/resume-default` (heaviest): expected ⌘K to open a command palette where I type "resume"; it opened address suggestions listing my tabs. Esc. Pressed "Resume here by default" beside "Halden onboarding · Studio" (the space I am in). Result: "Halden onboarding redesign now resumes in Halden onboarding · Studio", Undo, and the line "This Project opens in: Halden onboarding · Studio · This Project only". Scope: this Project only, other Projects and spaces untouched. Undo: the toast, or press the button again (it stays pressed). 2 steps, 0 wrong turns, confidence 4. **Pass.**
- Confusion: Studio is a Profile and also a group ("Studio · 3") on one screen. Why is Studio a full card while Personal and Halden (client) are one-line rows — the card is not labelled "this window". "Resume here by default" twice in a column: "here" means that row, not where I am, which I only trusted after reading the row. "nothing to resume: its last space, Bank review, was retired" — I did not know spaces could be retired.

## 43-isolation/d (cold: Chrome newcomer)

- scoped-list: (1) the settings of one Profile, everything inside is Studio's own; (2) "Sign-ins and site data"; (3) the card frame with the Studio header; (4) 1 blob; (5) **3**; (6) "Studio ˅" dropdown; "Everything here is Studio's only. All its spaces share it."; "Reopen last session".
- clear-data: (1) a page to wipe Studio's saved site data; (2) "Clear" (though Cancel carries the focus ring); (3) the red Clear and the outlined Cancel together; (4) 3 blobs; (5) **4**; (6) the three glossary lines; "1.2 GB in all"; footnote "Personal and Halden (client) are not touched."
- Cold `site.permissions/mic-in-studio` (default): expected to press "Allow" in the figma.com Microphone row; did. Result: "Allow · figma.com only", toast "Microphone for figma.com in Studio: Allow" with Undo. Scope: Studio only, all its spaces; other Profiles choose for themselves (the page says so). Undo: toast or press Ask. 1 step, confidence 5. **Pass.**
- Cold `protect.relockOnSwitch/relock-switch` (default, redone after the drive.cjs click fix): expected to press the "Ask for Touch ID again when I switch spaces" switch and see it turn on for Studio only. Pressed the switch: on, "Studio only", toast "Studio asks for Touch ID when you switch spaces" with Undo. Scope: Studio only. Undo: toast or press again. 1 step, 0 wrong turns, confidence 5. **Pass.** (First run was recorded as fail because the tool clicked the label text; the latest ledger row counts.)
- Still open: clicking the label text itself ("Ask for Touch ID again when I switch spaces" / "Same as default") does nothing — FOCUS: nothing, switch stays off. A real person clicks the words as often as the knob. Keyboard: Tab from the protection radios does not reach the switch.
- Confusion: Studio is named three times in one header (icon+name, "Studio ˅" dropdown, tab). "Profile shown: Studio" dropdown — switch which Profile I edit, or switch Profile? Cancel outlined and Clear red: which is the main button? "Offline apps" unchecked while the other two are checked, no reason given. "Signed in to Google Workspace · tessellate.studio, Figma…" — is tessellate.studio a site or the Workspace domain? "Same as default" beside an off switch: default of what, and is off the default?

## Which to ship, per view

- 12-create-profile: **g**. One question, three plain rows; d's create form stacks a wizard choice, a form, and two lines of small print into one box (felt 4).
- 40-space-binding: **d** (only one in my list); ship after the "open now"/"3 tabs" column is made one thing.
- 41-profile-groups: **d** (only one in my list); the cold find passed in two steps and the scope line is explicit.
- 43-isolation: **d** (only one in my list); the three cold finds pass. Fix before ship: the relock switch should answer a click on its label, and the clear-data page should lose its glossary.

## Disagreements between views

- "···" on a Profile (40/d, 41/d) vs a "Studio ˅" dropdown plus a "< Studio" back link on the same Profile (43/d): three ways to say "more about this Profile".
- 12/d footnote names "4 Studio spaces"; 40/d several-spaces shows Studio with 2 spaces; 41/d shows 4. The numbers do not line up across the three screens of one mock person.
- 12/d says a new Profile "Starts empty"; 43/d's clear-data warns a wipe signs out of "all 4 Studio spaces" — same model, stated once as a promise and once as a threat; fine, but the words "share" (40/d, 41/d) and "Studio's only" (43/d) describe the same fact from opposite sides.
