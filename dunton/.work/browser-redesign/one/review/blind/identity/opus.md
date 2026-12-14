# identity · opus · full review (Cream, Tab strip, 1440; 960 changed no rating)
## 12-create-profile/g
quiet, felt 2
1. A browser showing a Figma file, in the Studio Profile.
2. A tab or the address bar.
3. Figma's black sidebar, which is the page; in the browser itself, the tab strip.
4. Grey: 2 blobs, both page content (black sidebar, blue buttons). The browser pulls nothing.
5. Rate 2: Chrome at rest.
6. Delete: the dot after Studio in the space control.
offered, felt 2
1. It asks which Profile to sign in with.
2. Continue in Halden onboarding — Studio Profile.
3. The title "Sign in with which Profile?", far bigger than the choice needs.
4. Grey: 3 blobs (title and focus box, black sidebar, blue button).
5. Rate 2: short as an address-bar dropdown, four rows.
6. Delete: "or Sign-in"; shrink the title.
Cold (Arc user): not run. `--moments` prints nothing for this variant.
Confusions: "Sign in" to what? No site is named. "Create a Profile or Sign-in": the dialog is already about signing in, so what is the second Sign-in? "Studio ·": a dot with nothing after it; the space name is only in the accessibility label.
## 40-space-binding/a
one-space, felt 2
1. Shows where this Project browses: one space, on Studio.
2. Open window.
3. The title "Where Halden onboarding redesign browses".
4. Grey: 2 blobs (title, Add a space link).
5. Rate 2: nothing to decode.
6. Delete: "Each space is a window of its own…" sentence; "1 window".
no-space, felt 3
1. It asks which Profile this Project's first space uses.
2. Enter on Studio.
3. The rose box round the Studio row.
4. Grey: 3 blobs (title, Studio row, black sidebar).
5. Rate 3: a Raycast-sized list, but with an intro, a footer line and a key hint on top.
6. Delete: "A Project browses in a space…" sentence; the enter/esc hint line; "The space will be called…" line.
Cold (Chrome newcomer): not run. `--moments` prints nothing for this variant.
Confusions: "The space will be called Talk: local-first browsers", but the page shows Halden and the dialog never names the Project. "No space yet / browse in Studio's General window": what is General? "Open window" on a space that already has "1 window", the one I am in: a second window, or focus? The "Profiles" back link has an info-circle icon, so it reads as help. "managed b…" is cut off at 1440.
## 41-profile-groups/a
few, felt 2
1. Lists my Profiles and the spaces in each.
2. Nothing clear: the rows show no action, only ⋯; I would try the Studio row.
3. The title "Profiles", then the two pink links.
4. Grey: 3 blobs (title, three icons as one column, two links).
5. Rate 2: calm list, three rows.
6. Delete: "this window"; "Hidden spaces…".
resume, felt 5 (3 if the bug is fixed)
1. Choose which space this Project opens in.
2. Bank review · Studio.
3. A broken column: "The space I used last · Same as default", one letter per line, running off the screen.
4. Grey: 3 blobs (title, four-way control, letter column).
5. Rate 5: it looks broken, I want to close it. It hides the space list below the fold. Also at 960 and 1024.
6. Delete: the letter column (make it one line); "Same as default".
Cold, resume-space, 65 years old, 1024: FAIL. Expected: press Bank review, Resume changes for this Project only. Right: 1 step, 0 wrong turns, top line and toast confirm it, Undo puts it back. Confidence 3, because the scope words "This Project only" are readable only letter by letter.
Confusions: "this window" sits after Bank review, so it reads as Bank review, while the current space is Halden onboarding. "Hidden spaces…": hidden from whom? "Resume opens Halden onboarding · Studio" sits above a control set to "The space I used last": two answers. "Same as default": which default?
## 43-isolation/a
scoped, felt 4
1. Everything that belongs to the Studio Profile.
2. No first press; I scan the ten rows.
3. The column of equal-weight buttons down the right.
4. Grey: 3 blobs (title, text block, button column).
5. Rate 4: ten ungrouped rows, I scan twice.
6. Delete: Reopening row; More; the second half of the Sign-ins sentence.
clear, felt 4
1. Choose what to clear from Studio.
2. Clear what is ticked.
3. The rose button.
4. Grey: 3 blobs (title, tick list, rose button).
5. Rate 4: the same ten rows with a form opened in the middle.
6. Delete: History tick box; Keep (say Cancel); Reopening row.
Cold, keyboard only (focus starts in the page; focus ring clear):
- sites-list PASS. Tab x2, Enter, Down, Enter; shows Allow for figma.com. Heading and "they are separate" give the scope. Back: same menu, or Undo. Confidence 4.
- lock-settings PASS. Tab x4, Space. "On · Studio only". Back: same switch. Confidence 4.
- colour-row PASS. Tab x3, Enter. Frame tint goes, "Off · Studio only". Back: Turn on. Confidence 4.
- frame-row PASS. Tab x2, Enter, Down, Enter. Frame moves to vertical, "Studio only". Back: Change. Confidence 5.
Confusions: after a pick, focus drops to the top of the page: Enter again does nothing, one Tab then Enter leaves for Profiles, Turn on is 4 Tabs away. Once back on, the row reads "On · Studio only", not "Same as default", so it is not truly back. The frame menu has no way back to "Same as everywhere". "Lock settings" next to "Not locked" reads as locking the settings. Camera has no control beside Microphone's. "Keep": keep what? Logins come ticked, so the default signs me out of 23 sites. "One row", "Sidebar only": no explanation. Moment says "green"; Studio's frame is pink.
## Ship
My list has one variant per view, so I give a verdict, not a pick.
- 12 g: ship after fixing the "or Sign-in" wording and naming the site. 40 a: ship after naming the Project and fixing "Talk". 41 a: refuse until resume is fixed. 43 a: refuse until rows are grouped and focus stays put.
## Views disagree
- Pairs: "Same as default" (41, 43 Colour) vs "Same as everywhere" (43 Browser frame); "Create a Profile or Sign-in" (12) vs "New Profile or Sign-in…" (41); "Halden onboarding — Studio Profile" (12) vs "Halden onboarding · Studio" (40, 41).
- The Profile choice looks different: 12 has a big title, square focus box and Cancel; 40 has a small title, rounded box and key hints.
