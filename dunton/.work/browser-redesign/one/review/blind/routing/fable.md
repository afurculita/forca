# Blind review · routing · fable

Felt lines: (1) what the window is for · (2) first press · (3) heaviest · (4) squint blobs · (5) rating · (6) delete.

## 20-routeplan/d

- quiet `inherited`: (1) reading Gmail in the Studio · General space · (2) an inbox row · (3) the inbox list · (4) 1 · (5) **2** · (6) nothing.
- task `rule`: (1) a Confluence page that opened in another Profile; a note says my rule did it · (2) Undo · (3) the note card · (4) 2 · (5) **3** · (6) "You were in Halden onboarding · Studio Profile", the × "Hide this note", the bold Profile name that the space chip already shows.
- Cold: owns no settings moments.
- Confusion: "Opened in Halden SSO · Halden (client) Profile" then "Halden onboarding · Studio Profile": four Haldens in three lines, I read it twice to find which one is a space and which a Profile. The note is anchored under the address bar here and under the space chip in 23/d (same note, two homes).

## 21-route-conflict/d

- quiet `explicit`: (1) the browser asks which space a Figma link should open in · (2) the top option "Halden onboarding · Studio Profile" · (3) the dialog · (4) 3 · (5) **3** · (6) "Halden onboarding redesign keeps this page here", the `node-id=140` URL line, shorten "Always use the space I pick for figma.com".
- task `cross-profile`: (1) two saved rules fight over a Sheets link; I pick one · (2) "Lisbon move · Personal Profile" · (3) the dialog · (4) 2 · (5) **3** · (6) the two dates, the `d/1Qx…` URL line, shorten the checkbox.
- Cold: owns no settings moments.
- Confusion: "Your rule from 21 Oct 2026" vs "Your rule from 12 Oct": why do I have two rules for one site, and which one would the browser have used? Nothing says one is `docs.google.com` and the other `docs.google.com/spreadsheets`. "Halden onboarding redesign keeps this page here": here = where? The option is called Bank review. What does Cancel do to the link?

## 22-external-link/g

- quiet `rest`: (1) a Slack link shown in a floating window over my Figma page · (2) Close Glance · (3) the dark sidebar inside the floating window · (4) 3 · (5) **4** (two Figma UIs nested; I scan twice to find the real page) · (6) the "Slack" page header behind the window, the URL line, the word "Glance".
- task `first-week`: (1) same, plus the browser teaching me where links go · (2) "Always open this site in…" · (3) the inner sidebar; the three buttons read as a second toolbar · (4) 3 · (5) **4** · (6) "Keep using General", shorten "External links open in General until you choose a space for this site", URL line.
- Cold: not on my list.
- Confusion: "Close Glance": what is a Glance, a window or a tab? Tab strip says Figma, page header says Slack. "Keep using General": General is a place, but nothing on screen says so.

## 22-external-link/d

- quiet `default`: (1) a Calendar link from another app, shown in a small card · (2) Open as a tab · (3) the pink-outlined "From Calendar" row (reads as a form error) · (4) 2 · (5) **3** · (6) the pink outline, "no rule for calendar.google.com", the "Google Calendar" heading that sits above the card and again inside it.
- task `cue`: (1) same, plus a lesson and three buttons · (2) "Always open calendar.google.com links in…" · (3) pink row + button strip over the page's own heading · (4) 3 · (5) **4** · (6) "Dunton doesn't guess from the page.", "Keep using General", the pink outline.
- Cold `links.externalSpace/calendar-link` (65, 1024): **pass**. Expected: the From Calendar row opens choices; pick Studio. Got: row → menu, "Links from other apps open in" → "General · Studio". 2 steps, no wrong turn, confidence 4. Changed: every link from any app now lands in General · Studio, in every Profile. Put back: same menu, "General of the Profile I used last".
- Cold `links.external/as-tab` (65, 1024): **fail**. Expected: pressing "Open as a tab" makes Slack links tabs. Got: it opens only this link as a tab; the status says "Opened as a tab in General · Studio Profile" and nothing says the small window comes back next time. The real setting hides under the Calendar row as "Open as · A tab". 1 wrong turn, confidence 3.
- Confusion: "Dunton doesn't guess from the page": guess what? "Same as default" twice in the menu: default of what? "General of the Profile I used last": I read it three times. "A Glance" as a radio label. The menu says "Open in another space…", the button strip says "Open once in…": same thing, two names. "no rule for calendar.google.com" in a status line: rule is browser talk.

