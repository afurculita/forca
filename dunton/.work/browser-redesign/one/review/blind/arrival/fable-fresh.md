# Blind full review · arrival · fable-fresh

Variants: 00-first-run/a, 01-default-browser/d, 08-shape/d, 42-profile-import/a, 42-profile-import/d. No Cold find on my list (`--moments` not needed: roster marks none `cold`).
Shots: `review/shots/full-arrival-fable-fresh/`. Felt lines are: for · press first · heaviest · squint blobs · score · delete.

## 00-first-run/a

- quiet `shape`: a page telling me Dunton is "just a browser" and letting me pick more · press "Done" (nothing to change) · the three big icon cards · 4 blobs (3 cards + pink Done) · **2** · delete the "Now" tag (the checked frame already says it); the stray fixture tab "Onboarding v3 · Flows" is noise, not design.
- task `frame`: a page choosing where tabs sit · press "Vertical tabs" · the four icon cards · 5 blobs · **2** · nothing to delete; the fourth card orphaned on a second row looks like a mistake.
- 960: no change.
- Confusions: heading "Dunton is set up as just a browser." reads as a fact, then three cards ask me to choose. Am I told or asked? "One row" of what? "Sidebar only": tabs in a sidebar, or a sidebar with no tabs? The frame cards have no one-line description while the shape cards do. Link button "Bring over bookmarks and history from Chrome › Ilinca" is fine, but it sits as a grey underlined line while "Done" is the only loud thing, so it reads like fine print.

## 01-default-browser/d

- quiet `not-offered`: just the page in a browser · press the address bar · the page's own dark sidebar · 1 blob, all page · **1** · nothing.
- task `offered`: a small card asking me to make Dunton the default · press "Make it" · the pink "Make it" button · 2 blobs (card, page sidebar) · **2** · delete "Same as default ·", delete "in General · Studio", keep the macOS line.
- 960: card sits over the page content, still one look. No change.
- Confusions: "Make it" alone; make it what? I had to read the heading again (the accessible name says "Make it the default browser", the eye does not get that). "in General · Studio": the switcher above says "Studio · Halden onboarding"; "General" appears nowhere else. "Same as default · Where links open": same as which default? I could not say what that line reports or what the link changes.

## 08-shape/d

- quiet `settings-off`: a settings page for how much Dunton shows, with two AI switches off · press "Browser and Projects" · the "Shape" heading and radio dots · 3 blobs · **3** · delete "Not chosen yet", fix "For Studio . Every" (space before the period).
- task `settings-mixed`: same page with Answers open and four sub-switches · press the "Sweep" switch (the only one off) · the column of six pink switches · 7 blobs · **4** · delete "Provider conversations" as a switch, delete the "3 of 4 on" / "4 of 4 on" counters, delete "Studio only".
- 960: the list runs past the fold; the rating stays 4.
- Confusions: radio "Just a browser" is checked yet the line under it says "Not chosen yet": which is true? "Studio only" replaces it in the task state; only what? "Reading help: the page lens opens from the address bar": what is a page lens? "Sweep: appears in the Home view": I have not seen a Home view. "Provider conversations: the provider is chosen once in Settings under Providers": that describes where a setting lives, not what switching this off does.

## 42-profile-import/a

- quiet `select`: a page to copy bookmarks and more from Chrome into Studio · press "Bring over 2 things" · the pink button · 3 blobs (heading, checkbox stack, button) · **2** · delete "Nothing else." (the button already counts), fix "Studio ." (space before period).
- task `results`: a receipt of what moved and what did not · press "Done" · the pink Done · 2 blobs · **2** · nothing to delete; "Retry this one" after "Quit Chrome, then" reads as one sentence and works.
- 960: no change.
- Confusions: "Each of these asks you first": asks me what, and when? I guessed "a prompt per item during the copy". The heading's two inline pickers ("Chrome › Ilinca", "Studio") look like plain bold words until hovered; the small chevron is the only hint. Accessible heading reads "Bring over from Bring over from into Into which Profile .", so a screen-reader user hears nonsense.

## 42-profile-import/d

- quiet `from`: a three-step card floating over my page asking which browser to import from · press "Next" · the card itself, then the pink Next · 2 blobs (card, page sidebar) · **3** · delete "Dunton can read Chrome, Safari, Arc, Firefox, Edge and Brave.", delete "Settings › Profiles", keep "Step 1 of 3".
- task `what`: step 2, choosing what to bring · press "Next" · the "Add…" column fighting the pink Next · 4 blobs · **4** · delete "Settings › Profiles", turn the three "Add…" buttons into checkboxes like the rows above, delete the "Everyday" label.
- 960: the card covers a third of the page; rating stays 4.
- Confusions: two kinds of control for one question: top rows are checkboxes, bottom rows are "Add…" buttons; I scanned twice to see why. "Everyday" as a group name: everyday what? "Private · each one asks first" again does not say who asks or when. "Settings › Profiles" at the bottom-left of a wizard step: a way out, a different screen, or where the result goes? "Into Studio": into which thing called Studio, a profile or a space? The From list names "Chrome · Person 1" while 42-profile-import/a and 00-first-run/a say "Chrome › Ilinca"; same source, two names and two separators.

## Verdicts

- **00-first-run**: a: ship after named fixes: make the heading a question or a plain statement with no "Now" tag, give the four frame cards one-line descriptions, rename "One row" and "Sidebar only" to say what they do.
- **01-default-browser**: d: ship after named fixes: button text "Make Dunton the default", drop "in General ·", drop or reword "Same as default".
- **08-shape**: d: ship after named fixes: remove "Not chosen yet" when a radio is checked, define "page lens" and "Home view" in the row text or rename them, replace the "Provider conversations" switch with a plain link, drop the counters.
- **42-profile-import**: I have both. **Ship a** (after the stray-space and heading-aria fixes). **Refuse d**: the mixed checkbox / "Add…" controls and the "Settings › Profiles" link made me hesitate on both steps.

## Where my views disagree with each other

- Shape as a choice: 00-first-run/a offers three shapes ("Just a browser", "Browser and Projects", "Projects and AI") as one radio; 08-shape/d offers two shapes and moves AI into two separate switches ("Answers", "Acts"). A person who picked "Projects and AI" at first run will not find that option on the Shape page.
- Import source naming: "Chrome › Ilinca" (00-first-run/a, 42-profile-import/a) versus "Chrome · Person 1" (42-profile-import/d).
- Import as a page (42-profile-import/a) versus a floating three-step card over the current page (42-profile-import/d); only the page form matches how 00-first-run/a hands off to it.
- Space wording: the switcher says "Studio · Halden onboarding", the default-browser card says "General · Studio".
