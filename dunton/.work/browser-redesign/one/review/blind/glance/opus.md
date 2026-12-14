# Glance: full review by opus

Each felt line reads: for | press first | heaviest | squint blobs | rate | delete.

## 30-window-glance/a

- opened: a temporary peek at a link from another app | close X | black sidebar sliver | 2 | **3** | "Article" sheet, "General · Personal"
- route: same, plus why it opened here | I read the strap twice, then X | the two-part strap | 2 | **4** | "Links from other apps open in: General of the Profile I used last", "Opened in General on Personal"
- 960: the strap wraps to two lines and the rating stays 4.
- Cold `links.externalSpace/route-sentence`, Arc user: **fail**. I expected a Slack rule. ⌘K "slack" selects the Slack window first. The third row's Enter lands at the top of Settings, with the Glance rows far below. The strap path takes 2 steps but sets all other apps, not Slack. Confidence 2. Scope answer: every other app. Put back: Undo, or the same menu.
- Confusions: "links from Slack have no rule yet" promises a Slack rule, and none is offered. After the pick the strap still says "General of the Profile I used last". "General of the Profile I used last" takes two reads.

## 31-inline-glance/a (quiet and task are the same state)

- open: read a linked page without leaving my page | close X | the page title | 2 | **2** | "Keep options" chevron
- 960: the Glance covers most of the source. Only a sliver stays visible. Rating stays 2.
- Cold: no settings moments.
- Confusion: "Keep" does not say what it does. Is it a tab, a bookmark or a save?

## 32-glance-promotion/a

- clean: read a page, then keep it | "Keep" (it has the ring) | the page title | 2 | **2** | "Keep options" chevron
- state-loss: warning that keeping loses my typing | "Keep glancing" | the navy site header | 2 | **3** | top-right "Keep", "(loses them)"
- Cold: no settings moments.
- Confusions: "Keep glancing" sits under a "Keep" button and means the opposite of it. "(loses them)" makes me look back to find what "them" is. The top-right "Keep" stays live and gives the same warning.

## 33-glance-close/a

- untouched: a temporary peek | close X | black sidebar sliver | 2 | **3** | "Article" sheet
- typed: warning that closing loses my typing | "Keep as a tab" | the navy site header | 2 | **4** | top-right "Keep", top-right "Close", "Cancel"
- Cold: no settings moments.
- Confusions: "Cancel" could mean cancel the form. "Keep" and "Keep as a tab" both show, and so do "Close" and "Close anyway". The toast says "Now a tab in General", but the tab sits in a window labelled "Studio · Halden onboarding".

## 34-glance-archive/g

- empty: a list of closed Glances, empty now | "Close" | the page title | 1 | **2** | "Same as default · Halden onboarding — Studio Profile", "Close"
- populated: find a closed link | a row | the "Today" rows | 2 | **3** | "— Studio Profile" on each row, the same-as-default line, "Close"
- Cold `glance.keep/recover-an-older-link`, Arc user: **fail**. ⌘K "closed glance" offers only the keep setting. ⌘K "schools" Enter works, but the row says "Switch Window" and opens a plain tab in the Personal window, not a Glance. The row, then "Reopen Glance", is clean in 2. Confidence 3. Scope: only Lisbon move. It brought another Profile's window forward. Put back: close it.
- Cold `glance.keep/retention-at-the-control`, Arc user: **fail**. ⌘K closes the open sheet. "keep closed" Enter lands at the top of Settings, far from the Glance rows. That is 4+ steps against 1 declared. The sheet itself is clean: 1 click, "This space only", Undo. Confidence 2. Settings defaults to "Everywhere", so the two paths set different scopes.
- Confusions: the tab says "Glance Archive", the heading says "Recently closed Glances", and the button says "Clear archive". The keep line names only Halden onboarding, but the list holds every space, so which rule covers the Lisbon rows? "Reopening paused" gives no reason. The address bar filters the list behind it, unasked. The reopened Glance has different controls ("Glance", "Temporary", "Open as tab").

