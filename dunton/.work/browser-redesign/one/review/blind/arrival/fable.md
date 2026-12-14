# Blind review · arrival · fable

Strips and drives: `review/shots/full-arrival-fable/`. Ledger calls: `ledger.sh` in that folder.

## 00-first-run/g

- quiet (first-paint): a browser already on a YouTube video, address bar ready · press: the address bar · heaviest: the dark video player · squint: 2 blobs · **2** · delete: the "Search with Google · Same as default · Change" dropdown that is open before I typed anything.
- task (frame): one setup question, where my tabs go · press: "Start browsing" · heaviest: the four frame drawings · **3** · delete: "Keep this frame", "Browser default" eyebrow, "Tab strip · Everywhere".
- Confusions: "Browser default" above the question reads as "default browser", which is a different setting. "Start browsing" vs "Keep this frame": which one saves my pick? Both look like they do. The question page sits inside the YouTube tab with the YouTube address still shown. "Everywhere" is not explained.
- No Cold find on my list.

## 01-default-browser/g

- quiet (not-yet-offered): a design tool open in a browser with six tabs · press: the Figma canvas · heaviest: the dark left sidebar · squint: 2 blobs · **2** · delete: nothing.
- task (offered): same, with one line asking to make Dunton the default · press: "Make it" · heaviest: the "Make it" button · **2** · delete: nothing.
- Confusions: none. The bar looks like Chrome's infobar; I knew it at once.

## 01-default-browser/d

- quiet (not-offered): same page as g · **2** · delete: nothing.
- task (offered): a popover top-right explaining the default-browser change · press: "Make it" · heaviest: the popover's text block · **3** · delete: "Same as default · Where links open", "in General · Studio", the "macOS will ask you to confirm" sentence (the next screen says it anyway).
- Cold, 65 years old at 1024 (browser.default/first-outside-link): expected "Make it" to ask macOS, then Dunton takes every outside link, for all spaces. Got "Waiting for macOS" + the system dialog, pressed "Use Dunton", got "Dunton is your default browser · Everywhere" with "Put Safari back" and an Undo toast. 2 steps, no wrong turn, confidence 4. **Pass.**
- Confusions: "Links from other apps open … in General · Studio": I do not know what "General · Studio" is; it reads like an address. "Same as default · Where links open": same as which default? The after-screen says "Everywhere" where the before-screen said "General · Studio": the scope changed name.

## 08-shape/g

- quiet (minimal): an empty new tab · press: the address bar · heaviest: the tab strip · squint: 0 blobs · **1** · delete: nothing.
- task (profile-off): a settings page about how much of Dunton shows and whether a model helps · press: "Browser and Projects" · heaviest: the two "Off" boxes · **3** · delete: "View refused requests", "Same as Studio" (twice), "Show features" (twice).
- Confusions: "Shape · Studio Profile": the toolbar calls Studio a space, this page calls it a Profile. "Off" is drawn as a button; I was not sure a click turns it on or opens something. "Same as Studio" on the Studio page says nothing. "View refused requests": refused by whom, what requests?
- No Cold find on my list.

## 08-shape/d

- quiet (settings-off): the same settings page, with toggles and plain sentences · press: "Browser and Projects" · heaviest: the "Shape" title · squint: 3 blobs · **3** · delete: "Not chosen yet", "Every Studio window changes at once", the two "What … includes (4)" rows.
- task (settings-mixed): the page with Answers expanded into four more toggles · press: the "Answers" toggle · heaviest: the column of pink toggles · **4** · delete: "3 of 4 on" / "4 of 4 on", "Studio only", the four sub-item sentences. 960: the page scrolls past Acts; rating unchanged.
- Cold, keyboard only (three moments): shape.level/shape-page Tab×10 to the radio, ArrowDown → "Browser and Projects", toolbar now shows the Project name, toast "Browser and Projects for Studio" with Undo. **Pass**, confidence 4. ai.answers/shape-answers Tab×11, Space → Answers on, toast "Answers: On for Studio". **Pass**, confidence 4. ai.acts/nothing-on-its-own (heaviest) Tab×13, Space → Acts off, "Stopped Summarize Tokio issue #6431", toast with Undo. **Pass**, confidence 4. Scope each time: Studio only, as the page says; put back with Undo.
- Confusions: "Not chosen yet" sits under a radio that is already checked. After every keypress focus fell to "nothing (the page)", so I lost my place. Tabbing through the address bar opens the suggestions list and it stays open while I am down in the page. After ArrowDown the snapshot listed "Browser and Projects" twice. "Sweep" and "Provider conversations" are names I had to read twice.

## 42-profile-import/d

- quiet (from): a small import dialog, step 1 of 3, pick a source browser · press: "Next" · heaviest: the "Next" button · squint: 3 blobs · **3** · delete: "Settings › Profiles", "Dunton can read Chrome, Safari, Arc, Firefox, Edge and Brave.", "Cancel" (the ✕ pattern would do).
- task (what): step 2, what to bring over · press: "Next" · heaviest: the three "Add…" rows with locks · **4** · delete: "Settings › Profiles", "Everyday" heading, the lock icons.
- Confusions: "Into Studio": a space, a profile, a folder? "Everyday" vs "Private · each one asks first": why are open tabs private, and why do private items use "Add…" while the others use a checkbox? "Settings › Profiles" inside an import dialog: I do not know what it would do to my import.
- No Cold find: `--moments` says the variant owns none.

## Verdicts

- **00-first-run**: g · ship after named fixes: drop "Keep this frame" or make it the only button; drop "Browser default"; do not open the search-engine dropdown on first paint; say what "Everywhere" means.
- **01-default-browser**: ship **g** (the banner; nothing to decode, Cold passed on d with the same button). d: ship after fixes: cut "Same as default · Where links open", replace "General · Studio" with plain words, keep one scope word before and after.
- **08-shape**: ship **d** after named fixes (fix "Not chosen yet", keep focus on the control after a key, close suggestions when focus leaves the address bar, drop the "n of 4 on" counters). g is calmer but its "Off" buttons, "Studio Profile" and "View refused requests" each caused a pause: refuse g as is.
- **42-profile-import**: d · ship after named fixes: name what "Studio" is in "Into Studio", one control type for all five items, remove "Settings › Profiles".
- Disagreement across views: the scope caption has five spellings for the same idea: "Everywhere" (00/g, 01/d after), "General · Studio" (01/d before), "Studio only" (08/d), "Same as Studio" (08/g), "Same as default" (01/d). Pick one.