## 23-route-announce/d

- quiet `cross`: (1) a page that opened in another Profile by my rule, with a note saying so · (2) Undo · (3) the note · (4) 2 · (5) **3** · (6) "You were in Halden onboarding · Studio Profile", the ×, the repeated bold Profile name.
- task `paused`: (1) a rule stopped; the note tells me · (2) nothing; Undo if I disagree · (3) the note · (4) 2 · (5) **2** · (6) the ×.
- Cold `routes/why-here` (keyboard): **fail**. Expected: the note already says why ("Your rule for halden.atlassian.net"); press F6 as the note promises, Enter on Undo. Got: F6 focuses the Address field; F6 again goes to the tabs, then the page. Undo needs F6 Tab Tab Tab Enter = 5 keys against 2 declared. 1 wrong turn, confidence 3. After Undo the note is clear: "back in Halden onboarding · Studio Profile. Your rule did not change."
- Cold `routes/later` (keyboard): **pass**. Expected: the note is gone, so the rule lives in the site menu: F6, Shift+Tab to "Site settings for halden.atlassian.net", Enter, arrow to "Ask each time", Enter. Got exactly that; status "Links to halden.atlassian.net will ask each time" with Undo. 2 actions, no wrong turn, confidence 4. Changed: only halden.atlassian.net links, no other space. Put back: Undo, or "Open where I click them".
- Confusion: the site menu says "Links to halden.atlassian.net: No rule · Same as default" with "Open where I click them" checked, and two lines later "This page opened here by your rule". The screen-reader text for `paused` is "Halden's window came forward" while the note says "Rule paused". "open where you click them": I paused a second before reading it as "stay in the current space".

## 24-route-rules/g

- quiet `no-rules`: (1) a settings page for where links open · (2) Add a rule · (3) the heading · (4) 1 · (5) **2** · (6) "No saved rules." (the next sentence says it); rename "Links from other apps" (page? toggle?).
- task `list`: (1) my saved rules, grouped by space · (2) the figma.com row · (3) the group headings · (4) 1 · (5) **2** · (6) the "Active" labels (mark only Paused and Ask each time), the empty "Halden SSO · Halden (client) Profile" group.
- Cold: not on my list.
- Confusion: the heading "Halden SSO · Halden (client) Profile" shows no row under it, yet the accessibility tree lists halden.atlassian.net there: the row is missing on screen. Tab title "Saved route rules", page title "Where links open". "Ask each time" sits in the same column as "Active"/"Paused": a behaviour next to two statuses.

## Verdicts

- **20-routeplan/d**: ship after named fixes: one anchor for the note (same as 23/d); drop the "You were in…" line or fold it into Undo's label.
- **21-route-conflict/d**: ship after named fixes: say which rule is newer or default-selected; one date format; rewrite "keeps this page here"; say what Cancel does.
- **22-external-link**: refuse g (window-in-window, "Glance" unexplained, rated 4 in both states). Ship **d** after named fixes: "Open as a tab" must say it is for this link only, or the row must offer "Always as a tab" next to it; drop the pink outline; drop "Dunton doesn't guess from the page"; rename "General of the Profile I used last" and give "Same as default" a referent; one name for "Open once in…".
- **23-route-announce/d**: ship after named fixes: F6 must land on the note or the note must stop promising it; align the paused live text with "Rule paused"; the site menu must not say "No rule" when a rule sent the page here.
- **24-route-rules/g**: ship after named fixes: show the halden.atlassian.net row; rename "Links from other apps"; drop "Active"; match tab title to page title.
- Disagreement across views: 23/d's site menu says halden.atlassian.net has "No rule" while 20/d, 23/d's note and 24/g's list all say a rule exists for it. 22/d calls the same action "Open once in…" (buttons) and "Open in another space…" (menu).