## 34-glance-archive/a

- empty: says closed Glances will appear here | nothing, click away | the panel | 2 | **2** | "so closing is never final"
- populated: find a closed link | the ringed first row | the ringed row | 2 | **3** | the wrapped "signed out", the first-row ring
- Cold `glance.keep/kept-for`, 65 on a small laptop, width 1024: **fail**. "Kept for 7 days" then "30 days" takes 2 steps with no wrong turn. The toast "Closed Glances are kept for 30 days" names no scope. Nothing says if an expired Glance comes back. Confidence 3. My scope answer (all spaces) was a guess. Put back: Undo, or the same menu.
- Confusions: "signed out" does not say who is signed out, and those rows do nothing and give no reason. "Friday" is unclear: which Friday? "so closing is never final" is false when "Don't keep" is on. "Clear the list now" sits in the same menu as the day choices.

## 35-glance-overflow/a

- under-cap: a temporary peek | close X | black sidebar sliver | 2 | **3** | "Article" sheet
- evicted: tells me an older Glance closed | "Reopen it" | the dark video plus the fan of sheets | 3 | **4** | the fan of sheets, "your oldest untouched Glance", "3" in the menu
- 960: the strap wraps to two lines and the rating stays 4.
- Cold `glance.limit/cap-repeat`, Chrome newcomer: **pass**. "Keep more Glances" then "10" takes 2 steps with no wrong turns. The toast "Keeps 10 Glances in General" gives the scope. Confidence 4. Put back: Undo.
- Cold `glance.limit/evicted`, Chrome newcomer: **fail**. I pressed "Reopen it" first. The strap vanishes and takes "Keep more Glances" with it. Octopus never appears. Only one more sheet shows behind, six in all with a cap of 5. Confidence 2.
- Confusions: "to keep 5" is still on the strap after I pick 10. The menu is titled only "5 · Same as default". "Keep more Glances" offers "3". The cap-repeat state reads the same as evicted, so "it keeps closing" gets no acknowledgement. The sheets have no label.

## All views

- Blank sheet: 30, 33 and 35 show a white sheet titled "Article" that hides the toolbar. It explains nothing.
- "Same as default" appears in the menus and tells me nothing I need.

## Disagreements

- **32 vs 33, same form, same typing:** 32 says keeping "would reload it and lose what you typed". In 33, "Keep as a tab" keeps the typing and says "Now a tab in General". One of them is wrong.
- **"Keep" has too many meanings:** "Keep" (make a tab), "Keep glancing" (stay), "Keep more Glances" (raise the cap), "Keep 7 days" and "Kept for" (history), "to keep 5" (the cap).
- **One space, four spellings:** "General · Personal", "General on Personal", "General — Personal Profile", "General of the Profile I used last".
- **Scope of retention:** 34/a names none, 34/g says "This space only", Settings defaults to "Everywhere".
- **Scope of the cap:** 35/a says "in General". Settings "Glances kept at once" has no scope control.
- **Reopen:** 34/a floats a Glance over the current window. 34/g brings the other Profile's window forward with different controls.
- **⌘K:** a setting row lands at the top of Settings, not on the setting (30/a, 34/g).

## Verdicts

- 30-window-glance: ship after named fixes. Offer a real Slack rule or stop promising one, update the strap after a change, simplify "General of the Profile I used last".
- 31-inline-glance: ship after named fix. Rename "Keep" so it says tab.
- 32-glance-promotion: ship after named fixes. Agree with 33, rename "Keep glancing", drop "(loses them)".
- 33-glance-close: ship after named fixes. Agree with 32, remove the duplicate actions, rename "Cancel", make the toast match the window.
- 34-glance-archive: ship after named fixes, and I would ship **a** over g. It stays in place and reopens in the same Glance. Fixes: name the scope, say why "signed out" rows do nothing, correct "never final".
- 35-glance-overflow: ship after named fixes. Show the reopened Glance, keep the cap control after reopen, update the strap, title the menu, drop "3", say when it repeats.
