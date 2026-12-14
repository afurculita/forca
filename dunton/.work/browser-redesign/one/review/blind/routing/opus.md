# Routing, full review: opus

Felt lines: what for | press first | heaviest | squint blobs | rate | delete.

## 20-routeplan/a
- inherited: read my mail in this space | top mail row | bold mail rows | 2 | **2** | trailing dot after "Studio ·"
- rule: Figma file, and a line says a rule moved it here | nothing, or "Change…" if wrong | black Figma sidebar; in the browser, the sentence bar | 3 | **3** | "from General · Personal"
- Cold: owns no moments.
- Confusions: "Studio ·" shows a dot with nothing after it; the space name is hidden on screen. In the bar, "; your rule for figma.com from 3 Oct" sits lower than the words before it.

## 21-route-conflict/a
- closed: same mail window | top mail row | bold mail rows | 2 | **2** | trailing dot
- cross: choose where this link opens | none stands out; I reread both rows | the dialog | 2 | **3** | "the link asked for it", repeated "Open in", cut address line
- Cold: owns no moments.
- Confusions: "the link asked for it": a link cannot ask, and I do not know what this means. The Figma page already shows behind "Where should this open?", so it looks opened already. "· fro…" cuts off "from Slack" with room to spare. "Cancel": does the link die or stay in Slack? "Always for figma.com…": always which row?

## 22-external-link/g
- rest: a link from Slack opened in a floating sheet | "Close Glance" | black Figma panel inside the sheet | 3 | **4** | Slack stand-in page, cream band under the page, "Studio Profile"
- first-week: same, and it asks me to choose a space | "Keep using General", as the safest | same black panel | 3 | **4** | "Keep using General", address line, "External links…" sentence
- Cold, Arc user:
  - links.external/external-placement: **pass**. Expected: all future app links open as tabs. ⌘K, "links from other apps", Enter, typed again in Search settings, "A tab": 4 of 4 allowed. Affects all apps, every space; open pages stay. Put back: same row or Undo. Confidence 4.
  - links.externalSpace/external-destination: **fail**. Expected: only Slack changes. ⌘K "slack": top hit is "#halden-squad · Tessellate … Switch Window", which leaves the page. No Slack choice exists; the setting is "All apps". Confidence 2.
- Confusions: pressing Enter on a setting in ⌘K lands at the top of Settings, with an empty search box, not on the row. "General · Studio" sits in two groups on one Settings page, and my click landed on the wrong one ("Links from this site"). Rest has no visible way to make this a real tab. The sheet lists "Halden SSO · Halden (client) Profile"; Settings lists "General · Halden" for the same choice. "Why here?" answers "General is outside Projects", which is a second question, not an answer. "External links" and "Links from other apps" name one thing. The page in the sheet is cut on the right ("Take a") with empty cream below it.

## 23-route-announce/a
- expired: same mail window | top mail row | bold mail rows | 2 | **2** | trailing dot
- cross: Figma file, and a line says a rule moved it here | "Change…" | black Figma sidebar; in the browser, the sentence bar | 3 | **3** | "from General · Personal"
- Cold, Chrome newcomer, routes/announced: **pass**. Expected: turn the figma.com rule off, page stays. "Change…", "Stop opening here · no rule": 2 of 3 allowed. Affects figma.com only, no other space. Put back: Undo ("Put back"). Confidence 4.
- Confusions: "ask each time" and "no rule" both start "Stop opening here"; I stopped to compare them. "no rule" does not say where links go next. After "Undo", the "Forget it" button: forget the rule, or just this message? Undo also swaps the page to a YouTube tab with no warning.

## 24-route-rules/g
- no-rules: see where links open; none saved | "Add a rule" | the title | 1 | **2** | nothing
- list: my saved sites, by space | a row, if rows press at all | group headings | 1 | **3** | "Active" on every row, "Profile" in every heading
- Cold, Arc user, routes/saved-rule-correction: **fail**. ⌘K "figma" finds tabs only: wrong turn. ⌘K "where links open" says "Links from this site: No rule", yet this page shows a rule. "Change rule" menu has "No rule" checked. After "Ask each time" the page says both "Always open figma.com… Active" and "Site policy: Ask each time". I cannot say which wins. Choosing a new space takes 4 steps: "Edit scope or destination", pick, "Review scope", "Save rule". Confidence 2.
- Confusions: **"Halden SSO · Halden (client) Profile" shows no row on screen; the snapshot has halden.atlassian.net.** "Site policy: No rule" sits under "Always open…". "Save this site rule?" also says "No rule · Same as default". "Change rule" and "Edit scope or destination": which one changes where links open? "Test a URL" and "Add a rule" look like plain text. Tab title "Saved route rules" against page title "Where links open".

## 24-route-rules/a
- empty: see where links open | "Test a link" field | the two text blocks | 2 | **3** | "Every rule is a sentence you can pause or delete", "Same as default"
- list: my saved sites, by space | I scan twice; only "Change" looks pressable | bold sentence at the top | 3 | **4** | "opens here" on every row, "3 sites" counts, "Same as default"
- Cold, 65 years old, width 1024, routes/rule-row: **fail**. Expected: a "make it ask me" choice under the rule. Row, "Change…": form lists spaces only, no ask: wrong turn. Cancel, then the faint "···", then "Stop opening here · ask each time": 5 steps, 4 allowed. The toast says it will ask, but the row still says "opens here · last used today 13:04". Scope figma.com only. Confidence 3.
- Confusions: "···" is pale, and shows only on the open row. "opens here": here is this page? It means the space above. "glance" is unexplained. Rules are rows, not "a sentence". Empty state and list have no way to add a rule.

## Where views disagree
- Names: "Studio" against "Studio Profile". Space pill "Studio · Halden onboarding" against sentence "Halden onboarding · Studio".
- "Change…" is a menu in 23/a and a form in 24/a. 24/g has both, as "Change rule" and "Edit scope or destination".
- Scope words for one rule: "figma.com only", "figma.com (and everything under it)", "Whole site. Every path; other subdomains excluded."
- "Test a URL" (24/g) against "Test a link" (24/a). "External links" against "Links from other apps".
- Why: 20/a and 23/a say it in the bar; 22/g hides it behind "Why here?".

## Verdicts
- 20-routeplan: **ship after named fixes**: show the space name after "Studio ·", align the bar text.
- 21-route-conflict: **ship after named fixes**: replace "the link asked for it", stop showing the page as opened, show "from Slack" in full, say what Cancel does.
- 22-external-link: **refuse**. Felt 4 in both states from nested frames, and "Slack links open in Studio" has no honest answer.
- 23-route-announce: **ship after named fixes**: say where links go under "no rule", rename "Forget it", warn before Undo swaps the page.
- 24-route-rules: I would ship **g** after named fixes. Show the missing Halden SSO row, remove "Site policy" and the "No rule" lines, keep one Change, make buttons look pressable. 24/a: **refuse** for now: dead-end "Change…", hidden "···", stale row, no add.
- All views using ⌘K: Enter on a setting must land on that row.
